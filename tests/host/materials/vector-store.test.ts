import { resolve } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  checkVectorStoreReadiness,
  prepareVectorStoreLaunch,
  type VectorStoreCredentials,
} from '../../../packages/learn/src/host/materials/service/vector-store.ts'

const runtimeDirectory = resolve('owned', 'qdrant', 'run')
const dataDirectory = resolve('owned', 'qdrant', 'data')
const signal = new AbortController().signal
const launch = { port: 41927, runtimeDirectory, dataDirectory }

test('prepares only the private owned Qdrant settings for the assigned loopback port', async () => {
  const record = { kind: 'api-key', key: 'fake-owned-key' }
  const credentials = { readRecord: vi.fn(), modifyRecord: vi.fn().mockResolvedValue(record) }
  const writePrivateSettings = vi.fn().mockResolvedValue(undefined)
  const result = await prepareVectorStoreLaunch(
    launch,
    { credentials, writePrivateSettings },
    signal,
  )
  const file = resolve(runtimeDirectory, 'qdrant-settings.json')
  expect(result).toEqual({ state: 'prepared', args: ['--config-path', file] })
  expect(credentials.modifyRecord).toHaveBeenCalledExactlyOnceWith(
    'dsh-learn/processing-vector-store',
    expect.any(Function),
  )
  expect(writePrivateSettings).toHaveBeenCalledExactlyOnceWith(file, expect.any(String), signal)
  const settings: unknown = JSON.parse(String(writePrivateSettings.mock.calls[0]?.[1]))
  expect(settings).toEqual({
    service: {
      host: '127.0.0.1',
      http_port: 41927,
      grpc_port: null,
      enable_cors: false,
      enable_snapshot_url_recovery: false,
      api_key: 'fake-owned-key',
    },
    storage: {
      storage_path: dataDirectory,
      snapshots_path: resolve(dataDirectory, 'snapshots'),
      snapshots_config: { snapshots_storage: 'local' },
      quotas: { enabled: true, max_disk_usage_percent: 90 },
    },
    cluster: { enabled: false },
    telemetry_disabled: true,
  })
})

test.each([
  { port: 0 },
  { port: 65536 },
  { port: 1.5 },
  { runtimeDirectory: 'relative' },
  { dataDirectory: 'relative' },
])('rejects invalid launch facts without touching credentials or settings: %j', async (invalid) => {
  const credentials = { readRecord: vi.fn(), modifyRecord: vi.fn() }
  const writePrivateSettings = vi.fn()
  expect(
    await prepareVectorStoreLaunch(
      { ...launch, ...invalid },
      { credentials, writePrivateSettings },
      signal,
    ),
  ).toEqual({ state: 'unavailable', reason: 'invalid-config' })
  expect(credentials.modifyRecord).not.toHaveBeenCalled()
  expect(writePrivateSettings).not.toHaveBeenCalled()
})

test('creates a Qdrant key only when the owned native record is absent', async () => {
  let saved: unknown
  const credentials: VectorStoreCredentials = {
    readRecord: () => Promise.resolve(saved),
    async modifyRecord(_record, mutate) {
      saved = (await mutate(saved)) ?? saved
      return saved
    },
  }
  const writePrivateSettings = vi.fn().mockResolvedValue(undefined)
  await expect(
    prepareVectorStoreLaunch(launch, { credentials, writePrivateSettings }, signal),
  ).resolves.toMatchObject({ state: 'prepared' })
  const generated: unknown = expect.stringMatching(/^[\w-]{43}$/u)
  expect(saved).toEqual({ kind: 'api-key', key: generated })
  const first = saved
  await expect(
    prepareVectorStoreLaunch(launch, { credentials, writePrivateSettings }, signal),
  ).resolves.toMatchObject({ state: 'prepared' })
  expect(saved).toBe(first)
})

test.each([
  { kind: 'grant', payload: 'not-ours' },
  { kind: 'api-key' },
  { kind: 'api-key', key: 42 },
  { kind: 'api-key', key: '' },
  { kind: 'api-key', key: 'secret\nheader: injection' },
])('preserves a malformed occupied native record and never stages it: %j', async (existing) => {
  const credentials: VectorStoreCredentials = {
    readRecord: () => Promise.resolve(existing),
    async modifyRecord(_record, mutate) {
      expect(await mutate(existing)).toBeUndefined()
      return existing
    },
  }
  const writePrivateSettings = vi.fn()
  expect(
    await prepareVectorStoreLaunch(launch, { credentials, writePrivateSettings }, signal),
  ).toEqual({ state: 'unavailable', reason: 'credential-unavailable' })
  expect(writePrivateSettings).not.toHaveBeenCalled()
})

test('reports only a safe reason when the private settings write fails', async () => {
  const credentials = {
    readRecord: vi.fn(),
    modifyRecord: vi.fn().mockResolvedValue({ kind: 'api-key', key: 'fake-key' }),
  }
  const writePrivateSettings = vi.fn().mockRejectedValue(new Error('private path: fake-key'))
  expect(
    await prepareVectorStoreLaunch(launch, { credentials, writePrivateSettings }, signal),
  ).toEqual({ state: 'unavailable', reason: 'storage-error' })
})

test('cancellation while waiting for the native write slot prevents credential and file creation', async () => {
  const controller = new AbortController()
  const credentials: VectorStoreCredentials = {
    readRecord: () => Promise.resolve(undefined),
    async modifyRecord(_record, mutate) {
      controller.abort('private details')
      const replacement = await mutate(undefined)
      expect(replacement).toBeUndefined()
      return replacement
    },
  }
  const writePrivateSettings = vi.fn()
  expect(
    await prepareVectorStoreLaunch(
      launch,
      { credentials, writePrivateSettings },
      controller.signal,
    ),
  ).toEqual({ state: 'unavailable', reason: 'cancelled' })
  expect(writePrivateSettings).not.toHaveBeenCalled()
})

const OK = 200
const UNAUTHORIZED = 401
const FORBIDDEN = 403
const INTERNAL_SERVER_ERROR = 500
const INSUFFICIENT_STORAGE = 507
const deny = { status: UNAUTHORIZED, body: 'Must provide an API key' }
const ok = (result: unknown) => ({ status: OK, body: JSON.stringify({ status: 'ok', result }) })
const listed = ok({ collections: [{ name: 'dsh_learn_trial' }, { name: 'dsh_learn__ignore__1' }] })
const written = ok({ status: 'completed', operation_id: 0 })
const found = ok({ points: [{ id: 1, score: 1 }] })
const erased = ok({ points: [] })
const credentials = { readRecord: vi.fn().mockResolvedValue({ kind: 'api-key', key: 'fake-key' }) }

type Http = NonNullable<Parameters<typeof checkVectorStoreReadiness>[3]>
const target = { host: '127.0.0.1', port: 41201, isOwned: () => Promise.resolve(true) }

test.each([
  { after: 0, name: 'before the first HTTP request' },
  { after: 1, name: 'after denial, before sending credentials' },
  { after: 2, name: 'after acceptance, before upserting' },
  { after: 4, name: 'before erasing the point' },
  { after: 6, name: 'after the last read' },
])('refuses a child identity mismatch $name', async ({ after }) => {
  const http = vi
    .fn<Http>()
    .mockResolvedValueOnce(deny)
    .mockResolvedValueOnce(listed)
    .mockResolvedValueOnce(written)
    .mockResolvedValueOnce(found)
    .mockResolvedValueOnce(written)
    .mockResolvedValueOnce(erased)
  const isOwned = () => Promise.resolve(http.mock.calls.length < after)
  expect(
    await checkVectorStoreReadiness({ ...target, isOwned }, credentials, signal, http),
  ).toEqual({ state: 'unavailable', reason: 'ownership-mismatch' })
  expect(http).toHaveBeenCalledTimes(after)
})

test('never sends the key to a port that accepts the unauthenticated request', async () => {
  const http = vi.fn<Http>().mockResolvedValue(listed)
  expect(await checkVectorStoreReadiness(target, credentials, signal, http)).toEqual({
    state: 'unavailable',
    reason: 'ownership-mismatch',
  })
  expect(http).toHaveBeenCalledExactlyOnceWith(
    41201,
    {
      method: 'GET',
      path: '/collections',
      headers: {},
    },
    expect.any(AbortSignal),
  )
})

test.each([{ host: '0.0.0.0' }, { port: 0 }])(
  'does not open a connection for an invalid endpoint: %j',
  async (invalid) => {
    const http = vi.fn<Http>()
    expect(
      await checkVectorStoreReadiness({ ...target, ...invalid }, credentials, signal, http),
    ).toEqual({ state: 'unavailable', reason: 'invalid-config' })
    expect(http).not.toHaveBeenCalled()
  },
)

test.each([undefined, new Error('private details')])(
  'never probes with a missing or unreadable credential: %j',
  async (failure) => {
    const http = vi.fn<Http>()
    const readRecord = () => (failure ? Promise.reject(failure) : Promise.resolve(undefined))
    expect(await checkVectorStoreReadiness(target, { readRecord }, signal, http)).toEqual({
      state: 'unavailable',
      reason: 'credential-unavailable',
    })
    expect(http).not.toHaveBeenCalled()
  },
)

test('late cancellation during the ownership check prevents trial deletion', async () => {
  const controller = new AbortController()
  const http = vi
    .fn<Http>()
    .mockResolvedValueOnce(deny)
    .mockResolvedValueOnce(listed)
    .mockResolvedValueOnce(written)
    .mockResolvedValueOnce(found)
  const isOwned = () => {
    if (http.mock.calls.length === 4) controller.abort('private details')
    return Promise.resolve(true)
  }
  expect(
    await checkVectorStoreReadiness({ ...target, isOwned }, credentials, controller.signal, http),
  ).toEqual({ state: 'unavailable', reason: 'cancelled' })
  expect(http).toHaveBeenCalledTimes(4)
})

test.each([UNAUTHORIZED, FORBIDDEN])(
  'stops on rejected credentials (%i) before any write',
  async (status) => {
    const http = vi
      .fn<Http>()
      .mockResolvedValueOnce(deny)
      .mockResolvedValueOnce({ status, body: 'fake response' })
    expect(await checkVectorStoreReadiness(target, credentials, signal, http)).toEqual({
      state: 'unavailable',
      reason: 'authentication-failed',
    })
    expect(http.mock.calls.map(([, call]) => call.method)).toEqual(['GET', 'GET'])
  },
)

test.each([
  { status: INSUFFICIENT_STORAGE, body: 'fake quota detail' },
  {
    status: INTERNAL_SERVER_ERROR,
    body: '{"status":{"error":"No space left on device, private path"}}',
  },
])('maps a rejected point write to a safe storage failure (%j)', async (failure) => {
  const http = vi
    .fn<Http>()
    .mockResolvedValueOnce(deny)
    .mockResolvedValueOnce(listed)
    .mockResolvedValueOnce(failure)
  expect(await checkVectorStoreReadiness(target, credentials, signal, http)).toEqual({
    state: 'unavailable',
    reason: 'storage-error',
  })
  expect(http.mock.calls.map(([, call]) => [call.method, call.path])).toEqual([
    ['GET', '/collections'],
    ['GET', '/collections'],
    ['PUT', '/collections/dsh_learn_trial/points?wait=true'],
  ])
})

test.each([
  [null, erased],
  [{ points: [] }, erased],
  [{ points: [{ id: 42, score: 1 }] }, erased],
  [{ points: [{ id: 1, score: 'invalid' }] }, erased],
  [{ points: [{ id: 1, score: 1 }] }, found],
  [{ points: [{ id: 1, score: 1 }] }, ok({})],
])('requires the exact found point and confirmed empty readback: %j', async (result, last) => {
  const http = vi
    .fn<Http>()
    .mockResolvedValueOnce(deny)
    .mockResolvedValueOnce(listed)
    .mockResolvedValueOnce(written)
    .mockResolvedValueOnce(ok(result))
    .mockResolvedValueOnce(written)
    .mockResolvedValueOnce(last)
  expect(await checkVectorStoreReadiness(target, credentials, signal, http)).toEqual({
    state: 'unavailable',
    reason: 'invalid-response',
  })
  expect(http.mock.calls.map(([, call]) => call.path)).toEqual([
    '/collections',
    '/collections',
    '/collections/dsh_learn_trial/points?wait=true',
    '/collections/dsh_learn_trial/points/query',
    '/collections/dsh_learn_trial/points/delete?wait=true',
    '/collections/dsh_learn_trial/points/query',
  ])
})

test.each([
  {
    name: 'malformed JSON',
    status: OK,
    body: '<html>fake body</html>',
    reason: 'invalid-response',
  },
  { name: 'wrong envelope', status: OK, body: '{"result":true}', reason: 'invalid-response' },
  { name: 'missing collections', ...ok({}), reason: 'invalid-response' },
  { name: 'invalid collection', ...ok({ collections: [{}] }), reason: 'invalid-response' },
  {
    name: 'remote server failure',
    status: INTERNAL_SERVER_ERROR,
    body: 'fake key or path',
    reason: 'processor-unavailable',
  },
])('stops before writes on $name', async ({ status, body, reason }) => {
  const http = vi.fn<Http>().mockResolvedValueOnce(deny).mockResolvedValueOnce({ status, body })
  expect(await checkVectorStoreReadiness(target, credentials, signal, http)).toEqual({
    state: 'unavailable',
    reason,
  })
  expect(http).toHaveBeenCalledTimes(2)
})

test.each([
  [ok({ collections: [] }), ok(false)],
  [listed, ok({ status: 'acknowledged' })],
])('requires an acknowledged collection and completed point update', async (collections, reply) => {
  const http = vi
    .fn<Http>()
    .mockResolvedValueOnce(deny)
    .mockResolvedValueOnce(collections)
    .mockResolvedValueOnce(reply)
  expect(await checkVectorStoreReadiness(target, credentials, signal, http)).toEqual({
    state: 'unavailable',
    reason: 'invalid-response',
  })
  expect(http).toHaveBeenCalledTimes(3)
})
