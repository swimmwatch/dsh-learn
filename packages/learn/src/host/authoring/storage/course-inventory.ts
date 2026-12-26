import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import { courseChangeKey, courseChangesTable } from './course-change-key.ts'
import { parseCourseChangeRecord } from './course-change-record.ts'
import { parsePlanVersionRecord } from './plan-version-record.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>
type Report = Parameters<typeof createRecordReader>[3]

const planOwnerFromKey = (key: string) =>
  isNativeRowKey(nativeDomain.tables, 'plan_versions', key) ? key.split('/', 1)[0] : undefined

export const planContract = {
  version: nativeDomain.tables.plan_versions.recordVersion,
  parse: parsePlanVersionRecord,
  ownerOf: ({ courseId }: { courseId: string }) => courseId,
  ownerFromKey: planOwnerFromKey,
}

/**
 * @param store The open Learn domain.
 * @param report The sink for classified plan versions.
 * @returns The plan versions reader for this snapshot.
 */
export function bindPlanVersions(store: Store, report: Report) {
  return createRecordReader('plan_versions', store.table('plan_versions'), planContract, report)
}

/**
 * @param store The open Learn domain.
 * @param report The sink for classified course changes.
 * @returns The course changes reader for this snapshot.
 */
export function bindCourseChanges(store: Store, report: Report) {
  return createRecordReader(
    courseChangesTable,
    store.table(courseChangesTable),
    {
      version: nativeDomain.tables[courseChangesTable].recordVersion,
      parse: parseCourseChangeRecord,
      ownerOf: ({ courseId }) => courseId,
      ownerFromKey: courseChangeKey.owner,
    },
    report,
  )
}
