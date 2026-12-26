import { courseRecordContract } from '../../library/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import type { CoursePublication } from '../service/course-publication-port.ts'
import { courseChangeKey, courseChangesTable } from './course-change-key.ts'
import { renameChange } from './course-rename-records.ts'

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
      if (!courseRecordContract.ownerFromKey(courseId)) return
      const raw = writer.read('courses', courseId)
      if (raw === undefined) return
      const record = classifyRecord(courseId, raw, courseRecordContract)
      if (record.kind !== 'readable') throw dependentRecordError('course', courseId, record)
      const course = record.data
      return {
        state: course.state,
        changeNumber: course.changeNumber,
        writeTitle(title, number, signal) {
          return writer.write({
            table: 'courses',
            key: courseId,
            courseId,
            value: {
              v: courseRecordContract.version,
              owner: courseId,
              data: { ...course, title, changeNumber: number },
            },
            contract: courseRecordContract,
            signal,
          })
        },
      }
    },
    eligible(courseId) {
      if (!eligibility.canChangeCourse(courseId)) return false
      writer.requireCourseMutation(courseId)
      return true
    },
    freeNumber(courseId, number) {
      const scope = writer.requireCourseMutation(courseId)
      const changes = scope?.find(({ table }) => table === courseChangesTable)
      // Leave all out-of-force numbers to numbered recovery, including beyond a gap.
      return changes?.records.every(([key]) => courseChangeKey.number(key) < number) === true
    },
    writeChange(input, number, signal) {
      return writer.write({ ...renameChange(input, number), signal })
    },
  }
}
