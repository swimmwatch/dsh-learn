import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import { courseChangeKey, courseChangesTable } from './course-change-key.ts'
import { parseCourseChangeRecord } from './course-change-record.ts'
import { parsePlanVersionRecord, planVersionKey } from './plan-version-record.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>
type Report = Parameters<typeof createRecordReader>[3]
const PLAN_VERSIONS_TABLE = 'plan_versions'

const planOwnerFromKey = (key: string) =>
  isNativeRowKey(nativeDomain.tables, PLAN_VERSIONS_TABLE, key) ? key.split('/', 1)[0] : undefined

export const planContract = {
  version: nativeDomain.tables[PLAN_VERSIONS_TABLE].recordVersion,
  parse: parsePlanVersionRecord,
  ownerOf: ({ courseId }: { courseId: string }) => courseId,
  ownerFromKey: planOwnerFromKey,
}

/**
 * @param read Synchronous access within the current store opening.
 * @param courseId The owning course.
 * @param planVersion The exact version named by the course.
 * @returns The classified plan and its address for diagnostics.
 */
export function readPlanVersion(
  read: (table: typeof PLAN_VERSIONS_TABLE, key: string) => unknown,
  courseId: string,
  planVersion: number,
) {
  const table = PLAN_VERSIONS_TABLE
  const key = planVersionKey(courseId, planVersion)
  return { table, key, record: classifyRecord(key, read(table, key), planContract) }
}

/**
 * @param store The open Learn domain.
 * @param report The sink for classified plan versions.
 * @returns The plan versions reader for this snapshot.
 */
export function bindPlanVersions(store: Store, report: Report) {
  return createRecordReader(
    PLAN_VERSIONS_TABLE,
    store.table(PLAN_VERSIONS_TABLE),
    planContract,
    report,
  )
}

/**
 * @param store The open Learn domain.
 * @param store.table The course changes snapshot source.
 * @param report The sink for classified course changes.
 * @returns The course changes reader for this snapshot.
 */
export function bindCourseChanges(
  store: { table(name: typeof courseChangesTable): Parameters<typeof createRecordReader>[1] },
  report: Report,
) {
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
