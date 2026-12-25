import { expect, test, vi } from 'vitest'

import { dockerCheckCleanup } from '../../../packages/learn/src/host/practice/service/runner/docker-check-cleanup.ts'
import { cleanupOwnedObjects } from '../../../packages/learn/src/host/practice/service/runner/owned-cleanup.ts'

const target = { kind: 'container', id: 'a'.repeat(64), runId: 'run' } as const
const owned = { ...target, installationId: 'owner' }
const list = ['container', 'ls', '--all', '--quiet', '--no-trunc', '--filter', `id=${target.id}`]
const inspect: unknown[] = ['container', 'inspect', '--format', expect.any(String), target.id]
const stop = ['container', 'stop', target.id]
const remove = ['container', 'rm', target.id]
const listed = `${target.id}\n`
const observation = (options = {}) =>
  JSON.stringify({
    id: target.id,
    installationId: 'owner',
    runId: 'run',
    status: 'exited',
    running: false,
    oomKilled: false,
    exitCode: 137,
    ...options,
  })
const running = observation({ status: 'running', running: true, exitCode: 0 })
const inactive = observation()

type Step = [readonly unknown[], string | Error]
const substitute = (...steps: Step[]) => {
  const command = vi.fn((args: string[]) => {
    const [expected, result] = steps.shift() ?? []
    expect(args).toEqual(expected)
    return typeof result === 'string'
      ? Promise.resolve(result)
      : Promise.reject(result ?? new Error('Unexpected Docker invocation'))
  })
  const inventory = dockerCheckCleanup('owner', command)
  const onInactive = vi.fn()
  const clean = () =>
    cleanupOwnedObjects(inventory, 'owner', [target], 'report', {
      deadlinePending: () => true,
      onInactive,
    })
  return { inventory, clean, command, onInactive, steps }
}

test('stops and removes only the exact owned check without replacing its result or claiming causality', async () => {
  const { clean, onInactive, steps } = substitute(
    [list, listed],
    [inspect, running],
    [list, listed],
    [inspect, running],
    [stop, listed],
    [inspect, inactive],
    [list, listed],
    [inspect, inactive],
    [remove, listed],
    [list, ''],
  )
  await expect(clean()).resolves.toEqual({ outcome: 'report', failures: [] })
  expect(onInactive).toHaveBeenCalledTimes(1)
  expect(onInactive).toHaveBeenCalledWith(undefined, true)
  expect(steps).toHaveLength(0)
})

test('makes no mutation when the exact container is absent', async () => {
  const { inventory, clean, command, steps } = substitute([list, ''], [list, ''], [list, ''])
  await expect(clean()).resolves.toEqual({ outcome: 'report', failures: [] })
  await expect(inventory.stop(owned)).resolves.toBeUndefined()
  await expect(inventory.remove(owned)).resolves.toBeUndefined()
  expect(command).toHaveBeenCalledTimes(3)
  expect(steps).toHaveLength(0)
})

test.each(['created', 'exited'])('does not stop an already %s check', async (status) => {
  const { inventory, steps } = substitute([list, listed], [inspect, observation({ status })])
  await expect(inventory.stop(owned)).resolves.toBeUndefined()
  expect(steps).toHaveLength(0)
})

for (const operation of ['stop', 'remove'] as const) {
  test.each([{ id: 'b'.repeat(64) }, { installationId: 'other-owner' }, { runId: null }])(
    `does not ${operation} a container whose exact identity or ownership changed: %j`,
    async (change) => {
      const { inventory, steps } = substitute([list, listed], [inspect, observation(change)])
      await expect(inventory[operation](owned)).resolves.toBeUndefined()
      expect(steps).toHaveLength(0)
    },
  )
}

test.each([
  { id: target.id.slice(0, 12) },
  { kind: 'volume' },
  { runId: '' },
  { installationId: 'other-owner' },
] as const)('does not send invalid or out-of-scope targets to Docker: %j', async (change) => {
  const { inventory, command } = substitute()
  const candidate = { ...owned, ...change }
  await expect(inventory.stop(candidate)).resolves.toBeUndefined()
  await expect(inventory.remove(candidate)).resolves.toBeUndefined()
  expect(command).not.toHaveBeenCalled()
})

test.each([running, '', observation({ installationId: 'other-owner' })])(
  'reports unconfirmed inactivity even after stop acknowledges: %s',
  async (after) => {
    const { inventory, steps } = substitute(
      [list, listed],
      [inspect, running],
      [stop, listed],
      [inspect, after],
    )
    await expect(inventory.stop(owned)).rejects.toThrow('Unconfirmed Docker check inactivity')
    expect(steps).toHaveLength(0)
  },
)

test('refuses removal when the latest observation is active or contradictory', async () => {
  const { inventory, steps } = substitute(
    [list, listed],
    [inspect, running],
    [list, listed],
    [inspect, observation({ status: 'exited', running: true })],
  )
  await expect(inventory.remove(owned)).rejects.toThrow('Cannot remove an active Docker check')
  await expect(inventory.remove(owned)).rejects.toThrow('Invalid Docker check state')
  expect(steps).toHaveLength(0)
})

test('refuses to mutate on an ambiguous ID-filter response', async () => {
  const { inventory, steps } = substitute([list, `${listed}${'b'.repeat(64)}\n`])
  await expect(inventory.stop(owned)).rejects.toThrow('Unconfirmed Docker check identity')
  expect(steps).toHaveLength(0)
})

test('reports unconfirmed removal when the exact ID is still listed after rm', async () => {
  const { inventory, steps } = substitute(
    [list, listed],
    [inspect, inactive],
    [remove, listed],
    [list, listed],
  )
  await expect(inventory.remove(owned)).rejects.toThrow('Unconfirmed Docker check removal')
  expect(steps).toHaveLength(0)
})

const failure = new Error('Docker command failed')
const failedCleanup: [string, Step[]][] = [
  [
    'inspect',
    [
      [list, listed],
      [inspect, failure],
    ],
  ],
  [
    'stop',
    [
      [list, listed],
      [inspect, running],
      [list, listed],
      [inspect, running],
      [stop, failure],
    ],
  ],
  [
    'remove',
    [
      [list, listed],
      [inspect, inactive],
      [list, listed],
      [inspect, inactive],
      [list, listed],
      [inspect, inactive],
      [remove, failure],
    ],
  ],
]

test.each(failedCleanup)(
  'the cleanup owner records a %s failure without changing the report',
  async (operation, script) => {
    const { clean, command, steps } = substitute(...script)
    const count = script.length
    await expect(clean()).resolves.toEqual({
      outcome: 'report',
      failures: [{ kind: 'container', operation }],
    })
    expect(command).toHaveBeenCalledTimes(count)
    expect(steps).toHaveLength(0)
  },
)
