import { observeDockerCheck, runDockerCheckCommand } from './docker-check-adapter.ts'
import { fixedDeadlineFixture, observeDeadlineStop } from './docker-check-stop-evidence.ts'
import type { ObjectInventory, ObjectRef } from './owned-objects.ts'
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
  const readOwned = async ({ kind, id, runId }: ObjectRef, proof = false) => {
    if (kind !== 'container' || !/^[a-f0-9]{64}$/u.test(id) || !installationId || !runId) return
    const container = { kind, id, runId, installationId } as const
    if (!(await listed(id))) return
    const state = await observeDockerCheck(container, command, proof)
    if (!state) throw new Error('Unconfirmed owned Docker check')
    return { container, state }
  }
  const removeExact = async (id: string) => {
    await command(['container', 'rm', id])
    if (await listed(id)) throw new Error('Unconfirmed Docker check removal')
  }
  return {
    async inspect(target) {
      const observed = await readOwned(target, true)
      if (!observed) return
      const {
        container,
        state: { dockerExposure },
      } = observed
      return dockerExposure ? { ...container, dockerExposure } : container
    },
    async stop(expected) {
      if (expected.installationId !== installationId) return
      let before = await readOwned(expected)
      if (before?.state.status === 'created') {
        // Moby serializes start with removal. A created snapshot alone does not fence start.
        try {
          return await removeExact(before.container.id)
        } catch (error) {
          before = await readOwned(expected)
          if (before?.state.status === 'created') throw error
        }
      }
      if (!before?.state.running) return
      const { container, state } = before
      const fixture = fixedDeadlineFixture(state.stopEvidence, container.runId)
      const since = fixture && Date.now()
      await command(['container', 'stop', container.id])
      const until = Date.now()
      const after = await observeDockerCheck(container, command)
      if (after?.status !== 'exited') throw new Error('Unconfirmed Docker check inactivity')
      if (since !== undefined && !after.oomKilled)
        return observeDeadlineStop(command, container, after, { since, until })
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
