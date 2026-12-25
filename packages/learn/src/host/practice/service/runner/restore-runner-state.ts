import { type RunnerChange, safeChangeFailureReason } from './change-contract.ts'
import { observeChange } from './change-observation.ts'
import { runnerChangeState } from './change-state.ts'
import type { ChangeState } from './change-state-codec.ts'
function interrupted(change: RunnerChange): RunnerChange {
  const reason = safeChangeFailureReason(undefined)
  return change.state === 'running' ? { ...change, state: 'failed', step: null, reason } : change
}
export const restoreRunnerState = async (home: string | undefined, installationId: string) => {
  if (home === undefined) return
  const file = runnerChangeState(home, installationId)
  const loaded = await file.read()
  if (loaded.status !== 'missing' && loaded.status !== 'loaded')
    throw new Error('Runner state could not be loaded')
  const initial: ChangeState =
    loaded.status === 'loaded' ? loaded.state : { changes: [], profiles: [], proof: null }
  const changes = new Map(initial.changes.map((c) => [c.changeId, observeChange(interrupted(c))]))
  const evidence = { profiles: initial.profiles, proof: initial.proof }
  const staged = { ...evidence }
  const current = () => Array.from(changes.values(), (item) => item.current())
  let creating = initial.changes.find(
    (c) => c.state === 'running' && (c.step === 'verifying-isolation' || c.step === 'control-runs'),
  )
  let pending = Promise.resolve<unknown>(undefined)
  const save = (invalidate = false) => {
    if (invalidate) staged.proof = null
    // Keep an unsettled create fenced across restart, including after stop or a failed change.
    const trail = current().map((c) => (creating?.changeId === c.changeId ? creating : c))
    const next = { ...staged, changes: trail }
    pending = pending.then(async () => {
      const snapshot = invalidate ? { ...evidence, changes: trail, proof: null } : next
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
  const create = async <T>(run: () => Promise<T>) => {
    const active = [...changes.values()].find((item) => item.current().state === 'running')
    assert(active && !creating, 'Check creation requires one active change and no pending create')
    creating = active.current()
    await save()
    active.signal.throwIfAborted()
    const result = await run()
    creating = undefined
    return result
  }
  const confirmed = () => pending
  const read = () => evidence
  const blocked = () => creating !== undefined
  return { changes, save, stop, confirmed, evidence: read, stage, create, blocked }
}
export type RunnerRecovery = Awaited<ReturnType<typeof restoreRunnerState>>
export const confirmRecovery = async <T>(recovery: RunnerRecovery, run: () => T | Promise<T>) => {
  await recovery?.confirmed()
  const reply = await run()
  await recovery?.confirmed()
  return reply
}
import assert from 'node:assert/strict'
