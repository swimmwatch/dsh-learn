import type { createRecordWriter } from '../../storage/record-writer.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { readConfirmed, refuseNewerCourseWrite } from '../../storage/store-write-errors.ts'
import type { MarkStudiedPorts } from '../service/mark-studied.ts'
import { type MarkReadStore, putStudiedMark, readStudiedMark } from './studied-mark-record.ts'

export type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'

type StudiedMarkWritePorts = Pick<MarkStudiedPorts, 'readMark' | 'put'>
type StudiedMarkStore = MarkReadStore & {
  table(name: 'set_aside_records'): { entries(): Iterable<[string, unknown]> }
}
type StudiedMarkWriter = Pick<
  ReturnType<typeof createRecordWriter>,
  'requireCourseMutation' | 'write'
>

/**
 * @param store The original ready opening; slot uncertainty is scoped to its exact identity.
 * @param writer The opening's fenced writer and native acknowledgement.
 * @param eligibility Recovery's gate for new mutations, not for confirmed repeat reads.
 * @param requiredVersion Known upgrade release from the current store's generation fence.
 * @returns The service ports for classified mark reads and acknowledged writes.
 */
export function bindStudiedMarkWrite(
  store: StudiedMarkStore,
  writer: StudiedMarkWriter,
  eligibility: CourseChangeEligibility,
  requiredVersion: string | undefined,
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
      const eligible = eligibility.canChangeCourse(courseId)
      // Only a new mark needs this protection here. Recovery and LastPlace keep their own
      // inventories, and the private store has already reported preservation diagnostics.
      const preserved = readConfirmed(() =>
        preservation.inspect(store.table('set_aside_records'), () => {}).course(courseId),
      )
      refuseNewerCourseWrite(courseId, [preserved], requiredVersion)
      if (!eligible) {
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
