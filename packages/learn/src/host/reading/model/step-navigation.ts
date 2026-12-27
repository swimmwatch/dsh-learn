import type { readPublishedModules } from '../../library/index.ts'

export type PublishedModules = Extract<
  ReturnType<typeof readPublishedModules>,
  { modules: unknown }
>['modules']
type Lesson = NonNullable<PublishedModules[number]['lessons']>[number]

function nextTarget(modules: PublishedModules, moduleIndex: number, stepId?: string) {
  const skippedModuleTitles: string[] = []
  if (stepId !== undefined) return { kind: 'step', stepId, skippedModuleTitles } as const
  for (const { lessons, title } of modules.slice(moduleIndex + 1)) {
    if (lessons === null) skippedModuleTitles.push(title)
    const first = lessons?.[0]?.steps[0]
    if (first) return { kind: 'step', stepId: first.stepId, skippedModuleTitles } as const
  }
  return { kind: 'program' } as const
}

/**
 * @param modules The current plan in publication order, with prepared compositions only.
 * @param stepId The step to locate.
 * @returns The acting pair and its current lesson, position and next target.
 */
export function locateStep(modules: PublishedModules, stepId: string) {
  for (const [moduleIndex, { lessons, moduleId }] of modules.entries()) {
    if (lessons === null) continue
    for (const [lessonIndex, { lessonId, title, steps }] of lessons.entries()) {
      for (const [stepIndex, step] of steps.entries()) {
        if (step.stepId !== stepId) continue
        const following: Lesson['steps'][number] | undefined =
          steps[stepIndex + 1] ?? lessons[lessonIndex + 1]?.steps[0]
        return {
          step,
          lesson: {
            moduleId,
            lessonId,
            title,
            number: `${String(moduleIndex + 1)}.${String(lessonIndex + 1)}`,
          },
          position: stepIndex + 1,
          next: nextTarget(modules, moduleIndex, following?.stepId),
        }
      }
    }
  }
  return undefined
}
