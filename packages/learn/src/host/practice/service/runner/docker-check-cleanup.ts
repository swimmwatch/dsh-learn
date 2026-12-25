import { observeDockerCheck, runDockerCheckCommand } from './docker-check-adapter.ts'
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
  const readOwned = async ({ kind, id, runId }: ObjectRef) => {
    if (kind !== 'container' || !/^[a-f0-9]{64}$/u.test(id) || !installationId || !runId) return
    const container = { kind, id, runId, installationId } as const
    if (!(await listed(id))) return
    const state = await observeDockerCheck(container, command)
    if (state) return { container, state }
  }

  // Inspect and mutation are separate Docker calls, not atomic against admin actions.
  return {
    async inspect(target) {
      return (await readOwned(target))?.container
    },
    async stop(expected) {
      if (expected.installationId !== installationId) return
      const before = await readOwned(expected)
      if (!before?.state.running) return
      const { container } = before
      await command(['container', 'stop', container.id])
      const after = await observeDockerCheck(container, command)
      if (after?.status !== 'exited') throw new Error('Unconfirmed Docker check inactivity')
      // Inactivity does not prove that this stop caused termination.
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
