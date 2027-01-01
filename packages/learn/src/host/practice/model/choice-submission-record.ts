import type {
  ChoiceAnswer,
  ChoiceCheckResult,
  ResolveSubmissionRequest,
  SubmissionRejection,
  SubmissionView,
} from '../../types.ts'

type AcceptedSnapshot = ResolveSubmissionRequest & {
  stepVersion: number
  presentationRevision: number
  acceptedCheckVersion: number
  variantId: string | null
  answer: ChoiceAnswer
  acceptedOrder: number
  acceptedAt: string
  checkRound: 1
  runLanguageProfileId: null
  runnerCheckId: null
  reviewedBy: null
  regrades: []
}

type NoAttempt = { attemptNumber: null; result: null; gradedAt: null }
export type PendingChoiceSubmission = AcceptedSnapshot &
  NoAttempt & {
    state: 'accepted' | 'checking'
    failureReason: null
  }

export type ChoiceSubmission =
  | PendingChoiceSubmission
  | (AcceptedSnapshot &
      NoAttempt & {
        state: 'failed'
        failureReason: NonNullable<SubmissionView['failureReason']>
      })
  | (AcceptedSnapshot & {
      state: 'graded'
      failureReason: null
      attemptNumber: number
      result: ChoiceCheckResult
      gradedAt: string
    })

export type ClosedChoiceSubmission = ResolveSubmissionRequest & {
  closedAt: string
  rejection: SubmissionRejection
}

export type DifferentSubmission = { kind: 'entity-not-found'; entity: 'submission'; id: string }
