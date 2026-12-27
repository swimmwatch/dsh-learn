import type { CourseMetrics, LibrarySection, StorageUnavailableReason } from '../types.ts'

export interface CourseModuleFacts {
  maxPoints: number
  prepared: { lessons: number; steps: number } | null
}

export interface ActiveCourseListFacts {
  state: 'active'
  courseId: string
  title: string
  shortDescription: string | null
  createdAt: string
  origin: 'created' | 'package'
  modules: readonly CourseModuleFacts[]
  score: number
  passThreshold: number
  progressPercent: number
  lastActivityAt: string | null
  awaitingDiagnostic: boolean
}

export type CourseListFacts =
  ActiveCourseListFacts | { state: 'draft' | 'deleting'; courseId: string }

export interface UnreadableCourse {
  courseId: string
  title: string | null
  problem: 'damaged' | 'newer-version'
}

export const diagnosticKinds = ['required', 'optional'] as const
export const diagnosticStates = ['not-started', 'in-progress', 'finished'] as const

export type RecipientDiagnosticFact =
  | { kind: (typeof diagnosticKinds)[number]; state: (typeof diagnosticStates)[number] }
  | { kind: 'unreadable'; problem: UnreadableCourse['problem'] }

export type CourseListRead =
  | {
      kind: 'snapshot'
      courses: readonly CourseListFacts[]
      unreadable: readonly UnreadableCourse[]
    }
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }

/**
 * @param course Readable course facts before evaluating the recipient diagnostic wait.
 * @param diagnostics Classified facts with proven ownership by this course.
 * @returns The course with its wait state, or an unreadable summary if completion cannot be decided.
 */
export function applyRecipientDiagnostic<
  T extends Pick<ActiveCourseListFacts, 'origin' | 'courseId' | 'title'>,
>(
  course: T,
  diagnostics: readonly RecipientDiagnosticFact[] = [],
): (T & { awaitingDiagnostic: boolean }) | UnreadableCourse {
  if (course.origin === 'created') return { ...course, awaitingDiagnostic: false }
  let problem: UnreadableCourse['problem'] | undefined
  for (const diagnostic of diagnostics) {
    // A readable required completion establishes the result even if other rows cannot be read.
    if (diagnostic.kind === 'required' && diagnostic.state === 'finished')
      return { ...course, awaitingDiagnostic: false }
    if (diagnostic.kind === 'unreadable' && problem !== 'newer-version')
      problem = diagnostic.problem
  }
  return problem
    ? { courseId: course.courseId, title: course.title, problem }
    : { ...course, awaitingDiagnostic: true }
}

/**
 * @param facts The current score and configured pass threshold, independent of progress.
 * @returns The course's computed library section.
 */
export function sectionFor(facts: Pick<CourseMetrics, 'score' | 'passThreshold'>): LibrarySection {
  return hasPassed(facts) ? 'completed' : 'in-progress'
}

const hasPassed = ({ score, passThreshold }: Pick<CourseMetrics, 'score' | 'passThreshold'>) =>
  score >= passThreshold

/**
 * @param facts Course totals and threshold, calculated from the selected snapshot.
 * @returns Canonical course metrics shared by the library and program.
 */
export function courseMetrics(
  facts: Omit<CourseMetrics, 'passed' | 'thresholdReachable'>,
): CourseMetrics {
  return {
    ...facts,
    passed: hasPassed(facts),
    thresholdReachable: facts.passThreshold <= facts.preparedMaxScore,
  }
}

/**
 * @param modules The modules in the current plan and their planned maxima.
 * @param isPrepared Whether each module has a published composition.
 * @returns The maxima for the full plan and its prepared modules.
 */
export function courseMaxima<T extends { maxPoints: number }>(
  modules: readonly T[],
  isPrepared: (module: T) => boolean,
) {
  let maxScore = 0
  let preparedMaxScore = 0
  for (const module of modules) {
    maxScore += module.maxPoints
    if (isPrepared(module)) preparedMaxScore += module.maxPoints
  }
  return { maxScore, preparedMaxScore }
}

/**
 * @param course Facts for one selected active course.
 * @returns The library item without reading text or any files.
 */
export function projectCourseListItem(course: ActiveCourseListFacts) {
  const { courseId, title, shortDescription, createdAt, lastActivityAt, modules } = course
  const { score, passThreshold, progressPercent, awaitingDiagnostic } = course
  const counts = {
    modules: modules.length,
    preparedModules: 0,
    preparedLessons: 0,
    preparedSteps: 0,
  }
  for (const { prepared } of modules) {
    if (!prepared) continue
    counts.preparedModules += 1
    counts.preparedLessons += prepared.lessons
    counts.preparedSteps += prepared.steps
  }
  const metrics = courseMetrics({
    score,
    ...courseMaxima(modules, ({ prepared }) => prepared !== null),
    passThreshold,
    progressPercent,
  })
  return {
    courseId,
    title,
    shortDescription,
    createdAt,
    lastActivityAt,
    // The authenticated file route is not yet available to the library.
    icon: null,
    currentLesson: null,
    section: sectionFor(course),
    counts,
    metrics,
    awaitingDiagnostic,
    canContinue: !awaitingDiagnostic && !(metrics.passed && progressPercent === 100),
  }
}
