import { EventEmitter } from 'node:events'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough, Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { startProfileRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/install-profile.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const replacement = vi.hoisted(() => ({
  inspect: undefined as ((snapshot: unknown) => void) | undefined,
}))
vi.mock(import('node:fs/promises'), async (original) => {
  const fs = await original()
  return {
    ...fs,
    async rename(source, target) {
      if (replacement.inspect) replacement.inspect(JSON.parse(await fs.readFile(source, 'utf8')))
      await fs.rename(source, target)
    },
  }
})

const id = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c'
const retry = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7d'
const OK = 200
const ACCEPTED = 202
const NOT_FOUND = 404
const CONFLICT = 409
const INTERNAL_ERROR = 500
const UNAVAILABLE = 503
const install = { kind: 'install-profile', languageProfileId: 'python-3.13-r1' } as const
const token = Buffer.alloc(32, 4).toString('base64url')
const emptyDocker = (args: string[]) =>
  Promise.resolve(
    args[1] === 'ls' ? '' : '{"OSType":"linux","Architecture":"x86_64","ServerVersion":"29"}',
  )
const child = () =>
  Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
  })

const storedAt = '2026-01-01T00:00:00.000Z'
const installedPython = {
  languageProfileId: 'python-3.13-r1',
  architecture: 'amd64',
  imageDigest: 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5',
  limits: {
    cpus: 1,
    diskBytes: 620_756_992,
    files: 41_000,
    memoryBytes: 536_870_912,
    outputBytes: 32_768,
    processes: 256,
    reportBytes: 2_048,
    timeMs: 15_000,
  },
  emulated: false,
  state: 'ready',
  reason: null,
  verifiedAt: storedAt,
}
const installedTypescript = {
  ...installedPython,
  languageProfileId: 'typescript-r1',
  imageDigest: 'sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4',
  limits: {
    ...installedPython.limits,
    diskBytes: 956_301_312,
    memoryBytes: 1_073_741_824,
    reportBytes: 8_192,
    timeMs: 40_000,
  },
}
const rejectedControl = { state: 'error', reason: 'control:correct', verifiedAt: null }
const storedProof = {
  engineVersion: '29',
  serverVersion: 'test',
  verifiedAt: storedAt,
  checks:
    'network user privileges filesystem docker-access time memory cpu processes disk files output report'
      .split(' ')
      .map((limit) => ({ limit, passed: true })),
}
const seed = (home: string, facts: Record<string, unknown>) =>
  writeFile(
    join(home, 'change-state.json'),
    JSON.stringify({
      version: 1,
      installationId: 'owner',
      changes: [],
      profiles: [],
      proof: null,
      ...facts,
    }),
  )

async function connect(
  home: string,
  docker: Parameters<typeof startProfileRunnerServer>[3],
  durable = true,
) {
  const options = {
    installationId: 'owner',
    serverVersion: 'test',
    host: { platform: 'linux', arch: 'x64' },
    ...(durable && { exclusivePrivateHome: home }),
  } as const
  const { server, socketPath } = await startProfileRunnerServer(
    home,
    Readable.from([token]),
    options,
    docker,
  )
  return Object.assign(server, { args: [socketPath, token] as const })
}

test('does not restore prior proof after failed explicit verification on the same Engine', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  await seed(home.path, { profiles: [installedPython], proof: storedProof })
  const docker = {
    command: (args: string[]) =>
      args[0] === 'create' ? Promise.reject(new Error('Create failed')) : emptyDocker(args),
    launch: vi.fn(child),
  }
  {
    await using runner = await connect(home.path, docker)
    expect(await client.getStatus(...runner.args)).toMatchObject({ isolationVerifiedAt: storedAt })
    expect(await client.putChange(...runner.args, id, { kind: 'verify' })).toMatchObject({
      status: ACCEPTED,
    })
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject({
        body: { state: 'failed' },
      })
    })
    expect(await client.getStatus(...runner.args)).toMatchObject({
      isolationVerifiedAt: null,
      profiles: [],
    })
  }
  await using restarted = await connect(home.path, docker)
  expect(await client.getStatus(...restarted.args)).toMatchObject({
    isolationVerifiedAt: null,
    profiles: [],
  })
  expect(docker.launch).not.toHaveBeenCalled()
})

test('does not revive proof after observing a non-Linux Engine at the same version', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  await seed(home.path, { profiles: [installedPython], proof: storedProof })
  let os = 'linux'
  let arch = 'x86_64'
  const docker = {
    command: async (args: string[]) =>
      args[0] === 'info'
        ? JSON.stringify({ OSType: os, Architecture: arch, ServerVersion: '29' })
        : emptyDocker(args),
    launch: vi.fn(child),
  }
  await using runner = await connect(home.path, docker)
  expect(await client.getStatus(...runner.args)).toMatchObject({ isolationVerifiedAt: storedAt })
  arch = 'arm64'
  expect(await client.getStatus(...runner.args)).toMatchObject({
    isolationVerifiedAt: null,
    profiles: [],
  })
  arch = 'x86_64'
  expect(await client.getStatus(...runner.args)).toMatchObject({ isolationVerifiedAt: storedAt })
  os = 'windows'
  expect(await client.getStatus(...runner.args)).toMatchObject({ isolationVerifiedAt: null })
  os = 'linux'
  expect(await client.getStatus(...runner.args)).toMatchObject({ isolationVerifiedAt: null })
})

test.each([false, true])('renews only a ready installed profile (ready: %s)', async (ready) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const error = { ...installedPython, ...rejectedControl }
  await seed(home.path, { profiles: ready ? [error, installedTypescript] : [error] })
  const created: string[] = []
  const launch = vi.fn(child)
  await using runner = await connect(home.path, {
    command(args) {
      if (args[0] !== 'create') return emptyDocker(args)
      created.push(...args.filter((arg) => arg.startsWith('exercism/')))
      return Promise.reject(new Error('Create failed'))
    },
    launch,
  })
  const reply = await client.putChange(...runner.args, id, { kind: 'verify' })
  if (ready) {
    expect(reply).toMatchObject({ status: ACCEPTED })
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject({
        body: { state: 'failed' },
      })
    })
    expect(created).toEqual([expect.stringMatching(/^exercism\/typescript-test-runner@sha256:/u)])
  } else {
    expect(reply).toMatchObject({
      status: NOT_FOUND,
      body: { error: { code: 'profile-not-found' } },
    })
    expect(created).toEqual([])
  }
  expect(launch).not.toHaveBeenCalled()
})

test.each(['exact', 'linked', 'changed', 'unknown'])(
  'admits only after exact startup cleanup: %s',
  async (mode) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const id64 = 'a'.repeat(64)
    const owned = { id: id64, installationId: 'owner', runId: id }
    if (mode === 'linked') {
      await seed(home.path, { checkProfiles: [[id, 'python-3.13-r1']] })
    }
    const foreign = { id: 'b'.repeat(64), installationId: 'other', runId: 'foreign' }
    let running = true
    let present = true
    let inspections = 0
    const changed = () => ++inspections > 1 && mode === 'changed'
    const rows =
      mode === 'unknown'
        ? 'unknown'
        : [owned, foreign].map((row) => `${JSON.stringify(row)}\n`).join('')
    const mutations: string[] = []
    await using runner = await connect(home.path, {
      async command(args) {
        const op = args[1]
        if (op === 'ls') {
          if (args.includes('--quiet')) return present ? id64 : ''
          return rows
        }
        if (op === 'inspect') {
          expect(args.at(-1)).toBe(id64)
          if (changed()) return JSON.stringify(foreign)
          return JSON.stringify({
            ...owned,
            running,
            oomKilled: false,
            exitCode: 0,
            status: running ? 'running' : 'exited',
          })
        }
        if (args[0] === 'info') return emptyDocker(args)
        mutations.push(args.join(' '))
        if (op === 'stop') running = false
        if (op === 'rm') present = false
        return ''
      },
      launch: child,
    })
    const exact = mode === 'exact' || mode === 'linked'
    expect(mutations).toEqual(exact ? [`container stop ${id64}`, `container rm ${id64}`] : [])
    if (mode === 'linked') {
      const state: unknown = JSON.parse(
        await readFile(join(home.path, 'change-state.json'), 'utf8'),
      )
      expect(state).toMatchObject({ checkProfiles: [] })
    }
    expect((await client.putChange(...runner.args, id, install)).status).toBe(exact ? 202 : 503)
  },
)

test.each(['exact', 'changed', 'unknown', 'uncertain', 'write'])(
  'fences remove-all: %s',
  async (mode) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const owned = { id: 'a'.repeat(64), installationId: 'owner', runId: 'check' }
    const foreign = { id: 'b'.repeat(64), installationId: 'other', runId: 'foreign' }
    const entered = Promise.withResolvers<undefined>()
    const resume = Promise.withResolvers<undefined>()
    let present = false
    let inspections = 0
    const mutations: string[][] = []
    const launch = vi.fn(child)
    const listing = async () => {
      if (present) {
        entered.resolve(undefined)
        await resume.promise
        if (mode === 'unknown') return 'unconfirmed inventory'
      }
      return (present ? [owned, foreign] : [foreign])
        .map((row) => `${JSON.stringify(row)}\n`)
        .join('')
    }
    await using runner = await connect(home.path, {
      launch,
      async command(args) {
        if (args[0] === 'info') return emptyDocker(args)
        if (args[1] === 'ls') {
          if (args.includes('--quiet')) return present ? owned.id : ''
          return listing()
        }
        if (args[1] === 'inspect') {
          expect(args.at(-1)).toBe(owned.id)
          if (++inspections > 1 && mode === 'changed') return JSON.stringify(foreign)
          return JSON.stringify({
            ...owned,
            status: 'exited',
            running: false,
            oomKilled: false,
            exitCode: 0,
          })
        }
        mutations.push(args)
        present = mode === 'uncertain'
        return ''
      },
    })
    present = true
    const remove = { kind: 'remove-all' } as const
    expect(await client.putChange(...runner.args, id, remove)).toMatchObject({ status: ACCEPTED })
    await entered.promise
    try {
      const running = { status: OK, body: { changeId: id, state: 'running', step: 'removing' } }
      expect(await client.stopChange(...runner.args, id)).toMatchObject(running)
      expect(await client.putChange(...runner.args, id, install)).toMatchObject(running)
      expect(await client.putChange(...runner.args, retry, install)).toMatchObject({
        status: CONFLICT,
      })
      if (mode === 'write') await writeFile(join(home.path, 'change-state.json'), '{')
    } finally {
      resume.resolve(undefined)
    }
    await vi.waitFor(async () => {
      const change = await client.getChange(...runner.args, id)
      if (mode === 'write')
        expect(change).toMatchObject({
          status: INTERNAL_ERROR,
          body: { error: { code: 'internal' } },
        })
      else
        expect(change).toMatchObject({ body: { state: mode === 'exact' ? 'finished' : 'failed' } })
    })
    expect(mutations).toEqual(
      mode === 'changed' || mode === 'unknown' ? [] : [['container', 'rm', owned.id]],
    )
    expect(launch).not.toHaveBeenCalled()
  },
)

test.each(['live', 'restart', 'absent'])(
  'retries exact selected residual cleanup: %s',
  async (mode) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const other = { ...installedTypescript, ...rejectedControl }
    await seed(home.path, { profiles: [installedPython, installedTypescript], proof: storedProof })
    const checks = new Map<
      string,
      { id: string; installationId: string; runId: string; status: string }
    >()
    const mutations: string[] = []
    let removeFails = true
    let visible = true
    let vanishOnInspection = false
    const listing = (args: string[], last: string) => {
      if (last.startsWith('id=')) return checks.has(last.slice(3)) ? last.slice(3) : ''
      if (!visible || args.includes('--quiet')) return ''
      return [...checks.values()].map((row) => `${JSON.stringify(row)}\n`).join('')
    }
    const inspect = (id: string) => {
      const row = checks.get(id)
      if (vanishOnInspection && id === 'a'.repeat(64)) checks.delete(id)
      return JSON.stringify({ ...row, running: false, oomKilled: false, exitCode: 0 })
    }
    const docker: NonNullable<Parameters<typeof startProfileRunnerServer>[3]> = {
      async command(args) {
        const last = args.at(-1) ?? ''
        if (args[0] === 'info') return emptyDocker(args)
        if (args[0] === 'create') {
          const runId =
            args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
          const id = (checks.size ? 'b' : 'a').repeat(64)
          checks.set(id, { id, installationId: 'owner', runId, status: 'created' })
          return id
        }
        if (args[1] === 'ls') return listing(args, last)
        if (args[1] === 'inspect') return inspect(last)
        expect(args.slice(0, 2)).toEqual(['container', 'rm'])
        mutations.push(last)
        if (removeFails) throw new Error('Unconfirmed removal')
        checks.delete(last)
        return ''
      },
      launch(args) {
        const process = child()
        const row = checks.get(args.at(-1) ?? '')
        if (row) row.status = 'exited'
        queueMicrotask(() => {
          process.stdout.end()
          process.stderr.end()
          process.emit('close', 0)
        })
        return process
      },
    }
    const prepareOther = {
      kind: 'install-profile',
      languageProfileId: other.languageProfileId,
    } as const
    const remove = {
      kind: 'remove-profile',
      languageProfileId: installedPython.languageProfileId,
    } as const
    const removeId = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b71'
    const recoveredId = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b72'
    type Connection = Awaited<ReturnType<typeof connect>>
    const change = async (
      runner: Connection,
      changeId: string,
      request: typeof install | typeof prepareOther | typeof remove,
      state: string,
    ) => {
      expect(await client.putChange(...runner.args, changeId, request)).toMatchObject({
        status: ACCEPTED,
      })
      await vi.waitFor(async () => {
        expect(await client.getChange(...runner.args, changeId)).toMatchObject({ body: { state } })
      })
    }
    const finish = async (runner: Connection) => {
      removeFails = false
      vanishOnInspection = mode === 'absent'
      await change(runner, recoveredId, remove, 'finished')
      expect(mutations).toEqual(
        Array.from({ length: mode === 'absent' ? 1 : 2 }, () => 'a'.repeat(64)),
      )
      expect([...checks.keys()]).toEqual(['b'.repeat(64)])
      expect((await client.getStatus(...runner.args)).profiles).toEqual([other])
    }
    {
      await using runner = await connect(home.path, docker)
      await change(runner, id, install, 'failed')
      await change(runner, retry, prepareOther, 'failed')
      expect(mutations.splice(0)).toEqual(['a'.repeat(64), 'b'.repeat(64)])
      await change(runner, removeId, remove, 'failed')
      expect((await client.getStatus(...runner.args)).profiles).toEqual([
        { ...installedPython, ...rejectedControl },
        other,
      ])
      if (mode !== 'restart') {
        await finish(runner)
        return
      }
    }
    // An empty startup observation is not proof of cleanup for an unobserved run.
    visible = false
    await using restarted = await connect(home.path, docker)
    visible = true
    await finish(restarted)
  },
)

test.each(['owned', 'foreign', 'unknown'])('checks selected removal scope: %s', async (mode) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const other = installedTypescript
  await seed(home.path, { profiles: [installedPython, other], proof: storedProof })
  const row = { id: 'a'.repeat(64), installationId: 'other', runId: 'unassociated' }
  let removing = false
  const mutations: string[][] = []
  await using runner = await connect(home.path, {
    launch: vi.fn(child),
    async command(args) {
      if (args[0] === 'info') return emptyDocker(args)
      if (args[1] === 'ls') {
        if (removing && mode === 'unknown') return 'unconfirmed inventory'
        return `${JSON.stringify({ ...row, installationId: removing && mode === 'owned' ? 'owner' : 'other' })}\n`
      }
      mutations.push(args)
      return JSON.stringify({
        ...row,
        installationId: 'owner',
        status: 'exited',
        running: false,
        oomKilled: false,
        exitCode: 0,
      })
    },
  })
  removing = true
  const request = { ...install, kind: 'remove-profile' } as const
  expect(await client.putChange(...runner.args, id, request)).toMatchObject({ status: ACCEPTED })
  await vi.waitFor(async () => {
    expect(await client.getChange(...runner.args, id)).toMatchObject({
      body: { state: mode === 'foreign' ? 'finished' : 'failed' },
    })
  })
  expect((await client.getStatus(...runner.args)).profiles).toEqual(
    mode === 'foreign' ? [other] : [installedPython, other],
  )
  expect(mutations.map((args) => args[1])).toEqual(mode === 'owned' ? ['inspect'] : [])
})

test.each([false, true])(
  'persists removal and its facts together (unconfirmed: %s)',
  async (unconfirmed) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    await seed(home.path, { profiles: [installedPython], proof: storedProof })
    await using runner = await connect(home.path, { command: emptyDocker, launch: child })
    const snapshots: unknown[] = []
    replacement.inspect = (snapshot) => {
      snapshots.push(snapshot)
      if (unconfirmed && snapshots.length === 2) throw new Error('Unconfirmed replacement')
    }
    try {
      const request = { ...install, kind: 'remove-profile' } as const
      expect(await client.putChange(...runner.args, id, request)).toMatchObject({
        status: ACCEPTED,
      })
      await vi.waitFor(async () => {
        expect(await client.getChange(...runner.args, id)).toMatchObject(
          unconfirmed
            ? { status: INTERNAL_ERROR, body: { error: { code: 'internal' } } }
            : { status: OK, body: { state: 'finished' } },
        )
      })
      const accepted = {
        changes: [expect.objectContaining({ state: 'running' })],
        profiles: [installedPython],
      }
      const finished = {
        changes: [expect.objectContaining({ state: 'finished', step: null })],
        profiles: [],
      }
      expect(snapshots).toEqual([
        expect.objectContaining(accepted),
        expect.objectContaining(finished),
      ])
      expect(
        JSON.parse(await readFile(join(home.path, 'change-state.json'), 'utf8')),
      ).toMatchObject(unconfirmed ? accepted : finished)
    } finally {
      replacement.inspect = undefined
    }
  },
)

test.each([false, true])(
  'confirms remove-all without storage only without unknown create: %s',
  async (unknown) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const create = vi.fn(() => Promise.reject(new Error('Unconfirmed create')))
    const launch = () => {
      const process = child()
      queueMicrotask(() => process.emit('close', 0))
      return process
    }
    await using runner = await connect(
      home.path,
      {
        command: (args) => (args[0] === 'create' ? create() : emptyDocker(args)),
        launch,
      },
      false,
    )
    if (unknown) {
      expect(await client.putChange(...runner.args, id, install)).toMatchObject({
        status: ACCEPTED,
      })
      await vi.waitFor(async () => {
        expect(await client.getChange(...runner.args, id)).toMatchObject({
          body: { state: 'failed' },
        })
      })
    }
    expect(await client.putChange(...runner.args, retry, { kind: 'remove-all' })).toMatchObject({
      status: ACCEPTED,
    })
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, retry)).toMatchObject({
        body: { state: unknown ? 'failed' : 'finished' },
      })
    })
    expect(create).toHaveBeenCalledTimes(unknown ? 1 : 0)
  },
)

test('recovers the accepted change by ID without replay and permits an exact pin with a new ID', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pulls: string[][] = []
  const docker = {
    command: emptyDocker,
    launch: (args: string[]) => {
      pulls.push(args)
      return child()
    },
  }
  {
    await using runner = await connect(home.path, docker)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({ status: ACCEPTED })
  }
  const pin = [
    'image',
    'pull',
    '--platform=linux/amd64',
    'exercism/python-test-runner@sha256:' +
      '609b6d4d19a0d586dfaeaab3bc5053978' +
      '3b6dd5b41ba8b7e8c7e06ce56bb69f5',
  ]
  expect(pulls.splice(0)).toEqual([pin])
  await using runner = await connect(home.path, docker)
  const failed = {
    status: OK,
    body: {
      changeId: id,
      request: install,
      state: 'failed',
      step: null,
      reason: 'Runner operation failed',
      controlRuns: [],
    },
  }
  expect(await client.getChange(...runner.args, id)).toEqual(failed)
  expect(await client.putChange(...runner.args, id, install)).toEqual(failed)
  expect(pulls).toEqual([])
  expect(await client.putChange(...runner.args, retry, install)).toMatchObject({ status: ACCEPTED })
  expect(pulls).toEqual([pin])
})

test.each(['verifying-isolation', 'control-runs'] as const)(
  'restarts an accepted change in %s without inferring a pending create',
  async (step) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    await seed(home.path, {
      changes: [
        { changeId: id, request: install, state: 'running', step, reason: null, controlRuns: [] },
      ],
    })
    const launch = () => {
      const process = child()
      queueMicrotask(() => process.emit('close', 1))
      return process
    }
    await using runner = await connect(home.path, { command: emptyDocker, launch })
    expect(await client.getChange(...runner.args, id)).toMatchObject({ body: { state: 'failed' } })
    expect(await client.putChange(...runner.args, retry, install)).toMatchObject({
      status: ACCEPTED,
    })
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, retry)).toMatchObject({
        body: { state: 'failed' },
      })
    })
  },
)

test.each([
  { checkProfiles: 'not-an-array' },
  { checkProfiles: [false] },
  { checkProfiles: [[id]] },
  { checkProfiles: [['not-a-uuid', 'python-3.13-r1']] },
  { checkProfiles: [[id, 'not-a-shipped-profile']] },
  {
    checkProfiles: [
      [id, 'python-3.13-r1'],
      [id, 'typescript-r1'],
    ],
  },
])('rejects an invalid persisted run association: %#', async (facts) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  await seed(home.path, facts)
  await expect(connect(home.path, { command: emptyDocker, launch: child })).rejects.toThrow(
    'Runner state could not be loaded',
  )
})

test('rejects a pending create mark without a related change', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  await seed(home.path, { pendingRunId: '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b77' })
  await expect(connect(home.path, { command: emptyDocker, launch: child })).rejects.toThrow(
    'Runner state could not be loaded',
  )
})

test('stopping an accepted proof before dispatch leaves no pending create', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  await seed(home.path, { profiles: [installedPython] })
  const entered = Promise.withResolvers<undefined>()
  const release = Promise.withResolvers<string>()
  const create = vi.fn(() => Promise.resolve(''))
  const docker = {
    command(args: string[]) {
      if (args[0] === 'create') return create()
      if (args[1] === 'ls' && args.includes('--quiet')) {
        entered.resolve(undefined)
        return release.promise
      }
      return emptyDocker(args)
    },
    launch() {
      const process = child()
      queueMicrotask(() => process.emit('close', 1))
      return process
    },
  }
  await using runner = await connect(home.path, docker)
  expect(await client.putChange(...runner.args, id, { kind: 'verify' })).toMatchObject({
    status: ACCEPTED,
  })
  await entered.promise
  try {
    expect(await client.stopChange(...runner.args, id)).toMatchObject({
      body: { state: 'stopped' },
    })
  } finally {
    release.resolve('')
  }
  await vi.waitFor(async () => {
    const response = await client.putChange(...runner.args, retry, install)
    expect(response.status === 202 || response.status === 200).toBe(true)
  })
  await vi.waitFor(async () => {
    expect(await client.getChange(...runner.args, retry)).toMatchObject({
      body: { state: 'failed' },
    })
  })
  expect(create).not.toHaveBeenCalled()
})

test('does not dispatch a create when its journal write is unconfirmed', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  await seed(home.path, { profiles: [installedPython] })
  const create = vi.fn(() => Promise.resolve(''))
  const docker = {
    command: (args: string[]) => (args[0] === 'create' ? create() : emptyDocker(args)),
    launch: vi.fn(child),
  }
  await using runner = await connect(home.path, docker)
  replacement.inspect = (snapshot) => {
    if (typeof snapshot === 'object' && snapshot !== null && 'pendingRunId' in snapshot)
      throw new Error('Unconfirmed replacement')
  }
  try {
    expect(await client.putChange(...runner.args, id, { kind: 'verify' })).toMatchObject({
      status: ACCEPTED,
    })
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject({ status: INTERNAL_ERROR })
    })
    const stored: unknown = JSON.parse(await readFile(join(home.path, 'change-state.json'), 'utf8'))
    expect(stored).not.toHaveProperty('pendingRunId')
    expect(create).not.toHaveBeenCalled()
    expect(docker.launch).not.toHaveBeenCalled()
  } finally {
    replacement.inspect = undefined
  }
})

test('does not reopen admission on an empty inventory after unconfirmed create', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const create = vi.fn(() => Promise.reject(new Error('Unconfirmed create')))
  const launch = vi.fn(() => {
    const process = child()
    queueMicrotask(() => process.emit('close', 0))
    return process
  })
  const docker = {
    command: (args: string[]) => (args[0] === 'create' ? create() : emptyDocker(args)),
    launch,
  }
  const failed = { status: OK, body: { state: 'failed', reason: 'Runner operation failed' } }
  {
    await using runner = await connect(home.path, docker)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({ status: ACCEPTED })
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject({
        body: { state: 'failed' },
      })
    })
  }
  await using runner = await connect(home.path, docker)
  expect(await client.getChange(...runner.args, id)).toMatchObject(failed)
  expect(await client.putChange(...runner.args, retry, install)).toMatchObject({
    status: UNAVAILABLE,
  })
  expect(create).toHaveBeenCalledOnce()
  expect(launch).toHaveBeenCalledOnce()
})

test('allows a new change only after cleaning the recovered exact create', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const owned = { id: 'a'.repeat(64), installationId: 'owner', runId: '' }
  const created = { status: 'created', running: false, oomKilled: false, exitCode: 0 }
  let visible = false
  const launch = vi.fn(() => {
    const process = child()
    queueMicrotask(() => process.emit('close', 0))
    return process
  })
  const create = vi.fn((args: string[]) => {
    owned.runId = args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
    throw new Error('Unconfirmed create')
  })
  const mutations: string[][] = []
  const docker = {
    launch,
    async command(args: string[]) {
      if (args[0] === 'create') return create(args)
      if (args[0] === 'info') return emptyDocker(args)
      if (args[1] === 'ls') {
        if (!visible) return ''
        return args.includes('--quiet') ? owned.id : `${JSON.stringify(owned)}\n`
      }
      if (args[1] === 'inspect') return JSON.stringify({ ...owned, ...created })
      mutations.push(args)
      visible = false
      return ''
    },
  }
  const failed = { status: OK, body: { changeId: id, state: 'failed', request: install } }
  {
    await using runner = await connect(home.path, docker)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({ status: ACCEPTED })
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject(failed)
    })
  }
  visible = true
  await using runner = await connect(home.path, docker)
  expect(await client.putChange(...runner.args, id, install)).toMatchObject(failed)
  expect(mutations).toEqual([['container', 'rm', owned.id]])
  expect(create).toHaveBeenCalledOnce()
  expect(launch).toHaveBeenCalledOnce()
  expect(await client.putChange(...runner.args, retry, install)).toMatchObject({ status: ACCEPTED })
  await vi.waitFor(async () => {
    const reply = await client.getChange(...runner.args, retry)
    expect(reply).toMatchObject({ body: { state: 'failed' } })
  })
})

test.each(['failed', 'stopped'] as const)('preserves a completed %s change', async (state) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pull = child()
  const docker = {
    command: emptyDocker,
    launch: () => pull,
  }
  const terminal = { status: OK, body: { changeId: id, state, step: null, request: install } }
  {
    await using runner = await connect(home.path, docker)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({ status: ACCEPTED })
    if (state === 'stopped') {
      expect(await client.stopChange(...runner.args, id)).toMatchObject(terminal)
    }
    pull.emit('close', 1)
    expect(await client.getChange(...runner.args, id, 1000)).toMatchObject(terminal)
  }
  await using runner = await connect(home.path, docker)
  expect(await client.getChange(...runner.args, id)).toMatchObject(terminal)
  expect(await client.stopChange(...runner.args, id)).toMatchObject(terminal)
  expect(await client.stopChange(...runner.args, retry)).toMatchObject({ status: NOT_FOUND })
})

test.each([
  ['unknown ID', { languageProfileId: 'python-3.13-other' }],
  ['wrong pin', { imageDigest: installedTypescript.imageDigest }],
  ['wrong architecture', { architecture: 'arm64' }],
  ['unsupported emulation', { emulated: true }],
  ['wrong limit', { limits: { ...installedPython.limits, cpus: 2 } }],
  ['wrong error reason', { state: 'error', reason: 'docker-unavailable', verifiedAt: null }],
])('preserves unreadable qualification bytes for %s on restart', async (_label, change) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  await seed(home.path, { profiles: [{ ...installedPython, ...change }], proof: storedProof })
  const file = join(home.path, 'change-state.json')
  const bytes = await readFile(file)
  const docker = { command: emptyDocker, launch: vi.fn(child) }
  const listen = async () => {
    await using runner = await connect(home.path, docker)
    return runner.listening
  }
  await expect(listen()).rejects.toThrow('Runner state could not be loaded')
  expect(await readFile(file)).toEqual(bytes)
  expect(docker.launch).not.toHaveBeenCalled()
})

test('refuses uncertain writes before downloading and refuses corrupt state on restart', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const file = join(home.path, 'change-state.json')
  const pulls: string[][] = []
  const docker = {
    command: emptyDocker,
    launch: (args: string[]) => {
      pulls.push(args)
      return child()
    },
  }
  const rejected = { status: INTERNAL_ERROR, body: { error: { code: 'internal' } } }
  {
    await using runner = await connect(home.path, docker)
    const state = { version: 1, installationId: 'owner', changes: [], profiles: [], proof: null }
    await writeFile(file, JSON.stringify({ ...state, pendingRunId: 'invalid' }))
    expect(await client.putChange(...runner.args, id, install)).toMatchObject(rejected)
    expect(await client.putChange(...runner.args, retry, install)).toMatchObject(rejected)
    expect(await client.getChange(...runner.args, id)).toMatchObject(rejected)
  }
  expect(pulls).toEqual([])
  await expect(connect(home.path, docker)).rejects.toThrow('Runner state could not be loaded')
})

function completingDocker() {
  const operations: string[] = []
  const state = { engine: '29.1.3', failCleanup: false, mismatch: false }
  const container = 'a'.repeat(64)
  const ready = (status: string, message?: string) => {
    const result = { name: 'probe', status, message }
    return { version: 2, status, tests: [result] }
  }
  const controls = [
    ready('pass'),
    ready('fail', 'Error: expect(value)'),
    { version: 1, status: 'error', message: 'probe.ts(2,3): error TS1002: Invalid syntax' },
    ready('fail', 'TypeError: unexpected value'),
    undefined,
    ready('pass'),
  ]
  let deadline = Promise.withResolvers<undefined>()
  let phase = ''
  let kind = ''
  let runId = ''
  let argv: string[] = []
  let finishedAt = 0
  let resources = false
  const oom = () => kind === 'control' && controls.length === 0
  let close: (() => void) | undefined
  const exitCode = () => (finishedAt ? 143 : oom() ? 137 : 0)
  const commands: Record<string, (args: string[]) => string | Promise<string>> = {
    info: () => `{"OSType":"linux","Architecture":"x86_64","ServerVersion":"${state.engine}"}`,
    ls: () => (phase ? container : ''),
    create(args) {
      runId = args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
      const time = args.at(-4) === `profile-time:${runId}`
      kind = time || args.at(-4) === 'check' ? 'control' : 'proof'
      if (kind === 'proof' && !args.at(-3)?.startsWith('sleep ')) {
        kind = resources ? 'resources' : 'boundary'
        resources = !resources
      }
      argv = ['-c', ...args.slice(time ? -5 : -3)]
      phase = 'created'
      return container
    },
    inspect: () => `{
      "id":"${container}","installationId":"${state.failCleanup && phase === 'exited' ? 'other' : 'owner'}",
      "runId":"${runId}","status":"${phase}",
      "running":${String(phase === 'running')},"oomKilled":${String(oom())},"exitCode":${String(exitCode())},
      "ipcMode":"none","stopEvidence":${JSON.stringify(['/bin/sh', argv, new Date(finishedAt).toISOString()])},
      "privateIpc":true,"foreignMount":false,"namespaceModes":[true,true,true,true,true],
      "deviceControls":{"Privileged":false,"Devices":0,"DeviceRequests":0,"DeviceCgroupRules":0}
    }`,
    async stop() {
      await new Promise<void>((resolve) => setTimeout(resolve, 5))
      finishedAt = Date.now()
      close?.()
      return ''
    },
    events() {
      const identity = [container, 'owner', runId, String(BigInt(finishedAt) * 1_000_000n)]
      return ['kill 15 ', 'die  143', 'stop  ']
        .map((facts) => JSON.stringify([...identity, ...facts.split(' ')]))
        .join('\n')
    },
    rm() {
      phase = ''
      finishedAt = 0
      return ''
    },
  }
  const docker: NonNullable<Parameters<typeof startProfileRunnerServer>[3]> = {
    async command(args) {
      const cmd = args[0] === 'container' ? args[1] : args[0]
      if (!cmd || !Object.hasOwn(commands, cmd)) throw new Error('Unexpected Docker command')
      return commands[cmd]?.(args) ?? ''
    },
    launch(args) {
      const process = child()
      if (args[0] === 'image') {
        operations.push('pull')
        queueMicrotask(() => process.emit('close', 0))
        return process
      }
      operations.push(kind)
      phase = 'running'
      const control =
        kind === 'control' ? (state.mismatch ? ready('fail') : controls.shift()) : undefined
      const boundary = `DSH_PROOF_V1 ${runId} observed non-root observed observed observed`
      const resource = `${boundary} observed observed observed observed observed denied denied`
      const output =
        kind === 'boundary' ? boundary : kind === 'resources' ? resource.padEnd(8_191) : ''
      close = () => {
        process.stdout.end(control ? `\n${JSON.stringify(control)}` : `\n${output}\n`)
        process.stderr.end(kind === 'resources' ? ' '.repeat(32_768) : '')
        phase = 'exited'
        process.emit('close', exitCode())
      }
      process.stdin.resume().once('end', () => {
        if (kind === 'proof' || (kind === 'control' && !control)) deadline.resolve(undefined)
        else close?.()
      })
      return process
    },
  }
  const expire = async () => {
    await deadline.promise
    deadline = Promise.withResolvers<undefined>()
    await vi.advanceTimersByTimeAsync(40_010)
  }
  return { docker, expire, operations, state }
}

test.each([true, false])(
  'updates durable readiness only for a confirmed control mismatch: %s',
  async (confirmed) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const { docker, state } = completingDocker()
    state.engine = '29'
    state.mismatch = true
    state.failCleanup = !confirmed
    await seed(home.path, { profiles: [installedPython, installedTypescript], proof: storedProof })
    const request = { ...install, languageProfileId: installedTypescript.languageProfileId }
    const expected = confirmed
      ? { ...installedTypescript, ...rejectedControl }
      : installedTypescript
    const status = { isolationVerifiedAt: storedAt, profiles: [installedPython, expected] }
    {
      await using runner = await connect(home.path, docker)
      await client.putChange(...runner.args, id, request)
      await vi.waitFor(async () => {
        expect(await client.getChange(...runner.args, id)).toMatchObject({
          body: {
            state: 'failed',
            reason: confirmed ? 'control:correct' : 'Runner operation failed',
          },
        })
      })
      expect(await client.getStatus(...runner.args)).toMatchObject(status)
    }
    await using restarted = await connect(home.path, { command: emptyDocker, launch: vi.fn(child) })
    expect(await client.getStatus(...restarted.args)).toMatchObject(status)
  },
)

test('restores a qualified profile and durably invalidates proof when the Engine changes', async () => {
  vi.useFakeTimers()
  try {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const { docker, expire, operations, state } = completingDocker()
    type Runner = Awaited<ReturnType<typeof connect>>
    const finish = (runner: Runner, changeId: string, state = 'finished') =>
      vi.waitFor(async () => {
        expect(await client.getChange(...runner.args, changeId)).toMatchObject({ body: { state } })
      })
    const prepare = { kind: 'install-profile', languageProfileId: 'typescript-r1' } as const
    const stale = { isolationVerifiedAt: null, profiles: [] }
    let installed: Awaited<ReturnType<typeof client.getStatus>>
    {
      await using runner = await connect(home.path, docker)
      expect(await client.putChange(...runner.args, id, prepare)).toMatchObject({
        status: ACCEPTED,
      })
      await expire()
      await expire()
      await finish(runner, id)
      installed = await client.getStatus(...runner.args)
      state.engine = ''
      expect(await client.getStatus(...runner.args)).toMatchObject(stale)
    }
    expect(installed.profiles.map(({ state }) => state)).toEqual(['ready'])
    expect(installed.profiles[0]?.languageProfileId).toBe('typescript-r1')
    operations.length = 0
    state.engine = '29.1.3'
    {
      await using runner = await connect(home.path, docker)
      expect(await client.getStatus(...runner.args)).toEqual(installed)
      expect(operations).toEqual([])
      await client.putChange(...runner.args, retry, prepare)
      await expire()
      await finish(runner, retry, 'failed')
      expect(await client.getStatus(...runner.args)).toEqual(installed)
      operations.length = 0
      state.engine = '29.2.0'
      const observed = await client.getStatus(...runner.args)
      expect(observed.docker.engineVersion).toBe('29.2.0')
      expect(observed).toMatchObject(stale)
    }
    state.engine = '29.1.3'
    await using runner = await connect(home.path, docker)
    expect(await client.getStatus(...runner.args)).toMatchObject(stale)
    const renew = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7e'
    const reply = await client.putChange(...runner.args, renew, { kind: 'verify' })
    expect(reply).toMatchObject({ status: ACCEPTED })
    await expire()
    await finish(runner, renew)
    const renewed = await client.getStatus(...runner.args)
    expect(renewed.isolationVerifiedAt).not.toBeNull()
    expect(renewed.profiles).toEqual(installed.profiles)
    expect(operations).toEqual(['boundary', 'resources', 'proof'])
    const remove = { kind: 'remove-profile', languageProfileId: 'typescript-r1' } as const
    const removal = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7f'
    expect(await client.putChange(...runner.args, removal, remove)).toMatchObject({
      status: ACCEPTED,
    })
    await finish(runner, removal)
    expect(await client.getStatus(...runner.args)).toMatchObject({ profiles: [] })
    state.failCleanup = true
    const interrupted = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7a'
    await client.putChange(...runner.args, interrupted, prepare)
    await expire()
    await finish(runner, interrupted, 'failed')
    const denied = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b79'
    expect(await client.putChange(...runner.args, denied, remove)).toMatchObject({
      status: ACCEPTED,
    })
    await finish(runner, denied, 'failed')
  } finally {
    vi.useRealTimers()
  }
})
