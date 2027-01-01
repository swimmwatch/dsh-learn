import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { mkdir, mkdtempDisposable, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { test } from 'vitest'

import type { DisposableProcField, DisposableProcReader, StopEffects } from '../../scripts/stand.ts'
import {
  confirmReadyListener,
  observeDisposableHome,
  requireRetiredDisposableRun,
  stopRecordedStand,
  verifyDisposableReset,
  verifyPublishedNamespace,
  withDisposableLifecycle,
} from '../../scripts/stand.ts'

const scope = {
  runner: '/fixture/checkout/scripts/stand/serve.ts',
  root: '/fixture/checkout/.local/stand',
  home: '/fixture/checkout/.local/stand/dsh-home',
  defaultPort: 43180,
}
const state = {
  pid: 51234,
  port: 43210,
  log: '',
  stopRun: 'd4961b6f-11fd-4f58-bf55-088f7bb8e03b',
  sampleRun: 'f4961b6f-11fd-4f58-bf55-088f7bb8e03b',
}
const launcher = {
  pid: 51234,
  group: 51234,
  session: 51234,
  birth: '544981',
  runner: '/fixture/checkout/scripts/stand/serve.ts',
  root: '/fixture/checkout/.local/stand',
  home: '/fixture/checkout/.local/stand/dsh-home',
  stopRun: 'd4961b6f-11fd-4f58-bf55-088f7bb8e03b',
  launchArgs: ['--sample-run', state.sampleRun, '--', 'dsh', '--port', '43210'],
}

/**
 * Record stop, port proof and cleanup separately so a test can detect successful reporting
 * before ownership checks or cleanup, without using a real process or port.
 * @param overrides - Individual observations or effects replaced by the case under test.
 * @returns Fake effects and a single ordered receipt trace.
 */
function standFixture(overrides: Partial<StopEffects> = {}) {
  const receipts: string[] = []
  const effects: StopEffects = {
    inspect: (pid) => (pid === 51234 ? launcher : undefined),
    sessionMembers: () => [],
    homeProcesses: () => ({ pids: [], unreadable: false }),
    requestStop(run) {
      receipts.push(`request-stop:${run}`)
      return Promise.resolve(true)
    },
    waitGone: (pids) => Promise.resolve(pids().length === 0),
    hasLaunchUrl: () => false,
    portFree(port) {
      receipts.push(`port:${String(port)}`)
      return Promise.resolve(true)
    },
    cleanup: {
      verify: () => receipts.push('verify-cleanup'),
      removeSample: (sampleRun) => receipts.push(`delete-sample:${sampleRun ?? ''}`),
      removeLaunchUrl: () => receipts.push('delete-launch-url'),
      removeState: () => receipts.push('delete-state'),
    },
    reportStopped: () => receipts.push('report-success'),
    ...overrides,
  }
  return { receipts, effects }
}

const refused = { message: 'stand process ownership could not be verified; refusing to stop' }
const lockHeld = {
  message:
    'stand lifecycle lock .local/stand/lifecycle.lock is held by another stand command or left over from an interrupted one; refusing to continue',
}
const stop = (record: unknown, effects: StopEffects) =>
  stopRecordedStand(() => record, scope, effects)

const namespaceState = { ...state, namespaceBirth: '544981' }
const namespaceLauncher = { ...launcher, namespaceInit: true }
const namespaceRecord = { phase: 'launching', run: state.stopRun, port: 43210 } as const

test('a proved namespace retires the exact init without reading unrelated environments', async () => {
  let initAlive = true
  const { receipts, effects } = standFixture({
    inspect: () => namespaceLauncher,
    sessionMembers: () => assert.fail('the process group is not the workload boundary'),
    homeProcesses: () => assert.fail('an unrelated denied environment is outside the workload'),
    requestStop(run) {
      receipts.push(`request-stop:${run}`)
      initAlive = false
      return Promise.resolve(true)
    },
  })
  await stop(namespaceState, {
    ...effects,
    namespace: {
      record: namespaceRecord,
      process: () => (initAlive ? namespaceLauncher : undefined),
      retire: (port) => receipts.push(`retire-namespace:${String(port)}`),
    },
  })
  assert.deepEqual(receipts, [
    'request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b',
    'port:43210',
    'verify-cleanup',
    'delete-sample:f4961b6f-11fd-4f58-bf55-088f7bb8e03b',
    'delete-launch-url',
    'retire-namespace:43210',
    'delete-state',
    'report-success',
  ])
})

test.each([
  { name: 'missing lifecycle record', proof: undefined },
  { name: 'unconfirmed preparation', proof: { phase: 'preparing', port: 43210 } as const },
  { name: 'superseded retirement record', proof: { phase: 'retired', port: 43210 } as const },
  { name: 'another recorded port', proof: { ...namespaceRecord, port: 43211 } },
  { name: 'another recorded nonce', proof: { ...namespaceRecord, run: state.sampleRun } },
])(
  'a namespace run with $name refuses rather than falling back to legacy stop',
  async ({ proof }) => {
    const { receipts, effects } = standFixture({ inspect: () => namespaceLauncher })
    await assert.rejects(
      stop(namespaceState, {
        ...effects,
        namespace: { record: proof, process: () => undefined, retire: () => assert.fail() },
      }),
      refused,
    )
    assert.deepEqual(receipts, [])
  },
)

test.each([{ namespaceInit: false }, { birth: '544999' }, { pid: 51238 }])(
  'namespace ownership cannot be inferred from launch arguments or the recorded group: %j',
  async (mismatch) => {
    const { receipts, effects } = standFixture({
      inspect: () => ({ ...namespaceLauncher, ...mismatch }),
    })
    await assert.rejects(
      stop(namespaceState, {
        ...effects,
        namespace: {
          record: namespaceRecord,
          process: () => undefined,
          retire: () => assert.fail(),
        },
      }),
      refused,
    )
    assert.deepEqual(receipts, [])
  },
)

test('an unpublished namespace launch refuses even with no state or launch URL', async () => {
  const { receipts, effects } = standFixture({ inspect: () => assert.fail() })
  await assert.rejects(
    stop(undefined, {
      ...effects,
      namespace: { record: namespaceRecord, process: () => undefined, retire: () => assert.fail() },
    }),
    refused,
  )
  assert.deepEqual(receipts, [])
})

test('an acknowledged stop with a live namespace init retains the run and the port fence', async () => {
  const { receipts, effects } = standFixture({ inspect: () => namespaceLauncher })
  await assert.rejects(
    stop(namespaceState, {
      ...effects,
      namespace: {
        record: namespaceRecord,
        process: () => namespaceLauncher,
        retire: () => assert.fail(),
      },
    }),
    refused,
  )
  assert.deepEqual(receipts, ['request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b'])
})

test('an init that disappears without a stop acknowledgement does not authorize retirement', async () => {
  const { receipts, effects } = standFixture({
    inspect: () => namespaceLauncher,
    requestStop: () => Promise.resolve(false),
  })
  await assert.rejects(
    stop(namespaceState, {
      ...effects,
      namespace: {
        record: namespaceRecord,
        process: () => assert.fail(),
        retire: () => assert.fail(),
      },
    }),
    refused,
  )
  assert.deepEqual(receipts, [])
})

test('a live unproved disposable process gets no stop effects', async () => {
  const { receipts, effects } = standFixture({ inspect: () => undefined })
  await assert.rejects(stop(state, effects), refused)
  assert.deepEqual(receipts, [])
})

test.each([
  ['a recycled PID from the same checkout', { stopRun: 'cf846e7d-9270-48d3-9377-1b7a99596abc' }],
  ['another reported PID', { pid: 51235 }],
  ['another group', { group: 51235 }],
  ['another session', { session: 51235 }],
  ['another launcher', { runner: '/fixture/foreign/scripts/stand/serve.ts' }],
  ['another root', { root: '/fixture/foreign/.local/stand' }],
  ['another home', { home: '/fixture/foreign/.local/stand/dsh-home' }],
  ['a missing process run mark', { stopRun: undefined }],
  [
    'another port',
    { launchArgs: ['--sample-run', state.sampleRun, '--', 'dsh', '--port', '43211'] },
  ],
  ['an unavailable port', { launchArgs: ['--sample-run', state.sampleRun, '--', 'dsh'] }],
  ['an omitted sample run', { launchArgs: ['--', 'dsh', '--port', '43210'] }],
  [
    'another sample run',
    { launchArgs: ['--sample-run', launcher.stopRun, '--', 'dsh', '--port', '43210'] },
  ],
])('refuses %s without effects', async (_label, mismatch) => {
  const { receipts, effects } = standFixture({ inspect: () => ({ ...launcher, ...mismatch }) })
  await assert.rejects(stop(state, effects), refused)
  assert.deepEqual(receipts, [])
})

test('refuses stale, legacy and invalid records without effects', async () => {
  const stale = standFixture({ inspect: () => undefined })
  await assert.rejects(stop(state, stale.effects), refused)
  assert.deepEqual(stale.receipts, [])

  const { receipts, effects } = standFixture({
    inspect: () => assert.fail('an invalid record must not select a process'),
  })
  const legacy = { pid: 51234, port: 43210, log: '' }
  await assert.rejects(stop(legacy, effects), refused)
  await assert.rejects(stop(null, effects), refused)
  await assert.rejects(stop([state], effects), refused)
  await assert.rejects(stop({ ...state, pid: -51234 }, effects), refused)
  await assert.rejects(stop({ ...state, port: '43210' }, effects), refused)
  await assert.rejects(stop({ ...state, port: 0 }, effects), refused)
  await assert.rejects(stop({ ...state, log: null }, effects), refused)
  await assert.rejects(stop({ ...state, sampleRun: undefined }, effects), refused)
  await assert.rejects(stop({ ...state, sampleRun: null }, effects), refused)
  await assert.rejects(stop({ ...state, extra: true }, effects), refused)
  assert.deepEqual(receipts, [])
})

test.each([
  () => {
    const parsed: unknown = JSON.parse('invalid pretend-private-state-content')
    return parsed
  },
  () => {
    throw new Error('could not read /private/fixture/stand-state')
  },
])('maps unreadable stop records to the fixed safe refusal', async (read) => {
  const { receipts, effects } = standFixture({
    inspect: () => assert.fail('an unreadable record must not select a process'),
  })
  await assert.rejects(stopRecordedStand(read, scope, effects), refused)
  assert.deepEqual(receipts, [])
})

test('a verified legacy launcher can stop, but a negative home scan cannot clear that run', async () => {
  let delivered = false
  const { receipts, effects } = standFixture({
    sessionMembers: () => (delivered ? [] : [launcher]),
    homeProcesses: () =>
      observeDisposableHome(scope.home, 1201, {
        pids: () => (delivered ? [51238] : [51234, 51238]),
        open: (pid) =>
          pid === 51234
            ? processEntry((field) => {
                if (field === 'stat') return launcherStat
                if (field === 'status') return sameUid
                return 'DSH_HOME=/fixture/checkout/.local/stand/dsh-home\0'
              })
            : processEntry(neighboringHome),
      }),
    requestStop(run) {
      receipts.push(`request-stop:${run}`)
      delivered = true
      return Promise.resolve(true)
    },
  })
  await assert.rejects(stop(state, effects), {
    message: 'stand launcher stopped; home ownership could not be verified; state preserved',
  })
  assert.deepEqual(receipts, ['request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b', 'port:43210'])
})

test('requires exact sample omission for an ordinary launch', async () => {
  const ordinary = {
    pid: 51234,
    port: 43210,
    log: '',
    stopRun: state.stopRun,
    namespaceBirth: '544981',
  }
  const namespace = { record: namespaceRecord, process: () => undefined, retire() {} }
  const unexpectedSample = standFixture({ inspect: () => namespaceLauncher, namespace })
  await assert.rejects(stop(ordinary, unexpectedSample.effects), refused)
  assert.deepEqual(unexpectedSample.receipts, [])
  const { receipts, effects } = standFixture({
    inspect: () => ({ ...namespaceLauncher, launchArgs: ['--', 'dsh', '--port', '43210'] }),
    namespace,
  })
  await stop(ordinary, effects)
  assert.deepEqual(receipts, [
    'request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b',
    'port:43210',
    'verify-cleanup',
    'delete-sample:',
    'delete-launch-url',
    'delete-state',
    'report-success',
  ])
})

test('a process change between selection and signaling prevents every stop effect', async () => {
  let observations = 0
  const { receipts, effects } = standFixture({
    inspect: () => (observations++ === 0 ? launcher : { ...launcher, birth: '544999' }),
  })
  await assert.rejects(stop(state, effects), refused)
  assert.deepEqual(receipts, [])
})

test('a stopped or replaced launcher at delivery cannot authorize any stop effect', async () => {
  const { receipts, effects } = standFixture({ requestStop: () => Promise.resolve(false) })
  await assert.rejects(stop(state, effects), refused)
  assert.deepEqual(receipts, [])
})

const sessionMember = { pid: 51238, group: 51238, session: 51234, birth: '544982' }

function deniedObservation(): never {
  throw Object.assign(new Error('unreadable /private/fixture/environment'), { code: 'EACCES' })
}

function missingObservation(): never {
  throw Object.assign(new Error('missing /private/fixture/process'), { code: 'ENOENT' })
}

const launcherStat = '51234 (fixture) S 1 51234 51234 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 544981'
const liveStat = '51238 (fixture) S 1 51238 51238 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 544982'
const zombieStat = '51238 (fixture) Z 1 51238 51238 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 544982'
const sameUid = 'Uid:\t1201\t1201\t1201\t1201\n'

function neighboringHome(field: DisposableProcField): string {
  if (field === 'stat') return liveStat
  if (field === 'status') return sameUid
  return 'DSH_HOME=/fixture/checkout/.local/stand/dsh-home-other\0'
}

const processEntry = (read: (field: DisposableProcField) => string) => ({
  read,
  [Symbol.dispose]() {},
})

function syntheticProc(read: (field: DisposableProcField) => string): DisposableProcReader {
  return {
    pids: () => [51238],
    open: () => processEntry(read),
  }
}

test.each(['before', 'after'])(
  'an unreadable same-UID candidate %s delivery allows only the exact stop, not cleanup',
  async (when) => {
    const proc = syntheticProc((field) => {
      if (field === 'stat') return liveStat
      if (field === 'status') return sameUid
      return deniedObservation()
    })
    let probes = 0
    const { receipts, effects } = standFixture({
      homeProcesses: () =>
        when === 'after' && probes++ === 0
          ? { pids: [], unreadable: false }
          : observeDisposableHome(scope.home, 1201, proc),
    })
    await assert.rejects(stop(state, effects), {
      message: 'stand launcher stopped; home ownership could not be verified; state preserved',
    })
    assert.deepEqual(receipts, ['request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b', 'port:43210'])
  },
)

test.each([
  {
    name: 'a demonstrably gone process',
    read: (field: DisposableProcField) =>
      field === 'stat' ? missingObservation() : assert.fail('Gone process read'),
  },
  {
    name: 'a zombie',
    read: (field: DisposableProcField) =>
      field === 'stat' ? zombieStat : assert.fail('Zombie process read'),
  },
  {
    name: 'a proven foreign UID',
    read: (field: DisposableProcField) => {
      if (field === 'stat') return liveStat
      if (field === 'status') return 'Uid:\t42\t42\t42\t42\n'
      return assert.fail('Foreign environment read')
    },
  },
  {
    name: 'a readable neighboring home',
    read: neighboringHome,
  },
])('excludes $name from the disposable workload', ({ read }) => {
  assert.deepEqual(observeDisposableHome(scope.home, 1201, syntheticProc(read)), {
    pids: [],
    unreadable: false,
  })
})

test('only an exact home marks a plausible live candidate', () => {
  const proc = syntheticProc((field) => {
    if (field === 'stat') return liveStat
    if (field === 'status') return sameUid
    const home = ['DSH_HOME', '/fixture/checkout/.local/stand/dsh-home'].join('=')
    return ['PATH=/fixture', home].join('\0')
  })
  assert.deepEqual(observeDisposableHome(scope.home, 1201, proc), {
    pids: [51238],
    unreadable: false,
  })
})

test('a process that disappears during the bound environment read can be excluded', () => {
  let observed = 0
  const proc = syntheticProc((field) => {
    if (field === 'stat') return observed++ === 0 ? liveStat : zombieStat
    if (field === 'status') return sameUid
    return missingObservation()
  })
  assert.deepEqual(observeDisposableHome(scope.home, 1201, proc), { pids: [], unreadable: false })
})

test('an unavailable UID or a missing environment on a still-live process is not absence', () => {
  const noUid = syntheticProc((field) => (field === 'stat' ? liveStat : missingObservation()))
  const noEnvironment = syntheticProc((field) => {
    if (field === 'stat') return liveStat
    if (field === 'status') return sameUid
    return missingObservation()
  })
  assert.throws(() => observeDisposableHome(scope.home, 1201, noUid), refused)
  assert.throws(() => observeDisposableHome(scope.home, 1201, noEnvironment), refused)
})

test.each([
  { sessionMembers: () => [sessionMember] },
  { homeProcesses: () => ({ pids: [51238], unreadable: true }) },
])('refuses a workload outside the launch group before requesting stop', async (overrides) => {
  const { receipts, effects } = standFixture(overrides)
  await assert.rejects(stop(state, effects), refused)
  assert.deepEqual(receipts, [])
})

test.each(['state.json', 'launch-url'])('retained %s fences start and reset', async (name) => {
  await using run = await mkdtempDisposable(join(tmpdir(), 'stand-stop-fence-'))
  const paths = [join(run.path, 'state.json'), join(run.path, 'launch-url')]
  requireRetiredDisposableRun(paths)
  const path = join(run.path, name)
  await writeFile(path, 'opaque fixture')
  assert.throws(
    () => {
      requireRetiredDisposableRun(paths)
    },
    { message: 'stand run state is still present; refusing to reuse this home' },
  )
  assert.equal(await readFile(path, 'utf8'), 'opaque fixture')
})

test('a session member escaping during the final home scan blocks cleanup', async () => {
  let acknowledged = false
  let escaped = false
  const { receipts, effects } = standFixture({
    sessionMembers: () => (acknowledged && !escaped ? [{ ...sessionMember, group: 51234 }] : []),
    homeProcesses() {
      // The member exits after the scan snapshot, leaving a detached child not in that snapshot.
      if (acknowledged) escaped = true
      return { pids: [], unreadable: false }
    },
    requestStop(run) {
      receipts.push(`request-stop:${run}`)
      acknowledged = true
      return Promise.resolve(true)
    },
  })
  await assert.rejects(stop(state, effects), refused)
  assert.deepEqual(receipts, ['request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b'])
})

test('retains the recorded run if the port remains occupied', async () => {
  const { receipts, effects } = standFixture({ portFree: () => Promise.resolve(false) })
  await assert.rejects(stop(state, effects), {
    message: 'port 43210 still in use',
  })
  assert.deepEqual(receipts, ['request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b'])
})

test.each([
  { stage: 'removeSample', before: [] },
  { stage: 'removeLaunchUrl', before: ['delete-sample:f4961b6f-11fd-4f58-bf55-088f7bb8e03b'] },
  {
    stage: 'removeState',
    before: ['delete-sample:f4961b6f-11fd-4f58-bf55-088f7bb8e03b', 'delete-launch-url'],
  },
])(
  'cleanup failure at $stage keeps state and reports only the safe refusal',
  async ({ stage, before }) => {
    const { receipts, effects } = standFixture({
      inspect: () => namespaceLauncher,
      namespace: { record: namespaceRecord, process: () => undefined, retire() {} },
    })
    const cleanup = {
      ...effects.cleanup,
      [stage]() {
        receipts.push(`failure:${stage}`)
        throw new Error('inaccessible /private/fixture/cleanup-target')
      },
    }
    await assert.rejects(stop(namespaceState, { ...effects, cleanup }), refused)
    assert.deepEqual(receipts, [
      'request-stop:d4961b6f-11fd-4f58-bf55-088f7bb8e03b',
      'port:43210',
      'verify-cleanup',
      ...before,
      `failure:${stage}`,
    ])
  },
)

test('an absent record never selects a process or deletes state', async () => {
  const { receipts, effects } = standFixture({
    inspect: () => assert.fail('without a record there is no target'),
  })
  await assert.rejects(stop(undefined, { ...effects, hasLaunchUrl: () => true }), refused)
  assert.deepEqual(receipts, [])
  await stop(undefined, effects)
  assert.deepEqual(receipts, ['port:43180'])
})

test('reset preserves unscoped data and an unconfirmed namespace preparation', async () => {
  const effects = {
    verifyDirectories: () => assert.fail('no namespace retirement proved'),
    hasData: () => true,
    probe: () => assert.fail('port alone is not retirement proof'),
  }
  await assert.rejects(verifyDisposableReset(undefined, effects), {
    message: 'stand home ownership could not be verified; refusing to reset',
  })
  await assert.rejects(verifyDisposableReset({ phase: 'preparing', port: null }, effects), {
    message: 'stand run state is still present; refusing to reuse this home',
  })
  await verifyDisposableReset(undefined, { ...effects, hasData: () => false })
})

test('reset rechecks the exact retired custom port after validating the directories', async () => {
  const events: string[] = []
  await assert.rejects(
    verifyDisposableReset(
      { phase: 'retired', port: 43210 },
      {
        verifyDirectories: () => events.push('directories'),
        hasData: () => assert.fail('fresh-home fallback'),
        probe(port) {
          events.push(`port:${String(port)}`)
          return Promise.resolve(false)
        },
      },
    ),
    { message: 'port 43210 still in use' },
  )
  assert.deepEqual(events, ['directories', 'port:43210'])
})

test.each([
  { change: 'before', current: { birth: '544999' } },
  { change: 'after', current: { launchArgs: ['--', 'other-dsh', '--port', '43210'] } },
])(
  'HTTP readiness refuses launcher identity loss $change the request',
  async ({ change, current }) => {
    const requests: string[] = []
    const verify = () => {
      verifyPublishedNamespace(namespaceState, namespaceLauncher, {
        read: () => namespaceState,
        phase: () => namespaceRecord,
        inspect: () =>
          change === 'before' || requests.length > 0
            ? { ...namespaceLauncher, ...current }
            : namespaceLauncher,
      })
    }
    await assert.rejects(
      confirmReadyListener(43210, verify, (url) => {
        assert.ok(typeof url === 'string')
        requests.push(url)
        return Promise.resolve(new Response(null, { status: 401 }))
      }),
      { message: 'disposable launch ownership could not be verified; state preserved' },
    )
    assert.deepEqual(requests, change === 'before' ? [] : ['http://127.0.0.1:43210/'])
  },
)

test('readiness refuses a substituted state nonce or retired scope with a live exact PID', () => {
  const evidence = {
    read: () => namespaceState,
    phase: () => namespaceRecord,
    inspect: () => namespaceLauncher,
  }
  const declined = { message: 'disposable launch ownership could not be verified; state preserved' }
  assert.throws(() => {
    verifyPublishedNamespace(namespaceState, namespaceLauncher, {
      ...evidence,
      read: () => ({ ...namespaceState, stopRun: state.sampleRun }),
    })
  }, declined)
  assert.throws(() => {
    verifyPublishedNamespace(namespaceState, namespaceLauncher, {
      ...evidence,
      phase: () => ({ phase: 'retired', port: 43210 }),
    })
  }, declined)
})

test(
  'start and reset cannot acquire the lifecycle slot until selected cleanup releases it',
  { skip: process.platform !== 'linux' },
  async () => {
    await using root = await mkdtempDisposable(join(tmpdir(), 'stand-stop-lock-'))
    const entered = Promise.withResolvers<undefined>()
    const cleanup = Promise.withResolvers<undefined>()
    const receipts: string[] = []
    const stop = withDisposableLifecycle(root.path, async () => {
      entered.resolve(undefined)
      await cleanup.promise
      receipts.push('retired selected state')
    })
    const publish = () => {
      receipts.push('published replacement')
      return Promise.resolve()
    }
    await entered.promise
    try {
      await assert.rejects(withDisposableLifecycle(root.path, publish), lockHeld)
      await assert.rejects(withDisposableLifecycle(root.path, publish), lockHeld)
      assert.deepEqual(receipts, [])
    } finally {
      cleanup.resolve(undefined)
      await stop
    }
    await withDisposableLifecycle(root.path, publish)
    assert.deepEqual(receipts, ['retired selected state', 'published replacement'])
  },
)

test(
  'a state directory with mode 0755 is refused by its own cause and left unchanged',
  { skip: process.platform !== 'linux' },
  async () => {
    await using temporary = await mkdtempDisposable(join(tmpdir(), 'stand-open-root-'))
    const root = join(temporary.path, 'stand')
    // A private umask of the caller would otherwise hide the open mode.
    const umask = process.umask(0o022)
    try {
      mkdirSync(root, { mode: 0o755 })
    } finally {
      process.umask(umask)
    }
    let entered = false
    const operation = () => {
      entered = true
      return Promise.resolve()
    }
    await assert.rejects(withDisposableLifecycle(root, operation), {
      message:
        'stand state directory .local/stand must be a real directory owned by this user with mode 0700; refusing to continue; if only the mode differs, run: chmod 700 .local/stand',
    })
    assert.equal(entered, false)
    assert.equal((await stat(root)).mode & 0o777, 0o755)
    assert.deepEqual(await readdir(root), [])
  },
)

test(
  'a lifecycle lock this command did not take is named as the cause and kept',
  { skip: process.platform !== 'linux' },
  async () => {
    await using root = await mkdtempDisposable(join(tmpdir(), 'stand-foreign-lock-'))
    await mkdir(join(root.path, 'lifecycle.lock'))
    let entered = false
    const operation = () => {
      entered = true
      return Promise.resolve()
    }
    await assert.rejects(withDisposableLifecycle(root.path, operation), lockHeld)
    assert.equal(entered, false)
    assert.deepEqual(await readdir(root.path), ['lifecycle.lock'])
  },
)
