import { EventEmitter } from 'node:events'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough, Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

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

async function connect(
  home: string,
  docker: Parameters<typeof startProfileRunnerServer>[3],
  durable = false,
) {
  const token = Buffer.alloc(32, 4).toString('base64url')
  const { server, socketPath } = await startProfileRunnerServer(
    home,
    Readable.from([token]),
    {
      installationId: 'owner',
      serverVersion: 'test',
      host: { platform: 'linux', arch: 'x64' },
      ...(durable && { exclusivePrivateHome: home }),
    },
    docker,
  )
  return Object.assign(server, { args: [socketPath, token] as const })
}

const disconnected =
  'failed to connect to the docker API at unix:///private/docker.sock; ' +
  'check if the path is correct and if the daemon is running: dial unix /private/docker.sock: ' +
  'connect: connection refused'
const missingPin = `failed to resolve reference "docker.io/${image}": docker.io/${image}: not found`
const outOfSpace = `failed to copy: write /private/content/ingest/${'0'.repeat(64)}/data: no space left on device`
const genericFailure = 'Runner operation failed'

test.each([
  ['Engine disconnected', disconnected, 'docker-unavailable'],
  ['pinned digest missing', missingPin, 'pinned-digest-not-found'],
  [
    'pinned digest missing before progress',
    `Error response from daemon: ${missingPin}`,
    'pinned-digest-not-found',
  ],
  ['local content store exhausted', outOfSpace, 'no-space'],
  ['different digest', missingPin.replaceAll('609b6d4d', '509b6d4d'), genericFailure],
  [
    'remote copy failure',
    'failed to copy: remote response: no space left on device',
    genericFailure,
  ],
  ['conflicting diagnostics', `${disconnected}\n${outOfSpace}`, genericFailure],
  ['truncated diagnostic', disconnected.padEnd(2048), genericFailure],
  ['unknown diagnostic', 'unreachable /private/file fake-token', genericFailure],
  ['signalled close', disconnected, genericFailure, null],
  ['negative exit status', disconnected, genericFailure, -2],
  ['process error', disconnected, genericFailure, 1, true],
])(
  'preserves late download result (%s)',
  async (_, diagnostic, reason, code = 1, error = false) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const child = childProcess()
    const commands: string[][] = []
    const launches: string[][] = []
    await using runner = await connect(home.path, {
      command: (args) => {
        commands.push(args)
        return Promise.resolve(engine)
      },
      launch: (args) => {
        launches.push(args)
        return child
      },
    })
    const running = {
      changeId: id,
      request: install,
      state: 'running',
      step: 'downloading',
      reason: null,
      controlRuns: [],
    }
    expect(await client.putChange(...runner.args, id, install)).toEqual({
      status: 202,
      body: running,
    })
    child.stderr.write(diagnostic.slice(0, 40))
    if (error) child.emit('error', new Error('Unconfirmed process exit'))
    child.stderr.end(`${diagnostic.slice(40)}\n`)
    child.emit('close', code)
    expect(await client.getChange(...runner.args, id, 1000)).toEqual({
      status: 200,
      body: { ...running, state: 'failed', step: null, reason },
    })
    expect(commands.map(([command]) => command)).toEqual(['info'])
    expect(launches).toEqual([['image', 'pull', '--platform=linux/amd64', image]])
  },
)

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
      signal.addEventListener(
        'abort',
        () => {
          child.stderr.end(`${disconnected}\n`)
          child.emit('error', new Error('Aborted pull'))
          child.emit('close', 1)
        },
        { once: true },
      )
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
    body: { changeId: id, state: 'stopped', step: null, reason: null },
  })
  expect(await client.getChange(...runner.args, id)).toMatchObject({
    body: { changeId: id, state: 'stopped', step: null, reason: null },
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

type Observation = {
  raw?: object
  oom?: true
  exitCode?: number
  pause?: (release: () => void) => void
  time?: () => void
}

function proofDocker(
  resource: 'observed' | 'contrary',
  changed = false,
  hold = false,
  observations: Observation[] = [],
) {
  const steps: string[] = []
  const control = Promise.withResolvers<undefined>()
  const removed = Promise.withResolvers<undefined>()
  const proofDeadline = Promise.withResolvers<undefined>()
  const containerId = 'a'.repeat(64)
  const info = { version: '29.1.3', resource }
  let boundaryInChange = false
  type Check = {
    runId: string
    phase: string
    deadline: string | undefined
    stopArgs?: string[]
    control: boolean
    observation?: Observation | undefined
    close?: () => void
  }
  let current: Check | undefined
  let finishedAt = 0
  let reportBytes = 2_048
  function observeControl(check: Check, child: ReturnType<typeof childProcess>, close: () => void) {
    const { observation } = check
    if (observation?.time || observation?.pause) check.close = close
    child.stdin.resume().once('end', () => {
      if (observation?.time) observation.time()
      else if (observation?.pause) observation.pause(close)
      else close()
    })
  }
  const devices = { Privileged: false, Devices: 0, DeviceRequests: 0, DeviceCgroupRules: 0 }
  const commands: Record<string, (args: string[]) => string | Promise<string>> = {
    info: () => engine.replace('29.1.3', info.version),
    ls: () => (current ? `${containerId}\n` : ''),
    create(args) {
      const runId =
        args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
      const purpose = args.at(-4)
      const timeControl = purpose === `profile-time:${runId}`
      const control = purpose === 'check' || timeControl
      const command = args.at(-3)
      const deadline = command && /^sleep \d+$/u.test(command) ? command : undefined
      current = { runId, phase: 'created', deadline, control }
      if (timeControl) current.stopArgs = ['-c', ...args.slice(-5)]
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
        oomKilled: current.observation?.oom ?? false,
        exitCode: finishedAt ? 143 : (current.observation?.exitCode ?? 0),
        ipcMode: 'none',
        stopEvidence: [
          '/bin/sh',
          current.deadline ? ['-c', current.deadline, 'proof', current.runId] : current.stopArgs,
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
        boundaryInChange = false
        reportBytes = args.at(-1)?.startsWith('exercism/typescript-test-runner@') ? 8_192 : 2_048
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
        child.stdin.resume().once('end', proofDeadline.resolve)
        return child
      }
      if (check.control) {
        steps.push('control')
        const observation = observations.shift()
        check.observation = observation
        const close = () => {
          child.stdout.end(observation?.raw ? `\n${JSON.stringify(observation.raw)}` : '')
          child.stderr.end()
          check.phase = 'exited'
          child.emit('close', hold || observation?.time ? 143 : (observation?.exitCode ?? 0))
        }
        if (hold) check.close = close
        else observeControl(check, child, close)
        control.resolve(undefined)
        return child
      }
      const resources = boundaryInChange
      boundaryInChange = true
      steps.push(resources ? 'resources' : 'boundary')
      child.stdin.resume().once('end', () => {
        const boundary = `DSH_PROOF_V1 ${check.runId} observed non-root observed observed observed`
        const report = `${boundary} ${info.resource} observed observed observed observed denied denied`
        child.stdout.end(`\n${resources ? report.padEnd(reportBytes - 1) : boundary}\n`)
        child.stderr.end(resources ? ' '.repeat(32_768) : '')
        check.phase = 'exited'
        child.emit('close', 0)
      })
      return child
    },
  }
  return { docker, steps, info, control, removed, proofDeadline }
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

test.each([false, true])(
  'blocks a different image after named first-proof failure (restart: %s)',
  async (restart) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const { docker, steps, info } = proofDocker('contrary', false)
    const fail = async (
      runner: Awaited<ReturnType<typeof connect>>,
      changeId: string,
      request: typeof install | { kind: 'install-profile'; languageProfileId: 'typescript-r1' },
    ) => {
      await client.putChange(...runner.args, changeId, request)
      expect(await client.getChange(...runner.args, changeId, 1_000)).toMatchObject({
        body: { state: 'failed', reason: 'isolation:memory', controlRuns: [] },
      })
    }
    const retry = async (runner: Awaited<ReturnType<typeof connect>>) => {
      const other = { ...install, languageProfileId: 'typescript-r1' } as const
      await fail(runner, 'c5935b4d-b752-4fa2-b872-610b5c2e45bb', other)
      expect(steps).toEqual(['pull', 'boundary', 'remove', 'resources', 'remove'])
      await fail(runner, 'c5935b4d-b752-4fa2-b872-610b5c2e45bc', install)
      expect(steps.filter((step) => step === 'boundary')).toHaveLength(2)
      info.version = '29.2.0'
      await fail(runner, 'c5935b4d-b752-4fa2-b872-610b5c2e45bd', other)
      expect(steps.filter((step) => step === 'pull')).toHaveLength(3)
      expect((await client.getStatus(...runner.args)).isolationVerifiedAt).toBeNull()
    }
    if (restart) {
      {
        await using first = await connect(home.path, docker, true)
        await fail(first, id, install)
      }
      await using restored = await connect(home.path, docker, true)
      await retry(restored)
    } else {
      await using first = await connect(home.path, docker)
      await fail(first, id, install)
      await retry(first)
    }
  },
)

const storedFailure = {
  languageProfileId: 'python-3.13-r1',
  imageDigest: image.split('@')[1],
  architecture: 'amd64',
  engineVersion: '29.1.3',
  reason: 'isolation:memory',
}
test.each([
  ['wrong shape', { ...storedFailure, extra: true }],
  ['unknown pin', { ...storedFailure, imageDigest: 'sha256:unknown' }],
  ['unknown ID', { ...storedFailure, languageProfileId: 'typescript-r1' }],
  ['wrong architecture', { ...storedFailure, architecture: 'arm64' }],
  ['unknown Engine', { ...storedFailure, engineVersion: 'unavailable' }],
  ['unproven failure', { ...storedFailure, reason: 'isolation:unknown' }],
])('preserves unreadable first-proof state: %s', async (_label, firstProofFailure) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const file = join(home.path, 'change-state.json')
  const bytes = JSON.stringify({
    version: 1,
    installationId: 'owner',
    changes: [],
    profiles: [],
    proof: null,
    firstProofFailure,
  })
  await writeFile(file, bytes)
  const { docker, steps } = proofDocker('contrary', false)
  const listen = async () => {
    await using runner = await connect(home.path, docker, true)
    return runner.listening
  }
  await expect(listen()).rejects.toThrow('Runner state could not be loaded')
  expect(await readFile(file, 'utf8')).toBe(bytes)
  expect(steps).toEqual([])
})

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
  expect(status.profiles.map(({ reason }) => reason)).toEqual(stopped ? [] : ['control:correct'])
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

const controlNames = 'correct wrong compile-error runtime-error time-limit memory-limit'.split(' ')
const runs = (languageProfileId: string, rejected?: string) =>
  controlNames.map((solution) => ({ languageProfileId, solution, passed: solution !== rejected }))
const testReport = (version: number, status: 'pass' | 'fail', message?: string) => ({
  version,
  status,
  tests: [{ name: 'probe', status, message }],
})

function controlObservations(ts: boolean, last: Observation) {
  const deadline = Promise.withResolvers<undefined>()
  const version = ts ? 2 : 3
  const observations: Observation[] = [
    { raw: testReport(version, 'pass') },
    { raw: testReport(version, 'fail', ts ? 'Error: expect(value)' : 'AssertionError: mismatch') },
    {
      raw: {
        version: ts ? 1 : 3,
        status: 'error',
        message: ts
          ? 'probe.ts(2,3): error TS1002: Invalid syntax'
          : 'File ".solution.probe.py", line 1\nSyntaxError: invalid syntax',
      },
    },
    { raw: testReport(version, 'fail', 'TypeError: unexpected value') },
    {
      time: () => {
        deadline.resolve(undefined)
      },
    },
    last,
  ]
  return { observations, deadline }
}

test('rejects a late natural exit as evidence for the ordinary time control', async () => {
  vi.useFakeTimers()
  const now = vi.spyOn(performance, 'now').mockReturnValue(0)
  try {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const naturalExit = Promise.withResolvers<() => void>()
    const { observations } = controlObservations(false, { oom: true, exitCode: 137 })
    observations[4] = { pause: naturalExit.resolve, raw: testReport(3, 'pass') }
    const { docker, steps, proofDeadline } = proofDocker('observed', false, false, observations)
    await using runner = await connect(home.path, docker)
    await client.putChange(...runner.args, id, install)
    await proofDeadline.promise
    await vi.advanceTimersByTimeAsync(15_010)
    const close = await naturalExit.promise
    await vi.advanceTimersByTimeAsync(30)
    now.mockReturnValue(15_001)
    close()
    await vi.advanceTimersByTimeAsync(30)
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject({
        body: {
          state: 'failed',
          reason: 'control:time-limit',
          controlRuns: runs('python-3.13-r1', 'time-limit').slice(0, 5),
        },
      })
    })
    expect(steps.filter((step) => step === 'stop')).toHaveLength(1)
  } finally {
    now.mockRestore()
    vi.useRealTimers()
  }
})

test('qualifies only the selected profile after six observations and rejects a language memory error', async () => {
  vi.useFakeTimers()
  try {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const ts = { ...install, languageProfileId: 'typescript-r1' }
    const last = Promise.withResolvers<() => void>()
    const first = controlObservations(true, {
      oom: true,
      raw: testReport(2, 'pass'),
      exitCode: 137,
      pause: last.resolve,
    })
    const second = controlObservations(false, {
      raw: testReport(3, 'fail', 'MemoryError: allocation failed'),
      exitCode: 137,
    })
    const { docker, info, proofDeadline, steps } = proofDocker('observed', false, false, [
      ...first.observations,
      ...second.observations,
    ])
    await using runner = await connect(home.path, docker)
    await client.putChange(...runner.args, id, ts)
    await proofDeadline.promise
    await vi.advanceTimersByTimeAsync(40_010)
    await first.deadline.promise
    await vi.advanceTimersByTimeAsync(40_010)
    const release = await last.promise
    expect((await client.getStatus(...runner.args)).profiles).toEqual([])
    release()
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject({
        body: {
          state: 'finished',
          controlRuns: runs('typescript-r1'),
        },
      })
    })
    const [ready] = (await client.getStatus(...runner.args)).profiles
    expect(ready).toMatchObject({
      languageProfileId: 'typescript-r1',
      state: 'ready',
      reason: null,
    })

    const secondId = 'c5935b4d-b752-4fa2-b872-610b5c2e45bb'
    await client.putChange(...runner.args, secondId, install)
    await second.deadline.promise
    await vi.advanceTimersByTimeAsync(15_010)
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, secondId)).toMatchObject({
        body: {
          state: 'failed',
          reason: 'control:memory-limit',
          controlRuns: runs('python-3.13-r1', 'memory-limit'),
        },
      })
    })
    expect((await client.getStatus(...runner.args)).profiles).toEqual([
      ready,
      expect.objectContaining({
        languageProfileId: 'python-3.13-r1',
        state: 'error',
        reason: 'control:memory-limit',
      }),
    ])
    expect(steps.filter((step) => step === 'boundary')).toHaveLength(1)
    info.version = '29.2.0'
    info.resource = 'contrary'
    const invalidated = await client.getStatus(...runner.args)
    expect(invalidated.profiles).toEqual([])

    const thirdId = 'c5935b4d-b752-4fa2-b872-610b5c2e45bc'
    await client.putChange(...runner.args, thirdId, install)
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, thirdId)).toMatchObject({
        body: { state: 'failed', reason: 'isolation:memory', controlRuns: [] },
      })
    })
    expect(steps.slice(-5)).toEqual(['pull', 'boundary', 'remove', 'resources', 'remove'])
    expect((await client.getStatus(...runner.args)).profiles).toEqual([])
  } finally {
    vi.useRealTimers()
  }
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
