import { createGenerationFence } from '../../storage/generation-fence.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import { createRecordWriter } from '../../storage/record-writer.ts'
import { lastPlaceContract } from './last-place-repository.ts'

type Report = Parameters<typeof createRecordReader>[3]
type CourseInventory = (report: Report) => Pick<ReturnType<typeof createRecordReader>, 'course'>[]

/**
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param log The sink for safe native record diagnostics.
 * @param snapshots The Host-composed course inventory.
 * @returns The fenced writer and a safe diagnostic sink for the reading repository.
 */
export function createReadingWriter(
  store: Parameters<typeof createRecordWriter>[0],
  generation: Parameters<typeof createGenerationFence>[0],
  log: (metadata: object) => void,
  snapshots: CourseInventory,
): { writer: ReturnType<typeof createRecordWriter>; report: Report } {
  const report: Report = ({ table, key, problem }) => {
    const detail = isNativeRowKey(nativeDomain.tables, table, key)
      ? { table, key, problem }
      : { table, problem }
    log(detail)
  }
  snapshots(report)
  const lastPlaces = store.table('last_places')
  const writer = createRecordWriter(store, createGenerationFence(generation), (courseId) => [
    ...snapshots(() => {}).map((snapshot) => snapshot.course(courseId)),
    createRecordReader('last_places', lastPlaces, lastPlaceContract, () => {}).course(courseId),
  ])
  return { writer, report }
}
