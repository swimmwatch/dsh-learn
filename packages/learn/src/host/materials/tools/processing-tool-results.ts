import type { ProcessingChangeKind } from '../model/processing-change.ts'
import type { projectProcessorsView } from '../model/processors-view.ts'
import type { createProcessingAdmission } from '../service/admit-processing-change.ts'
import type { ProcessingRemovalRefusal } from '../service/remove-processing.ts'
import { UPDATE_DISK_SHORTAGE, UPDATE_ROUTE_UNAVAILABLE } from '../service/update-processing.ts'

export type ProcessingToolView = ReturnType<typeof projectProcessorsView>
type AdmissionOutcome = Awaited<
  ReturnType<
    ReturnType<
      typeof createProcessingAdmission<unknown, ProcessingToolView['environment'], unknown>
    >
  >
>
type AdmissionAnswer = Extract<AdmissionOutcome, { kind: 'answer' }>['answer']
type ChangeAnswer = Pick<
  AdmissionAnswer,
  'result' | 'confirmationId' | 'approvedParts' | 'learnerText' | 'processingEnvironment'
>
type ChangeFailure = Exclude<AdmissionOutcome, { kind: 'answer' }> | ProcessingRemovalRefusal
export type ProcessingChangeResult = { kind: 'answer'; answer: ChangeAnswer } | ChangeFailure
export type ProcessingViewResult =
  | { kind: 'view'; view: ProcessingToolView }
  | Extract<
      ChangeFailure,
      { kind: 'ABORTED' | 'TOOL_OUTCOME_UNKNOWN' | 'storage-unavailable' | 'write-failed' }
    >
  | { kind: 'stop-unconfirmed' }
type Failure = ChangeFailure | { kind: 'stop-unconfirmed' }

const viewPresentation = {
  read: { variant: 'learn_profile_read:processors', next: 'nothing is required' },
  stop: {
    variant: 'learn_stop:processing-environment',
    next: 'report the current processing environment state',
  },
} as const

/**
 * Keep private observation fields outside the wire container. Ticket 06 owns the nested safe view.
 * @param operation The processing-only read or stop, neither of which asks for consent.
 * @param view The projected profile view, not a stored environment or installation plan.
 * @returns The canonical answer and metadata for the common native renderer.
 */
export function prepareProcessingView(
  operation: keyof typeof viewPresentation,
  view: ProcessingToolView,
) {
  const { available, selections, consents, environment } = view
  return {
    ...viewPresentation[operation],
    status: 'done' as const,
    answer: { available, selections, consents, environment },
  }
}

const changeNext = {
  applied: 'report that the change started and read learn_profile_read:processors for progress',
  'already-applied': 'report that no change was needed',
  declined: 'respect the decision',
  'no-answer': 'report that no change was confirmed and respond to any learner text',
  'consequences-changed': 'read learn_profile_read:processors before seeking fresh consent',
} as const

/**
 * Own the ConfirmationOutcome wire defaults here, independently of admission's return envelope.
 * @param kind The admitted processing selector; never learner-supplied free text.
 * @param value The semantic processing outcome, including only a projected environment view.
 * @returns The canonical result and renderer metadata; applied means started, not finished.
 */
export function prepareProcessingChange(kind: ProcessingChangeKind, value: ChangeAnswer) {
  const { result, confirmationId, approvedParts, learnerText, processingEnvironment } = value
  const answer = {
    result,
    confirmationId,
    changeNumber: null,
    approvedParts,
    proposal: null,
    operation: null,
    queue: null,
    practice: null,
    processingEnvironment,
    gapChoice: null,
    learnerText,
    failedSessions: [],
  }
  return {
    variant: `learn_environment_change:${kind}`,
    status: result,
    next: changeNext[result],
    answer,
  }
}

const READ_FIRST = 'read learn_profile_read:processors before retrying'
const UNKNOWN_OUTCOME = 'TOOL_OUTCOME_UNKNOWN'
// Match the native course error's bounded release vocabulary. A stored version is untrusted data.
const SAFE_VERSION = /^\d{1,8}\.\d{1,8}\.\d{1,8}(?:-(?:alpha|beta|rc)\.\d{1,8})?$/u

function safeCheckDetail(reason: unknown) {
  // Admission can carry raw host diagnostics. Interpret only these closed server-owned reasons.
  switch (reason) {
    case UPDATE_DISK_SHORTAGE:
      return 'Free disk space for the new copy while keeping the current version, then retry the update.'
    case UPDATE_ROUTE_UNAVAILABLE:
      return 'Keep the current version. Retry only when an approved installation route is available for both pinned components.'
    default:
      return 'Read learn_profile_read:processors and address the reported requirements.'
  }
}

function failedChecksDetails(failure: Extract<ChangeFailure, { kind: 'precondition-failed' }>) {
  const failedChecks = failure.failedChecks.map((check) => ({
    code: check.code,
    detail: safeCheckDetail('reason' in check ? check.reason : undefined),
    moduleIds: [],
    stepIds: [],
  }))
  return { failedChecks }
}

const presentation = <T extends object>(problem: string, next: string, details: T) => ({
  problem,
  next,
  details,
})

function unavailableRemoval(failure: ProcessingRemovalRefusal) {
  const { reason } = failure
  const problem = 'The processing environment cannot be safely removed'
  if (reason !== 'record-newer')
    return presentation(problem, 'report the refusal without changing the environment', { reason })
  const { pluginVersion } = failure
  const next =
    'update DSH Learn to a compatible version before retrying; do not change the environment'
  if (pluginVersion && SAFE_VERSION.test(pluginVersion))
    return presentation(problem, next, { reason, pluginVersion })
  return presentation(problem, next, { reason })
}

/**
 * Prepare only safe semantics. The common native renderer owns error framing and list budgets.
 * @param failure A classified processing operation outcome, not a thrown exception.
 * @returns The problem, action and allowlisted details, separate from the native wire envelope.
 */
function describeFailure(failure: Failure) {
  switch (failure.kind) {
    case 'content-unavailable':
      return unavailableRemoval(failure)
    case 'precondition-failed':
      return presentation(
        'The processing environment is not ready',
        'follow the action in each failed check',
        failedChecksDetails(failure),
      )
    case 'environment-busy':
      return presentation(
        'Another processing change is active',
        'read learn_profile_read:processors and wait for the change to finish',
        {
          environment: 'processing',
          pendingChange: { kind: failure.pendingChange.kind },
        },
      )
    case 'permission-denied':
      return presentation(
        'DSH denied permission for the change',
        'explain the DSH permission setting without bypassing it',
        { action: failure.action },
      )
    case 'confirmation-unavailable': {
      const next =
        failure.reason === 'subagent'
          ? 'return the decision to the parent agent'
          : 'ask the learner to use a live chat with an available answerer'
      return presentation('The confirmation question is unavailable', next, {
        reason: failure.reason,
      })
    }
    case 'storage-unavailable':
      return presentation('Storage is unavailable', READ_FIRST, { reason: failure.reason })
    case 'write-failed':
      return presentation(
        'The deciding write was rejected; earlier acknowledged changes remain',
        READ_FIRST,
        { reason: failure.reason },
      )
    default:
      return presentation('The processing outcome could not be confirmed', READ_FIRST, {})
  }
}

export class ProcessingToolError extends Error {
  readonly code: string
  readonly problem: string
  readonly next: string
  readonly details: ReturnType<typeof describeFailure>['details']

  constructor(failure: Failure) {
    const { kind } = failure
    const { problem, next, details } = describeFailure(failure)
    super(problem)
    this.name = 'ProcessingToolError'
    this.code =
      kind === 'stop-unconfirmed' || kind === UNKNOWN_OUTCOME
        ? UNKNOWN_OUTCOME
        : kind === 'ABORTED'
          ? kind
          : `dsh-learn/${kind}`
    this.problem = problem
    this.next = next
    this.details = details
  }
}
