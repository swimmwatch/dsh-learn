import { spawnSync } from 'node:child_process'

import { expect, it, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'
import { ipcOpenDecision } from '../../../packages/learn/src/host/practice/service/runner/ipc-open-decision.ts'
import type { StopReceipt } from '../../../packages/learn/src/host/practice/service/runner/owned-objects.ts'

const owned = { kind: 'container', id: 'c1', runId: 'r1', installationId: 'i1' } as const
const marker = 'DSH_PROOF_V1 r1 observed non-root observed observed observed'
const capacities = 'observed observed observed observed observed'
const ceilings = `${capacities} unavailable unavailable`
const isolated = { ...owned, dockerExposure: { ipcNamespaceIsolated: true } }
function substitute(startCheck: DockerReportDriver['startCheck']) {
  const driver = {
    create: vi.fn<DockerReportDriver['create']>(() => Promise.resolve(owned.id)),
    startCheck,
    inspect: vi.fn<DockerReportDriver['inspect']>(() => Promise.resolve(isolated)),
    stop: vi.fn<DockerReportDriver['stop']>(async () => {}),
    remove: vi.fn<DockerReportDriver['remove']>(async () => {}),
  }
  return { driver, runner: checkRunner(driver, owned.installationId) }
}

it.each([
  [undefined, true],
  [false, true],
  [true, undefined],
  [true, false],
  [true, true],
])('requires IPC isolation while running and at acceptance (%s, %s)', async (running, after) => {
  const start = report(`\n${marker} ${capacities} denied denied\n`, '', false, running === true)
  const { driver, runner } = substitute(start)
  const exposure = (confirmed?: boolean) =>
    confirmed === undefined
      ? owned
      : { ...owned, dockerExposure: { ipcNamespaceIsolated: confirmed } }
  driver.inspect.mockResolvedValueOnce(owned).mockResolvedValueOnce(exposure(after))
  const { evidence } = await runner.runProof('python', 'r1', 'resources')
  expect(evidence.filter(({ passed }) => passed).map(({ limit }) => limit)).toEqual([
    'memory',
    'cpu',
    'processes',
    ...(running === true && after === true ? ['disk', 'files'] : []),
  ])
})

it('does not start or clean up a resource fixture that is not exactly owned', async () => {
  const start = vi.fn(report(`\n${marker} ${capacities} denied denied\n`))
  const { driver, runner } = substitute(start)
  driver.inspect.mockResolvedValue({ ...isolated, runId: 'foreign' })
  const { evidence } = await runner.runProof('python', 'r1', 'resources')
  expect(evidence.some(({ passed }) => passed)).toBe(false)
  expect(start).not.toHaveBeenCalled()
  expect(driver.stop).not.toHaveBeenCalled()
  expect(driver.remove).not.toHaveBeenCalled()
})
function report(
  stdout: string,
  stderr = '',
  oomKilled = false,
  running = true,
): DockerReportDriver['startCheck'] {
  return async (_container, started, io) => {
    started(running)
    for await (const chunk of io.deferredStdin ?? io.stdin) {
      expect(Buffer.from(chunk).toString()).toBe('1\n')
    }
    io.stdout(Buffer.from(stdout))
    io.stderr(Buffer.from(stderr))
    io.exited()
    return { exitCode: 0, oomKilled }
  }
}
it('separates effective cgroup evidence from missing timer and IPC evidence', async () => {
  const { runner } = substitute(report(`\n${marker} ${ceilings}\n`))
  const { evidence } = await runner.runProof('python', 'r1', 'resources')
  const passed = evidence.filter((check) => check.passed).map((check) => check.limit)
  expect(passed).toEqual(['memory', 'cpu', 'processes'])
  expect(evidence.slice(4, 6).map(({ state }) => state)).toEqual(['unavailable', 'unavailable'])
})
it.each(['unavailable', 'contrary'])(
  'cannot pass capacity with %s writable-area coverage',
  async (state) => {
    const { runner } = substitute(
      report(
        `\nDSH_PROOF_V1 r1 observed non-root observed ${state} observed ${capacities} denied denied\n`,
      ),
    )
    const { evidence } = await runner.runProof('python', 'r1', 'resources')
    expect(evidence.slice(4, 6)).toEqual([
      { limit: 'disk', state, passed: false },
      { limit: 'files', state, passed: false },
    ])
  },
)
it.each([
  ['observed', 'contrary'],
  ['contrary', 'observed'],
  ['observed', 'observed'],
])(
  'requires both attributable IPC denials in addition to each capacity observation %#',
  async (disk, files) => {
    const { runner } = substitute(
      report(`\n${marker} observed observed observed ${disk} ${files} denied denied\n`),
    )
    const { evidence } = await runner.runProof('python', 'r1', 'resources')
    expect(evidence.slice(4, 6)).toEqual([
      { limit: 'disk', state: disk, passed: disk === 'observed' },
      { limit: 'files', state: files, passed: files === 'observed' },
    ])
  },
)

it.each([
  ['unavailable denied', 'unavailable'],
  ['denied unavailable', 'unavailable'],
  ['denied ambiguous', 'unavailable'],
  ['collision denied', 'unavailable'],
  ['denied collision', 'unavailable'],
  ['created denied', 'contrary'],
  ['denied created', 'contrary'],
  ['cleanup-failed denied', 'contrary'],
  ['denied cleanup-failed', 'contrary'],
])('does not pass either capacity verdict with IPC evidence %s', async (ipc, state) => {
  const { runner } = substitute(report(`\n${marker} ${capacities} ${ipc}\n`))
  const { evidence } = await runner.runProof('python', 'r1', 'resources')
  expect(evidence.slice(4, 6)).toEqual([
    { limit: 'disk', state, passed: false },
    { limit: 'files', state, passed: false },
  ])
})

it('sends one fixed exclusive attempt per IPC target, with exact cleanup only on success', async () => {
  const { driver, runner } = substitute(report(`\n${marker} ${capacities} created denied\n`))
  await runner.runProof('python', 'r1', 'resources')
  const args = driver.create.mock.calls[0]?.[0]
  const script = args?.at(-3)
  expect(args).toEqual(expect.arrayContaining(['--ipc=none', '--ulimit=msgqueue=0:0']))
  expect(script?.match(/ipc_open \/dev\/shm\/\.dsh-ipc-proof\b/gu)).toHaveLength(1)
  expect(script).toMatch(
    /ipc_open \/tmp\/\.dsh-ipc-before[^\n]*\n[^\n]*ipc_open \/dev\/mqueue\/\.dsh-ipc-proof[^\n]*\n[^\n]*ipc_open \/tmp\/\.dsh-ipc-after/u,
  )
  expect(script?.match(/rm --/gu)).toHaveLength(1)
  expect(script).toContain(
    'ipc_create() { LC_ALL=C dd if=/dev/null "of=$1" count=0 conv=excl,notrunc status=none 2>&1; }',
  )
  expect(script).toContain('ipc_remove() { rm -- "$1" 2>/dev/null; }')
})

it.skipIf(process.platform === 'win32').each([
  [1, "dd: failed to open 'synthetic': File exists", 0, 'collision', ''],
  [1, 'substituted unclassified error', 0, 'ambiguous', ''],
  [0, '', 0, 'created', 'synthetic\n'],
  [0, '', 1, 'cleanup-failed', 'synthetic\n'],
])(
  'uses exclusive creation evidence before removing a synthetic target %#',
  (open, diagnostic, cleanup, outcome, mutation) => {
    const substituteOpen = `${ipcOpenDecision}
  open_status=$1; diagnostic=$2; cleanup_status=$3
  ipc_create() { printf '%s' "$diagnostic"; return "$open_status"; }
  ipc_remove() { printf '%s\\n' "$1" >&2; return "$cleanup_status"; }
  ipc_open synthetic`
    const result = spawnSync(
      '/bin/sh',
      ['-c', substituteOpen, 'test', String(open), diagnostic, String(cleanup)],
      { encoding: 'utf8' },
    )
    expect(result.status).toBe(0)
    expect(result.stderr).toBe(mutation)
    expect(result.stdout).toBe(`${outcome}\n`)
  },
)

it.each([
  ['contrary contrary contrary contrary contrary unavailable unavailable', 'contrary', false],
  [
    'unavailable unavailable unavailable unavailable unavailable denied denied',
    'unavailable',
    false,
  ],
  [`${capacities} denied`, 'unavailable', false],
  [`${capacities} observed denied`, 'unavailable', false],
  [ceilings, 'unavailable', true],
])(
  'fails closed on contrary, absent, incomplete or OOM evidence %#',
  async (values, state, oom) => {
    const { runner } = substitute(report(`\n${marker} ${values}\n`, '', oom))
    const { evidence } = await runner.runProof('python', 'r1', 'resources')
    expect(evidence.slice(1, 6)).toEqual(
      ['memory', 'cpu', 'processes', 'disk', 'files'].map((limit) => ({
        limit,
        state,
        passed: false,
      })),
    )
  },
)

const exactReport = `${`${marker} ${ceilings}`.padEnd(2_047)}\n`
const exactOutput = ' '.repeat(32_768)
it.each([
  [exactReport, exactOutput, 'observed', 'observed'],
  [exactReport, `${exactOutput} `, 'contrary', 'observed'],
  [`${exactReport} `, exactOutput, 'observed', 'contrary'],
  [`${exactReport.slice(0, -2)}\t\n`, '', 'missing', 'unavailable'],
  [exactReport.replace('non-root', 'invalid!'), '', 'missing', 'unavailable'],
  ['', '', 'missing', 'missing'],
])('checks each stream independently %#', async (stdout, stderr, output, reportState) => {
  const { runner } = substitute(report(stdout ? `\n${stdout}` : '', stderr))
  const { evidence } = await runner.runProof('python', 'r1', 'resources')
  expect(evidence.slice(-2)).toEqual([
    { limit: 'output', state: output, passed: output === 'observed' },
    { limit: 'report', state: reportState, passed: reportState === 'observed' },
  ])
})

const signalStop = { container: owned, termination: 'signal', oomKilled: false } as const
it.each([
  ['deadline', 'observed'],
  ['stop', 'unavailable'],
  ['late stop request', 'unavailable'],
  ['OOM', 'unavailable'],
  ['early exit', 'contrary'],
  ['late natural exit', 'unavailable'],
  ['natural exit before stop', 'unavailable'],
  ['no-op', 'unavailable'],
  ['normal termination', 'unavailable'],
  ['ambiguous termination', 'unavailable'],
  ['missing OOM state', 'unavailable'],
  ['OOM during stop', 'unavailable'],
  ['wrong container', 'unavailable'],
  ['missing container', 'unavailable'],
  ['failed stop', 'unavailable'],
] as const)('distinguishes %s despite a valid framed report', async (scenario, state) => {
  vi.useFakeTimers()
  const now = vi.spyOn(performance, 'now').mockReturnValue(0)
  try {
    const { promise, resolve } = Promise.withResolvers<{ exitCode: number; oomKilled: boolean }>()
    const { runner, driver } = substitute((_container, started, io) => {
      started()
      io.stdout(Buffer.from(`\n${exactReport}`))
      io.stderr(Buffer.from(exactOutput))
      if (scenario === 'late natural exit' || scenario === 'late stop request')
        now.mockReturnValue(15_000)
      if (scenario === 'stop' || scenario === 'late stop request') runner.stop('r1')
      if (scenario === 'early exit' || scenario === 'OOM' || scenario === 'late natural exit') {
        io.exited()
        resolve({ exitCode: 0, oomKilled: scenario === 'OOM' })
      }
      if (scenario === 'natural exit before stop') {
        driver.inspect.mockImplementationOnce(() => {
          io.exited()
          resolve({ exitCode: 0, oomKilled: false })
          return Promise.resolve(isolated)
        })
      }
      return promise
    })
    if (scenario === 'missing container') driver.inspect.mockResolvedValueOnce(undefined)
    const receipts: Partial<Record<typeof scenario, StopReceipt | undefined>> = {
      'no-op': undefined,
      'normal termination': { ...signalStop, termination: 'normal' },
      'ambiguous termination': { ...signalStop, termination: 'unknown' },
      'missing OOM state': { container: owned, termination: 'signal' },
      'OOM during stop': { ...signalStop, oomKilled: true },
      'wrong container': { ...signalStop, container: { ...owned, id: 'foreign' } },
    }
    driver.stop.mockImplementationOnce((): Promise<StopReceipt | undefined> => {
      resolve({ exitCode: 143, oomKilled: scenario === 'OOM during stop' })
      if (scenario === 'failed stop') return Promise.reject(new Error('Stop unconfirmed'))
      return Promise.resolve(scenario in receipts ? receipts[scenario] : signalStop)
    })
    const run = runner.runProof('python', 'r1', 'deadline')
    await vi.advanceTimersByTimeAsync(15_000)
    const { evidence, failures } = await run
    expect(evidence).toEqual([{ limit: 'time', state, passed: state === 'observed' }])
    if (scenario === 'missing container') expect(driver.stop).not.toHaveBeenCalled()
    if (scenario === 'deadline') expect(driver.stop.mock.calls).toEqual([[owned]])
    if (scenario === 'failed stop')
      expect(failures).toEqual([{ kind: 'container', operation: 'stop' }])
  } finally {
    now.mockRestore()
    vi.useRealTimers()
  }
})
