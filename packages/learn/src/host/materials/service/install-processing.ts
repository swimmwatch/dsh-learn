import type { StorageUnavailableReason } from '../../types.ts'
import type { ProcessingPairPlan } from '../model/processing-eligibility.ts'
import type { ProcessingAdmissionPorts } from './admit-processing-change.ts'
import {
  installProcessingPart,
  partMatches,
  PROCESSING_INSTALL_PARTS,
  type ProcessingPartInstallPorts,
  type ProcessingPartRecord,
  type ProcessingPartStage,
} from './processing-part-install.ts'
import type { ProcessingStopResult } from './stop-processing.ts'

type StorageFailure = { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
type Part = ProcessingPartRecord['part']
type InstalledState = 'ready' | 'partially-ready'
type FinalState = InstalledState | 'stopped'
type Authorization = Readonly<{ basis: string }>
type EligiblePair = Authorization & Readonly<{ plan: ProcessingPairPlan }>
type Active = Authorization & Readonly<{ operationId: string }>
export type ProcessingInstallEffect = Active & EligiblePair

export interface ProcessingInstallSnapshot {
  choice: 'undecided' | 'accepted' | 'declined'
  state: 'not-installed' | 'installing' | FinalState | 'unavailable' | 'removing' | 'updating'
  authorization: Authorization | null
  pending: { kind: 'install' | 'restore' | 'update' | 'remove'; operationId: string } | null
  parts: Readonly<Partial<Record<Part, ProcessingPartRecord>>>
}

const aborted = { kind: 'ABORTED' } as const
const stale = { kind: 'stale' } as const
const unconfirmed = { kind: 'stop-unconfirmed' } as const
type Write = ProcessingStopResult | typeof aborted
type Stop = ReturnType<ProcessingPartInstallPorts['openProcess']>['stop']

export interface ProcessingInstallPorts {
  withinProfile: ProcessingAdmissionPorts<unknown, unknown, unknown>['withinProfile']
  read(
    signal: AbortSignal,
  ): Promise<{ kind: 'current'; snapshot: ProcessingInstallSnapshot } | StorageFailure>
  // Each write compares exact pending operation identity and authorization. A staging checkpoint
  // retains owned placement evidence without marking readiness. Keep it until removal or a new
  // authorized basis, including across a new operation ID for an exact resume.
  recordPart(active: Active, record: ProcessingPartRecord, signal: AbortSignal): Promise<Write>
  finish(active: Active, state: FinalState, signal: AbortSignal): Promise<Write>
  // The write port fences unknown outcomes before returning; the old opening cannot retry.
  readAfterReopen(change: 'install-processing'): Promise<{ kind: 'read' } | StorageFailure>
}

/**
 * Classify exact resumption for ticket 07's inspection; a null candidate is never implicitly eligible.
 * @param snapshot The settled profile observation used for this preview/recheck.
 * @param candidate The freshly eligible complete pair and its exact admission basis, if any.
 * @returns The admission resume variant or undefined for normal new/busy/ineligible classification.
 */
export function resumeProcessingInstall(
  snapshot: ProcessingInstallSnapshot,
  candidate: EligiblePair | null,
) {
  if (snapshot.pending || snapshot.choice !== 'accepted') return
  if (snapshot.state !== 'stopped' && snapshot.state !== 'partially-ready') return
  if (candidate === null || candidate.basis !== snapshot.authorization?.basis) return
  return { kind: 'resume', basis: candidate.basis, plan: candidate } as const
}

function matches(snapshot: ProcessingInstallSnapshot, active: Active) {
  return (
    snapshot.choice === 'accepted' &&
    snapshot.state === 'installing' &&
    snapshot.pending?.kind === 'install' &&
    snapshot.pending.operationId === active.operationId &&
    snapshot.authorization?.basis === active.basis
  )
}

type Work = {
  authority: Active
  cancel: AbortController
  stop?: Stop | undefined
  unwrittenStage?: ProcessingPartStage | undefined
  stopping?: Promise<ProcessingStopResult> | undefined
}
type Job = Work & { done: Promise<Write> }

async function inOrder<T>(
  ports: ProcessingInstallPorts,
  signal: AbortSignal,
  work: (active: AbortSignal) => Promise<T>,
) {
  const result = await ports.withinProfile(work, signal)
  return result ?? aborted
}

async function retire(work: Work): Promise<boolean> {
  if (!work.stop) return true
  const stopped = await work.stop()
  if (stopped.kind !== 'ok') return false
  work.stop = undefined
  return true
}

/**
 * Persist one individual result before moving to the next part or publishing aggregate readiness.
 * @param effect The acknowledged pair and its lifecycle authority.
 * @param work Holds the in-flight part's stop handle until its check is acknowledged.
 * @param part One exact part in the authorized pair.
 * @param previous That part's durable record from the ordered profile read.
 * @param ports The ordered acknowledgement seam.
 * @param parts The part staging and protocol/owned-process adapters.
 * @param opening The ordering lifetime, which still permits acknowledgements after explicit Stop.
 * @param signal Opening and explicit installation cancellation.
 * @returns The acknowledged check state, or the boundary that prevented publication.
 */
async function runNext(
  effect: ProcessingInstallEffect,
  work: Work,
  part: Part,
  previous: ProcessingPartRecord | undefined,
  ports: ProcessingInstallPorts,
  parts: ProcessingPartInstallPorts,
  opening: AbortSignal,
  signal: AbortSignal,
) {
  let stageRefusal: Exclude<Write, { kind: 'confirmed' }> | undefined
  const outcome = await installProcessingPart(
    effect,
    part,
    parts,
    previous,
    async (stage) => {
      work.unwrittenStage = stage
      const saved = await inOrder(ports, opening, (active) =>
        ports.recordPart(work.authority, stage, active),
      )
      if (saved.kind !== 'confirmed') {
        stageRefusal = saved
        return false
      }
      work.unwrittenStage = undefined
      return true
    },
    (stop) => {
      work.stop = stop
    },
    signal,
  )
  if (work.unwrittenStage) return stageRefusal ?? unconfirmed
  if (!outcome || signal.aborted) return aborted
  if (outcome.state === 'failed' && !(await retire(work))) return unconfirmed
  const recorded = await inOrder(ports, signal, (active) =>
    ports.recordPart(work.authority, outcome, active),
  )
  if (recorded.kind !== 'confirmed') return recorded
  // ACK wins if Stop arrived during the native deciding write. Otherwise the stop handle stays live.
  work.stop = undefined
  return { kind: 'recorded', state: outcome.state } as const
}

/**
 * Run only acknowledged install work; native ordering is held for reads/writes, not transfers, checks or drain.
 * @param ports The same-opening profile order, exact writes and reopen readback.
 * @param parts The profile's staging and protocol/owned-process adapters.
 * @param opening The profile opening lifetime, not the invocation which confirmed this change.
 * @returns The install handoff for admission and the compensation callable for Stop.
 */
export function createProcessingInstall(
  ports: ProcessingInstallPorts,
  parts: ProcessingPartInstallPorts,
  opening: AbortSignal,
) {
  const jobs = new Map<string, Job>()

  async function readActive(authority: Active, signal: AbortSignal) {
    const result = await ports.read(signal)
    if (result.kind !== 'current') return result
    return matches(result.snapshot, authority) ? result : stale
  }

  async function run(effect: ProcessingInstallEffect, work: Work): Promise<Write> {
    const signal = AbortSignal.any([opening, work.cancel.signal])
    const read = await inOrder(ports, signal, (active) => readActive(work.authority, active))
    if (read.kind !== 'current') return read
    let failed = false
    for (const part of PROCESSING_INSTALL_PARTS) {
      if (signal.aborted) return aborted
      const previous = read.snapshot.parts[part]
      if (partMatches(part, previous, effect.plan, effect.basis)) continue
      const recorded = await runNext(effect, work, part, previous, ports, parts, opening, signal)
      if (recorded.kind !== 'recorded') return recorded
      if (recorded.state !== 'ready') failed = true
    }
    const state = failed ? 'partially-ready' : 'ready'
    return inOrder(ports, signal, (active) => ports.finish(work.authority, state, active))
  }

  async function finishStop(work: Job): Promise<ProcessingStopResult> {
    const result = await work.done
    if (result.kind === 'unknown') return unconfirmed
    if (result.kind === 'confirmed' || result.kind === 'stale') return stale
    if (opening.aborted || !(await retire(work))) return unconfirmed
    const written = await inOrder(ports, opening, async (active) => {
      const current = await readActive(work.authority, active)
      if (current.kind !== 'current') return current
      if (work.unwrittenStage) {
        // Only a proved unwritten checkpoint may be retried in this opening. Do not lose the
        // published asset by clearing the pending operation first, or retry an unknown write.
        if (result.kind !== 'write-failed') return unconfirmed
        const saved = await ports.recordPart(work.authority, work.unwrittenStage, active)
        if (saved.kind !== 'confirmed') return saved
        work.unwrittenStage = undefined
      }
      return ports.finish(work.authority, 'stopped', active)
    })
    return written.kind === 'ABORTED' ? unconfirmed : written
  }

  async function stopLive(job: Job, operationId: string): Promise<ProcessingStopResult> {
    if (!job.stopping) job.stopping = finishStop(job)
    job.cancel.abort()
    const outcome = await job.stopping
    if (outcome.kind === 'confirmed' || outcome.kind === 'stale') jobs.delete(operationId)
    else if (outcome.kind !== 'unknown') job.stopping = undefined
    return outcome
  }

  return {
    async start(effect: ProcessingInstallEffect) {
      if (jobs.has(effect.operationId)) return stale
      const work: Work = {
        authority: { operationId: effect.operationId, basis: effect.basis },
        cancel: new AbortController(),
      }
      const done = Promise.resolve().then(() => run(effect, work))
      const job = Object.assign(work, { done })
      jobs.set(effect.operationId, job)
      const result = await done
      if (result.kind === 'confirmed' || result.kind === 'stale') jobs.delete(effect.operationId)
      if (result.kind !== 'unknown') return result
      const reopened = await ports.readAfterReopen('install-processing')
      return reopened.kind === 'read' ? ({ kind: 'TOOL_OUTCOME_UNKNOWN' } as const) : reopened
    },
    async stop(operationId: string): Promise<ProcessingStopResult> {
      const job = jobs.get(operationId)
      if (job) return stopLive(job, operationId)
      const read = await inOrder(ports, opening, (active) => ports.read(active))
      if (read.kind === 'ABORTED') return unconfirmed
      if (read.kind !== 'current') return read
      const { pending } = read.snapshot
      if (pending?.kind !== 'install' || pending.operationId !== operationId) return stale
      const dispatched = jobs.get(operationId)
      if (dispatched) return stopLive(dispatched, operationId)
      // There is no live proof for this operation in this opening; orphan reconciliation is separate.
      return unconfirmed
    },
  }
}
