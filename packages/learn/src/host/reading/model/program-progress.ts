type LessonFact = { readonly steps: readonly { readonly completed: boolean }[] }
type ModuleFact<Lesson> = {
  readonly weightPercent: number
  readonly lessons: readonly Lesson[] | null
}
type StepCounts = { readonly completedSteps: number; readonly totalSteps: number }
export type LessonProgress<Lesson> = StepCounts & {
  readonly lesson: Lesson
  readonly completed: boolean
}
export type ModuleProgress<Lesson> = {
  readonly lessons: readonly LessonProgress<Lesson>[]
  readonly counts: StepCounts
  readonly progressPercent: number
  readonly completed: boolean
}
type ProgramModuleProgress<Module, Lesson> = {
  readonly module: Module
  readonly progress: ModuleProgress<Lesson>
}
type ProgramProgress<Module, Lesson> = {
  readonly modules: readonly ProgramModuleProgress<Module, Lesson>[]
  readonly progressPercent: number
}

/**
 * Give each step equal weight, without consulting lesson averages or exercise points.
 * @param lessons Ordered lessons, absent when the module is unprepared.
 * @returns Lesson completion, module display progress and counts for exact course weighting.
 */
export function calculateModuleProgress<Lesson extends LessonFact>(
  lessons: readonly Lesson[] | null,
): ModuleProgress<Lesson> {
  let completedSteps = 0
  let totalSteps = 0
  const lessonProgress = (lessons ?? []).map((lesson) => {
    let done = 0
    for (const step of lesson.steps) {
      if (step.completed) done++
    }
    const total = lesson.steps.length
    completedSteps += done
    totalSteps += total
    return { lesson, completedSteps: done, totalSteps: total, completed: done === total }
  })

  // An empty module is incomplete even though its counts match.
  return {
    lessons: lessonProgress,
    counts: { completedSteps, totalSteps },
    progressPercent: totalSteps === 0 ? 0 : Math.floor((100 * completedSteps) / totalSteps),
    completed: totalSteps > 0 && completedSteps === totalSteps,
  }
}

/**
 * Sum the exact weighted fractions, not the module display percentages, then floor once.
 * @param modules Ordered plan weights and confirmed lesson markers.
 * @returns Module and lesson completion paired with input facts, and the course percentage.
 */
export function calculateProgramProgress<Module, Lesson extends LessonFact>(
  modules: readonly (Module & ModuleFact<Lesson>)[],
): ProgramProgress<Module, Lesson> {
  const results: ProgramModuleProgress<Module, Lesson>[] = []
  let numerator = 0n
  let denominator = 1n
  for (const module of modules) {
    const progress = calculateModuleProgress(module.lessons)
    results.push({ module, progress })
    const { completedSteps, totalSteps } = progress.counts
    // Empty modules also have zero completed steps, so they never introduce a zero denominator.
    if (completedSteps === 0) continue
    const moduleDenominator = BigInt(totalSteps)
    const weightedCompleted = BigInt(module.weightPercent) * BigInt(completedSteps)
    numerator = numerator * moduleDenominator + weightedCompleted * denominator
    denominator *= moduleDenominator
  }
  return { modules: results, progressPercent: Number(numerator / denominator) }
}
