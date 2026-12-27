import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'

import { expect, test, vi } from 'vitest'

import { coordinateChanges } from '../../../packages/learn/src/host/practice/service/runner/change-coordinator.ts'
import { changeRoutes } from '../../../packages/learn/src/host/practice/service/runner/change-routes.ts'
import { readEngineStatus } from '../../../packages/learn/src/host/practice/service/runner/engine-status.ts'
import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'
import { profileInstallation } from '../../../packages/learn/src/host/practice/service/runner/profile-state.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const id = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c'
const other = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7d'
const profile = 'python-3.13-r1'
const OK = 200
const ACCEPTED = 202
const BAD_REQUEST = 400
const NOT_FOUND = 404
const CONFLICT = 409
const INSUFFICIENT_STORAGE = 507
const install = { kind: 'install-profile', languageProfileId: profile } as const
const removeAll = { kind: 'remove-all' } as const
async function connect(home: string, run: Parameters<typeof coordinateChanges>[2]) {
  const token = Buffer.alloc(32, 3).toString('base64url')
  const admit = ({ kind }: { kind: string }) => (kind === 'remove-profile' ? 'no-space' : undefined)
  const changes = coordinateChanges([profile], admit, run)
  const status = () =>
    readEngineStatus({
      serverVersion: 'test',
      callDocker: () => Promise.resolve('{}'),
      readActiveChangeId: changes.activeChangeId,
    })
  const { server, socketPath } = await startRunnerServer(
    home,
    Readable.from([token]),
    status,
    changeRoutes(changes),
  )
  return Object.assign(server, { args: [socketPath, token] as const })
}
const error = (status: number, code: string) => ({ status, body: { error: { code } } })

test('admits one change and observes completion over native IPC', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pending = Promise.withResolvers<undefined>()
  type Run = Parameters<typeof connect>[1]
  const progress = Promise.withResolvers<Parameters<Run>[2]>()
  await using runner = await connect(home.path, (_, _signal, report) => {
    progress.resolve(report)
    return pending.promise
  })
  const { args } = runner
  expect((await client.getStatus(...args)).changeId).toBeNull()
  const unknown = { ...install, languageProfileId: 'unknown' }
  const remove = { kind: 'remove-profile', languageProfileId: profile } as const
  expect(await client.putChange(...args, id, unknown)).toMatchObject(
    error(NOT_FOUND, 'profile-not-found'),
  )
  expect(await client.putChange(...args, id, remove)).toMatchObject(
    error(INSUFFICIENT_STORAGE, 'no-space'),
  )
  const accepted = await client.putChange(...args, id, install)
  if (accepted.status !== ACCEPTED) throw new Error('Expected the initial change to be accepted')
  expect(accepted.body.changeId).toBe(id)
  expect(accepted.body.request).toEqual(install)
  expect(accepted.body.reason).toBeNull()
  expect((await client.getStatus(...args)).changeId).toBe(id)
  expect(await client.putChange(...args, id, removeAll)).toEqual({ ...accepted, status: OK })
  expect(await client.putChange(...args, id, unknown)).toEqual({ ...accepted, status: OK })
  expect(await client.putChange(...args, other, install)).toMatchObject(
    error(CONFLICT, 'change-in-progress'),
  )
  expect(await client.getChange(...args, id, 1)).toMatchObject({ body: { state: 'running' } })
  const waiting = client.getChange(...args, id, 30_000)
  expect(await Promise.race([waiting, delay(20, 'pending')])).toBe('pending')
  const report = await progress.promise
  report('downloading', [])
  expect(await Promise.race([waiting, delay(20, 'pending')])).toBe('pending')
  const control = { languageProfileId: profile, solution: 'correct', passed: true } as const
  report('control-runs', [control])
  expect(await waiting).toMatchObject({ body: { state: 'running', step: 'control-runs' } })
  const checking = client.getChange(...args, id, 30_000)
  expect(await Promise.race([checking, delay(20, 'pending')])).toBe('pending')
  report('control-runs', [{ ...control }])
  expect(await Promise.race([checking, delay(20, 'pending')])).toBe('pending')
  report('control-runs', [{ ...control, passed: false }])
  expect(await checking).toMatchObject({ body: { controlRuns: [{ passed: false }] } })
  pending.resolve(undefined)
  const finished = await client.getChange(...args, id, 100)
  expect(finished).toMatchObject({
    status: OK,
    body: { state: 'finished', step: null, reason: null },
  })
  expect((await client.getStatus(...args)).changeId).toBeNull()
  expect(await client.getChange(...args, id, 1)).toEqual(finished)
  expect(await client.getChange(...args, other)).toMatchObject(error(NOT_FOUND, 'change-not-found'))
  expect(await client.getChange(...args, id, 30_001)).toMatchObject(
    error(BAD_REQUEST, 'invalid-request'),
  )
})

test.each(['pinned-digest-not-found', 'control:time-limit'] as const)(
  'reports %s after installation fails over native IPC',
  async (reason) => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const pending = Promise.withResolvers<typeof reason>()
    await using runner = await connect(home.path, () => pending.promise)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({ status: ACCEPTED })
    pending.resolve(reason)
    expect(await client.getChange(...runner.args, id, 100)).toEqual({
      status: OK,
      body: {
        changeId: id,
        request: install,
        state: 'failed',
        step: null,
        controlRuns: [],
        reason,
      },
    })
  },
)

test.each([
  [install, 'stopped', null],
  [removeAll, 'running', 'removing'],
] as const)('stops or preserves %j as %s', async (request, state, step) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pending = Promise.withResolvers<undefined>()
  await using runner = await connect(home.path, (_, signal, report) => {
    if (request.kind === 'remove-all') report('removing', [])
    signal.addEventListener('abort', () => {
      pending.resolve(undefined)
    })
    return pending.promise
  })
  const { args } = runner
  await client.putChange(...args, id, request)
  const stopped = await client.stopChange(...args, id)
  expect(stopped).toMatchObject({ status: OK, body: { state, step, reason: null } })
  expect(await client.stopChange(...args, id)).toEqual(stopped)
  if (request.kind === 'remove-all') {
    pending.reject(new Error('/private/path fake file content'))
    const failed = await client.getChange(...args, id, 100)
    expect(failed).toMatchObject({ body: { state: 'failed', reason: 'Runner operation failed' } })
  }
})

test('cancels the exact control of the selected profile without publishing qualification', async () => {
  type Runner = Parameters<typeof profileInstallation>[1]
  const active = Promise.withResolvers<Parameters<Runner['run']>>()
  const complete = Promise.withResolvers<Awaited<ReturnType<Runner['run']>>>()
  const run = vi.fn<Runner['run']>((...args) => {
    active.resolve(args)
    return complete.promise
  })
  const stop = vi.fn<Runner['stop']>(() => {
    complete.resolve({ outcome: { kind: 'busy' }, failures: [] })
    return true
  })
  const select = vi.fn<Runner['select']>((value) => value)
  const pull = vi.fn<Parameters<typeof profileInstallation>[2]>(() => Promise.resolve())
  const engine = vi.fn(() =>
    Promise.resolve('{"OSType":"linux","Architecture":"x86_64","ServerVersion":"29.1.3"}'),
  )
  const unexpected = () => {
    throw new Error('Unexpected removal or inactivity check during qualification')
  }
  const { changes, admitProfileChange, status } = profileInstallation(
    {
      serverVersion: 'test',
      callDocker: engine,
      host: { platform: 'linux', arch: 'x64' },
      admitted: () => true,
      recovery: undefined,
    },
    { run, stop, select, remove: unexpected, withInactive: unexpected },
    pull,
  )
  await admitProfileChange(() => changes.put(id, install))
  const [request, requireTimeReceipt] = await active.promise
  expect(engine).toHaveBeenCalledTimes(2)
  expect(pull).toHaveBeenCalledWith(
    expect.objectContaining({ architecture: 'amd64', language: 'python' }),
    expect.any(AbortSignal),
  )
  expect(select.mock.calls).toEqual([['python-3.13-r1']])
  expect(requireTimeReceipt).toBe(false)
  expect(request).toMatchObject({
    language: 'python',
    exerciseSlug: 'probe',
    solutionPath: 'probe.py',
  })
  expect(request.files.map(({ path }) => path)).toEqual(['probe_test.py', 'probe.py'])
  expect(request.files[1]?.contentBase64).toBe(
    Buffer.from(
      'def describe(number):\n    if number == 0:\n        return "zero"\n' +
        '    return "negative" if number < 0 else "positive"\n',
    ).toString('base64'),
  )
  const stopped = {
    changeId: id,
    request: install,
    state: 'stopped',
    step: null,
    reason: null,
    controlRuns: [],
  }
  expect(changes.stop(id)).toEqual(stopped)
  expect(changes.stop(id)).toEqual(stopped)
  expect(pull.mock.calls[0]?.[1].aborted).toBe(true)
  expect(stop.mock.calls).toEqual([[request.runId]])
  expect((await status()).profiles).toEqual([])
  expect(run).toHaveBeenCalledTimes(1)
  expect(await changes.get(id, 0)).toEqual(stopped)
})
