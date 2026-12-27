import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import { courseMaxima, courseMetrics, isCourseId } from '../../library/index.ts'
import type {
  CourseId,
  ExerciseType,
  GetProgramRequest,
  ModuleId,
  ModuleView,
  ProgramView,
  StepKind,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'

export type StepFact = {
  stepId: string
  kind: StepKind
  exerciseType: ExerciseType | null
  completed: boolean
  score: number
  maxPoints: number
}

type LessonFact = { lessonId: string; title: string; steps: readonly StepFact[] }
type ModuleFact = {
  moduleId: ModuleId
  title: string
  weightPercent: number
  maxPoints: number
  lessons: readonly LessonFact[] | null
}
type CourseFact = {
  courseId: CourseId
  title: string
  changeNumber: number
  awaitingDiagnostic: boolean
  passThreshold: number
  modules: readonly ModuleFact[]
}

type ReadFailure =
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; cleanupFailed: boolean }
  | { kind: 'content-unavailable'; courseId: string; reason: RecordReadReason }

export type ProgramRead = { kind: 'snapshot'; course: CourseFact } | ReadFailure
type ProgramOutcome =
  | { kind: 'program'; program: ProgramView }
  | { kind: 'invalid-input'; issues: ValidationIssue[] }
  | ReadFailure

type ReadProgram = (courseId: string, signal?: AbortSignal) => Promise<ProgramRead>

/**
 * Reading steps can finish a lesson without contributing any score or attainable points.
 * @param lesson Ordered markers from the selected composition.
 * @param number Display position within the current program, not a stored identity.
 * @returns Progress and scoring derived independently from the same markers.
 */
function projectLesson(lesson: LessonFact, number: string) {
  const { lessonId, title } = lesson
  let completedSteps = 0
  let score = 0
  let maxPoints = 0
  const steps = lesson.steps.map(({ score: points, maxPoints: maximum, ...marker }, index) => {
    if (marker.completed) completedSteps++
    if (marker.kind === 'exercise') {
      score += points
      maxPoints += maximum
    }
    return { ...marker, position: index + 1 }
  })
  const totalSteps = steps.length
  return {
    lessonId,
    number,
    title,
    completedSteps,
    totalSteps,
    score,
    maxPoints,
    completed: completedSteps === totalSteps,
    steps,
  }
}

function completion(lessons: readonly { completedSteps: number; totalSteps: number }[]) {
  let done = 0
  let total = 0
  for (const { completedSteps, totalSteps } of lessons) {
    done += completedSteps
    total += totalSteps
  }
  return { done, total }
}

/**
 * @param module Planned metadata and the facts of published lessons, if prepared.
 * @param index The module's zero-based position in the plan.
 * @returns The module view shared by the panel and the agent read.
 */
export function projectModule(module: ModuleFact, index: number): ModuleView {
  const { lessons: published, ...planned } = module
  const number = String(index + 1)
  const lessons =
    published?.map((lesson, i) => projectLesson(lesson, `${number}.${String(i + 1)}`)) ?? []
  const { done, total } = completion(lessons)
  return {
    ...planned,
    number,
    readiness: published ? 'prepared' : 'not-prepared',
    caption: published ? 'none' : 'not-prepared',
    progressPercent: total === 0 ? 0 : Math.floor((100 * done) / total),
    score: lessons.reduce((sum, lesson) => sum + lesson.score, 0),
    completed: total > 0 && done === total,
    lessons,
  }
}

/**
 * Unprepared modules count toward the plan maximum, not prepared score or progress. Round progress
 * only after combining the weighted fractions so module display rounding cannot change the total.
 * @param snapshot Facts from the single confirmed program snapshot.
 * @param snapshot.modules All plan modules with readiness distinguished from an empty lesson list.
 * @param snapshot.passThreshold The authority's threshold, not derived from current readiness.
 * @returns Ordered module views and aggregate course metrics.
 */
function projectProgram({ modules: facts, passThreshold, ...course }: CourseFact): ProgramView {
  const modules = facts.map(projectModule)
  let score = 0
  let numerator = 0n
  let denominator = 1n
  for (const module of modules) {
    if (module.readiness === 'not-prepared') continue
    score += module.score
    const { done, total } = completion(module.lessons)
    if (done === 0) continue
    // Sum the exact weighted fractions, not the module display percentages.
    numerator =
      numerator * BigInt(total) + BigInt(module.weightPercent) * BigInt(done) * denominator
    denominator *= BigInt(total)
  }
  return {
    ...course,
    modules,
    metrics: courseMetrics({
      score,
      ...courseMaxima(facts, ({ lessons }) => lessons !== null),
      passThreshold,
      progressPercent: Number(numerator / denominator),
    }),
  }
}

/**
 * @param read Published program metadata and the read's typed refusals.
 * @returns The owner-panel program read workflow.
 */
export function createProgramService(read: ReadProgram) {
  return {
    async getProgram(
      { courseId }: GetProgramRequest,
      signal?: AbortSignal,
    ): Promise<ProgramOutcome> {
      signal?.throwIfAborted()
      if (!isCourseId(courseId)) {
        return {
          kind: 'invalid-input',
          issues: [{ path: 'courseId', reason: 'format', limit: null }],
        }
      }
      const snapshot = await read(courseId, signal)
      signal?.throwIfAborted()
      return snapshot.kind === 'snapshot'
        ? { kind: 'program', program: projectProgram(snapshot.course) }
        : snapshot
    },
  }
}
