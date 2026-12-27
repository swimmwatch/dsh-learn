import type { StoreGeneration } from './store-state.ts'

export type CourseChangeEligibility = { canChangeCourse(courseId: string): boolean }
type StartupAction = (signal: AbortSignal) => Promise<void>

type NumberedPublicationRecovery = {
  courses(): Iterable<string>
  recover(courseId: string): Promise<boolean>
}

export type CaptureLeftovers = (
  eligibility: CourseChangeEligibility,
  signal: AbortSignal,
) => Promise<StartupAction>

export type StartupRecoverySteps = {
  resumeDeletions?: StartupAction
  recoverNumberedPublications?: NumberedPublicationRecovery
  finishTechnicalWrites?: StartupAction // Only after their deciding records are confirmed.
  stopInterruptedOperations?: StartupAction // Clear the interrupted queues as well.
  captureUnresolvedSubmissions?: StartupAction // Capture submissions, not their background checks.
  captureLeftovers?: CaptureLeftovers
}

export type StartupRecoveryPlan = {
  steps: StartupRecoverySteps
  service(eligibility: CourseChangeEligibility): object
}

async function recoverNumbered(
  step: NumberedPublicationRecovery,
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
  if (steps.resumeDeletions) await steps.resumeDeletions(signal)
  const refused =
    active() && steps.recoverNumberedPublications
      ? await recoverNumbered(steps.recoverNumberedPublications, signal)
      : undefined
  for (const step of [
    steps.finishTechnicalWrites,
    steps.stopInterruptedOperations,
    steps.captureUnresolvedSubmissions,
  ]) {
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
  const remove = active() ? await steps.captureLeftovers?.(eligibility, signal) : undefined
  return {
    eligibility,
    async removeLeftovers() {
      if (!signal.aborted && remove) await remove(signal)
    },
  }
}
