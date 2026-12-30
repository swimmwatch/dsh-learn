import { classifyRecord } from '../../storage/record-envelope.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import {
  type createRecordWriter,
  requireSettledCourseAuthority,
} from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import type { CourseLearnerRecords } from '../service/course-learner-profile.ts'
import { emptyLearnerProfile, learnerProfileContract } from './course-agent-records.ts'
import { readPublicationCourse } from './course-publication.ts'
import type { bindCourseUpdate } from './course-update.ts'

const TABLE = 'learner_profiles'
type Writer = ReturnType<typeof createRecordWriter>

/**
 * @param writer Guards the addressed profile slot against provisional puts.
 * @param courseId The owning course of the learner's saved facts.
 * @returns Classified profile data, absent only when no row has been saved.
 */
export function readSavedLearnerProfile(writer: Writer, courseId: string) {
  const raw = writer.read(TABLE, courseId)
  if (raw === undefined) return
  const row = classifyRecord(courseId, raw, learnerProfileContract)
  if (row.kind === 'unreadable') throw dependentRecordError('course', courseId, row)
  return row.data
}

/**
 * Bind existing course authority, publication eligibility and native record acknowledgement. A
 * known deletion wins before profile lookup, and neither a pending nor unknown slot is a base
 * for a partial merge. The fallback for an older course with no row is projected, not written.
 * @param store The same opening that owns acknowledgement evidence.
 * @param writer Existing fenced course writer from that opening.
 * @param readPending The ordinary deletion-status gate for the addressed course.
 * @param canChangeCourse Permission granted by current startup recovery.
 * @param prepareCourse Existing metadata publication bound to this exact course snapshot.
 * @returns The addressed learner workflow's narrow storage port.
 */
export function bindCourseLearnerRecords(
  store: Parameters<typeof requireSettledCourseAuthority>[0],
  writer: Writer,
  readPending: (courseId: string) => { lastFailure: string | null } | undefined,
  canChangeCourse: (courseId: string) => boolean,
  prepareCourse: ReturnType<typeof bindCourseUpdate>['prepareCourse'],
): CourseLearnerRecords {
  return {
    read(courseId) {
      // The pending reader sees native table rows, which alone cannot prove a deleting authority.
      requireSettledCourseAuthority(store, courseId)
      const deletion = readPending(courseId)
      if (deletion) return { kind: 'course-deleting', courseId, lastFailure: deletion.lastFailure }
      const course = readPublicationCourse(writer, courseId)
      if (!course) return { kind: 'course-not-found', courseId }
      if (course.state === 'deleting')
        return { kind: 'course-deleting', courseId, lastFailure: course.deletion.lastFailure }
      const profile = readSavedLearnerProfile(writer, courseId) ?? {
        ...emptyLearnerProfile(courseId),
        updatedAt: course.createdAt,
      }
      return { kind: 'ready', course, profile, prepare: prepareCourse(course) }
    },
    excludedFacts: (courseId) => readSavedLearnerProfile(writer, courseId)?.excludedFacts ?? [],
    admit(courseId) {
      if (!canChangeCourse(courseId))
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      writer.requireCourseMutation(courseId)
    },
    write(data, signal) {
      const { courseId } = data
      const contract = learnerProfileContract
      return writer.write({
        table: TABLE,
        key: courseId,
        courseId,
        value: { v: contract.version, owner: courseId, data },
        contract,
        signal,
      })
    },
  }
}
