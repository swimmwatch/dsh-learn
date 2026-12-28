import { courseRecordContract, type parseCourseRecord } from '../../library/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { StoreError } from '../../storage/store-error.ts'
import type { CoursePublication } from '../service/course-publication-port.ts'
import { courseChangeKey, courseChangesTable } from './course-change-key.ts'
import { directCourseChange } from './course-rename-records.ts'

type Writer = ReturnType<typeof createRecordWriter>

/**
 * @param writer The guarded writer for this store opening.
 * @param courseId The addressed course.
 * @returns Current authority, or undefined if the course does not exist.
 */
export function readPublicationCourse(writer: Writer, courseId: string) {
  const raw = courseRecordContract.ownerFromKey(courseId) && writer.read('courses', courseId)
  if (raw === undefined) return
  const record = classifyRecord(courseId, raw, courseRecordContract)
  if (record.kind !== 'readable') throw dependentRecordError('course', courseId, record)
  return record.data
}

/**
 * @param writer The guarded writer for this store opening.
 * @param data Authority containing the incremented metadata change number.
 * @param signal The active course signal.
 * @returns Whether the authority write was acknowledged.
 */
export function writePublicationCourse(
  writer: Writer,
  data: NonNullable<ReturnType<typeof parseCourseRecord>>,
  signal: AbortSignal,
) {
  const { courseId } = data
  return writer.write({
    table: 'courses',
    key: courseId,
    courseId,
    value: { v: courseRecordContract.version, owner: courseId, data },
    contract: courseRecordContract,
    signal,
  })
}

/**
 * @param writer The guarded writer for this store opening.
 * @param eligibility The existing recovery gate for course changes.
 * @param available Whether the store is currently available for admission.
 * @returns The native port for admission and queued publication.
 */
export function createCoursePublication(
  writer: ReturnType<typeof createRecordWriter>,
  eligibility: CourseChangeEligibility,
  available: () => boolean,
): CoursePublication {
  return {
    available,
    read(courseId) {
      const course = readPublicationCourse(writer, courseId)
      if (!course) return
      return {
        state: course.state,
        changeNumber: course.changeNumber,
        writeTitle: (title, number, signal) =>
          writePublicationCourse(writer, { ...course, title, changeNumber: number }, signal),
      }
    },
    eligible(courseId) {
      const allowed = eligibility.canChangeCourse(courseId)
      try {
        writer.requireCourseMutation(courseId)
      } catch (error) {
        // A numbered-recovery refusal must not hide a currently known newer record.
        if (allowed || (error instanceof StoreError && error.outcome.reason === 'record-newer'))
          throw error
      }
      return allowed
    },
    freeNumber(courseId, number) {
      const key = courseChangeKey.make(courseId, number)
      if (!writer.isSettled('courses', courseId) || !writer.isSettled(courseChangesTable, key))
        return false
      const scope = writer.requireCourseMutation(courseId)
      const changes = scope?.find(({ table }) => table === courseChangesTable)
      // Leave all out-of-force numbers to numbered recovery, including beyond a gap.
      return changes?.records.every(([key]) => courseChangeKey.number(key) < number) === true
    },
    writeChange(input, number, signal) {
      const record = directCourseChange(input, number, [{ field: 'title', value: input.title }])
      return writer.write({ ...record, signal })
    },
  }
}
