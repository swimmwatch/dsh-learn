import { RECORD_READ_REASON } from '../../../shared/course-read-errors.ts'
import {
  applyRecipientDiagnostic,
  courseRecordContract,
  type PublishedCourseStore,
  readRecipientDiagnostics,
} from '../../library/index.ts'
import { classifyRecord, type UnreadableRecord } from '../../storage/record-envelope.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'

export const recordReadReason = (problem: UnreadableRecord['problem']) =>
  problem === 'damaged' ? RECORD_READ_REASON.damaged : RECORD_READ_REASON.newer

export type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  { state: 'active' }
>

/**
 * @param store The synchronous ready profile opening.
 * @param courseId The requested course.
 * @param report Metadata-only diagnostics for unreadable authority.
 * @returns The classified deciding record without reading dependent records.
 */
export function readCourseState(
  store: PublishedCourseStore,
  courseId: string,
  report: RecordDiagnosticSink,
) {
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
  if (course.state === 'deleting') {
    // Persisted cleanup details are free-form; expose only the failure state.
    return {
      kind: 'course-deleting',
      courseId,
      cleanupFailed: course.deletion.lastFailure !== null,
    } as const
  }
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
