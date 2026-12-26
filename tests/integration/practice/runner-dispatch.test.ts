import { mkdtempDisposable } from 'node:fs/promises'
import { type ClientRequest, type IncomingMessage, request, type RequestOptions } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { text } from 'node:stream/consumers'

import { expect, test } from 'vitest'

import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'

const changeId = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c'
const path = `/v1/changes/${changeId}`
const token = Buffer.alloc(32, 2).toString('base64url')
const authorization = `Bearer ${token}`
const OK = 200
const ACCEPTED = 202
const BAD_REQUEST = 400
const UNAUTHORIZED = 401
const CONTENT_TOO_LARGE = 413
const reply = {
  changeId,
  request: { kind: 'install-profile', languageProfileId: 'python-3.13-r1' },
  state: 'running',
  step: 'downloading',
  controlRuns: [],
  reason: null,
}

async function call(
  socketPath: string,
  options: RequestOptions,
  send: (req: ClientRequest) => void = (req) => req.end(),
) {
  const res = await new Promise<IncomingMessage>((resolve, reject) => {
    const req = request({ socketPath, path, headers: { authorization }, ...options }, resolve)
    send(req.on('error', reject))
  })
  return { status: res.statusCode, body: await text(res) }
}

async function withRunner(
  run: (socketPath: string, seen: unknown[]) => Promise<void>,
  replyBody: object = reply,
) {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const seen: unknown[] = []
  const handoff = Readable.from([token])
  const getStatus = () => Promise.reject(new Error('Unexpected status request'))
  const handle: NonNullable<Parameters<typeof startRunnerServer>[3]> = (change) => {
    seen.push(change)
    return { status: change.operation === 'putChange' ? ACCEPTED : OK, body: replyBody }
  }
  const { server, socketPath } = await startRunnerServer(home.path, handoff, getStatus, handle)
  await using listening = server
  expect(listening.address()).toBe(socketPath)
  await run(socketPath, seen)
}

test('delivers an authenticated PUT over native IPC', async () => {
  await withRunner(async (socketPath, seen) => {
    const body = { kind: 'install-profile', languageProfileId: 'python-3.13-r1' }
    const res = await call(socketPath, { method: 'PUT' }, (req) => req.end(JSON.stringify(body)))
    expect(res).toEqual({ status: ACCEPTED, body: JSON.stringify(reply) })
    expect(seen).toEqual([{ operation: 'putChange', changeId, body }])
  })
})

test('dispatches GET and stop, rejecting unrelated paths, methods and authentication', async () => {
  await withRunner(async (socketPath, seen) => {
    expect(await call(socketPath, {})).toEqual({ status: OK, body: JSON.stringify(reply) })
    expect((await call(socketPath, { path: `${path}?waitMs=30000` })).status).toBe(OK)
    expect((await call(socketPath, { path: `${path}/stop`, method: 'POST' })).status).toBe(OK)
    const headers = { authorization, 'content-length': '1' }
    expect(await call(socketPath, { headers }, (req) => req.end('x'))).toEqual(
      rejection(BAD_REQUEST, 'invalid-request'),
    )
    for (const options of [
      { method: 'PUT', headers: {} },
      { method: 'PUT', headers: { authorization: 'Bearer fixture-only' } },
      { method: 'PUT', path: '/v1/runs/fixture' },
      { method: 'GET', path: '/v1/changes/not-a-uuid' },
      { method: 'PUT', path: `${path}/stop` },
      { method: 'GET', path: `${path}?waitMs=30001` },
      { method: 'GET', path: `${path}?waitMs=1&extra=1` },
      { method: 'POST' },
    ]) {
      const code = options.headers ? 'unauthorized' : 'invalid-request'
      expect(await call(socketPath, options)).toEqual(
        rejection(options.headers ? UNAUTHORIZED : BAD_REQUEST, code),
      )
    }
    expect(seen).toEqual([
      { operation: 'getChange', changeId, waitMs: 0 },
      { operation: 'getChange', changeId, waitMs: 30_000 },
      { operation: 'stopChange', changeId },
    ])
  })
})

const rejection = (status: number, code: string) => ({
  status,
  body: `{"error":{"code":"${code}","message":"Runner request rejected"}}`,
})

test('rejects malformed UTF-8, JSON and invalid change bodies without echoing input', async () => {
  await withRunner(async (socketPath, seen) => {
    for (const body of [
      Buffer.from('{"kind":"install-profile","languageProfileId":"ÿ"}', 'latin1'),
      '{"kind":"fixture-only"',
      '',
      'null',
      '"verify"',
      '{}',
      '{"kind":"verify"}',
      '{"kind":"remove-all","note":"fixture-only"}',
      '{"kind":"remove-all","languageProfileId":"fixture-only"}',
      '{"kind":"install-profile"}',
      '{"kind":"remove-profile","languageProfileId":10}',
      '{"kind":"remove-profile","languageProfileId":""}',
      '{"kind":"install-profile","languageProfileId":"test","note":"fixture-only"}',
    ]) {
      const res = await call(socketPath, { method: 'PUT' }, (req) => req.end(body))
      expect(res).toEqual(rejection(BAD_REQUEST, 'invalid-request'))
    }
    expect(seen).toEqual([])
  })
})

test('accepts 16 MiB and rejects declared or streamed overflow before the end', async () => {
  await withRunner(async (socketPath, seen) => {
    const bytes = 16_777_216
    const body = Buffer.from('{"kind":"remove-all"}'.padEnd(bytes))
    const put = { method: 'PUT', signal: AbortSignal.timeout(4_000) }
    expect((await call(socketPath, put, (req) => req.end(body))).status).toBe(ACCEPTED)
    const headers = { authorization, 'content-length': String(bytes + 1) }
    expect(await call(socketPath, { ...put, headers })).toEqual(
      rejection(CONTENT_TOO_LARGE, 'too-large'),
    )
    const streamed = await call(socketPath, put, (req) => {
      req.write(body)
      req.write(' ')
    })
    expect(streamed).toEqual(rejection(CONTENT_TOO_LARGE, 'too-large'))
    expect(seen).toHaveLength(1)
  })
})

test.each([0, 1])(
  'bounds the UTF-8 bytes of a serialized change reply (overflow: %s)',
  async (overflow) => {
    const body = { ...reply, reason: 'fixture-é' }
    const remaining = 16_777_216 - Buffer.byteLength(JSON.stringify(body))
    body.reason += ' '.repeat(remaining + overflow)
    await withRunner(async (socketPath, seen) => {
      const res = await call(socketPath, {})
      expect(seen).toEqual([{ operation: 'getChange', changeId, waitMs: 0 }])
      expect(res.status).toBe(overflow ? CONTENT_TOO_LARGE : OK)
      if (overflow) expect(res).toEqual(rejection(CONTENT_TOO_LARGE, 'too-large'))
      else expect(res.body).toBe(JSON.stringify(body))
    }, body)
  },
)
