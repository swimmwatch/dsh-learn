import { expect, it, vi } from 'vitest'

import { classifyRunnerEvidence } from '../../../packages/learn/src/host/practice/model/runner-outcome.ts'
import { checkRunner } from '../../../packages/learn/src/host/practice/service/runner/check-run.ts'
import { containerSettings } from '../../../packages/learn/src/host/practice/service/runner/container-settings.ts'
import { dockerCheckCleanup } from '../../../packages/learn/src/host/practice/service/runner/docker-check-cleanup.ts'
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

it('rejects a valid report from an unrecognized check profile', () => {
  const evidence = {
    rawReport: Buffer.from(report),
    reportBytes: 2_048,
    timedOut: false,
    stopped: false,
    ...exited,
    stdout: '',
    stderr: '',
    outputTruncated: false,
  }
  const profile = { imageDigest: 'unpinned', solutionPath: 'probe.py', otherPaths: [] }
  expect(classifyRunnerEvidence(evidence, profile)).toMatchObject({ kind: 'parsed' })
  expect(classifyRunnerEvidence(evidence, { ...profile, requireKnownPin: true })).toEqual({
    kind: 'failed',
    reason: 'report-invalid',
    detail: 'Unknown profile',
  })
})

function fixture(observe: DockerReportDriver['startCheck']) {
  const driver = {
    create: vi.fn<DockerReportDriver['create']>(() => Promise.resolve(owned.id)),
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
  {
    language: 'go',
    solutionPath: 'probe.go',
    interpreter: 'sh',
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
    solutionPath: 'probe.py',
    interpreter: 'sh',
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
    solutionPath: 'probe.ts',
    interpreter: 'bash',
    user: '65534:65534',
    timeMs: 40_000,
    memory: 1_073_741_824,
    reportBytes: 8_192,
    outputSize: 402_653_184,
    tmpMode: 'mode=1777',
    extraEnv: ['--env=NODE_OPTIONS', '--max-old-space-size=4096'].join('='),
    pin: 'sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4',
  },
] as const)('sends the complete restricted create request for $language', async (profile) => {
  const { language, solutionPath, user, timeMs, memory, reportBytes, outputSize, tmpMode } = profile
  const { driver, runner } = fixture((_container, started, io) => {
    started()
    io.stdout(Buffer.from(`\n${report.padEnd(reportBytes)}`))
    io.stderr(exactOutput)
    io.exited()
    return Promise.resolve(exited)
  })
  const files = [{ path: solutionPath, contentBase64: '' }]
  expect(await runner.run({ ...request, language, solutionPath, files })).toMatchObject({
    outcome: { ...passed, environmentOutput, outputTruncated: false },
    failures: [],
  })
  const flags = `create --pull=never --platform=linux/amd64 --user=${user}
        --network=none --ipc=none --ulimit=msgqueue=0:0 --cap-drop=ALL
        --security-opt=no-new-privileges --read-only --log-driver=none --no-healthcheck
        --stop-timeout=0 --memory=${String(memory)} --memory-swap=${String(memory)}
        --cpus=1 --pids-limit=256 --tmpfs=/solution:rw,size=16777216,nr_inodes=1000,mode=1777
        --tmpfs=/output:rw,size=${String(outputSize)},nr_inodes=20000,mode=1777
        --tmpfs=/tmp:rw,size=536870912,nr_inodes=20000,${tmpMode} --env=HOME=/tmp ${profile.extraEnv}
        --label=dsh-learn.installation=i1 --label=dsh-learn.run=r1`.split(/\s+/u)
  const image = `exercism/${language}-test-runner@${profile.pin}`
  expect(containerSettings(language, owned.installationId, owned.runId, {})).toEqual({
    timeMs,
    streams: { outputBytes: 32_768, reportBytes },
    args: [...flags, '--entrypoint=/bin/true', image],
  })
  const wrapper = `tar -x -f - -C /solution || exit 90
 "$@" /solution/ /output/ >&2
 report=/output/results.json; if [ -f "$report" ]; then printf '%s' '\n'; cat "$report"; fi`
  expect(driver.create).toHaveBeenCalledExactlyOnceWith([
    ...flags,
    '--interactive',
    '--entrypoint=/bin/sh',
    image,
    '-c',
    wrapper,
    'check',
    profile.interpreter,
    '/opt/test-runner/bin/run.sh',
    'probe',
  ])
})

it.each([
  ['exact bounds', { ...passed, error: null, environmentOutput, outputTruncated: false }],
  ['output overflow', { kind: 'report', outputTruncated: true, environmentOutput }],
  ['report overflow', { kind: 'failed', reason: 'report-invalid' }],
  ['absent', { kind: 'failed', reason: 'interrupted' }],
  ['malformed', { kind: 'failed', reason: 'report-invalid' }],
  ['OOM', { kind: 'limit', limit: 'memory' }],
  ['stop', { kind: 'stopped' }],
  ['deadline', { kind: 'failed', reason: 'interrupted' }],
  ['confirmed fixed deadline', { kind: 'limit', limit: 'time' }],
  ['ordinary native deadline', { kind: 'limit', limit: 'time' }],
  ['different owner at deadline', { kind: 'failed', reason: 'interrupted' }],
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
    if (scenario === 'report overflow') {
      io.stdout(Buffer.from(' '))
      io.stdout(Buffer.from(' '))
    }
    io.stderr(exactOutput)
    if (scenario === 'output overflow') {
      io.stderr(Buffer.from('b'))
      io.stderr(Buffer.from('c'))
    }
    if (scenario === 'stop') expect(runner.stop(owned.runId)).toBe(true)
    if (scenario === 'attach error') return Promise.reject(new Error('Lost attachment'))
    if (scenario.endsWith('deadline') || scenario === 'stop') return pending.promise
    io.exited()
    return Promise.resolve({ ...exited, oomKilled: scenario === 'OOM' })
  })
  driver.stop.mockImplementationOnce(() => {
    pending.resolve(exited)
    if (scenario === 'confirmed fixed deadline')
      return Promise.resolve({ container: owned, termination: 'signal', oomKilled: false } as const)
    if (scenario === 'ordinary native deadline' || scenario === 'stop')
      return Promise.resolve({ ordinaryStop: owned })
    if (scenario === 'different owner at deadline')
      return Promise.resolve({ ordinaryStop: { ...owned, installationId: 'other' } })
    return Promise.resolve()
  })
  const ceilings = scenario.endsWith('deadline') ? { timeMs: 1 } : {}
  const timeControl = scenario === 'confirmed fixed deadline'
  const result = await runner.run({ ...request, ceilings }, timeControl)
  expect(result).toMatchObject({ outcome, failures: [] })
  if (scenario === 'ordinary native deadline')
    expect(result).toEqual({
      confirmed: false,
      outcome: { ...outcome, stdout: '', stderr: environmentOutput, outputTruncated: false },
      failures: [],
    })
  expect(driver.create).toHaveBeenCalledTimes(1)
  const [call] = driver.create.mock.calls
  expect(call?.[0].at(-4)).toBe(timeControl ? 'profile-time:r1' : 'check')
  if (!timeControl && scenario.endsWith('deadline'))
    expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned, expect.any(Function))
  else expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned)
  expect(driver.remove).toHaveBeenCalledExactlyOnceWith(owned)
})

it('retains the report when natural exit is confirmed before the deadline callback runs', async () => {
  using now = vi.spyOn(performance, 'now').mockReturnValue(0)
  const { runner } = fixture((_container, started, io) => {
    started()
    io.stdout(exactReport)
    now.mockReturnValue(2)
    io.exited()
    return Promise.resolve(exited)
  })
  expect(await runner.run({ ...request, ceilings: { timeMs: 1 } })).toMatchObject({
    outcome: passed,
    failures: [],
  })
})

it.each([
  ['exit notified during a running preinspect', passed],
  ['exited preinspect', passed],
  ['exited preinspect with OOM', { kind: 'limit', limit: 'memory' }],
  ['active at dispatch', { kind: 'limit', limit: 'time' }],
  ['unconfirmed natural drain', { kind: 'failed', reason: 'interrupted' }],
] as const)('reconciles an ordinary deadline with %s', async (scenario, outcome) => {
  const target = { ...owned, id: 'a'.repeat(64) }
  const ready = Promise.withResolvers<undefined>()
  const drain = Promise.withResolvers<undefined>()
  const sampled = Promise.withResolvers<undefined>()
  const dispatched = Promise.withResolvers<undefined>()
  let notifyExit: () => void = () => {}
  let inspectCount = 0
  let removed = false
  const notifiedDuringSample = scenario === 'exit notified during a running preinspect'
  const runningAtSecondSample = notifiedDuringSample || scenario === 'active at dispatch'
  const command = vi.fn((args: string[]) => {
    expect(args.at(-1)).toContain(target.id)
    if (args[1] === 'ls') return Promise.resolve(removed ? '' : target.id)
    if (args[1] === 'stop') {
      dispatched.resolve(undefined)
      return Promise.resolve('')
    }
    if (args[1] === 'rm') {
      removed = true
      return Promise.resolve('')
    }
    expect(args[1]).toBe('inspect')
    const sample = ++inspectCount
    if (sample === 2) {
      if (notifiedDuringSample) notifyExit()
      sampled.resolve(undefined)
    }
    const running = sample === 1 || (sample === 2 && runningAtSecondSample)
    return Promise.resolve(
      JSON.stringify({
        ...target,
        status: running ? 'running' : 'exited',
        running,
        ...exited,
      }),
    )
  })
  const runner = checkRunner(
    {
      ...dockerCheckCleanup(owned.installationId, command),
      create: () => Promise.resolve(target.id),
      async startCheck(_owner, started, io) {
        notifyExit = () => {
          io.exited()
        }
        started()
        ready.resolve(undefined)
        await drain.promise
        if (scenario === 'unconfirmed natural drain') throw new Error('Unconfirmed drain')
        expect(removed).toBe(false)
        io.exited()
        io.stdout(exactReport)
        return { ...exited, oomKilled: scenario === 'exited preinspect with OOM' }
      },
    },
    owned.installationId,
  )
  const result = runner.run({ ...request, ceilings: { timeMs: 1 } })
  await ready.promise
  await sampled.promise
  if (scenario === 'active at dispatch') await dispatched.promise
  drain.resolve(undefined)
  expect(await result).toMatchObject({ outcome, failures: [] })
  expect(command.mock.calls.filter(([args]) => args[1] === 'stop')).toHaveLength(
    scenario === 'active at dispatch' ? 1 : 0,
  )
  expect(removed).toBe(true)
})

it.each([
  ['ordinary stop', { ordinaryStop: owned }],
  [
    'different run',
    { container: { ...owned, runId: 'other' }, termination: 'signal', oomKilled: false },
  ],
] as const)('does not credit %s as the fixed deadline control receipt', async (_, receipt) => {
  const pending = Promise.withResolvers<typeof exited>()
  const { driver, runner } = fixture((_container, started, io) => {
    started()
    io.stdout(exactReport)
    return pending.promise
  })
  driver.stop.mockImplementationOnce(() => {
    pending.resolve(exited)
    return Promise.resolve(receipt)
  })
  expect(await runner.run({ ...request, ceilings: { timeMs: 1 } }, true)).toMatchObject({
    confirmed: false,
    outcome: { kind: 'failed', reason: 'interrupted' },
    failures: [],
  })
})

it.each([
  [false, passed],
  [true, { kind: 'limit', limit: 'memory' }],
] as const)('collects evidence after confirmed exit with OOM=%s', async (oomKilled, outcome) => {
  vi.useFakeTimers()
  try {
    const confirmedExit = Promise.withResolvers<undefined>()
    const drain = Promise.withResolvers<undefined>()
    const { driver, runner } = fixture(async (_container, started, io) => {
      started()
      io.exited()
      confirmedExit.resolve(undefined)
      await drain.promise
      io.stdout(exactReport)
      return { ...exited, oomKilled }
    })
    const result = runner.run({ ...request, ceilings: { timeMs: 1 } })
    await confirmedExit.promise
    await vi.advanceTimersByTimeAsync(2)
    const stopAccepted = runner.stop(owned.runId)
    drain.resolve(undefined)
    expect(await result).toMatchObject({ outcome, failures: [] })
    expect(stopAccepted).toBe(false)
    for (const action of [driver.stop, driver.remove])
      expect(action).toHaveBeenCalledExactlyOnceWith(owned)
  } finally {
    vi.useRealTimers()
  }
})

it.each([false, true])('preserves a failed create with stop requested=%s', async (stop) => {
  const start = vi.fn(() => Promise.resolve(exited))
  const { driver, runner } = fixture(start)
  const create = Promise.withResolvers<string>()
  driver.create.mockReturnValueOnce(create.promise)
  const run = runner.run(request)
  if (stop) expect(runner.stop(owned.runId)).toBe(true)
  create.reject(new Error('Creation failed'))
  expect(await run).toEqual({
    outcome: stop
      ? { kind: 'stopped' }
      : { kind: 'failed', reason: 'container-not-started', detail: 'No start' },
    failures: [],
  })
  for (const action of [start, driver.stop, driver.remove]) expect(action).not.toHaveBeenCalled()
})

const emptyFile = (path: string) => ({ path, contentBase64: '' })
const numberedFiles = (count: number) =>
  Array.from({ length: count }, (_, index) => emptyFile(`samples/file-${String(index)}.txt`))
type RunRequest = Parameters<ReturnType<typeof checkRunner>['run']>[0]

it.each<[string, Partial<RunRequest>]>([
  ['an invalid exercise slug', { exerciseSlug: 'Probe' }],
  [
    'a file that is also a parent directory',
    { files: [...request.files, emptyFile('probe.py/a')] },
  ],
  ['too many files', { files: numberedFiles(1_001) }],
  [
    'too many inodes including the directory and root',
    { files: [...request.files, ...numberedFiles(998)] },
  ],
  [
    'encoded data beyond the byte allowance',
    { files: [{ path: 'probe.py', contentBase64: 'A'.repeat(22_369_628) }] },
  ],
  [
    'decoded data one byte beyond the allowance',
    // The single padding character keeps the encoded length at its separate cap.
    {
      files: [
        { path: 'probe.py', contentBase64: Buffer.alloc(16 * 1024 ** 2 + 1).toString('base64') },
      ],
    },
  ],
  ['no solution file', { files: [emptyFile('samples/readme.txt')] }],
])('rejects %s without touching the driver', async (_label, changes) => {
  const start = vi.fn(() => Promise.resolve(exited))
  const { driver, runner } = fixture(start)
  expect(await runner.run({ ...request, ...changes })).toEqual({
    outcome: { kind: 'failed', reason: 'container-not-started', detail: 'Bad input' },
    failures: [],
  })
  for (const action of [driver.create, start, driver.stop, driver.remove])
    expect(action).not.toHaveBeenCalled()
})

it('transfers nested empty and block-aligned files with their exact TAR boundaries', async () => {
  const empty = emptyFile('samples/nested/empty.txt')
  const path = `samples/nested/${'a'.repeat(85)}`
  const content = Buffer.from('x'.repeat(512))
  const files = [...request.files, empty, { path, contentBase64: content.toString('base64') }]
  const { driver, runner } = fixture((container, started, io) => {
    expect(container).toEqual(owned)
    started()
    const tar = Buffer.concat([...io.stdin])
    expect(tar.toString('ascii', 1_024, 1_048)).toBe('samples/nested/empty.txt')
    expect(tar.toString('ascii', 1_148, 1_160)).toBe('00000000000\0')
    expect(tar.toString('ascii', 1_536, 1_636)).toBe(path)
    expect(tar.toString('ascii', 1_660, 1_672)).toBe('00000001000\0')
    expect(tar.subarray(2_048, 2_560)).toEqual(content)
    expect(tar.subarray(2_560)).toEqual(Buffer.alloc(1_024))
    io.stdout(exactReport)
    io.exited()
    return Promise.resolve(exited)
  })
  expect(await runner.run({ ...request, files })).toEqual({
    confirmed: true,
    outcome: { ...passed, error: null, environmentOutput: '', outputTruncated: false },
    failures: [],
  })
  for (const action of [driver.stop, driver.remove])
    expect(action).toHaveBeenCalledExactlyOnceWith(owned)
})

it('keeps the check slot reserved until the exact container is confirmed stopped', async () => {
  using stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)
  const ready = Promise.withResolvers<undefined>()
  const attachment = Promise.withResolvers<typeof exited>()
  const start = vi.fn<DockerReportDriver['startCheck']>((container, started) => {
    expect(container).toEqual(owned)
    started()
    ready.resolve(undefined)
    return attachment.promise
  })
  const { driver, runner } = fixture(start)
  driver.stop.mockRejectedValueOnce(new Error('Stop could not be confirmed'))
  const first = runner.run(request)
  await ready.promise
  const retry = { ...request, runId: 'r2' }
  const overlapping = runner.run(retry)
  attachment.reject(new Error('Lost attachment'))
  const busy = { outcome: { kind: 'busy' }, failures: [] }
  expect(await overlapping).toEqual(busy)
  expect(await first).toEqual({
    confirmed: false,
    outcome: { kind: 'failed', reason: 'interrupted', detail: 'No report' },
    failures: [{ kind: 'container', operation: 'stop' }],
  })
  expect(await runner.run(retry)).toEqual(busy)
  expect(driver.create).toHaveBeenCalledTimes(1)
  expect(start).toHaveBeenCalledTimes(1)
  expect(driver.stop).toHaveBeenCalledExactlyOnceWith(owned)
  expect(driver.remove).not.toHaveBeenCalled()
  expect(stderr.mock.calls.map(([message]) => message)).toEqual([
    'Runner cleanup failed: stop container\n',
  ])
})
