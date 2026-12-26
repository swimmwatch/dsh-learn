import { expect, it, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

const target = { kind: 'container', id: 'c1', runId: 'r1' } as const
const owned = { ...target, installationId: 'i1' } as const
const pin = 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5'
const userRecord = (user: string, runId = 'r1') =>
  `\nDSH_PROOF_V1 ${runId} unavailable ${user} unavailable unavailable unavailable\n`
const marker = userRecord('non-root')
const userResult = (state: string) => {
  const other = ['observed', 'contrary'].includes(state) ? 'unavailable' : state
  return {
    evidence: [
      { limit: 'network', state: other, passed: false },
      { limit: 'user', state, passed: state === 'observed' },
      { limit: 'privileges', state: other, passed: false },
      { limit: 'filesystem', state: other, passed: false },
      { limit: 'docker-access', state: other, passed: false },
    ],
    failures: [],
  }
}

function substitute(start: DockerReportDriver['startCheck']) {
  const driver = {
    create: vi.fn<DockerReportDriver['create']>(() => Promise.resolve(owned.id)),
    startCheck: vi.fn(start),
    inspect: vi.fn<DockerReportDriver['inspect']>(() => Promise.resolve(owned)),
    stop: vi.fn<DockerReportDriver['stop']>(async () => {}),
    remove: vi.fn<DockerReportDriver['remove']>(async () => {}),
  }
  return { driver, runner: checkRunner(driver, owned.installationId) }
}

it('collects a split fixture observation from the exact pinned and owned container', async () => {
  const { driver, runner } = substitute((container, started, io) => {
    expect(container).toEqual(owned)
    expect([...io.stdin]).toEqual([])
    started()
    io.stdout(Buffer.from(marker.slice(0, 1)))
    io.stdout(Buffer.from(marker.slice(1)))
    io.exited()
    return Promise.resolve({ exitCode: 0, oomKilled: false })
  })
  expect(await runner.runProof('python', owned.runId)).toEqual(userResult('observed'))
  expect(driver.create).toHaveBeenCalledExactlyOnceWith(
    expect.arrayContaining([
      '--pull=never',
      '--network=none',
      '--label=dsh-learn.installation=i1',
      '--label=dsh-learn.run=r1',
      '--entrypoint=/bin/sh',
      `exercism/python-test-runner@${pin}`,
      'proof',
      'r1',
    ]),
  )
  expect(driver.inspect).toHaveBeenCalledExactlyOnceWith(target)
  expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned)
  expect(driver.remove).toHaveBeenCalledExactlyOnceWith(owned)
})

function sendMarker(stdout: string, stderr = ''): DockerReportDriver['startCheck'] {
  return (_container, started, io) => {
    started()
    io.stdout(Buffer.from(stdout))
    io.stderr(Buffer.from(stderr))
    io.exited()
    return Promise.resolve({ exitCode: 0, oomKilled: false })
  }
}

it.each([
  ['root', userRecord('root'), 'contrary'],
  ['unavailable', userRecord('unavailable'), 'unavailable'],
  ['empty', '', 'missing'],
  ['unrecognised', userRecord('unknown'), 'invalid'],
  ['mismatched run', userRecord('non-root', 'r2'), 'invalid'],
  ['incomplete', marker.slice(0, -1), 'invalid'],
  ['unframed', `x${marker.slice(1)}`, 'invalid'],
  ['oversized', marker.padEnd(2_050), 'invalid'],
  ['unexpected diagnostics', marker, 'invalid', 'unrelated diagnostic'],
])('classifies %s evidence', async (_label, record, state, stderr?: string) => {
  const { runner } = substitute(sendMarker(record, stderr))
  expect(await runner.runProof('python', owned.runId)).toEqual(userResult(state))
})

it.each([
  { ...owned, id: 'foreign' },
  { ...owned, installationId: 'foreign' },
  { ...owned, runId: 'foreign' },
  { ...owned, kind: 'volume' },
  undefined,
] as const)('does not accept a stream without corroborated ownership %#', async (observed) => {
  const { runner, driver } = substitute(sendMarker(marker))
  driver.inspect.mockResolvedValueOnce(observed)
  expect(await runner.runProof('python', owned.runId)).toEqual(userResult('unavailable'))
  expect(driver.stop).not.toHaveBeenCalled()
  expect(driver.remove).not.toHaveBeenCalled()
})

it.each(['unconfirmed exit', 'nonzero exit', 'OOM', 'requested stop'] as const)(
  'does not accept an otherwise valid record after %s',
  async (scenario) => {
    const { runner, driver } = substitute((_container, started, io) => {
      started()
      io.stdout(Buffer.from(marker))
      if (scenario === 'requested stop') expect(runner.stop(owned.runId)).toBe(true)
      if (scenario !== 'unconfirmed exit') io.exited()
      const exitCode = scenario === 'nonzero exit' ? 1 : 0
      return Promise.resolve({ exitCode, oomKilled: scenario === 'OOM' })
    })
    expect(await runner.runProof('python', owned.runId)).toEqual(userResult('unavailable'))
    expect(driver.remove).toHaveBeenCalledExactlyOnceWith(owned)
  },
)

it('keeps bounded fixture evidence independent of exact removal failure', async () => {
  const { runner, driver } = substitute(sendMarker(marker))
  driver.remove.mockRejectedValueOnce(new Error('unrelated diagnostic'))
  expect(await runner.runProof('python', owned.runId)).toEqual({
    ...userResult('observed'),
    failures: [{ kind: 'container', operation: 'remove' }],
  })
})

it('cannot collect proof from a busy runner or fixture-shaped learner output', async () => {
  const { runner } = substitute(sendMarker(marker))
  const ordinary = runner.run({
    language: 'python',
    runId: owned.runId,
    exerciseSlug: 'example',
    solutionPath: 'example.py',
    files: [{ path: 'example.py', contentBase64: 'cGFzcwo=' }],
  })
  expect(await runner.runProof('python', owned.runId)).toEqual(userResult('unavailable'))
  const result = await ordinary
  expect('evidence' in result).toBe(false)
  expect(result.outcome).toMatchObject({ kind: 'failed', reason: 'report-invalid' })
})
