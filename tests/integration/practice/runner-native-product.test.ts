import { execFile } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'

import { expect, test } from 'vitest'

import {
  CHANGE,
  type RunnerChange,
} from '../../../packages/learn/src/host/practice/service/runner/change-contract.ts'
import { containerSettings } from '../../../packages/learn/src/host/practice/service/runner/container-settings.ts'
import {
  observeDockerCheck,
  runDockerCheckCommand,
} from '../../../packages/learn/src/host/practice/service/runner/docker-check-adapter.ts'
import { dockerCheckCleanup } from '../../../packages/learn/src/host/practice/service/runner/docker-check-cleanup.ts'
import { dockerCheckCreate } from '../../../packages/learn/src/host/practice/service/runner/docker-check-create.ts'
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
const removalAdmission = { attempts: 5, pauseMs: 500 }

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
const removeOnly = process.env.DSH_LEARN_NATIVE_REMOVE_ALL === '1'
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
  const matches =
    JSON.stringify(observed) === JSON.stringify([expected.id, expected.version, 'linux', 'x86_64'])
  expect(matches, 'Unexpected Docker Engine identity, version or platform').toBe(true)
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

type Observe = (body: RunnerChange) => void
async function waitForChange(args: Connection, body: RunnerChange, until: number, note?: Observe) {
  let current = body
  while (current.state === 'running') {
    note?.(current)
    current = readChange(await client.getChange(...args, body.changeId, availableWait(until)))
  }
  return current
}

async function install(args: Connection, id: string, languageProfileId: string) {
  const until = performance.now() + installBudgetMs
  const request = { kind: 'install-profile', languageProfileId } as const
  let sawProof = false
  const admitted = readChange(await client.putChange(...args, id, request))
  const body = await waitForChange(args, admitted, until, (running) => {
    if (running.step === 'verifying-isolation') {
      expect(running.controlRuns).toEqual([])
      sawProof = true
    }
  })
  return { body, sawProof }
}

async function removeAll(args: Connection, id: string, until: number, report: Scope['report']) {
  for (let attempt = 1; ; attempt++) {
    availableWait(until)
    const reply = await client.putChange(...args, id, { kind: 'remove-all' })
    // A terminal stop can precede release of the change slot. Only a definite rejection is safe to retry.
    const busy = 'error' in reply.body && reply.body.error.code === 'change-in-progress'
    if (busy) report({ removalChangeId: id, admission: 'change-in-progress', attempt })
    if (!busy || attempt === removalAdmission.attempts)
      return waitForChange(args, readChange(reply), until)
    await delay(Math.min(removalAdmission.pauseMs, availableWait(until)))
  }
}

async function stopAndConfirm(args: Connection, id: string, until: number, observe: Observe) {
  availableWait(until)
  // A lost or refused stop reply is not proof of quiescence. Read the same change.
  const stopped = await client
    .stopChange(...args, id)
    .then(readChange)
    .catch(async () => readChange(await client.getChange(...args, id, availableWait(until))))
  observe(await waitForChange(args, stopped, until, observe))
}

type Installation = Awaited<ReturnType<typeof install>>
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
      if (scope.engineVersion)
        expect(await client.getStatus(...args)).toMatchObject({
          docker: { available: true, engineVersion: scope.engineVersion, reason: null },
          profiles: [],
          isolationVerifiedAt: null,
        })
      try {
        const installation = await install(args, installChangeId, scope.languageProfileId)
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
      const removal = await removeAll(args, removalChangeId, until, report)
      report({ installationId, removal })
      expect(removal).toMatchObject({ state: 'finished', reason: null })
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

const faults = [
  ['put', [200], ''],
  ['poll', [200], ''],
  ['stop', [], 'stop'],
  ['inventory', [200], 'inventory'],
  ['release', [409, 200], ''],
  ['stuck', [409, 409, 409, 409, 409], 'remove-all'],
  ['unknown', [409, 500], 'remove-all'],
] as const
test.each(faults)('handles unclean installation at %s', async (failure, removals, stage) => {
  await using scratch = await mkdtempDisposable(join(tmpdir(), 'runner-cleanup-'))
  const home = await mkdtempDisposable(join(scratch.path, 'private-'))
  const marker = join(home.path, 'evidence')
  await writeFile(marker, 'offline evidence')
  const token = Buffer.alloc(32, 4).toString('base64url')
  const [languageProfileId] = profiles[0]
  const request = { kind: 'install-profile', languageProfileId } as const
  const calls: string[] = []
  const observations: object[] = []
  const removeIds: string[] = []
  let installId: string | undefined
  const remaining = failure === 'inventory' ? 'a'.repeat(64) : ''
  const waitForStop = ['poll', 'stop', 'inventory'].includes(failure)
  function remove(body: RunnerChange) {
    const status = removals[removeIds.length]
    removeIds.push(body.changeId)
    if (status === 409)
      return { status, body: { error: { code: 'change-in-progress', message: 'Busy' } } }
    if (status !== 200) return { status: 500, body: {} } as const
    return { status, body: { ...body, request: { kind: 'remove-all' }, state: 'finished' } }
  }
  const runner = await startRunnerServer(
    home.path,
    Readable.from([token]),
    () => readEngineStatus({ serverVersion: 'offline', callDocker: () => Promise.resolve('{}') }),
    (input) => {
      const { operation, changeId } = input
      calls.push(operation === 'putChange' ? input.body.kind : operation)
      const common = { changeId, request, reason: null, controlRuns: [] }
      const body: RunnerChange = { ...common, state: 'stopped', step: null }
      const running = { ...body, state: 'running', step: 'downloading' } as const
      if (operation === 'putChange') {
        if (input.body.kind === 'remove-all') return remove(body)
        expect(input.body).toEqual(request)
        installId = changeId
        if (failure === 'put') throw new Error('Simulated lost installation reply')
        return { status: 202, body: running }
      }
      expect(changeId).toBe(installId)
      if (operation === 'stopChange') return { status: 200, body: waitForStop ? running : body }
      if (calls.includes('stopChange')) {
        const missing = { error: { code: 'change-not-found', message: 'Not found' } }
        if (failure === 'stop') return { status: 404, body: missing }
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
  const installCalls = ['install-profile']
  if (failure !== 'put') installCalls.push('getChange')
  installCalls.push('stopChange')
  if (waitForStop) installCalls.push('getChange')
  const inventoried = removals.at(-1) === 200
  expect(runner.server.listening).toBe(false)
  if (stage) {
    expect(observations.at(-1)).toMatchObject({ cleanup: 'unconfirmed', stage })
    await expect(readFile(marker, 'utf8')).resolves.toBe('offline evidence')
  } else await expect(readFile(marker, 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
  expect(calls).toEqual([
    ...installCalls,
    ...removals.map(() => 'remove-all'),
    ...(inventoried ? ['inventory'] : []),
  ])
  expect(new Set(removeIds).size).toBe(removals.length ? 1 : 0)
  expect(removeIds).not.toContain(installId)
  expect(observations.filter((item) => 'admission' in item)).toHaveLength(
    removals.filter((n) => n === 409).length,
  )
  const state = failure === 'stop' ? 'running' : 'stopped'
  expect(observations.filter((item) => 'stop' in item).at(-1)).toMatchObject({ stop: { state } })
  if (inventoried) expect(observations).toContainEqual({ installationId: 'offline', remaining })
})

const inventoryRows = async (args: string[]) =>
  (await runDockerCheckCommand(args)).trim().split('\n').filter(Boolean).sort()

async function nativeInventory() {
  return {
    containers: await inventoryRows(['container', 'ls', '--all', '--quiet', '--no-trunc']),
    images: await inventoryRows([
      'image',
      'ls',
      '--all',
      '--digests',
      '--no-trunc',
      '--format',
      '{{.ID}}\t{{.Repository}}\t{{.Tag}}\t{{.Digest}}',
    ]),
    volumes: await inventoryRows(['volume', 'ls', '--quiet']),
  }
}

type Fixture = Awaited<ReturnType<typeof createInertFixture>>
async function createInertFixture(installationId: string, runId: string) {
  const settings = containerSettings('go', installationId, runId, {})
  if (!settings) throw new Error('Missing shipped fixture settings')
  const id = await dockerCheckCreate(installationId)(settings.args)
  const fixture = { kind: 'container', id, installationId, runId } as const
  record({ fixture, observed: 'created' })
  return fixture
}

test.skipIf(!engine || !removeOnly)(
  'remove-all preserves a separately owned inert native fixture on the cached pin',
  async () => {
    if (!engine) throw new Error('Native removal requires preflight')
    await verifyEngine(engine)
    const pin = PROFILES.find(({ language }) => language === 'go')
    if (!pin) throw new Error('Missing shipped Go pin')
    const platform = await runDockerCheckCommand([
      'image',
      'inspect',
      '--format',
      '[{{json .Os}},{{json .Architecture}},{{json .Config.Volumes}}]',
      pin.image,
    ])
    expect(
      ['["linux","amd64",null]', '["linux","amd64",{}]'].includes(platform.trim()),
      'The exact cached pin must be Linux amd64 with no image volumes',
    ).toBe(true)
    const baseline = await nativeInventory()
    const installationId = randomUUID()
    const separateOwner = randomUUID()
    const controlRun = randomUUID()
    const fixtureRun = randomUUID()
    const changeId = randomUUID()
    expect(installationId).not.toBe(separateOwner)
    expect((await ownedContainers(installationId)).trim()).toBe('')
    expect((await ownedContainers(separateOwner)).trim()).toBe('')
    record({
      pin: pin.image,
      engineVersion: engine.version,
      installationId,
      separateOwner,
      controlRun,
      fixtureRun,
      changeId,
    })
    const home = await mkdtempDisposable(join(tmpdir(), 'dsh-native-removal-'))
    const token = randomBytes(32).toString('base64url')
    let target: Fixture | undefined
    let foreign: Fixture | undefined
    let removalUncertain = false
    try {
      const { server: opened, socketPath } = await startProfileRunnerServer(
        home.path,
        Readable.from([token]),
        { installationId, serverVersion: 'native-product-test', exclusivePrivateHome: home.path },
      )
      await using server = opened
      expect(server.address()).toBe(socketPath)
      foreign = await createInertFixture(separateOwner, fixtureRun)
      target = await createInertFixture(installationId, controlRun)
      await verifyEngine(engine)
      const args: Connection = [socketPath, token]
      const until = performance.now() + cleanupBudgetMs
      removalUncertain = true
      const admitted = readChange(await client.putChange(...args, changeId, { kind: 'remove-all' }))
      const result = await waitForChange(args, admitted, until)
      removalUncertain = false
      record({ result })
      expect(result).toMatchObject({ state: 'finished', reason: null, controlRuns: [] })
      expect((await ownedContainers(installationId)).trim()).toBe('')
      target = undefined
      expect((await ownedContainers(separateOwner)).trim() === foreign.id).toBe(true)
      const survived = (await observeDockerCheck(foreign))?.status === 'created'
      record({
        ownTargetAbsent: true,
        separateFixtureStillCreated: survived,
        separateImageTested: false,
      })
      expect(survived).toBe(true)
    } finally {
      await verifyEngine(engine)
      // Do not race an unconfirmed typed removal with direct cleanup of its target.
      const known = [foreign, removalUncertain ? undefined : target].filter(
        (item) => item !== undefined,
      )
      const cleanup = await Promise.allSettled(
        known.map((item) => dockerCheckCleanup(item.installationId).remove(item)),
      )
      const after = await nativeInventory()
      const sameContainers =
        JSON.stringify(after.containers) === JSON.stringify(baseline.containers)
      const sameImages = JSON.stringify(after.images) === JSON.stringify(baseline.images)
      const sameVolumes = JSON.stringify(after.volumes) === JSON.stringify(baseline.volumes)
      record({
        cleanup: cleanup.map(({ status }) => status),
        removalUncertain,
        sameContainers,
        sameImages,
        sameVolumes,
      })
      expect([removalUncertain, sameContainers, sameImages, sameVolumes]).toEqual([
        false,
        true,
        true,
        true,
      ])
      expect(cleanup.every(({ status }) => status === 'fulfilled')).toBe(true)
      await home.remove()
    }
  },
  cleanupBudgetMs + 2 * waitMs,
)

test.skipIf(!engine || removeOnly).each(profiles)(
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
