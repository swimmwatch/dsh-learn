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
/**
 * Keep change identity across restarts without making a recovered outcome an active operation.
 * @param profiles Profile IDs admitted by this runner installation.
 * @param admit Current environment and operation admission policy.
 * @param run Executes only a newly admitted change.
 * @param recovery Optional journal providing recovered observations and confirmed snapshots.
 * @returns One change slot with idempotent submission and scoped observation.
 */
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
    /**
     * Replay an existing receipt before checking current admission, and retain the slot through
     * persistence of the terminal outcome even if an observer already sees it.
     * @param changeId The stable identifier of one submission.
     * @param request Requested change, used only when the identifier is new.
     * @returns The accepted/replayed observation or the admission refusal.
     */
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
