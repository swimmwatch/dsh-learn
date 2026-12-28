import { createHash } from 'node:crypto'
import { type BigIntStats, constants, readdirSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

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
import { processingBytes } from './processing-download.ts'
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

type AssetMember = Readonly<{ name: string; stamp: string; directory: boolean }>
type ContentManifest = readonly Readonly<AssetMember & { sha256: string | null }>[]
type PublishedAsset = Readonly<{
  asset: Asset
  sha256?: string
  identity: string
  manifest?: ContentManifest
}>
type CheckedAsset = { asset: Asset; verify(): void }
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

function requireEvidence(expected: unknown, found: unknown) {
  if (!isDeepStrictEqual(expected, found)) throw new ProcessingAssetFailure('integrity')
}

function entryStamp({ dev, ino, birthtimeNs, ctimeNs, mtimeNs, mode, size }: BigIntStats) {
  return [dev, ino, birthtimeNs, ctimeNs, mtimeNs, mode, size].join(':')
}

function fileStamp(stat: BigIntStats | undefined) {
  if (!stat?.isFile() || stat.nlink !== 1n || stat.ino === 0n)
    throw new ProcessingAssetFailure('ownership')
  return entryStamp(stat)
}

function assetMembers(root: string) {
  const members: AssetMember[] = []
  const scan = (directory: string, prefix: readonly string[]) => {
    for (const leaf of readdirSync(directory).sort()) {
      const path = join(directory, leaf)
      const parts = [...prefix, leaf]
      const name = parts.join('/')
      const stat = assetIdentity(path)
      if (stat?.isDirectory()) {
        members.push({ name, stamp: entryStamp(stat), directory: true })
        scan(path, parts)
      } else {
        members.push({ name, stamp: fileStamp(stat), directory: false })
      }
    }
  }
  scan(root, [])
  return members
}

async function* recordArchiveBytes(
  name: string,
  bytes: AsyncIterable<Uint8Array>,
  expected: Map<string, string>,
) {
  const hash = createHash('sha256')
  for await (const chunk of bytes) {
    hash.update(chunk)
    yield chunk
  }
  expected.set(name, hash.digest('hex'))
}

function trackArchive(staging: Staging, expected: Map<string, string>): Staging {
  const { readArchive } = staging
  if (!readArchive) return staging
  return {
    ...staging,
    async *readArchive(verified, signal) {
      for await (const member of readArchive(verified, signal)) {
        if (member.kind === 'file')
          yield { ...member, bytes: recordArchiveBytes(member.path, member.bytes, expected) }
        else yield member
      }
    },
  }
}

async function digestMember(directory: string, member: AssetMember, signal: AbortSignal) {
  const path = join(directory, ...member.name.split('/'))
  const flags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
  await using file = await open(path, flags)
  requireEvidence(member.stamp, fileStamp(await file.stat({ bigint: true })))
  const hash = createHash('sha256')
  for await (const chunk of processingBytes(file, signal)) hash.update(chunk)
  requireEvidence(member.stamp, fileStamp(await file.stat({ bigint: true })))
  return hash.digest('hex')
}

/**
 * Corroborate every regular file and all directory membership. A final synchronous reproof
 * catches changes while hashing another member or waiting for the other model asset.
 * @param directory Exact owned publication directory, not an address from the learner.
 * @param verifyPlacement Reproof of the held profile, slot, and original directory identities.
 * @param signal Bound the file reads to the current authorized lifetime.
 * @param verifyMembers Check the approved membership and any retained identities before reading bytes.
 * @returns Private content and identity evidence plus a last-use metadata check.
 */
async function observeContent(
  directory: string,
  verifyPlacement: () => void,
  signal: AbortSignal,
  verifyMembers: (members: readonly AssetMember[]) => void,
) {
  verifyPlacement()
  const members = assetMembers(directory)
  verifyMembers(members)
  const files = new Map<string, string>()
  const manifest: ContentManifest[number][] = []
  for (const member of members) {
    if (member.directory) manifest.push({ ...member, sha256: null })
    else {
      const sha256 = await digestMember(directory, member, signal)
      files.set(member.name, sha256)
      manifest.push({ ...member, sha256 })
    }
  }
  const verify = () => {
    verifyPlacement()
    requireEvidence(members, assetMembers(directory))
  }
  verify()
  return { files, manifest, verify }
}

function verifyOwnedPlacement(profile: Profile, slot: ProcessingAssetSlot, record: PublishedAsset) {
  if (placementIdentity(profile, slot, record.asset) !== record.identity)
    throw new ProcessingAssetFailure('ownership')
}

/**
 * Bind the owned publication to the already verified transfer. The digest of a native archive
 * authenticates its source stream, not the extracted executable or its companion files by name.
 * @param ports The held profile and ticket 02's existing staging adapters.
 * @param ports.profile Profile anchoring all owned directories.
 * @param ports.staging Existing transfer and archive adapters used for this pin.
 * @param route The exact authorized asset pin.
 * @param signal The explicitly stoppable staging lifetime.
 * @param opening The profile opening lifetime; Stop must still account for a completed publication.
 * @returns Durable private evidence, only if the published files still match the verified bytes.
 */
async function publishAsset(
  { profile, staging }: ProcessingPartInstallPorts,
  route: AssetRoute,
  signal: AbortSignal,
  opening: AbortSignal,
): Promise<PublishedAsset> {
  const expected = new Map<string, string>()
  if (route.slot === 'search-weights') expected.set('weights.gguf', route.pin.sha256)
  const asset = await stageProcessingArtifact(
    profile,
    route,
    trackArchive(staging, expected),
    signal,
  )
  const record = { asset, identity: placementIdentity(profile, route.slot, asset) }
  if (route.kind === 'container') return record
  const verify = () => {
    verifyOwnedPlacement(profile, route.slot, record)
  }
  const observed = await observeContent(asset.directory, verify, opening, (members) => {
    const files = members
      .filter(({ directory }) => !directory)
      .map(({ name }) => name)
      .sort()
    requireEvidence([...expected.keys()].sort(), files)
  })
  requireEvidence(expected, observed.files)
  return { ...record, sha256: route.pin.sha256, manifest: observed.manifest }
}

/**
 * Treat persisted placement evidence as a claim to reprove, not a read or launch authorization
 * on its own. Reject unlisted files and replaced identities before opening their bytes.
 * @param profile The currently held processing profile.
 * @param route The exact authorized asset route and slot.
 * @param retained The previously acknowledged private publication.
 * @param pin The checksum or digest of the selected immutable input.
 * @param signal The current installation or resumption lifetime.
 * @returns The verified placement and a synchronous check at handoff.
 */
async function reuseAsset(
  profile: Profile,
  route: AssetRoute,
  retained: PublishedAsset,
  pin: string,
  signal: AbortSignal,
): Promise<CheckedAsset> {
  const { asset } = retained
  const recordedPin = asset.kind === 'native' ? retained.sha256 : asset.imageDigest
  if (recordedPin !== pin || asset.kind !== route.kind)
    throw new ProcessingAssetFailure('integrity')
  const verifyPlacement = () => {
    verifyOwnedPlacement(profile, route.slot, retained)
  }
  if (asset.kind === 'native') {
    const expected = retained.manifest?.map(({ name, stamp, directory }) => ({
      name,
      stamp,
      directory,
    }))
    const observed = await observeContent(asset.directory, verifyPlacement, signal, (members) => {
      requireEvidence(expected, members)
    })
    requireEvidence(retained.manifest, observed.manifest)
    return { asset, verify: observed.verify }
  }
  verifyPlacement()
  return { asset, verify: verifyPlacement }
}

/**
 * Sequence the exact program and, for the model, its weights. Rehash both after staging, then
 * hand off a synchronous last-use check so neither can change while verifying the other.
 * @param plan The already authorized pair, including the weight pin.
 * @param part The one component being prepared for its actual readiness check.
 * @param route The selected program route for that component.
 * @param stage Publish or corroborate one exact asset before moving to the next.
 * @returns Private readiness inputs, only after all assets are verified and acknowledged.
 */
async function stagePart(
  plan: ProcessingPairPlan,
  part: Part,
  route: ProcessingPairPlan['vectorStore'],
  stage: (route: AssetRoute) => Promise<(() => Promise<CheckedAsset>) | undefined>,
): Promise<(() => StagedPart) | undefined> {
  const program = await stage(
    route.installation === 'native'
      ? { kind: 'native', slot: part, pin: route.pin }
      : { kind: 'container', slot: part, imageDigest: imageDigest(route.pin.reference) },
  )
  if (!program) return
  if (part === 'vector-store') {
    const checked = await program()
    return () => {
      checked.verify()
      return { part, artifacts: { program: checked.asset } }
    }
  }
  const weights = await stage({
    kind: 'native',
    slot: 'search-weights',
    pin: plan.searchModel.weights,
  })
  if (!weights) return
  // Both assets must survive any transfers, acknowledgements and subsequent content reads.
  const checkedProgram = await program()
  const checkedWeights = await weights()
  return () => {
    checkedProgram.verify()
    checkedWeights.verify()
    return { part, artifacts: { program: checkedProgram.asset, weights: checkedWeights.asset } }
  }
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
 * @param opening The profile opening allowed to finish recording an already published asset.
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
  opening: AbortSignal,
  signal: AbortSignal,
): Promise<ProcessingPartOutcome | undefined> {
  const { plan, basis } = approved
  const route = routeFor(plan, part)
  const identity = { basis, installation: route.installation, version: route.pin.version } as const
  const { profile } = ports
  let stages: Stages = {}
  async function stage(assetRoute: AssetRoute) {
    signal.throwIfAborted()
    const pin = assetRoute.kind === 'native' ? assetRoute.pin.sha256 : assetRoute.imageDigest
    const { slot } = assetRoute
    const retained = stages[slot]
    if (retained) {
      const verifyRetained = () => reuseAsset(profile, assetRoute, retained, pin, signal)
      await verifyRetained()
      return verifyRetained
    }
    const published = await publishAsset(ports, assetRoute, signal, opening)
    stages = { ...stages, [slot]: published }
    // The verified transfer is already published; a concurrent Stop must account for it even
    // when it is too late to begin another transfer or start the runtime check.
    if (await checkpoint({ ...identity, part, state: 'staged', stages }))
      return () => reuseAsset(profile, assetRoute, published, pin, signal)
  }
  let staged: StagedPart | undefined
  try {
    if (previous && identityMatches(part, previous, plan, basis)) stages = previous.stages
    const checkPlacement = await stagePart(plan, part, route, stage)
    if (!checkPlacement) return
    signal.throwIfAborted()
    staged = checkPlacement()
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
