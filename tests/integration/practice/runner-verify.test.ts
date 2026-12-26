import { EventEmitter } from 'node:events'
import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough, Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { startProfileRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/install-profile.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const install = { kind: 'install-profile', languageProfileId: 'typescript-r1' } as const
const verify = { kind: 'verify' } as const
const installId = 'c5935b4d-b752-4fa2-b872-610b5c2e45bb'
const renewalId = 'c5935b4d-b752-4fa2-b872-610b5c2e45bc'
const failedId = 'c5935b4d-b752-4fa2-b872-610b5c2e45bd'
const container = 'a'.repeat(64)
const deviceControls = { Privileged: false, Devices: 0, DeviceRequests: 0, DeviceCgroupRules: 0 }
const platform = { platform: 'linux', arch: 'x64' } as const
const report = (status: 'pass' | 'fail', message?: string) => ({
  version: 2,
  status,
  tests: [{ name: 'probe', status, message }],
})

function substituteDocker() {
  const state = { engine: '29.1.3', memory: 'observed' }
  const operations: string[] = []
  let started = Promise.withResolvers<undefined>()
  const expire = async () => {
    await started.promise
    started = Promise.withResolvers<undefined>()
    await vi.advanceTimersByTimeAsync(40_010)
  }
  let resources = false
  let controlCount = 0
  let runId = ''
  let phase = ''
  let kind = ''
  let argv: string[] = []
  let finishedAt = 0
  let close: (() => void) | undefined
  const oom = () => kind === 'control' && controlCount === 6
  const exitCode = () => (finishedAt ? 143 : oom() ? 137 : 0)
  const controls = [
    report('pass'),
    report('fail', 'Error: expect(value)'),
    { version: 1, status: 'error', message: 'probe.ts(2,3): error TS1002: Invalid syntax' },
    report('fail', 'TypeError: unexpected value'),
    undefined,
    report('pass'),
  ]
  const commands: Record<string, (args: string[]) => string | Promise<string>> = {
    info: () =>
      JSON.stringify({ OSType: 'linux', Architecture: 'x86_64', ServerVersion: state.engine }),
    ls: () => (phase ? container : ''),
    create(args) {
      expect(args).toContain('--pull=never')
      runId = args.find((arg) => arg.startsWith('--label=dsh-learn.run='))?.split('=')[2] ?? ''
      phase = 'created'
      const time = args.at(-4) === `profile-time:${runId}`
      kind = time || args.at(-4) === 'check' ? 'control' : 'proof'
      if (kind === 'proof' && !args.at(-3)?.startsWith('sleep ')) {
        kind = resources ? 'resources' : 'boundary'
        resources = !resources
      }
      argv = time ? ['-c', ...args.slice(-5)] : ['-c', ...args.slice(-3)]
      return container
    },
    inspect: () =>
      JSON.stringify({
        id: container,
        installationId: 'owner',
        runId,
        status: phase,
        running: phase === 'running',
        oomKilled: oom(),
        exitCode: exitCode(),
        ipcMode: 'none',
        stopEvidence: ['/bin/sh', argv, new Date(finishedAt).toISOString()],
        privateIpc: true,
        foreignMount: false,
        deviceControls,
        namespaceModes: [true, true, true, true, true],
      }),
    async stop() {
      await new Promise<void>((resolve) => setTimeout(resolve, 5))
      finishedAt = Date.now()
      close?.()
      return ''
    },
    events() {
      const identity = [container, 'owner', runId, String(BigInt(finishedAt) * 1_000_000n)]
      return ['kill 15 ', 'die  143', 'stop  ']
        .map((facts) => JSON.stringify([...identity, ...facts.split(' ')]))
        .join('\n')
    },
    rm() {
      phase = ''
      finishedAt = 0
      return ''
    },
  }
  const docker: NonNullable<Parameters<typeof startProfileRunnerServer>[3]> = {
    command: async (args) => {
      const cmd = args[0] === 'container' ? args[1] : args[0]
      if (!cmd || !Object.hasOwn(commands, cmd)) throw new Error('Unexpected Docker command')
      return commands[cmd]?.(args) ?? ''
    },
    launch: (args) => {
      const child = Object.assign(new EventEmitter(), {
        stdin: new PassThrough(),
        stdout: new PassThrough(),
        stderr: new PassThrough(),
      })
      if (args[0] === 'image') {
        operations.push('pull')
        queueMicrotask(() => child.emit('close', 0))
        return child
      }
      operations.push(kind)
      phase = 'running'
      const boundary = `DSH_PROOF_V1 ${runId} observed non-root observed observed observed`
      const observed = `${boundary} ${state.memory} observed observed observed observed denied denied`
      const control = kind === 'control' ? controls[controlCount++] : undefined
      const output =
        kind === 'boundary' ? boundary : kind === 'resources' ? observed.padEnd(8_191) : ''
      close = () => {
        child.stdout.end(control ? `\n${JSON.stringify(control)}` : `\n${output}\n`)
        child.stderr.end(kind === 'resources' ? ' '.repeat(32_768) : '')
        phase = 'exited'
        child.emit('close', exitCode())
      }
      const complete = close
      child.stdin.resume().once('end', () => {
        if (kind === 'proof' || (kind === 'control' && !control)) started.resolve(undefined)
        else complete()
      })
      return child
    },
  }
  return { docker, state, operations, expire }
}

test('renews current Engine proof over native IPC without downloading or repeating controls', async () => {
  vi.useFakeTimers()
  try {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const { docker, state, operations, expire } = substituteDocker()
    const token = Buffer.alloc(32, 4).toString('base64url')
    await using runner = await startProfileRunnerServer(
      home.path,
      Readable.from([token]),
      { installationId: 'owner', serverVersion: 'test', host: platform },
      docker,
    ).then(({ server, socketPath }) => Object.assign(server, { socketPath }))
    const args = [runner.socketPath, token] as const
    const status = () => client.getStatus(...args)
    await client.putChange(...args, installId, install)
    await expire()
    await expire()
    await vi.waitFor(async () => {
      expect(await client.getChange(...args, installId)).toMatchObject({
        body: { state: 'finished' },
      })
    })
    const installed = await status()
    expect(installed.profiles).toEqual([expect.objectContaining({ state: 'ready' })])
    operations.length = 0

    state.engine = '29.2.0'
    expect(await status()).toMatchObject({
      docker: { available: true, engineVersion: '29.2.0' },
      isolationVerifiedAt: null,
      profiles: [],
    })
    expect(await client.putChange(...args, renewalId, verify)).toMatchObject({
      status: 202,
      body: { state: 'running', step: 'verifying-isolation', controlRuns: [] },
    })
    await expire()
    expect(await client.getChange(...args, renewalId)).toMatchObject({
      body: { state: 'finished', step: null, reason: null, controlRuns: [] },
    })
    const renewed = await status()
    expect(renewed.isolationVerifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/u)
    expect(renewed.isolationVerifiedAt).not.toBe(installed.isolationVerifiedAt)
    expect(renewed.isolation.every(({ passed }) => passed)).toBe(true)
    expect(renewed.profiles).toEqual(installed.profiles)
    expect(operations.splice(0)).toEqual(['boundary', 'resources', 'proof'])

    state.engine = '29.3.0'
    state.memory = 'contrary'
    await client.putChange(...args, failedId, verify)
    const failed = await client.getChange(...args, failedId, 1000)
    expect(failed).toMatchObject({
      body: { state: 'failed', step: null, reason: 'isolation:memory', controlRuns: [] },
    })
    expect(await status()).toMatchObject({ isolationVerifiedAt: null, profiles: [] })
    expect(await client.putChange(...args, failedId, verify)).toEqual(failed)
    expect(operations).toEqual(['boundary', 'resources'])
  } finally {
    vi.useRealTimers()
  }
})
