import { nativeDomain } from '../../storage/native-domain.ts'
import type { RenameCourse } from '../service/course-publication-port.ts'
import { parseCourseChangeRecord } from './course-change-record.ts'

const contract = {
  version: nativeDomain.tables.course_changes.recordVersion,
  parse: parseCourseChangeRecord,
  ownerOf: ({ courseId }: { courseId: string }) => courseId,
}

export const changeKey = (courseId: string, number: number) => `${courseId}/${String(number)}`

/**
 * @param input The metadata-only rename and its direct-request basis.
 * @param number The next available change number, distinct from the basis.
 * @returns The change intent to persist before updating the deciding course.
 */
export function renameChange(input: RenameCourse, number: number) {
  const { courseId, title, sessionId, createdAt } = input
  return {
    table: 'course_changes' as const,
    key: changeKey(courseId, number),
    courseId,
    contract,
    value: {
      v: contract.version,
      owner: courseId,
      data: {
        courseId,
        changeNumber: number,
        planVersion: null,
        compositions: [],
        removedModuleIds: [],
        rulesBefore: null,
        rulesAfter: null,
        regradedSubmissionIds: [],
        acceptedMaterials: [],
        infoChanges: [{ field: 'title', value: title }],
        basis: { kind: 'direct-request', sessionId },
        createdAt,
      },
    },
  }
}
