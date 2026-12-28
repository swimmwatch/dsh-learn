import { EventEmitter } from 'node:events'
import { mkdtempDisposable } from 'node:fs/promises'
import { type IncomingMessage, request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough, Readable } from 'node:stream'
import { text } from 'node:stream/consumers'

import { expect, test, vi } from 'vitest'

import { startProfileRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/install-profile.ts'
import * as listener from '../../../packages/learn/src/host/practice/service/runner/listener-lifecycle.ts'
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
    {
      installationId: 'owner',
      serverVersion: 'test',
      host: { platform: 'linux', arch: 'x64' },
    },
    docker,
  )
  return Object.assign(server, { args: [socketPath, token] as const })
}

async function getRawChange(socketPath: string, token: string, changeId: string) {
  const options = {
    socketPath,
    method: 'GET',
    path: `/v1/changes/${changeId}?waitMs=1000`,
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(2_000),
  }
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    request(options, resolve).on('error', reject).end()
  })
  return { status: response.statusCode, body: await text(response) }
}

const disconnected =
  'failed to connect to the docker API at unix:///private/docker.sock; ' +
  'check if the path is correct and if the daemon is running: dial unix /private/docker.sock: ' +
  'connect: connection refused'
const missingPin = `failed to resolve reference "docker.io/${image}": docker.io/${image}: not found`
const outOfSpace = `failed to copy: write /private/content/ingest/${'0'.repeat(64)}/data: no space left on device`
const genericFailure = 'Runner operation failed'
const stdoutMarker = 'fixture-stdout-marker'
const stderrMarker = 'fixture-stderr-marker'
const OK = 200
const ACCEPTED = 202
const CONFLICT = 409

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
  ['1,023 stderr bytes', disconnected.padEnd(1022), 'docker-unavailable'],
  ['1,024 stderr bytes', disconnected.padEnd(1023), genericFailure],
  ['truncated diagnostic', disconnected.padEnd(2048), genericFailure],
  ['unknown diagnostic', `unreachable /private/file ${stderrMarker}`, genericFailure],
  ['signalled close', disconnected, genericFailure, null],
  ['negative exit status', disconnected, genericFailure, -2],
  ['unexpected positive exit status', disconnected, genericFailure, 2],
  ['process error', disconnected, genericFailure, 1, true],
  ['zero close after process error', disconnected, genericFailure, 0, true],
])(
  'returns only a safe late download result over IPC (%s)',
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
      status: ACCEPTED,
      body: running,
    })
    child.stdout.end(`${missingPin}\n${stdoutMarker}\n`)
    child.stderr.write(Buffer.from(diagnostic.slice(0, 40)))
    if (error) child.emit('error', new Error('Unconfirmed process exit'))
    child.stderr.end(Buffer.from(`${diagnostic.slice(40)}\n`))
    expect(await client.getChange(...runner.args, id)).toEqual({ status: OK, body: running })
    child.emit('close', code)
    const failed = { ...running, state: 'failed', step: null, reason }
    const raw = await getRawChange(...runner.args, id)
    expect(raw.status).toBe(OK)
    expect(raw.body).not.toContain(stdoutMarker)
    expect(raw.body).not.toContain(stderrMarker)
    expect(raw.body).not.toContain(runner.args[1])
    const rawRecord: unknown = JSON.parse(raw.body)
    expect(rawRecord).toStrictEqual(failed)
    expect(await client.getChange(...runner.args, id, 1000)).toEqual({
      status: OK,
      body: failed,
    })
    expect(commands.map(([command]) => command)).toEqual(['info'])
    expect(launches).toEqual([['image', 'pull', '--platform=linux/amd64', image]])
  },
)

test('pulls only the shipped digest and does not clean up image data when stopped', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const child = childProcess()
  const launched = Promise.withResolvers<{ args: string[]; signal: AbortSignal }>()
  const commands: string[][] = []
  await using runner = await connect(home.path, {
    command: (args) => {
      commands.push(args)
      return Promise.resolve(engine)
    },
    launch: (args, signal) => {
      launched.resolve({ args, signal })
      return child
    },
  })
  expect(await client.getStatus(...runner.args)).toMatchObject({
    docker: { available: true },
    profiles: [],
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
  expect(signal.aborted).toBe(true)
  child.stderr.end(`${disconnected}\n`)
  child.emit('error', new Error('Aborted pull'))
  expect(
    await client.putChange(...runner.args, '1208e443-f06d-499d-bf26-83f97059aa5d', install),
  ).toEqual({
    status: CONFLICT,
    body: { error: { code: 'change-in-progress', message: 'Runner request rejected' } },
  })
  child.emit('close', 1)
  expect(await client.getChange(...runner.args, id)).toMatchObject({
    body: { changeId: id, state: 'stopped', step: null, reason: null },
  })
  expect(commands.map(([command]) => command)).toEqual(['info', 'info', 'info'])
  expect((await client.getStatus(...runner.args)).profiles).toEqual([])
})

test.each([
  ['Windows Engine', engine.replace('linux', 'windows')],
  ['unsupported architecture', engine.replace('x86_64', 'arm64')],
  ['unavailable Engine', '{}'],
])('starts no controls after a pull if the Engine reports %s', async (_label, unsupported) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  let info = engine
  const pull = childProcess()
  const command = vi.fn<(args: string[]) => Promise<string>>(() => Promise.resolve(info))
  await using runner = await connect(home.path, { command, launch: () => pull })
  expect(await client.putChange(...runner.args, id, install)).toMatchObject({
    body: { state: 'running', step: 'downloading' },
  })
  info = unsupported
  pull.emit('close', 0)
  await vi.waitFor(async () => {
    expect(await client.getChange(...runner.args, id)).toMatchObject({
      body: { state: 'failed', reason: genericFailure, controlRuns: [] },
    })
  })
  expect(command.mock.calls).toEqual(
    Array.from({ length: 2 }, () => [['info', '--format', expect.any(String)]]),
  )
})

test.each(['failed', 'stopped'] as const)(
  'reports %s on an interrupted control create',
  async (state) => {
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
      body: { state: 'running', step: 'control-runs' },
    })
    const command = await creating.promise
    expect(command).toContain('--pull=never')
    expect(command).toContain(image)
    if (state === 'stopped') await client.stopChange(...runner.args, id)
    release.reject(new Error('Unconfirmed create'))
    const reason = state === 'failed' ? genericFailure : null
    expect(await client.getChange(...runner.args, id, 1000)).toMatchObject({
      body: { state, step: null, reason, controlRuns: [] },
    })
    const status = await client.getStatus(...runner.args)
    expect(status.profiles).toEqual([])
    expect(launches).toEqual([['image', 'pull', '--platform=linux/amd64', image]])
  },
)

type Observation = {
  raw?: object
  oom?: true
  exitCode?: number
  pause?: (release: () => void) => void
  time?: () => void
}

/**
 * Model one attached check at a time; stop evidence and child exit must describe the same run.
 * @param observations - Control outcomes consumed in container-create order.
 * @returns The Docker substitute with its operation trace and synthetic engine facts.
 */
function controlDocker(observations: Observation[]) {
  const steps: string[] = []
  const containerId = 'a'.repeat(64)
  const info = { version: '29.1.3', os: 'linux', architecture: 'x86_64' }
  type Check = {
    runId: string
    phase: string
    stopArgs?: string[]
    observation: Observation
    close?: () => void
  }
  let current: Check | undefined
  let finishedAt = 0
  function observeControl(check: Check, child: ReturnType<typeof childProcess>, close: () => void) {
    const { observation } = check
    if (observation.time || observation.pause) check.close = close
    child.stdin.resume().once('end', () => {
      if (observation.time) observation.time()
      else if (observation.pause) observation.pause(close)
      else close()
    })
  }
  const commands: Record<string, (args: string[]) => string | Promise<string>> = {
    info: () =>
      JSON.stringify({
        OSType: info.os,
        Architecture: info.architecture,
        ServerVersion: info.version,
      }),
    ls: () => (current ? `${containerId}\n` : ''),
    create(args) {
      const runId =
        args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
      const purpose = args.at(-4)
      const timeControl = purpose === `profile-time:${runId}`
      expect(purpose).toBe(timeControl ? `profile-time:${runId}` : 'check')
      const observation = observations.shift()
      if (!observation) throw new Error('Unexpected control create')
      steps.push('create')
      current = { runId, phase: 'created', observation }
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
        oomKilled: current.observation.oom ?? false,
        exitCode: finishedAt ? 143 : (current.observation.exitCode ?? 0),
        stopEvidence: ['/bin/sh', current.stopArgs, new Date(finishedAt).toISOString()],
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
    /**
     * Drive normal control completion from stdin end; pulls have no request body.
     * @param args - Launch arguments identifying a pull or the attached synthetic check.
     * @returns The simulated child whose streams and close event drive the caller's result.
     */
    launch: (args) => {
      const child = childProcess()
      if (args[0] === 'image') {
        steps.push('pull')
        queueMicrotask(() => {
          child.stdout.end('Pull progress\n')
          child.stderr.end(`${outOfSpace}\n`)
          child.emit('close', 0)
        })
        return child
      }
      expect(args).toEqual(['container', 'start', '--attach', '--interactive', containerId])
      const check = current
      if (!check) throw new Error('No check container to attach')
      check.phase = 'running'
      steps.push('control')
      const { observation } = check
      const close = () => {
        child.stdout.end(observation.raw ? `\n${JSON.stringify(observation.raw)}` : '')
        child.stderr.end()
        check.phase = 'exited'
        child.emit('close', finishedAt ? 143 : (observation.exitCode ?? 0))
      }
      observeControl(check, child, close)
      return child
    },
  }
  return { docker, steps, info }
}

test.each([false, true])(
  'starts controls directly after the pull; stopped: %s',
  async (stopped) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const control = Promise.withResolvers<() => void>()
    const { docker, steps } = controlDocker([{ pause: control.resolve }])
    await using runner = await connect(home.path, docker)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({
      body: { state: 'running', step: 'downloading', controlRuns: [] },
    })
    const release = await control.promise
    expect(await client.getChange(...runner.args, id)).toMatchObject({
      body: { state: 'running', step: 'control-runs', controlRuns: [] },
    })
    if (stopped) await client.stopChange(...runner.args, id)
    else release()
    await vi.waitFor(async () => {
      expect(await client.getChange(...runner.args, id)).toMatchObject({
        body: {
          state: stopped ? 'stopped' : 'failed',
          step: null,
          reason: stopped ? null : 'control:correct',
          controlRuns: stopped
            ? []
            : [
                {
                  languageProfileId: install.languageProfileId,
                  solution: 'correct',
                  passed: false,
                },
              ],
        },
      })
    })
    const status = await client.getStatus(...runner.args)
    expect(status.profiles.map(({ reason }) => reason)).toEqual(stopped ? [] : ['control:correct'])
    await vi.waitFor(() => {
      expect(steps.join(' ')).toBe(`pull create control${stopped ? ' stop' : ''} remove`)
    })
  },
)

const controlNames = 'correct wrong compile-error runtime-error time-limit memory-limit'.split(' ')
const runs = (languageProfileId: string, rejected?: string) =>
  controlNames.map((solution) => ({ languageProfileId, solution, passed: solution !== rejected }))
const testReport = (version: number, status: 'pass' | 'fail', message?: string) => ({
  version,
  status,
  tests: [{ name: 'probe', status, message }],
})

/**
 * Deliver the deadline as a distinct observation instead of encoding a timeout in a runner
 * report, so the final control can exercise a separately supplied outcome.
 * @param ts - Choose the TypeScript or Python report vocabulary for this control sequence.
 * @param last - Caller-controlled final observation after the canned cases.
 * @returns Ordered observations and the deadline resolved by the timeout case.
 */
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
    const { docker, steps } = controlDocker(observations)
    await using runner = await connect(home.path, docker)
    await client.putChange(...runner.args, id, install)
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
    expect(steps.filter((step) => step === 'stop')).toHaveLength(0)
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
    const { docker, info, steps } = controlDocker([...first.observations, ...second.observations])
    await using runner = await connect(home.path, docker)
    await client.putChange(...runner.args, id, ts)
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
    expect(ready?.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/u)
    expect(steps).toEqual([
      'pull',
      ...controlNames.flatMap((name) => [
        'create',
        'control',
        ...(name === 'time-limit' ? ['stop'] : []),
        'remove',
      ]),
    ])
    const before = await client.getStatus(...runner.args)
    const completedSteps = [...steps]
    info.version = '29.2.0'
    expect(await client.getStatus(...runner.args)).toEqual({
      ...before,
      docker: { available: true, engineVersion: '29.2.0', reason: null },
      changeId: null,
    })
    expect(steps).toEqual(completedSteps)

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
  } finally {
    vi.useRealTimers()
  }
})

test.each([
  ['{}', install, 503, 'docker-unavailable'],
  [engine.replace('29.1.3', ''), install, 503, 'docker-unavailable'],
  [engine.replace('x86_64', 'arm64'), install, 404, 'profile-not-found'],
  [engine, { ...install, languageProfileId: 'unknown' }, 404, 'profile-not-found'],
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

test.each([
  ['empty', []],
  ['overlength', ['x'.repeat(44)]],
] as const)('rejects %s inherited handoff before binding or invoking Docker', async (_, chunks) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const handoff = Readable.from(chunks)
  const unexpected = () => {
    throw new Error('Unexpected Docker invocation')
  }
  const command = vi.fn(unexpected)
  const launch = vi.fn(unexpected)
  using bind = vi
    .spyOn(listener, 'bindRunnerListener')
    .mockRejectedValue(new Error('Unexpected runner listener bind'))

  await expect(
    startProfileRunnerServer(
      home.path,
      handoff,
      { installationId: 'owner', serverVersion: 'test' },
      { command, launch },
    ),
  ).rejects.toThrow(/^Invalid runner token handoff$/u)
  expect(handoff.destroyed).toBe(true)
  expect(bind).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  expect(launch).not.toHaveBeenCalled()
})
