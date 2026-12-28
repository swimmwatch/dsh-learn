import { isDeepStrictEqual } from 'node:util'

import type { StorageUnavailableReason } from '../../types.ts'
import type { ProcessingEligibility, ProcessingPairPlan } from '../model/processing-eligibility.ts'
import {
  type CheckedUpdate,
  prepareUpdate,
  retireUpdatePlacement,
  type UpdateFailure,
  type UpdateStagingPorts,
} from './processing-update-staging.ts'

type Versions = Readonly<{ vectorStore: string; searchModel: string; weights: string }>
type Serving = Readonly<{
  slot: string
  state: 'ready' | 'partially-ready'
  versions: Versions
}>
type PinnedSuccessor = Readonly<{
  // The canonical release owner supplies a newer pin or null, never a learner's version string.
  versions: Versions
  eligibility: ProcessingEligibility
}>
type Space = Readonly<{
  downloadBytes: number | null
  stagedArtifactBytes: number | null
  currentDataBytes: number | null
  freeDiskBytes: number | null
}>

export const UPDATE_DISK_SHORTAGE = 'update-disk-shortage'
export const UPDATE_ROUTE_UNAVAILABLE = 'update-route-unavailable'
type UpdateRefusal = typeof UPDATE_DISK_SHORTAGE | typeof UPDATE_ROUTE_UNAVAILABLE

const notReady = (detail: string, reason?: UpdateRefusal) => ({
  kind: 'precondition-failed' as const,
  failedChecks: [
    {
      code: 'environment-not-ready',
      detail,
      moduleIds: [],
      stepIds: [],
      ...(reason && { reason }),
    },
  ] as const,
})

const alreadyApplied = { kind: 'already-applied' } as const
const noProvedRoute = notReady(
  'Для новых закреплённых версий нет подтверждённого способа установки.',
  UPDATE_ROUTE_UNAVAILABLE,
)
const bytesOrUnknown = (bytes: number | null) =>
  bytes === null ? 'неизвестно' : `${String(bytes)} байт`

function exactSum(...terms: (number | null)[]) {
  let total = 0
  for (const term of terms) {
    if (term === null || !Number.isSafeInteger(term) || term < 0) return null
    total += term
  }
  return Number.isSafeInteger(total) ? total : null
}

const sameVersions = (a: Versions, b: Versions) =>
  a.vectorStore === b.vectorStore && a.searchModel === b.searchModel && a.weights === b.weights

const plannedVersions = (pair: ProcessingPairPlan): Versions => ({
  vectorStore: pair.vectorStore.pin.version,
  searchModel: pair.searchModel.pin.version,
  weights: pair.searchModel.weights.version,
})

function describeUpdate(
  previous: Versions,
  next: Versions,
  space: Omit<Space, 'freeDiskBytes'>,
  extra: number | null,
) {
  const bothCopies = exactSum(space.currentDataBytes, space.currentDataBytes)
  const download = exactSum(space.downloadBytes)
  const detail =
    `Qdrant: ${previous.vectorStore} → ${next.vectorStore}. ` +
    `Сервер модели: ${previous.searchModel} → ${next.searchModel}. ` +
    `Веса: ${previous.weights} → ${next.weights}. ` +
    `Загрузка: ${bytesOrUnknown(download)}. Две копии базы, оценка: ${bytesOrUnknown(bothCopies)}. ` +
    `Дополнительное место на время обновления: ${bytesOrUnknown(extra)}. ` +
    'До проверки работает прежняя версия; точки переносятся без новых эмбеддингов.'
  if (previous.weights === next.weights) return detail
  return `${detail} Для новой модели потребуется перестроить базы курсов.`
}

/**
 * Project admission from fresh owned source, pin, route and disk evidence, without starting work.
 * @param previous The serving version and checked profile state; not a projected missing part.
 * @param successor The canonical newer pin, including the result from the paired eligibility owner.
 * @param space Current footprint, remaining transfer and temporary build-cost observations.
 * @param space.freeDiskBytes The observed free bytes on the intended staging volume.
 * @returns The update inspection for the common question/permission/decision workflow.
 */
export function inspectProcessingUpdate(
  previous: Serving | null,
  successor: PinnedSuccessor | null,
  { freeDiskBytes, ...footprint }: Space,
) {
  if (!previous) return notReady('Среда обработки не установлена.')
  if (!successor || sameVersions(previous.versions, successor.versions)) return alreadyApplied
  const { installation } = successor.eligibility
  if (!installation) return noProvedRoute
  if (!sameVersions(plannedVersions(installation), successor.versions)) return noProvedRoute
  const extra = exactSum(
    footprint.downloadBytes,
    footprint.stagedArtifactBytes,
    footprint.currentDataBytes,
  )
  if (extra !== null && freeDiskBytes !== null && freeDiskBytes < extra)
    return notReady(
      'Не хватает места для обновления рядом с прежней версией.',
      UPDATE_DISK_SHORTAGE,
    )
  return {
    kind: 'new' as const,
    detail: describeUpdate(previous.versions, successor.versions, footprint, extra),
    basis: JSON.stringify({ previous, installation, footprint }),
    plan: { previous, installation },
  }
}

type Operation = Readonly<{
  operationId: string
  previous: Serving
  nextSlot: string
  installation: ProcessingPairPlan
}>
type StorageFailure = { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
type Authority =
  | { kind: 'pending'; operation: Operation }
  | { kind: 'switched'; operation: Operation }
  | { kind: 'stale' }
  | StorageFailure
type Settlement =
  | { kind: 'confirmed' }
  | { kind: 'stale' }
  | { kind: 'unknown' }
  | { kind: 'write-failed'; reason: 'backend-error' | 'disk-full' }
  | StorageFailure
type StopResult = Settlement | { kind: 'stop-unconfirmed' }
type RunResult =
  | Exclude<StopResult, { kind: 'confirmed' }>
  | { kind: 'confirmed'; retirement?: 'retired' | 'retained' }
  | { kind: 'ABORTED' }

type UpdateAuthority = {
  // "Switched" is affirmative readback of this exact operation and current successor, not absence
  // of pendingChange. No receipt or unknown generation means no authority to retire the old slot.
  read(operationId: string): Promise<Authority>
  // Publish only the checked pair, preserve unrelated parts, and clear pending on the deciding
  // acknowledgement. Cancellation after that acknowledgement cannot revert the new state.
  switchTo(
    operation: Operation,
    checked: CheckedUpdate,
    signal: AbortSignal,
  ): Promise<Settlement | { kind: 'ABORTED' }>
  rollBack(operation: Operation, failure: UpdateFailure | null): Promise<Settlement>
}
type UpdatePorts = {
  staging: UpdateStagingPorts
  // Hold existing profile order, not an open native transaction during effects. The authority's
  // deciding writes use native scopes and fence unknown outcomes. Composition reopens storage
  // before invoking recover().
  withinProfile<T>(work: (authority: UpdateAuthority) => Promise<T>): Promise<T | StorageFailure>
}

const stale = { kind: 'stale' } as const
const aborted = { kind: 'ABORTED' } as const
const confirmed = { kind: 'confirmed' } as const
const unconfirmed = { kind: 'stop-unconfirmed' } as const
const cancelled = (signal: AbortSignal) => signal.aborted

async function readOperation(authority: UpdateAuthority, operationId: string) {
  const found = await authority.read(operationId)
  if ('operation' in found && found.operation.operationId !== operationId) return stale
  return found
}

const pendingOnly = (found: Authority) => (found.kind === 'switched' ? stale : found)

/**
 * Own one update's live cancellation and settling, without inventing a store or startup runner.
 * @param ports The existing profile order/acknowledgement plus owned staging and runtime adapters.
 * @returns Acknowledged work, explicit stop compensation, and authoritative reopen reconciliation.
 */
export function createProcessingUpdate(ports: UpdatePorts) {
  let running: { id: string; abort: AbortController; done: Promise<RunResult> } | undefined

  async function rollback(
    authority: UpdateAuthority,
    operation: Operation,
    failure: UpdateFailure | null,
  ) {
    const retired = await retireUpdatePlacement(
      ports.staging,
      operation.nextSlot,
      operation.previous.slot,
    )
    if (!retired) return unconfirmed
    return authority.rollBack(operation, failure)
  }

  async function retirePrevious(operation: Operation) {
    const retired = await retireUpdatePlacement(
      ports.staging,
      operation.previous.slot,
      operation.nextSlot,
    )
    return retired ? confirmed : unconfirmed
  }

  async function settleSwitch(
    authority: UpdateAuthority,
    operation: Operation,
    ack: Awaited<ReturnType<UpdateAuthority['switchTo']>>,
  ): Promise<RunResult> {
    if (ack.kind === 'confirmed') {
      const retirement = await retirePrevious(operation)
      return {
        kind: 'confirmed',
        retirement: retirement.kind === 'confirmed' ? 'retired' : 'retained',
      }
    }
    if (ack.kind === 'write-failed') {
      const rolledBack = await rollback(authority, operation, null)
      return rolledBack.kind === 'confirmed' ? ack : rolledBack
    }
    return ack
  }

  /**
   * Confirm the exact pending authority after staging; lost acknowledgements allow no effects.
   * @param authority The current ordered profile scope.
   * @param operation The acknowledged operation whose pair was checked.
   * @param staged The independent staging and copy outcome.
   * @param signal The explicit update cancellation signal.
   * @returns The acknowledged settlement or refusal; never a guessed rollback.
   */
  async function finish(
    authority: UpdateAuthority,
    operation: Operation,
    staged: Awaited<ReturnType<typeof prepareUpdate>>,
    signal: AbortSignal,
  ) {
    const snapshot = await readOperation(authority, operation.operationId)
    if (cancelled(signal)) return aborted
    const current = pendingOnly(snapshot)
    if (current.kind !== 'pending') return current
    // This immutable record may be reconstructed with different field order. Every value,
    // including the exact pins and placement slots, still has to match the staged authority.
    if (!isDeepStrictEqual(current.operation, operation)) return stale
    if (staged.kind === 'failed') return rollback(authority, current.operation, staged.failure)
    if (!(await staged.stillOwned())) return unconfirmed
    const ack = await authority.switchTo(current.operation, staged.parts, signal)
    return settleSwitch(authority, current.operation, ack)
  }

  async function execute(operationId: string, signal: AbortSignal): Promise<RunResult> {
    const snapshot = await ports.withinProfile((authority) => readOperation(authority, operationId))
    const found = pendingOnly(snapshot)
    if (found.kind !== 'pending') return found
    const operation = structuredClone(found.operation)
    const staged = await prepareUpdate(
      ports.staging,
      operation.previous.slot,
      operation.nextSlot,
      operation.installation,
      signal,
    )
    return ports.withinProfile((authority) => finish(authority, operation, staged, signal))
  }

  /**
   * Dispatch only from the ordinary admission owner's acknowledged pending-change effect.
   * @param operationId Exact authorised profile operation.
   * @returns The running effect's terminal result.
   */
  function run(operationId: string) {
    if (running) return running.id === operationId ? running.done : Promise.resolve(stale)
    const abort = new AbortController()
    const done = execute(operationId, abort.signal).finally(() => {
      running = undefined
    })
    running = { id: operationId, abort, done }
    return done
  }

  function reconcile(operationId: string, reopened: boolean): Promise<StopResult> {
    return ports.withinProfile(async (authority) => {
      const found = await readOperation(authority, operationId)
      if (found.kind === 'pending') return rollback(authority, found.operation, null)
      if (found.kind === 'switched') return reopened ? retirePrevious(found.operation) : stale
      return found
    })
  }

  /**
   * Explicit stop drains this update; a late stop cannot reverse an acknowledged switch.
   * @param operationId Exact operation obtained from the current stop snapshot.
   * @returns A confirmed outcome or a reason that settlement could not be proved.
   */
  async function stop(operationId: string): Promise<StopResult> {
    const live = running
    if (live?.id === operationId) {
      live.abort.abort()
      const result = await live.done
      if (result.kind !== 'ABORTED') return result
    }
    return reconcile(operationId, false)
  }

  return { run, stop, recover: (operationId: string) => reconcile(operationId, true) }
}
