export interface ProgramModuleFacts {
  moduleId: string
  title: string
  weightPercent: number
  maxPoints: number
  prepared: boolean
}

export type ModuleOverviewFacts = ProgramModuleFacts & {
  progressPercent: number
  completed: boolean
}

export interface TextLessonFacts {
  lessonId: string
  title: string
  steps: readonly { stepId: string }[]
}

/**
 * @param facts The current plan in program order and its confirmed readiness and progress.
 * @param index The module's zero-based position in the plan.
 * @returns The module overview without lesson metadata.
 */
export function projectModuleItem(facts: ModuleOverviewFacts, index: number) {
  const { moduleId, title, weightPercent, maxPoints, prepared, progressPercent, completed } = facts
  return {
    moduleId,
    number: String(index + 1),
    title,
    readiness: prepared ? ('prepared' as const) : ('not-prepared' as const),
    caption: prepared ? ('none' as const) : ('not-prepared' as const),
    weightPercent,
    maxPoints,
    progressPercent,
    score: 0,
    completed,
  }
}
