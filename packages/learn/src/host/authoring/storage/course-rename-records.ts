import { nativeDomain } from '../../storage/native-domain.ts'
import type { RenameCourse } from '../service/course-publication-port.ts'
import { courseChangeKey, courseChangesTable } from './course-change-key.ts'
import { parseCourseChangeRecord } from './course-change-record.ts'

export const courseChangeContract = {
  version: nativeDomain.tables[courseChangesTable].recordVersion,
  parse: parseCourseChangeRecord,
  ownerOf: ({ courseId }: { courseId: string }) => courseId,
  ownerFromKey: courseChangeKey.owner,
}

/**
 * @param input The course and the conversation's direct-request basis.
 * @param number The next available change number, distinct from the basis.
 * @param infoChanges Only the fields that effectively changed.
 * @returns The change intent to persist before updating the deciding course.
 */
export function directCourseChange(
  input: Omit<RenameCourse, 'title' | 'expectedBasis'>,
  number: number,
  infoChanges: NonNullable<ReturnType<typeof parseCourseChangeRecord>>['infoChanges'],
) {
  const { courseId, sessionId, createdAt } = input
  const contract = courseChangeContract
  return {
    table: courseChangesTable,
    key: courseChangeKey.make(courseId, number),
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
        infoChanges,
        basis: { kind: 'direct-request', sessionId },
        createdAt,
      },
    },
  }
}
