import { mkdtempDisposable } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import {
  coordinateChanges,
  pinnedDownloadError,
} from '../../../packages/learn/src/host/practice/service/runner/change-coordinator.ts'
import { changeRoutes } from '../../../packages/learn/src/host/practice/service/runner/change-routes.ts'
import { bindRunnerListener } from '../../../packages/learn/src/host/practice/service/runner/listener-lifecycle.ts'
import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const id = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c'
const token = Buffer.alloc(32, 4).toString('base64url')
const OK = 200
const ACCEPTED = 202
const BAD_REQUEST = 400
const UNAUTHORIZED = 401
const NOT_FOUND = 404
const CONFLICT = 409
const TOO_LARGE = 413
const INTERNAL_ERROR = 500
const UNAVAILABLE = 503
const change = {
  changeId: id,
  request: { kind: 'install-profile', languageProfileId: 'python-3.13-r1' },
  state: 'running',
  step: 'control-runs',
  controlRuns: [{ languageProfileId: 'python-3.13-r1', solution: 'correct', passed: true }],
  reason: null,
}

async function withFakePeer<T>(
  send: (res: ServerResponse, req: IncomingMessage) => void,
  run: (path: string) => T,
) {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const { server, socketPath } = await bindRunnerListener(
    createServer((req, res) => {
      send(res, req)
    }),
    home.path,
  )
  await using listening = server
  expect(listening.address()).toBe(socketPath)
  return await run(socketPath)
}

const get = (path: string) => client.getChange(path, token, id)
const put = (path: string) => client.putChange(path, token, id, { kind: 'remove-all' })
const stop = (path: string) => client.stopChange(path, token, id)
const putInstall = (path: string) =>
  client.putChange(path, token, id, { ...change.request, kind: 'install-profile' })
const reply = (status: number, body: unknown) => (res: ServerResponse) => {
  res.writeHead(status).end(JSON.stringify(body))
}
const failed = /^Runner change request failed$/u
const error = (code: unknown, message: unknown = '/private/path fake-token') => ({
  error: { code, message },
})

test('reads nested change fields from the native peer', async () => {
  expect(await withFakePeer(reply(OK, change), get)).toEqual({ status: OK, body: change })
})

test('sends each exact change request with the corresponding transport deadline', async () => {
  using timeout = vi.spyOn(AbortSignal, 'timeout')
  const requests: unknown[] = []
  await withFakePeer(
    (res, req) => {
      const chunks: Buffer[] = []
      req.on('data', (chunk: Buffer) => chunks.push(chunk))
      req.on('end', () => {
        requests.push({
          method: req.method,
          url: req.url,
          authorization: req.headers.authorization,
          body: Buffer.concat(chunks).toString('utf8'),
        })
        reply(BAD_REQUEST, error('invalid-request'))(res)
      })
    },
    async (path) => {
      await putInstall(path)
      await get(path)
      await client.getChange(path, token, id, 750)
      await client.getChange(path, token, id, 30_000)
      await client.getChange(path, token, 'custom/id ?', 30_001)
      await stop(path)
    },
  )
  const changesPath = '/v1/changes'
  const changePath = `${changesPath}/4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c`
  const encodedId = 'custom%2Fid%20%3F'
  const authorization = `Bearer ${token}`
  expect(requests).toEqual([
    {
      method: 'PUT',
      url: changePath,
      authorization,
      body: '{"kind":"install-profile","languageProfileId":"python-3.13-r1"}',
    },
    { method: 'GET', url: `${changePath}?waitMs=0`, authorization, body: '' },
    { method: 'GET', url: `${changePath}?waitMs=750`, authorization, body: '' },
    { method: 'GET', url: `${changePath}?waitMs=30000`, authorization, body: '' },
    {
      method: 'GET',
      url: `${changesPath}/${encodedId}?waitMs=30001`,
      authorization,
      body: '',
    },
    { method: 'POST', url: `${changePath}/stop`, authorization, body: '' },
  ])
  expect(timeout.mock.calls).toEqual([[10_000], [10_000], [10_750], [40_000], [10_000], [10_000]])
})

test.each([
  ['isolation:docker-access', 'Runner operation failed'],
  ['control:compile-error', 'control:compile-error'],
  ['docker-unavailable', 'docker-unavailable'],
  ['pinned-digest-not-found', 'pinned-digest-not-found'],
  ['no-space', 'no-space'],
  ['Runner operation failed', 'Runner operation failed'],
  ['control:trial-run', 'Runner operation failed'],
  ['control:correct /private/path fake file content', 'Runner operation failed'],
  ['no-space /private/path fake file content', 'Runner operation failed'],
])('decodes only exact allowlisted failure reasons (%s)', async (reason, expected) => {
  const body = { ...change, state: 'failed', step: null, reason }
  expect(await withFakePeer(reply(OK, body), get)).toEqual({
    status: OK,
    body: { ...body, reason: expected },
  })
})

const downloading = { ...change, step: 'downloading', controlRuns: [] }
async function withDownload(download: () => Promise<void>, use: (path: string) => Promise<void>) {
  const changes = coordinateChanges([change.request.languageProfileId], () => undefined, download)
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const { server, socketPath } = await startRunnerServer(
    home.path,
    Readable.from([token]),
    () => {
      throw new Error('Unexpected status request')
    },
    changeRoutes(changes),
  )
  await using listening = server
  expect(listening.address()).toBe(socketPath)
  await use(socketPath)
}

test.each([
  [pinnedDownloadError('docker-unavailable'), 'docker-unavailable'],
  [pinnedDownloadError('pinned-digest-not-found'), 'pinned-digest-not-found'],
  [pinnedDownloadError('no-space'), 'no-space'],
  [new Error('no-space'), 'Runner operation failed'],
  [new Error('write /private/path fake file content'), 'Runner operation failed'],
])(
  'returns only a typed late download reason under the accepted ID (%#)',
  async (error, reason) => {
    const gate = Promise.withResolvers<undefined>()
    await withDownload(
      async () => {
        await gate.promise
        throw error
      },
      async (path) => {
        expect(await putInstall(path)).toEqual({ status: ACCEPTED, body: downloading })
        gate.resolve(undefined)
        expect(await client.getChange(path, token, id, 1000)).toEqual({
          status: OK,
          body: { ...downloading, state: 'failed', step: null, reason },
        })
      },
    )
  },
)

test('does not replace a stopped download with a late failure', async () => {
  const gate = Promise.withResolvers<undefined>()
  await withDownload(
    async () => {
      await gate.promise
      throw pinnedDownloadError('no-space')
    },
    async (path) => {
      expect(await putInstall(path)).toEqual({ status: ACCEPTED, body: downloading })
      const stopped = { status: OK, body: { ...downloading, state: 'stopped', step: null } }
      expect(await stop(path)).toEqual(stopped)
      gate.resolve(undefined)
      expect(await get(path)).toEqual(stopped)
    },
  )
})

test.each([
  ['mismatched ID', { changeId: 'other' }],
  ['unknown kind', { request: { kind: 'uninstall' } }],
  ['legacy verify kind', { request: { kind: 'verify' } }],
  ['missing profile ID', { request: { kind: 'install-profile' } }],
  [
    'unexpected request field',
    { request: { kind: 'remove-all', languageProfileId: 'unexpected' } },
  ],
  ['unknown state', { state: 'pending' }],
  ['unknown step', { step: 'copying' }],
  ['legacy verifying-isolation step', { step: 'verifying-isolation' }],
  ['missing failure reason', { state: 'failed', step: null }],
  ['non-array control runs', { controlRuns: {} }],
  ['malformed control run', { controlRuns: [{ ...change.controlRuns[0], passed: 'true' }] }],
  ['extra field', { debug: '/private/path' }],
])('rejects a successful native reply with %s', async (_, patch) => {
  const body = { ...change, ...patch }
  await expect(withFakePeer(reply(OK, body), get)).rejects.toThrow(failed)
})

test.each([
  ['get', get],
  ['stop', stop],
])('rejects 202 for %s', async (_, run) => {
  await expect(withFakePeer(reply(ACCEPTED, change), run)).rejects.toThrow(failed)
})

test.each([
  ['finished', null],
  ['failed', 'no-space'],
  ['stopped', null],
])('rejects Accepted on PUT with a terminal %s record', async (state, reason) => {
  const body = { ...change, state, reason, step: null }
  await expect(withFakePeer(reply(ACCEPTED, body), put)).rejects.toThrow(failed)
  await expect(withFakePeer(reply(OK, body), put)).resolves.toEqual({ status: OK, body })
})

test.each([
  [get, CONFLICT, error('change-not-found')],
  [get, NOT_FOUND, error('run-not-found')],
  [get, NOT_FOUND, error('change-not-found', 42)],
  [get, NOT_FOUND, { error: { code: 'change-not-found' } }],
  [get, NOT_FOUND, { ...error('change-not-found'), debug: token }],
  [get, OK, error('change-not-found')],
  [put, NOT_FOUND, error('change-not-found')],
  [put, CONFLICT, error('isolation-not-verified')],
  [stop, UNAVAILABLE, error('docker-unavailable')],
])('rejects incompatible native error %#: %j', async (run, status, body) => {
  await expect(withFakePeer(reply(status, body), run)).rejects.toThrow(failed)
})

test.each([
  [get, BAD_REQUEST, 'invalid-request'],
  [put, UNAUTHORIZED, 'unauthorized'],
  [stop, NOT_FOUND, 'change-not-found'],
  [stop, TOO_LARGE, 'too-large'],
  [get, INTERNAL_ERROR, 'internal'],
  [put, UNAVAILABLE, 'docker-unavailable'],
] as const)('returns typed native error %#: %s %s %s', async (run, status, code) => {
  expect(await withFakePeer(reply(status, error(code)), run)).toEqual({
    status,
    body: error(code, 'Runner request rejected'),
  })
})

test.each([
  ['invalid JSON', '{'],
  [
    'invalid UTF-8',
    Buffer.from(
      JSON.stringify({ ...change, request: { ...change.request, languageProfileId: 'café' } }),
      'latin1',
    ),
  ],
  ['one byte over 16 MiB', JSON.stringify(change).padEnd(16_777_217)],
])('rejects a native response with %s', async (_, body) => {
  await expect(
    withFakePeer((res) => {
      res.writeHead(OK).write(body)
      res.end()
    }, get),
  ).rejects.toThrow(failed)
})
