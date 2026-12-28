import { RECORD_READ_REASON, type RecordReadReason } from '../../../shared/course-read-errors.ts'
import {
  type PublishedCourseStore,
  type PublishedModuleReaders,
  readPublishedModules,
} from '../../library/index.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import type { ProgramRead, StepFact } from '../service/program.ts'
import {
  confirmedCourseTables,
  readCourseDiagnostic,
  readCourseState,
  type ReadPendingCourseDeletion,
} from './course-read-facts.ts'

function unreadable(courseId: string, reason: RecordReadReason): ProgramRead {
  return { kind: 'content-unavailable', courseId, reason }
}

// The current native format publishes text steps only; there are no results to read yet.
// A marker doesn't need the separate content record or its files.
function stepFact({ stepId }: { stepId: string }): StepFact {
  return { stepId, kind: 'text', exerciseType: null, completed: false, score: 0, maxPoints: 0 }
}

/**
 * Check the published program before projecting diagnostic state; the outline needs confirmed
 * pointers and markers, not permission to load the separate step bodies.
 * @param store Synchronous reads from this profile opening.
 * @param courseId The addressed authority for all dependent reads.
 * @param report Metadata-only diagnostics for broken pointers.
 * @param readers Feature-owned plan and composition classifiers.
 * @param readPending Separately acknowledged deletion state, if mounted.
 * @returns Program facts from one confirmed snapshot or the classified refusal.
 */
function capture(
  store: PublishedCourseStore,
  courseId: string,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readPending?: ReadPendingCourseDeletion,
): ProgramRead {
  const state = readCourseState(store, courseId, report, readPending)
  if (state.kind === 'course-unreadable') return unreadable(courseId, state.reason)
  if (state.kind !== 'active') return state
  const data = state.course
  const authority = readPublishedModules(store, data, readers)
  if (!('modules' in authority)) {
    report(authority)
    return unreadable(courseId, recordReadReason(authority.problem))
  }
  // A non-null check version denotes an exercise, which this text-only format cannot project.
  const incompatible = authority.modules.some(({ lessons }) =>
    lessons?.some(({ steps }) => steps.some(({ checkVersion }) => checkVersion !== null)),
  )
  if (incompatible) return unreadable(courseId, RECORD_READ_REASON.damaged)
  const {
    title,
    changeNumber,
    rules: { passThreshold },
  } = data
  const awaitingDiagnostic = readCourseDiagnostic(store, data, report)
  if (typeof awaitingDiagnostic !== 'boolean') return unreadable(courseId, awaitingDiagnostic)
  return {
    kind: 'snapshot',
    course: {
      courseId,
      title,
      changeNumber,
      passThreshold,
      awaitingDiagnostic,
      modules: authority.modules.map(({ lessons, ...module }) => ({
        ...module,
        lessons:
          lessons?.map(({ lessonId, title, steps }) => ({
            lessonId,
            title,
            steps: steps.map(stepFact),
          })) ?? null,
      })),
    },
  }
}

/**
 * @param store The ready native domain for this profile opening.
 * @param report Metadata-only diagnostics for unreadable authority.
 * @param readers The plan and composition record readers owned by their features.
 * @param readPending The exact course's same-opening deletion status, if mounted.
 * @returns A read that captures one course and its published metadata synchronously.
 */
export function bindProgramSnapshot(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readPending?: ReadPendingCourseDeletion,
) {
  const confirmed = confirmedCourseTables(store)
  return async (courseId: string): Promise<ProgramRead> => {
    let outcome: ProgramRead
    try {
      outcome = capture(confirmed, courseId, report, readers, readPending)
    } catch (error) {
      if (
        !(error instanceof StoreError) ||
        error.outcome.kind !== 'storage-unavailable' ||
        error.outcome.reason !== 'read-failed'
      ) {
        throw error
      }
      outcome = error.outcome
    }
    return Promise.resolve(outcome)
  }
}
