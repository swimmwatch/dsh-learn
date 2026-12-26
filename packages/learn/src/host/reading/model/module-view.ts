export interface ProgramModuleFacts {
  moduleId: string
  title: string
  weightPercent: number
  maxPoints: number
  prepared: boolean
}

export interface TextLessonFacts {
  lessonId: string
  title: string
  steps: readonly { stepId: string }[]
}

/**
 * @param facts The current plan in program order and its confirmed readiness.
 * @param index The module's zero-based position in the plan.
 * @returns The module overview without lesson metadata.
 */
export function projectModuleItem(facts: ProgramModuleFacts, index: number) {
  const { moduleId, title, weightPercent, maxPoints, prepared } = facts
  return {
    moduleId,
    number: String(index + 1),
    title,
    readiness: prepared ? ('prepared' as const) : ('not-prepared' as const),
    caption: prepared ? ('none' as const) : ('not-prepared' as const),
    weightPercent,
    maxPoints,
    progressPercent: 0,
    score: 0,
    completed: false,
  }
}

/**
 * @param facts The current plan in program order and its confirmed readiness.
 * @param index The module's zero-based position in the plan.
 * @param lessons The current text-lesson metadata, empty when not expanded.
 * @returns The shared program projection, without reading any step body.
 */
export function projectModuleView(
  facts: ProgramModuleFacts,
  index: number,
  lessons: readonly TextLessonFacts[],
) {
  const module = projectModuleItem(facts, index)
  return {
    ...module,
    lessons: lessons.map(({ lessonId, title, steps }, lessonIndex) => ({
      lessonId,
      number: `${module.number}.${String(lessonIndex + 1)}`,
      title,
      completedSteps: 0,
      totalSteps: steps.length,
      score: 0,
      maxPoints: 0,
      completed: false,
      steps: steps.map(({ stepId }, stepIndex) => ({
        stepId,
        position: stepIndex + 1,
        kind: 'text' as const,
        exerciseType: null,
        completed: false,
      })),
    })),
  }
}
