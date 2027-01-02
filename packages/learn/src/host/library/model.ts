import type {
  CourseListPage,
  CourseMetrics,
  CourseView,
  LibrarySection,
  StorageUnavailableReason,
} from '../types.ts'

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
  currentLesson?: CourseListPage['items'][number]['currentLesson']
  awaitingDiagnostic: boolean
}

export interface ActiveCourseFacts extends ActiveCourseListFacts {
  description: CourseView['description']
  rules: CourseView['rules']
  changeNumber: number
  modules: readonly (CourseModuleFacts & Pick<CourseView['topics'][number], 'moduleId' | 'title'>)[]
}

export type CourseListFacts =
  ActiveCourseListFacts | { state: 'draft' | 'deleting'; courseId: string }

// An unsettled capture has no percentage. It is an error only on the requested page.
export type ActiveCourseCandidate =
  | ActiveCourseListFacts
  | (Omit<ActiveCourseListFacts, 'progressPercent'> & { progressPercent: null })

export const courseProgressUnavailable = {
  kind: 'storage-unavailable',
  reason: 'read-failed',
} as const

export const hasConfirmedProgress = (
  course: ActiveCourseCandidate,
): course is ActiveCourseListFacts => course.progressPercent !== null

export interface UnreadableCourse {
  courseId: string
  title: string | null
  problem: 'damaged' | 'newer-version'
}

export const diagnosticKinds = ['required', 'optional'] as const
export const diagnosticStates = ['not-started', 'in-progress', 'finished'] as const
export const diagnosticPremiseOutcomes = ['observed', 'unverified'] as const
export const diagnosticAnswerOutcomes = ['correct', 'with-error', 'do-not-know'] as const

export type RecipientDiagnosticFact =
  | { kind: (typeof diagnosticKinds)[number]; state: (typeof diagnosticStates)[number] }
  | { kind: 'unreadable'; problem: UnreadableCourse['problem'] }

export type CourseListRead =
  | {
      kind: 'snapshot'
      courses: readonly (ActiveCourseCandidate | Exclude<CourseListFacts, { state: 'active' }>)[]
      unreadable: readonly UnreadableCourse[]
    }
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }

export type CourseRead =
  | { kind: 'active'; course: ActiveCourseFacts }
  | { kind: 'missing' }
  | { kind: 'draft' }
  | { kind: 'course-deleting'; cleanupFailed: boolean }
  | { kind: 'unreadable'; problem: UnreadableCourse['problem'] }
  | Extract<CourseListRead, { kind: 'storage-unavailable' }>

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

type PlanPoints = readonly Pick<CourseModuleFacts, 'maxPoints'>[]

/**
 * @param modules All modules in the plan, prepared or not.
 * @param passThreshold The already validated positive integer from course rules.
 * @returns Whether the threshold is within the full plan's maximum.
 */
export function passThresholdFitsPlan(modules: PlanPoints, passThreshold: number): boolean {
  return passThreshold <= courseMaxima(modules, () => false).maxScore
}

/**
 * Passing selects the library section. Continuation waits for the required diagnostic independently
 * of passing, and stops when both passing and full progress are reached.
 * @param course Facts from one confirmed snapshot, including unprepared plan members.
 * @returns Shared summary fields for the library card and the addressed course view.
 */
function projectSummary(course: ActiveCourseListFacts) {
  const { courseId, title, shortDescription, modules } = course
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
    // The authenticated file route is not yet available to the library.
    icon: null,
    section: sectionFor(course),
    counts,
    metrics,
    awaitingDiagnostic,
    canContinue: !awaitingDiagnostic && !(metrics.passed && progressPercent === 100),
  }
}

/**
 * @param course Facts for one selected active course.
 * @returns The library item without reading text or any files.
 */
export function projectCourseListItem(course: ActiveCourseListFacts) {
  const { createdAt, lastActivityAt, currentLesson = null } = course
  return { ...projectSummary(course), createdAt, lastActivityAt, currentLesson }
}

/**
 * @param course Confirmed facts for the addressed active course.
 * @returns The panel view, excluding private course and plan fields.
 */
export function projectCourseView(course: ActiveCourseFacts): CourseView {
  const { description, rules, changeNumber, modules } = course
  return {
    ...projectSummary(course),
    description,
    rules,
    changeNumber,
    topics: modules.map(({ moduleId, title, prepared }) =>
      prepared
        ? { moduleId, title, readiness: 'prepared', caption: 'none' }
        : { moduleId, title, readiness: 'not-prepared', caption: 'not-prepared' },
    ),
  }
}
