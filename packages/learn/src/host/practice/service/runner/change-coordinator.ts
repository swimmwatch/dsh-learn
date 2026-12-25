import {
  type AdmissionError,
  CHANGE_FAILED_REASON,
  type RunnerChange,
  type RunnerChangeRequest,
} from './change-contract.ts'
import { observeChange } from './change-observation.ts'

const FIRST_STEP = {
  'install-profile': 'downloading',
  verify: 'verifying-isolation',
  'remove-profile': 'waiting-for-runs',
  'remove-all': 'waiting-for-runs',
} as const
type Report = ReturnType<typeof observeChange>['report']
type Run = (req: RunnerChangeRequest, signal: AbortSignal, report: Report) => Promise<void>

export const coordinateChanges = (
  profiles: readonly string[],
  admit: (request: RunnerChangeRequest) => AdmissionError | undefined,
  run: Run,
) => {
  const changes = new Map<string, ReturnType<typeof observeChange>>()
  let activeId: string | null = null
  return {
    activeChangeId: () =>
      activeId !== null && changes.get(activeId)?.current().state === 'running' ? activeId : null,
    put(changeId: string, request: RunnerChangeRequest) {
      const known = changes.get(changeId)
      if (known) return { change: known.current(), fresh: false }
      if ('languageProfileId' in request && !profiles.includes(request.languageProfileId))
        return 'profile-not-found' as const
      if (activeId !== null) return 'change-in-progress' as const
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
      activeId = changeId
      const { signal, update, report } = observation
      const execute = async () => {
        try {
          await run(request, signal, report)
          update({ state: 'finished', step: null })
        } catch {
          update({ state: 'failed', step: null, reason: CHANGE_FAILED_REASON })
        } finally {
          activeId = null
        }
      }
      void execute()
      return { change, fresh: true }
    },
    get: (changeId: string, waitMs: number) => changes.get(changeId)?.wait(waitMs),
    stop: (changeId: string) => changes.get(changeId)?.stop(),
  }
}
