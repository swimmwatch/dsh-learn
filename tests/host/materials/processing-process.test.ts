import { join, resolve } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  type OwnedProcessEndpoint,
  ProcessingProcess,
  type ProcessingProcessOptions,
  type ProcessingProcessPort,
} from '../../../packages/learn/src/host/materials/service/processing-process.ts'

const runtimeDirectory = resolve('owned-processing', 'runtime')
const executable = resolve('owned-processing', 'staged asset', 'server')
const endpoint = { host: '127.0.0.1', port: 49_012 } as const
const identity = {
  kind: 'native',
  pid: 82,
  instance: 'boot-and-start-A',
  executable,
  port: 49_012,
} as const

type Slot = NonNullable<Awaited<ReturnType<ProcessingProcessPort['lock']>>>

/**
 * Controlled, already-authorized part; no host files or real processes are opened here.
 * @param overrides Replace only the named settings under test.
 * @param platform Substituted host OS.
 * @param systemRoot Qualified Windows path when present.
 * @returns The runner and the observations its external ports receive.
 */
function fixture(
  overrides: Partial<ProcessingProcessOptions> = {},
  platform: NodeJS.Platform = 'linux',
  systemRoot?: string,
) {
  const slot = {
    read: vi.fn<Slot['read']>().mockResolvedValue('empty'),
    begin: vi.fn<Slot['begin']>().mockResolvedValue(undefined),
    save: vi.fn<Slot['save']>().mockResolvedValue(undefined),
    clear: vi.fn<Slot['clear']>().mockResolvedValue(undefined),
    release: vi.fn(),
  }
  const port = {
    platform,
    ...(systemRoot ? { systemRoot } : {}),
    lock: vi.fn<ProcessingProcessPort['lock']>().mockResolvedValue(slot),
    preparePrivateDirectories: vi
      .fn<ProcessingProcessPort['preparePrivateDirectories']>()
      .mockResolvedValue(true),
    freeMemory: vi.fn<ProcessingProcessPort['freeMemory']>().mockResolvedValue(10_000),
    choosePort: vi.fn<ProcessingProcessPort['choosePort']>().mockResolvedValue(49_012),
    isPortFree: vi.fn<ProcessingProcessPort['isPortFree']>().mockResolvedValue(true),
    launch: vi
      .fn<ProcessingProcessPort['launch']>()
      .mockResolvedValue({ kind: 'started', identity }),
    observe: vi
      .fn<ProcessingProcessPort['observe']>()
      .mockResolvedValue({ identity, listener: 'owned' }),
    terminate: vi.fn<ProcessingProcessPort['terminate']>().mockResolvedValue(true),
    qualifyContainer: vi.fn<ProcessingProcessPort['qualifyContainer']>(),
  } satisfies ProcessingProcessPort
  const prepare = vi
    .fn<ProcessingProcessOptions['prepare']>()
    .mockResolvedValue(['--config', 'owned-settings'])
  const ready = vi.fn<ProcessingProcessOptions['ready']>().mockResolvedValue('ready')
  const options = {
    runtimeDirectory,
    route: { kind: 'native', executable },
    minimumFreeMemory: 1_000,
    prepare,
    ready,
    ...overrides,
  } satisfies ProcessingProcessOptions
  return { runner: new ProcessingProcess(options, port), options, port, slot, prepare, ready }
}

test('starts the staged executable only on demand with private directories and no inherited environment', async () => {
  const { runner, port, prepare, ready } = fixture()
  vi.stubEnv('HTTPS_PROXY', 'http://trap.invalid')
  vi.stubEnv('HF_ENDPOINT', 'http://trap.invalid')
  vi.stubEnv('QDRANT__SERVICE__API_KEY', 'trap-value')
  vi.stubEnv('LLAMA_ARG_HOST', '0.0.0.0')
  try {
    expect(port.launch).not.toHaveBeenCalled()
    const use = vi.fn(() => 'checked-result')
    await expect(runner.withProcess(use)).resolves.toEqual({ kind: 'ok', value: 'checked-result' })
    expect(port.preparePrivateDirectories).toHaveBeenCalledWith({
      cwd: runtimeDirectory,
      home: join(runtimeDirectory, 'home'),
      temporary: join(runtimeDirectory, 'tmp'),
    })
    expect(prepare).toHaveBeenCalledWith(endpoint, expect.any(AbortSignal))
    expect(port.launch).toHaveBeenCalledWith({
      kind: 'native',
      executable,
      args: ['--config', 'owned-settings'],
      options: {
        cwd: runtimeDirectory,
        env: {
          PATH: resolve('owned-processing', 'staged asset'),
          HOME: join(runtimeDirectory, 'home'),
          TMPDIR: join(runtimeDirectory, 'tmp'),
          LANG: 'C.UTF-8',
        },
        stdio: 'ignore',
        windowsHide: true,
      },
      endpoint,
    })
    expect(ready).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining(endpoint),
      expect.any(AbortSignal),
    )
    expect(typeof ready.mock.calls[0]?.[0].isOwned).toBe('function')
  } finally {
    vi.unstubAllEnvs()
    await runner.stop()
  }
})

test('does not publish an operation result after its listener stops belonging to the child', async () => {
  const { runner, port } = fixture()
  try {
    await expect(
      runner.withProcess(async (target) => {
        expect(await target.isOwned()).toBe(true)
        port.observe.mockResolvedValue({ identity, listener: 'foreign' })
        return 'stale-result'
      }),
    ).resolves.toEqual({ kind: 'failed', reason: 'unavailable' })
  } finally {
    await runner.stop()
  }
})

test('skips occupied ports without probing them or opening two children on the data directory', async () => {
  const { runner, port, slot, prepare, ready } = fixture({ dataDirectory: resolve('owned-data') })
  const next = { ...identity, port: 49_013, pid: 83, instance: 'boot-and-start-B' }
  port.choosePort
    .mockResolvedValueOnce(49_011)
    .mockResolvedValueOnce(49_012)
    .mockResolvedValueOnce(49_013)
  port.isPortFree.mockResolvedValueOnce(false)
  port.launch.mockResolvedValueOnce({ kind: 'started', identity }).mockImplementationOnce(() => {
    expect(port.terminate).toHaveBeenCalledWith(identity, 'SIGTERM')
    expect(slot.clear).toHaveBeenCalledTimes(1)
    return Promise.resolve({ kind: 'started', identity: next })
  })
  port.observe.mockImplementation((subject) =>
    Promise.resolve({
      identity: subject,
      listener: subject.port === 49_012 ? 'foreign' : 'owned',
    }),
  )
  try {
    const use = vi.fn(() => 'checked-result')
    await expect(runner.withProcess(use)).resolves.toEqual({ kind: 'ok', value: 'checked-result' })
    expect(port.lock).toHaveBeenCalledWith(resolve('owned-data'))
    expect(prepare.mock.calls).toEqual([
      [{ host: '127.0.0.1', port: 49_012 }, expect.any(AbortSignal)],
      [{ host: '127.0.0.1', port: 49_013 }, expect.any(AbortSignal)],
    ])
    expect(ready).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ host: '127.0.0.1', port: 49_013 }),
      expect.any(AbortSignal),
    )
    expect(use).toHaveBeenCalledTimes(1)
  } finally {
    await runner.stop()
  }
})

test('a late occupant during preparation is skipped before admitting a child', async () => {
  const { runner, port } = fixture()
  port.isPortFree.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
  port.choosePort.mockResolvedValueOnce(49_011)
  try {
    await runner.withProcess(() => 'checked-result')
    expect(port.launch).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ endpoint }))
  } finally {
    await runner.stop()
  }
})

test('a live listener without authenticated proof does not grant use', async () => {
  const { runner, ready, port, slot } = fixture()
  ready.mockResolvedValue('unavailable')
  const use = vi.fn(() => 'unreachable')
  await expect(runner.withProcess(use)).resolves.toEqual({ kind: 'failed', reason: 'unavailable' })
  expect(use).not.toHaveBeenCalled()
  expect(port.terminate).toHaveBeenCalledExactlyOnceWith(identity, 'SIGTERM')
  expect(slot.clear).toHaveBeenCalledTimes(1)
})

test('does not grant a lease when the startup deadline expires during the final observation', async () => {
  const deadline = new AbortController()
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal)
  const { runner, port, ready } = fixture()
  const use = vi.fn(() => 'unreachable')
  ready.mockImplementationOnce(() => {
    port.observe.mockImplementationOnce(() => {
      deadline.abort()
      return Promise.resolve({ identity, listener: 'owned' })
    })
    return Promise.resolve('ready')
  })
  try {
    await expect(runner.withProcess(use)).resolves.toEqual({
      kind: 'failed',
      reason: 'unavailable',
    })
    expect(use).not.toHaveBeenCalled()
    expect(port.terminate).toHaveBeenCalledExactlyOnceWith(identity, 'SIGTERM')
  } finally {
    timeout.mockRestore()
    await runner.stop()
  }
})

test('waits for a transient readiness result on the same owned child before granting a lease', async () => {
  const { runner, port, ready } = fixture()
  ready.mockResolvedValueOnce('loading')
  const use = vi.fn(() => 'checked-result')
  try {
    await expect(runner.withProcess(use)).resolves.toEqual({ kind: 'ok', value: 'checked-result' })
    expect(ready).toHaveBeenCalledTimes(2)
    expect(port.launch).toHaveBeenCalledOnce()
    expect(use).toHaveBeenCalledOnce()
  } finally {
    await runner.stop()
  }
})

test.each(['during the proof', 'during the retry interval'])(
  'does not retry transient readiness after loss of the owned listener %s',
  async (when) => {
    const { runner, port, ready } = fixture()
    ready.mockImplementationOnce(() => {
      if (when === 'during the retry interval')
        port.observe.mockResolvedValueOnce({ identity, listener: 'owned' })
      port.observe.mockResolvedValueOnce({ identity, listener: 'pending' })
      return Promise.resolve('loading')
    })
    const use = vi.fn()
    await expect(runner.withProcess(use)).resolves.toEqual({
      kind: 'failed',
      reason: 'unavailable',
    })
    expect(ready).toHaveBeenCalledOnce()
    expect(use).not.toHaveBeenCalled()
  },
)

test('an illegal-instruction exit between leases is not treated as a restartable loss', async () => {
  const { runner, port } = fixture()
  try {
    await runner.withProcess(() => 'first')
    port.observe.mockResolvedValueOnce({ identity, exit: { code: null, signal: `SIGILL` } })
    await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
      kind: 'failed',
      reason: 'missing-processor-instructions',
    })
    expect(port.launch).toHaveBeenCalledTimes(1)
  } finally {
    await runner.stop()
  }
})

test('reuses live readiness and expires a lease before idle retirement; starts again on demand', async () => {
  vi.useFakeTimers()
  const { runner, port, ready } = fixture({ idleMs: 200 })
  const started = Promise.withResolvers<OwnedProcessEndpoint>()
  const work = Promise.withResolvers<string>()
  try {
    const first = runner.withProcess((target) => {
      started.resolve(target)
      return work.promise
    })
    const firstTarget = await started.promise
    await vi.advanceTimersByTimeAsync(500)
    expect(port.terminate).not.toHaveBeenCalled()
    work.resolve('done')
    await first
    expect(await firstTarget.isOwned()).toBe(false)

    await vi.advanceTimersByTimeAsync(199)
    await runner.withProcess(() => 'second-use')
    expect(port.launch).toHaveBeenCalledTimes(1)
    expect(ready).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(199)
    expect(port.terminate).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(port.terminate).toHaveBeenCalledExactlyOnceWith(identity, 'SIGTERM')

    await expect(runner.withProcess(() => 'after-idle')).resolves.toEqual({
      kind: 'ok',
      value: 'after-idle',
    })
    expect(port.launch).toHaveBeenCalledTimes(2)
    expect(ready).toHaveBeenCalledTimes(2)
  } finally {
    await runner.stop()
    vi.useRealTimers()
  }
})

test('stop aborts pending readiness and prevents late success before retiring the exact child', async () => {
  const { runner, ready, port } = fixture()
  const started = Promise.withResolvers<AbortSignal>()
  const result = Promise.withResolvers<'ready'>()
  ready.mockImplementation((_target, signal) => {
    started.resolve(signal)
    return result.promise
  })
  const use = vi.fn(() => 'unreachable')
  const operation = runner.withProcess(use)
  const readinessSignal = await started.promise
  const stopped = runner.stop()
  expect(readinessSignal.aborted).toBe(true)
  result.resolve('ready')
  await expect(operation).resolves.toEqual({ kind: 'cancelled' })
  await expect(stopped).resolves.toEqual({ kind: 'ok', value: undefined })
  expect(use).not.toHaveBeenCalled()
  expect(port.terminate).toHaveBeenCalledExactlyOnceWith(identity, 'SIGTERM')
})

test('temporary free-memory failure neither prepares nor launches and can retry the same installed asset', async () => {
  const { runner, port, prepare, slot } = fixture({ minimumFreeMemory: 9_000 })
  port.freeMemory.mockResolvedValueOnce(8_999).mockResolvedValueOnce(9_000)
  const use = vi.fn(() => 'reused-installation')
  try {
    await expect(runner.withProcess(use)).resolves.toEqual({
      kind: 'failed',
      reason: 'free-memory',
    })
    expect(prepare).not.toHaveBeenCalled()
    expect(slot.begin).not.toHaveBeenCalled()
    await expect(runner.withProcess(use)).resolves.toEqual({
      kind: 'ok',
      value: 'reused-installation',
    })
    expect(port.launch).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ executable }))
  } finally {
    await runner.stop()
  }
})

test.each([
  ['relative executable', { route: { kind: 'native', executable: 'server' } }, 'linux'],
  [
    'relative working folder',
    { runtimeDirectory: 'runtime', dataDirectory: resolve('owned-data') },
    'linux',
  ],
  ['unproved Windows system root', {}, 'win32'],
] as const)('refuses %s without preparing a launch', async (_title, options, platform) => {
  const { runner, port, prepare } = fixture(options, platform)
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'unavailable',
  })
  expect(port.launch).not.toHaveBeenCalled()
  expect(prepare).not.toHaveBeenCalled()
})

test.each([
  ['unknown memory', undefined, true],
  ['damaged memory reading', -1, true],
  ['unproved private directory', 10_000, false],
] as const)('refuses %s without preparing secrets', async (_title, memory, directories) => {
  const { runner, port, prepare } = fixture()
  port.freeMemory.mockResolvedValue(memory)
  port.preparePrivateDirectories.mockResolvedValue(directories)
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'unavailable',
  })
  expect(prepare).not.toHaveBeenCalled()
  expect(port.launch).not.toHaveBeenCalled()
})

test('exhausts the port budget without using an absent or repeated occupied port', async () => {
  const { runner, port, prepare } = fixture()
  port.choosePort.mockResolvedValueOnce(undefined)
  port.isPortFree.mockResolvedValue(false)
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'unavailable',
  })
  expect(port.choosePort).toHaveBeenCalledTimes(3)
  expect(port.isPortFree).toHaveBeenCalledExactlyOnceWith(endpoint, expect.any(AbortSignal))
  expect(prepare).not.toHaveBeenCalled()
})

test('an aborted lease never allocates a process; cancellation during fence write never dispatches', async () => {
  const { runner, port, slot } = fixture()
  const signal = AbortSignal.abort()
  await expect(runner.withProcess(() => 'unreachable', signal)).resolves.toEqual({
    kind: 'cancelled',
  })
  expect(port.lock).not.toHaveBeenCalled()

  const writing = Promise.withResolvers<undefined>()
  const acknowledged = Promise.withResolvers<undefined>()
  slot.begin.mockImplementationOnce(() => {
    writing.resolve(undefined)
    return acknowledged.promise
  })
  const pending = runner.withProcess(() => 'unreachable')
  await writing.promise
  const stopped = runner.stop()
  acknowledged.resolve(undefined)
  await expect(pending).resolves.toEqual({ kind: 'cancelled' })
  await expect(stopped).resolves.toEqual({ kind: 'ok', value: undefined })
  expect(port.launch).not.toHaveBeenCalled()
  expect(slot.clear).toHaveBeenCalledTimes(1)
})

test('an unavailable launch is sanitized and clears only a definitely unstarted launch fence', async () => {
  const { runner, port, slot } = fixture()
  port.launch.mockResolvedValue({ kind: 'not-started' })
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'unavailable',
  })
  expect(slot.clear).toHaveBeenCalledTimes(1)
  expect(port.terminate).not.toHaveBeenCalled()
})

test('a Windows exit without its NTSTATUS is not inferred to be a missing requirement', async () => {
  const { runner, port } = fixture({}, 'win32', resolve('Windows'))
  port.launch.mockResolvedValue({ kind: 'not-started', exit: { code: null, signal: 'SIGTERM' } })
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'unavailable',
  })
  expect(port.launch).toHaveBeenCalledTimes(1)
})

test.each([
  ['different port', { ...identity, port: 49_019 }],
  [
    'different route',
    {
      kind: 'container',
      name: 'wrong-route',
      image: 'pinned-image',
      containerId: 'original',
      port: 49_012,
    },
  ],
] as const)('does not trust a launch acknowledgement with a %s', async (_title, returned) => {
  const { runner, port, slot, ready } = fixture()
  port.launch.mockResolvedValue({ kind: 'started', identity: returned })
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'ownership-unproven',
  })
  expect(slot.save).not.toHaveBeenCalled()
  expect(port.terminate).not.toHaveBeenCalled()
  expect(ready).not.toHaveBeenCalled()
})

test('retries a definite bind collision and waits for the replacement listener before proof', async () => {
  const { runner, port, ready, slot } = fixture()
  port.choosePort.mockResolvedValueOnce(49_011)
  port.launch.mockResolvedValueOnce({ kind: 'not-started', portTaken: true })
  port.observe.mockResolvedValueOnce({ identity, listener: 'pending' })
  ready.mockImplementationOnce((_target, signal) => {
    expect(port.observe).toHaveBeenCalledTimes(2)
    expect(signal.aborted).toBe(false)
    return Promise.resolve('ready')
  })
  try {
    await expect(runner.withProcess(() => 'ready')).resolves.toEqual({ kind: 'ok', value: 'ready' })
    expect(port.terminate).not.toHaveBeenCalled()
    expect(slot.clear).toHaveBeenCalledTimes(1)
  } finally {
    await runner.stop()
  }
})

test('a late authenticated refusal uses another port only after the candidate has retired', async () => {
  const { runner, port, ready } = fixture()
  const first = { ...identity, port: 49_011, instance: 'previous-candidate' }
  port.choosePort.mockResolvedValueOnce(49_011)
  port.launch.mockResolvedValueOnce({ kind: 'started', identity: first })
  port.observe.mockImplementation((selected) =>
    Promise.resolve({ identity: selected, listener: 'owned' }),
  )
  ready.mockResolvedValueOnce('foreign')
  try {
    await expect(runner.withProcess((target) => target.port)).resolves.toEqual({
      kind: 'ok',
      value: 49_012,
    })
    expect(port.terminate).toHaveBeenCalledExactlyOnceWith(first, 'SIGTERM')
  } finally {
    await runner.stop()
  }
})

test('an already absent child is replaced; caller diagnostics do not escape the lease', async () => {
  const { runner, port } = fixture()
  try {
    await expect(
      runner.withProcess(() => {
        throw new Error('private request details')
      }),
    ).resolves.toEqual({ kind: 'failed', reason: 'unavailable' })
    await expect(runner.retireOrphan()).resolves.toEqual({
      kind: 'failed',
      reason: 'ownership-unproven',
    })
    port.observe.mockResolvedValueOnce('absent').mockResolvedValueOnce('absent')
    await expect(runner.withProcess(() => 'replacement')).resolves.toEqual({
      kind: 'ok',
      value: 'replacement',
    })
    expect(port.launch).toHaveBeenCalledTimes(2)
    expect(port.terminate).not.toHaveBeenCalled()
  } finally {
    await runner.stop()
  }
})

test('a readiness deadline stops a still-pending listener without making a protocol call', async () => {
  const { runner, port, ready } = fixture({ startupMs: 30 })
  port.observe.mockResolvedValue({ identity, listener: 'pending' })
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'unavailable',
  })
  expect(ready).not.toHaveBeenCalled()
  expect(port.terminate).toHaveBeenCalledExactlyOnceWith(identity, 'SIGTERM')
})

test('unproven live listener revokes endpoint proof and retains the process slot when stop is not proven', async () => {
  const { runner, port, ready, slot } = fixture()
  let proved: boolean | undefined
  ready.mockImplementationOnce(async (target) => {
    port.observe.mockResolvedValue('unknown')
    proved = await target.isOwned()
    return 'ready'
  })
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'ownership-unproven',
  })
  expect(slot.release).not.toHaveBeenCalled()
  expect(port.terminate).not.toHaveBeenCalled()
  expect(proved).toBe(false)
  port.observe.mockResolvedValue('absent')
  await expect(runner.stop()).resolves.toEqual({ kind: 'ok', value: undefined })
  expect(slot.release).toHaveBeenCalledTimes(1)
})

test.each([
  ['linux', { code: null, signal: `SIGILL` }, undefined],
  ['win32', { code: -1_073_741_795, signal: null }, resolve('Windows')],
] as const)(
  'maps a %s illegal-instruction child exit without repair or fallback',
  async (platform, exit, systemRoot) => {
    const { runner, port, ready } = fixture({}, platform, systemRoot)
    port.observe.mockResolvedValue({ identity, exit })
    await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
      kind: 'failed',
      reason: 'missing-processor-instructions',
    })
    expect(ready).not.toHaveBeenCalled()
    expect(port.terminate).not.toHaveBeenCalled()
    expect(port.launch).toHaveBeenCalledTimes(1)
  },
)

const containerRoute = {
  kind: 'container',
  approved: true,
  executable: resolve('owned-engine', 'docker'),
  image: `example/fixture@sha256:${'a'.repeat(64)}`,
  network: 'learn-test-egress-denied',
  user: '1001:1001',
  memoryBytes: 16_384,
  cpus: 2,
  processes: 32,
  mounts: ['type=volume,source=owned-test-data,target=/data'],
} as const

test.each([
  ['unapproved', { approved: false }, true],
  ['unproven Docker Desktop loopback', {}, false],
  ['unrestricted built-in host network', { network: 'host' }, true],
] as const)(
  'does not start a container with %s or fall back to another route',
  async (_label, route, desktopLoopback) => {
    const { runner, port } = fixture({ route: { ...containerRoute, ...route } }, 'darwin')
    port.qualifyContainer.mockResolvedValue({
      localEngine: true,
      closedImageAndMounts: true,
      isolatedNetwork: true,
      desktopLoopback,
    })
    try {
      await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
        kind: 'failed',
        reason: 'unavailable',
      })
      expect(port.launch).not.toHaveBeenCalled()
      expect(port.preparePrivateDirectories).not.toHaveBeenCalled()
    } finally {
      await runner.stop()
    }
  },
)

test('a hypothetical approved container gets closed settings and publishes only to loopback', async () => {
  const { runner, port, prepare } = fixture({ route: containerRoute, disableQdrantTelemetry: true })
  port.qualifyContainer.mockResolvedValue({
    localEngine: true,
    closedImageAndMounts: true,
    isolatedNetwork: true,
    desktopLoopback: false,
  })
  port.launch.mockImplementation((command) => {
    if (command.kind !== 'container') throw new Error('Expected container command')
    return Promise.resolve({
      kind: 'started',
      identity: {
        kind: 'container',
        name: command.name,
        image: containerRoute.image,
        containerId: 'owned-container-ID',
        port: 49_012,
      },
    })
  })
  port.observe.mockImplementation((subject) =>
    Promise.resolve({ identity: subject, listener: 'owned' }),
  )
  vi.stubEnv('DOCKER_HOST', 'tcp://trap.invalid:1234')
  vi.stubEnv('HTTPS_PROXY', 'http://trap.invalid')
  try {
    await expect(runner.withProcess(() => 'ready')).resolves.toEqual({
      kind: 'ok',
      value: 'ready',
    })
    expect(prepare).toHaveBeenCalledWith({ host: '0.0.0.0', port: 49_012 }, expect.any(AbortSignal))
    const command = port.launch.mock.calls[0]?.[0]
    if (command?.kind !== 'container') throw new Error('Expected container command')
    expect(command.name).toMatch(/^dsh-learn-processing-/u)
    expect(command).toEqual({
      kind: 'container',
      name: command.name,
      image: containerRoute.image,
      executable: containerRoute.executable,
      endpoint,
      options: {
        cwd: runtimeDirectory,
        env: {
          PATH: resolve('owned-engine'),
          HOME: join(runtimeDirectory, 'home'),
          TMPDIR: join(runtimeDirectory, 'tmp'),
          LANG: 'C.UTF-8',
        },
        stdio: 'ignore',
        windowsHide: true,
      },
      args: [
        'run',
        '--rm',
        '--pull=never',
        `--name=${command.name}`,
        '--network=learn-test-egress-denied',
        '--publish=127.0.0.1:49012:49012/tcp',
        '--read-only',
        '--cap-drop=ALL',
        '--security-opt=no-new-privileges',
        '--log-driver=none',
        '--no-healthcheck',
        '--workdir=/tmp',
        '--tmpfs=/tmp:rw,noexec,nosuid,nodev',
        '--user=1001:1001',
        '--memory=16384',
        '--memory-swap=16384',
        '--cpus=2',
        '--pids-limit=32',
        '--env=PATH=/usr/local/bin:/usr/bin:/bin',
        '--env=HOME=/tmp',
        '--env=TMPDIR=/tmp',
        '--env=LANG=C.UTF-8',
        ['--env=QDRANT__TELEMETRY_DISABLED', 'true'].join('='),
        '--mount=type=volume,source=owned-test-data,target=/data',
        containerRoute.image,
        '--config',
        'owned-settings',
      ],
    })
  } finally {
    vi.unstubAllEnvs()
    await runner.stop()
  }
  expect(port.terminate).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ containerId: 'owned-container-ID' }),
    'stop-container',
  )
})
