import assert from 'node:assert/strict'

import { type RunnerChange, safeChangeFailureReason } from './change-contract.ts'
import { observeChange } from './change-observation.ts'
import { runnerChangeState } from './change-state.ts'
import type { ChangeState } from './change-state-codec.ts'
const reason = safeChangeFailureReason(undefined)
const interrupted = (c: RunnerChange): RunnerChange =>
  c.state === 'running' ? { ...c, state: 'failed', step: null, reason } : c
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
  const current = () => Array.from(changes.values(), (item) => item.current())
  const checkSteps = new Set(['verifying-isolation', 'control-runs'])
  let creating = initial.changes.find(
    (c) => c.state === 'running' && checkSteps.has(String(c.step)),
  )
  let pendingRunId = initial.pendingRunId
  let pending = Promise.resolve<unknown>(undefined)
  const save = (invalidate = false) => {
    if (invalidate) staged.proof = null
    const trail = current().map((c) => (creating?.changeId === c.changeId ? creating : c)) // Keep the pending fence durable.
    const next = { ...staged, changes: trail, ...(pendingRunId && { pendingRunId }) }
    pending = pending.then(async () => {
      const snapshot = invalidate ? { ...next, ...evidence, proof: null } : next
      assert((await file.write(snapshot)) === 'confirmed', 'Runner state could not be saved')
      return Object.assign(evidence, { profiles: snapshot.profiles, proof: snapshot.proof })
    })
    void pending.catch(() => {})
    return pending
  }
  const stop = (changeId: string) => {
    const item = changes.get(changeId)
    const before = item?.current()
    if (before?.request.kind.startsWith('remove-')) return before
    const after = item?.stop()
    if (before !== after) void save()
    return after
  }
  const stage = (next: Partial<typeof staged>) => Object.assign(staged, next)
  const create = async <T>(runId: string | undefined, run: () => Promise<T>) => {
    const active = [...changes.values()].find((item) => item.current().state === 'running')
    assert(active && !creating, 'Check creation requires one active change and no pending create')
    creating = active.current()
    pendingRunId = runId
    await save()
    active.signal.throwIfAborted()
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
