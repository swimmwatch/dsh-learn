import type { RunnerChange } from './change-contract.ts'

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
