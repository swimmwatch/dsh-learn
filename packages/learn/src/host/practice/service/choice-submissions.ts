import { recordId } from '../../../shared/record-id.ts'
import type {
  CourseMetrics,
  CourseView,
  Invalidation,
  ResolveSubmissionRequest,
  StepKind,
  SubmissionRejection,
  SubmissionView,
  SubmitAnswerRequest,
  ValidationIssue,
} from '../../types.ts'
import { gradeChoice, validateChoiceAnswer } from '../model/choice-grade.ts'
import {
  choiceHistory,
  choiceRejection,
  type ChoiceRows,
  type ChoiceShown,
  choiceStudyResult,
  choiceSubmissionView,
  isPendingChoice,
  rejectedChoice,
} from '../model/choice-study.ts'
import type {
  ChoiceSubmission,
  ClosedChoiceSubmission,
  DifferentSubmission,
  PendingChoiceSubmission,
} from '../model/choice-submission-record.ts'

type Rules = CourseView['rules']
type Version = Pick<SubmitAnswerRequest, 'stepVersion' | 'presentationRevision' | 'variantId'>
type Grade = Parameters<typeof gradeChoice>[0]
type CheckPlan<T = Grade> = T extends Grade ? Omit<T, 'answer'> : never
export type ChoiceCheckBasis = ChoiceShown & {
  checkVersion: number
  check: CheckPlan
  correctComment: string | null
  incorrectComment: string | null
  mistakeNotes: readonly { itemId: string; message: string }[]
}
type SubjectFailure =
  | { kind: 'course-not-found' | 'diagnostic-required'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; cleanupFailed: boolean }
  | { kind: 'entity-not-found'; entity: 'step'; id: string }
export type ChoiceSubmissionSubject = {
  kind: 'subject'
  stepVersion: number
  stepKind: StepKind
  rules: Rules
  diagnostic: () => SubjectFailure | undefined
  retained: (pins: Version & { acceptedCheckVersion: number }) => ChoiceCheckBasis | undefined
  knownVariant: (pins: Version) => boolean
  basis: (pins: Version, acceptedCheckVersion?: number) => ChoiceCheckBasis | undefined
  metrics: () => CourseMetrics
}
type CourseScope = {
  within<T>(
    id: string,
    use: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T | undefined>
}
type Repository = {
  read(
    address: ResolveSubmissionRequest,
  ): ChoiceSubmission | ClosedChoiceSubmission | DifferentSubmission | undefined
  admit(courseId: string): void
  continueCheck(address: ResolveSubmissionRequest): void
  rows(): ChoiceRows
  put(row: ChoiceSubmission, signal: AbortSignal): Promise<void>
  close(row: ClosedChoiceSubmission, signal: AbortSignal): Promise<void>
}
type Ports = {
  subject: (address: ResolveSubmissionRequest) => ChoiceSubmissionSubject | SubjectFailure
  repository: Repository
  now: () => string
  publish: (event: Invalidation) => void
  canRetryWrite: (error: unknown) => boolean
  onBackgroundFailure: () => void
  lifetime: AbortSignal
}

const notOpen = { kind: 'storage-unavailable', reason: 'not-open' } as const
const invalid = (issues: ValidationIssue[]) => ({ kind: 'invalid-input', issues }) as const
const format = (path: string): ValidationIssue => ({ path, reason: 'format', limit: null })

/**
 * @param request The UUID address decoded by the native Gateway before storage admission.
 * @returns Address issues without querying or closing a slot.
 */
export function resolveSubmissionIssues(request: ResolveSubmissionRequest) {
  return (['courseId', 'stepId', 'submissionId'] as const).flatMap((path) =>
    recordId.safeParse(request[path]).success ? [] : [format(path)],
  )
}

/**
 * @param request Decoded request whose addressed slot was not occupied.
 * @returns Fresh scalar issues, not choice admission refusals.
 */
function submitAnswerIssues(request: SubmitAnswerRequest) {
  const issues: ValidationIssue[] = []
  for (const [path, min] of [
    ['stepVersion', 1],
    ['presentationRevision', 0],
  ] as const) {
    const number = request[path]
    if (!Number.isInteger(number)) issues.push({ path, reason: 'not-integer', limit: null })
    else if (number < min) issues.push({ path, reason: 'too-small', limit: min })
    else if (!Number.isSafeInteger(number))
      issues.push({ path, reason: 'too-large', limit: Number.MAX_SAFE_INTEGER })
  }
  return issues
}

function show(row: ChoiceSubmission, subject: ChoiceSubmissionSubject, rows: ChoiceRows) {
  const shown = subject.retained(row)
  const current = row.stepVersion === subject.stepVersion
  const history = choiceHistory(rows, row)
  // The pending answer survives damage to its referenced edition; it must not be reinterpreted
  // against another presentation. The checked result remains readable if only its form was lost.
  const maxPoints = shown?.maxPoints ?? row.result?.points ?? 0
  const study = choiceStudyResult(history, maxPoints, subject.rules)
  const metrics = row.state === 'graded' ? subject.metrics() : null
  return choiceSubmissionView(row, shown, study, current, metrics)
}

function replay(
  row: ChoiceSubmission | ClosedChoiceSubmission | DifferentSubmission,
  subject: ChoiceSubmissionSubject,
  repository: Repository,
) {
  if ('kind' in row) return row
  return 'rejection' in row ? rejectedChoice(row) : show(row, subject, repository.rows())
}

async function close(
  request: ResolveSubmissionRequest,
  rejection: SubmissionRejection,
  ports: Ports,
  signal: AbortSignal,
) {
  const { courseId, stepId, submissionId } = request
  const row = { courseId, stepId, submissionId, rejection, closedAt: ports.now() }
  await ports.repository.close(row, signal)
  return rejectedChoice(row)
}

function admissionRefusal(request: SubmitAnswerRequest, subject: ChoiceSubmissionSubject) {
  if (request.variantId !== null) {
    const variantId = recordId.safeParse(request.variantId)
    if (!variantId.success) return choiceRejection('variant-unknown')
  }
  if (!subject.knownVariant(request)) return choiceRejection('variant-unknown')
  if (request.stepVersion !== subject.stepVersion)
    return choiceRejection('step-version-outdated', { currentStepVersion: subject.stepVersion })
}

function acceptedOrder(rows: ChoiceRows, courseId: string) {
  return (
    1 +
    rows.reduce((greatest, row) => {
      if (row.kind !== 'readable' || row.data.courseId !== courseId) return greatest
      return Math.max(greatest, row.data.acceptedOrder)
    }, 0)
  )
}

type FirstOutcome =
  | SubmissionView
  | SubjectFailure
  | ReturnType<typeof invalid>
  | { kind: 'wrong-step-kind'; stepId: string; stepKind: StepKind }
  | { row: PendingChoiceSubmission; value: SubmissionView }

/**
 * Evaluate admission only on an unused ID, and copy the answer before native dispatch.
 * @param request The assessed form and the exact presentation supplied by the learner.
 * @param subject Confirmed placement and deferred diagnostic/edition facts in the held scope.
 * @param ports Same-opening write and clock.
 * @param signal Bounds the deciding write before dispatch.
 * @returns First acknowledged outcome or a typed admission error.
 */
async function submitFirst(
  request: SubmitAnswerRequest,
  subject: ChoiceSubmissionSubject,
  ports: Ports,
  signal: AbortSignal,
): Promise<FirstOutcome> {
  const issues = submitAnswerIssues(request)
  if (issues.length) return invalid(issues)
  const diagnostic = subject.diagnostic()
  if (diagnostic) return diagnostic
  if (subject.stepKind !== 'exercise')
    return { kind: 'wrong-step-kind', stepId: request.stepId, stepKind: subject.stepKind } as const
  const { repository, now } = ports
  repository.admit(request.courseId)
  const refusal = admissionRefusal(request, subject)
  if (refusal) return close(request, refusal, ports, signal)
  const basis = subject.basis(request)
  if (!basis)
    return invalid([{ path: 'presentationRevision', reason: 'unknown-value', limit: null }])
  const invalidAnswer = validateChoiceAnswer({ ...basis.check, answer: request.answer })
  if (invalidAnswer)
    return close(
      request,
      choiceRejection(invalidAnswer.reason, { issues: [...invalidAnswer.issues] }),
      ports,
      signal,
    )
  const rows = repository.rows()
  const history = choiceHistory(rows, request)
  if (history.active)
    return close(
      request,
      choiceRejection('already-checking', { activeSubmissionId: history.active }),
      ports,
      signal,
    )
  const { courseId, stepId, submissionId, stepVersion, presentationRevision, variantId } = request
  const row: PendingChoiceSubmission = {
    courseId,
    stepId,
    submissionId,
    stepVersion,
    presentationRevision,
    variantId,
    acceptedCheckVersion: basis.checkVersion,
    answer: { kind: basis.form.kind, optionIds: [...request.answer.optionIds] },
    acceptedOrder: acceptedOrder(rows, courseId),
    acceptedAt: now(),
    checkRound: 1,
    state: 'accepted',
    failureReason: null,
    attemptNumber: null,
    result: null,
    gradedAt: null,
    runLanguageProfileId: null,
    runnerCheckId: null,
    reviewedBy: null,
    regrades: [],
  }
  await repository.put(row, signal)
  const study = choiceStudyResult(
    { ...history, active: submissionId },
    basis.maxPoints,
    subject.rules,
  )
  return { row, value: choiceSubmissionView(row, basis, study, true, null) }
}

function stateEvent({
  state: status,
  courseId,
  stepId,
  submissionId,
}: ChoiceSubmission): Invalidation {
  return { topic: 'submission', status, courseId, stepId, submissionId }
}

function feedback(basis: ChoiceCheckBasis, row: PendingChoiceSubmission, success: boolean) {
  if (success) return basis.correctComment
  const selected = row.answer.optionIds
  const correct = basis.check.correctIds
  const comments = basis.mistakeNotes
    .filter(({ itemId }) => selected.includes(itemId) && !correct.includes(itemId))
    .map(({ message }) => message)
  if (basis.incorrectComment !== null) comments.push(basis.incorrectComment)
  return comments.length ? comments.join('\n\n') : null
}

/**
 * @param row The immutable snapshot still in checking.
 * @param basis The exact compatible edition and key, not another variant or key version.
 * @param now Server clock for the result timestamp.
 * @param attemptNumber Next safe number considering unreadable attempts of this step.
 * @returns The single deciding row, with the result and number appearing together.
 */
function checkResult(
  row: PendingChoiceSubmission,
  basis: ChoiceCheckBasis | undefined,
  now: () => string,
  attemptNumber: number,
): ChoiceSubmission {
  if (!basis) return { ...row, state: 'failed', failureReason: 'host-restarted' }
  // The edition and variant proofs already bound the number of correct shown parts.
  const grade = gradeChoice({ ...basis.check, answer: row.answer })
  if (grade.kind === 'rejected') return { ...row, state: 'failed', failureReason: 'checker-error' }
  const { points, success, correctParts, assessedBy } = grade
  return {
    ...row,
    state: 'graded',
    attemptNumber,
    gradedAt: now(),
    result: {
      points,
      success,
      assessedBy,
      correctParts,
      checkVersion: row.acceptedCheckVersion,
      message:
        grade.message ?? (success ? 'Верно. Условие выполнено' : 'Неверно. Условие не выполнено'),
      comment: feedback(basis, row, success),
      wrongGapIds: null,
      criteria: [],
      code: null,
    },
  }
}

function changedStep(
  subject: ChoiceSubmissionSubject,
  rows: ChoiceRows,
  before: ReturnType<typeof choiceHistory>,
  row: ChoiceSubmission,
  maxPoints: number,
) {
  if (row.state !== 'graded' || row.stepVersion !== subject.stepVersion) return false
  const next = choiceHistory(
    [...rows, { kind: 'readable', data: row, owner: `${row.courseId}/${row.stepId}` }],
    row,
  )
  const old = choiceStudyResult(before, maxPoints, subject.rules).effective
  const current = choiceStudyResult(next, maxPoints, subject.rules).effective
  return old.points !== current.points || old.completed !== current.completed
}

/**
 * @param queue The existing course order, shared with draft, reset and deletion.
 * @param ports Same-opening write, edition and observer ports.
 * @returns Submit, resolve and the one boot handoff for previously accepted work.
 */
export function createChoiceSubmissions(queue: CourseScope, ports: Ports) {
  const { repository } = ports
  const publish = (event: Invalidation) => {
    try {
      ports.publish(event)
    } catch {
      /* An observer cannot undo native acknowledgement. */
    }
  }

  async function work<T>(
    request: ResolveSubmissionRequest,
    signal: AbortSignal | undefined,
    use: (subject: ChoiceSubmissionSubject, active: AbortSignal) => Promise<T>,
  ) {
    const outcome = await queue.within(
      request.courseId,
      async (active) => {
        const subject = ports.subject(request)
        if (subject.kind !== 'subject') return subject
        return use(subject, active)
      },
      signal,
    )
    if (outcome !== undefined) return outcome
    signal?.throwIfAborted()
    return notOpen
  }

  async function start(row: PendingChoiceSubmission) {
    const checking = await queue.within(row.courseId, async (active) => {
      if (ports.subject(row).kind !== 'subject') return
      const reached = repository.read(row)
      if (!reached || !('state' in reached) || !isPendingChoice(reached)) return
      if (reached.state === 'checking') return { row: reached, began: false }
      repository.continueCheck(reached)
      const next = { ...reached, state: 'checking' } as const
      await repository.put(next, active)
      return { row: next, began: true }
    })
    if (checking?.began) publish(stateEvent(checking.row))
    return checking?.row
  }

  /** @param row The running snapshot; no late completion may replace a closed or deleted row. */
  async function finish(row: PendingChoiceSubmission) {
    const final = await queue.within(row.courseId, async (active) => {
      const subject = ports.subject(row)
      if (subject.kind !== 'subject') return
      const reached = repository.read(row)
      if (!reached || !('state' in reached) || reached.state !== 'checking') return
      repository.continueCheck(reached)
      const rows = repository.rows()
      const before = choiceHistory(rows, row)
      const basis = subject.retained(reached)
      const next = checkResult(reached, basis, ports.now, before.attemptNumber)
      const progress = changedStep(subject, rows, before, next, basis?.maxPoints ?? 0)
      try {
        await repository.put(next, active)
      } catch (error) {
        // A definite refusal did not commit. An unknown acknowledgement is left to reopen.
        if (!ports.canRetryWrite(error)) throw error
        await repository.put(next, active)
      }
      return { next, progress }
    })
    if (!final) return
    publish(stateEvent(final.next))
    if (final.progress) publish({ topic: 'progress', courseId: row.courseId, stepId: row.stepId })
  }

  async function check(row: PendingChoiceSubmission) {
    const checking = await start(row)
    if (!checking) return
    await finish(checking)
  }

  const defer = (row: PendingChoiceSubmission) => {
    setImmediate(() => {
      if (!ports.lifetime.aborted) void check(row).catch(ports.onBackgroundFailure)
    })
  }

  return {
    submitAnswer: async (request: SubmitAnswerRequest, signal?: AbortSignal) => {
      const outcome = await work(request, signal, async (subject, active) => {
        const found = repository.read(request)
        if (found) return replay(found, subject, repository)
        return submitFirst(request, subject, ports, active)
      })
      if (!('row' in outcome)) return outcome
      publish(stateEvent(outcome.row))
      defer(outcome.row)
      return outcome.value
    },
    resolveSubmission: async (request: ResolveSubmissionRequest, signal?: AbortSignal) => {
      signal?.throwIfAborted()
      if (ports.lifetime.aborted) return notOpen
      // Status consumes a confirmed row immediately, even during a deciding write for that row.
      // Only a possible closure enters the queue, where placement and absence are proved again.
      const subject = ports.subject(request)
      if (subject.kind !== 'subject') return subject
      const reached = repository.read(request)
      if (reached) return replay(reached, subject, repository)
      return work(request, signal, async (subject, active) => {
        const found = repository.read(request)
        if (found) return replay(found, subject, repository)
        repository.admit(request.courseId)
        return close(request, choiceRejection('not-found'), ports, active)
      })
    },
    recover(rows: readonly PendingChoiceSubmission[]) {
      for (const row of rows) defer(row)
    },
  }
}
