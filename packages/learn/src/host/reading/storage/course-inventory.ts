import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord, type RecordContract } from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import { compositionKey, parseModuleCompositionRecord } from './composition-record.ts'
import { parseCourseFileRecord } from './course-file-record.ts'
import { lastPlaceContract } from './last-place-repository.ts'
import { parseStepContentRecord } from './step-content-record.ts'
import { bindStudiedMarkRecords } from './studied-mark-record.ts'

export const COMPOSITIONS_TABLE = 'compositions'

const courseParsers = {
  [COMPOSITIONS_TABLE]: parseModuleCompositionRecord,
  step_contents: parseStepContentRecord,
  course_files: parseCourseFileRecord,
} as const

type CourseTable = keyof typeof courseParsers
type Report = Parameters<typeof createRecordReader>[3]
type CourseOwned = { courseId: string; stepId?: string }
type CompositionPointer = { moduleId: string; compositionNumber: number }

/**
 * @param table The native Reading table.
 * @returns The shared read and write validation for rows of that table.
 */
export function courseContract<T extends CourseTable>(
  table: T,
): Pick<RecordContract<CourseOwned>, 'version' | 'ownerOf'> & {
  parse: (typeof courseParsers)[T]
  ownerFromKey(key: string): string | undefined
} {
  return {
    version: nativeDomain.tables[table].recordVersion,
    parse: courseParsers[table],
    ownerOf: ({ courseId, stepId }) => (stepId === undefined ? courseId : `${courseId}/${stepId}`),
    ownerFromKey(key: string) {
      if (isNativeRowKey(nativeDomain.tables, table, key))
        return key.split('/', table === 'step_contents' ? 2 : 1).join('/')
      return undefined
    },
  }
}

export const compositionRecordContract = courseContract(COMPOSITIONS_TABLE)

/**
 * @param read Synchronous access within the current store opening.
 * @param courseId The owning course.
 * @param pointer The exact composition named by the course.
 * @returns The classified composition metadata and its address for diagnostics.
 */
export function readModuleComposition(
  read: (table: typeof COMPOSITIONS_TABLE, key: string) => unknown,
  courseId: string,
  pointer: CompositionPointer,
) {
  const table = COMPOSITIONS_TABLE
  const key = compositionKey(courseId, pointer.moduleId, pointer.compositionNumber)
  return { table, key, record: classifyRecord(key, read(table, key), compositionRecordContract) }
}

/**
 * @param store The open Learn domain.
 * @param report The sink for classified lesson data.
 * @returns The readers for Reading's course metadata and content.
 */
export function bindReadingCourseRecords(
  store: Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>,
  report: Report,
) {
  const readers = (Object.keys(courseParsers) as CourseTable[]).map((table) =>
    createRecordReader(table, store.table(table), courseContract(table), report),
  )
  return [...readers, bindStudiedMarkRecords(store, report)]
}

/**
 * @param store The open Learn domain.
 * @param report The sink for classified last places.
 * @returns The last places reader for this snapshot.
 */
export function bindLastPlaces(
  store: Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>,
  report: Report,
) {
  return createRecordReader('last_places', store.table('last_places'), lastPlaceContract, report)
}
