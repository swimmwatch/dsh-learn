import { expect, test } from 'vitest'

import { observeDockerCheck } from '../../../packages/learn/src/host/practice/service/runner/docker-check-adapter.ts'

const owned = {
  kind: 'container',
  id: 'a'.repeat(64),
  installationId: 'owner',
  runId: 'run',
} as const
const observation = (options = {}) =>
  JSON.stringify({
    id: owned.id,
    installationId: 'owner',
    runId: 'run',
    status: 'exited',
    running: false,
    oomKilled: true,
    exitCode: 0,
    ...options,
  })

test('reads Engine state for the exact check without deriving OOM from its exit code', async () => {
  const state = await observeDockerCheck(owned, (args) => {
    expect(args).toEqual(['container', 'inspect', '--format', expect.any(String), owned.id])
    expect(args[3]).toContain('.State.OOMKilled')
    return Promise.resolve(observation())
  })
  expect(state).toEqual({ status: 'exited', running: false, exitCode: 0, oomKilled: true })
})

test.each([
  { id: 'b'.repeat(64) },
  { installationId: 'other-owner' },
  { installationId: null },
  { runId: 'other-run' },
  { runId: null },
])('does not expose runtime state from a non-matching observation: %j', async (mismatch) => {
  await expect(
    observeDockerCheck(owned, () => Promise.resolve(observation(mismatch))),
  ).resolves.toBeUndefined()
})

test('omits all projected fields when Engine resolves to an alias instead of the full ID', async () => {
  const state = await observeDockerCheck(owned, (args) => {
    expect(args[3]).toMatch(`{{if eq .Id "${owned.id}"}}{`)
    expect(args[3]?.endsWith('}{{end}}')).toBe(true)
    return Promise.resolve('\n')
  })
  expect(state).toBeUndefined()
})

test.each([{ id: owned.id.slice(0, 12) }, { installationId: '' }, { runId: '' }])(
  'does not send partial identities to Docker: %j',
  async (incomplete) => {
    const command = () => Promise.reject(new Error('Unexpected Docker invocation'))
    await expect(observeDockerCheck({ ...owned, ...incomplete }, command)).resolves.toBeUndefined()
  },
)

test('rejects ambiguous runtime state rather than treating it as a stopped check', async () => {
  await expect(
    observeDockerCheck(owned, () =>
      Promise.resolve(observation({ status: 'exited', running: true })),
    ),
  ).rejects.toThrow('Invalid Docker check state')
})
