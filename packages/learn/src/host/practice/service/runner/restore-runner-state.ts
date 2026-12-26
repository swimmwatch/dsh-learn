import assert from 'node:assert/strict'

import { type RunnerChange, safeChangeFailureReason } from './change-contract.ts'
import { observeChange } from './change-observation.ts'
import { runnerChangeState } from './change-state.ts'
import type { ChangeState } from './change-state-codec.ts'
const failed = { state: 'failed', step: null, reason: safeChangeFailureReason(undefined) } as const
const interrupted = (c: RunnerChange) => (c.state === 'running' ? { ...c, ...failed } : c)
export const restoreRunnerState = async (home: string | undefined, installationId: string) => {
  if (home === undefined) return
  const file = runnerChangeState(home, installationId)
  const loaded = await file.read()
  assert(['missing', 'loaded'].includes(loaded.status), 'Runner state could not be loaded')
  const initial: ChangeState =
    loaded.status === 'loaded' ? loaded.state : { changes: [], profiles: [], proof: null }
  const changes = new Map(initial.changes.map((c) => [c.changeId, observeChange(interrupted(c))]))
  const evidence = { profiles: initial.profiles, proof: initial.proof }
  const staged = { ...evidence }
  let pendingRunId = initial.pendingRunId
  let creating = pendingRunId ? initial.changes.find((c) => c.state === 'running') : undefined
  let pending = Promise.resolve<unknown>(undefined)
  const save = (invalidate = false, terminal?: RunnerChange, publish?: () => void) => {
    if (invalidate) staged.proof = null
    const held = terminal ?? creating
    const next = { ...staged, ...(pendingRunId && { pendingRunId }) }
    pending = pending.then(async () => {
      const trail = Array.from(changes, ([id, c]) => (held?.changeId === id ? held : c.current()))
      const profiles = invalidate ? evidence.profiles : next.profiles
      const snapshot = { ...next, profiles, changes: trail }
      assert((await file.write(snapshot)) === 'confirmed', 'Runner state could not be saved')
      publish?.()
      return Object.assign(evidence, { profiles, proof: next.proof })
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
  const stage = (next: Partial<typeof staged>) => Object.assign(staged, next)
  const create = async (runId: string, run: () => Promise<string>) => {
    const active = [...changes.values()].find((item) => item.current().state === 'running')
    assert(active && !creating, 'Check creation requires one active change and no pending create')
    creating = active.current()
    pendingRunId = runId
    await save()
    if (active.signal.aborted) {
      creating = pendingRunId = undefined
      active.signal.throwIfAborted()
    }
    const result = await run()
    creating = pendingRunId = undefined
    return result
  }
  const settle = (runs: readonly string[]) => {
    if (!pendingRunId || !runs.includes(pendingRunId)) return
    creating = pendingRunId = undefined
    return save()
  }
  const reads = { confirmed: () => pending, evidence: () => evidence, blocked: () => !!creating }
  return { ...reads, changes, save, stop, stage, create, settle }
}
export type RunnerRecovery = Awaited<ReturnType<typeof restoreRunnerState>>
export const confirmRecovery = <T>(recovery: RunnerRecovery, run: () => T | Promise<T>) =>
  Promise.resolve(recovery?.confirmed()).then(run).finally(recovery?.confirmed)
