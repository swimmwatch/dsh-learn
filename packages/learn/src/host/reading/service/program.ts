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
import { calculateModuleProgress, calculateProgramProgress } from '../model/program-progress.ts'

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
type LessonProgress = ReturnType<typeof calculateModuleProgress<LessonFact>>['lessons'][number]

/**
 * Reading steps contribute markers but not score or attainable points.
 * @param facts Ordered markers and their confirmed completion for the selected composition.
 * @param number Display position within the current program, not a stored identity.
 * @returns Lesson view with scores kept separate from completion.
 */
function projectLesson(facts: LessonProgress, number: string) {
  const { lesson, completedSteps, totalSteps, completed } = facts
  const { lessonId, title } = lesson
  let score = 0
  let maxPoints = 0
  const steps = lesson.steps.map(({ score: points, maxPoints: maximum, ...marker }, index) => {
    if (marker.kind === 'exercise') {
      score += points
      maxPoints += maximum
    }
    return { ...marker, position: index + 1 }
  })
  return {
    lessonId,
    number,
    title,
    completedSteps,
    totalSteps,
    score,
    maxPoints,
    completed,
    steps,
  }
}

function projectModuleWithProgress(module: ModuleFact, index: number) {
  const { lessons: published, ...planned } = module
  const number = String(index + 1)
  const progress = calculateModuleProgress(published ?? [])
  const lessons = progress.lessons.map((lesson, i) =>
    projectLesson(lesson, `${number}.${String(i + 1)}`),
  )
  const view: ModuleView = {
    ...planned,
    number,
    readiness: published ? 'prepared' : 'not-prepared',
    caption: published ? 'none' : 'not-prepared',
    progressPercent: progress.progressPercent,
    score: lessons.reduce((sum, lesson) => sum + lesson.score, 0),
    completed: progress.completed,
    lessons,
  }
  const weightedCounts = { weightPercent: planned.weightPercent, ...progress.counts }
  return { view, weightedCounts }
}

/**
 * @param module Planned metadata and the facts of published lessons, if prepared.
 * @param index The module's zero-based position in the plan.
 * @returns The module view shared by the panel and the agent read.
 */
export function projectModule(module: ModuleFact, index: number): ModuleView {
  return projectModuleWithProgress(module, index).view
}

/**
 * Unprepared modules count toward the plan maximum, not prepared score or progress.
 * @param snapshot Facts from the single confirmed program snapshot.
 * @param snapshot.modules All plan modules with readiness distinguished from an empty lesson list.
 * @param snapshot.passThreshold The authority's threshold, not derived from current readiness.
 * @returns Ordered module views and aggregate course metrics.
 */
function projectProgram({ modules: facts, passThreshold, ...course }: CourseFact): ProgramView {
  const projected = facts.map(projectModuleWithProgress)
  const modules = projected.map(({ view }) => view)
  let score = 0
  for (const module of modules) {
    if (module.readiness === 'not-prepared') continue
    score += module.score
  }
  const weightedCounts = projected.map((module) => module.weightedCounts)
  return {
    ...course,
    modules,
    metrics: courseMetrics({
      score,
      ...courseMaxima(facts, ({ lessons }) => lessons !== null),
      passThreshold,
      progressPercent: calculateProgramProgress(weightedCounts),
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
