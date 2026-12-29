import { type RecordReadReason, recordReadReason } from '../../../shared/course-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import {
  isRecordPutSettled,
  requireSettledCourseAuthority,
  requireSettledCourseDiagnostics,
  unsettledDiagnosticCourses,
} from '../../storage/record-writer.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { DiagnosticHistorySnapshot } from '../service/read-diagnostic-history.ts'
import { type PublishedCourseStore, safeProfileKey } from './course-list.ts'
import { bindCourseRecords, isCourseId } from './course-record.ts'
import { bindDiagnosticRecords } from './diagnostic-record.ts'

export type ReadPendingDeletion = (courseId: string) => { lastFailure: string | null } | undefined
type CourseRecords = ReturnType<typeof bindCourseRecords>
type DiagnosticRecords = ReturnType<typeof bindDiagnosticRecords>
type Snapshot = Extract<DiagnosticHistorySnapshot, { kind: 'snapshot' }>
type Capture =
  (Snapshot & { courseState: 'draft' | 'active' }) | Exclude<DiagnosticHistorySnapshot, Snapshot>
export type CurrentDiagnosticCapture =
  | (Extract<Capture, { kind: 'snapshot' }> & { packageOrigin: boolean; history(): Capture })
  | Exclude<Capture, Snapshot>

const unavailable = (entity: 'course' | 'diagnostic', id: string, reason: RecordReadReason) =>
  ({ kind: 'content-unavailable', entity, id, reason }) as const
const readFailed = { kind: 'storage-unavailable', reason: 'read-failed' } as const

/**
 * @param read Either synchronous stage of the same classified capture.
 * @returns The stage's result or a storage refusal, never an empty substitute.
 */
function readCapture<T>(read: () => T) {
  try {
    return read()
  } catch (error) {
    if (error instanceof StoreError && error.outcome.kind === 'storage-unavailable')
      return error.outcome
    throw error
  }
}

/**
 * Past rows need live course authority; an unassignable row might belong to the addressed course.
 * @param records One classified diagnostics snapshot.
 * @param courseId The already admitted addressed course.
 * @param courseState The state from that exact admitted authority read.
 * @param liveTitle Gets the current title only for a proved live past course.
 * @returns Classified facts for projection, not a silently incomplete history.
 */
function diagnosticFacts(
  records: DiagnosticRecords,
  courseId: string,
  courseState: 'draft' | 'active',
  liveTitle: (id: string) => string | undefined,
): Capture {
  const diagnostics: Snapshot['diagnostics'] = []
  const prior: Snapshot['prior'] = []
  const titles = new Map<string, string | undefined>()
  for (const [id, record] of records.entries()) {
    const { owner } = record
    const isOtherCourse = owner !== null && owner !== courseId && isCourseId(owner)
    if (isOtherCourse) {
      if (!titles.has(owner)) titles.set(owner, liveTitle(owner))
      if (titles.get(owner) === undefined) continue
    }
    if (record.kind === 'unreadable')
      return unavailable(
        'diagnostic',
        safeProfileKey('diagnostics', id),
        recordReadReason(record.problem),
      )
    const title = titles.get(record.owner)
    if (title === undefined) diagnostics.push(record.data)
    else prior.push({ title, record: record.data })
  }
  return { kind: 'snapshot', courseState, diagnostics, prior }
}

function readLiveTitle(
  store: PublishedCourseStore,
  courses: CourseRecords,
  readPendingDeletion: ReadPendingDeletion,
  id: string,
) {
  // An unknown deletion must fail the history read, not hide an unsettled course as absent.
  if (readPendingDeletion(id)) return
  if (!isRecordPutSettled(store, 'courses', id)) return
  const record = courses.read(id)
  if (record.kind !== 'readable' || record.data.state === 'deleting') return
  return record.data.title
}

/**
 * Capture the deciding records synchronously within this profile opening.
 * @param store The ready native store, if open.
 * @param report The metadata-only unreadable record sink.
 * @param readPendingDeletion The opening's acknowledged deletion reader.
 * @returns A read-only capture of the addressed course's diagnostic facts and eligible history.
 */
export function bindDiagnosticHistorySnapshot(
  store: PublishedCourseStore | undefined,
  report: RecordDiagnosticSink,
  readPendingDeletion: ReadPendingDeletion,
) {
  function capture(courseId: string): Capture
  function capture(courseId: string, scope: 'current'): CurrentDiagnosticCapture
  /**
   * @param courseId The addressed course whose authority is checked before either stage.
   * @param scope Current-only selection with full history deferred for the same synchronous scope.
   * @returns Classified facts or a refusal; full history checks eligible owners before serving data.
   */
  function capture(courseId: string, scope?: 'current'): Capture | CurrentDiagnosticCapture {
    if (!store) return { kind: 'storage-unavailable', reason: 'not-open' }
    return readCapture(() => {
      requireSettledCourseAuthority(store, courseId)
      const pending = readPendingDeletion(courseId)
      if (pending) return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure }
      const courses = readConfirmed(() => bindCourseRecords(store, report))
      const course = courses.read(courseId)
      if (course.kind === 'missing') return { kind: 'course-not-found', courseId }
      if (course.kind === 'unreadable')
        return unavailable('course', courseId, recordReadReason(course.problem))
      if (course.data.state === 'deleting')
        return { kind: 'course-deleting', courseId, lastFailure: course.data.deletion.lastFailure }
      requireSettledCourseDiagnostics(store, courseId)
      const { state } = course.data
      let records: DiagnosticRecords | undefined
      const classified = () =>
        (records ??= readConfirmed(() => bindDiagnosticRecords(store, report)))
      const history = () =>
        readCapture(() => {
          const liveTitle = (id: string) => readLiveTitle(store, courses, readPendingDeletion, id)
          // Invisible puts and provisional bytes must not make eligible history look complete.
          if (unsettledDiagnosticCourses(store).some((id) => liveTitle(id) !== undefined))
            return readFailed
          return diagnosticFacts(classified(), courseId, state, liveTitle)
        })
      if (scope !== 'current') return history()
      // Start needs only the current course; an unassignable row still cannot prove absence.
      const current = diagnosticFacts(classified(), courseId, state, () => undefined)
      return current.kind === 'snapshot'
        ? { ...current, packageOrigin: course.data.origin.kind === 'package', history }
        : current
    })
  }
  return capture
}
