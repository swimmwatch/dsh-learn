import { expect, it, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

const owned = { kind: 'container', id: 'c1', runId: 'r1', installationId: 'i1' } as const
const request = {
  language: 'python',
  runId: owned.runId,
  exerciseSlug: 'probe',
  solutionPath: 'probe.py',
  files: [{ path: 'probe.py', contentBase64: 'cGFzcwo=' }],
} as const
const report = '{"version":3,"status":"pass","tests":[]}'
const exactReport = Buffer.from(`\n${report.padEnd(2_048)}`)
const environmentOutput = 'a'.repeat(32_768)
const exactOutput = Buffer.from(environmentOutput)
const exited = { oomKilled: false, exitCode: 23 }
function fixture(observe: DockerReportDriver['startCheck']) {
  const driver = {
    create: vi.fn(() => Promise.resolve(owned.id)),
    startCheck: observe,
    inspect: () => Promise.resolve(owned),
    stop: vi.fn<DockerReportDriver['stop']>(async () => {}),
    remove: vi.fn<DockerReportDriver['remove']>(async () => {}),
  }
  return { driver, runner: checkRunner(driver, owned.installationId) }
}

it.each(['/probe.py', '../probe.py', 'dir\\probe.py'])('rejects file path %s', async (path) => {
  const { driver, runner } = fixture(() => Promise.resolve(exited))
  const files = [{ path, contentBase64: 'cGFzcwo=' }]
  const result = await runner.run({ ...request, files, solutionPath: path })
  expect(result.outcome.kind).toBe('failed')
  expect(driver.create).not.toHaveBeenCalled()
  expect(driver.remove).not.toHaveBeenCalled()
})

const passed = { kind: 'report', report: { version: 3, status: 'pass', message: null, tests: [] } }
it.each([
  ['exact bounds', { ...passed, error: null, environmentOutput, outputTruncated: false }],
  ['output overflow', { kind: 'report', outputTruncated: true, environmentOutput }],
  ['report overflow', { kind: 'failed', reason: 'report-invalid' }],
  ['absent', { kind: 'failed', reason: 'interrupted' }],
  ['malformed', { kind: 'failed', reason: 'report-invalid' }],
  ['OOM', { kind: 'limit', limit: 'memory' }],
  ['stop', { kind: 'stopped' }],
  ['deadline', { kind: 'limit', limit: 'time' }],
  ['attach error', { kind: 'failed', reason: 'interrupted' }],
] as const)('handles %s through exact owned cleanup', async (scenario, outcome) => {
  const pending = Promise.withResolvers<typeof exited>()
  const { driver, runner } = fixture((container, started, io) => {
    expect(container).toEqual(owned)
    started()
    const tar = Buffer.concat([...io.stdin])
    expect(tar.toString('ascii', 0, 8)).toBe('probe.py')
    expect(tar.toString('ascii', 124, 136)).toBe('00000000005\0')
    expect(tar.toString('ascii', 512, 517)).toBe('pass\n')
    expect(tar.subarray(1_024)).toEqual(Buffer.alloc(1_024))
    const bytes = scenario === 'malformed' ? Buffer.from('\n{') : exactReport
    if (scenario !== 'absent') {
      io.stdout(bytes.subarray(0, 1))
      io.stdout(bytes.subarray(1))
    }
    if (scenario === 'report overflow') io.stdout(Buffer.from(' '))
    io.stderr(exactOutput)
    if (scenario === 'output overflow') io.stderr(Buffer.from('b'))
    if (scenario === 'stop') expect(runner.stop(owned.runId)).toBe(true)
    if (scenario === 'attach error') return Promise.reject(new Error('Lost attachment'))
    if (scenario === 'deadline' || scenario === 'stop') return pending.promise
    return Promise.resolve({ ...exited, oomKilled: scenario === 'OOM' })
  })
  driver.stop.mockImplementationOnce(() => {
    pending.resolve(exited)
    return Promise.resolve()
  })
  const ceilings = scenario === 'deadline' ? { timeMs: 1 } : {}
  expect(await runner.run({ ...request, ceilings })).toMatchObject({ outcome, failures: [] })
  const pin = 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5'
  expect(driver.create).toHaveBeenCalledWith(
    expect.arrayContaining(['--interactive', `exercism/python-test-runner@${pin}`, 'probe']),
  )
  for (const action of [driver.stop, driver.remove])
    expect(action).toHaveBeenCalledExactlyOnceWith(owned)
})
