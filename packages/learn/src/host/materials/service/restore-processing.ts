import { type BigIntStats, mkdtempSync, renameSync } from 'node:fs'
import { join } from 'node:path'

import type { StorageUnavailableReason } from '../../types.ts'
import type { ProcessingInteraction } from '../model/processing-change.ts'
import type { ProcessingPairPlan } from '../model/processing-eligibility.ts'
import {
  createProcessingAdmission,
  type ProcessingAdmissionPorts,
} from './admit-processing-change.ts'
import { stageProcessingArtifact } from './processing-artifacts.ts'
import {
  assetIdentity,
  processingAssetFailure,
  type ProcessingAssetSlot,
  type ProcessingProfileDirectory,
  requireAssetOwnership,
  sameAssetIdentity,
} from './processing-asset-layout.ts'
import type { ProcessingProcess, ProcessingProcessPort } from './processing-process.ts'
import {
  type CheckedProcessingPart,
  checkProcessingPart,
  type LiveProcessingProof,
  type ProcessingCheck,
  type ProcessingChecks,
  recheckProcessingPart,
} from './processing-recheck.ts'

const action = 'restore-processing' as const
const searchParts = ['vector-store', 'search-model'] as const
const aborted = { kind: 'ABORTED' } as const
const confirmed = { kind: 'confirmed' } as const
const stopUnconfirmed = { kind: 'stop-unconfirmed' } as const
const stale = { kind: 'stale' } as const
const cancelled = (signal: AbortSignal) => signal.aborted

const reasons = {
  'processor-unavailable': 'Нет ответа от компонента',
  'authentication-failed': 'Компонент не принял ключ',
  'ownership-unproven': 'Не подтверждено владение запущенным компонентом или его файлами',
  'storage-error': 'Ошибка хранилища. Проверьте свободное место',
  'free-memory':
    'Сейчас недостаточно свободной памяти. Закройте другие программы и повторите проверку',
  'missing-processor-instructions':
    'Процессору не хватает инструкций. В виртуальной машине их мог скрыть её владелец',
  'missing-assets': 'Файлы компонента отсутствуют или не прошли проверку',
  'damaged-vector-data': 'Повреждённые данные не позволяют Qdrant запуститься',
} as const
const names = { 'vector-store': 'Qdrant', 'search-model': 'Модель поиска Qwen' } as const
const assetNames = {
  'vector-store': 'Qdrant',
  'search-model': 'llama-server',
  'search-weights': 'веса Qwen',
} as const

type Fault = keyof typeof reasons
type RestorableState = 'ready' | 'partially-ready' | 'unavailable'
type Pending = { kind: 'install' | 'restore' | 'update' | 'remove'; operationId: string }
type StoreFailure = { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
type Acknowledgement =
  | { kind: 'confirmed' }
  | typeof stale
  | { kind: 'unknown' }
  | { kind: 'write-failed'; reason: 'backend-error' | 'disk-full' }
  | StoreFailure

type PartFacts<Part extends CheckedProcessingPart> =
  | { readonly state: 'ready' }
  | {
      readonly state: 'unready'
      readonly fault: Part extends 'vector-store' ? Fault : Exclude<Fault, 'damaged-vector-data'>
      readonly missingAssets: readonly ProcessingAssetSlot[]
      // Borrowed from the existing process owner, never a request to start a part.
      readonly live?: LiveProcessingProof
    }
type Snapshot = {
  kind: 'snapshot'
  // Covers the settled record and exact installation, configuration and prerequisite evidence.
  basis: string
  state: RestorableState | 'not-installed' | 'stopped' | 'installing' | 'updating' | 'removing'
  pendingChange: Pending | null
  parts: { readonly [Part in CheckedProcessingPart]: PartFacts<Part> }
  eligibility: ProcessingPairPlan | null
}
type NativePair = {
  vectorStore: Extract<ProcessingPairPlan['vectorStore'], { installation: 'native' }>
  searchModel: Extract<ProcessingPairPlan['searchModel'], { installation: 'native' }>
}
type Stage = typeof stageProcessingArtifact
type NativeAsset = Extract<Parameters<Stage>[1], { kind: 'native' }>
type Placements = Partial<Record<ProcessingAssetSlot, string>>
type Ready = Extract<ProcessingCheck, { state: 'ready' }>
type Observation = { part: CheckedProcessingPart } & (
  Ready | { state: 'unavailable'; reason: Fault }
)
type RepairPart = {
  part: CheckedProcessingPart
  fault: Fault
  assets: readonly NativeAsset[]
}
type RestorePlan = { prior: RestorableState; coversAll: boolean; work: readonly RepairPart[] }
type Effect = { operationId: string; plan: RestorePlan }
type Runner = Pick<ProcessingProcess, 'stop' | 'withProcess'>
type Terminal = Acknowledgement | typeof stopUnconfirmed
type Settlement = Terminal | { kind: 'settlement-unread'; failure: StoreFailure }
type LiveRestore = {
  operationId: string
  prior: RestorableState
  stop: AbortController
  done: Promise<Terminal>
  retryable: boolean
}
type Authority = typeof confirmed | StoreFailure | typeof stale
type Attempt = { placements: Placements; runner?: Runner }

export interface ProcessingRestorePorts<View> extends Omit<
  ProcessingAdmissionPorts<RestorePlan, View, Effect>,
  'inspect' | 'dispatch'
> {
  // Unreadable records and unrecognized generations return storage-unavailable, not a snapshot.
  read(signal: AbortSignal): Promise<Snapshot | StoreFailure>
  publishRecheck(
    basis: string,
    observations: readonly Observation[],
    state: RestorableState,
    signal: AbortSignal,
  ): Promise<Acknowledgement>
  // These writes match the exact pending ID under native ordering; unknown is already fenced.
  recordPart(
    operationId: string,
    observation: Observation,
    placements: Placements,
  ): Promise<Acknowledgement>
  finish(operationId: string, state: RestorableState): Promise<Acknowledgement>
  readonly profile: ProcessingProfileDirectory
  readonly staging: Parameters<Stage>[2]
  readonly checks: ProcessingChecks
  // Use only the exact owned installed files and staged additions for this admitted work.
  // The runner's stop must retire only the candidate of this attempt, never an unrelated user.
  openProcess(operationId: string, part: CheckedProcessingPart, placements: Placements): Runner
  readonly vectorData?: {
    readonly parent: ProcessingProfileDirectory
    readonly lock: ProcessingProcessPort['lock']
    // Must corroborate corruption from this operation's in-place start, for this exact directory.
    // Generic exit, HTTP/disk failure or a stored reason alone is not proof.
    corroborateDamage(
      operationId: string,
      directory: string,
      signal: AbortSignal,
    ): Promise<BigIntStats | undefined>
  }
}

const problem = (detail: string) => ({
  kind: 'precondition-failed' as const,
  failedChecks: [
    { code: 'environment-not-ready' as const, detail, moduleIds: [], stepIds: [] },
  ] as const,
})

const installed = (state: Snapshot['state']) =>
  state === 'unavailable' || state === 'partially-ready' || state === 'ready'

function partDetail(part: CheckedProcessingPart, fault: Fault) {
  return `${names[part]}: ${reasons[fault]}`
}

function failedLocalEffect(error: unknown, signal: AbortSignal) {
  const { code } = processingAssetFailure(error, signal)
  const assetFaults: Partial<Record<typeof code, Fault>> = {
    'disk-full': 'storage-error',
    ownership: 'ownership-unproven',
    integrity: 'missing-assets',
  }
  return { state: 'unavailable', reason: assetFaults[code] ?? 'processor-unavailable' } as const
}

function missingAssets(
  part: CheckedProcessingPart,
  missing: readonly ProcessingAssetSlot[],
  pair: NativePair,
): NativeAsset[] {
  const slots = {
    'vector-store': ['vector-store'],
    'search-model': ['search-model', 'search-weights'],
  } as const
  const pins = {
    'vector-store': pair.vectorStore.pin,
    'search-model': pair.searchModel.pin,
    'search-weights': pair.searchModel.weights,
  }
  const needed = slots[part].filter((slot) => missing.includes(slot))
  return needed.map((slot) => ({ kind: 'native', slot, pin: pins[slot] }))
}

function repairable(fault: Fault) {
  return (
    fault === 'processor-unavailable' ||
    fault === 'authentication-failed' ||
    fault === 'missing-assets' ||
    fault === 'damaged-vector-data'
  )
}

function repairs(snapshot: Snapshot, pair: NativePair) {
  return searchParts.flatMap((part): RepairPart[] => {
    const facts = snapshot.parts[part]
    if (facts.state === 'ready' || !repairable(facts.fault)) return []
    const fault = facts.fault
    const assets = missingAssets(part, facts.missingAssets, pair)
    if (fault === 'missing-assets' && assets.length === 0) return []
    return [{ part, fault, assets }]
  })
}

function describeRepair({ part, fault, assets }: RepairPart) {
  const start =
    fault === 'damaged-vector-data'
      ? 'Проверить данные на месте; только при доказанном повреждении отложить свой каталог и запустить Qdrant заново.'
      : 'Запустить компонент и проверить его готовность.'
  const download =
    assets.length === 0
      ? 'Новой загрузки нет.'
      : `Загрузить только недостающие файлы: ${assets
          .map(
            ({ slot, pin }) =>
              `${assetNames[slot]} (${pin.byteLength === null ? 'размер неизвестен' : `${String(pin.byteLength)} байт`})`,
          )
          .join(', ')}.`
  return `${partDetail(part, fault)}. ${start} ${download}`
}

const nativeEligibility = (
  pair: ProcessingPairPlan | null,
): pair is NativePair & ProcessingPairPlan =>
  pair?.vectorStore.installation === 'native' && pair.searchModel.installation === 'native'

/**
 * Plan from settled local evidence: an install, an incompatible pair or a running change is not repair.
 * @param snapshot The current store and existing process observation.
 * @returns The existing admission port's preview, no-op or exact reason for refusal.
 */
function preview(snapshot: Snapshot | StoreFailure) {
  if (snapshot.kind !== 'snapshot') return snapshot
  const { state, pendingChange, eligibility } = snapshot
  if (pendingChange)
    return {
      kind: 'environment-busy',
      environment: 'processing',
      pendingChange: { kind: pendingChange.kind },
    } as const
  if (!installed(state)) return problem('Среда не установлена. Сначала установите среду обработки.')
  const unavailable = searchParts.flatMap((part) => {
    const facts = snapshot.parts[part]
    return facts.state === 'ready' ? [] : [{ part, fault: facts.fault }]
  })
  if (unavailable.length === 0) return { kind: 'already-applied' } as const
  const detail = unavailable.map(({ part, fault }) => partDetail(part, fault)).join('; ')
  if (unavailable.some(({ fault }) => fault === 'missing-processor-instructions'))
    return problem(detail)
  if (!nativeEligibility(eligibility))
    return problem(`${detail}. Нет подтверждённого маршрута для пары.`)
  const work = repairs(snapshot, eligibility)
  if (work.length === 0) return problem(detail)
  const plan: RestorePlan = {
    prior: state,
    work,
    coversAll: work.length === unavailable.length,
  }
  const basis = JSON.stringify([snapshot.basis, plan])
  const rest = unavailable.filter(({ part }) => !work.some((entry) => entry.part === part))
  const details = [
    ...work.map(describeRepair),
    ...rest.map(({ part, fault }) => partDetail(part, fault)),
  ]
  return { kind: 'new', basis, detail: details.join('\n'), plan } as const
}

/**
 * Never infer corruption from a generic startup or storage failure. Re-prove identity under the
 * same exclusive slot the process owner uses, and retain the whole directory without deleting it.
 * @param vector Existing process lock and exact owned-data evidence for the in-place attempt.
 * @param operationId Settled restore marker associated with that attempt.
 * @param stillPending Re-read the recognized generation and exact operation after acquiring the slot.
 * @param signal The restore lifetime, not a tool invocation lifetime.
 * @returns The exact move or the reason that no mutation was attempted.
 */
async function setAsideDamagedData(
  vector: NonNullable<ProcessingRestorePorts<unknown>['vectorData']>,
  operationId: string,
  stillPending: () => Promise<Authority>,
  signal: AbortSignal,
) {
  const unchanged = { kind: 'unchanged' } as const
  const { parent } = vector
  const name = 'data'
  const directory = join(parent.path, name)
  parent.verify()
  const slot = await vector.lock(directory)
  if (!slot) return unchanged
  try {
    if ((await slot.read()) !== 'empty') return unchanged
    const evidence = await vector.corroborateDamage(operationId, directory, signal)
    const authority = await stillPending()
    if (authority.kind !== 'confirmed') return authority
    if (!evidence) return unchanged
    parent.verify()
    const current = assetIdentity(directory)
    if (!current?.isDirectory() || !sameAssetIdentity(evidence, current)) return unchanged
    requireAssetOwnership(parent, name, join(directory, '.dsh-learn-owner'), current)
    signal.throwIfAborted()
    const setAside = mkdtempSync(join(parent.path, 'damaged-data-'))
    // Do not clean up if rename has an uncertain outcome. No existing destination is reused.
    renameSync(directory, join(setAside, name))
    return { kind: 'moved' } as const
  } finally {
    slot.release()
  }
}

/**
 * Keep the confirmed repair lifetime separate from the question and the authenticated recheck.
 * @param ports The profile's native acknowledgement, exact local parts and current projection.
 * @returns Request and exact-operation stop compensation; no tool/Host registration.
 */
export function createProcessingRestore<View>(ports: ProcessingRestorePorts<View>) {
  let live: LiveRestore | undefined

  async function ownsPending(operationId: string, signal: AbortSignal): Promise<Authority> {
    const snapshot = await ports.read(signal)
    if (snapshot.kind !== 'snapshot') return snapshot
    const pending = snapshot.pendingChange
    return pending?.kind === 'restore' && pending.operationId === operationId ? confirmed : stale
  }

  async function settle(operationId: string, state: () => RestorableState): Promise<Settlement> {
    // Stop cancels repair effects, not their terminal write. Use the existing profile order to
    // recheck authority and to exclude a different change between that check and settlement.
    const lifetime = new AbortController().signal
    const result = await ports.withinProfile(async (active) => {
      const authority = await ownsPending(operationId, active)
      if (active.aborted) return stopUnconfirmed
      // This call did not attempt a write. Unlike a failure from finish, the read can be retried
      // under the same ordered scope after storage recovers, without any repair effects.
      if (authority.kind === 'storage-unavailable' && authority.reason === 'read-failed')
        return { kind: 'settlement-unread', failure: authority } as const
      if (authority.kind !== 'confirmed') return authority
      return ports.finish(operationId, state())
    }, lifetime)
    return result ?? stopUnconfirmed
  }

  async function check(runner: Runner, part: CheckedProcessingPart, signal: AbortSignal) {
    const result = await runner.withProcess(
      (target, active) => checkProcessingPart(part, target, ports.checks, active),
      signal,
    )
    if (result.kind === 'ok') return result.value
    if (result.kind === 'cancelled') return { state: 'cancelled' } as const
    const reason = result.reason === 'unavailable' ? 'processor-unavailable' : result.reason
    return { state: 'unavailable', reason } as const
  }

  const failedStartup = (observed: Awaited<ReturnType<typeof check>>) =>
    observed.state === 'unavailable' && observed.reason === 'processor-unavailable'

  async function retire(attempt: Attempt) {
    const { runner } = attempt
    if (!runner) return true
    if ((await runner.stop()).kind !== 'ok') return false
    delete attempt.runner
    return true
  }

  async function start(
    operationId: string,
    part: CheckedProcessingPart,
    attempt: Attempt,
    signal: AbortSignal,
  ) {
    signal.throwIfAborted()
    const runner = ports.openProcess(operationId, part, attempt.placements)
    attempt.runner = runner
    return check(runner, part, signal)
  }

  /**
   * Retry a previously disclosed damaged Qdrant only after its ordinary check on the old directory.
   * @param operationId The deciding ID for both attempts.
   * @param work The specific admitted part and assets, never a global install request.
   * @param attempt The current attempt's exact staged placements and runner, if already opened.
   * @param signal The restore cancellation signal.
   * @returns A real check result, or an interruption that forbids publication.
   */
  async function execute(
    operationId: string,
    work: RepairPart,
    attempt: Attempt,
    signal: AbortSignal,
  ) {
    const { part, fault, assets } = work
    try {
      for (const asset of assets) {
        const placed = await stageProcessingArtifact(ports.profile, asset, ports.staging, signal)
        attempt.placements[asset.slot] = placed.directory
      }
      const observed = await start(operationId, part, attempt, signal)
      const vector = ports.vectorData
      if (fault !== 'damaged-vector-data' || !vector || signal.aborted) return observed
      if (!failedStartup(observed)) return observed
      if (!(await retire(attempt))) return stopUnconfirmed
      const move = await setAsideDamagedData(
        vector,
        operationId,
        () => ownsPending(operationId, signal),
        signal,
      )
      if (move.kind === 'moved') return await start(operationId, part, attempt, signal)
      if (move.kind === 'unchanged') return { state: 'unavailable', reason: fault } as const
      return move
    } catch (error) {
      return failedLocalEffect(error, signal)
    }
  }

  /**
   * Publish each checked part before the next start. Do not retire a part after its ready acknowledgement.
   * @param operationId Exact, durably acknowledged pending restore.
   * @param work Next nonready part selected by the approved plan.
   * @param signal Cancellation of this live operation only.
   * @returns Acknowledgement of the part result, cancellation or a fenced failure.
   */
  async function repairPart(operationId: string, work: RepairPart, signal: AbortSignal) {
    const attempt: Attempt = { placements: {} }
    const result = await execute(operationId, work, attempt, signal)
    if ('kind' in result) return result
    if (signal.aborted || result.state === 'cancelled') {
      if (!(await retire(attempt))) return stopUnconfirmed
      return { kind: 'cancelled' } as const
    }
    if (result.state === 'unavailable' && !(await retire(attempt))) return stopUnconfirmed
    const recorded = await ports.recordPart(
      operationId,
      { part: work.part, ...result },
      attempt.placements,
    )
    // Unknown is not a failed write: the observed process might already be acknowledged as ready.
    if (recorded.kind === 'write-failed' && !(await retire(attempt))) return stopUnconfirmed
    if (recorded.kind !== 'confirmed') return recorded
    return { kind: 'recorded', ready: result.state === 'ready' } as const
  }

  /**
   * Preserve the previous aggregate state on stop/failure; the exact per-part acknowledgements stay.
   * @param effect The admitted plan and its native deciding ID.
   * @param effect.operationId The ID of the deciding acknowledgement.
   * @param effect.plan The immutable plans for only the unavailable parts.
   * @param signal Private operation lifetime.
   * @returns The acknowledged terminal write or a refusal to guess its outcome.
   */
  async function run({ operationId, plan }: Effect, signal: AbortSignal): Promise<Settlement> {
    let state: RestorableState = plan.coversAll ? 'ready' : 'partially-ready'
    for (const work of plan.work) {
      if (signal.aborted) break
      const authority = await ownsPending(operationId, signal)
      if (authority.kind !== 'confirmed') return authority
      const result = await repairPart(operationId, work, signal)
      if (result.kind === 'cancelled') {
        state = plan.prior
        break
      }
      if (result.kind === 'write-failed') return settle(operationId, () => plan.prior)
      if (result.kind !== 'recorded') return result
      if (!result.ready) state = plan.prior
    }
    return settle(operationId, () => (signal.aborted ? plan.prior : state))
  }

  function observeSettlement(lifetime: LiveRestore, pending: Promise<Settlement>) {
    return pending
      .catch(() => stopUnconfirmed)
      .then((outcome) => {
        // The only write-failed result from run is the final write; any failed individual check
        // already retired its unacknowledged runner. Unknown outcomes never reopen in this scope.
        lifetime.retryable = outcome.kind === 'write-failed' || outcome.kind === 'settlement-unread'
        if (outcome.kind === 'settlement-unread') return outcome.failure
        if (live === lifetime && outcome.kind === 'confirmed') live = undefined
        return outcome
      })
  }

  function dispatch(effect: Effect) {
    const stop = new AbortController()
    const lifetime: LiveRestore = {
      operationId: effect.operationId,
      prior: effect.plan.prior,
      stop,
      done: Promise.resolve().then(() => observeSettlement(lifetime, run(effect, stop.signal))),
      retryable: false,
    }
    live = lifetime
  }

  const admit = createProcessingAdmission<RestorePlan, View, Effect>({
    ...ports,
    inspect: async (_, signal) => preview(await ports.read(signal)),
    dispatch,
  })

  async function respondingParts(snapshot: Snapshot, signal: AbortSignal) {
    const observations: Observation[] = []
    let allReady = true
    for (const part of searchParts) {
      const facts = snapshot.parts[part]
      if (facts.state === 'ready') continue
      const proof = facts.live
        ? await recheckProcessingPart(part, facts.live, ports.checks, signal)
        : undefined
      if (proof?.state === 'ready') observations.push({ part, ...proof })
      else allReady = false
    }
    return { observations, allReady }
  }

  /**
   * Record only successful rechecks of already responding parts; no start, replacement or consent.
   * @param signal The profile order borrowed for this observation, released before any question.
   * @returns An acknowledged observation, or no change to the record.
   */
  async function recheck(signal: AbortSignal) {
    const snapshot = await ports.read(signal)
    if (snapshot.kind !== 'snapshot') return snapshot
    if (snapshot.pendingChange || !installed(snapshot.state)) return
    const { observations, allReady } = await respondingParts(snapshot, signal)
    if (signal.aborted) return aborted
    if (observations.length === 0) return
    return ports.publishRecheck(
      snapshot.basis,
      observations,
      allReady ? 'ready' : 'partially-ready',
      signal,
    )
  }

  return {
    async request(interaction: ProcessingInteraction, signal: AbortSignal) {
      if (signal.aborted) return aborted
      const checked = await ports.withinProfile(recheck, signal)
      if (checked?.kind === 'unknown') {
        const reopened = await ports.readAfterReopen(action)
        return reopened.kind === 'read' ? ({ kind: 'TOOL_OUTCOME_UNKNOWN' } as const) : reopened
      }
      if (cancelled(signal)) return aborted
      if (checked && checked.kind !== 'confirmed' && checked.kind !== 'stale') return checked
      return admit(action, interaction, signal)
    },
    async compensate(operationId: string): Promise<Terminal> {
      const active = live
      if (active?.operationId === operationId) {
        active.stop.abort()
        if (active.retryable) {
          active.retryable = false
          active.done = observeSettlement(
            active,
            settle(operationId, () => active.prior),
          )
        }
        return active.done
      }
      const snapshot = await ports.read(new AbortController().signal)
      if (snapshot.kind !== 'snapshot') return snapshot
      // Reopen owns an exact durable marker without a matching live attempt. Never guess its effects.
      return snapshot.pendingChange?.operationId === operationId ? stopUnconfirmed : stale
    },
  }
}
