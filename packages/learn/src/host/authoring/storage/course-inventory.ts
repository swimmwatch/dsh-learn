import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import { courseChangeKey, courseChangesTable } from './course-change-key.ts'
import { courseChangeContract } from './course-rename-records.ts'
import { parsePlanVersionRecord, planVersionKey } from './plan-version-record.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>
type CourseChangeSnapshotSource = {
  table(name: typeof courseChangesTable): { entries(): Iterable<[string, unknown]> }
}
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
export function bindPlanVersions(store: Store, report: RecordDiagnosticSink) {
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
export function bindCourseChanges(store: CourseChangeSnapshotSource, report: RecordDiagnosticSink) {
  return createRecordReader(
    courseChangesTable,
    store.table(courseChangesTable),
    courseChangeContract,
    report,
  )
}

/**
 * @param store The open Learn domain.
 * @param courseId The owning course.
 * @param changeNumber The deciding course's committed upper bound.
 * @param contiguous Require every numbered predecessor consumed by an ancestry proof.
 * @yields {object} Committed changes newest first, classified only as consumed.
 */
export function* readPublishedChanges(
  store: Store,
  courseId: string,
  changeNumber: number,
  contiguous = false,
) {
  const table = courseChangesTable
  if (contiguous) {
    for (let number = changeNumber; number > 0; number--) {
      const key = courseChangeKey.make(courseId, number)
      const raw = readConfirmed(() => store.table(table).get(key))
      // The course confirms this address should exist; a missing row is damaged history.
      yield { table, key, record: classifyRecord(key, raw, courseChangeContract) }
    }
    return
  }
  const numbered = []
  const rows = readConfirmed(() => Array.from(store.table(table).entries()))
  for (const [key, raw] of rows) {
    if (courseChangeKey.owner(key) !== courseId) continue
    const number = courseChangeKey.number(key)
    if (number <= changeNumber) numbered.push({ key, raw, number })
  }
  numbered.sort((a, b) => b.number - a.number)
  for (const { key, raw } of numbered) {
    yield { table, key, record: classifyRecord(key, raw, courseChangeContract) }
  }
}
