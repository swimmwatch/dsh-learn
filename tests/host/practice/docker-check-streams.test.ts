import { EventEmitter, once } from 'node:events'
import { PassThrough } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import { dockerCheckStart } from '../../../packages/learn/src/host/practice/service/runner/docker-check-streams.ts'

const owned = {
  kind: 'container',
  id: 'a'.repeat(64),
  installationId: 'owner',
  runId: 'run',
} as const
const observation = (status: string, extra = {}) =>
  JSON.stringify({
    ...owned,
    status,
    running: status === 'running',
    oomKilled: false,
    exitCode: 0,
    ...extra,
  })
const processStreams = () =>
  Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
  })
const checkIO = () => ({
  stdin: [Buffer.from('tar')],
  stdout: vi.fn(),
  stderr: vi.fn(),
  exited: vi.fn(),
})

test('starts the exact owned check with native attach, and confirms exit before late drain', async () => {
  const child = processStreams()
  const command = vi
    .fn<(args: string[]) => Promise<string>>()
    .mockResolvedValueOnce(observation('created'))
    .mockResolvedValueOnce(observation('running'))
    .mockResolvedValue(observation('exited', { exitCode: 3 }))
  const launch = vi.fn(() => child)
  const started = vi.fn()
  const io = checkIO()
  const received = once(child.stdin, 'data')
  const run = dockerCheckStart(command, launch)(owned, started, io)
  expect(await received).toEqual([Buffer.from('tar')])
  expect(command.mock.calls[0]?.[0].at(-1)).toBe(owned.id)
  expect(launch).toHaveBeenCalledExactlyOnceWith(
    ['container', 'start', '--attach', '--interactive', owned.id],
    expect.any(AbortSignal),
  )
  expect(command).toHaveBeenCalledBefore(launch)
  await vi.waitFor(() => {
    expect(io.exited).toHaveBeenCalledTimes(1)
  })
  expect(started).toHaveBeenCalledTimes(1)
  expect(started).toHaveBeenCalledBefore(io.exited)
  child.stdout.end('\nreport')
  child.stderr.end('diagnostics')
  child.emit('close', 3)
  await expect(run).resolves.toEqual({ oomKilled: false, exitCode: 3 })
  expect(io.stdout).toHaveBeenCalledExactlyOnceWith(Buffer.from('\nreport'))
  expect(io.stderr).toHaveBeenCalledExactlyOnceWith(Buffer.from('diagnostics'))
})

const commandScript = () => vi.fn<(args: string[]) => Promise<string>>()
const deniedOwners = [
  '\n',
  observation('created', { id: 'b'.repeat(64) }),
  observation('created', { installationId: null }),
  observation('created', { runId: 'other' }),
  observation('running'),
]
test.each(deniedOwners)(
  'does not attach or start without exact created ownership: %s',
  async (raw) => {
    const command = commandScript().mockResolvedValue(raw)
    const launch = vi.fn(processStreams)
    const started = vi.fn()
    await expect(dockerCheckStart(command, launch)(owned, started, checkIO())).rejects.toThrow()
    expect(launch).not.toHaveBeenCalled()
    expect(started).not.toHaveBeenCalled()
  },
)

test('does not equate attached CLI success with actual start or exit', async () => {
  const child = processStreams()
  const launch = vi.fn(() => child)
  const command = commandScript().mockResolvedValue(observation('created'))
  const io = checkIO()
  const started = vi.fn()
  child.stdin.resume()
  const run = dockerCheckStart(command, launch)(owned, started, io)
  const rejected = run.catch((error: unknown) => error)
  await vi.waitFor(() => {
    expect(launch).toHaveBeenCalledTimes(1)
  })
  child.stdout.end('\nreport')
  child.stderr.end()
  child.emit('close', 0)
  expect(await rejected).toEqual(new Error('Unconfirmed Docker check lifecycle'))
  expect(started).not.toHaveBeenCalled()
  expect(io.exited).not.toHaveBeenCalled()
})
test.each(['process', 'stdin', 'stdout', 'stderr'] as const)(
  'fails closed on an observable %s error without confirming lifecycle',
  async (source) => {
    const child = processStreams()
    const command = commandScript().mockResolvedValue(observation('created'))
    const launch = vi.fn(() => child)
    const io = { ...checkIO(), stdin: [Buffer.alloc(1_048_576)] }
    const started = vi.fn()
    const failure = new Error('Lost local attachment')
    const run = dockerCheckStart(command, launch)(owned, started, io)
    const rejected = run.catch((error: unknown) => error)
    await vi.waitFor(() => {
      expect(launch).toHaveBeenCalledTimes(1)
    })
    if (source === 'process') child.emit('error', failure)
    else child[source].destroy(failure)
    expect(await rejected).toEqual(failure)
    expect(started).not.toHaveBeenCalled()
    expect(io.exited).not.toHaveBeenCalled()
  },
)

test.each([
  { final: '\n', code: 0 },
  { final: observation('exited', { installationId: 'other' }), code: 0 },
  { final: observation('exited'), code: null },
  { final: observation('exited', { exitCode: 125 }), code: 125 },
])('rejects incomplete or inconsistent terminal confirmation: %j', async ({ final, code }) => {
  const child = processStreams()
  const command = commandScript()
    .mockResolvedValueOnce(observation('created'))
    .mockResolvedValueOnce(observation('exited'))
    .mockResolvedValue(final)
  const io = checkIO()
  const started = vi.fn()
  child.stdin.resume()
  const run = dockerCheckStart(command, () => child)(owned, started, io)
  const rejected = run.catch((error: unknown) => error)
  await vi.waitFor(() => {
    expect(io.exited).toHaveBeenCalledTimes(1)
  })
  child.stdout.end()
  child.stderr.end()
  child.emit('close', code)
  expect(await rejected).toEqual(new Error('Unconfirmed final Docker check state'))
  expect(started).toHaveBeenCalledTimes(1)
})

const pythonRequest = {
  language: 'python',
  runId: owned.runId,
  exerciseSlug: 'probe',
  solutionPath: 'probe.py',
  files: [{ path: 'probe.py', contentBase64: 'cGFzcwo=' }],
} as const
const runnerWith = (startCheck: ReturnType<typeof dockerCheckStart>) =>
  checkRunner(
    {
      create: () => Promise.resolve(owned.id),
      startCheck,
      inspect: () => Promise.resolve({ ...owned, dockerExposure: { ipcNamespaceIsolated: true } }),
      stop: async () => {},
      remove: async () => {},
    },
    owned.installationId,
  )

const resourceReport =
  '\nDSH_PROOF_V1 run observed non-root observed observed observed observed observed observed observed observed denied denied\n'

test('sends one fixture authorization only after exact running IPC observation', async () => {
  const child = processStreams()
  const running = Promise.withResolvers<string>()
  const command = commandScript()
    .mockResolvedValueOnce(observation('created', { ipcMode: 'none' }))
    .mockReturnValueOnce(running.promise)
    .mockResolvedValue(observation('exited'))
  const runner = runnerWith(dockerCheckStart(command, () => child))
  const received: Buffer[] = []
  child.stdin.on('data', (chunk: Buffer) => received.push(chunk))
  const inputEnd = once(child.stdin, 'end')
  const run = runner.runProof('python', owned.runId, 'resources')
  await vi.waitFor(() => {
    expect(command).toHaveBeenCalledTimes(2)
  })
  expect(command.mock.calls[1]?.[0]).toEqual([
    'container',
    'inspect',
    '--format',
    expect.stringContaining('{{json .HostConfig.IpcMode}}'),
    owned.id,
  ])
  const beforeConfirmation = Buffer.concat(received)
  running.resolve(observation('running', { ipcMode: 'none' }))
  await inputEnd
  child.stdout.end(resourceReport)
  child.stderr.end()
  child.emit('close', 0)
  const { evidence } = await run
  expect(beforeConfirmation).toHaveLength(0)
  expect(Buffer.concat(received).toString()).toBe('1\n')
  expect(evidence.filter(({ passed }) => passed).map(({ limit }) => limit)).toEqual([
    'memory',
    'cpu',
    'processes',
    'disk',
    'files',
  ])
})

test.each([
  observation('running'),
  observation('running', { ipcMode: 'host' }),
  observation('running', { ipcMode: 'container:other' }),
  observation('running', { ipcMode: 'shareable' }),
  observation('exited', { ipcMode: 'none' }),
])('does not send the fixture token or credit unconfirmed IPC: %s', async (state) => {
  const child = processStreams()
  const command = commandScript()
    .mockResolvedValueOnce(observation('created', { ipcMode: 'none' }))
    .mockResolvedValueOnce(state)
    .mockResolvedValue(observation('exited', { ipcMode: 'none' }))
  const runner = runnerWith(dockerCheckStart(command, () => child))
  const receive = vi.fn()
  child.stdin.on('data', receive)
  const inputEnd = once(child.stdin, 'end')
  const run = runner.runProof('python', owned.runId, 'resources')
  await inputEnd
  child.stdout.end(resourceReport)
  child.stderr.end()
  child.emit('close', 0)
  const { evidence } = await run
  expect(receive).not.toHaveBeenCalled()
  expect(evidence.filter(({ passed }) => passed).map(({ limit }) => limit)).toEqual([
    'memory',
    'cpu',
    'processes',
  ])
})

test.each([
  { state: observation('running', { ipcMode: 'none', id: 'b'.repeat(64) }) },
  { state: observation('running', { ipcMode: 'none', installationId: 'other' }) },
  { state: observation('running', { ipcMode: 'none', runId: 'other' }) },
  { state: observation('running', { ipcMode: 'none', running: false }) },
  { state: '\n' },
  { failure: 'inspect' },
  { failure: 'attachment' },
  { failure: 'close' },
])('does not send the fixture token on a failed running gate: %j', async ({ state, failure }) => {
  const child = processStreams()
  const running = Promise.withResolvers<string>()
  const command = commandScript()
    .mockResolvedValueOnce(observation('created', { ipcMode: 'none' }))
    .mockReturnValueOnce(running.promise)
    .mockResolvedValue(observation('exited'))
  const runner = runnerWith(dockerCheckStart(command, () => child))
  const receive = vi.fn()
  child.stdin.on('data', receive)
  const run = runner.runProof('python', owned.runId, 'resources')
  await vi.waitFor(() => {
    expect(command).toHaveBeenCalledTimes(2)
  })
  if (failure === 'attachment') child.emit('error', new Error('Lost local attachment'))
  if (failure === 'close') {
    child.stdout.end(resourceReport)
    child.stderr.end()
    child.emit('close', 0)
  }
  if (failure === 'inspect') running.reject(new Error('Engine observation unavailable'))
  else running.resolve(state ?? observation('running', { ipcMode: 'none' }))
  const { evidence } = await run
  expect(receive).not.toHaveBeenCalled()
  expect(evidence.slice(4, 6).map(({ passed }) => passed)).toEqual([false, false])
})

test('declines oversized input before the native stream can be opened', async () => {
  const launch = vi.fn(processStreams)
  const command = commandScript()
  const runner = runnerWith(dockerCheckStart(command, launch))
  const contentBase64 = Buffer.alloc(16 * 1024 ** 2 + 1).toString('base64')
  await expect(
    runner.run({ ...pythonRequest, files: [{ path: 'probe.py', contentBase64 }] }),
  ).resolves.toMatchObject({ outcome: { kind: 'failed' } })
  expect(command).not.toHaveBeenCalled()
  expect(launch).not.toHaveBeenCalled()
})

test.each([
  { tail: '', oomKilled: false, outcome: { kind: 'report', outputTruncated: true } },
  { tail: ' ', oomKilled: false, outcome: { kind: 'failed', reason: 'report-invalid' } },
  { tail: ' ', oomKilled: true, outcome: { kind: 'limit', limit: 'memory' } },
])(
  'keeps bounded stdout, bounded stderr and observed OOM independent: %j',
  async ({ tail, oomKilled, outcome }) => {
    const child = processStreams()
    const command = commandScript()
      .mockResolvedValueOnce(observation('created'))
      .mockResolvedValue(observation('exited', { oomKilled }))
    const runner = runnerWith(dockerCheckStart(command, () => child))
    const chunks: Buffer[] = []
    child.stdin.on('data', (chunk: Buffer) => chunks.push(chunk))
    const inputEnd = once(child.stdin, 'end')
    const run = runner.run(pythonRequest)
    await inputEnd
    const tar = Buffer.concat(chunks)
    expect(tar).toHaveLength(2_048)
    expect(tar.toString('utf8', 512, 517)).toBe('pass\n')
    child.stdout.write('\n')
    child.stdout.end('{"version":3,"status":"pass","tests":[]}'.padEnd(2_048) + tail)
    child.stderr.end('g'.repeat(32_768) + 'x')
    child.emit('close', 0)
    const result = await run
    expect(result.outcome).toMatchObject(outcome)
    if (result.outcome.kind === 'report')
      expect(result.outcome.environmentOutput).toBe('g'.repeat(32_768))
  },
)
