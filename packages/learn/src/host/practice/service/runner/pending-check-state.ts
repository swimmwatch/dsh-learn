import { type RunnerChange, safeChangeFailureReason } from './change-contract.ts'

const failed = { state: 'failed', step: null, reason: safeChangeFailureReason(undefined) } as const
export const interrupted = (c: RunnerChange) => (c.state === 'running' ? { ...c, ...failed } : c)

const phase = /^(?:install-profile:control-runs|(?:install-profile|verify):verifying-isolation)$/u
export const validPendingCheck = (changes: RunnerChange[], runId?: string) => {
  const active = changes.filter(({ state }) => state === 'running')
  return (
    active.length <= 1 &&
    (!runId || active.some((c) => phase.test([c.request.kind, c.step].join(':'))))
  )
}
