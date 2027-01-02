import type { ResumeTarget } from '../../types.ts'

type Ancestors = { moduleId: string; lessonId: string }
type Module = {
  moduleId: string
  lessons: readonly { lessonId: string; steps: readonly { stepId: string }[] }[] | null
}
type SavedPlace =
  { kind: 'current'; stepId: string } | { kind: 'removed'; ancestors?: Ancestors | undefined }
type ResumeDecision =
  ResumeTarget | { kind: 'module-not-prepared'; courseId: string; moduleId: string }
type ResumeFacts =
  | { awaitingDiagnostic: true }
  | {
      awaitingDiagnostic: false
      courseId: string
      modules: readonly Module[]
      saved?: SavedPlace | undefined
    }

function fromStart(modules: readonly Module[]): ResumeTarget {
  const module = modules.find(({ lessons }) => lessons !== null)
  const first = module?.lessons?.[0]?.steps[0]
  return first
    ? { kind: 'step', stepId: first.stepId, reason: 'first-step' }
    : { kind: 'program', reason: 'nothing-prepared' }
}

function fromAncestors(
  courseId: string,
  modules: readonly Module[],
  lessons: NonNullable<Module['lessons']>,
  prior: Ancestors,
): ResumeDecision {
  const lesson = lessons.find(({ lessonId }) => lessonId === prior.lessonId)
  const sameLesson = lesson?.steps[0]
  if (sameLesson) return { kind: 'step', stepId: sameLesson.stepId, reason: 'step-removed' }
  const module = modules.find(({ moduleId }) => moduleId === prior.moduleId)
  if (!module) return { kind: 'program', reason: 'module-removed' }
  const sameModule = module.lessons?.[0]?.steps[0]
  // Keep the addressed module even when it cannot supply a prepared destination.
  return sameModule
    ? { kind: 'step', stepId: sameModule.stepId, reason: 'lesson-removed' }
    : { kind: 'module-not-prepared', courseId, moduleId: prior.moduleId }
}

/**
 * @param facts Confirmed diagnostic, placement and optional saved-place facts; unprepared modules have no lessons.
 * @returns The addressed destination or preparation refusal, independent of progress and I/O.
 */
export function resolveResumeTarget(facts: ResumeFacts): ResumeDecision {
  if (facts.awaitingDiagnostic) return { kind: 'program', reason: 'awaiting-diagnostic' }
  const { courseId, modules, saved } = facts
  if (saved?.kind === 'current') return { kind: 'step', stepId: saved.stepId, reason: 'last-place' }
  if (!saved?.ancestors) return fromStart(modules)
  const lessons = modules.flatMap((module) => module.lessons ?? [])
  return fromAncestors(courseId, modules, lessons, saved.ancestors)
}
