import type { RunnerChange } from './change-contract.ts'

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
    stop() {
      if (current.state === 'running' && current.step !== 'removing') {
        update({ state: 'stopped', step: null })
        controller.abort()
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
