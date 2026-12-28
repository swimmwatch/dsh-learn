import assert from 'node:assert/strict'

import type { RunnerChange } from './change-contract.ts'
import { observeChange } from './change-observation.ts'
import { runnerChangeState } from './change-state.ts'
import type { ChangeState } from './change-state-codec.ts'
import { interrupted } from './pending-check-state.ts'
/**
 * Keep visible profiles at the last confirmed snapshot and keep uncertain check creation blocked
 * until its persisted run identity can be reconciled.
 * @param home Omitted only when the runner has no restart journal.
 * @param installationId Identity used to reject another installation's saved state.
 * @returns Restart state and serialized confirmation ports, or no journal when not configured.
 */
export const restoreRunnerState = async (home: string | undefined, installationId: string) => {
  if (home === undefined) return
  const file = runnerChangeState(home, installationId)
  const loaded = await file.read()
  assert(['missing', 'loaded'].includes(loaded.status), 'Runner state could not be loaded')
  const initial: ChangeState =
    loaded.status === 'loaded' ? loaded.state : { changes: [], profiles: [] }
  const changes = new Map(initial.changes.map((c) => [c.changeId, observeChange(interrupted(c))]))
  const links = new Map(initial.checkProfiles)
  let profiles = initial.profiles
  let staged = profiles
  let pendingRunId = initial.pendingRunId
  let creating = pendingRunId ? initial.changes.find((c) => c.state === 'running') : undefined
  let pending = Promise.resolve<unknown>(undefined)
  const save = (terminal?: RunnerChange, publish?: () => void) => {
    const held = terminal ?? creating
    const mark = pendingRunId && { pendingRunId }
    const next = { profiles: staged, checkProfiles: [...links], ...mark }
    pending = pending.then(async () => {
      const trail = Array.from(changes, ([id, c]) => (held?.changeId === id ? held : c.current()))
      const result = await file.write({ ...next, changes: trail })
      assert(result === 'confirmed', 'Runner state could not be saved')
      publish?.()
      profiles = next.profiles
      return profiles
    })
    void pending.catch(() => {})
    return pending
  }
  const stop = (changeId: string) => changes.get(changeId)?.stop(() => void save())
  const stage = (next: ChangeState['profiles']) => {
    staged = next
  }
  const create = async (runId: string, run: () => Promise<string>) => {
    const active = [...changes.values()].find((item) => item.current().state === 'running')
    assert(active && !creating, 'Check creation requires one active change and no pending create')
    creating = active.current()
    pendingRunId = runId
    try {
      await save()
      active.signal.throwIfAborted()
    } catch (error) {
      creating = pendingRunId = undefined
      throw error
    }
    const result = await run()
    creating = pendingRunId = undefined
    return result
  }
  const settle = (runs: readonly string[]) => {
    const seen = pendingRunId && runs.includes(pendingRunId)
    if (seen) creating = pendingRunId = undefined
    if (seen || links.size !== (initial.checkProfiles?.length ?? 0)) return save()
  }
  const reads = { confirmed: () => pending, profiles: () => profiles, blocked: () => !!creating }
  return { ...reads, changes, save, stop, stage, create, settle, checkProfiles: links }
}
export type RunnerRecovery = Awaited<ReturnType<typeof restoreRunnerState>>
export const confirmRecovery = <T>(recovery: RunnerRecovery, run: () => T | Promise<T>) =>
  Promise.resolve(recovery?.confirmed()).then(run).finally(recovery?.confirmed)
