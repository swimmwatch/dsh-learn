import { join, resolve } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  ProcessingProcess,
  type ProcessingProcessOptions,
  type ProcessingProcessPort,
} from '../../../packages/learn/src/host/materials/service/processing-process.ts'

const runtimeDirectory = resolve('owned-processor', 'runtime')
const executable = resolve('owned-processor', 'bin', 'server.exe')
const orphan = {
  kind: 'native',
  executable,
  pid: 71,
  instance: 'previous-boot:40',
  port: 49_012,
} as const
const live = { ...orphan, pid: 72, instance: 'current-boot:10' } as const

type Slot = NonNullable<Awaited<ReturnType<ProcessingProcessPort['lock']>>>

/**
 * An exclusive directory slot whose journal can survive a runner replacement.
 * @param record The stored state at profile reopen.
 * @param platform Substituted host platform.
 * @returns The runner and controlled ownership facts.
 */
function opening(record: Awaited<ReturnType<Slot['read']>>, platform: NodeJS.Platform = 'linux') {
  let held = false
  const slot = {
    read: vi.fn(() => Promise.resolve(record)),
    begin: vi.fn(() => {
      record = 'unknown'
      return Promise.resolve()
    }),
    save: vi.fn<Slot['save']>((identity) => {
      record = identity
      return Promise.resolve()
    }),
    clear: vi.fn(() => {
      record = 'empty'
      return Promise.resolve()
    }),
    release: vi.fn(() => {
      held = false
    }),
  }
  const port = {
    platform,
    systemRoot: resolve('Windows'),
    lock: vi.fn(() => {
      if (held) return Promise.resolve(undefined)
      held = true
      return Promise.resolve(slot)
    }),
    preparePrivateDirectories: vi
      .fn<ProcessingProcessPort['preparePrivateDirectories']>()
      .mockResolvedValue(true),
    freeMemory: vi.fn<ProcessingProcessPort['freeMemory']>().mockResolvedValue(10_000),
    choosePort: vi.fn<ProcessingProcessPort['choosePort']>().mockResolvedValue(49_012),
    isPortFree: vi.fn<ProcessingProcessPort['isPortFree']>().mockResolvedValue(true),
    qualifyContainer: vi.fn<ProcessingProcessPort['qualifyContainer']>(),
    launch: vi
      .fn<ProcessingProcessPort['launch']>()
      .mockResolvedValue({ kind: 'started', identity: live }),
    observe: vi.fn<ProcessingProcessPort['observe']>((identity) =>
      Promise.resolve({
        identity,
        listener: 'owned',
      }),
    ),
    terminate: vi.fn<ProcessingProcessPort['terminate']>().mockResolvedValue(true),
  } satisfies ProcessingProcessPort
  const options = {
    runtimeDirectory,
    route: { kind: 'native', executable },
    minimumFreeMemory: 1_000,
    disableQdrantTelemetry: true,
    prepare: vi.fn<ProcessingProcessOptions['prepare']>().mockResolvedValue([]),
    ready: vi.fn<ProcessingProcessOptions['ready']>().mockResolvedValue('ready'),
  } satisfies ProcessingProcessOptions
  return { port, options, slot, runner: new ProcessingProcess(options, port) }
}

test('retires the exact recorded orphan before opening the same directory again on Windows', async () => {
  const { runner, port, slot, options } = opening(orphan, 'win32')
  port.launch.mockImplementationOnce(() => {
    expect(port.terminate).toHaveBeenCalledExactlyOnceWith(orphan, 'terminate-handle')
    expect(slot.clear).toHaveBeenCalledTimes(1)
    expect(slot.begin).toHaveBeenCalledTimes(1)
    return Promise.resolve({ kind: 'started', identity: live })
  })
  options.ready.mockImplementationOnce(() => {
    expect(slot.save).toHaveBeenCalledExactlyOnceWith(live)
    return Promise.resolve('ready')
  })
  try {
    await expect(runner.withProcess(() => 'use')).resolves.toEqual({
      kind: 'ok',
      value: 'use',
    })
    const launch = port.launch.mock.calls[0]?.[0]
    expect(launch?.options.env).toEqual({
      PATH: resolve('owned-processor', 'bin'),
      LANG: 'C.UTF-8',
      HOME: join(runtimeDirectory, 'home'),
      TMPDIR: join(runtimeDirectory, 'tmp'),
      USERPROFILE: join(runtimeDirectory, 'home'),
      SystemRoot: resolve('Windows'),
      TEMP: join(runtimeDirectory, 'tmp'),
      TMP: join(runtimeDirectory, 'tmp'),
      QDRANT__TELEMETRY_DISABLED: 'true',
    })
  } finally {
    await runner.stop()
  }
  expect(port.terminate).toHaveBeenNthCalledWith(2, live, 'terminate-handle')
})

test.each([
  ['native PID and port reused', orphan, { ...orphan, instance: 'later-start' }],
  [
    'native executable differs',
    orphan,
    { ...orphan, executable: resolve('foreign', 'server.exe') },
  ],
  ['native start evidence absent', { ...orphan, instance: '' }, orphan],
  ['recorded port is invalid', { ...orphan, port: 0 }, orphan],
  [
    'observed port differs despite the same process identifiers',
    orphan,
    { ...orphan, port: 49_022 },
  ],
  [
    'observed kind differs despite the same port',
    orphan,
    {
      kind: 'container',
      name: 'same-name',
      image: 'pinned-image',
      containerId: 'original',
      port: 49_012,
    },
  ],
  [
    'only container name and port reused',
    {
      kind: 'container',
      name: 'same-name',
      image: 'pinned-image',
      containerId: 'original',
      port: 49_012,
    },
    {
      kind: 'container',
      name: 'same-name',
      image: 'pinned-image',
      containerId: 'replacement',
      port: 49_012,
    },
  ],
] as const)('does not terminate or clear ownership when %s', async (_label, expected, actual) => {
  const { runner, port, slot } = opening(expected)
  port.observe.mockResolvedValue({ identity: actual, listener: 'owned' })
  await expect(runner.retireOrphan()).resolves.toEqual({
    kind: 'failed',
    reason: 'ownership-unproven',
  })
  await expect(runner.withProcess(() => 'unreachable')).resolves.toEqual({
    kind: 'failed',
    reason: 'ownership-unproven',
  })
  expect(port.terminate).not.toHaveBeenCalled()
  expect(port.launch).not.toHaveBeenCalled()
  expect(slot.clear).not.toHaveBeenCalled()
})

test('distinguishes confirmed absence from failed termination and keeps the failed identity', async () => {
  const { runner, port, slot } = opening(orphan)
  port.terminate.mockResolvedValueOnce(false)
  await expect(runner.retireOrphan()).resolves.toEqual({
    kind: 'failed',
    reason: 'ownership-unproven',
  })
  expect(slot.clear).not.toHaveBeenCalled()
  port.observe.mockResolvedValueOnce('absent')
  await expect(runner.retireOrphan()).resolves.toEqual({ kind: 'ok', value: undefined })
  expect(slot.clear).toHaveBeenCalledTimes(1)
  expect(port.terminate).toHaveBeenCalledExactlyOnceWith(orphan, 'SIGTERM')
})

test('a lost dispatch acknowledgement leaves the launch fence intact on reopen', async () => {
  const { runner, port, slot, options } = opening('empty')
  port.launch.mockRejectedValueOnce(new Error('private child diagnostics must stay private'))
  const use = vi.fn(() => 'unreachable')
  await expect(runner.withProcess(use)).resolves.toEqual({
    kind: 'failed',
    reason: 'ownership-unproven',
  })
  const reopened = new ProcessingProcess(options, port)
  await expect(reopened.withProcess(use)).resolves.toEqual({
    kind: 'failed',
    reason: 'ownership-unproven',
  })
  expect(port.launch).toHaveBeenCalledTimes(1)
  expect(port.terminate).not.toHaveBeenCalled()
  expect(slot.clear).not.toHaveBeenCalled()
  expect(use).not.toHaveBeenCalled()
})

test('a second runner addressing the same physical data directory cannot admit or retire the first', async () => {
  const { runner, port, options } = opening('empty')
  const alias = new ProcessingProcess(
    { ...options, dataDirectory: resolve('same-directory-alias') },
    port,
  )
  try {
    await expect(runner.withProcess(() => 'first')).resolves.toEqual({
      kind: 'ok',
      value: 'first',
    })
    await expect(alias.withProcess(() => 'unreachable')).resolves.toEqual({
      kind: 'failed',
      reason: 'ownership-unproven',
    })
    await expect(alias.retireOrphan()).resolves.toEqual({
      kind: 'failed',
      reason: 'ownership-unproven',
    })
    expect(port.launch).toHaveBeenCalledTimes(1)
    expect(port.terminate).not.toHaveBeenCalled()
    await runner.stop()
    await expect(alias.withProcess(() => 'replacement')).resolves.toEqual({
      kind: 'ok',
      value: 'replacement',
    })
    expect(port.launch).toHaveBeenCalledTimes(2)
  } finally {
    await alias.stop()
    await runner.stop()
  }
})
