import type { ResumeTarget } from '../../types.ts'

type Ancestors = { moduleId: string; lessonId: string }
type Module = {
  moduleId: string
  lessons: readonly { lessonId: string; steps: readonly { stepId: string }[] }[] | null
}
type ResumeFacts =
  | { awaitingDiagnostic: true }
  | {
      awaitingDiagnostic: false
      modules: readonly Module[]
      savedStepId?: string | undefined
      ancestors: (stepId: string) => Ancestors | undefined
    }

function fromStart(modules: readonly Module[]): ResumeTarget {
  const module = modules.find(({ lessons }) => lessons !== null)
  const first = module?.lessons?.[0]?.steps[0]
  return first
    ? { kind: 'step', stepId: first.stepId, reason: 'first-step' }
    : { kind: 'program', reason: 'nothing-prepared' }
}

function fromAncestors(
  modules: readonly Module[],
  lessons: NonNullable<Module['lessons']>,
  prior: Ancestors,
): ResumeTarget {
  const lesson = lessons.find(({ lessonId }) => lessonId === prior.lessonId)
  const sameLesson = lesson?.steps[0]
  if (sameLesson) return { kind: 'step', stepId: sameLesson.stepId, reason: 'step-removed' }
  const module = modules.find(({ moduleId }) => moduleId === prior.moduleId)
  if (!module) return { kind: 'program', reason: 'module-removed' }
  const sameModule = module.lessons?.[0]?.steps[0]
  // A planned but unprepared module cannot supply a destination.
  return sameModule
    ? { kind: 'step', stepId: sameModule.stepId, reason: 'lesson-removed' }
    : fromStart(modules)
}

/**
 * Current identity outranks history. Only ask for ancestry after the saved step is absent.
 * @param facts Confirmed diagnostic, placement and optional saved-place facts; unprepared modules have no lessons.
 * @returns The addressed destination and its wire explanation, independent of progress.
 */
export function resolveResumeTarget(facts: ResumeFacts): ResumeTarget {
  if (facts.awaitingDiagnostic) return { kind: 'program', reason: 'awaiting-diagnostic' }
  const { modules, savedStepId, ancestors } = facts
  if (savedStepId === undefined) return fromStart(modules)
  const lessons = modules.flatMap((module) => module.lessons ?? [])
  if (lessons.some(({ steps }) => steps.some(({ stepId }) => stepId === savedStepId)))
    return { kind: 'step', stepId: savedStepId, reason: 'last-place' }
  const prior = ancestors(savedStepId)
  return prior ? fromAncestors(modules, lessons, prior) : fromStart(modules)
}
