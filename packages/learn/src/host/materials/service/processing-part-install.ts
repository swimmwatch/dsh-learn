import { basename, dirname, join } from 'node:path'

import type { ProcessingPairPlan } from '../model/processing-eligibility.ts'
import type { SearchModelSpeed } from '../model/search-model-readiness.ts'
import { stageProcessingArtifact } from './processing-artifacts.ts'
import {
  assetIdentity,
  ProcessingAssetFailure,
  processingAssetFailure,
  type ProcessingAssetSlot,
  requireAssetOwnership,
} from './processing-asset-layout.ts'
import type { ProcessingProcess } from './processing-process.ts'
import type { checkSearchModelReadiness } from './search-model.ts'
import type { checkVectorStoreReadiness } from './vector-store.ts'

export const PROCESSING_INSTALL_PARTS = ['vector-store', 'search-model'] as const
type Part = (typeof PROCESSING_INSTALL_PARTS)[number]
type Asset = Awaited<ReturnType<typeof stageProcessingArtifact>>
type AssetRoute = Parameters<typeof stageProcessingArtifact>[1]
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

type PublishedAsset = Readonly<{ asset: Asset; sha256?: string; identity: string }>
type Stages = Readonly<Partial<Record<ProcessingAssetSlot, PublishedAsset>>>
export type ProcessingPartStage = PartIdentity & { part: Part; state: 'staged'; stages: Stages }

type ProcessingPartOutcome = PartIdentity & { stages: Stages } & (
    | (Readonly<StagedPart> & { state: 'ready'; speed: readonly SearchModelSpeed[] })
    | ({ state: 'failed'; reason: PartFailure } & (Readonly<StagedPart> | { part: Part }))
  )
export type ProcessingPartRecord = ProcessingPartStage | ProcessingPartOutcome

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

function identityMatches(
  part: Part,
  recorded: ProcessingPartRecord,
  plan: ProcessingPairPlan,
  basis: string,
) {
  const route = routeFor(plan, part)
  return (
    recorded.part === part &&
    recorded.basis === basis &&
    recorded.installation === route.installation &&
    recorded.version === route.pin.version
  )
}

export const partMatches = (
  part: Part,
  recorded: ProcessingPartRecord | undefined,
  plan: ProcessingPairPlan,
  basis: string,
) => recorded?.state === 'ready' && identityMatches(part, recorded, plan, basis)

function directoryIdentity(path: string) {
  const identity = assetIdentity(path)
  if (!identity?.isDirectory() || identity.ino === 0n) throw new ProcessingAssetFailure('ownership')
  return identity
}

function verifyChild(parent: Profile, name: string): Profile {
  const path = join(parent.path, name)
  const verify = () => {
    requireAssetOwnership(parent, name, join(path, '.dsh-learn-owner'), directoryIdentity(path))
  }
  verify()
  return { path, verify }
}

/**
 * Prove the exact published directory, not just a path under the processing root.
 * @param profile The held profile root.
 * @param slot The approved asset's fixed slot.
 * @param asset The staged artifact placement to corroborate.
 * @returns A serializable physical identity for this placement and its published directory.
 */
function placementIdentity(profile: Profile, slot: ProcessingAssetSlot, asset: Asset) {
  const root = verifyChild(profile, 'processing-environment')
  const owner = verifyChild(root, slot)
  const placement = dirname(asset.directory)
  const name = basename(placement)
  if (!name.startsWith('asset-') || asset.directory !== join(owner.path, name, 'files'))
    throw new ProcessingAssetFailure('ownership')
  return [directoryIdentity(placement), directoryIdentity(asset.directory)]
    .map(({ dev, ino, birthtimeNs }) => [dev, ino, birthtimeNs].join(':'))
    .join('/')
}

function reuseAsset(profile: Profile, route: AssetRoute, retained: PublishedAsset, pin: string) {
  const { asset } = retained
  const recordedPin = asset.kind === 'native' ? retained.sha256 : asset.imageDigest
  if (recordedPin !== pin || asset.kind !== route.kind)
    throw new ProcessingAssetFailure('integrity')
  if (placementIdentity(profile, route.slot, asset) !== retained.identity)
    throw new ProcessingAssetFailure('ownership')
  return asset
}

async function stagePart(
  plan: ProcessingPairPlan,
  part: Part,
  route: ProcessingPairPlan['vectorStore'],
  stage: (route: AssetRoute) => Promise<(() => Asset) | undefined>,
): Promise<StagedPart | undefined> {
  const program = await stage(
    route.installation === 'native'
      ? { kind: 'native', slot: part, pin: route.pin }
      : { kind: 'container', slot: part, imageDigest: imageDigest(route.pin.reference) },
  )
  if (!program) return
  if (part === 'vector-store') return { part, artifacts: { program: program() } }
  const weights = await stage({
    kind: 'native',
    slot: 'search-weights',
    pin: plan.searchModel.weights,
  })
  // A transfer or acknowledgement may have waited since the executable was last verified.
  if (weights) return { part, artifacts: { program: program(), weights: weights() } }
}

/**
 * Keep placement and readiness together under the approved route identity; a staged file alone is never ready.
 * @param approved Exact acknowledged pair and basis, never learner-supplied route data.
 * @param approved.plan The unchanged paired choice made by the eligibility owner.
 * @param approved.basis The admission proof retained with this part's outcome.
 * @param part Which part may be staged and checked now.
 * @param ports The selected profile staging and owned-process/protocol adapters.
 * @param previous That part's durable checks or verified staging, if any.
 * @param checkpoint Acknowledge each publication independently of this part's readiness check.
 * @param ownStop Retains only this unacknowledged part's stop handle before the first launch.
 * @param signal Installation lifetime, independent of the confirming turn.
 * @returns A sanitized individual result, or undefined if stopped before publication.
 */
export async function installProcessingPart(
  approved: { plan: ProcessingPairPlan; basis: string },
  part: Part,
  ports: ProcessingPartInstallPorts,
  previous: ProcessingPartRecord | undefined,
  checkpoint: (stage: ProcessingPartStage) => Promise<boolean>,
  ownStop: (stop: StopProcess) => void,
  signal: AbortSignal,
): Promise<ProcessingPartOutcome | undefined> {
  const { plan, basis } = approved
  const route = routeFor(plan, part)
  const identity = { basis, installation: route.installation, version: route.pin.version } as const
  const { profile, staging } = ports
  let stages: Stages = {}
  async function stage(assetRoute: AssetRoute) {
    signal.throwIfAborted()
    const pin = assetRoute.kind === 'native' ? assetRoute.pin.sha256 : assetRoute.imageDigest
    const { slot } = assetRoute
    const retained = stages[slot]
    if (retained) {
      const verifyRetained = () => reuseAsset(profile, assetRoute, retained, pin)
      verifyRetained()
      return verifyRetained
    }
    const asset = await stageProcessingArtifact(profile, assetRoute, staging, signal)
    const published = {
      asset,
      identity: placementIdentity(profile, slot, asset),
      ...(assetRoute.kind === 'native' ? { sha256: pin } : {}),
    }
    stages = { ...stages, [slot]: published }
    // The verified transfer is already published; a concurrent Stop must account for it even
    // when it is too late to begin another transfer or start the runtime check.
    if (await checkpoint({ ...identity, part, state: 'staged', stages }))
      return () => reuseAsset(profile, assetRoute, published, pin)
  }
  let staged: StagedPart | undefined
  try {
    if (previous && identityMatches(part, previous, plan, basis)) stages = previous.stages
    staged = await stagePart(plan, part, route, stage)
    if (!staged) return
    signal.throwIfAborted()
    const runtime = ports.openProcess({ ...identity, ...staged, route })
    ownStop(() => runtime.stop())
    const check = await runtime.check(signal)
    signal.throwIfAborted()
    if (check.state === 'unavailable')
      return { ...identity, ...staged, stages, state: 'failed', reason: check.reason }
    const speed = part === 'search-model' && check.speed ? [check.speed] : []
    return { ...identity, ...staged, stages, state: 'ready', speed }
  } catch (error) {
    if (!signal.aborted)
      return {
        ...identity,
        ...(staged ?? { part }),
        stages,
        state: 'failed',
        reason: processingAssetFailure(error, signal).code,
      }
  }
}
