import type { ProcessingPairPlan } from '../model/processing-eligibility.ts'
import type { SearchModelSpeed } from '../model/search-model-readiness.ts'
import { stageProcessingArtifact } from './processing-artifacts.ts'
import { ProcessingAssetFailure, processingAssetFailure } from './processing-asset-layout.ts'
import type { ProcessingProcess } from './processing-process.ts'
import type { checkSearchModelReadiness } from './search-model.ts'
import type { checkVectorStoreReadiness } from './vector-store.ts'

export const PROCESSING_INSTALL_PARTS = ['vector-store', 'search-model'] as const
type Part = (typeof PROCESSING_INSTALL_PARTS)[number]
type Asset = Awaited<ReturnType<typeof stageProcessingArtifact>>
type Profile = Parameters<typeof stageProcessingArtifact>[0]
type Staging = Parameters<typeof stageProcessingArtifact>[2]
type CheckFailure = Extract<
  Awaited<ReturnType<typeof checkSearchModelReadiness | typeof checkVectorStoreReadiness>>,
  { state: 'unavailable' }
>['reason']
type StopProcess = ProcessingProcess['stop']
type LaunchFailure = Extract<Awaited<ReturnType<StopProcess>>, { kind: 'failed' }>['reason']
type PartFailure = CheckFailure | LaunchFailure | ReturnType<typeof processingAssetFailure>['code']
type PartCheck =
  | { state: 'ready'; speed: SearchModelSpeed | null }
  | { state: 'unavailable'; reason: CheckFailure | LaunchFailure }

type PartIdentity = Readonly<{
  basis: string
  installation: 'native' | 'container'
  version: string
}>

type StagedPart =
  | { part: 'vector-store'; artifacts: { program: Asset } }
  | { part: 'search-model'; artifacts: { program: Asset; weights: Asset } }

export type ProcessingPartOutcome = PartIdentity &
  (
    | (Readonly<StagedPart> & { state: 'ready'; speed: readonly SearchModelSpeed[] })
    | ({ state: 'failed'; reason: PartFailure } & (Readonly<StagedPart> | { part: Part }))
  )

export interface ProcessingPartInstallPorts {
  profile: Profile
  staging: Staging
  // Create a handle before any launch; the check uses the owned process and protocol adapter.
  openProcess(input: PartIdentity & StagedPart & { route: ProcessingPairPlan['vectorStore'] }): {
    check(signal: AbortSignal): Promise<PartCheck>
    stop: StopProcess
  }
}

const routeFor = (plan: ProcessingPairPlan, part: Part) =>
  part === 'vector-store' ? plan.vectorStore : plan.searchModel
function imageDigest(reference: string) {
  const digest = /^[^@]+@([^@]+)$/u.exec(reference)?.[1]
  if (!digest) throw new ProcessingAssetFailure('integrity')
  return digest
}

export const partMatches = (
  part: Part,
  recorded: ProcessingPartOutcome | undefined,
  plan: ProcessingPairPlan,
  basis: string,
) => {
  if (recorded?.state !== 'ready') return false
  const route = routeFor(plan, part)
  return (
    recorded.part === part &&
    recorded.basis === basis &&
    recorded.installation === route.installation &&
    recorded.version === route.pin.version
  )
}

/**
 * Stage every required pin before handing any placement to a process owner.
 * @param plan A complete authorized pair; the model always has a separate local weight pin.
 * @param part The one component being installed.
 * @param ports The staging adapter and held profile.
 * @param signal The explicit installation lifetime.
 * @returns Owned verified placements, not evidence of runtime readiness.
 */
async function stagePart(
  plan: ProcessingPairPlan,
  part: Part,
  ports: ProcessingPartInstallPorts,
  signal: AbortSignal,
): Promise<StagedPart> {
  const { profile, staging } = ports
  const route = routeFor(plan, part)
  const program = await stageProcessingArtifact(
    profile,
    route.installation === 'native'
      ? { kind: 'native', slot: part, pin: route.pin }
      : { kind: 'container', slot: part, imageDigest: imageDigest(route.pin.reference) },
    staging,
    signal,
  )
  if (part === 'vector-store') return { part, artifacts: { program } }
  const weights = await stageProcessingArtifact(
    profile,
    { kind: 'native', slot: 'search-weights', pin: plan.searchModel.weights },
    staging,
    signal,
  )
  return { part, artifacts: { program, weights } }
}

/**
 * Keep placement and readiness together under the approved route identity; a staged file alone is never ready.
 * @param approved Exact acknowledged pair and basis, never learner-supplied route data.
 * @param approved.plan The unchanged paired choice made by the eligibility owner.
 * @param approved.basis The admission proof retained with this part's outcome.
 * @param part Which part may be staged and checked now.
 * @param ports The selected profile staging and owned-process/protocol adapters.
 * @param ownStop Retains only this unacknowledged part's stop handle before the first launch.
 * @param signal Installation lifetime, independent of the confirming turn.
 * @returns A sanitized individual result, or undefined if stopped before publication.
 */
export async function installProcessingPart(
  approved: { plan: ProcessingPairPlan; basis: string },
  part: Part,
  ports: ProcessingPartInstallPorts,
  ownStop: (stop: StopProcess) => void,
  signal: AbortSignal,
): Promise<ProcessingPartOutcome | undefined> {
  const { plan, basis } = approved
  const route = routeFor(plan, part)
  const identity = { basis, installation: route.installation, version: route.pin.version } as const
  let staged: StagedPart | undefined
  try {
    staged = await stagePart(plan, part, ports, signal)
    signal.throwIfAborted()
    const runtime = ports.openProcess({ ...identity, ...staged, route })
    ownStop(() => runtime.stop())
    const check = await runtime.check(signal)
    signal.throwIfAborted()
    if (check.state === 'unavailable')
      return { ...identity, ...staged, state: 'failed', reason: check.reason }
    const speed = part === 'search-model' && check.speed ? [check.speed] : []
    return { ...identity, ...staged, state: 'ready', speed }
  } catch (error) {
    if (!signal.aborted)
      return {
        ...identity,
        ...(staged ?? { part }),
        state: 'failed',
        reason: processingAssetFailure(error, signal).code,
      }
  }
}
