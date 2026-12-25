import { type RunnerChange, safeChangeFailureReason } from './change-contract.ts'
import { observeChange } from './change-observation.ts'
import { changeRoutes } from './change-routes.ts'
import { runnerChangeState } from './change-state.ts'
import type { ChangeState } from './change-state-codec.ts'
import type { profileInstallation } from './profile-state.ts'
function interrupted(change: RunnerChange): RunnerChange {
  const reason = safeChangeFailureReason(undefined)
  return change.state === 'running' ? { ...change, state: 'failed', step: null, reason } : change
}
export const restoreRunnerState = async (
  privateHome: string | undefined,
  installationId: string,
) => {
  if (privateHome === undefined) return
  const file = runnerChangeState(privateHome, installationId)
  const loaded = await file.read()
  if (loaded.status !== 'missing' && loaded.status !== 'loaded')
    throw new Error('Runner state could not be loaded')
  const initial: ChangeState =
    loaded.status === 'loaded' ? loaded.state : { changes: [], profiles: [], proof: null }
  const changes = new Map(
    initial.changes.map((change) => [change.changeId, observeChange(interrupted(change))]),
  )
  const evidence = { profiles: initial.profiles, proof: initial.proof }
  const staged = { ...evidence }
  let pending = Promise.resolve<unknown>(undefined)
  const save = (invalidate = false) => {
    if (invalidate) staged.proof = null
    const next = { ...staged, changes: Array.from(changes.values(), (item) => item.current()) }
    pending = pending.then(async () => {
      const snapshot = invalidate ? { ...evidence, changes: next.changes, proof: null } : next
      if ((await file.write(snapshot)) !== 'confirmed')
        throw new Error('Runner state could not be saved')
      return Object.assign(evidence, { profiles: snapshot.profiles, proof: snapshot.proof })
    })
    void pending.catch(() => {})
    return pending
  }
  const stop = (changeId: string) => {
    const item = changes.get(changeId)
    const before = item?.current()
    const after = item?.stop()
    if (before !== after) void save()
    return after
  }
  const stage = (next: typeof staged) => Object.assign(staged, next)
  return { changes, save, stop, confirmed: () => pending, evidence: () => evidence, stage }
}
export type RunnerRecovery = Awaited<ReturnType<typeof restoreRunnerState>>
export const recoveryRoutes = (
  install: ReturnType<typeof profileInstallation>,
  recovery: RunnerRecovery,
) => {
  const confirm = async <T>(run: () => T | Promise<T>) => {
    await recovery?.confirmed()
    const reply = await run()
    await recovery?.confirmed()
    return reply
  }
  const route = changeRoutes(install.changes)
  const handle: ReturnType<typeof changeRoutes> = (request) =>
    confirm(() =>
      request.operation === 'putChange' && ['install-profile', 'verify'].includes(request.body.kind)
        ? install.admitProfileChange(() => route(request))
        : route(request),
    )
  return { status: () => confirm(install.status), handle }
}
