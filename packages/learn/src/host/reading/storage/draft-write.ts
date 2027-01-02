import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { readConfirmed, refuseNewerCourseWrite } from '../../storage/store-write-errors.ts'
import type { SaveDraftPorts } from '../service/save-draft.ts'
import { courseContract } from './course-inventory.ts'
import { draftKey } from './fixture-exercise-records.ts'
import { readFixtureDraft } from './step-edition.ts'

const table = 'drafts'
const contract = courseContract(table)
type Writer = Pick<ReturnType<typeof createRecordWriter>, 'requireCourseMutation' | 'write'>
type Store = Parameters<typeof readFixtureDraft>[0] & {
  table(name: 'set_aside_records'): { entries(): Iterable<[string, unknown]> }
}

/**
 * @param store The original ready opening, never an alternate connection.
 * @param writer Its existing fenced writer and native acknowledgement.
 * @param eligibility Recovery and deletion admission for the currently held course.
 * @param report Metadata-only diagnostics for the exact draft address.
 * @returns Classified current draft and one acknowledged deciding write.
 */
export function bindDraftWrite(
  store: Store,
  writer: Writer,
  eligibility: CourseChangeEligibility,
  report: RecordDiagnosticSink,
): Pick<SaveDraftPorts, 'read' | 'put'> {
  return {
    read(address, kind) {
      const { courseId } = address
      const draft = readFixtureDraft(store, address, report)
      if (typeof draft === 'string') {
        throw new StoreError(
          { kind: 'content-unavailable', entity: 'course', id: courseId, reason: draft },
          'Черновик недоступен.',
        )
      }
      const saved = readConfirmed(() =>
        preservation.inspect(store.table('set_aside_records'), () => {}).course(courseId),
      )
      refuseNewerCourseWrite(courseId, [saved], undefined)
      writer.requireCourseMutation(courseId)
      // Only a proved published choice may bypass numbered recovery; text admission is unchanged.
      if (kind === 'text' && !eligibility.canChangeCourse(courseId))
        throw storageUnavailable('not-open', 'Запись недоступна.')
      return draft
    },
    put(data, preserve, signal) {
      const { courseId, stepId, stepVersion, updatedAt } = data
      const key = draftKey(courseId, stepId, stepVersion)
      const owner = `${courseId}/${stepId}`
      return writer.write(
        { table, key, courseId, value: { v: contract.version, owner, data }, contract, signal },
        preserve ? { draftDamagedAt: updatedAt } : undefined,
      )
    },
  }
}
