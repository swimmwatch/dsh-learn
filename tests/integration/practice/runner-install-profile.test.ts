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
  expect((await client.getStatus(...runner.args)).isolationVerifiedAt).toBeNull()
})

test.each(['failed', 'stopped'] as const)('reports boundary %s without proof', async (state) => {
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
  if (state === 'stopped') await client.stopChange(...runner.args, id)
  release.reject(new Error('Unconfirmed create'))
  const reason = state === 'failed' ? 'isolation:network' : null
  expect(await client.getChange(...runner.args, id, 1000)).toMatchObject({
    body: { state, step: null, reason, controlRuns: [] },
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

function proofDocker(resource: 'observed' | 'contrary', changed = false, hold = false) {
  const steps: string[] = []
  const control = Promise.withResolvers<undefined>()
  const removed = Promise.withResolvers<undefined>()
  const containerId = 'a'.repeat(64)
  const info = { version: '29.1.3' }
  type Check = {
    runId: string
    phase: string
    deadline: boolean
    control: boolean
    close?: () => void
  }
  let current: Check | undefined
  let finishedAt = 0
  const devices = { Privileged: false, Devices: 0, DeviceRequests: 0, DeviceCgroupRules: 0 }
  const commands: Record<string, (args: string[]) => string | Promise<string>> = {
    info: () => engine.replace('29.1.3', info.version),
    ls: () => (current ? `${containerId}\n` : ''),
    create(args) {
      const runId =
        args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
      const control = args.at(-4) === 'check'
      current = { runId, phase: 'created', deadline: args.at(-3) === 'sleep 16', control }
      return containerId
    },
    inspect() {
      if (!current) return ''
      return JSON.stringify({
        id: containerId,
        installationId: 'owner',
        runId: current.runId,
        status: current.phase,
        running: current.phase === 'running',
        oomKilled: false,
        exitCode: finishedAt ? 143 : 0,
        ipcMode: 'none',
        stopEvidence: current.deadline && [
          '/bin/sh',
          ['-c', 'sleep 16', 'proof', current.runId],
          new Date(finishedAt).toISOString(),
        ],
        privateIpc: true,
        foreignMount: false,
        deviceControls: devices,
        namespaceModes: [true, true, true, true, true],
      })
    },
    async stop() {
      if (!current?.close) throw new Error('No check container to stop')
      steps.push('stop')
      await new Promise<void>((resolve) => setTimeout(resolve, 5))
      finishedAt = Date.now()
      current.close()
      return ''
    },
    events() {
      const event = [containerId, 'owner', current?.runId, String(BigInt(finishedAt) * 1_000_000n)]
      return ['kill 15 ', 'die  143', 'stop  ']
        .map((facts) => JSON.stringify([...event, ...facts.split(' ')]))
        .join('\n')
    },
    rm() {
      steps.push('remove')
      if (current?.control) removed.resolve(undefined)
      current = undefined
      finishedAt = 0
      return ''
    },
  }
  const docker: Parameters<typeof connect>[1] = {
    command: async (args) => {
      const action = args[0] === 'container' ? args[1] : args[0]
      if (!action || !Object.hasOwn(commands, action)) throw new Error('Unexpected Docker command')
      return commands[action]?.(args) ?? ''
    },
    launch: (args) => {
      const child = childProcess()
      if (args[0] === 'image') {
        steps.push('pull')
        if (changed) info.version = '29.2.0'
        queueMicrotask(() => child.emit('close', 0))
        return child
      }
      expect(args).toEqual(['container', 'start', '--attach', '--interactive', containerId])
      const check = current
      if (!check) throw new Error('No check container to attach')
      check.phase = 'running'
      if (check.deadline) {
        steps.push('deadline')
        check.close = () => {
          child.stdout.end()
          child.stderr.end()
          check.phase = 'exited'
          child.emit('close', 143)
        }
        return child
      }
      if (check.control) {
        steps.push('control')
        const close = () => {
          child.stdout.end()
          child.stderr.end()
          check.phase = 'exited'
          child.emit('close', hold ? 143 : 0)
        }
        if (hold) check.close = close
        else child.stdin.resume().once('end', close)
        control.resolve(undefined)
        return child
      }
      const resources = steps.includes('boundary')
      steps.push(resources ? 'resources' : 'boundary')
      child.stdin.resume().once('end', () => {
        const boundary = `DSH_PROOF_V1 ${check.runId} observed non-root observed observed observed`
        const report = `${boundary} ${resource} observed observed observed observed denied denied`
        child.stdout.end(`\n${resources ? report.padEnd(2_047) : boundary}\n`)
        child.stderr.end(resources ? ' '.repeat(32_768) : '')
        check.phase = 'exited'
        child.emit('close', 0)
      })
      return child
    },
  }
  return { docker, steps, info, control, removed }
}

test.each([
  [false, 'isolation:memory', 'pull boundary remove resources remove'],
  [true, 'Runner operation failed', 'pull'],
] as const)(
  'does not continue invalidated proof (Engine changed: %s)',
  async (changed, reason, order) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const { docker, steps } = proofDocker('contrary', changed)
    await using runner = await connect(home.path, docker)
    await client.putChange(...runner.args, id, install)
    expect(await client.getChange(...runner.args, id, 1000)).toMatchObject({
      body: { state: 'failed', step: null, reason, controlRuns: [] },
    })
    expect((await client.getStatus(...runner.args)).isolationVerifiedAt).toBeNull()
    expect(steps.join(' ')).toBe(order)
  },
)

async function checkControl(stopped: boolean) {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const { docker, steps, info, control, removed } = proofDocker('observed', false, stopped)
  await using runner = await connect(home.path, docker)
  await client.putChange(...runner.args, id, install)
  expect((await client.getStatus(...runner.args)).isolationVerifiedAt).toBeNull()
  expect(await client.getChange(...runner.args, id, 20_000)).toMatchObject({
    body: { state: 'running', step: 'control-runs', controlRuns: [] },
  })
  if (stopped) {
    await control.promise
    await client.stopChange(...runner.args, id)
  }
  await removed.promise
  expect(await client.getChange(...runner.args, id, 1_000)).toMatchObject({
    body: {
      state: stopped ? 'stopped' : 'failed',
      step: null,
      reason: stopped ? null : 'control:correct',
      controlRuns: stopped
        ? []
        : [{ languageProfileId: install.languageProfileId, solution: 'correct', passed: false }],
    },
  })
  expect(steps.join(' ')).toBe(
    `pull boundary remove resources remove deadline stop remove control${stopped ? ' stop' : ''} remove`,
  )
  const status = await client.getStatus(...runner.args)
  expect(status.profiles).toEqual([])
  expect(status.isolationVerifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/u)
  expect(status.isolation).toEqual(
    'network user privileges filesystem docker-access time memory cpu processes disk files output report'
      .split(' ')
      .map((limit) => ({ limit, passed: true, detail: null })),
  )
  info.version = '29.2.0'
  expect((await client.getStatus(...runner.args)).isolationVerifiedAt).toBeNull()
  info.version = '29.1.3'
  return (await client.getStatus(...runner.args)).isolationVerifiedAt
}

test.each([false, true])(
  'proves before controls; stopped: %s',
  async (stopped) => {
    expect(await checkControl(stopped)).toBeNull()
  },
  25_000,
)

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
