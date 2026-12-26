import {
  type AdmissionError,
  type RunnerChange,
  type RunnerChangeRequest,
  safeChangeFailureReason,
} from './change-contract.ts'
import { observeChange, reportRemoval } from './change-observation.ts'
import { PinnedDownloadError } from './pinned-download-error.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
export { pinnedDownloadError } from './pinned-download-error.ts'
const FIRST_STEP = {
  'install-profile': 'downloading',
  'remove-profile': 'waiting-for-runs',
  'remove-all': 'waiting-for-runs',
} as const
const START = { state: 'running' as const, controlRuns: [], reason: null }
type Report = ReturnType<typeof reportRemoval>
type RunResult = Promise<void> | Promise<undefined | ReturnType<typeof safeChangeFailureReason>>
type Run = (req: RunnerChangeRequest, signal: AbortSignal, report: Report) => RunResult
export const coordinateChanges = (
  profiles: readonly string[],
  admit: (request: RunnerChangeRequest) => AdmissionError | undefined,
  run: Run,
  recovery?: RunnerRecovery,
) => {
  const changes = recovery?.changes ?? new Map<string, ReturnType<typeof observeChange>>()
  let activeId: string | null = null
  return {
    activeChangeId: () => {
      if (activeId === null) return null
      const active = changes.get(activeId)
      const state = active?.current().state
      return state === 'running' ? activeId : null
    },
    put(changeId: string, request: RunnerChangeRequest) {
      const known = changes.get(changeId)
      if (known) return { change: known.current(), fresh: false }
      if ('languageProfileId' in request && !profiles.includes(request.languageProfileId))
        return 'profile-not-found' as const
      if (activeId !== null) return 'change-in-progress' as const
      const rejected = admit(request)
      if (rejected) return rejected
      const change: RunnerChange = { ...START, changeId, request, step: FIRST_STEP[request.kind] }
      const observation = observeChange(change)
      changes.set(changeId, observation)
      activeId = changeId
      const { signal, update } = observation
      const report = reportRemoval(observation, recovery)
      const execute = async () => {
        try {
          if (recovery) await recovery.save()
          const reason = await run(request, signal, report)
          if (reason === undefined) update({ state: 'finished', step: null })
          else update({ state: 'failed', step: null, reason: safeChangeFailureReason(reason) })
        } catch (error) {
          const reason = error instanceof PinnedDownloadError ? error.reason : undefined
          update({ state: 'failed', step: null, reason: safeChangeFailureReason(reason) })
        } finally {
          if (recovery && !report.removed()) await recovery.save()
          activeId = null
        }
      }
      void execute().catch(() => {})
      return { change, fresh: true }
    },
    get: (changeId: string, waitMs: number) => changes.get(changeId)?.wait(waitMs),
    stop: (changeId: string) =>
      recovery ? recovery.stop(changeId) : changes.get(changeId)?.stop(),
  }
}
