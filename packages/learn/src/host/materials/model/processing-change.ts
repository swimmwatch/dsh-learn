import { PROCESSING_CHANGE, PROCESSING_CHANGE_SUBJECT } from '../../../shared/processing-change.ts'

export { PROCESSING_CHANGE_SUBJECT }

const changeByAction = {
  'install-processing': PROCESSING_CHANGE.install,
  'restore-processing': PROCESSING_CHANGE.restore,
  'update-processing': PROCESSING_CHANGE.update,
  'remove-processing': PROCESSING_CHANGE.remove,
} as const

export type ProcessingChangeKind = keyof typeof changeByAction
export const processingChange = (action: ProcessingChangeKind) => ({ kind: changeByAction[action] })

export interface ProcessingConfirmation {
  confirmationId: string
  courseId: null
  subject: { kind: typeof PROCESSING_CHANGE_SUBJECT; change: ReturnType<typeof processingChange> }
  shown: string
  answers: [{ kind: 'decision'; part: 'main'; approved: boolean }]
  sessionId: string
  callId: string
  answeredAt: string
}

type ConfirmationUnavailable = {
  kind: 'confirmation-unavailable'
  reason: 'subagent' | 'no-live-agent' | 'no-answerer'
}

export type ProcessingQuestionAnswer =
  | { kind: 'approved' | 'declined'; shown: string }
  | { kind: 'no-answer'; learnerText?: string }
  | { kind: 'ABORTED' }
  | ConfirmationUnavailable

export interface ProcessingInteraction {
  readonly sessionId: string | undefined
  readonly callId: string
  ask(
    change: ProcessingChangeKind,
    detail: string,
    signal: AbortSignal,
  ): Promise<ProcessingQuestionAnswer>
  approve(change: ProcessingChangeKind, signal: AbortSignal): Promise<boolean>
}
