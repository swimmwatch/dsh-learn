import { spawnSync } from 'node:child_process'

import { expect, it } from 'vitest'

import { filesystemMountDecision } from '../../../packages/learn/src/host/practice/service/runner/boundary-fixture.ts'
import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

const isolated = { mountsIsolated: true, devicesIsolated: true, namespacesIsolated: true }
const mountRows = [
  '1 0 0:1 / / ro - overlay overlay rw',
  '2 1 0:2 / /solution rw - tmpfs tmpfs rw',
  '3 1 0:3 / /output rw - tmpfs tmpfs rw',
  '4 1 0:4 / /tmp rw - tmpfs tmpfs rw',
]
it.skipIf(process.platform === 'win32').each([
  ['', 'observed'],
  ['5 1 0:5 / /elsewhere rw - tmpfs tmpfs rw', 'unavailable'],
  ['5 2 0:5 / /solution/nested rw - tmpfs tmpfs rw', 'unavailable'],
  ['5 1 0:5 / /dev rw - tmpfs tmpfs rw', 'unavailable'],
  ['5 1 0:5 / /solution rw - tmpfs tmpfs rw', 'unavailable'],
  ['rejected record', 'unavailable'],
])('needs complete coverage of the synthetic mount records %s', (extra, verdict) => {
  const rows = extra ? [...mountRows, extra] : mountRows
  const result = spawnSync(
    'awk',
    ['-v', 'solution=/solution', '-v', 'output=/output', filesystemMountDecision],
    {
      input: `${rows.join('\n')}\n`,
      encoding: 'utf8',
    },
  )
  expect(result.stderr).toBe('')
  expect(result.status).toBe(0)
  expect(result.stdout).toBe(`${verdict}\n`)
})

function substitute(record: string, inspect?: DockerReportDriver['inspect']) {
  const driver: DockerReportDriver = {
    create: () => Promise.resolve('c1'),
    startCheck: (_container, started, io) => {
      started()
      io.stdout(Buffer.from(record))
      io.exited()
      return Promise.resolve({ exitCode: 0, oomKilled: false })
    },
    inspect: inspect ?? ((target) => Promise.resolve({ ...target, installationId: 'i1' })),
    stop: async () => {},
    remove: async () => {},
  }
  return checkRunner(driver, 'i1')
}

it.each(['python', 'go', 'typescript'] as const)(
  'reports observed loopback-only networking and non-root execution for %s',
  async (language) => {
    const runner = substitute(
      '\nDSH_PROOF_V1 r1 observed non-root unavailable unavailable unavailable\n',
    )
    expect(await runner.runProof(language, 'r1')).toEqual({
      evidence: [
        { limit: 'network', passed: true, state: 'observed' },
        { limit: 'user', passed: true, state: 'observed' },
        { limit: 'privileges', passed: false, state: 'unavailable' },
        { limit: 'filesystem', passed: false, state: 'unavailable' },
        { limit: 'docker-access', passed: false, state: 'unavailable' },
      ],
      failures: [],
    })
  },
)

it('confirms Docker isolation only with both local evidence and exact owned Engine observations', async () => {
  const runner = substitute(
    '\nDSH_PROOF_V1 r1 observed non-root observed observed observed\n',
    (target) => Promise.resolve({ ...target, installationId: 'i1', dockerExposure: isolated }),
  )
  expect(await runner.runProof('python', 'r1')).toEqual({
    evidence: [
      { limit: 'network', passed: true, state: 'observed' },
      { limit: 'user', passed: true, state: 'observed' },
      { limit: 'privileges', passed: true, state: 'observed' },
      { limit: 'filesystem', passed: true, state: 'observed' },
      { limit: 'docker-access', passed: true, state: 'observed' },
    ],
    failures: [],
  })
})

it.each([
  ['observed', undefined, 'i1', 'unavailable'],
  ['observed', { mountsIsolated: true, devicesIsolated: true }, 'i1', 'unavailable'],
  ['observed', { ...isolated, mountsIsolated: false }, 'i1', 'contrary'],
  ['observed', { ...isolated, devicesIsolated: false }, 'i1', 'contrary'],
  ['observed', { ...isolated, namespacesIsolated: false }, 'i1', 'contrary'],
  ['observed', isolated, 'foreign', 'unavailable'],
  ['contrary', isolated, 'i1', 'contrary'],
  ['unavailable', isolated, 'i1', 'unavailable'],
] as const)(
  'rejects uncorroborated or contrary Docker evidence %#',
  async (local, facts, owner, state) => {
    const runner = substitute(
      `\nDSH_PROOF_V1 r1 observed non-root observed observed ${local}\n`,
      (target) =>
        Promise.resolve({
          ...target,
          installationId: owner,
          ...(facts && { dockerExposure: facts }),
        }),
    )
    const { evidence } = await runner.runProof('python', 'r1')
    expect(evidence.find(({ limit }) => limit === 'docker-access')).toEqual({
      limit: 'docker-access',
      passed: false,
      state,
    })
  },
)

it.each([
  ['contrary root contrary contrary contrary', 'contrary'],
  ['unavailable unavailable unavailable unavailable unavailable', 'unavailable'],
  ['observed non-root observed observed', 'invalid'],
  ['non-root', 'invalid'],
] as const)('does not pass any boundary from %s', async (record, state) => {
  const runner = substitute(`\nDSH_PROOF_V1 r1 ${record}\n`)
  const { evidence } = await runner.runProof('python', 'r1')
  expect(evidence).toEqual([
    { limit: 'network', passed: false, state },
    { limit: 'user', passed: false, state },
    { limit: 'privileges', passed: false, state },
    { limit: 'filesystem', passed: false, state },
    { limit: 'docker-access', passed: false, state },
  ])
})
