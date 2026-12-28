import type { ProcessingPairPlan } from '../model/processing-eligibility.ts'
import { copyOwnedQdrantPoints, PointCopyFailure } from './copy-owned-qdrant-points.ts'
import type { stageProcessingArtifact } from './processing-artifacts.ts'
import { ProcessingAssetFailure } from './processing-asset-layout.ts'
import type { OwnedProcessEndpoint, ProcessingProcess } from './processing-process.ts'
import type { checkSearchModelReadiness } from './search-model.ts'

type VectorProcess = Pick<ProcessingProcess, 'withProcess'>
type AssetRoute = Parameters<typeof stageProcessingArtifact>[1]
type Asset = Awaited<ReturnType<typeof stageProcessingArtifact>>
type ModelCheck = Awaited<ReturnType<typeof checkSearchModelReadiness>>
type CopyPorts = Parameters<typeof copyOwnedQdrantPoints>

type Placement = Readonly<{
  slot: string
  // Canonical physical identity, also for a managed volume. Paths and logical slots can alias.
  dataIdentity: string
  verify(): void
}>
type Located = { kind: 'owned'; placement: Placement } | { kind: 'absent' } | { kind: 'unproved' }
type Part = 'search-model' | 'vector-store'

export type UpdateStagingPorts = {
  // Slots are immutable, operation-bound identities, never recycled names or path-derived grants.
  locate(slot: string): Promise<Located>
  // Reserve a fresh, empty, separately owned directory or volume. Never adopt an existing slot.
  createStage(slot: string, signal: AbortSignal): Promise<Placement>
  // Use 02 with the held profile, associating the verified publication with this placement.
  // Pin-keyed incomplete downloads belong to the profile, not to the deletable staging directory.
  stageArtifact(placement: Placement, route: AssetRoute, signal: AbortSignal): Promise<Asset>
  // Capture 04's result from the stage-bound owned process without running the check twice.
  checkModel(
    placement: Placement,
    executable: Asset,
    weights: Asset,
    signal: AbortSignal,
  ): Promise<ModelCheck>
  // Use 03 with 05 as the readiness check. An omitted artifact opens the existing serving slot.
  vectorStore(placement: Placement, artifact?: Asset): VectorProcess
  // Bind the existing authenticated point operations to this live, short-lived lease only.
  source: (target: OwnedProcessEndpoint) => CopyPorts[0]
  destination: (target: OwnedProcessEndpoint) => CopyPorts[1]
  // Use the owned process stop or orphan retirement. Confirmation means inactive, not signalled.
  stop(placement: Placement): Promise<boolean>
  // Remove only entries corroborated by the retired proof. Preserve unknown entries and assets
  // also used by the current placement (for example a shared pinned image).
  remove(placement: Placement, current: Placement): Promise<boolean>
}

export type CheckedUpdate = Readonly<{
  'search-model': Extract<ModelCheck, { state: 'ready' }>
  'vector-store': Readonly<{ state: 'ready' }>
}>

export type UpdateFailure = Readonly<{ part: Part; reason: string }>

class PreparationFailure extends Error {}

function distinct(a: Placement, b: Placement) {
  return a.dataIdentity !== b.dataIdentity
}

function owns(located: Located, slot: string): located is Extract<Located, { kind: 'owned' }> {
  if (located.kind !== 'owned') return false
  const { placement } = located
  if (placement.slot !== slot || !placement.dataIdentity) return false
  placement.verify()
  return true
}

function routeFor(slot: Part, route: ProcessingPairPlan['vectorStore']): AssetRoute {
  if (route.installation === 'native') return { kind: 'native', slot, pin: route.pin }
  // The admitted pin uses an immutable reference. 02 checks digest syntax before staging it.
  const imageDigest = route.pin.reference.split('@').slice(1).join('@')
  return { kind: 'container', slot, imageDigest }
}

function stageAsset(
  ports: UpdateStagingPorts,
  place: Placement,
  route: AssetRoute,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  place.verify()
  return ports.stageArtifact(place, route, signal)
}

/**
 * Stage both exact model assets, then let the existing owned runner report its readiness check.
 * @param ports The bound verified staging and model adapters.
 * @param place The successor's isolated placement.
 * @param plan The already admitted pair, including its exact weight revision.
 * @param signal Bounds serialized staging and check.
 * @returns The checked model's outcome and observed speed.
 */
async function stageModel(
  ports: UpdateStagingPorts,
  place: Placement,
  plan: ProcessingPairPlan,
  signal: AbortSignal,
) {
  const executable = await stageAsset(
    ports,
    place,
    routeFor('search-model', plan.searchModel),
    signal,
  )
  const weights = await stageAsset(
    ports,
    place,
    { kind: 'native', slot: 'search-weights', pin: plan.searchModel.weights },
    signal,
  )
  signal.throwIfAborted()
  const check = await ports.checkModel(place, executable, weights, signal)
  if (check.state !== 'ready')
    throw new PreparationFailure(
      check.state === 'unavailable' ? check.reason : 'processor-unavailable',
    )
  return check
}

function scopedStore<Store>(
  process: VectorProcess,
  bind: (target: OwnedProcessEndpoint) => Store,
  placement: Placement,
) {
  return async <T>(use: (store: Store, active: AbortSignal) => Promise<T>, signal: AbortSignal) => {
    placement.verify()
    const outcome = await process.withProcess(async (target, active) => {
      active.throwIfAborted()
      if (!(await target.isOwned())) throw new PreparationFailure('ownership-unproven')
      active.throwIfAborted()
      return use(bind(target), active)
    }, signal)
    signal.throwIfAborted()
    if (outcome.kind === 'ok') return outcome.value
    throw new PreparationFailure(outcome.kind === 'failed' ? outcome.reason : 'cancelled')
  }
}

/**
 * Hold the old process only per request, never for the whole transfer: it still serves searches.
 * @param ports The private, authenticated point operations.
 * @param from The authoritative old placement.
 * @param to The separate, unpublished successor.
 * @param artifact The successor's published and verified vector store artifact.
 * @param signal Bounds both readiness and copy leases.
 */
async function copyBetween(
  ports: UpdateStagingPorts,
  from: Placement,
  to: Placement,
  artifact: Asset,
  signal: AbortSignal,
) {
  const read = scopedStore(ports.vectorStore(from), ports.source, from)
  const write = scopedStore(ports.vectorStore(to, artifact), ports.destination, to)
  // Even an empty old store must pass the successor's own readiness trial before it can serve.
  await write(() => Promise.resolve(), signal)
  await copyOwnedQdrantPoints(
    {
      collections: (s) => read((store, active) => store.collections(active), s),
      count: (name, s) => read((store, active) => store.count(name, active), s),
      scroll: (name, page, s) => read((store, active) => store.scroll(name, page, active), s),
    },
    {
      create: (collection, s) => write((store, active) => store.create(collection, active), s),
      count: (name, s) => write((store, active) => store.count(name, active), s),
      write: (name, points, s) => write((store, active) => store.write(name, points, active), s),
      query: (name, trial, s) => write((store, active) => store.query(name, trial, active), s),
    },
    signal,
  )
}

function failureReason(error: unknown) {
  if (error instanceof PointCopyFailure) return error.reason
  if (error instanceof ProcessingAssetFailure) return error.code
  if (error instanceof PreparationFailure) return error.message
  return 'processor-unavailable'
}

async function stillOwns(ports: UpdateStagingPorts, proof: Placement) {
  try {
    const now = await ports.locate(proof.slot)
    return owns(now, proof.slot) && now.placement.dataIdentity === proof.dataIdentity
  } catch {
    return false
  }
}

/**
 * Prepare only the approved pair in its own empty slot and leave the serving version untouched.
 * @param ports The private artifact, checked process and authenticated point adapters.
 * @param previousSlot The profile's still-serving placement.
 * @param nextSlot The acknowledged, separate successor placement.
 * @param plan The exact eligible pin pair from the acknowledged change.
 * @param signal The update's stop signal.
 * @returns Per-part proof for the switching write, or the failed part and safe cause.
 */
export async function prepareUpdate(
  ports: UpdateStagingPorts,
  previousSlot: string,
  nextSlot: string,
  plan: ProcessingPairPlan,
  signal: AbortSignal,
): Promise<
  | { kind: 'checked'; parts: CheckedUpdate; stillOwned(): Promise<boolean> }
  | { kind: 'failed'; failure: UpdateFailure }
> {
  let part: Part = 'vector-store'
  try {
    signal.throwIfAborted()
    const previous = await ports.locate(previousSlot)
    const next = await ports.locate(nextSlot)
    if (!owns(previous, previousSlot) || next.kind !== 'absent')
      throw new PreparationFailure('ownership-unproven')
    signal.throwIfAborted()
    const place = await ports.createStage(nextSlot, signal)
    const owned = owns({ kind: 'owned', placement: place }, nextSlot)
    if (!owned || !distinct(previous.placement, place))
      throw new PreparationFailure('ownership-unproven')
    part = 'search-model'
    const model = await stageModel(ports, place, plan, signal)
    part = 'vector-store'
    const vector = await stageAsset(ports, place, routeFor(part, plan.vectorStore), signal)
    await copyBetween(ports, previous.placement, place, vector, signal)
    return {
      kind: 'checked',
      parts: { 'search-model': model, 'vector-store': { state: 'ready' } },
      async stillOwned() {
        const old = await stillOwns(ports, previous.placement)
        return old && (await stillOwns(ports, place))
      },
    }
  } catch (error) {
    return { kind: 'failed', failure: { part, reason: failureReason(error) } }
  }
}

/**
 * Require two distinct live placement proofs before and after stopping; never erase the current slot.
 * @param ports The existing placement, process and owned removal adapters.
 * @param retiredSlot The operation's authorised obsolete placement.
 * @param currentSlot The authoritative placement which must be preserved.
 * @returns Whether exact owned retirement or absence was proved.
 */
export async function retireUpdatePlacement(
  ports: UpdateStagingPorts,
  retiredSlot: string,
  currentSlot: string,
) {
  if (retiredSlot === currentSlot) return false
  try {
    const candidate = await ports.locate(retiredSlot)
    if (candidate.kind === 'absent') return true
    if (!owns(candidate, retiredSlot)) return false
    const current = await ports.locate(currentSlot)
    if (!owns(current, currentSlot) || !distinct(candidate.placement, current.placement))
      return false
    if (!(await ports.stop(candidate.placement))) return false
    const checkedCurrent = await ports.locate(currentSlot)
    if (!owns(checkedCurrent, currentSlot)) return false
    if (checkedCurrent.placement.dataIdentity !== current.placement.dataIdentity) return false
    candidate.placement.verify()
    return await ports.remove(candidate.placement, checkedCurrent.placement)
  } catch {
    return false
  }
}
