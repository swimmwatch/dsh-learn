import { RECORD_READ_REASON } from '../../../shared/course-read-errors.ts'
import {
  applyRecipientDiagnostic,
  courseRecordContract,
  type PublishedCourseStore,
  type PublishedModuleReaders,
  readPublishedModules,
  readRecipientDiagnostics,
} from '../../library/index.ts'
import { classifyRecord, type UnreadableRecord } from '../../storage/record-envelope.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { ProgramRead, StepFact } from '../service/program.ts'

function unreadable(courseId: string, problem: UnreadableRecord['problem']): ProgramRead {
  return {
    kind: 'content-unavailable',
    courseId,
    reason: problem === 'damaged' ? RECORD_READ_REASON.damaged : RECORD_READ_REASON.newer,
  }
}

// The current native format publishes text steps only; there are no results to read yet.
// A marker doesn't need the separate content record or its files.
function stepFact({ stepId }: { stepId: string }): StepFact {
  return { stepId, kind: 'text', exerciseType: null, completed: false, score: 0, maxPoints: 0 }
}

function capture(
  store: PublishedCourseStore,
  courseId: string,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
): ProgramRead {
  const table = 'courses'
  const row = store.table(table).get(courseId)
  if (row === undefined) return { kind: 'course-not-found', courseId }
  const record = classifyRecord(courseId, row, courseRecordContract)
  if (record.kind === 'unreadable') {
    report({ table, key: courseId, problem: record.problem })
    return unreadable(courseId, record.problem)
  }
  const data = record.data
  if (data.state === 'draft') return { kind: 'course-not-found', courseId }
  // Persisted cleanup details are free-form; only the failure state is safe to pass on.
  if (data.state === 'deleting')
    return { kind: 'course-deleting', courseId, cleanupFailed: data.deletion.lastFailure !== null }
  const authority = readPublishedModules(store, data, readers)
  if (!('modules' in authority)) {
    report(authority)
    return unreadable(courseId, authority.problem)
  }
  // A non-null check version denotes an exercise, which this text-only format cannot project.
  const incompatible = authority.modules.some(({ lessons }) =>
    lessons?.some(({ steps }) => steps.some(({ checkVersion }) => checkVersion !== null)),
  )
  if (incompatible) return unreadable(courseId, 'damaged')
  const {
    title,
    changeNumber,
    rules: { passThreshold },
    origin: { kind: origin },
  } = data
  const diagnostics = origin === 'package' ? readRecipientDiagnostics(store, report) : undefined
  const recipientDiagnostics = diagnostics?.get(courseId)
  const diagnosed = applyRecipientDiagnostic({ courseId, title, origin }, recipientDiagnostics)
  if ('problem' in diagnosed) return unreadable(courseId, diagnosed.problem)
  return {
    kind: 'snapshot',
    course: {
      courseId,
      title,
      changeNumber,
      passThreshold,
      awaitingDiagnostic: diagnosed.awaitingDiagnostic,
      modules: authority.modules.map(({ lessons, ...module }) => ({
        ...module,
        lessons:
          lessons?.map(({ lessonId, title, steps }) => ({
            lessonId,
            title,
            steps: steps.map(stepFact),
          })) ?? null,
      })),
    },
  }
}

/**
 * @param store The ready native domain for this profile opening.
 * @param report Metadata-only diagnostics for unreadable authority.
 * @param readers The plan and composition record readers owned by their features.
 * @param readPending The exact course's same-opening deletion status, if mounted.
 * @returns A read that captures one course and its published metadata synchronously.
 */
export function bindProgramSnapshot(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readPending: (id: string) => { lastFailure: string | null } | undefined = () => undefined,
) {
  const confirmed: PublishedCourseStore = {
    table: (name) => ({
      get: (key) => readConfirmed(() => store.table(name).get(key)),
      entries: () => readConfirmed(() => Array.from(store.table(name).entries())),
    }),
  }
  return async (courseId: string): Promise<ProgramRead> => {
    let outcome: ProgramRead
    try {
      const pending = readPending(courseId)
      if (pending)
        return { kind: 'course-deleting', courseId, cleanupFailed: pending.lastFailure !== null }
      outcome = capture(confirmed, courseId, report, readers)
    } catch (error) {
      if (
        !(error instanceof StoreError) ||
        error.outcome.kind !== 'storage-unavailable' ||
        error.outcome.reason !== 'read-failed'
      ) {
        throw error
      }
      outcome = error.outcome
    }
    return Promise.resolve(outcome)
  }
}
