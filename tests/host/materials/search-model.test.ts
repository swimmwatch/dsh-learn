import { strict as assert } from 'node:assert'
import { join } from 'node:path'

import { describe, expect, test, vi } from 'vitest'

import {
  checkSearchModelReadiness,
  describeSearchModelLaunch,
} from '../../../packages/learn/src/host/materials/service/search-model.ts'

const executable = join('owned', 'model', 'llama-server')
const weightsFile = join('owned', 'model', 'Qwen3-Embedding-4B-Q4_K_M.gguf')
const keyFile = join('owned', 'model', 'private', 'auth')
const model = 'Qwen3-Embedding-4B-Q4_K_M/1'
const port = 43219
const key = 'fake-model-key'
const signal = new AbortController().signal
const OK = 200
const UNAUTHORIZED = 401
const models = { object: 'list', data: [{ id: model, object: 'model' }] }
const embeddings = {
  object: 'list',
  model,
  data: Array.from({ length: 8 }, (_, index) => ({
    object: 'embedding',
    index,
    embedding: Array.from({ length: 2560 }, () => index / 8),
  })),
}

const endpoint = { host: '127.0.0.1', port, isOwned: () => Promise.resolve(true) }
type FixtureRequest = (url: string, init: RequestInit) => Promise<Response>

const response = (status: number, body: unknown) => Response.json(body, { status })

const readyRequest = () =>
  vi
    .fn<FixtureRequest>()
    .mockResolvedValueOnce(response(UNAUTHORIZED, { error: 'key required' }))
    .mockResolvedValueOnce(response(OK, models))
    .mockResolvedValueOnce(response(OK, embeddings))

const clock = () => vi.fn<() => number>().mockReturnValueOnce(100).mockReturnValueOnce(5_100)
const FORBIDDEN = 403
const SERVICE_UNAVAILABLE = 503
const modelRow = { id: model, object: 'model' }
const samples = embeddings.data

const withModels = (reply: Response) =>
  vi
    .fn<FixtureRequest>()
    .mockResolvedValueOnce(response(UNAUTHORIZED, null))
    .mockResolvedValueOnce(reply)

const withEmbeddings = (reply: Response) =>
  withModels(response(OK, models)).mockResolvedValueOnce(reply)

const checkInput = { target: endpoint, key, signal }

test.each([
  ['anonymous access', OK, 'authentication-failed'],
  ['an undocumented service failure', SERVICE_UNAVAILABLE, 'request-failed'],
] as const)('does not send credentials after %s', async (_case, status, reason) => {
  const request = vi.fn<FixtureRequest>().mockResolvedValueOnce(response(status, models))
  await expect(checkSearchModelReadiness(checkInput, { request, nowMs: clock() })).resolves.toEqual(
    { state: 'unavailable', reason },
  )
  expect(request).toHaveBeenCalledTimes(1)
})

test('recognizes the pinned pre-authentication loading reply without sending a key or a batch', async () => {
  const request = vi.fn<FixtureRequest>().mockResolvedValueOnce(
    response(SERVICE_UNAVAILABLE, {
      error: { message: 'Loading model', type: 'unavailable_error', code: 503 },
    }),
  )
  const nowMs = clock()
  await expect(checkSearchModelReadiness(checkInput, { request, nowMs })).resolves.toEqual({
    state: 'loading',
  })
  expect(request).toHaveBeenCalledExactlyOnceWith('http://127.0.0.1:43219/v1/models', {
    method: 'GET',
    redirect: 'error',
    signal,
  })
  expect(nowMs).not.toHaveBeenCalled()
})

test.each([
  ['bad JSON', () => new Response('broken'), 'invalid-response'],
  ['wrong envelope', () => response(OK, []), 'invalid-response'],
  ['wrong list', () => response(OK, { object: 'list', data: null }), 'invalid-response'],
  ['empty list', () => response(OK, { ...models, data: [] }), 'invalid-response'],
  [
    'multiple models',
    () => response(OK, { ...models, data: [modelRow, modelRow] }),
    'invalid-response',
  ],
  [
    'missing model ID',
    () => response(OK, { ...models, data: [{ object: 'model' }] }),
    'invalid-response',
  ],
  [
    'wrong alias',
    () => response(OK, { ...models, data: [{ ...modelRow, id: 'foreign' }] }),
    'model-mismatch',
  ],
  [
    'wrong record type',
    () => response(OK, { ...models, data: [{ ...modelRow, object: 'list' }] }),
    'invalid-response',
  ],
  ['not a record', () => response(OK, { ...models, data: [null] }), 'invalid-response'],
  ['rejected key', () => response(UNAUTHORIZED, null), 'authentication-failed'],
  ['unavailable server', () => response(SERVICE_UNAVAILABLE, null), 'request-failed'],
] as const)('stops before embedding on %s', async (_case, modelResponse, reason) => {
  const request = withModels(modelResponse())
  await expect(checkSearchModelReadiness(checkInput, { request, nowMs: clock() })).resolves.toEqual(
    { state: 'unavailable', reason },
  )
  expect(request).toHaveBeenCalledTimes(2)
})

const validVector = Array.from({ length: 2560 }, () => 0.125)
const withFirst = (first: unknown) => ({ ...embeddings, data: [first, ...samples.slice(1)] })
const withVector = (embedding: unknown) => withFirst({ ...samples[0], embedding })

test.each([
  ['missing batch', { ...embeddings, data: null }],
  ['non-object envelope', []],
  ['wrong envelope tag', { ...embeddings, object: 'embedding' }],
  ['wrong count', { ...embeddings, data: samples.slice(1) }],
  ['missing model', { ...embeddings, model: null }],
  ['non-object embedding row', withFirst(null)],
  ['wrong row tag', withFirst({ ...samples[0], object: 'list' })],
  ['duplicate index', withFirst({ ...samples[0], index: 1 })],
  ['swapped indices', { ...embeddings, data: [samples[1], samples[0], ...samples.slice(2)] }],
  ['float format replaced by base64', withVector('not a float vector')],
  ['wrong length', withVector(validVector.slice(1))],
  ['not a number', withVector(['0.125', ...validVector.slice(1)])],
] as const)('rejects embeddings with %s', async (_case, invalid) => {
  const request = withEmbeddings(response(OK, invalid))
  await expect(checkSearchModelReadiness(checkInput, { request, nowMs: clock() })).resolves.toEqual(
    { state: 'unavailable', reason: 'invalid-response' },
  )
  expect(request).toHaveBeenCalledTimes(3)
})

test('rejects an infinity parsed from a syntactically valid JSON number', async () => {
  const body = JSON.stringify(withVector(['nonfinite-value', ...validVector.slice(1)]))
  const reply = new Response(body.replace('"nonfinite-value"', '1e500'))
  await expect(
    checkSearchModelReadiness(checkInput, { request: withEmbeddings(reply), nowMs: clock() }),
  ).resolves.toEqual({ state: 'unavailable', reason: 'invalid-response' })
})

test.each([
  ['foreign alias', () => response(OK, { ...embeddings, model: 'foreign' }), 'model-mismatch'],
  ['forbidden', () => response(FORBIDDEN, null), 'authentication-failed'],
] as const)(
  'does not publish speed or readiness when the embedding reply is %s',
  async (_case, reply, reason) => {
    await expect(
      checkSearchModelReadiness(checkInput, { request: withEmbeddings(reply()), nowMs: clock() }),
    ).resolves.toEqual({ state: 'unavailable', reason })
  },
)

test.each([
  [5, 0],
  [0, 0],
  [-4, 5],
  [0, Number.POSITIVE_INFINITY],
  [Number.NaN, 5],
])(
  'discards the unusable observation from %s to %s without inventing a speed',
  async (start, end) => {
    const nowMs = vi.fn<() => number>().mockReturnValueOnce(start).mockReturnValueOnce(end)
    await expect(
      checkSearchModelReadiness(checkInput, { request: readyRequest(), nowMs }),
    ).resolves.toEqual({ state: 'ready', speed: null })
  },
)

test.each([0, 1, 2, 3])(
  'fails closed when proof of ownership is lost after %s requests',
  async (count) => {
    const request = readyRequest()
    let proofs = 0
    const target = { ...endpoint, isOwned: () => Promise.resolve(proofs++ < count) }
    await expect(
      checkSearchModelReadiness({ ...checkInput, target }, { request, nowMs: clock() }),
    ).resolves.toEqual({ state: 'unavailable', reason: 'unowned-process' })
    expect(request).toHaveBeenCalledTimes(count)
  },
)

test.each([0, 65_536, 3.5])('does not attempt HTTP for invalid port %s', async (port) => {
  const request = vi.fn<FixtureRequest>()
  await expect(
    checkSearchModelReadiness(
      { ...checkInput, target: { ...endpoint, port } },
      { request, nowMs: clock() },
    ),
  ).resolves.toEqual({ state: 'unavailable', reason: 'unowned-process' })
  expect(request).not.toHaveBeenCalled()
})

test('refuses a host other than the owned numeric loopback address', async () => {
  const request = vi.fn<FixtureRequest>()
  const target = { ...endpoint, host: 'foreign.invalid' }
  await expect(
    checkSearchModelReadiness({ ...checkInput, target }, { request, nowMs: clock() }),
  ).resolves.toEqual({ state: 'unavailable', reason: 'unowned-process' })
  expect(request).not.toHaveBeenCalled()
})

test('refuses to contact the endpoint without an owned key', async () => {
  const request = vi.fn<FixtureRequest>()
  await expect(
    checkSearchModelReadiness({ ...checkInput, key: ' ' }, { request, nowMs: clock() }),
  ).resolves.toEqual({ state: 'unavailable', reason: 'authentication-failed' })
  expect(request).not.toHaveBeenCalled()
})

test('a transport rejection returns only the static reason', async () => {
  const request = vi
    .fn<FixtureRequest>()
    .mockRejectedValueOnce(new Error('private response detail'))
  await expect(checkSearchModelReadiness(checkInput, { request, nowMs: clock() })).resolves.toEqual(
    { state: 'unavailable', reason: 'request-failed' },
  )
})

test('late cancellation after a valid vector reply cannot publish readiness or leak its cause', async () => {
  const abort = new AbortController()
  const request = withModels(response(OK, models)).mockImplementationOnce(() => {
    abort.abort(new Error('private cancellation detail'))
    return Promise.resolve(response(OK, embeddings))
  })
  await expect(
    checkSearchModelReadiness({ ...checkInput, signal: abort.signal }, { request, nowMs: clock() }),
  ).resolves.toEqual({ state: 'unavailable', reason: 'cancelled' })
  expect(request).toHaveBeenCalledTimes(3)
})

test('proves model identity before the authenticated control batch and measures seconds per text', async () => {
  const request = readyRequest()
  await expect(
    checkSearchModelReadiness({ target: endpoint, key, signal }, { request, nowMs: clock() }),
  ).resolves.toEqual({ state: 'ready', speed: { unit: 'search-text', seconds: 0.625 } })

  const modelsUrl = 'http://127.0.0.1:43219/v1/models'
  expect(request.mock.calls.slice(0, 2)).toEqual([
    [modelsUrl, { method: 'GET', redirect: 'error', signal }],
    [
      modelsUrl,
      {
        method: 'GET',
        headers: { authorization: 'Bearer fake-model-key' },
        redirect: 'error',
        signal,
      },
    ],
  ])
  expect(request).toHaveBeenCalledTimes(3)
  const post = request.mock.calls[2]
  assert(post)
  const [url, init] = post
  expect(url).toBe('http://127.0.0.1:43219/v1/embeddings')
  expect(init).toMatchObject({
    method: 'POST',
    headers: { authorization: 'Bearer fake-model-key', 'content-type': 'application/json' },
    redirect: 'error',
    signal,
  })
  assert(typeof init.body === 'string')
  const body: unknown = JSON.parse(init.body)
  assert(typeof body === 'object' && body !== null && 'input' in body)
  const input = body.input
  assert(Array.isArray(input))
  expect(body).toEqual({ model, encoding_format: 'float', input })
  const lengths = input.map((text: unknown) => (typeof text === 'string' ? text.length : null))
  expect(lengths).toEqual([700, 700, 700, 700, 700, 700, 700, 700])
  expect(new Set(input).size).toBe(8)
})

describe('search model launch description', () => {
  test('uses the installed weight and private key file with explicit CPU and offline settings', () => {
    expect(describeSearchModelLaunch({ executable, weightsFile, keyFile, port: 43219 })).toEqual({
      executable,
      args: [
        '--model',
        weightsFile,
        '--alias',
        'Qwen3-Embedding-4B-Q4_K_M/1',
        '--embedding',
        '--pooling',
        'last',
        '--host',
        '127.0.0.1',
        '--port',
        '43219',
        '--api-key-file',
        keyFile,
        '--no-webui',
        '--offline',
        '--device',
        'none',
        '--threads',
        '4',
        '--ctx-size',
        '4096',
        '--sleep-idle-seconds',
        '600',
      ],
    })
  })
})
