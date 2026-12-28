import {
  applyRecipientDiagnostic,
  courseRecordContract,
  type PublishedCourseStore,
  readRecipientDiagnostics,
} from '../../library/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { requireSettledCourseAuthority } from '../../storage/record-writer.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'

export type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  { state: 'active' }
>
export type ReadPendingCourseDeletion = (
  courseId: string,
) => { lastFailure: string | null } | undefined

/**
 * @param store The synchronous ready profile opening.
 * @returns Table reads that classify failures and capture enumerated rows before leaving the read.
 */
export function confirmedCourseTables(store: PublishedCourseStore): PublishedCourseStore {
  return {
    table: (name) => ({
      get: (key) => {
        if (name === 'courses') requireSettledCourseAuthority(store, key)
        return readConfirmed(() => store.table(name).get(key))
      },
      entries: () => readConfirmed(() => Array.from(store.table(name).entries())),
    }),
  }
}

// Persisted cleanup details are free-form; expose only the failure state.
const deleting = (courseId: string, lastFailure: string | null) =>
  ({ kind: 'course-deleting', courseId, cleanupFailed: lastFailure !== null }) as const

/**
 * @param store The synchronous ready profile opening.
 * @param courseId The requested course.
 * @param report Metadata-only diagnostics for unreadable authority.
 * @param readPending The exact course's deletion status from the same opening, including uncertainty.
 * @returns The classified deciding record without reading dependent records.
 */
export function readCourseState(
  store: PublishedCourseStore,
  courseId: string,
  report: RecordDiagnosticSink,
  readPending?: ReadPendingCourseDeletion,
) {
  const pending = readPending?.(courseId)
  if (pending) return deleting(courseId, pending.lastFailure)
  const table = 'courses'
  const raw = store.table(table).get(courseId)
  if (raw === undefined) return { kind: 'course-not-found', courseId } as const
  const row = classifyRecord(courseId, raw, courseRecordContract)
  if (row.kind === 'unreadable') {
    report({ table, key: courseId, problem: row.problem })
    return { kind: 'course-unreadable', reason: recordReadReason(row.problem) } as const
  }
  const course = row.data
  if (course.state === 'draft') return { kind: 'course-not-found', courseId } as const
  if (course.state === 'deleting') return deleting(courseId, course.deletion.lastFailure)
  return { kind: 'active', course } as const
}

/**
 * @param store The same synchronous opening as the deciding record.
 * @param course The active authority returned by {@link readCourseState}.
 * @param report Metadata-only diagnostics for unreadable records.
 * @returns The recipient's diagnostic state or its classified unreadability reason.
 */
export function readCourseDiagnostic(
  store: PublishedCourseStore,
  course: ActiveCourse,
  report: RecordDiagnosticSink,
) {
  const {
    courseId,
    title,
    origin: { kind: origin },
  } = course
  const diagnostics = origin === 'package' ? readRecipientDiagnostics(store, report) : undefined
  const result = applyRecipientDiagnostic({ courseId, title, origin }, diagnostics?.get(courseId))
  return 'problem' in result ? recordReadReason(result.problem) : result.awaitingDiagnostic
}
