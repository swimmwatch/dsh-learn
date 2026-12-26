export type CourseChangeEligibility = { canChangeCourse(courseId: string): boolean }
type StartupAction = (signal: AbortSignal) => Promise<void>

export type StartupRecoverySteps = {
  1?: StartupAction // Resume deletions.
  2?: { courses(): Iterable<string>; recover(courseId: string): Promise<boolean> }
  3?: StartupAction // Finish technical writes after confirmed records.
  4?: StartupAction // Stop interrupted operations and clear their queues.
  5?: StartupAction // Capture unresolved submissions, not their background checks.
  6?: (eligibility: CourseChangeEligibility, signal: AbortSignal) => Promise<StartupAction>
}

export type StartupRecoveryPlan = {
  steps: StartupRecoverySteps
  service(eligibility: CourseChangeEligibility): object
}

async function recoverNumbered(
  step: NonNullable<StartupRecoverySteps[2]>,
  signal: AbortSignal,
): Promise<Set<string>> {
  const refused = new Set<string>()
  for (const id of step.courses()) {
    if (signal.aborted) break
    try {
      if (!(await step.recover(id))) refused.add(id)
    } catch {
      refused.add(id)
    }
  }
  return refused
}

async function applyPreReadySteps(steps: StartupRecoverySteps, signal: AbortSignal) {
  const active = (): boolean => !signal.aborted
  if (steps[1]) await steps[1](signal)
  const refused = active() && steps[2] ? await recoverNumbered(steps[2], signal) : undefined
  for (const step of [steps[3], steps[4], steps[5]]) {
    if (!active()) break
    if (step) await step(signal)
  }
  return refused
}

/**
 * @param steps The applicable storage recovery ports.
 * @param generation The established profile generation status.
 * @param signal The lifetime of the locked private store.
 * @returns The change gate and handoff to run after publishing readiness.
 */
export async function prepareStartupRecovery(
  steps: StartupRecoverySteps,
  generation: StoreGeneration['kind'],
  signal: AbortSignal,
) {
  const eligibility: CourseChangeEligibility = { canChangeCourse: () => false }
  const active = (): boolean => !signal.aborted
  if (generation !== 'current' || !active()) return { eligibility }
  const refused = await applyPreReadySteps(steps, signal)
  eligibility.canChangeCourse = (id) => active() && !refused?.has(id)
  const remove = active() ? await steps[6]?.(eligibility, signal) : undefined
  return {
    eligibility,
    async removeLeftovers() {
      if (!signal.aborted && remove) await remove(signal)
    },
  }
}
import type { StoreGeneration } from './store-state.ts'
