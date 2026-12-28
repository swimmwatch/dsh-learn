import { randomUUID } from 'node:crypto'

import type { StorageUnavailableReason } from '../../types.ts'
import {
  PROCESSING_CHANGE_SUBJECT,
  processingChange,
  type ProcessingChangeKind,
  type ProcessingConfirmation,
  type ProcessingInteraction,
} from '../model/processing-change.ts'

type StorageFailure = { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
type Busy = {
  kind: 'environment-busy'
  environment: 'processing'
  pendingChange: ReturnType<typeof processingChange>
}
type Inspection<Plan> =
  | { kind: 'new'; detail: string; basis: string; plan: Plan }
  | { kind: 'resume'; basis: string; plan: Plan }
  | { kind: 'already-applied' }
  | {
      kind: 'precondition-failed'
      failedChecks: readonly {
        code: 'environment-not-ready'
        detail: string
        moduleIds: readonly []
        stepIds: readonly []
      }[]
    }
  | Busy
  | StorageFailure

const aborted = { kind: 'ABORTED' } as const
const changed = { result: 'consequences-changed', confirmationId: null } as const
const outcomeUnknown = { kind: 'TOOL_OUTCOME_UNKNOWN' } as const
const cancelled = (signal: AbortSignal) => signal.aborted

type Acknowledgement<T> =
  | T
  | { kind: 'unknown' }
  | { kind: 'duplicate-call' }
  | typeof aborted
  | { kind: 'write-failed'; reason: 'backend-error' | 'disk-full' }
  | StorageFailure

interface Decision<Plan> {
  change: ProcessingChangeKind
  plan: Plan
  confirmationId: string | null
}

export interface ProcessingAdmissionPorts<Plan, View, Effect> {
  // Classify exact resume vs. active work from settled profile data. The basis covers all
  // admission-relevant facts, including facts not printed in the sanitized learner preview.
  inspect(change: ProcessingChangeKind, signal: AbortSignal): Promise<Inspection<Plan>>
  withinProfile<T>(
    work: (active: AbortSignal) => Promise<T>,
    signal: AbortSignal,
  ): Promise<T | undefined>
  // Persist the immutable reply once for the call ID. Never reuse an earlier reply as a grant.
  writeConfirmation(
    record: ProcessingConfirmation,
    signal: AbortSignal,
  ): Promise<Acknowledgement<{ kind: 'confirmed' }>>
  declineInstall(
    confirmationId: string,
    signal: AbortSignal,
  ): Promise<Acknowledgement<{ kind: 'confirmed' }>>
  // For a new start, acknowledge the deciding pendingChange and accepted install choice (if
  // applicable). A resume must still claim the current slot, not overwrite the old approval.
  decide(
    intent: Decision<Plan>,
    signal: AbortSignal,
  ): Promise<Acknowledgement<{ kind: 'confirmed'; effect: Effect }>>
  // The write port fences an unknown outcome before returning it. Reopen/read actual authority
  // outside the old ordering scope; recovery, not this invocation, owns any ambiguous effects.
  readAfterReopen(change: ProcessingChangeKind): Promise<{ kind: 'read' } | StorageFailure>
  readEnvironment(): Promise<{ kind: 'view'; view: View } | StorageFailure>
  // Accept the acknowledged work into the owned lifecycle without a chat cancellation signal.
  dispatch(effect: Effect): void
}

type Answer = {
  result: 'applied' | 'already-applied' | 'declined' | 'no-answer' | 'consequences-changed'
  confirmationId: string | null
  learnerText?: string
}

/**
 * Ask and obtain permission without holding a profile slot; decide only with fresh ordered evidence.
 * @param ports The ready profile's preview, ordering, acknowledgement, readback and owned work ports.
 * @param now First receipt time of an explicit native answer, before any permission or queue delay.
 * @returns Admission for the four processing operations, without tool registration or store access.
 */
export function createProcessingAdmission<Plan, View, Effect>(
  ports: ProcessingAdmissionPorts<Plan, View, Effect>,
  now = () => new Date().toISOString(),
) {
  async function answer({ result, confirmationId, learnerText = '' }: Answer) {
    const read = await ports.readEnvironment()
    if (read.kind !== 'view') return read
    return {
      kind: 'answer',
      answer: {
        result,
        confirmationId,
        learnerText: learnerText === '' ? null : learnerText,
        approvedParts: result === 'applied' && confirmationId !== null ? ['main' as const] : [],
        changeNumber: null,
        proposal: null,
        operation: null,
        queue: null,
        practice: null,
        gapChoice: null,
        failedSessions: [],
        processingEnvironment: read.view,
      },
    } as const
  }

  async function decide(intent: Decision<Plan>, signal: AbortSignal) {
    if (signal.aborted) return aborted
    const decided = await ports.decide(intent, signal)
    if (decided.kind !== 'confirmed') return decided
    return {
      result: 'applied',
      confirmationId: intent.confirmationId,
      effect: decided.effect,
    } as const
  }

  async function finish(
    change: ProcessingChangeKind,
    completed: Awaited<ReturnType<typeof decide>> | Answer | Busy | undefined,
  ) {
    if (!completed) return aborted
    if ('effect' in completed) {
      // The deciding acknowledgement survives a late caller abort and precedes separate readback.
      ports.dispatch(completed.effect)
    }
    if ('result' in completed) return answer(completed)
    if (completed.kind === 'unknown') {
      const reopened = await ports.readAfterReopen(change)
      return reopened.kind === 'read' ? outcomeUnknown : reopened
    }
    return completed.kind === 'duplicate-call' ? outcomeUnknown : completed
  }

  async function recordReply(
    record: ProcessingConfirmation,
    change: ProcessingChangeKind,
    plan: Plan,
    active: AbortSignal,
  ) {
    const written = await ports.writeConfirmation(record, active)
    if (written.kind !== 'confirmed') return written
    const { confirmationId } = record
    if (record.answers[0].approved) return decide({ change, confirmationId, plan }, active)
    if (change === 'install-processing') {
      if (cancelled(active)) return aborted
      const choice = await ports.declineInstall(confirmationId, active)
      if (choice.kind !== 'confirmed') return choice
    }
    return { result: 'declined', confirmationId } as const
  }

  /**
   * Bind the answer to the shown facts, then compare them after both human decisions.
   * @param change Exact operation requested by the caller.
   * @param expected Snapshot of the text and admission evidence before asking.
   * @param expected.basis Opaque comparison key for eligibility and exact owned plan facts.
   * @param expected.detail Exact sanitized server disclosure to present.
   * @param interaction Its own live caller's native question and approval ports.
   * @param signal Caller cancellation before the deciding write.
   * @returns The admitted work, the answered but unapplied view, or a typed refusal.
   */
  async function confirmNew(
    change: ProcessingChangeKind,
    expected: { basis: string; detail: string },
    interaction: ProcessingInteraction,
    signal: AbortSignal,
  ) {
    const { sessionId, callId } = interaction
    if (!sessionId) return { kind: 'confirmation-unavailable', reason: 'no-live-agent' } as const
    const reply = await interaction.ask(change, expected.detail, signal)
    if (cancelled(signal)) return aborted
    if (reply.kind === 'no-answer') {
      return answer({
        result: 'no-answer',
        confirmationId: null,
        ...(reply.learnerText === undefined ? {} : { learnerText: reply.learnerText }),
      })
    }
    if (!('shown' in reply)) return reply
    const approved = reply.kind === 'approved'
    const answeredAt = now()
    if (approved) {
      const granted = await interaction.approve(change, signal)
      if (cancelled(signal)) return aborted
      if (!granted) return { kind: 'permission-denied', action: change } as const
    }
    const completed = await ports.withinProfile(async (active) => {
      const current = await ports.inspect(change, active)
      if (active.aborted) return aborted
      if (current.kind === 'environment-busy' || current.kind === 'storage-unavailable')
        return current
      if (current.kind === 'resume')
        return {
          kind: 'environment-busy',
          environment: 'processing',
          pendingChange: processingChange(change),
        } as const
      if (
        current.kind !== 'new' ||
        current.basis !== expected.basis ||
        current.detail !== expected.detail
      )
        return changed
      return recordReply(
        {
          confirmationId: randomUUID(),
          courseId: null,
          subject: { kind: PROCESSING_CHANGE_SUBJECT, change: processingChange(change) },
          shown: reply.shown,
          answers: [{ kind: 'decision', part: 'main', approved }],
          sessionId,
          callId,
          answeredAt,
        },
        change,
        current.plan,
        active,
      )
    }, signal)
    return finish(change, completed)
  }

  async function resume(change: ProcessingChangeKind, basis: string, signal: AbortSignal) {
    const completed = await ports.withinProfile(async (active) => {
      const current = await ports.inspect(change, active)
      if (active.aborted) return aborted
      if (current.kind === 'environment-busy' || current.kind === 'storage-unavailable')
        return current
      if (current.kind === 'already-applied')
        return { result: 'already-applied', confirmationId: null } as const
      if (current.kind !== 'resume' || current.basis !== basis) return changed
      return decide({ change, plan: current.plan, confirmationId: null }, active)
    }, signal)
    return finish(change, completed)
  }

  return async (
    change: ProcessingChangeKind,
    interaction: ProcessingInteraction,
    signal: AbortSignal,
  ) => {
    if (cancelled(signal)) return aborted
    const initial = await ports.inspect(change, signal)
    if (cancelled(signal)) return aborted
    switch (initial.kind) {
      case 'already-applied':
        return answer({ result: 'already-applied', confirmationId: null })
      case 'resume':
        return resume(change, initial.basis, signal)
      case 'new':
        return confirmNew(
          change,
          { basis: initial.basis, detail: initial.detail },
          interaction,
          signal,
        )
      default:
        return initial
    }
  }
}
