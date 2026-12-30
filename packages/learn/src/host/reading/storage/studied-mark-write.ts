import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import type { MarkStudiedPorts } from '../service/mark-studied.ts'
import { type MarkReadStore, putStudiedMark, readStudiedMark } from './studied-mark-record.ts'

export type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'

type StudiedMarkWritePorts = Pick<MarkStudiedPorts, 'readMark' | 'put'>
type StudiedMarkWriter = Pick<
  ReturnType<typeof createRecordWriter>,
  'requireCourseMutation' | 'write'
>

/**
 * @param store The original ready opening; slot uncertainty is scoped to its exact identity.
 * @param writer The opening's fenced writer and native acknowledgement.
 * @param eligibility Recovery's gate for new mutations, not for confirmed repeat reads.
 * @returns The service ports for classified mark reads and acknowledged writes.
 */
export function bindStudiedMarkWrite(
  store: MarkReadStore,
  writer: StudiedMarkWriter,
  eligibility: CourseChangeEligibility,
): StudiedMarkWritePorts & { failure: (error: unknown) => StoreError['outcome'] } {
  return {
    readMark(courseId, stepId) {
      const mark = readStudiedMark(store, courseId, stepId)
      if (mark.kind !== 'readable') return null
      const { stepVersion, studiedAt } = mark.data
      return { stepVersion, studiedAt }
    },
    put(mark, signal) {
      const { courseId } = mark
      if (!eligibility.canChangeCourse(courseId)) {
        // Report a known newer record instead of masking it with a general recovery refusal.
        writer.requireCourseMutation(courseId)
        throw storageUnavailable('not-open', 'Запись недоступна.')
      }
      return putStudiedMark(writer, mark, signal)
    },
    failure(error) {
      if (error instanceof StoreError) return error.outcome
      throw error
    },
  }
}
