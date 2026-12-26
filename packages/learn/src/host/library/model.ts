import type { LibrarySection, StorageUnavailableReason } from '../types.ts'

export interface CourseModuleFacts {
  maxPoints: number
  prepared: { lessons: number; steps: number } | null
}

export interface ActiveCourseListFacts {
  state: 'active'
  courseId: string
  title: string
  shortDescription: string | null
  iconFileId: string | null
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
export function applyRecipientDiagnostic(
  course: Omit<ActiveCourseListFacts, 'awaitingDiagnostic'>,
  diagnostics: readonly RecipientDiagnosticFact[] = [],
): ActiveCourseListFacts | UnreadableCourse {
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
export function sectionFor(
  facts: Pick<ActiveCourseListFacts, 'score' | 'passThreshold'>,
): LibrarySection {
  return facts.score >= facts.passThreshold ? 'completed' : 'in-progress'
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
  let maxScore = 0
  let preparedMaxScore = 0
  for (const { maxPoints, prepared } of modules) {
    maxScore += maxPoints
    if (!prepared) continue
    preparedMaxScore += maxPoints
    counts.preparedModules += 1
    counts.preparedLessons += prepared.lessons
    counts.preparedSteps += prepared.steps
  }
  const section = sectionFor(course)
  const passed = section === 'completed'
  return {
    courseId,
    title,
    shortDescription,
    createdAt,
    lastActivityAt,
    // The authenticated file route is not yet available to the library.
    icon: null,
    currentLesson: null,
    section,
    counts,
    metrics: {
      score,
      maxScore,
      preparedMaxScore,
      passThreshold,
      progressPercent,
      passed,
      thresholdReachable: passThreshold <= preparedMaxScore,
    },
    awaitingDiagnostic,
    canContinue: !awaitingDiagnostic && !(passed && progressPercent === 100),
  }
}
