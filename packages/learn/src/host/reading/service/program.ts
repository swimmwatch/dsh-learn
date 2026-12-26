import { courseMetrics, isCourseId } from '../../library/index.ts'
import type {
  GetProgramRequest,
  ProgramView,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'

export type StepFact = Omit<
  ProgramView['modules'][number]['lessons'][number]['steps'][number],
  'position'
> & {
  score: number
  maxPoints: number
}

type LessonFact = { lessonId: string; title: string; steps: readonly StepFact[] }
type ModuleView = ProgramView['modules'][number]
type ModuleFact = Pick<ModuleView, 'moduleId' | 'title' | 'weightPercent' | 'maxPoints'> & {
  lessons: readonly LessonFact[] | null
}
type CourseFact = Pick<
  ProgramView,
  'courseId' | 'title' | 'changeNumber' | 'awaitingDiagnostic'
> & {
  passThreshold: number
  modules: readonly ModuleFact[]
}

type ReadFailure =
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
  | { kind: 'content-unavailable'; courseId: string; reason: 'record-damaged' | 'record-newer' }

export type ProgramRead = { kind: 'snapshot'; course: CourseFact } | ReadFailure
type ProgramOutcome =
  | { kind: 'program'; program: ProgramView }
  | { kind: 'invalid-input'; issues: ValidationIssue[] }
  | ReadFailure

type ReadProgram = (courseId: string, signal?: AbortSignal) => Promise<ProgramRead>

function projectLesson(lesson: LessonFact, number: string) {
  const { lessonId, title } = lesson
  let completedSteps = 0
  let score = 0
  let maxPoints = 0
  const steps = lesson.steps.map(({ score: points, maxPoints: maximum, ...marker }, index) => {
    if (marker.completed) completedSteps++
    score += points
    maxPoints += maximum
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

// Keep ModuleView independent of the panel RPC so the agent read can reuse it.
function projectModule(module: ModuleFact, index: number): ModuleView {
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

function projectProgram({ modules: facts, passThreshold, ...course }: CourseFact): ProgramView {
  const modules = facts.map(projectModule)
  let score = 0
  let maxScore = 0
  let preparedMaxScore = 0
  let numerator = 0n
  let denominator = 1n
  for (const module of modules) {
    maxScore += module.maxPoints
    if (module.readiness === 'not-prepared') continue
    preparedMaxScore += module.maxPoints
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
      maxScore,
      preparedMaxScore,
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
