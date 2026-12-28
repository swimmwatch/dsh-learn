type LessonFact = { readonly steps: readonly { readonly completed: boolean }[] }
type StepCounts = { readonly completedSteps: number; readonly totalSteps: number }
type WeightedCounts = StepCounts & { readonly weightPercent: number }

/**
 * Give each step equal weight, without consulting lesson averages or exercise points.
 * @param lessons Ordered lessons, empty when the module is unprepared.
 * @returns Lesson completion, module display progress and counts for exact course weighting.
 */
export function calculateModuleProgress<Lesson extends LessonFact>(lessons: readonly Lesson[]) {
  let completedSteps = 0
  let totalSteps = 0
  const lessonProgress = lessons.map((lesson) => {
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
 * @param modules Plan weights and counts, including zeros for unprepared modules.
 * @returns The course's confirmed progress percentage.
 */
export function calculateProgramProgress(modules: readonly WeightedCounts[]): number {
  let numerator = 0n
  let denominator = 1n
  for (const { completedSteps, totalSteps, weightPercent } of modules) {
    if (completedSteps === 0) continue
    const moduleDenominator = BigInt(totalSteps)
    const weightedCompleted = BigInt(weightPercent) * BigInt(completedSteps)
    numerator = numerator * moduleDenominator + weightedCompleted * denominator
    denominator *= moduleDenominator
  }
  return Number(numerator / denominator)
}
