import { createGenerationFence } from '../../storage/generation-fence.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import type { createRecordReader } from '../../storage/record-reader.ts'
import { createRecordWriter } from '../../storage/record-writer.ts'
import { StoreError } from '../../storage/store-error.ts'
import { bindLastPlaces } from './course-inventory.ts'

type Report = Parameters<typeof createRecordReader>[3]
export type CourseInventory = (
  report: Report,
) => Pick<ReturnType<typeof createRecordReader>, 'course'>[]

/**
 * @param error Native write or pre-dispatch failure.
 * @returns Only an already-classified storage failure; unexpected exceptions stay exceptional.
 */
export function readingWriteFailure(error: unknown): StoreError['outcome'] {
  if (error instanceof StoreError) return error.outcome
  throw error
}

/**
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param log The sink for safe native record diagnostics.
 * @param snapshots The Host-composed course inventory.
 * @returns The fenced writer, required release and safe diagnostic sink for the repository.
 */
export function createReadingWriter(
  store: Parameters<typeof createRecordWriter>[0],
  generation: Parameters<typeof createGenerationFence>[0],
  log: (metadata: object) => void,
  snapshots: CourseInventory,
): {
  writer: ReturnType<typeof createRecordWriter>
  report: Report
  requiredVersion: string | undefined
} {
  const report: Report = ({ table, key, problem }) => {
    // Even a canonical link key contains a reversible conversation address.
    const includeKey =
      table !== 'conversation_links' && isNativeRowKey(nativeDomain.tables, table, key)
    const detail = includeKey ? { table, key, problem } : { table, problem }
    log(detail)
  }
  snapshots(report)
  const fence = createGenerationFence(generation)
  const writer = createRecordWriter(store, fence, (courseId) => [
    ...snapshots(() => {}).map((snapshot) => snapshot.course(courseId)),
    bindLastPlaces(store, () => {}).course(courseId),
  ])
  return { writer, report, requiredVersion: fence.requiredVersion }
}
