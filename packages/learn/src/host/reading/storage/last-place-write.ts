import type { createRecordWriter } from '../../storage/record-writer.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import type { TransactionManager } from '../service/last-place.ts'
import { lastPlaceContract as contract } from './last-place-repository.ts'

type WriteState = 'started' | 'confirmed' | 'cancelled' | 'refused' | 'unknown-state'
type WriteLogger = {
  info(format: string, metadata: { correlation: string; state: WriteState }): void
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
 * @param logger The native DSH logger for the last-place adapter.
 * @returns The last-place write scope for this store opening.
 */
export function createLastPlaceTransactions(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'write'>,
  logger?: WriteLogger,
): TransactionManager {
  return {
    async within(prepare, signal) {
      const correlation = logger && globalThis.crypto.randomUUID()
      const log = (state: WriteState) => {
        try {
          if (logger && correlation) logger.info('Last-place write %o', { correlation, state })
        } catch {
          // A diagnostic sink cannot decide the outcome of a write.
        }
      }
      log('started')
      let state: WriteState = 'cancelled'
      try {
        if (signal?.aborted) return { kind: state }
        const { value, preserveAt } = prepare()
        if (signal?.aborted) return { kind: state }
        const confirmed = await writeLastPlace(writer, value.courseId, value, preserveAt, signal)
        state = confirmed ? 'confirmed' : 'cancelled'
        return { kind: state }
      } catch (error) {
        state = isUnknownWriteFailure(error) ? 'unknown-state' : 'refused'
        throw error
      } finally {
        log(state)
      }
    },
  }
}
