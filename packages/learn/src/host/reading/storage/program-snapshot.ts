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
import { readExerciseCheck, readStepEdition } from './step-edition.ts'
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
 * a practice check does not supply a result, and the fixture has no attempt facts.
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
      : { lastActivityAt: null, lesson: undefined }
    const { lastActivityAt, lesson } = place
    const progress = readProgress(store, courseId, modules, report)
    if (!progress) return { lastActivityAt, progressPercent: null, currentLesson: null }
    return {
      lastActivityAt,
      progressPercent: progress.progressPercent,
      currentLesson: currentLesson(progress, lesson),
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
 * @param targetLesson The canonical lesson reference of the resolved Continue step.
 * @returns The selected lesson's counts and the first strictly later prepared title, if eligible.
 */
function currentLesson(
  program: NonNullable<ReturnType<typeof readProgress>>,
  targetLesson?: ReturnType<typeof readPublishedActivity>['lesson'],
): CourseListPage['items'][number]['currentLesson'] {
  if (!targetLesson) return null
  let current: CourseListPage['items'][number]['currentLesson'] = null
  for (const { module, progress } of program.modules) {
    for (const entry of progress.lessons) {
      const { lesson, completedSteps, totalSteps, completed } = entry
      if (current) return { ...current, nextLessonTitle: lesson.title }
      if (module.moduleId !== targetLesson.moduleId || lesson.lessonId !== targetLesson.lessonId)
        continue
      current = {
        lesson: targetLesson,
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
 * @param store Confirmed reads without opening material files.
 * @param courseId Exact course whose prepared compositions are being projected.
 * @param modules Already captured, ordered publication.
 * @param report Metadata-only diagnostics for broken dependent records.
 * @returns The proved fixture maxima or the first scoped compatibility refusal.
 */
function readExerciseMarkers(
  store: PublishedCourseStore,
  courseId: string,
  modules: PublishedModules,
  report: RecordDiagnosticSink,
) {
  const exercises = new Map<string, Pick<StepFact, 'exerciseType' | 'maxPoints'>>()
  for (const { lessons } of modules) {
    for (const { steps } of lessons ?? []) {
      for (const step of steps) {
        // Theory markers need no body. A fixture exercise additionally needs its exact check.
        if (step.checkVersion === null) continue
        const content = readStepEdition(store, courseId, step, report)
        if (typeof content === 'string') return content
        if (content.kind !== 'exercise') return RECORD_READ_REASON.damaged
        const check = readExerciseCheck(
          store,
          courseId,
          { ...step, checkVersion: step.checkVersion },
          report,
        )
        if (typeof check === 'string') return check
        const { form, maxPoints } = content.exercise
        if (check.key.kind !== form.kind) return RECORD_READ_REASON.damaged
        exercises.set(step.stepId, { exerciseType: form.kind, maxPoints })
      }
    }
  }
  return exercises
}

/**
 * Check the published program before projecting diagnostic state; the outline needs confirmed
 * pointers and markers, not permission to load their material or drafts.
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
  const exercises = readExerciseMarkers(store, courseId, authority.modules, report)
  if (typeof exercises === 'string') return unreadable(courseId, exercises)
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
            steps: steps.map<StepFact>((step) => {
              const exercise = exercises.get(step.stepId)
              return exercise === undefined
                ? { ...step, kind: 'text', exerciseType: null, score: 0, maxPoints: 0 }
                : { ...step, kind: 'exercise', score: 0, ...exercise }
            }),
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
