import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import { parseCourseChangeRecord } from './course-change-record.ts'
import { parsePlanVersionRecord } from './plan-version-record.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>
type Report = Parameters<typeof createRecordReader>[3]

const ownerFromKey = (table: 'plan_versions' | 'course_changes', key: string) =>
  isNativeRowKey(nativeDomain.tables, table, key) ? key.split('/', 1)[0] : undefined

export const courseChangeNumberFromKey = (key: string) =>
  ownerFromKey('course_changes', key) === undefined ? NaN : Number(key.split('/')[1])

/**
 * @param store The open Learn domain.
 * @param report The sink for classified plan versions.
 * @returns The plan versions reader for this snapshot.
 */
export function bindPlanVersions(store: Store, report: Report) {
  return createRecordReader(
    'plan_versions',
    store.table('plan_versions'),
    {
      version: nativeDomain.tables.plan_versions.recordVersion,
      parse: parsePlanVersionRecord,
      ownerOf: ({ courseId }) => courseId,
      ownerFromKey: (key) => ownerFromKey('plan_versions', key),
    },
    report,
  )
}

/**
 * @param store The open Learn domain.
 * @param report The sink for classified course changes.
 * @returns The course changes reader for this snapshot.
 */
export function bindCourseChanges(store: Store, report: Report) {
  return createRecordReader(
    'course_changes',
    store.table('course_changes'),
    {
      version: nativeDomain.tables.course_changes.recordVersion,
      parse: parseCourseChangeRecord,
      ownerOf: ({ courseId }) => courseId,
      ownerFromKey: (key) => ownerFromKey('course_changes', key),
    },
    report,
  )
}
