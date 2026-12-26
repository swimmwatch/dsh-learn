import { EventEmitter, once } from 'node:events'
import { PassThrough } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import { CHECK_COMMAND } from '../../../packages/learn/src/host/practice/service/runner/deadline-target.ts'
import { dockerCheckCleanup } from '../../../packages/learn/src/host/practice/service/runner/docker-check-cleanup.ts'
import { dockerCheckCreate } from '../../../packages/learn/src/host/practice/service/runner/docker-check-create.ts'
import { dockerCheckStart } from '../../../packages/learn/src/host/practice/service/runner/docker-check-streams.ts'
import { cleanupOwnedObjects } from '../../../packages/learn/src/host/practice/service/runner/owned-cleanup.ts'

const target = { kind: 'container', id: 'a'.repeat(64), runId: 'run' } as const
const owned = { ...target, installationId: 'owner' }
const list = ['container', 'ls', '--all', '--quiet', '--no-trunc', '--filter', `id=${target.id}`]
const inspect: unknown[] = ['container', 'inspect', '--format', expect.any(String), target.id]
const stop = ['container', 'stop', target.id]
const remove = ['container', 'rm', target.id]
const listed = `${target.id}\n`
const observation = (options = {}) =>
  JSON.stringify({
    id: target.id,
    installationId: 'owner',
    runId: 'run',
    status: 'exited',
    running: false,
    oomKilled: false,
    exitCode: 137,
    ...options,
  })
const running = observation({ status: 'running', running: true, exitCode: 0 })
const inactive = observation()
const start = Date.parse('2026-01-01T00:00:00.010Z')
const end = start + 10
const fixture = ['/bin/sh', ['-c', 'sleep 16', 'proof', 'run']]
const fixtureRunning = observation({
  status: 'running',
  running: true,
  exitCode: 0,
  stopEvidence: [...fixture, '0001-01-01T00:00:00Z'],
})
const fixtureExited = (options = {}) =>
  observation({ stopEvidence: [...fixture, '2026-01-01T00:00:00.016Z'], ...options })
const events = [
  'events',
  '--since=2026-01-01T00:00:00.010Z',
  '--until=2026-01-01T00:00:00.020Z',
  '--filter=type=container',
  `--filter=container=${target.id}`,
  expect.stringMatching(/^--format=/u),
]
const dockerEvent = (time: string, action: string, signal = '', code = '') =>
  JSON.stringify([target.id, 'owner', 'run', time, action, signal, code])
const term = dockerEvent('1767225600012000000', 'kill', '15')
const kill = dockerEvent('1767225600013000000', 'kill', '9')
const die = dockerEvent('1767225600017000000', 'die', '', '137')
const stopped = dockerEvent('1767225600018000000', 'stop')
const earlyStop = dockerEvent('1767225600015000000', 'stop')
const journal = (...records: string[]) => `${records.join('\n')}\n`
const atStopTime = async (fn: () => Promise<void>) => {
  const clock = vi.spyOn(Date, 'now').mockReturnValueOnce(start).mockReturnValueOnce(end)
  try {
    await fn()
  } finally {
    clock.mockRestore()
  }
}

type Step = [unknown, string | Error]
const substitute = (...steps: Step[]) => {
  const command = vi.fn((args: string[]) => {
    const [expected, result] = steps.shift() ?? []
    expect(args).toEqual(expected)
    return typeof result === 'string'
      ? Promise.resolve(result)
      : Promise.reject(result ?? new Error('Unexpected Docker invocation'))
  })
  const inventory = dockerCheckCleanup('owner', command)
  const onInactive = vi.fn()
  const clean = () =>
    cleanupOwnedObjects(inventory, 'owner', [target], 'report', {
      deadlinePending: () => true,
      onInactive,
    })
  return { inventory, clean, command, onInactive, steps }
}

test('stops and removes only the exact owned check without replacing its result or claiming causality', async () => {
  const { clean, onInactive, steps } = substitute(
    [list, listed],
    [inspect, running],
    [list, listed],
    [inspect, running],
    [stop, listed],
    [inspect, inactive],
    [list, listed],
    [inspect, inactive],
    [remove, listed],
    [list, ''],
  )
  await expect(clean()).resolves.toEqual({ outcome: 'report', failures: [] })
  expect(onInactive).toHaveBeenCalledTimes(1)
  expect(onInactive).toHaveBeenCalledWith({ ordinaryStop: owned }, true)
  expect(steps).toHaveLength(0)
})

test.each([
  [0, false],
  [143, false],
  [137, false],
  [137, true],
] as const)(
  'ordinary native stop confirms inactivity, not causality (exit %d, OOM=%s)',
  async (exitCode, oomKilled) => {
    const command = [
      '/bin/sh',
      ['-c', CHECK_COMMAND, 'check', 'sh', '/opt/test-runner/bin/run.sh', 'probe'],
    ]
    const before = observation({
      status: 'running',
      running: true,
      exitCode: 0,
      stopEvidence: [...command, '0001-01-01T00:00:00Z'],
    })
    const after = observation({ exitCode, oomKilled })
    const { clean, onInactive, steps } = substitute(
      [list, listed],
      [inspect, before],
      [list, listed],
      [inspect, before],
      [stop, ''],
      [inspect, after],
      [list, listed],
      [inspect, after],
      [remove, ''],
      [list, ''],
    )
    await atStopTime(async () =>
      expect(clean()).resolves.toEqual({ outcome: 'report', failures: [] }),
    )
    expect(onInactive).toHaveBeenCalledExactlyOnceWith({ ordinaryStop: owned }, true)
    expect(steps).toHaveLength(0)
  },
)

test.each([
  [137, journal(term, kill, die, stopped)],
  [137, journal(term, kill, earlyStop, die)],
  [143, journal(term, dockerEvent('1767225600017000000', 'die', '', '143'), stopped)],
])(
  'attributes exit %d of the fixed fixture to the exact stop in its event window',
  async (exitCode, records) => {
    const { inventory, steps } = substitute(
      [list, listed],
      [inspect, fixtureRunning],
      [stop, listed],
      [inspect, fixtureExited({ exitCode })],
      [events, records],
    )
    await atStopTime(async () => {
      await expect(inventory.stop(owned)).resolves.toEqual({
        container: owned,
        termination: 'signal',
        oomKilled: false,
      })
    })
    expect(steps).toHaveLength(0)
  },
)

test.each([
  ['late natural exit', fixtureExited({ exitCode: 0 })],
  ['OOM', fixtureExited({ oomKilled: true })],
  [
    'exit predating the command',
    fixtureExited({ stopEvidence: [...fixture, '2026-01-01T00:00:00.009Z'] }),
  ],
  ['missing fixture metadata', inactive],
  ['different fixture executable', fixtureExited({ stopEvidence: ['/bin/other', fixture[1]] })],
  ['missing fixture arguments', fixtureExited({ stopEvidence: ['/bin/sh', null] })],
  ['incomplete fixture arguments', fixtureExited({ stopEvidence: ['/bin/sh', ['-c']] })],
  [
    'different run argument',
    fixtureExited({ stopEvidence: ['/bin/sh', ['-c', 'sleep 16', 'proof', 'other']] }),
  ],
  [
    'not a fixed sleep',
    fixtureExited({ stopEvidence: ['/bin/sh', ['-c', 'exit 137', 'proof', 'run']] }),
  ],
])('does not credit stop evidence for %s', async (_scenario, state) => {
  const { inventory, steps } = substitute(
    [list, listed],
    [inspect, fixtureRunning],
    [stop, listed],
    [inspect, state],
  )
  await atStopTime(async () => expect(inventory.stop(owned)).resolves.toBeUndefined())
  expect(steps).toHaveLength(0)
})

test.each([
  ['ACK without an event', ''],
  ['signal without termination', journal(term, kill, stopped)],
  ['termination without stop', journal(term, kill, die)],
  ['different exit status', journal(term, kill, die.replace('137', '143'), stopped)],
  ['competing signals', journal(term, kill, kill, die, stopped)],
  ['competing stops', journal(term, kill, die, stopped, stopped)],
  ['out-of-window signal', journal(term.replace('0012000000', '0009000000'), kill, die, stopped)],
  ['changed event ID', journal(term, kill, die.replace(target.id, 'b'.repeat(64)), stopped)],
  ['changed event installation mark', journal(term, kill, die, stopped.replace('owner', 'other'))],
  ['changed event run mark', journal(term, kill.replace('"run"', '"other"'), die, stopped)],
  ['malformed events', 'unexpected data'],
  ['non-array event', journal(term, kill, '{}', stopped)],
  [
    'malformed event timestamp',
    journal(term, kill, die.replace('1767225600017000000', 'NaN'), stopped),
  ],
  ['event command error', new Error('Unavailable events')],
])('does not credit %s and still cleans up the inactive fixture', async (_scenario, records) => {
  const { clean, onInactive, steps } = substitute(
    [list, listed],
    [inspect, fixtureRunning],
    [list, listed],
    [inspect, fixtureRunning],
    [stop, listed],
    [inspect, fixtureExited()],
    [events, records],
    [list, listed],
    [inspect, fixtureExited()],
    [remove, listed],
    [list, ''],
  )
  await atStopTime(async () => {
    await expect(clean()).resolves.toEqual({ outcome: 'report', failures: [] })
  })
  expect(onInactive).toHaveBeenCalledWith(undefined, true)
  expect(steps).toHaveLength(0)
})

test('makes no mutation when the exact container is absent', async () => {
  const { inventory, clean, command, steps } = substitute([list, ''], [list, ''], [list, ''])
  await expect(clean()).resolves.toEqual({ outcome: 'report', failures: [] })
  await expect(inventory.stop(owned)).resolves.toBeUndefined()
  await expect(inventory.remove(owned)).resolves.toBeUndefined()
  expect(command).toHaveBeenCalledTimes(3)
  expect(steps).toHaveLength(0)
})

test('does not stop an already exited check', async () => {
  const { inventory, steps } = substitute([list, listed], [inspect, inactive])
  await expect(inventory.stop(owned)).resolves.toBeUndefined()
  expect(steps).toHaveLength(0)
})

test('requires a confirmed stop when the exact container is active after a removal refusal', async () => {
  const created = observation({ status: 'created', exitCode: 0 })
  const { clean, onInactive, steps } = substitute(
    [list, listed],
    [inspect, created],
    [list, listed],
    [inspect, created],
    [remove, new Error('Cannot remove active container')],
    [list, listed],
    [inspect, running],
    [stop, ''],
    [inspect, inactive],
    [list, listed],
    [inspect, inactive],
    [remove, ''],
    [list, ''],
  )
  await expect(clean()).resolves.toEqual({ outcome: 'report', failures: [] })
  expect(onInactive).toHaveBeenCalledExactlyOnceWith({ ordinaryStop: owned }, true)
  expect(steps).toHaveLength(0)
})

test.each([true, false])(
  'confirms no pending start before releasing admission: %s',
  async (removed) => {
    const created = observation({ status: 'created', exitCode: 0 })
    const { clean, onInactive, steps } = substitute(
      [list, listed],
      [inspect, created],
      [list, listed],
      [inspect, created],
      [remove, removed ? '' : new Error('Unconfirmed removal')],
      [list, removed ? '' : listed],
      ...(removed ? ([[list, '']] satisfies Step[]) : ([[inspect, created]] satisfies Step[])),
    )
    await expect(clean()).resolves.toEqual({
      outcome: 'report',
      failures: removed ? [] : [{ kind: 'container', operation: 'stop' }],
    })
    expect(onInactive).toHaveBeenCalledTimes(removed ? 1 : 0)
    expect(steps).toHaveLength(0)
  },
)

for (const operation of ['stop', 'remove'] as const) {
  test.each([{ id: 'b'.repeat(64) }, { installationId: 'other-owner' }, { runId: null }])(
    `does not ${operation} a container whose exact identity or ownership changed: %j`,
    async (change) => {
      const { inventory, steps } = substitute([list, listed], [inspect, observation(change)])
      await expect(inventory[operation](owned)).rejects.toThrow('Unconfirmed owned Docker check')
      expect(steps).toHaveLength(0)
    },
  )
}

test.each([
  { id: target.id.slice(0, 12) },
  { kind: 'volume' },
  { runId: '' },
  { installationId: 'other-owner' },
] as const)('does not send invalid or out-of-scope targets to Docker: %j', async (change) => {
  const { inventory, command } = substitute()
  const candidate = { ...owned, ...change }
  await expect(inventory.stop(candidate)).resolves.toBeUndefined()
  await expect(inventory.remove(candidate)).resolves.toBeUndefined()
  expect(command).not.toHaveBeenCalled()
})

test.each([
  running,
  '',
  observation({ id: 'b'.repeat(64) }),
  observation({ installationId: 'other-owner' }),
  observation({ runId: 'other-run' }),
])('reports unconfirmed inactivity even after stop acknowledges: %s', async (after) => {
  const { inventory, steps } = substitute(
    [list, listed],
    [inspect, running],
    [stop, listed],
    [inspect, after],
  )
  await expect(inventory.stop(owned)).rejects.toThrow('Unconfirmed Docker check inactivity')
  expect(steps).toHaveLength(0)
})

test('refuses removal when the latest observation is active or contradictory', async () => {
  const { inventory, steps } = substitute(
    [list, listed],
    [inspect, running],
    [list, listed],
    [inspect, observation({ status: 'exited', running: true })],
  )
  await expect(inventory.remove(owned)).rejects.toThrow('Cannot remove an active Docker check')
  await expect(inventory.remove(owned)).rejects.toThrow('Invalid Docker check state')
  expect(steps).toHaveLength(0)
})

test('refuses to mutate on an ambiguous ID-filter response', async () => {
  const { inventory, steps } = substitute([list, `${listed}${'b'.repeat(64)}\n`])
  await expect(inventory.stop(owned)).rejects.toThrow('Unconfirmed Docker check identity')
  expect(steps).toHaveLength(0)
})

test('reports unconfirmed removal when the exact ID is still listed after rm', async () => {
  const { inventory, steps } = substitute(
    [list, listed],
    [inspect, inactive],
    [remove, listed],
    [list, listed],
  )
  await expect(inventory.remove(owned)).rejects.toThrow('Unconfirmed Docker check removal')
  expect(steps).toHaveLength(0)
})

const failure = new Error('Docker command failed')
const failedCleanup: [string, Step[]][] = [
  [
    'inspect',
    [
      [list, listed],
      [inspect, failure],
    ],
  ],
  [
    'stop',
    [
      [list, listed],
      [inspect, running],
      [list, listed],
      [inspect, running],
      [stop, failure],
    ],
  ],
  [
    'remove',
    [
      [list, listed],
      [inspect, inactive],
      [list, listed],
      [inspect, inactive],
      [list, listed],
      [inspect, inactive],
      [remove, failure],
    ],
  ],
]

test.each(failedCleanup)(
  'the cleanup owner records a %s failure without changing the report',
  async (operation, script) => {
    const { clean, command, steps } = substitute(...script)
    const count = script.length
    await expect(clean()).resolves.toEqual({
      outcome: 'report',
      failures: [{ kind: 'container', operation }],
    })
    expect(command).toHaveBeenCalledTimes(count)
    expect(steps).toHaveLength(0)
  },
)

const proofFacts = {
  privateIpc: true,
  foreignMount: false,
  deviceControls: { Privileged: false, Devices: 0, DeviceRequests: 0, DeviceCgroupRules: 0 },
  namespaceModes: [true, true, true, true, true],
}
const proofRecord = '\nDSH_PROOF_V1 run observed non-root observed observed observed\n'
const markList = [
  ...list.slice(0, -2),
  '--filter=label=dsh-learn.installation=owner',
  '--filter=label=dsh-learn.run=run',
]
const proofCreated = observation({ status: 'created', exitCode: 0 })
const proofExited = observation({ exitCode: 0 })
const proofDefaults = {
  record: proofRecord,
  listedAtProof: listed,
  ownedAtProof: true,
  resources: false,
  runningIpc: 'none',
}
const proofThroughDocker = async (facts: object, options?: Partial<typeof proofDefaults>) => {
  const { record, listedAtProof, ownedAtProof, resources, runningIpc } = {
    ...proofDefaults,
    ...options,
  }
  const child = Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
  })
  const launch = vi.fn(() => child)
  const chunks: Buffer[] = []
  child.stdin.on('data', (chunk: Buffer) => chunks.push(chunk))
  const input = once(child.stdin, 'end')
  const { inventory, command, steps } = substitute(
    [markList, ''],
    [expect.arrayContaining(['create', '--pull=never', '--label=dsh-learn.run=run']), listed],
    [inspect, proofCreated],
    ...(resources
      ? ([
          [list, listed],
          [inspect, proofCreated],
        ] satisfies Step[])
      : []),
    [inspect, proofCreated],
    [inspect, observation({ status: 'running', running: true, exitCode: 0, ipcMode: runningIpc })],
    [inspect, proofExited],
    [inspect, proofExited],
    [list, listedAtProof],
    ...(listedAtProof
      ? ([[inspect, observation({ exitCode: 0, ...facts })]] satisfies Step[])
      : []),
    ...(ownedAtProof
      ? ([
          [list, listed],
          [inspect, proofExited],
          [list, listed],
          [inspect, proofExited],
          [remove, ''],
          [list, ''],
        ] satisfies Step[])
      : []),
  )
  const runner = checkRunner(
    {
      ...inventory,
      create: dockerCheckCreate('owner', command),
      startCheck: dockerCheckStart(command, launch),
    },
    'owner',
  )
  const result = runner.runProof('python', 'run', resources ? 'resources' : undefined)
  await input
  await vi.waitFor(() => {
    expect(command).toHaveBeenCalledTimes(resources ? 8 : 6)
  })
  child.stdout.end(record)
  child.stderr.end()
  child.emit('close', 0)
  const outcome = await result
  expect(launch).toHaveBeenCalledExactlyOnceWith(
    ['container', 'start', '--attach', '--interactive', target.id],
    expect.any(AbortSignal),
  )
  expect(outcome.failures).toEqual(
    listedAtProof && !ownedAtProof ? [{ kind: 'container', operation: 'inspect' }] : [],
  )
  expect(steps).toHaveLength(0)
  const format = command.mock.calls[resources ? 4 : 8]?.[0][3]
  return { evidence: outcome.evidence, input: Buffer.concat(chunks).toString(), format }
}

test('corroborates the local Docker proof through exact native inspection', async () => {
  const { evidence, format } = await proofThroughDocker(proofFacts)
  expect(evidence.at(-1)).toEqual({ limit: 'docker-access', state: 'observed', passed: true })
  expect(format).toContain(`{{if eq .Id "${target.id}"}}`)
  const fields =
    'Mounts Privileged Devices DeviceRequests DeviceCgroupRules IpcMode NetworkMode PidMode UTSMode CgroupnsMode UsernsMode'
  for (const field of fields.split(' ')) expect(format).toContain(`"${field}"`)
  expect(format).not.toMatch(/\.(?:Path|Args|Source|Destination)\b/u)
  expect(format).not.toContain('{{json .HostConfig}}')
})

test.each([
  ['different full ID', { id: 'b'.repeat(64) }],
  ['different installation mark', { installationId: 'other' }],
  ['different run mark', { runId: 'other' }],
])('does not credit or remove a check with a %s', async (_label, change) => {
  const { evidence } = await proofThroughDocker(
    { ...proofFacts, ...change },
    { ownedAtProof: false },
  )
  expect(evidence.at(-1)).toEqual({ limit: 'docker-access', state: 'unavailable', passed: false })
})

test('does not credit a container that disappeared before proof inspection', async () => {
  const { evidence } = await proofThroughDocker(proofFacts, {
    listedAtProof: '',
    ownedAtProof: false,
  })
  expect(evidence.at(-1)).toEqual({ limit: 'docker-access', state: 'unavailable', passed: false })
})

test.each([
  ['missing projection', {}, 'unavailable'],
  ['missing mount evidence', { ...proofFacts, foreignMount: null }, 'unavailable'],
  ['foreign mount', { ...proofFacts, foreignMount: true }, 'contrary'],
  ...(['Privileged', 'Devices', 'DeviceRequests', 'DeviceCgroupRules'] as const).map(
    (field) =>
      [
        field,
        {
          ...proofFacts,
          deviceControls: {
            ...proofFacts.deviceControls,
            [field]: field === 'Privileged' ? true : 1,
          },
        },
        'contrary',
      ] as const,
  ),
  [
    'missing device control',
    { ...proofFacts, deviceControls: { ...proofFacts.deviceControls, DeviceRequests: undefined } },
    'unavailable',
  ],
  [
    'shared namespace',
    { ...proofFacts, namespaceModes: [true, false, true, true, true] },
    'contrary',
  ],
  [
    'unknown namespace mode',
    { ...proofFacts, namespaceModes: [true, null, true, true, true] },
    'unavailable',
  ],
  ['failed exit', { ...proofFacts, exitCode: 1 }, 'unavailable'],
] as const)('does not pass the Docker proof with %s', async (_label, facts, state) => {
  const { evidence } = await proofThroughDocker(facts)
  expect(evidence.at(-1)).toEqual({ limit: 'docker-access', state, passed: false })
})

test.each(['contrary', 'unavailable'])(
  'does not pass native Docker observations with %s fixture corroboration',
  async (state) => {
    const record = `\nDSH_PROOF_V1 run observed non-root observed observed ${state}\n`
    const { evidence } = await proofThroughDocker(proofFacts, { record })
    expect(evidence.at(-1)).toEqual({ limit: 'docker-access', state, passed: false })
  },
)

test.each([
  ['both confirmations and local denial', 'none', true, 'denied', 'observed'],
  ['absent terminal IPC observation', 'none', undefined, 'denied', 'unavailable'],
  ['contrary terminal IPC observation', 'none', false, 'denied', 'unavailable'],
  ['absent running confirmation', 'shareable', true, 'denied', 'unavailable'],
  ['contrary local IPC observation', 'none', true, 'created', 'contrary'],
] as const)(
  'credits IPC-dependent proof only with %s',
  async (_label, runningIpc, privateIpc, shm, state) => {
    const record = `\nDSH_PROOF_V1 run observed non-root observed observed observed observed observed observed observed observed ${shm} denied\n`
    const { evidence, input } = await proofThroughDocker(
      { ...proofFacts, privateIpc },
      { record, resources: true, runningIpc },
    )
    expect(input).toBe(runningIpc === 'none' ? '1\n' : '')
    expect(evidence.filter(({ limit }) => ['disk', 'files'].includes(limit))).toEqual([
      { limit: 'disk', state, passed: state === 'observed' },
      { limit: 'files', state, passed: state === 'observed' },
    ])
  },
)
