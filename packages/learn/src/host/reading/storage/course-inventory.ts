import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import {
  classifyRecord,
  ownRecordField,
  type RecordContract,
} from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import { compositionKey, parseModuleCompositionRecord } from './composition-record.ts'
import { parseCourseFileRecord } from './course-file-record.ts'
import { parseDraftRecord, parseExerciseCheckRecord } from './fixture-exercise-records.ts'
import { lastPlaceContract } from './last-place-repository.ts'
import { parseStepContentRecord, stepContentTranslations } from './step-content-record.ts'
import { bindStudiedMarkRecords } from './studied-mark-record.ts'

export const COMPOSITIONS_TABLE = 'compositions'

const courseParsers = {
  [COMPOSITIONS_TABLE]: parseModuleCompositionRecord,
  step_contents: parseStepContentRecord,
  exercise_checks: parseExerciseCheckRecord,
  drafts: parseDraftRecord,
  course_files: parseCourseFileRecord,
} as const
const stepOwned = new Set<CourseTable>(['step_contents', 'exercise_checks', 'drafts'])

type CourseTable = keyof typeof courseParsers
type Report = Parameters<typeof createRecordReader>[3]
type CourseOwned = { courseId: string; stepId?: string }
type CompositionPointer = { moduleId: string; compositionNumber: number }

function verifiesFixtureOwner(key: string, raw: unknown) {
  const [courseId, stepId, version, check] = key.split('/')
  if (!courseId || !stepId) return false
  if (ownRecordField(raw, 'owner') !== `${courseId}/${stepId}`) return false
  const data = ownRecordField(raw, 'data')
  const expected = { courseId, stepId, stepVersion: Number(version) }
  return Object.entries(
    check === undefined ? expected : { ...expected, checkVersion: Number(check) },
  ).every(([field, value]) => {
    const declared = ownRecordField(data, field)
    return declared === undefined || declared === value
  })
}

/**
 * @param table The native Reading table.
 * @returns The shared read and write validation for rows of that table.
 */
export function courseContract<T extends CourseTable>(
  table: T,
): Pick<RecordContract<CourseOwned>, 'version' | 'ownerOf' | 'translations' | 'verifyOwner'> & {
  parse: (typeof courseParsers)[T]
  ownerFromKey(key: string): string | undefined
} {
  return {
    version: nativeDomain.tables[table].recordVersion,
    parse: courseParsers[table],
    ...(table === 'step_contents' ? { translations: stepContentTranslations } : {}),
    ...(table === 'drafts' || table === 'exercise_checks'
      ? { verifyOwner: verifiesFixtureOwner }
      : {}),
    ownerOf: ({ courseId, stepId }) => (stepId === undefined ? courseId : `${courseId}/${stepId}`),
    ownerFromKey(key: string) {
      if (isNativeRowKey(nativeDomain.tables, table, key))
        return key.split('/', stepOwned.has(table) ? 2 : 1).join('/')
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
