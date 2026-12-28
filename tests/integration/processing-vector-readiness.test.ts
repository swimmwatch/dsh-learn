import { once } from 'node:events'
import { mkdtempDisposable, readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'

import { expect, test, vi } from 'vitest'

import {
  checkVectorStoreReadiness,
  prepareVectorStoreLaunch,
} from '../../packages/learn/src/host/materials/service/vector-store.ts'

const OK = 200
const FOUND = 302
const UNAUTHORIZED = 401
const fakeKey = 'fake-qdrant-key'

test('writes the runtime settings through the private native file path, not through arguments', async () => {
  await using run = await mkdtempDisposable(join(tmpdir(), 'learn-qdrant-fixture-'))
  const record = { kind: 'api-key', key: fakeKey }
  const credentials = { readRecord: vi.fn(), modifyRecord: vi.fn().mockResolvedValue(record) }
  const launch = { port: 41927, runtimeDirectory: run.path, dataDirectory: join(run.path, 'data') }
  const signal = new AbortController().signal
  const path = join(run.path, 'qdrant-settings.json')
  expect(await prepareVectorStoreLaunch(launch, { credentials }, signal)).toEqual({
    state: 'prepared',
    args: ['--config-path', path],
  })
  const settings: unknown = JSON.parse(await readFile(path, 'utf8'))
  expect(settings).toMatchObject({ service: { api_key: 'fake-qdrant-key', http_port: 41927 } })
  if (process.platform !== 'win32') expect((await stat(path)).mode & 0o777).toBe(0o600)
})

test('uses direct loopback HTTP for the owned authenticated write, query and verified deletion', async () => {
  const exchanges: unknown[] = []
  const completed = { status: 'ok', result: { status: 'completed', operation_id: 0 } }
  const replies: unknown[] = [
    'Must provide an API key',
    { status: 'ok', result: { collections: [{ name: 'dsh_learn__some-course__1' }] } },
    { status: 'ok', result: true },
    completed,
    { status: 'ok', result: { points: [{ id: 1, score: 1 }] } },
    completed,
    { status: 'ok', result: { points: [] } },
  ]
  await using server = createServer((request, response) => {
    void text(request)
      .then((body) => {
        const key = request.headers['api-key']
        const data: unknown = body ? JSON.parse(body) : undefined
        exchanges.push([request.method, request.url, key, data])
        response.statusCode = key === fakeKey ? OK : UNAUTHORIZED
        return response.end(JSON.stringify(replies.shift()))
      })
      .catch(() => response.destroy())
  })
  const listening = once(server, 'listening')
  server.listen(0, '127.0.0.1')
  await listening
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Expected the loopback listener')

  const credentials = { readRecord: vi.fn().mockResolvedValue({ kind: 'api-key', key: fakeKey }) }
  const isOwned = vi.fn().mockResolvedValue(true)
  const target = { host: '127.0.0.1' as const, port: address.port, isOwned }
  const signal = new AbortController().signal
  expect(await checkVectorStoreReadiness(target, credentials, signal)).toEqual({ state: 'ready' })
  expect(credentials.readRecord).toHaveBeenCalledExactlyOnceWith(
    'dsh-learn/processing-vector-store',
  )
  const query = { query: [1, 0, 0], limit: 1, filter: { must: [{ has_id: [1] }] } }
  expect(exchanges).toEqual([
    ['GET', '/collections', undefined, undefined],
    ['GET', '/collections', fakeKey, undefined],
    ['PUT', '/collections/dsh_learn_trial', fakeKey, { vectors: { size: 3, distance: 'Cosine' } }],
    [
      'PUT',
      '/collections/dsh_learn_trial/points?wait=true',
      fakeKey,
      { points: [{ id: 1, vector: [1, 0, 0] }] },
    ],
    ['POST', '/collections/dsh_learn_trial/points/query', fakeKey, query],
    ['POST', '/collections/dsh_learn_trial/points/delete?wait=true', fakeKey, { points: [1] }],
    ['POST', '/collections/dsh_learn_trial/points/query', fakeKey, query],
  ])
})

test.each([
  { status: FOUND, body: '', reason: 'processor-unavailable' },
  { status: OK, body: 'x'.repeat(1024 * 1024 + 1), reason: 'invalid-response' },
])(
  'does not follow a redirect or accept an oversized reply: $reason',
  async ({ status, body, reason }) => {
    const calls: (string | undefined)[] = []
    await using server = createServer((request, response) => {
      calls.push(request.url)
      if (!request.headers['api-key']) {
        response.statusCode = UNAUTHORIZED
        response.end()
        return
      }
      response.writeHead(status, { location: '/trap' })
      response.end(body)
    })
    const listening = once(server, 'listening')
    server.listen(0, '127.0.0.1')
    await listening
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Expected the loopback listener')
    const target = {
      host: '127.0.0.1',
      port: address.port,
      isOwned: vi.fn().mockResolvedValue(true),
    }
    const credentials = { readRecord: vi.fn().mockResolvedValue({ kind: 'api-key', key: fakeKey }) }
    expect(
      await checkVectorStoreReadiness(target, credentials, new AbortController().signal),
    ).toEqual({ state: 'unavailable', reason })
    expect(calls).toEqual(['/collections', '/collections'])
  },
)
