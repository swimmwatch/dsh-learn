import type {
  AttemptBudget,
  AttemptView,
  ChoiceForm,
  ChoiceVariantView,
  CourseMetrics,
  CourseView,
  EffectiveResult,
  SubmissionAnswerView,
  SubmissionRejection,
  SubmissionView,
} from '../../types.ts'
import type { ChoiceSubmission, PendingChoiceSubmission } from './choice-submission-record.ts'

type Graded = Extract<ChoiceSubmission, { state: 'graded' }>
type ResultOrder = Pick<Graded, 'acceptedOrder' | 'result'>
type Rules = CourseView['rules']
export type ChoiceRows = readonly (
  | { kind: 'readable'; data: ChoiceSubmission; owner: string }
  | { kind: 'unreadable'; owner: string | null }
)[]

const newer = (left: ChoiceSubmission, right: ChoiceSubmission) =>
  left.acceptedOrder > right.acceptedOrder

function better(left: ResultOrder, right: ResultOrder) {
  const points = left.result.points - right.result.points
  if (points !== 0) return points > 0
  if (left.result.success !== right.result.success) return left.result.success
  return left.acceptedOrder > right.acceptedOrder
}

/**
 * @param row The state of one readable choice submission.
 * @returns Whether it holds the version's check slot without adding an attempt.
 */
export function isPendingChoice(row: ChoiceSubmission): row is PendingChoiceSubmission {
  return row.state === 'accepted' || row.state === 'checking'
}

/**
 * @param rows The confirmed opening's submission inventory.
 * @param address Exact version; an unreadable row counts against the entire step's numbering.
 * @param address.courseId Course that owns the stable step address.
 * @param address.stepId Step whose unreadable count covers all its versions.
 * @param address.stepVersion Semantic version whose readable attempts count.
 * @returns One version's authoritative activity, attempts and next permissible number.
 */
export function choiceHistory(
  rows: ChoiceRows,
  { courseId, stepId, stepVersion }: { courseId: string; stepId: string; stepVersion: number },
) {
  const owner = `${courseId}/${stepId}`
  let latest: ChoiceSubmission | undefined
  let active: string | undefined
  let unreadableCount = 0
  let greatestNumber = 0
  const graded: Graded[] = []
  for (const row of rows) {
    if (row.owner !== owner) continue
    if (row.kind === 'unreadable') {
      unreadableCount++
      continue
    }
    const data = row.data
    if (data.stepVersion !== stepVersion) continue
    if (!latest || newer(data, latest)) latest = data
    if (isPendingChoice(data)) active = data.submissionId
    if (data.state === 'graded') {
      greatestNumber = Math.max(greatestNumber, data.attemptNumber)
      graded.push(data)
    }
  }
  return {
    latest,
    active,
    graded,
    unreadableCount,
    attemptNumber: 1 + Math.max(greatestNumber, graded.length + unreadableCount),
  }
}

type History = ReturnType<typeof choiceHistory>

function rankAttempts(graded: History['graded']) {
  let last: Graded | undefined
  let best: Graded | undefined
  let completedBy: Graded | undefined
  for (const row of graded) {
    if (!last || newer(row, last)) last = row
    if (!best || better(row, best)) best = row
    if (row.result.success && (!completedBy || better(row, completedBy))) completedBy = row
  }
  return { last, best, completedBy }
}

const attemptNumberOf = (row: Graded | undefined) => row?.attemptNumber ?? null
const pointsOf = (row: Graded | undefined) => row?.result.points ?? null

function effectiveResult(
  graded: History['graded'],
  maxPoints: number,
  countingRule: Rules['countingRule'],
): EffectiveResult {
  const { last, best, completedBy } = rankAttempts(graded)
  const countsLast = countingRule === 'last'
  const counted = countsLast ? last : best
  const completion = countsLast ? (last?.result.success ? last : undefined) : completedBy
  return {
    points: pointsOf(counted) ?? 0,
    maxPoints,
    completed: completion !== undefined,
    bestAttemptNumber: attemptNumberOf(best),
    lastAttemptNumber: attemptNumberOf(last),
    lastPoints: pointsOf(last),
    completedByAttemptNumber: attemptNumberOf(completion),
  }
}

/**
 * @param history Confirmed records for one exercise version.
 * @param maxPoints The exact version's maximum, independent of the scoring result.
 * @param rules The current counting and budget display rules.
 * @returns Counted result, completion, available places and the next-send warning.
 */
export function choiceStudyResult(history: History, maxPoints: number, rules: Rules) {
  const { graded, active } = history
  const effective = effectiveResult(graded, maxPoints, rules.countingRule)
  const { attemptLimit: limit } = rules
  const reserved = active ? 1 : 0
  const used = graded.length
  const budget: AttemptBudget = {
    limit,
    used,
    reserved,
    remaining: limit === null ? null : Math.max(0, limit - used - reserved),
  }
  const warnBeforeSubmit =
    rules.countingRule === 'last' && (effective.completed || effective.points > 0)
  return { effective, budget, warnBeforeSubmit }
}

/**
 * @param reason The first applicable admission rejection.
 * @param details Only the fields belonging to that reason.
 * @returns The complete refusal payload retained on disk without the answer.
 */
export function choiceRejection(
  reason: SubmissionRejection['reason'],
  details: Partial<Omit<SubmissionRejection, 'reason' | 'practiceReason'>> = {},
): SubmissionRejection {
  return {
    reason,
    issues: [],
    currentStepVersion: null,
    activeSubmissionId: null,
    practiceReason: null,
    ...details,
  }
}

type ReplyIdentity = { submissionId: string; stepId: string }
const choiceOnly = { canRetryCheck: false, reviewedBy: null } as const

/**
 * @param record The acknowledged immutable closure, never the incoming answer.
 * @returns The rejected value without an answer, attempt, or metrics.
 */
export function rejectedChoice(
  record: ReplyIdentity & { rejection: SubmissionRejection },
): SubmissionView {
  const { submissionId, stepId, rejection } = record
  return {
    submissionId,
    stepId,
    status: 'rejected',
    rejection,
    acceptedAt: null,
    stepVersion: null,
    presentationRevision: null,
    answer: null,
    failureReason: null,
    checkRound: null,
    ...choiceOnly,
    attempt: null,
    effective: null,
    budget: null,
    warnBeforeSubmit: null,
    metrics: null,
  }
}

export type ChoiceShown = {
  form: ChoiceForm
  variant: ChoiceVariantView | null
  maxPoints: number
  sameForm: boolean
}

/**
 * @param row Acknowledged attempt; its original result is never changed by projection.
 * @param answer Public reply for the pinned presentation.
 * @param effective The same version's counted result.
 * @param current Whether the semantic version still counts in the course.
 * @returns A public attempt, separate from the effective result.
 */
function attemptView(
  row: Graded,
  answer: SubmissionAnswerView,
  effective: EffectiveResult,
  current: boolean,
): AttemptView {
  const {
    attemptNumber,
    submissionId,
    stepVersion,
    presentationRevision,
    acceptedAt,
    gradedAt,
    result,
  } = row
  return {
    attemptNumber,
    submissionId,
    stepVersion,
    presentationRevision,
    answer,
    submittedAt: acceptedAt,
    gradedAt,
    maxPoints: effective.maxPoints,
    result,
    verdict: result.success ? 'correct' : result.points > 0 ? 'partial' : 'incorrect',
    reviewedBy: null,
    originalResult: null,
    regrades: [],
    contentLost: false,
    isBest: effective.bestAttemptNumber === attemptNumber,
    isLast: effective.lastAttemptNumber === attemptNumber,
    isCurrentVersion: current,
  }
}

/**
 * @param row The exact accepted snapshot with its latest acknowledged state.
 * @param shown The pinned presentation, if still readable.
 * @param study Confirmed study facts, without any tentative result.
 * @param current Whether the semantic version still counts.
 * @param metrics Current course metrics, required only for a graded result.
 * @returns The native response with no private check material.
 */
export function choiceSubmissionView(
  row: ChoiceSubmission,
  shown: ChoiceShown | undefined,
  study: ReturnType<typeof choiceStudyResult>,
  current: boolean,
  metrics: CourseMetrics | null,
): SubmissionView {
  const {
    submissionId,
    stepId,
    stepVersion,
    presentationRevision,
    acceptedAt,
    state,
    failureReason,
    checkRound,
  } = row
  const answer = {
    answer: row.answer,
    runLanguageProfileId: null,
    file: null,
    variant: shown?.variant ?? null,
    shownForm: shown?.sameForm ? null : (shown?.form ?? null),
  }
  return {
    submissionId,
    stepId,
    status: state,
    rejection: null,
    stepVersion,
    presentationRevision,
    acceptedAt,
    answer,
    failureReason,
    checkRound,
    ...choiceOnly,
    ...study,
    attempt: row.state === 'graded' ? attemptView(row, answer, study.effective, current) : null,
    metrics,
  }
}
