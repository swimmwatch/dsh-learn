import { RECORD_READ_REASON, type RecordReadReason } from '../../../shared/course-read-errors.ts'
import {
  type PublishedCourseStore,
  type PublishedModuleReaders,
  readPublishedModules,
} from '../../library/index.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import type { CourseListPage } from '../../types.ts'
import { calculateProgramProgress } from '../model/program-progress.ts'
import type { ProgramRead, StepFact } from '../service/program.ts'
import {
  confirmedCourseTables,
  readCourseDiagnostic,
  readCourseState,
  type ReadPendingCourseDeletion,
} from './course-read-facts.ts'
import { readPublishedActivity } from './step-snapshot.ts'
import { readStudiedMark, studiedMarkKey } from './studied-mark-record.ts'

type PublishedModules = Extract<
  ReturnType<typeof readPublishedModules>,
  { modules: unknown }
>['modules']

function unreadable(courseId: string, reason: RecordReadReason): ProgramRead {
  return { kind: 'content-unavailable', courseId, reason }
}

/**
 * Read the exact current step addresses only. The first theory mark survives a version or move;
 * a practice check does not supply a result, and the current native format has no practice facts.
 * @param store The original opening, not an adapter that loses unsettled-slot tracking.
 * @param courseId The owning course of the current composition.
 * @param modules Already captured, ordered authority, without a second course read.
 * @param report Metadata only for an unreadable mark owned by this course.
 * @returns Published modules with completion on each current step reference.
 */
export function readPublishedStudy(
  store: Parameters<typeof readStudiedMark>[0],
  courseId: string,
  modules: readonly PublishedModules[number][],
  report: RecordDiagnosticSink,
) {
  return modules.map(({ lessons, ...module }) => ({
    ...module,
    lessons:
      lessons?.map(({ steps, ...lesson }) => ({
        ...lesson,
        steps: steps.map(({ stepId, checkVersion }) => {
          if (checkVersion !== null) return { stepId, completed: false }
          const mark = readStudiedMark(store, courseId, stepId)
          if (mark.kind === 'unreadable' && mark.owner === courseId)
            report({
              table: 'studied_marks',
              key: studiedMarkKey(courseId, stepId),
              problem: mark.problem,
            })
          return { stepId, completed: mark.kind === 'readable' }
        }),
      })) ?? null,
  }))
}

/**
 * @param store The original opening used by the mark writer.
 * @returns A progress reader for consumers that already captured the effective publication.
 */
export function bindPublishedProgress(
  store: Parameters<typeof readPublishedActivity>[0],
): NonNullable<PublishedModuleReaders['readProgress']> {
  return (courseId, modules, report, activity) => {
    const place = activity
      ? readPublishedActivity(
          store,
          activity.course,
          modules,
          activity.awaitingDiagnostic,
          report,
          activity.readers,
        )
      : { lastActivityAt: null, stepId: undefined }
    const { lastActivityAt, stepId } = place
    const progress = readProgress(store, courseId, modules, report)
    if (!progress) return { lastActivityAt, progressPercent: null, currentLesson: null }
    return {
      lastActivityAt,
      progressPercent: progress.progressPercent,
      currentLesson: currentLesson(progress, stepId),
    }
  }
}

function readProgress(
  store: Pick<PublishedCourseStore, 'table'>,
  courseId: string,
  modules: PublishedModules,
  report: RecordDiagnosticSink,
) {
  try {
    const facts = readPublishedStudy(store, courseId, modules, report)
    return calculateProgramProgress(facts)
  } catch {
    // A selected course can refuse metrics without losing its known place in the ordering.
    return null
  }
}

/**
 * @param program The same ordered, weighted calculation that supplied the Library percentage.
 * @param targetStepId The resolved Continue step, never a caption-driven next step.
 * @returns The selected lesson's counts and the first strictly later prepared title, if eligible.
 */
function currentLesson(
  program: NonNullable<ReturnType<typeof readProgress>>,
  targetStepId?: string,
): CourseListPage['items'][number]['currentLesson'] {
  if (targetStepId === undefined) return null
  let current: CourseListPage['items'][number]['currentLesson'] = null
  for (const [moduleIndex, { module, progress }] of program.modules.entries()) {
    for (const [lessonIndex, entry] of progress.lessons.entries()) {
      const { lesson, completedSteps, totalSteps, completed } = entry
      const { lessonId, title, steps } = lesson
      if (current) return { ...current, nextLessonTitle: title }
      if (!steps.some(({ stepId }) => stepId === targetStepId)) continue
      current = {
        lesson: {
          moduleId: module.moduleId,
          lessonId,
          title,
          number: `${String(moduleIndex + 1)}.${String(lessonIndex + 1)}`,
        },
        completedSteps,
        totalSteps,
        nextLessonTitle: null,
      }
      if (!completed) return current
    }
  }
  return current
}

/**
 * Check the published program before projecting diagnostic state; the outline needs confirmed
 * pointers and markers, not permission to load the separate step bodies.
 * @param store Synchronous reads from this profile opening.
 * @param courseId The addressed authority for all dependent reads.
 * @param report Metadata-only diagnostics for broken pointers.
 * @param readers Feature-owned plan and composition classifiers.
 * @param readStudy Same-opening reads of confirmed marks from the effective steps.
 * @param readPending Separately acknowledged deletion state, if mounted.
 * @returns Program facts from one confirmed snapshot or the classified refusal.
 */
function capture(
  store: PublishedCourseStore,
  courseId: string,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readStudy: (courseId: string, modules: PublishedModules) => ReturnType<typeof readPublishedStudy>,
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
      modules: readStudy(courseId, authority.modules).map(({ lessons, ...module }) => ({
        ...module,
        // The text marker does not require the separate content record or its files.
        lessons:
          lessons?.map(({ steps, ...lesson }) => ({
            ...lesson,
            steps: steps.map<StepFact>((step) => ({
              ...step,
              kind: 'text',
              exerciseType: null,
              score: 0,
              maxPoints: 0,
            })),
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
  const readStudy = (courseId: string, modules: PublishedModules) =>
    readPublishedStudy(store, courseId, modules, report)
  return async (courseId: string): Promise<ProgramRead> => {
    let outcome: ProgramRead
    try {
      outcome = capture(confirmed, courseId, report, readers, readStudy, readPending)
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
