import { spawnSync } from 'node:child_process'

import { expect, it } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import type { DockerReportDriver } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'
import { filesystemMountCheck } from '../../../packages/learn/src/host/practice/service/runner/filesystem-observation.ts'

const isolated = { mountsIsolated: true, devicesIsolated: true, namespacesIsolated: true }
const mountRows = [
  '1 0 0:1 / / ro - overlay overlay rw',
  '2 1 0:2 / /solution rw - tmpfs tmpfs rw',
  '3 1 0:3 / /output rw - tmpfs tmpfs rw',
  '4 1 0:4 / /tmp rw - tmpfs tmpfs rw',
].join('\n')
const nullIdentity = 'character special file|1:3|9|5'
const nullRow = (id: number, name: string) =>
  `\n${id.toString()} 1 0:5 /null /proc/${name} rw,nosuid - tmpfs tmpfs rw`
const kcore = nullRow(5, 'kcore')
const devRows = '\n10 1 0:5 / /dev rw - tmpfs tmpfs rw'
const deviceInterfaces =
  '\n11 10 0:6 / /dev/pts rw - devpts devpts rw\n12 10 0:7 / /dev/mqueue rw - mqueue mqueue rw'

const stubMountObservation = `
reference=$1; target=$2; implementation=$3
stat() {
  [ "$#" -eq 4 ] && [ "$1" = -c ] && [ "$3" = -- ] || return 1
  case "$4" in
    /dev/null) value=$reference ;;
    /proc/kcore) value=$target ;;
    /proc/interrupts|/proc/keys|/proc/latency_stats|/proc/timer_list|/proc/other) value=$reference ;;
    *) return 1 ;;
  esac
  [ -n "$value" ] || return 1
  case "$2" in
    '%F|%t:%T|%i|%Hd:%Ld')
      if [ "$implementation" = busybox ]; then value="\${value%|*}|Hd:Ld"; fi ;;
    '%F|%t:%T|%i|%d') ;;
    *) return 1 ;;
  esac
  printf '%s\\n' "$value"
}
awk() {
  remaining=$#
  for arg do
    shift
    remaining=$((remaining - 1))
    if [ "$remaining" -eq 0 ]; then
      [ "$arg" = /proc/self/mountinfo ] || return 1
    else
      set -- "$@" "$arg"
    fi
  done
  command awk "$@"
}
${filesystemMountCheck}
printf '%s\\n' "$filesystem"`

function observeMounts(
  rows: string,
  target = nullIdentity,
  reference = nullIdentity,
  implementation = 'gnu',
) {
  const result = spawnSync(
    'sh',
    ['-c', stubMountObservation, 'test', reference, target, implementation],
    {
      input: `${rows}\n`,
      encoding: 'utf8',
    },
  )
  expect(result.stderr).toBe('')
  expect(result.status).toBe(0)
  return result.stdout.trimEnd()
}

it.skipIf(process.platform === 'win32')('accepts the measured BusyBox stat identity', () => {
  const identity = 'character special file|1:3|4|65'
  const masks =
    kcore +
    nullRow(6, 'interrupts') +
    nullRow(7, 'keys') +
    nullRow(8, 'latency_stats') +
    nullRow(9, 'timer_list')
  const rows = mountRows + (masks + devRows).replaceAll('0:5', '0:65') + deviceInterfaces
  expect(observeMounts(rows, identity, identity, 'busybox')).toBe('check-dev')
})

it.skipIf(process.platform === 'win32').each([
  ['0:256', '1048576', 'observed'],
  ['8:257', '1050625', 'observed'],
  ['4095:1048575', '4294967295', 'observed'],
  ['8:257', '1050624', 'unavailable'],
  ['4096:0', '1048576', 'unavailable'],
  ['0:1048576', '4294967296', 'unavailable'],
  ['8:0257', '1050625', 'unavailable'],
  ['8:257', '1050625.0', 'unavailable'],
  ['8:257', '01050625', 'unavailable'],
  ['0:65', 'Hd:Ld', 'unavailable'],
])('checks Linux mount device %s against decimal stat device %s', (mount, stat, verdict) => {
  const identity = `character special file|1:3|4|${stat}`
  expect(observeMounts(mountRows + kcore.replace('0:5', mount), identity, identity)).toBe(verdict)
})

it.skipIf(process.platform === 'win32').each([
  ['base layout', '', 'observed'],
  [
    'five exact masks',
    kcore +
      nullRow(6, 'interrupts') +
      nullRow(7, 'keys') +
      nullRow(8, 'latency_stats') +
      nullRow(9, 'timer_list'),
    'observed',
  ],
  ['verified mask with device directories', kcore + devRows + deviceInterfaces, 'check-dev'],
  ['wrong backing device', kcore.replace('0:5', '0:9'), 'unavailable'],
  ['wrong mount root', kcore.replace('/null', '/'), 'unavailable'],
  ['wrong mount class', kcore.replace('- tmpfs', '- proc'), 'unavailable'],
  ['wrong mount flags', kcore.replace('rw,nosuid', 'rw,nodev'), 'unavailable'],
  ['different path', nullRow(5, 'other'), 'unavailable'],
  ['additional writable row', kcore + '\n6 1 0:9 / /elsewhere rw - tmpfs tmpfs rw', 'unavailable'],
  ['nested workspace mount', '\n5 2 0:5 / /solution/nested rw - tmpfs tmpfs rw', 'unavailable'],
  ['device directories missing', kcore + devRows, 'unavailable'],
  ['duplicate workspace mount', '\n5 1 0:5 / /solution rw - tmpfs tmpfs rw', 'unavailable'],
  ['malformed record', '\nrejected record', 'unavailable'],
])('checks the synthetic mount layout: %s', (_case, extra, verdict) => {
  expect(observeMounts(mountRows + extra)).toBe(verdict)
})

it.skipIf(process.platform === 'win32').each([
  ['different inode', 'character special file|1:3|10|5', nullIdentity],
  ['different device', 'character special file|1:3|9|9', nullIdentity],
  ['different device kind', 'symbolic link|1:3|9|5', nullIdentity],
  ['same non-null device', 'character special file|1:5|9|5', 'character special file|1:5|9|5'],
  ['malformed identity', 'character special file|1:3|?|5', 'character special file|1:3|?|5'],
  ['missing mask metadata', '', nullIdentity],
  ['missing reference metadata', nullIdentity, ''],
])('does not trust a null-looking mount with %s', (_case, target, reference) => {
  expect(observeMounts(mountRows + kcore, target, reference)).toBe('unavailable')
})

it.skipIf(process.platform === 'win32').each([
  ['root is writable', '/ / ro', '/ / rw'],
  ['workspace is read-only', '/ /solution rw', '/ /solution ro'],
])('still reports a contrary limit when a mask is verified and %s', (_case, before, after) => {
  expect(observeMounts(mountRows.replace(before, after) + kcore)).toBe('contrary')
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
