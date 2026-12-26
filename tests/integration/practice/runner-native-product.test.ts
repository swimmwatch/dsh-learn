import { execFile } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { promisify } from 'node:util'

import { expect, test } from 'vitest'

import type { RunnerChangeRequest } from '../../../packages/learn/src/host/practice/service/runner/change-contract.ts'
import { runDockerCheckCommand } from '../../../packages/learn/src/host/practice/service/runner/docker-check-adapter.ts'
import { startProfileRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/install-profile.ts'
import { localDockerArgs } from '../../../packages/learn/src/host/practice/service/runner/local-docker.ts'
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

async function runChange(args: Connection, request: RunnerChangeRequest, budgetMs: number) {
  const id = randomUUID()
  let sawProof = false
  const until = Date.now() + budgetMs
  try {
    let body = readChange(await client.putChange(...args, id, request))
    while (body.state === 'running') {
      if (Date.now() >= until) throw new Error('Runner change did not reach a terminal state')
      if (body.step === 'verifying-isolation') {
        expect(body.controlRuns).toEqual([])
        sawProof = true
      }
      body = readChange(await client.getChange(...args, id, waitMs))
    }
    return { body, sawProof }
  } catch (error) {
    if (request.kind === 'install-profile') {
      try {
        record({ stop: await client.stopChange(...args, id) })
      } catch (stopError) {
        throw new AggregateError([error], 'Runner change and stop were not confirmed', {
          cause: stopError,
        })
      }
    }
    throw error
  }
}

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
    let clean = false
    try {
      const { server: opened, socketPath } = await startProfileRunnerServer(
        home.path,
        Readable.from([token]),
        {
          installationId,
          serverVersion: 'native-product-test',
          exclusivePrivateHome: home.path,
        },
      )
      await using server = opened
      expect(server.address()).toBe(socketPath)
      const args: Connection = [socketPath, token]
      const initial = await client.getStatus(...args)
      expect(initial.docker).toEqual({
        available: true,
        engineVersion: engine.version,
        reason: null,
      })
      expect(initial.profiles).toEqual([])
      expect(initial.isolationVerifiedAt).toBeNull()
      const installation = await runChange(
        args,
        { kind: 'install-profile', languageProfileId },
        installBudgetMs,
      )
      try {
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
      } finally {
        await verifyEngine(engine)
        const removal = await runChange(args, { kind: 'remove-all' }, cleanupBudgetMs)
        const remaining = (await ownedContainers(installationId)).trim()
        record({ installationId, removal: removal.body, remaining })
        expect(removal.body).toMatchObject({ state: 'finished', reason: null })
        expect(remaining).toBe('')
        expect((await client.getStatus(...args)).profiles).toEqual([])
        clean = true
      }
    } finally {
      if (clean) await home.remove()
    }
  },
  installBudgetMs + cleanupBudgetMs + 2 * waitMs,
)
