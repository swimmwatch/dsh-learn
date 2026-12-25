import { expect, it } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

const isolated = { mountsIsolated: true, devicesIsolated: true, namespacesIsolated: true }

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
