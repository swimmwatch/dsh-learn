import { execFile } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { promisify } from 'node:util'

import { expect, test } from 'vitest'

import {
  CHANGE,
  type RunnerChange,
  type RunnerChangeRequest,
} from '../../../packages/learn/src/host/practice/service/runner/change-contract.ts'
import { runDockerCheckCommand } from '../../../packages/learn/src/host/practice/service/runner/docker-check-adapter.ts'
import { readEngineStatus } from '../../../packages/learn/src/host/practice/service/runner/engine-status.ts'
import { startProfileRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/install-profile.ts'
import { localDockerArgs } from '../../../packages/learn/src/host/practice/service/runner/local-docker.ts'
import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'
import { OWNERSHIP_LABELS } from '../../../packages/learn/src/host/practice/service/runner/owned-objects.ts'
import { PROFILES } from '../../../packages/learn/src/host/practice/service/runner/runner-profiles.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const endpoint = 'unix:///var/run/docker.sock'
const profiles = [
  ['python-3.13-r1', 'python'],
  ['go-1.27-r1', 'go'],
  ['typescript-r1', 'typescript'],
] as const
const controls = 'correct wrong compile-error runtime-error time-limit memory-limit'.split(' ')
const proofs =
  'network user privileges filesystem docker-access time memory cpu processes disk files output report'
    .split(' ')
    .map((limit) => ({ limit, passed: true, detail: null }))
const waitMs = 30_000
const installBudgetMs = 10 * 60_000
const cleanupBudgetMs = 60_000

type Engine = { id: string; version: string }
function nativePreflight(env: NodeJS.ProcessEnv): Engine | undefined {
  if (env.DSH_LEARN_NATIVE_RUNNER !== '1') return
  const { DSH_LEARN_NATIVE_ENGINE_ID: id, DSH_LEARN_NATIVE_ENGINE_VERSION: version } = env
  if (!id?.trim() || !version?.trim())
    throw new Error('Approved local Engine identity and version are required')
  return { id, version }
}

test('requires explicit opt-in and preflight Engine identity before native controls', () => {
  expect(nativePreflight({ DSH_LEARN_NATIVE_RUNNER: 'true' })).toBeUndefined()
  expect(() => nativePreflight({ DSH_LEARN_NATIVE_RUNNER: '1' })).toThrow(
    'Approved local Engine identity and version are required',
  )
})

// The opt-in attests an independent local Engine and disposable-scope preflight.
const engine = nativePreflight(process.env)
const exec = promisify(execFile)
async function verifyEngine(expected: Engine) {
  expect([process.platform, process.arch]).toEqual(['linux', 'x64'])
  const { stdout } = await exec(
    'docker',
    ['context', 'inspect', '--format', '{{json (index .Endpoints "docker").Host}}'],
    { timeout: 2_000 },
  )
  expect(stdout.trim() === JSON.stringify(endpoint), 'Unexpected Docker endpoint').toBe(true)
  const observed: unknown = JSON.parse(
    await runDockerCheckCommand([
      'info',
      '--format',
      '[{{json .ID}},{{json .ServerVersion}},{{json .OSType}},{{json .Architecture}}]',
    ]),
  )
  expect(localDockerArgs([])).toEqual(['--host', endpoint])
  expect(observed).toEqual([expected.id, expected.version, 'linux', 'x86_64'])
}

const ownedContainers = (installationId: string) =>
  runDockerCheckCommand([
    'container',
    'ls',
    '--all',
    '--quiet',
    '--no-trunc',
    '--filter',
    `label=${OWNERSHIP_LABELS.installation}=${installationId}`,
  ])

const record = (observation: object) => process.stdout.write(`${JSON.stringify(observation)}\n`)

type Connection = [socketPath: string, token: string]
function readChange(reply: Awaited<ReturnType<typeof client.getChange>>) {
  if ('error' in reply.body) throw new Error(`Runner refused change: ${reply.body.error.code}`)
  return reply.body
}

function availableWait(until: number) {
  const remaining = Math.floor(until - performance.now() - CHANGE.deadlineMs)
  if (remaining <= 0) throw new Error('Runner change did not reach a terminal state')
  return Math.min(waitMs, remaining)
}

async function waitForChange(
  args: Connection,
  body: RunnerChange,
  until: number,
  observe?: (running: RunnerChange) => void,
) {
  let current = body
  while (current.state === 'running') {
    observe?.(current)
    current = readChange(await client.getChange(...args, body.changeId, availableWait(until)))
  }
  return current
}

async function runChange(
  args: Connection,
  id: string,
  request: RunnerChangeRequest,
  until: number,
) {
  let sawProof = false
  availableWait(until)
  const admitted = readChange(await client.putChange(...args, id, request))
  const body = await waitForChange(args, admitted, until, (running) => {
    if (running.step === 'verifying-isolation') {
      expect(running.controlRuns).toEqual([])
      sawProof = true
    }
  })
  return { body, sawProof }
}

async function stopAndConfirm(
  args: Connection,
  id: string,
  until: number,
  observe: (body: RunnerChange) => void,
) {
  availableWait(until)
  // A lost or refused stop reply is not proof of quiescence. Read the same change.
  const stopped = await client
    .stopChange(...args, id)
    .then(readChange)
    .catch(async () => readChange(await client.getChange(...args, id, availableWait(until))))
  observe(await waitForChange(args, stopped, until, observe))
}

type Installation = Awaited<ReturnType<typeof runChange>>
type Scope = Awaited<ReturnType<typeof startProfileRunnerServer>> & {
  home: Awaited<ReturnType<typeof mkdtempDisposable>>
  token: string
  installationId: string
  languageProfileId: string
  engineVersion?: string
  assertInstallation: (result: Installation, args: Connection) => Promise<void>
  recheckEngine: () => Promise<void>
  inventory: () => Promise<string>
  report: (observation: object) => void
}
async function qualifyAndClean(scope: Scope) {
  const { home, server: opened, socketPath, token, installationId, report } = scope
  const installChangeId = randomUUID()
  const removalChangeId = randomUUID()
  let failure: { error: unknown } | undefined
  let terminal = false
  let stage = 'preflight'
  try {
    {
      await using server = opened
      expect(server.address()).toBe(socketPath)
      const args: Connection = [socketPath, token]
      if (scope.engineVersion) {
        const initial = await client.getStatus(...args)
        expect(initial.docker).toEqual({
          available: true,
          engineVersion: scope.engineVersion,
          reason: null,
        })
        expect(initial.profiles).toEqual([])
        expect(initial.isolationVerifiedAt).toBeNull()
      }
      try {
        const request = {
          kind: 'install-profile',
          languageProfileId: scope.languageProfileId,
        } as const
        const until = performance.now() + installBudgetMs
        const installation = await runChange(args, installChangeId, request, until)
        terminal = true
        await scope.assertInstallation(installation, args)
      } catch (error) {
        failure = { error }
      }
      stage = 'engine'
      await scope.recheckEngine()
      const until = performance.now() + cleanupBudgetMs
      if (!terminal) {
        stage = 'stop'
        await stopAndConfirm(args, installChangeId, until, (stop) => {
          report({ installationId, stop })
        })
      }
      stage = 'remove-all'
      const removal = await runChange(args, removalChangeId, { kind: 'remove-all' }, until)
      report({ installationId, removal: removal.body })
      expect(removal.body).toMatchObject({ state: 'finished', reason: null })
      stage = 'inventory'
      const remaining = (await scope.inventory()).trim()
      report({ installationId, remaining })
      expect(remaining).toBe('')
      expect(await client.getStatus(...args)).toMatchObject({ profiles: [], changeId: null })
      stage = 'dispose'
    }
    // Close the test listener before deleting its confirmed-clean private home.
    await home.remove()
  } catch (error) {
    report({ installationId, installChangeId, removalChangeId, cleanup: 'unconfirmed', stage })
    if (!failure) throw error
  }
  if (failure) throw failure.error
}

test.each(['put', 'poll', 'stop', 'inventory'] as const)(
  'handles unclean installation at %s',
  async (failure) => {
    await using scratch = await mkdtempDisposable(join(tmpdir(), 'runner-cleanup-'))
    const home = await mkdtempDisposable(join(scratch.path, 'private-'))
    const marker = join(home.path, 'evidence')
    await writeFile(marker, 'offline evidence')
    const token = Buffer.alloc(32, 4).toString('base64url')
    const [languageProfileId] = profiles[0]
    const request = { kind: 'install-profile', languageProfileId } as const
    const calls: string[] = []
    const observations: object[] = []
    let installId: string | undefined
    let stopping = false
    const remaining = failure === 'inventory' ? 'a'.repeat(64) : ''
    const runner = await startRunnerServer(
      home.path,
      Readable.from([token]),
      () => readEngineStatus({ serverVersion: 'offline', callDocker: () => Promise.resolve('{}') }),
      (input) => {
        const { operation, changeId } = input
        calls.push(operation === 'putChange' ? input.body.kind : operation)
        const body: RunnerChange = {
          changeId,
          request,
          state: 'stopped',
          step: null,
          reason: null,
          controlRuns: [],
        }
        const running = { ...body, state: 'running', step: 'downloading' } as const
        if (operation === 'putChange') {
          if (input.body.kind === 'remove-all' && changeId !== installId)
            return { status: 200, body: { ...body, request: input.body, state: 'finished' } }
          expect(input.body).toEqual(request)
          installId = changeId
          if (failure === 'put') throw new Error('Simulated lost installation reply')
          return { status: 202, body: running }
        }
        expect(changeId).toBe(installId)
        if (operation === 'stopChange') {
          stopping = true
          return { status: 200, body: failure === 'put' ? body : running }
        }
        if (stopping) {
          if (failure === 'stop')
            return {
              status: 404,
              body: { error: { code: 'change-not-found', message: 'Not found' } },
            }
          return { status: 200, body }
        }
        throw new Error('Simulated failed installation poll')
      },
    )
    await expect(
      qualifyAndClean({
        ...runner,
        token,
        home,
        installationId: 'offline',
        languageProfileId,
        recheckEngine: () => Promise.resolve(),
        inventory: () => {
          calls.push('inventory')
          return Promise.resolve(remaining)
        },
        report: (observation) => observations.push(observation),
        assertInstallation: () => Promise.reject(new Error('Installation was not qualified')),
      }),
    ).rejects.toThrow('Runner refused change: internal')
    const installCalls =
      failure === 'put'
        ? ['install-profile', 'stopChange']
        : ['install-profile', 'getChange', 'stopChange', 'getChange']
    expect(runner.server.listening).toBe(false)
    if (failure === 'stop' || failure === 'inventory') {
      expect(observations).toContainEqual(
        expect.objectContaining({ cleanup: 'unconfirmed', stage: failure }),
      )
      await expect(readFile(marker, 'utf8')).resolves.toBe('offline evidence')
    } else {
      await expect(readFile(marker, 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
    }
    expect(calls).toEqual(
      failure === 'stop' ? installCalls : [...installCalls, 'remove-all', 'inventory'],
    )
    const state = failure === 'stop' ? 'running' : 'stopped'
    expect(observations.filter((item) => 'stop' in item).at(-1)).toMatchObject({ stop: { state } })
    if (failure !== 'stop')
      expect(observations).toContainEqual({ installationId: 'offline', remaining })
  },
)

test.skipIf(!engine).each(profiles)(
  'qualifies the shipped controls with %s as the first native profile',
  async (languageProfileId, language) => {
    if (!engine) throw new Error('Native control requires preflight')
    const pin = PROFILES.find((profile) => profile.language === language)
    if (!pin) throw new Error('Shipped runner pin is missing')
    await verifyEngine(engine)
    const installationId = randomUUID()
    expect((await ownedContainers(installationId)).trim()).toBe('')
    const home = await mkdtempDisposable(join(tmpdir(), 'dsh-native-'))
    const token = randomBytes(32).toString('base64url')
    record({ languageProfileId, installationId, home: home.path, engine, image: pin.image })
    const runner = await startProfileRunnerServer(home.path, Readable.from([token]), {
      installationId,
      serverVersion: 'native-product-test',
      exclusivePrivateHome: home.path,
    })
    await qualifyAndClean({
      ...runner,
      token,
      home,
      installationId,
      languageProfileId,
      recheckEngine: () => verifyEngine(engine),
      inventory: () => ownedContainers(installationId),
      report: record,
      engineVersion: engine.version,
      async assertInstallation(installation, args) {
        const status = await client.getStatus(...args)
        const expectedControls = controls.map((solution) => ({
          languageProfileId,
          solution,
          passed: true,
        }))
        record({
          expectedControls,
          actualControls: installation.body.controlRuns,
          expectedProofs: proofs,
          actualProofs: status.isolation,
          sawProof: installation.sawProof,
          reason: installation.body.reason,
        })
        expect(installation.body).toMatchObject({
          state: 'finished',
          reason: null,
          controlRuns: expectedControls,
        })
        expect(installation.sawProof).toBe(true)
        expect(status.isolation).toEqual(proofs)
        expect(status.isolationVerifiedAt).not.toBeNull()
        expect(status.profiles).toEqual([
          expect.objectContaining({
            languageProfileId,
            state: 'ready',
            imageDigest: pin.imageDigest,
            architecture: 'amd64',
            emulated: false,
          }),
        ])
      },
    })
  },
  installBudgetMs + cleanupBudgetMs + 2 * waitMs,
)
