import { observeDockerCheck, runDockerCheckCommand } from './docker-check-adapter.ts'
import { fixedDeadlineFixture, observeDeadlineStop } from './docker-check-stop-evidence.ts'
import { type ObjectInventory, type ObjectRef, ordinaryStop, stopDrain } from './owned-objects.ts'
/**
 * Keep an unproved identity or state distinct from absence so cleanup cannot retire a live check.
 * @param installationId Only containers proved to belong to this runner may be changed.
 * @param command Runs local inspection or lifecycle commands against exact object IDs.
 * @returns Effects that recheck ownership and confirm inactivity or absence as appropriate.
 */
export const dockerCheckCleanup = (
  installationId: string,
  command = runDockerCheckCommand,
): ObjectInventory => {
  // An ID-filtered list distinguishes absence from a failed inspect without using names.
  const listed = async (id: string) => {
    const args = ['container', 'ls', '--all', '--quiet', '--no-trunc', '--filter', `id=${id}`]
    const result = (await command(args)).trim()
    if (!result) return false
    if (result !== id) throw new Error('Unconfirmed Docker check identity')
    return true
  }
  const readOwned = async ({ kind, id, runId }: ObjectRef) => {
    if (kind !== 'container' || !/^[a-f0-9]{64}$/u.test(id) || !installationId || !runId) return
    const container = { kind, id, runId, installationId } as const
    if (!(await listed(id))) return
    const state = await observeDockerCheck(container, command)
    if (!state) throw new Error('Unconfirmed owned Docker check')
    return { container, state }
  }
  const removeExact = async (id: string) => {
    await command(['container', 'rm', id])
    if (await listed(id)) throw new Error('Unconfirmed Docker check removal')
  }
  const stopCandidate = async (target: ObjectRef) => {
    const before = await readOwned(target)
    if (before?.state.status !== 'created') return before
    // A created snapshot does not fence start; Moby serializes start with removal.
    try {
      await removeExact(before.container.id)
    } catch (error) {
      const after = await readOwned(target)
      if (after?.state.status === 'created') throw error
      return after
    }
  }
  return {
    async inspect(target) {
      return (await readOwned(target))?.container
    },
    async stop(expected, beforeStop) {
      if (expected.installationId !== installationId) return
      const before = await stopCandidate(expected)
      const drain = stopDrain(before, beforeStop)
      if (drain || !before?.state.running) return drain
      const { container, state } = before
      const since = fixedDeadlineFixture(state.stopEvidence, container.runId) && Date.now()
      await command(['container', 'stop', container.id])
      const until = Date.now()
      const after = await observeDockerCheck(container, command)
      if (after?.status !== 'exited') throw new Error('Unconfirmed Docker check inactivity')
      if (since === undefined) return ordinaryStop(container, beforeStop)
      if (!after.oomKilled) return observeDeadlineStop(command, container, after, { since, until })
    },
    async remove(expected) {
      if (expected.installationId !== installationId) return
      const before = await readOwned(expected)
      if (!before) return
      if (before.state.running) throw new Error('Cannot remove an active Docker check')
      await removeExact(before.container.id)
    },
  }
}
