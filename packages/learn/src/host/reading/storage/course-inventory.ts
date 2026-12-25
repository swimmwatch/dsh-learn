import { parseCourseChangeRecord, parsePlanVersionRecord } from '../../authoring/index.ts'
import { parseCourseRecord } from '../../library/index.ts'
import { createGenerationFence } from '../../storage/generation-fence.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import { isNativeRowKey, recordId } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import { createRecordWriter } from '../../storage/record-writer.ts'
import { parseModuleCompositionRecord } from './composition-record.ts'
import { parseCourseFileRecord } from './course-file-record.ts'
import { lastPlaceContract } from './last-place-repository.ts'
import { parseStepContentRecord } from './step-content-record.ts'

const courseParsers = {
  courses: parseCourseRecord,
  plan_versions: parsePlanVersionRecord,
  compositions: parseModuleCompositionRecord,
  step_contents: parseStepContentRecord,
  course_files: parseCourseFileRecord,
  course_changes: parseCourseChangeRecord,
} as const

type CourseTable = keyof typeof courseParsers
type Report = Parameters<typeof createRecordReader>[3]
type CourseOwned = { courseId: string; stepId?: string }

function courseContract(table: CourseTable): RecordContract<CourseOwned> {
  return {
    version: nativeDomain.tables[table].recordVersion,
    parse: courseParsers[table],
    ownerOf: ({ courseId, stepId }) => (stepId === undefined ? courseId : `${courseId}/${stepId}`),
    ownerFromKey(key: string) {
      if (table === 'courses') return recordId.safeParse(key).success ? key : undefined
      if (key.includes('/') && isNativeRowKey(nativeDomain.tables, table, key))
        return key.split('/', table === 'step_contents' ? 2 : 1).join('/')
      return undefined
    },
  }
}

/**
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param log The sink for safe native record diagnostics.
 * @returns The fenced writer and a safe diagnostic sink for the reading repository.
 */
export function createReadingWriter(
  store: Parameters<typeof createRecordWriter>[0],
  generation: Parameters<typeof createGenerationFence>[0],
  log: (metadata: object) => void,
): { writer: ReturnType<typeof createRecordWriter>; report: Report } {
  const report: Report = ({ table, key, problem }) => {
    const detail = isNativeRowKey(nativeDomain.tables, table, key)
      ? { table, key, problem }
      : { table, problem }
    log(detail)
  }
  const snapshots = (diagnose: Report) =>
    (Object.keys(courseParsers) as CourseTable[]).map((table) =>
      createRecordReader(table, store.table(table), courseContract(table), diagnose),
    )
  snapshots(report)
  const lastPlaces = store.table('last_places')
  const writer = createRecordWriter(store, createGenerationFence(generation), (courseId) => [
    ...snapshots(() => {}).map((snapshot) => snapshot.course(courseId)),
    createRecordReader('last_places', lastPlaces, lastPlaceContract, () => {}).course(courseId),
  ])
  return { writer, report }
}
