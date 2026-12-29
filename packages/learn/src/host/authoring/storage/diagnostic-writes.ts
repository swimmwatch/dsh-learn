import {
  bindDiagnosticHistorySnapshot,
  diagnosticRecordContract,
  readDiagnosticHistory,
} from '../../library/index.ts'
import type { bindMaterialListSnapshot } from '../../materials/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import type { DiagnosticStartRepository } from '../service/start-diagnostic.ts'
import { readSavedLearnerProfile } from './course-learner-profile.ts'

const table = 'diagnostics'

/**
 * @param store The ready native opening, shared with the writer and classified snapshots.
 * @param writer The opening's generation-fenced writer.
 * @param queue The existing per-course write queue, also used by deletion and profile edits.
 * @param readPending The acknowledged deletion status from the same opening.
 * @param readMaterials Classified material metadata, not content or search readiness.
 * @param report Metadata-only diagnostics for history classification.
 * @returns The narrow start repository; one diagnostic row is its only deciding effect.
 */
export function bindDiagnosticWrites(
  store: NonNullable<Parameters<typeof bindDiagnosticHistorySnapshot>[0]>,
  writer: ReturnType<typeof createRecordWriter>,
  queue: Pick<CourseWriteQueue, 'within'>,
  readPending: Parameters<typeof bindDiagnosticHistorySnapshot>[2],
  readMaterials: ReturnType<typeof bindMaterialListSnapshot>,
  report: Parameters<typeof bindDiagnosticHistorySnapshot>[1],
): DiagnosticStartRepository {
  const snapshot = bindDiagnosticHistorySnapshot(store, report, readPending)
  return {
    within: (id, work, signal) => queue.within(id, work, signal),
    read(courseId) {
      const current = snapshot(courseId)
      if (current.kind !== 'snapshot') return current
      return { ...readDiagnosticHistory(() => current, courseId), state: current.courseState }
    },
    goalSaved: (courseId) => Boolean(readSavedLearnerProfile(writer, courseId)?.goal?.trim()),
    learnerMaterialRead(courseId) {
      const materials = readMaterials(courseId)
      if (materials.kind !== 'readable')
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      return materials.items.some(({ addedBy, state, completeness, currentVersion }) => {
        if (addedBy !== 'learner' || state !== 'candidate') return false
        return completeness !== 'none' && currentVersion !== null
      })
    },
    async insert(data, signal) {
      const { courseId, diagnosticId: key } = data
      // A new ID is an empty address, not permission to replace any confirmed history.
      if (writer.read(table, key) !== undefined)
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      try {
        return await writer.write({
          table,
          key,
          courseId,
          signal,
          value: { v: diagnosticRecordContract.version, owner: courseId, data },
          contract: diagnosticRecordContract,
        })
      } catch (error) {
        if (isUnknownWriteFailure(error)) return { kind: 'TOOL_OUTCOME_UNKNOWN' }
        throw error
      }
    },
  }
}
