import { expect, test, vi } from 'vitest'

import {
  checkProcessingPart,
  recheckProcessingPart,
} from '../../../packages/learn/src/host/materials/service/processing-recheck.ts'

const OK = 200
const UNAUTHORIZED = 401
const SERVICE_UNAVAILABLE = 503
const identity = {
  kind: 'native',
  pid: 473,
  port: 43208,
  executable: 'fixture-qdrant',
  instance: 'old-owner',
} as const

test.each([
  'absent',
  'unknown',
  { identity, listener: 'foreign' },
  { identity, exit: { code: 1, signal: null } },
  { identity: { ...identity, instance: 'new-owner' }, listener: 'owned' },
] as const)(
  'a stale, unowned, or dead listener cannot receive the local credential: %j',
  async (observed) => {
    const request = vi.fn()
    const signal = new AbortController().signal
    const result = await recheckProcessingPart(
      'vector-store',
      {
        identity,
        observe: () => Promise.resolve(observed),
      },
      {
        vectorCredentials: { readRecord: () => Promise.resolve({ kind: 'api-key', key: 'fake' }) },
        vectorHttp: request,
        model: { key: 'fake', ports: { request: vi.fn(), nowMs: () => 0 } },
      },
      signal,
    )

    expect(result).toEqual({ state: 'unavailable', reason: 'ownership-unproven' })
    expect(request).not.toHaveBeenCalled()
  },
)

const target = { host: '127.0.0.1', port: 43208, isOwned: () => Promise.resolve(true) } as const

test.each([
  { owned: false, status: OK, body: {}, reason: 'ownership-unproven' },
  { owned: true, status: OK, body: {}, reason: 'authentication-failed' },
  {
    owned: true,
    status: SERVICE_UNAVAILABLE,
    body: { error: { message: 'Loading model', type: 'unavailable_error', code: 503 } },
    reason: 'processor-unavailable',
  },
] as const)(
  'recheck reports a bounded model unavailability reason: $reason',
  async ({ owned, status, body, reason }) => {
    const request = vi.fn().mockResolvedValue(Response.json(body, { status }))
    await expect(
      checkProcessingPart(
        'search-model',
        { ...target, isOwned: () => Promise.resolve(owned) },
        {
          vectorCredentials: { readRecord: vi.fn() },
          model: { key: 'fake', ports: { request, nowMs: () => 0 } },
        },
        new AbortController().signal,
      ),
    ).resolves.toEqual({ state: 'unavailable', reason })
  },
)

test('a Qdrant server that is not ready reports unavailability, not proven damage', async () => {
  const vectorHttp = vi
    .fn()
    .mockResolvedValueOnce({ status: UNAUTHORIZED, body: 'key required' })
    .mockResolvedValueOnce({ status: SERVICE_UNAVAILABLE, body: 'not ready' })
  await expect(
    checkProcessingPart(
      'vector-store',
      target,
      {
        vectorCredentials: { readRecord: () => Promise.resolve({ kind: 'api-key', key: 'fake' }) },
        vectorHttp,
        model: { key: 'fake', ports: { request: vi.fn(), nowMs: () => 0 } },
      },
      new AbortController().signal,
    ),
  ).resolves.toEqual({ state: 'unavailable', reason: 'processor-unavailable' })
})

test('model recheck reports the checked batch timing; cancellation cannot publish a ready result', async () => {
  const model = 'Qwen3-Embedding-4B-Q4_K_M/1'
  const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
  const checks = {
    vectorCredentials: { readRecord: vi.fn<() => Promise<unknown>>() },
    model: {
      key: 'fake',
      ports: {
        request,
        nowMs: vi.fn<() => number>().mockReturnValueOnce(500).mockReturnValueOnce(4500),
      },
    },
  }
  const body = {
    object: 'list',
    model,
    data: Array.from({ length: 8 }, (_, index) => ({
      object: 'embedding',
      index,
      embedding: Array.from({ length: 2560 }, () => index / 8),
    })),
  }
  const candidate = () =>
    Response.json({ object: 'list', data: [{ id: model, object: 'model' }] }, { status: OK })
  request
    .mockResolvedValueOnce(Response.json(null, { status: UNAUTHORIZED }))
    .mockResolvedValueOnce(candidate())
    .mockResolvedValueOnce(Response.json(body, { status: OK }))
  await expect(
    checkProcessingPart('search-model', target, checks, new AbortController().signal),
  ).resolves.toEqual({ state: 'ready', speed: { unit: 'search-text', seconds: 0.5 } })

  request
    .mockResolvedValueOnce(Response.json(null, { status: UNAUTHORIZED }))
    .mockResolvedValueOnce(candidate())
    .mockResolvedValueOnce(Response.json(body, { status: OK }))
  await expect(
    checkProcessingPart('search-model', target, checks, new AbortController().signal),
  ).resolves.toEqual({ state: 'ready' })

  const active = new AbortController()
  request
    .mockResolvedValueOnce(Response.json(null, { status: UNAUTHORIZED }))
    .mockResolvedValueOnce(candidate())
    .mockImplementationOnce(() => {
      active.abort()
      return Promise.resolve(Response.json(body, { status: OK }))
    })
  await expect(checkProcessingPart('search-model', target, checks, active.signal)).resolves.toEqual(
    { state: 'cancelled' },
  )
  expect(checks.vectorCredentials.readRecord).not.toHaveBeenCalled()
})
