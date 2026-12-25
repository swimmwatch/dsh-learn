import { mkdtempDisposable } from 'node:fs/promises'
import { createServer, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { bindRunnerListener } from '../../../packages/learn/src/host/practice/service/runner/listener-lifecycle.ts'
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

async function withFakePeer<T>(send: (res: ServerResponse) => void, run: (path: string) => T) {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const { server, socketPath } = await bindRunnerListener(
    createServer((_, res) => {
      send(res)
    }),
    home.path,
  )
  await using listening = server
  expect(listening.address()).toBe(socketPath)
  return await run(socketPath)
}

const get = (path: string) => client.getChange(path, token, id)
const put = (path: string) => client.putChange(path, token, id, { kind: 'verify' })
const stop = (path: string) => client.stopChange(path, token, id)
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

test('allows ten seconds of transport time beyond each requested change wait', async () => {
  using timeout = vi.spyOn(AbortSignal, 'timeout')
  await withFakePeer(reply(OK, change), async (path) => {
    await put(path)
    await get(path)
    await client.getChange(path, token, id, 750)
    await client.getChange(path, token, id, 30_000)
    await stop(path)
  })
  expect(timeout.mock.calls).toEqual([[10_000], [10_000], [10_750], [40_000], [10_000]])
})

test.each([
  ['isolation:docker-access', 'isolation:docker-access'],
  ['control:compile-error', 'control:compile-error'],
  ['Runner operation failed', 'Runner operation failed'],
  ['isolation:unrecognized', 'Runner operation failed'],
  ['control:trial-run', 'Runner operation failed'],
  ['control:correct /private/path fake file content', 'Runner operation failed'],
])('decodes only exact allowlisted failure reasons (%s)', async (reason, expected) => {
  const body = { ...change, state: 'failed', step: null, reason }
  expect(await withFakePeer(reply(OK, body), get)).toEqual({
    status: OK,
    body: { ...body, reason: expected },
  })
})

test.each([
  ['mismatched ID', { changeId: 'other' }],
  ['unknown kind', { request: { kind: 'uninstall' } }],
  ['missing profile ID', { request: { kind: 'install-profile' } }],
  ['unexpected request field', { request: { kind: 'verify', languageProfileId: 'unexpected' } }],
  ['unknown state', { state: 'pending' }],
  ['unknown step', { step: 'copying' }],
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
  [get, CONFLICT, error('change-not-found')],
  [get, NOT_FOUND, error('run-not-found')],
  [get, NOT_FOUND, error('change-not-found', 42)],
  [get, NOT_FOUND, { error: { code: 'change-not-found' } }],
  [get, NOT_FOUND, { ...error('change-not-found'), debug: token }],
  [get, OK, error('change-not-found')],
  [put, NOT_FOUND, error('change-not-found')],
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
