import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type {
  diagnosticAnswerOutcomes,
  diagnosticKinds,
  diagnosticPremiseOutcomes,
  diagnosticStates,
} from '../model.ts'

interface PastObservation {
  source: string
  description: string
  observedAt: string
}

interface DiagnosticRecord {
  courseId: string
  diagnosticId: string
  kind: (typeof diagnosticKinds)[number]
  state: (typeof diagnosticStates)[number]
  startedAt: string | null
  finishedAt: string | null
  usedObservations: PastObservation[]
  premises: {
    premiseId: string
    statement: string
    outcome: (typeof diagnosticPremiseOutcomes)[number] | null
    doubtful: boolean
    interpretation: string | null
  }[]
  questions: {
    questionId: string
    premiseId: string
    text: string
    answer: {
      text: string
      outcome: (typeof diagnosticAnswerOutcomes)[number]
      answeredAt: string
    } | null
    clarifications: { text: string; addedAt: string }[]
  }[]
}

const MAX_PAST_OBSERVATIONS = 100

interface PriorDiagnostic {
  title: string
  record: DiagnosticRecord
}

export type DiagnosticHistorySnapshot =
  | { kind: 'snapshot'; diagnostics: DiagnosticRecord[]; prior: PriorDiagnostic[] }
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
  | {
      kind: 'content-unavailable'
      entity: 'course' | 'diagnostic'
      id: string
      reason: RecordReadReason
    }
  | { kind: 'storage-unavailable'; reason: 'not-open' | 'read-failed' }

type ReadSnapshot = (courseId: string) => DiagnosticHistorySnapshot

/**
 * @param record An admitted diagnostic, including its immutable observation snapshots.
 * @returns The same canonical view for reads and acknowledged writes.
 */
export function projectDiagnosticView(record: DiagnosticRecord) {
  return {
    diagnosticId: record.diagnosticId,
    kind: record.kind,
    state: record.state,
    startedAt: record.startedAt,
    finishedAt: record.finishedAt,
    usedObservations: record.usedObservations,
    premises: record.premises,
    questions: record.questions,
    unansweredQuestionIds: record.questions
      .filter(({ answer }) => answer === null)
      .map(({ questionId }) => questionId),
    blocksPlan: record.kind === 'required' && record.state !== 'finished',
  }
}

function byDiagnosticId(a: DiagnosticRecord, b: DiagnosticRecord) {
  // Canonical lowercase UUIDs have fixed separator positions and sort like their hex digits.
  return a.diagnosticId.localeCompare(b.diagnosticId, 'en')
}

// The record parser admits only fixed-precision UTC timestamps; absent starts are oldest.
function newestFirst(a: string | null, b: string | null) {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a < b ? 1 : -1
}

/**
 * @param diagnostics The admitted records for the addressed course.
 * @returns Current views in the same order for history and open-record replay.
 */
export function projectCurrentDiagnostics(diagnostics: readonly DiagnosticRecord[]) {
  return [...diagnostics]
    .sort((a, b) => newestFirst(a.startedAt, b.startedAt) || byDiagnosticId(a, b))
    .map(projectDiagnosticView)
}

/**
 * Reuse answered questions, never saved interpretations, clarifications or inferred grades.
 * @param prior Diagnostics belonging to other courses with live authority in this profile.
 * @returns Observations in date order, with ties in diagnostic ID and saved question order.
 */
function collectObservations(prior: readonly PriorDiagnostic[]): PastObservation[] {
  const observations: PastObservation[] = []
  const ordered = [...prior].sort((a, b) => byDiagnosticId(a.record, b.record))
  for (const { title, record } of ordered) {
    if (record.state !== 'finished') continue
    for (const { questionId, text, answer } of record.questions) {
      if (!answer) continue
      observations.push({
        source: `${title} (${record.courseId}) · ${record.diagnosticId}/${questionId}`,
        description: `${text}\n${answer.text}`,
        observedAt: answer.answeredAt,
      })
    }
  }
  return observations.sort((a, b) => newestFirst(a.observedAt, b.observedAt))
}

/**
 * @param readSnapshot The addressed course reader for one profile opening.
 * @param courseId The course to read.
 * @returns The canonical history or its classified failure. The bounded observations are
 * also the exact candidates that a new diagnostic may copy; there is no second selection.
 */
export function readDiagnosticHistory(readSnapshot: ReadSnapshot, courseId: string) {
  const snapshot = readSnapshot(courseId)
  if (snapshot.kind !== 'snapshot') return snapshot
  const diagnostics = projectCurrentDiagnostics(snapshot.diagnostics)
  const observations = collectObservations(snapshot.prior)
  const history = {
    diagnostics,
    pastObservations: observations.slice(0, MAX_PAST_OBSERVATIONS),
    totalPastObservations: observations.length,
  }
  return { kind: 'history', history } as const
}
