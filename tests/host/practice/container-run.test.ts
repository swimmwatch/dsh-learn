import { expect, it, vi } from 'vitest'

import { ContainerRunner } from '../../../packages/learn/src/host/practice/service/runner/container-run.ts'
import { containerSettings } from '../../../packages/learn/src/host/practice/service/runner/container-settings.ts'
import {
  type DockerCheckDriver,
  reportContainerArgs,
} from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'
import type { InventoryObject } from '../../../packages/learn/src/host/practice/service/runner/owned-objects.ts'
import { runnerProfile } from '../../../packages/learn/src/host/practice/service/runner/runner-profiles.ts'

const installationId = 'installation-1'
const owned = { kind: 'container', id: 'check-1', runId: 'run-1', installationId } as const

it('exposes immutable workspace limits to language profile consumers', () => {
  const workspace = runnerProfile('python')?.workspace
  expect(workspace).toBeDefined()
  expect(Object.isFrozen(workspace)).toBe(true)
  expect(Object.values(workspace ?? {}).map(Object.isFrozen)).toEqual([true, true, true])
})

it.each([
  {
    language: 'go',
    user: '1000:1000',
    timeMs: 20_000,
    memory: 1_073_741_824,
    reportBytes: 1_048_576,
    outputSize: 67_108_864,
    tmpMode: 'mode=1777,exec',
    extraEnv: '--env=GOCACHE=/home/appuser/.cache/go-build --env=GODEBUG=goindex=0',
    pin: 'sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565',
  },
  {
    language: 'python',
    user: '65534:65534',
    timeMs: 15_000,
    memory: 536_870_912,
    reportBytes: 2_048,
    outputSize: 67_108_864,
    tmpMode: 'mode=1777',
    extraEnv: '',
    pin: 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5',
  },
  {
    language: 'typescript',
    user: '65534:65534',
    timeMs: 40_000,
    memory: 1_073_741_824,
    reportBytes: 8_192,
    outputSize: 402_653_184,
    tmpMode: 'mode=1777',
    extraEnv: ['--env=NODE_OPTIONS', '--max-old-space-size=4096'].join('='),
    pin: 'sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4',
  },
] as const)(
  'allows execution only in the bounded Go temporary workspace ($language)',
  ({ language, user, timeMs, memory, reportBytes, outputSize, tmpMode, extraEnv, pin }) => {
    const settings = containerSettings(language, installationId, 'run-1', {})
    if (!settings) throw new Error('Expected shipped container settings')
    const flags = `create --pull=never --platform=linux/amd64 --user=${user}
        --network=none --ipc=none --ulimit=msgqueue=0:0 --cap-drop=ALL
        --security-opt=no-new-privileges --read-only --log-driver=none --no-healthcheck
        --stop-timeout=0 --memory=${String(memory)} --memory-swap=${String(memory)}
        --cpus=1 --pids-limit=256 --tmpfs=/solution:rw,size=16777216,nr_inodes=1000,mode=1777
        --tmpfs=/output:rw,size=${String(outputSize)},nr_inodes=20000,mode=1777
        --tmpfs=/tmp:rw,size=536870912,nr_inodes=20000,${tmpMode} --env=HOME=/tmp ${extraEnv}
        --label=dsh-learn.installation=installation-1 --label=dsh-learn.run=run-1`.split(/\s+/u)
    const image = `exercism/${language}-test-runner@${pin}`
    expect(settings).toEqual({
      timeMs,
      streams: { outputBytes: 32_768, reportBytes },
      args: [...flags, '--entrypoint=/bin/true', image],
    })
    expect(reportContainerArgs(settings.args, ['check', 'fixture'])).toEqual([
      ...flags,
      '--interactive',
      '--entrypoint=/bin/sh',
      image,
      '-c',
      expect.stringMatching(/^tar -x /u),
      'check',
      'fixture',
    ])
  },
)

function fixture() {
  const inventory = new Map<string, InventoryObject>()
  inventory.set('foreign', { ...owned, id: 'foreign', installationId: 'another-installation' })
  let sequence = 0
  const driver = {
    create: vi.fn<DockerCheckDriver['create']>((args) => {
      const id = `check-${String(++sequence)}`
      const runId =
        args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
      inventory.set(id, { ...owned, id, runId })
      return Promise.resolve(id)
    }),
    start: vi.fn<DockerCheckDriver['start']>((_container, _bounds, onStarted) => {
      onStarted()
      return Promise.resolve()
    }),
    inspect: vi.fn<DockerCheckDriver['inspect']>(({ id }) => Promise.resolve(inventory.get(id))),
    stop: vi.fn<DockerCheckDriver['stop']>(async () => {}),
    remove: vi.fn<DockerCheckDriver['remove']>(({ id }) => {
      inventory.delete(id)
      return Promise.resolve()
    }),
  }
  return { driver, runner: new ContainerRunner(driver, installationId), inventory }
}

it('creates a fresh pinned and restricted container without pulling or mounting host folders', async () => {
  const { driver, runner } = fixture()
  const result = await runner.run('python', 'run-1')
  expect(result).toEqual({ outcome: { kind: 'completed' }, failures: [] })
  const pin = 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5'
  const tmp = ['--tmpfs=/tmp:rw,size=536870912', 'nr_inodes=20000,mode=1777'].join(',')
  expect(driver.create).toHaveBeenCalledExactlyOnceWith(
    `create --pull=never --platform=linux/amd64 --user=65534:65534
        --network=none --ipc=none --ulimit=msgqueue=0:0 --cap-drop=ALL
        --security-opt=no-new-privileges --read-only --log-driver=none --no-healthcheck
        --stop-timeout=0 --memory=536870912 --memory-swap=536870912 --cpus=1 --pids-limit=256
        --tmpfs=/solution:rw,size=16777216,nr_inodes=1000,mode=1777
        --tmpfs=/output:rw,size=67108864,nr_inodes=20000,mode=1777
        ${tmp} --env=HOME=/tmp
        --label=dsh-learn.installation=installation-1 --label=dsh-learn.run=run-1
        --entrypoint=/bin/true
        exercism/python-test-runner@${pin}`.split(/\s+/u),
  )
  const bounds = { outputBytes: 32_768, reportBytes: 2_048 }
  expect(driver.start).toHaveBeenCalledExactlyOnceWith(
    owned,
    bounds,
    expect.any(Function),
    expect.any(Function),
  )
  expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned)
  expect(driver.remove).toHaveBeenCalledExactlyOnceWith(owned)
})

it('counts work from confirmed start, stops the container and clamps raised ceilings', async () => {
  vi.useFakeTimers()
  try {
    const { driver, runner, inventory } = fixture()
    const confirmStart = Promise.withResolvers<() => void>()
    const exited = Promise.withResolvers<undefined>()
    let running = false
    driver.start.mockImplementationOnce((_container, _bounds, started) => {
      confirmStart.resolve(() => {
        running = true
        started()
      })
      return exited.promise
    })
    driver.stop.mockImplementationOnce(() => {
      running = false
      exited.resolve(undefined)
      return Promise.resolve()
    })
    const run = runner.run('python', 'run-1', { timeMs: 99_000, memoryBytes: 2 ** 30 })
    const started = await confirmStart.promise
    expect((await runner.run('python', 'run-2')).outcome).toEqual({ kind: 'busy' })
    await vi.advanceTimersByTimeAsync(15_000)
    expect(driver.stop).not.toHaveBeenCalled()
    started()
    await vi.advanceTimersByTimeAsync(14_999)
    expect(running).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(await run).toEqual({ outcome: { kind: 'limit', limit: 'time' }, failures: [] })
    expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned)
    expect(running).toBe(false)
    expect([...inventory.keys()]).toEqual(['foreign'])
    expect(driver.create.mock.calls[0]?.[0]).toContain('--memory=536870912')
    expect((await runner.run('python', 'run-2')).outcome).toEqual({ kind: 'completed' })
    expect(driver.start.mock.calls.map(([container]) => container.id)).toEqual([
      'check-1',
      'check-2',
    ])
  } finally {
    vi.useRealTimers()
  }
})

it.each(['before confirmation', 'while running', 'past deadline'])(
  'stops only the selected exact container (%s)',
  async (when) => {
    const { driver, runner, inventory } = fixture()
    const now = vi.spyOn(performance, 'now').mockReturnValue(0)
    const started = Promise.withResolvers<() => void>()
    const exited = Promise.withResolvers<undefined>()
    driver.start.mockImplementationOnce((_container, _bounds, onStarted) => {
      started.resolve(onStarted)
      return exited.promise
    })
    const run = runner.run('python', 'run-1')
    const confirmStart = await started.promise
    if (when !== 'before confirmation') confirmStart()
    driver.stop.mockImplementationOnce(() => {
      if (when === 'before confirmation') confirmStart()
      exited.resolve(undefined)
      return Promise.resolve()
    })
    const late = when === 'past deadline'
    now.mockReturnValue(late ? 15_000 : 0)
    expect(runner.stop('foreign')).toBe(false)
    expect(runner.stop('run-1')).toBe(true)
    expect(runner.stop('run-1')).toBe(false)
    const outcome = late ? { kind: 'limit', limit: 'time' } : { kind: 'stopped' }
    expect(await run).toEqual({ outcome, failures: [] })
    now.mockRestore()
    expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned)
    expect([...inventory.keys()]).toEqual(['foreign'])
  },
)

it('preserves the failed check outcome and admits no other check after failed termination', async () => {
  const { driver, runner } = fixture()
  driver.start.mockRejectedValueOnce(new Error('Driver error'))
  driver.stop.mockRejectedValueOnce(new Error('Stop error'))
  expect(await runner.run('python', 'run-1')).toEqual({
    outcome: { kind: 'failed', reason: 'interrupted' },
    failures: [{ kind: 'container', operation: 'stop' }],
  })
  expect(driver.remove).not.toHaveBeenCalled()
  expect(runner.stop('run-1')).toBe(false)
  expect((await runner.run('go', 'run-2')).outcome).toEqual({ kind: 'busy' })
  expect(driver.create).toHaveBeenCalledOnce()
})

it('admits a fresh check when the exact container stopped but removal failed', async () => {
  const { driver, runner, inventory } = fixture()
  driver.start.mockRejectedValueOnce(new Error('Driver error'))
  driver.remove.mockRejectedValueOnce(new Error('Remove error'))
  expect(await runner.run('python', 'run-1')).toEqual({
    outcome: { kind: 'failed', reason: 'interrupted' },
    failures: [{ kind: 'container', operation: 'remove' }],
  })
  expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned)
  expect((await runner.run('python', 'run-2')).outcome).toEqual({ kind: 'completed' })
  expect([...inventory.keys()]).toEqual(['foreign', 'check-1'])
})

it('removes a container created after stop without starting it', async () => {
  const { driver, runner, inventory } = fixture()
  const created = Promise.withResolvers<string>()
  driver.create.mockReturnValueOnce(created.promise)
  const run = runner.run('python', 'run-1', { memoryBytes: 2 ** 28 })
  expect(runner.stop('run-1')).toBe(true)
  inventory.set('check-1', owned)
  created.resolve('check-1')
  expect(await run).toEqual({ outcome: { kind: 'stopped' }, failures: [] })
  expect(driver.create.mock.calls[0]?.[0]).toContain('--memory-swap=268435456')
  expect(driver.start).not.toHaveBeenCalled()
  expect(driver.remove).toHaveBeenCalledExactlyOnceWith(owned)
})

it('does not start a check with invalid limits or a missing container identity', async () => {
  const { driver, runner } = fixture()
  const outcome = { kind: 'failed', reason: 'interrupted' }
  expect((await runner.run('python', 'run-1', { timeMs: 0 })).outcome).toEqual(outcome)
  expect(driver.create).not.toHaveBeenCalled()
  driver.create.mockResolvedValueOnce('')
  expect((await runner.run('python', 'run-1')).outcome).toEqual(outcome)
  expect(driver.start).not.toHaveBeenCalled()
})
