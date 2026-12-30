import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import type { TransactionManager } from '../service/last-place.ts'
import { lastPlaceContract as contract } from './last-place-repository.ts'

type WriteState = 'started' | 'confirmed' | 'cancelled' | 'refused' | 'unknown-state'
type WriteDiagnostic = { correlation: string; state: WriteState }
type WriteLogger = { info(format: string, metadata: WriteDiagnostic): void }

/**
 * @param writer The opening's writer, which classifies fenced courses.
 * @param eligibility Recovery's gate for new mutations.
 * @returns The existing storage refusal mapping and admission in the held course scope.
 */
export function lastPlaceAdmission(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'requireCourseMutation'>,
  eligibility: CourseChangeEligibility,
) {
  return {
    requireChange: (courseId: string) => {
      if (eligibility.canChangeCourse(courseId)) return
      writer.requireCourseMutation(courseId)
      throw storageUnavailable('not-open', 'Запись недоступна.')
    },
    failure: (error: unknown) => {
      if (error instanceof StoreError) return error.outcome
      throw error
    },
  }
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
    /**
     * A late abort does not revoke a write acknowledgement, and diagnostic failures cannot turn
     * an unknown or refused outcome into success.
     * @param prepare Resolves the exact replacement only while the caller remains active.
     * @param signal Checked before preparation and dispatch, not after acknowledgement.
     * @returns Confirmed or cancelled; thrown storage outcomes retain their original meaning.
     */
    async within(prepare, signal) {
      let correlation: string | undefined
      const log = (state: WriteState) => {
        try {
          if (logger && state === 'started') correlation = globalThis.crypto.randomUUID()
          if (logger && correlation) logger.info('Last-place write %o', { correlation, state })
        } catch {
          // Neither preparing nor emitting a diagnostic can decide a write outcome.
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
