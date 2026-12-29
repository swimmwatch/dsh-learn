import { randomUUID } from 'node:crypto'

import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import {
  type CurrentDiagnosticCapture,
  type DiagnosticRecord,
  isCourseId,
  MAX_DIAGNOSTIC_TEXT,
  projectCurrentDiagnostics,
  projectDiagnosticView,
  readDiagnosticHistory,
} from '../../library/index.ts'
import type { ValidationIssue } from '../../types.ts'
import type { CourseScope } from './course-publication-port.ts'

interface DiagnosticStartRequest {
  courseId: string
  diagnosticKind: DiagnosticRecord['kind']
  premises: readonly { premiseId: string; statement: string; interpretation?: string | undefined }[]
  questions: readonly { questionId: string; premiseId: string; text: string }[]
  usedObservations: readonly DiagnosticRecord['usedObservations'][number][]
}

export interface DiagnosticStartIntent extends DiagnosticStartRequest {
  diagnosticId: string
  startedAt: string
}

export interface DiagnosticStartRepository extends CourseScope {
  read(courseId: string): CurrentDiagnosticCapture
  goalSaved(courseId: string): boolean
  learnerMaterialRead(courseId: string): boolean
  insert(
    intent: DiagnosticStartIntent,
    signal: AbortSignal,
  ): Promise<false | { kind: 'saved'; record: DiagnosticRecord } | { kind: 'TOOL_OUTCOME_UNKNOWN' }>
}

export type DiagnosticAdmission = { checkAdmission(): void }

// Keep declaration emission tied to the Library projection, not its private field types.
type AcknowledgedStart = {
  readonly kind: 'acknowledged'
  readonly value: ReturnType<typeof projectDiagnosticView>
}

const aborted = { kind: 'ABORTED' } as const
const acknowledged = (value: AcknowledgedStart['value']): AcknowledgedStart => ({
  kind: 'acknowledged',
  value,
})
const invalid = (path: string, reason: ValidationIssue['reason'], limit: number | null = null) =>
  ({ kind: 'invalid-input', issues: [{ path: `request.${path}`, reason, limit }] }) as const
const localId = /^[\w-]{1,64}$/u

function addId(known: Set<string>, id: string, path: string) {
  if (!localId.test(id)) return invalid(path, 'format')
  if (known.has(id)) return invalid(path, 'duplicate')
  known.add(id)
}

function textIssue(text: string, path: string) {
  if (!text.trim()) return invalid(path, 'empty')
  if (exceedsCharacterLimit(text, MAX_DIAGNOSTIC_TEXT))
    return invalid(path, 'too-long', MAX_DIAGNOSTIC_TEXT)
}

/**
 * Validate premises before their references without coercing identifiers or learner-facing text.
 * @param premises Premises to identify in this diagnostic only.
 * @param known IDs that may be used by questions after validation.
 * @returns The first invalid premise, if any.
 */
function premiseIssue(premises: DiagnosticStartRequest['premises'], known: Set<string>) {
  if (!premises.length) return invalid('premises', 'empty')
  for (const [index, { premiseId, statement, interpretation }] of premises.entries()) {
    const path = `premises.${String(index)}`
    const id = addId(known, premiseId, `${path}.premiseId`)
    if (id) return id
    const statementIssue = textIssue(statement, `${path}.statement`)
    if (statementIssue) return statementIssue
    if (interpretation !== undefined) {
      const issue = textIssue(interpretation, `${path}.interpretation`)
      if (issue) return issue
    }
  }
}

/**
 * @param questions Ordered initial questions, including the first question to be asked.
 * @param known Valid premise IDs from this same request.
 * @returns The first invalid question or premise without any question.
 */
function questionIssue(questions: DiagnosticStartRequest['questions'], known: Set<string>) {
  if (!questions.length) return invalid('questions', 'empty')
  const knownQuestions = new Set<string>()
  const addressed = new Set<string>()
  for (const [index, { questionId, premiseId, text }] of questions.entries()) {
    const path = `questions.${String(index)}`
    const id = addId(knownQuestions, questionId, `${path}.questionId`)
    if (id) return id
    if (!localId.test(premiseId)) return invalid(`${path}.premiseId`, 'format')
    if (!known.has(premiseId)) return invalid(`${path}.premiseId`, 'unknown-value')
    const issue = textIssue(text, `${path}.text`)
    if (issue) return issue
    addressed.add(premiseId)
  }
  const uncovered = [...known].findIndex((id) => !addressed.has(id))
  if (uncovered !== -1)
    return invalid(`premises.${String(uncovered)}.premiseId`, 'not-allowed-together')
}

type ConfirmedHistory = Extract<ReturnType<typeof readDiagnosticHistory>, { kind: 'history' }>
type AdmittedDiagnostic = Extract<CurrentDiagnosticCapture, { kind: 'snapshot' }>

function allowsKind(
  { courseState, packageOrigin }: AdmittedDiagnostic,
  diagnostics: ConfirmedHistory['history']['diagnostics'],
  kind: DiagnosticStartRequest['diagnosticKind'],
) {
  if (packageOrigin) return false
  if (courseState === 'active') return kind === 'optional'
  const completed = diagnostics.some(
    (record) => record.kind === 'required' && record.state === 'finished',
  )
  return kind === (completed ? 'optional' : 'required')
}

function missingChecks(repository: DiagnosticStartRepository, courseId: string) {
  const failedChecks: { code: 'goal-missing' | 'learner-material-missing' }[] = []
  if (!repository.goalSaved(courseId)) failedChecks.push({ code: 'goal-missing' })
  if (!repository.learnerMaterialRead(courseId))
    failedChecks.push({ code: 'learner-material-missing' })
  return failedChecks
}

function observationIssue(
  selected: DiagnosticStartRequest['usedObservations'],
  eligible: ConfirmedHistory['history']['pastObservations'],
) {
  const unproved = selected.findIndex(
    ({ source, description, observedAt }) =>
      !eligible.some(
        (prior) =>
          prior.source === source &&
          prior.description === description &&
          prior.observedAt === observedAt,
      ),
  )
  if (unproved !== -1) return invalid(`usedObservations.${String(unproved)}`, 'unknown-value')
}

/**
 * @param current The confirmed current capture and its synchronous full-history continuation.
 * @param request Observation snapshots submitted for a new record at this course address.
 * @returns A classified history failure or the first selected observation not proved eligible.
 */
function priorIssue(current: AdmittedDiagnostic, request: DiagnosticStartRequest) {
  if (!request.usedObservations.length) return
  const prior = readDiagnosticHistory(() => current.history(), request.courseId)
  if (prior.kind !== 'history') return prior
  return observationIssue(request.usedObservations, prior.history.pastObservations)
}

/**
 * @param repository The owning course scope and acknowledgement-aware diagnostic facts.
 * @param now Timestamp sampled only for a new record.
 * @param nextId Address allocated only for a new record.
 * @returns The start operation, which replays an open record under the same queue as its put.
 */
export function startDiagnostic(
  repository: DiagnosticStartRepository,
  now = () => new Date().toISOString(),
  nextId: () => string = randomUUID,
) {
  return async (
    request: DiagnosticStartRequest,
    signal?: AbortSignal,
    admission?: DiagnosticAdmission,
  ) => {
    if (!isCourseId(request.courseId)) return invalid('courseId', 'format')
    const premises = new Set<string>()
    const invalidShape =
      premiseIssue(request.premises, premises) ?? questionIssue(request.questions, premises)
    if (invalidShape) return invalidShape
    const result = await repository.within(
      request.courseId,
      async (active) => {
        admission?.checkAdmission()
        const current = repository.read(request.courseId)
        if (current.kind !== 'snapshot') return current
        const diagnostics = projectCurrentDiagnostics(current.diagnostics)
        if (!allowsKind(current, diagnostics, request.diagnosticKind))
          return invalid('diagnosticKind', 'unknown-value')
        const open = diagnostics.find(
          ({ kind, state }) => kind === request.diagnosticKind && state === 'in-progress',
        )
        if (open) return acknowledged(open)
        if (current.courseState === 'draft') {
          const failedChecks = missingChecks(repository, request.courseId)
          if (failedChecks.length) return { kind: 'precondition-failed', failedChecks } as const
        }
        const invalidHistory = priorIssue(current, request)
        if (invalidHistory) return invalidHistory
        const intent = { ...request, diagnosticId: nextId(), startedAt: now() }
        const saved = await repository.insert(intent, active)
        if (!saved) return aborted
        return saved.kind === 'saved' ? acknowledged(projectDiagnosticView(saved.record)) : saved
      },
      signal,
    )
    return result ?? aborted
  }
}
