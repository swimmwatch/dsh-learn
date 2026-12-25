import type { AdmissionError, RunnerChange, RunnerChangeRequest } from './change-contract.ts'
import { observeChange } from './change-observation.ts'

const FIRST_STEP = {
  'install-profile': 'downloading',
  verify: 'verifying-isolation',
  'remove-profile': 'waiting-for-runs',
  'remove-all': 'waiting-for-runs',
} as const
type Step = NonNullable<RunnerChange['step']>
type Report = (step: Step, runs: RunnerChange['controlRuns']) => void
type Run = (req: RunnerChangeRequest, signal: AbortSignal, report: Report) => Promise<void>

export const coordinateChanges = (
  admit: (request: RunnerChangeRequest) => AdmissionError | undefined,
  run: Run,
) => {
  const changes = new Map<string, ReturnType<typeof observeChange>>()
  let active = false
  return {
    put(changeId: string, request: RunnerChangeRequest) {
      const known = changes.get(changeId)
      if (known) return { change: known.current(), fresh: false }
      if (active) return 'change-in-progress' as const
      const rejected = admit(request)
      if (rejected) return rejected
      const change: RunnerChange = {
        changeId,
        request,
        state: 'running',
        step: FIRST_STEP[request.kind],
        controlRuns: [],
        reason: null,
      }
      const observation = observeChange(change)
      changes.set(changeId, observation)
      active = true
      const { signal, update } = observation
      const execute = async () => {
        try {
          await run(request, signal, (step, controlRuns) => {
            update({ step, controlRuns: structuredClone(controlRuns) })
          })
          update({ state: 'finished', step: null })
        } catch {
          update({ state: 'failed', step: null, reason: 'Runner operation failed' })
        } finally {
          active = false
        }
      }
      void execute()
      return { change, fresh: true }
    },
    get: (changeId: string, waitMs: number) => changes.get(changeId)?.wait(waitMs),
    stop: (changeId: string) => changes.get(changeId)?.stop(),
  }
}
