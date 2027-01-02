import { courseMaxima, courseMetrics } from '../../library/index.ts'
import { choiceHistory, choiceStudyResult, readChoiceSubmissions } from '../../practice/index.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { calculateProgramProgress } from '../model/program-progress.ts'
import type { PublishedModules } from '../model/step-navigation.ts'
import type { ActiveCourse } from './course-read-facts.ts'
import { readStudiedMark, studiedMarkKey } from './studied-mark-record.ts'

type Store = Parameters<typeof readStudiedMark>[0] & Parameters<typeof readChoiceSubmissions>[0]
type Course = Pick<ActiveCourse, 'courseId' | 'rules'>

/**
 * @param store The original opening used by the writers.
 * @param course Course and current counting rule, captured from the deciding record.
 * @param course.courseId Stable course identity for all step records.
 * @param course.rules The current counting rule, never the rule captured by an old attempt.
 * @param modules Already captured, ordered authority, without a second course read.
 * @param report Metadata only for an unreadable mark owned by this course.
 * @param usesChoice When a reader already verified exercise markers, exclude the text fixture.
 * @returns Current publication with independently confirmed theory marks and choice results.
 */
export function readPublishedStudy(
  store: Store,
  { courseId, rules }: Course,
  modules: PublishedModules,
  report: RecordDiagnosticSink,
  usesChoice?: (stepId: string) => boolean,
) {
  let submissions: ReturnType<typeof readChoiceSubmissions> | undefined
  return modules.map(({ lessons, ...module }) => ({
    ...module,
    lessons:
      lessons?.map(({ steps, ...lesson }) => ({
        ...lesson,
        steps: steps.map(({ stepId, stepVersion, checkVersion }) => {
          if (checkVersion !== null) {
            if (usesChoice && !usesChoice(stepId)) return { stepId, completed: false, score: 0 }
            submissions ??= readChoiceSubmissions(store)
            const history = choiceHistory(submissions, { courseId, stepId, stepVersion })
            // The metadata maximum is projected separately; it never decides earned points.
            const { effective } = choiceStudyResult(history, 0, rules)
            return { stepId, completed: effective.completed, score: effective.points }
          }
          const mark = readStudiedMark(store, courseId, stepId)
          if (mark.kind === 'unreadable' && mark.owner === courseId)
            report({
              table: 'studied_marks',
              key: studiedMarkKey(courseId, stepId),
              problem: mark.problem,
            })
          return { stepId, completed: mark.kind === 'readable', score: 0 }
        }),
      })) ?? null,
  }))
}

/**
 * @param facts Current modules and their confirmed study indicators.
 * @returns Total earned points; attempts are never summed independently.
 */
export function publishedScore(facts: ReturnType<typeof readPublishedStudy>) {
  let score = 0
  for (const { lessons } of facts) {
    for (const { steps } of lessons ?? []) {
      for (const step of steps) score += step.score
    }
  }
  return score
}

/**
 * @param store The exact same opening used for the submission read.
 * @param course The same deciding record, including the unchanged configured threshold.
 * @param modules The same published program.
 * @param report Metadata-only storage diagnostics.
 * @returns Course-level metrics for the native graded reply.
 */
export function readStudyMetrics(
  store: Store,
  course: Course,
  modules: PublishedModules,
  report: RecordDiagnosticSink,
) {
  const facts = readPublishedStudy(store, course, modules, report)
  const { progressPercent } = calculateProgramProgress(facts)
  return courseMetrics({
    score: publishedScore(facts),
    passThreshold: course.rules.passThreshold,
    progressPercent,
    ...courseMaxima(modules, ({ lessons }) => lessons !== null),
  })
}
