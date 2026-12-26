import { parseCourseRecord } from '../../library/index.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { recordId } from '../../storage/record-formats.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import type { CoursePublication } from '../service/course-publication-port.ts'
import { changeKey, renameChange } from './course-rename-records.ts'

const contract = {
  version: nativeDomain.tables.courses.recordVersion,
  parse: parseCourseRecord,
  ownerOf: (course: { courseId: string }) => course.courseId,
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
      if (!recordId.safeParse(courseId).success) return
      const raw = writer.read('courses', courseId)
      if (raw === undefined) return
      const record = classifyRecord(courseId, raw, contract)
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
              v: contract.version,
              owner: courseId,
              data: { ...course, title, changeNumber: number },
            },
            contract,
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
      // Leave interrupted rows to numbered recovery; never overwrite a pending publication.
      return writer.read('course_changes', changeKey(courseId, number)) === undefined
    },
    writeChange(input, number, signal) {
      return writer.write({ ...renameChange(input, number), signal })
    },
  }
}
