import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'

import { expect, test } from 'vitest'

import { changeRoutes } from '../../../packages/learn/src/host/practice/service/runner/change-routes.ts'
import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const id = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c'
const other = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7d'
const profile = 'python-3.13-r1'
const install = { kind: 'install-profile', languageProfileId: profile } as const
const verify = { kind: 'verify' } as const
async function connect(home: string, run: Parameters<typeof changeRoutes>[2]) {
  const token = Buffer.alloc(32, 3).toString('base64url')
  const status = () => Promise.reject(new Error('Unexpected status request'))
  const admit = ({ kind }: { kind: string }) => (kind === 'remove-profile' ? 'no-space' : undefined)
  const handle = changeRoutes([profile], admit, run)
  const { server, socketPath } = await startRunnerServer(
    home,
    Readable.from([token]),
    status,
    handle,
  )
  return Object.assign(server, { args: [socketPath, token] as const })
}
const error = (status: number, code: string) => ({ status, body: { error: { code } } })

test('admits one change and observes completion over native IPC', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pending = Promise.withResolvers<undefined>()
  await using runner = await connect(home.path, () => pending.promise)
  const { args } = runner
  const unknown = { ...install, languageProfileId: 'unknown' }
  const remove = { kind: 'remove-profile', languageProfileId: profile } as const
  expect(await client.putChange(...args, id, unknown)).toMatchObject(
    error(404, 'profile-not-found'),
  )
  expect(await client.putChange(...args, id, remove)).toMatchObject(error(507, 'no-space'))
  const accepted = await client.putChange(...args, id, install)
  if (accepted.status !== 202) throw new Error('Expected the initial change to be accepted')
  expect(accepted.body.changeId).toBe(id)
  expect(accepted.body.request).toEqual(install)
  expect(await client.putChange(...args, id, verify)).toEqual({ ...accepted, status: 200 })
  expect(await client.putChange(...args, other, install)).toMatchObject(
    error(409, 'change-in-progress'),
  )
  expect(await client.getChange(...args, id, 1)).toMatchObject({ body: { state: 'running' } })
  const waiting = client.getChange(...args, id, 30_000)
  expect(await Promise.race([waiting, delay(20, 'pending')])).toBe('pending')
  pending.resolve(undefined)
  expect(await waiting).toMatchObject({ body: { state: 'finished', step: null } })
  expect(await client.getChange(...args, id, 1)).toEqual(await waiting)
  expect(await client.getChange(...args, other)).toMatchObject(error(404, 'change-not-found'))
  expect(await client.getChange(...args, id, 30_001)).toMatchObject(error(400, 'invalid-request'))
})

test.each([
  ['verify', 'stopped', null],
  ['remove-all', 'running', 'removing'],
] as const)('stops or preserves %s as %s', async (kind, state, step) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pending = Promise.withResolvers<undefined>()
  await using runner = await connect(home.path, (_, signal, report) => {
    if (kind === 'remove-all') report('removing', [])
    signal.addEventListener('abort', () => {
      pending.resolve(undefined)
    })
    return pending.promise
  })
  const { args } = runner
  await client.putChange(...args, id, { kind })
  const stopped = await client.stopChange(...args, id)
  expect(stopped).toMatchObject({ status: 200, body: { state, step } })
  expect(await client.stopChange(...args, id)).toEqual(stopped)
  if (kind === 'remove-all') {
    pending.reject(new Error('/private/path fake file content'))
    const failed = await client.getChange(...args, id, 100)
    expect(failed).toMatchObject({ body: { state: 'failed', reason: 'Runner operation failed' } })
  }
})
