import { expect, test, vi } from 'vitest'

import { observeDockerCheck } from '../../../packages/learn/src/host/practice/service/runner/docker-check-adapter.ts'
import { dockerCheckCreate } from '../../../packages/learn/src/host/practice/service/runner/docker-check-create.ts'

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

test('renders one inspect object for a freshly created check but none for an alias', async () => {
  const inspect = (id: string) => (args: string[]) => {
    expect(args).toEqual(['container', 'inspect', '--format', expect.any(String), owned.id])
    const format = args[3] ?? ''
    const [, guard, projection] =
      /^\{\{if eq \.Id "([a-f0-9]{64})"\}\}(.*)\{\{end\}\}$/u.exec(format) ?? []
    expect(guard).toBe(owned.id)
    if (projection === undefined) throw new Error('Missing inspect projection')
    if (guard !== id) return Promise.resolve('\n')

    // Substitute Docker's raw inspect values; keep the template's literal JSON unchanged.
    const values: Record<string, unknown> = {
      '.Id': id,
      '(index .Config.Labels "dsh-learn.installation")': 'owner',
      '(index .Config.Labels "dsh-learn.run")': 'run',
      '.State.Status': 'created',
      '.State.Running': false,
      '.State.OOMKilled': false,
      '.State.ExitCode': 0,
      '.HostConfig.IpcMode': 'none',
      '.Path': '/bin/sh',
      '.Args': ['-c', 'exit 0'],
      '.State.FinishedAt': '0001-01-01T00:00:00Z',
    }
    const rendered = projection.replaceAll(/\{\{json (.*?)\}\}/gu, (_, field: string) => {
      expect(Object.hasOwn(values, field)).toBe(true)
      return JSON.stringify(values[field])
    })
    return Promise.resolve(`${rendered}\n`)
  }

  await expect(observeDockerCheck(owned, inspect(owned.id))).resolves.toEqual({
    status: 'created',
    running: false,
    exitCode: 0,
    oomKilled: false,
    ipcMode: 'none',
    stopEvidence: ['/bin/sh', ['-c', 'exit 0'], '0001-01-01T00:00:00Z'],
  })
  await expect(observeDockerCheck(owned, inspect('b'.repeat(64)))).resolves.toBeUndefined()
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

const createArgs = [
  'create',
  '--pull=never',
  '--label=dsh-learn.installation=owner',
  '--label=dsh-learn.run=run',
]
const listArgs = [
  'container',
  'ls',
  '--all',
  '--quiet',
  '--no-trunc',
  '--filter=label=dsh-learn.installation=owner',
  '--filter=label=dsh-learn.run=run',
]
const created = { status: 'created', oomKilled: false }

test('recovers the exact freshly created check after losing the create response', async () => {
  const steps = [
    [listArgs, ''],
    [createArgs, new Error('lost response')],
    [listArgs, `${owned.id}\n`],
    [['container', 'inspect', '--format', expect.any(String), owned.id], observation(created)],
  ] as const
  let step = 0
  const create = dockerCheckCreate('owner', (args) => {
    const [expected, result] = steps[step++] ?? []
    expect(args).toEqual(expected)
    return typeof result === 'string'
      ? Promise.resolve(result)
      : Promise.reject(result ?? new Error('Unexpected call'))
  })
  await expect(create(createArgs)).resolves.toBe(owned.id)
  expect(step).toBe(steps.length)
})

const script = (...responses: (string | Error)[]) => {
  const command = vi.fn((args: string[]) => {
    expect(args.length).toBeGreaterThan(0)
    const result = responses.shift()
    return typeof result === 'string'
      ? Promise.resolve(result)
      : Promise.reject(result ?? new Error('Unexpected call'))
  })
  return { command, create: dockerCheckCreate('owner', command) }
}

test('confirms the create ID before returning and admits no concurrent create', async () => {
  const { command, create } = script('', owned.id, observation(created))
  const first = create(createArgs)
  await expect(create(createArgs)).rejects.toThrow('Unresolved Docker create')
  await expect(first).resolves.toBe(owned.id)
  expect(command).toHaveBeenCalledTimes(3)
})

test('never resubmits unknown creation even if the scoped list is temporarily empty', async () => {
  const { command, create } = script('', new Error('lost'), '', owned.id, observation(created))
  await expect(create(createArgs)).rejects.toThrow('Unresolved Docker create')
  await expect(create([...createArgs.slice(0, -1), '--label=dsh-learn.run=other'])).rejects.toThrow(
    'Unresolved Docker create',
  )
  await expect(create(createArgs)).resolves.toBe(owned.id)
  expect(command.mock.calls.filter(([args]) => args[0] === 'create')).toEqual([[createArgs]])
})

test.each([
  [owned.id, observation({ ...created, runId: 'foreign' }), 'Unconfirmed created Docker check'],
  [`${owned.id}\n${'b'.repeat(64)}`, '', 'Unconfirmed created Docker check'],
  [owned.id, observation(created), 'Docker check already exists'],
])(
  'does not send create for a mismatched, ambiguous or pre-existing candidate',
  async (ids, state, error) => {
    const { command, create } = script(ids, state)
    await expect(create(createArgs)).rejects.toThrow(error)
    expect(command.mock.calls.every(([args]) => args[0] === 'container')).toBe(true)
  },
)

test.each([
  { args: [] },
  { args: createArgs.slice(0, -1) },
  { args: [...createArgs, '--label=dsh-learn.run=extra'] },
  { args: [...createArgs.slice(0, -1), '--label=dsh-learn.run='] },
])('rejects invalid server-owned create arguments without calling Docker', async ({ args }) => {
  const { command, create } = script()
  await expect(create(args)).rejects.toThrow(/Docker/u)
  expect(command).not.toHaveBeenCalled()
})
