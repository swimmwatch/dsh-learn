import { recordId } from '../../storage/record-formats.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { LastPlaceRepository, TransactionManager } from '../service/last-place.ts'
import { parseLastPlaceRecord } from './last-place-record.ts'

const contract = {
  version: 1,
  parse: parseLastPlaceRecord,
  ownerOf: (place: NonNullable<ReturnType<typeof parseLastPlaceRecord>>) => place.courseId,
  ownerFromKey: (key: string) => (recordId.safeParse(key).success ? key : undefined),
}

/**
 * @param writer The guarded writer for this store.
 * @param courseId The owning course.
 * @param data The complete new last place.
 * @param preserveAt The preservation time, only for an explicit whole replacement.
 * @param signal An optional cancellation signal checked before each native write.
 * @returns Whether the new last place was acknowledged; false if cancelled before dispatch.
 */
export function writeLastPlace(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'write'>,
  courseId: string,
  data: unknown,
  preserveAt?: string,
  signal?: AbortSignal,
) {
  const value = { v: contract.version, owner: courseId, data }
  return writer.write(
    { table: 'last_places', key: courseId, courseId, value, contract, signal },
    ({ owner, problem }) => (problem === 'damaged' && owner === courseId ? preserveAt : undefined),
  )
}

/**
 * @param writer The guarded writer for this store.
 * @param snapshot The classified last-place repository from the same store.
 * @returns The last-place service ports for this store opening.
 */
export function createLastPlaceStorage(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'read' | 'write'>,
  snapshot: LastPlaceRepository,
): { repository: LastPlaceRepository; transactions: TransactionManager } {
  return {
    repository: {
      read(courseId) {
        // A classified snapshot cannot observe native quarantine on its own.
        writer.read('last_places', courseId)
        return snapshot.read(courseId)
      },
    },
    transactions: {
      async within(prepare, signal) {
        if (signal?.aborted) return { kind: 'cancelled' }
        const { value, preserveAt } = prepare()
        if (signal?.aborted) return { kind: 'cancelled' }
        const confirmed = await writeLastPlace(writer, value.courseId, value, preserveAt, signal)
        return { kind: confirmed ? 'confirmed' : 'cancelled' }
      },
    },
  }
}
