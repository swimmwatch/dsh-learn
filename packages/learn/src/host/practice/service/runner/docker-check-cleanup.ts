import { observeDockerCheck, runDockerCheckCommand } from './docker-check-adapter.ts'
import { fixedDeadlineFixture, observeDeadlineStop } from './docker-check-stop-evidence.ts'
import type { ObjectInventory, ObjectRef } from './owned-objects.ts'

export const dockerCheckCleanup = (
  installationId: string,
  command = runDockerCheckCommand,
): ObjectInventory => {
  // An ID-filtered list distinguishes absence from a failed inspect without using names.
  const listed = async (id: string) => {
    const output = await command([
      'container',
      'ls',
      '--all',
      '--quiet',
      '--no-trunc',
      '--filter',
      `id=${id}`,
    ])
    const result = output.trim()
    if (!result) return false
    if (result !== id) throw new Error('Unconfirmed Docker check identity')
    return true
  }
  const readOwned = async ({ kind, id, runId }: ObjectRef, proof = false) => {
    if (kind !== 'container' || !/^[a-f0-9]{64}$/u.test(id) || !installationId || !runId) return
    const container = { kind, id, runId, installationId } as const
    if (!(await listed(id))) return
    const state = await observeDockerCheck(container, command, proof)
    if (state) return { container, state }
  }

  // Inspect and mutation are separate Docker calls, not atomic against admin actions.
  return {
    async inspect(target) {
      const observed = await readOwned(target, true)
      if (observed) {
        const { container, state } = observed
        return {
          ...container,
          ...(state.dockerExposure && { dockerExposure: state.dockerExposure }),
        }
      }
    },
    async stop(expected) {
      if (expected.installationId !== installationId) return
      const before = await readOwned(expected)
      if (!before?.state.running) return
      const { container } = before
      const fixture = fixedDeadlineFixture(before.state.stopEvidence, container.runId)
      const since = fixture ? Date.now() : 0
      await command(['container', 'stop', container.id])
      const until = fixture ? Date.now() : 0
      const after = await observeDockerCheck(container, command)
      if (after?.status !== 'exited') throw new Error('Unconfirmed Docker check inactivity')
      if (fixture && !after.oomKilled)
        return observeDeadlineStop(command, container, after, { since, until })
    },
    async remove(expected) {
      if (expected.installationId !== installationId) return
      const before = await readOwned(expected)
      if (!before) return
      if (before.state.running) throw new Error('Cannot remove an active Docker check')
      const { id } = before.container
      await command(['container', 'rm', id])
      if (await listed(id)) throw new Error('Unconfirmed Docker check removal')
    },
  }
}
