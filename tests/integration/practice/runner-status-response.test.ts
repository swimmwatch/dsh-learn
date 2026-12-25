import { mkdtempDisposable } from 'node:fs/promises'
import { createServer, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { bindRunnerListener } from '../../../packages/learn/src/host/practice/service/runner/listener-lifecycle.ts'
import { getStatus } from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const status = {
  apiVersion: 1,
  serverVersion: 'test',
  docker: { available: true, engineVersion: '29', reason: null },
  isolation: [],
  isolationVerifiedAt: null,
  profiles: [],
  activeRuns: 0,
  changeId: null,
}
const token = Buffer.alloc(32, 1).toString('base64url')
const OK = 200
const UNAUTHORIZED = 401
const BODY_LIMIT = 16_777_216

async function withFakePeer(
  send: (response: ServerResponse) => void,
  run: (socketPath: string) => Promise<void>,
) {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const { server, socketPath } = await bindRunnerListener(
    createServer((_, res) => {
      send(res)
    }),
    home.path,
  )
  await using listening = server
  expect(listening.address()).toBe(socketPath)
  await run(socketPath)
}

test('rejects a non-success status without waiting for its body', async () => {
  await withFakePeer(
    (res) => {
      res.writeHead(UNAUTHORIZED).flushHeaders()
    },
    async (socketPath) => {
      const deadline = AbortSignal.timeout(2_000)
      using timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline)
      await expect(getStatus(socketPath, token)).rejects.toThrow(/^Runner status request failed$/u)
      expect(timeout).toHaveBeenCalledWith(2_000)
      expect(deadline.aborted).toBe(false)
    },
  )
})

test.each([false, true])(
  'rejects a status one byte over the limit (declared: %s)',
  async (declared) => {
    const body = JSON.stringify(status).padEnd(BODY_LIMIT)
    await withFakePeer(
      (res) => {
        res.writeHead(OK, declared ? { 'content-length': BODY_LIMIT + 1 } : {})
        res.write(body)
        res.end(' ')
      },
      async (socketPath) => {
        await expect(getStatus(socketPath, token)).rejects.toThrow(
          /^Runner status request failed$/u,
        )
      },
    )
  },
)

const profile = {
  languageProfileId: 'python-3.13-r1',
  state: 'ready',
  reason: null,
  imageDigest: 'sha256:fixture',
  architecture: 'amd64',
  emulated: false,
  limits: {
    timeMs: 2000,
    memoryBytes: 1024,
    cpus: 0.5,
    processes: 30,
    files: 100,
    diskBytes: 1024,
    outputBytes: 1024,
    reportBytes: 1024,
  },
  verifiedAt: '2026-12-25T00:00:00Z',
}
const detailedStatus = {
  ...status,
  serverVersion: 'tést',
  isolation: [{ limit: 'network', passed: true, detail: null }],
  profiles: [profile],
}

test('reads nested v1 status at the exact UTF-8 byte limit', async () => {
  const json = JSON.stringify(detailedStatus)
  const body = json + ' '.repeat(BODY_LIMIT - Buffer.byteLength(json))
  await withFakePeer(
    (res) => res.writeHead(OK).end(body),
    async (socketPath) => {
      await expect(getStatus(socketPath, token)).resolves.toEqual(detailedStatus)
    },
  )
})

test.each([
  ['non-object', 'false'],
  ['array', '[]'],
  ['null', 'null'],
  ['missing fields', '{}'],
  ['unknown field', JSON.stringify({ ...status, note: 'fixture' })],
  ['incompatible version', JSON.stringify({ ...status, apiVersion: 2 })],
  ['invalid version label', JSON.stringify({ ...status, serverVersion: false })],
  [
    'invalid Docker status',
    JSON.stringify({ ...status, docker: { ...status.docker, available: 1 } }),
  ],
  ['invalid isolation list', JSON.stringify({ ...status, isolation: null })],
  [
    'invalid isolation check',
    JSON.stringify({ ...status, isolation: [{ limit: 'fixture', passed: true, detail: null }] }),
  ],
  ['invalid nullable field', JSON.stringify({ ...status, isolationVerifiedAt: 12 })],
  ['invalid profile list', JSON.stringify({ ...status, profiles: 'fixture' })],
  ['invalid profile', JSON.stringify({ ...status, profiles: [{ ...profile, state: 'fixture' }] })],
  [
    'invalid limit type',
    JSON.stringify({
      ...status,
      profiles: [{ ...profile, limits: { ...profile.limits, cpus: 'fixture' } }],
    }),
  ],
  ['non-finite limit', JSON.stringify(detailedStatus).replace('"cpus":0.5', '"cpus":1e309')],
  ['invalid negative limit', JSON.stringify(detailedStatus).replace('"cpus":0.5', '"cpus":-1')],
  ['invalid count type', JSON.stringify({ ...status, activeRuns: 'fixture' })],
  ['fractional count', JSON.stringify({ ...status, activeRuns: 0.5 })],
  ['negative count', JSON.stringify({ ...status, activeRuns: -1 })],
  ['invalid change identifier', JSON.stringify({ ...status, changeId: true })],
  ['malformed JSON', '{'],
  ['invalid UTF-8', Buffer.from(JSON.stringify(detailedStatus), 'latin1')],
] as const)('rejects %s from a native status peer', async (_, body) => {
  await withFakePeer(
    (res) => res.writeHead(OK).end(body),
    async (socketPath) => {
      await expect(getStatus(socketPath, token)).rejects.toThrow(/^Runner status request failed$/u)
    },
  )
})
