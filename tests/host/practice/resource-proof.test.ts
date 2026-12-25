import { expect, it, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

const owned = { kind: 'container', id: 'c1', runId: 'r1', installationId: 'i1' } as const
const marker = 'DSH_PROOF_V1 r1 observed non-root observed observed observed'
const ceilings = 'observed observed observed observed observed'
function substitute(startCheck: DockerReportDriver['startCheck']) {
  const driver = {
    create: () => Promise.resolve(owned.id),
    startCheck,
    inspect: vi.fn<DockerReportDriver['inspect']>(() => Promise.resolve(owned)),
    stop: vi.fn<DockerReportDriver['stop']>(async () => {}),
    remove: vi.fn<DockerReportDriver['remove']>(async () => {}),
  }
  return { driver, runner: checkRunner(driver, owned.installationId) }
}
function report(stdout: string, stderr = '', oomKilled = false): DockerReportDriver['startCheck'] {
  return (_container, started, io) => {
    started()
    io.stdout(Buffer.from(stdout))
    io.stderr(Buffer.from(stderr))
    io.exited()
    return Promise.resolve({ exitCode: 0, oomKilled })
  }
}
it('separates effective cgroup evidence from missing timer and IPC evidence', async () => {
  const { runner } = substitute(report(`\n${marker} ${ceilings}\n`))
  const { evidence } = await runner.runProof('python', 'r1', 'resources')
  const passed = evidence.filter((check) => check.passed).map((check) => check.limit)
  expect(passed).toEqual(['memory', 'cpu', 'processes'])
  expect(evidence.slice(4, 6).map(({ state }) => state)).toEqual(['unavailable', 'unavailable'])
})
it.each([
  ['contrary contrary contrary contrary contrary', 'contrary', false],
  ['unavailable unavailable unavailable unavailable unavailable', 'unavailable', false],
  ['observed observed observed observed', 'unavailable', false],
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

it.each(['deadline', 'stop', 'OOM', 'early exit', 'failed stop'] as const)(
  'distinguishes %s despite a valid framed report',
  async (scenario) => {
    vi.useFakeTimers()
    try {
      const { promise, resolve } = Promise.withResolvers<{ exitCode: number; oomKilled: boolean }>()
      const { runner, driver } = substitute((_container, started, io) => {
        started()
        io.stdout(Buffer.from(`\n${exactReport}`))
        io.stderr(Buffer.from(exactOutput))
        if (scenario === 'stop') runner.stop('r1')
        if (scenario === 'early exit' || scenario === 'OOM') {
          io.exited()
          resolve({ exitCode: 0, oomKilled: scenario === 'OOM' })
        }
        return promise
      })
      driver.stop.mockImplementationOnce(() => {
        resolve({ exitCode: 0, oomKilled: true })
        return scenario === 'failed stop'
          ? Promise.reject(new Error('Stop unconfirmed'))
          : Promise.resolve()
      })
      const run = runner.runProof('python', 'r1', 'deadline')
      await vi.advanceTimersByTimeAsync(15_000)
      const { evidence } = await run
      const state =
        scenario === 'deadline'
          ? 'observed'
          : scenario === 'early exit'
            ? 'contrary'
            : 'unavailable'
      expect(evidence).toEqual([{ limit: 'time', state, passed: scenario === 'deadline' }])
    } finally {
      vi.useRealTimers()
    }
  },
)
