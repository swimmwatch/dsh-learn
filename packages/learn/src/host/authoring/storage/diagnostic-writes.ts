import {
  bindDiagnosticHistorySnapshot,
  type DiagnosticRecord,
  diagnosticRecordContract,
  type PublishedCourseStore,
  type ReadPendingDeletion,
} from '../../library/index.ts'
import type { bindMaterialListSnapshot } from '../../materials/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import type {
  DiagnosticStartIntent,
  DiagnosticStartRepository,
} from '../service/start-diagnostic.ts'
import type { DiagnosticUpdateRepository } from '../service/update-diagnostic.ts'
import { readSavedLearnerProfile } from './course-learner-profile.ts'

const table = 'diagnostics'

interface DiagnosticWriteSources {
  store: PublishedCourseStore
  writer: ReturnType<typeof createRecordWriter>
  queue: Pick<CourseWriteQueue, 'within'>
  readPending: ReadPendingDeletion
  readMaterials: ReturnType<typeof bindMaterialListSnapshot>
  report: RecordDiagnosticSink
}

/**
 * @param intent The admitted start, before any learner answer.
 * @returns The single v1 deciding record with no saved outcomes yet.
 */
function initialRecord(intent: DiagnosticStartIntent): DiagnosticRecord {
  return {
    courseId: intent.courseId,
    diagnosticId: intent.diagnosticId,
    kind: intent.diagnosticKind,
    state: 'in-progress',
    startedAt: intent.startedAt,
    finishedAt: null,
    usedObservations: intent.usedObservations.map(({ source, description, observedAt }) => ({
      source,
      description,
      observedAt,
    })),
    premises: intent.premises.map(({ premiseId, statement, interpretation }) => ({
      premiseId,
      statement,
      interpretation: interpretation ?? null,
      outcome: null,
      doubtful: false,
    })),
    questions: intent.questions.map(({ questionId, premiseId, text }) => ({
      questionId,
      premiseId,
      text,
      answer: null,
      clarifications: [],
    })),
  }
}

/**
 * @param sources The same opening's generation-fenced writer, queue and classified readers.
 * @returns The start and update ports; one diagnostic row is their only deciding effect.
 */
export function bindDiagnosticWrites(
  sources: DiagnosticWriteSources,
): DiagnosticStartRepository & DiagnosticUpdateRepository {
  const { store, writer, queue, readPending, readMaterials, report } = sources
  const snapshot = bindDiagnosticHistorySnapshot(store, report, readPending)

  /**
   * @param data The new or replacement record admitted under this course's queue.
   * @param signal Cancellation before the deciding put, not a reason to ignore its outcome.
   * @returns Confirmed data, no dispatch, or the native unknown acknowledgement outcome.
   */
  async function save(
    data: DiagnosticRecord,
    signal: AbortSignal,
  ): ReturnType<DiagnosticStartRepository['insert']> {
    const { courseId, diagnosticId: key } = data
    try {
      const saved = await writer.write({
        table,
        key,
        courseId,
        signal,
        value: { v: diagnosticRecordContract.version, owner: courseId, data },
        contract: diagnosticRecordContract,
      })
      return saved ? { kind: 'saved', record: data } : false
    } catch (error) {
      if (isUnknownWriteFailure(error)) return { kind: 'TOOL_OUTCOME_UNKNOWN' }
      throw error
    }
  }

  return {
    within: (id, work, signal) => queue.within(id, work, signal),
    read: (courseId) => snapshot(courseId, 'current'),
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
    async insert(intent, signal) {
      const data = initialRecord(intent)
      // A new ID is an empty address, not permission to replace any confirmed history.
      if (writer.read(table, data.diagnosticId) !== undefined)
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      return save(data, signal)
    },
    replace: save,
  }
}
