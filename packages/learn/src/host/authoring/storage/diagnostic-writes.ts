import {
  bindDiagnosticHistorySnapshot,
  type DiagnosticRecord,
  diagnosticRecordContract,
} from '../../library/index.ts'
import type { bindMaterialListSnapshot } from '../../materials/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import type {
  DiagnosticStartIntent,
  DiagnosticStartRepository,
} from '../service/start-diagnostic.ts'
import { readSavedLearnerProfile } from './course-learner-profile.ts'

const table = 'diagnostics'

interface DiagnosticWriteSources {
  store: NonNullable<Parameters<typeof bindDiagnosticHistorySnapshot>[0]>
  writer: ReturnType<typeof createRecordWriter>
  queue: Pick<CourseWriteQueue, 'within'>
  readPending: Parameters<typeof bindDiagnosticHistorySnapshot>[2]
  readMaterials: ReturnType<typeof bindMaterialListSnapshot>
  report: Parameters<typeof bindDiagnosticHistorySnapshot>[1]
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
 * @returns The narrow start repository; one diagnostic row is its only deciding effect.
 */
export function bindDiagnosticWrites(sources: DiagnosticWriteSources): DiagnosticStartRepository {
  const { store, writer, queue, readPending, readMaterials, report } = sources
  const snapshot = bindDiagnosticHistorySnapshot(store, report, readPending)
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
      const { courseId, diagnosticId: key } = data
      // A new ID is an empty address, not permission to replace any confirmed history.
      if (writer.read(table, key) !== undefined)
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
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
    },
  }
}
