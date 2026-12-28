import type { RunnerChange } from './change-contract.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
import type { RunnerProfile } from './status-contract.ts'

type Runs = RunnerChange['controlRuns']
const sameRuns = (left: Runs, right: Runs) =>
  left.length === right.length &&
  left.every((run, index) => {
    const other = right[index]
    return (
      run.languageProfileId === other?.languageProfileId &&
      run.solution === other.solution &&
      run.passed === other.passed
    )
  })

/**
 * Make a terminal receipt immutable to late progress, including work finishing after a stop.
 * @param initial Starting or recovered receipt for this operation identity.
 * @returns The receipt, waiters and cancellation control of one change.
 */
export const observeChange = (initial: RunnerChange) => {
  let current = initial
  const listeners = new Set<() => void>()
  const controller = new AbortController()
  const update = (patch: Partial<RunnerChange>) => {
    if (current.state !== 'running') return
    current = { ...current, ...patch }
    for (const notify of listeners) notify()
  }
  return {
    current: () => current,
    signal: controller.signal,
    update,
    report: (step: NonNullable<RunnerChange['step']>, controlRuns: Runs) => {
      if (step === current.step && sameRuns(controlRuns, current.controlRuns)) return
      update({ step, controlRuns: structuredClone(controlRuns) })
    },
    stop(onStopped?: () => void) {
      if (current.state === 'running' && !current.request.kind.startsWith('remove-')) {
        update({ state: 'stopped', step: null })
        controller.abort()
        onStopped?.()
      }
      return current
    },
    wait(waitMs: number) {
      if (!waitMs || current.state !== 'running') return current
      return new Promise<RunnerChange>((resolve) => {
        const notify = () => {
          clearTimeout(timer)
          listeners.delete(notify)
          resolve(current)
        }
        const timer = setTimeout(notify, waitMs)
        listeners.add(notify)
      })
    },
  }
}
export const reportRemoval = (item: ReturnType<typeof observeChange>, recovery: RunnerRecovery) => {
  let removed = false
  const confirmRemoval = async (profiles: RunnerProfile[]) => {
    const finished = { state: 'finished', step: null } as const
    const publish = () => {
      item.update(finished)
      removed = true
    }
    recovery?.stage(profiles)
    if (recovery) await recovery.save({ ...item.current(), ...finished }, publish)
    else publish()
  }
  return Object.assign(item.report, { confirmRemoval, removed: () => removed })
}
