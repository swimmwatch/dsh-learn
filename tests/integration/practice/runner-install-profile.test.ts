import { EventEmitter } from 'node:events'
import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough, Readable } from 'node:stream'

import { expect, test } from 'vitest'

import { startProfileRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/install-profile.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const id = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c'
const install = { kind: 'install-profile', languageProfileId: 'python-3.13-r1' } as const
const image =
  'exercism/python-test-runner@sha256:' +
  '609b6d4d19a0d586dfaeaab3bc5053978' +
  '3b6dd5b41ba8b7e8c7e06ce56bb69f5'
const engine = JSON.stringify({ OSType: 'linux', Architecture: 'x86_64', ServerVersion: '29.1.3' })
const childProcess = () =>
  Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
  })

async function connect(home: string, docker: Parameters<typeof startProfileRunnerServer>[3]) {
  const token = Buffer.alloc(32, 4).toString('base64url')
  const { server, socketPath } = await startProfileRunnerServer(
    home,
    Readable.from([token]),
    { installationId: 'owner', serverVersion: 'test', host: { platform: 'linux', arch: 'x64' } },
    docker,
  )
  return Object.assign(server, { args: [socketPath, token] as const })
}

test('pulls only the shipped digest and does not clean up image data when stopped', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const launched = Promise.withResolvers<{ args: string[]; signal: AbortSignal }>()
  const commands: string[][] = []
  await using runner = await connect(home.path, {
    command: (args) => {
      commands.push(args)
      return Promise.resolve(engine)
    },
    launch: (args, signal) => {
      const child = childProcess()
      signal.addEventListener('abort', () => child.emit('close', null), { once: true })
      launched.resolve({ args, signal })
      return child
    },
  })
  expect(await client.getStatus(...runner.args)).toMatchObject({
    docker: { available: true },
    profiles: [],
    isolationVerifiedAt: null,
  })
  expect(await client.putChange(...runner.args, id, install)).toMatchObject({
    status: 202,
    body: { state: 'running', step: 'downloading' },
  })
  const { args, signal } = await launched.promise
  expect(args).toEqual(['image', 'pull', '--platform=linux/amd64', image])
  expect(await client.stopChange(...runner.args, id)).toMatchObject({
    body: { state: 'stopped', step: null },
  })
  expect(signal.aborted).toBe(true)
  expect(commands.map(([command]) => command)).toEqual(['info', 'info'])
})

test('names missing first-image evidence and stops before controls or another pull', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const creating = Promise.withResolvers<string[]>()
  const release = Promise.withResolvers<string>()
  const launches: string[][] = []
  await using runner = await connect(home.path, {
    command: (args) => {
      if (args[0] === 'info') return Promise.resolve(engine)
      if (args[0] === 'create') {
        creating.resolve(args)
        return release.promise
      }
      return Promise.resolve('')
    },
    launch: (args) => {
      launches.push(args)
      const child = childProcess()
      queueMicrotask(() => child.emit('close', 0))
      return child
    },
  })
  await client.putChange(...runner.args, id, install)
  expect(await client.getChange(...runner.args, id, 100)).toMatchObject({
    body: { state: 'running', step: 'verifying-isolation' },
  })
  const command = await creating.promise
  expect(command).toContain('--pull=never')
  expect(command).toContain(image)
  release.reject(new Error('Unconfirmed create'))
  expect(await client.getChange(...runner.args, id, 1000)).toMatchObject({
    body: { state: 'failed', step: null, reason: 'isolation:network', controlRuns: [] },
  })
  const status = await client.getStatus(...runner.args)
  expect(status.profiles).toEqual([])
  expect(status.isolationVerifiedAt).toBeNull()
  expect(status.isolation.map(({ limit }) => limit).join(' ')).toBe(
    'network user privileges filesystem docker-access time memory cpu processes disk files output report',
  )
  expect(status.isolation.every(({ passed }) => !passed)).toBe(true)
  expect(launches).toEqual([['image', 'pull', '--platform=linux/amd64', image]])
})

test.each([
  ['{}', install, 503, 'docker-unavailable'],
  [engine.replace('29.1.3', ''), install, 503, 'docker-unavailable'],
  [engine.replace('x86_64', 'arm64'), install, 404, 'profile-not-found'],
  [engine, { ...install, languageProfileId: 'unknown' }, 404, 'profile-not-found'],
  [engine, { kind: 'verify' } as const, 404, 'profile-not-found'],
] as const)(
  'rejects unsupported preparation %j %j without pulling',
  async (info, req, status, code) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    await using runner = await connect(home.path, {
      command: () => Promise.resolve(info),
      launch: () => {
        throw new Error('Unexpected image pull')
      },
    })
    expect(await client.putChange(...runner.args, id, req)).toMatchObject({
      status,
      body: { error: { code } },
    })
  },
)

test('requires a valid inherited token before opening the profile server', async () => {
  await expect(
    startProfileRunnerServer(tmpdir(), Readable.from([]), {
      installationId: 'owner',
      serverVersion: 'test',
    }),
  ).rejects.toThrow()
})
