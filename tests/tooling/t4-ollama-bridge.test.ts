import { expect, test, vi } from 'vitest'

import {
  localSearchCommand,
  localSearchResponse,
} from '../../packages/learn/src/host/materials/tools/native-local-search-command.ts'
import { observeOllama, openOllamaBridge } from '../qa/t4-ollama/bridge.ts'
import { crossLanguageSamples } from '../qa/t4-ollama/corpus.ts'
import {
  LearnEvidenceFailure,
  nonGating,
  publicLearnError,
  searchEvidence,
} from '../qa/t4-ollama/evidence.ts'
import { bindOllamaTransport } from '../qa/t4-ollama/loopback.ts'
import { commandFor, pointSpillName } from '../qa/t4-ollama/native.ts'

test('binds every allowed Ollama request to one strictly approved IPv4 origin', async () => {
  const direct = vi.fn(() => Promise.resolve(Response.json({})))
  const client = bindOllamaTransport('http://172.31.0.4:11434', direct)
  const options = { redirect: 'error', signal: new AbortController().signal } as const
  for (const path of ['/api/version', '/api/tags', '/api/ps'] as const) await client(path, options)
  const embedding = { ...options, method: 'POST' } as const
  await client('/api/embed', embedding)
  expect(direct.mock.calls).toEqual([
    ['http://172.31.0.4:11434/api/version', options],
    ['http://172.31.0.4:11434/api/tags', options],
    ['http://172.31.0.4:11434/api/ps', options],
    ['http://172.31.0.4:11434/api/embed', embedding],
  ])
  for (const invalid of [
    undefined,
    '',
    'http://localhost:11434',
    'http://127.0.0.1:11434',
    'http://172.32.0.4:11434',
    'http://8.8.8.8:11434',
    'https://10.0.0.4:11434',
    'http://10.0.0.4:11435',
    'http://10.0.0.4:11434/',
    'http://10.0.0.4:11434?q=x',
    'http://10.0.0.4:11434#x',
    'http://user@10.0.0.4:11434',
    'http://10.00.0.4:11434',
    'http://10.0.0.256:11434',
    'http://[::1]:11434',
  ]) {
    expect(() => bindOllamaTransport(invalid, direct)).toThrow('LEARN_T4_OLLAMA_ORIGIN')
  }
  expect(direct).toHaveBeenCalledTimes(4)
})

test('proxies only the exact authorized single-input request and preserves the returned vector', async () => {
  const vector = Array.from({ length: 2560 }, (_, index) => Number(index === 11))
  const upstream = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ model: 'qwen3-embedding:4b', embeddings: [vector] })),
  )
  const token = 'ephemeral-fixture-token'
  const bridge = await openOllamaBridge(token, upstream)
  const url = `http://127.0.0.1:${String(bridge.port)}`
  const authorization = { authorization: `Bearer ${token}` }
  const alias = 'Qwen3-Embedding-4B-Q4_K_M/1'
  const nativeQueryInput =
    "Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:Зачем кольца Сатурна блестят? L'anneau"
  const input = { model: alias, input: [nativeQueryInput], encoding_format: 'float' }
  const submit = (body: object, path = '/v1/embeddings') =>
    fetch(`${url}${path}`, {
      method: 'POST',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  try {
    expect((await fetch(`${url}/v1/models`)).status).toBe(401)
    expect(
      (await fetch(`${url}/v1/models`, { headers: { authorization: 'Bearer wrong' } })).status,
    ).toBe(401)
    expect(await (await fetch(`${url}/v1/models`, { headers: authorization })).json()).toEqual({
      data: [{ id: alias }],
    })
    expect((await submit({ ...input, model: 'other' })).status).toBe(400)
    expect((await submit({ ...input, input: ['a', 'b'] })).status).toBe(400)
    expect((await submit(input, '/v1/embeddings?other=true')).status).toBe(404)
    expect(upstream).not.toHaveBeenCalled()
    const result = await submit(input)
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({ model: alias, data: [{ index: 0, embedding: vector }] })
    expect(bridge.measure()).toMatchObject({ accepted: 1, keepAlive: '30s' })
    expect(upstream).toHaveBeenCalledExactlyOnceWith(
      '/api/embed',
      expect.objectContaining({
        method: 'POST',
        redirect: 'error',
        body: JSON.stringify({
          model: 'qwen3-embedding:4b',
          input: [nativeQueryInput],
          truncate: false,
          dimensions: 2560,
          keep_alive: '30s',
        }),
      }),
    )
    upstream.mockResolvedValueOnce(
      Response.json({
        model: 'qwen3-embedding:4b',
        embeddings: [vector.map((value) => value * 2)],
      }),
    )
    expect((await submit(input)).status).toBe(502)
  } finally {
    await bridge.close()
  }
  await expect(fetch(`${url}/v1/models`, { headers: authorization })).rejects.toThrow()
})

test('requires a resident Ollama model with the exact digest and positive GPU allocation', async () => {
  const digest = 'df5bd2e3c74cd8d069d21dc038f1b359fcdc9458fce1c99bd43c9eb1518ff907'
  const model = { name: 'qwen3-embedding:4b', digest, size: 4000, size_vram: 3000 }
  const upstream = vi.fn<Parameters<typeof observeOllama>[1]>()
  upstream
    .mockRejectedValueOnce(Error('Transport not available'))
    .mockResolvedValueOnce(Response.json({ models: [] }))
    .mockResolvedValueOnce(Response.json({ models: [{ ...model, digest: digest.slice(0, 12) }] }))
    .mockResolvedValueOnce(Response.json({ models: [{ ...model, size_vram: 0 }] }))
    .mockResolvedValueOnce(Response.json({ models: [model] }))

  await expect(observeOllama('gpu', upstream)).rejects.toThrow('Ollama /api/ps unavailable')
  await expect(observeOllama('gpu', upstream)).rejects.toThrow(
    'Pinned Ollama model is not resident',
  )
  await expect(observeOllama('gpu', upstream)).rejects.toThrow(
    'Resident Ollama model digest mismatch',
  )
  await expect(observeOllama('gpu', upstream)).rejects.toThrow(
    'Pinned Ollama model has no positive VRAM allocation',
  )
  await expect(observeOllama('gpu', upstream)).resolves.toEqual({
    model: 'qwen3-embedding:4b',
    digest,
    modelBytes: 4000,
    vramBytes: 3000,
  })
  expect(upstream.mock.calls.map(([path]) => path)).toEqual(
    Array.from({ length: 5 }, () => '/api/ps'),
  )
})

test.each(['client cancellation', 'fixture close'] as const)(
  'relays %s to a pending embedding and never counts a late reply',
  async (cause) => {
    const entered = Promise.withResolvers<AbortSignal>()
    const reply = Promise.withResolvers<Response>()
    const upstream = vi.fn<typeof fetch>((_address, options) => {
      const signal = options?.signal
      expect(signal).toBeInstanceOf(AbortSignal)
      if (!signal) throw Error('Expected upstream signal')
      entered.resolve(signal)
      return reply.promise
    })
    const token = 'ephemeral-fixture-token'
    const bridge = await openOllamaBridge(token, upstream)
    const client = new AbortController()
    const result = fetch(`http://127.0.0.1:${String(bridge.port)}/v1/embeddings`, {
      method: 'POST',
      signal: client.signal,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'Qwen3-Embedding-4B-Q4_K_M/1',
        input: ['exact input'],
        encoding_format: 'float',
      }),
    }).then(
      () => 'response',
      () => 'disconnected',
    )
    const closeFinished = vi.fn()
    try {
      const signal = await entered.promise
      if (cause === 'client cancellation') client.abort()
      else void bridge.close().then(closeFinished)
      expect(await result).toBe('disconnected')
      await vi.waitFor(
        () => {
          expect(signal.aborted).toBe(true)
        },
        { timeout: 500 },
      )
      if (cause === 'fixture close') expect(closeFinished).not.toHaveBeenCalled()
    } finally {
      const vector = Array.from({ length: 2560 }, (_, index) => Number(index === 11))
      reply.resolve(Response.json({ model: 'qwen3-embedding:4b', embeddings: [vector] }))
      await bridge.close()
    }
    if (cause === 'fixture close') expect(closeFinished).toHaveBeenCalledOnce()
    expect(bridge.measure().accepted).toBe(0)
  },
)

test('formats model qualification and spilled point writes for the production Learn observer', () => {
  const args = { timeoutMs: 65_000 }
  const port = 19082
  const model = commandFor(
    { method: 'GET', target: 'model', path: '/v1/models', authorization: 'none' },
    port,
  )
  expect(localSearchCommand({ ...args, command: model })).toMatchObject({
    method: 'GET',
    path: '/v1/models',
    port,
    header: undefined,
  })
  const path = '/collections/dsh_learn__test__1/points?wait=true'
  const file = pointSpillName('be72a8ed-e44c-42d2-8b64-fb1330e87fff')
  const command = commandFor({ method: 'PUT', target: 'store', path, body: `./${file}` }, port)
  expect(localSearchCommand({ ...args, command })).toMatchObject({
    method: 'PUT',
    path,
    port,
    header: 'store.headers',
    bodyFile: './dsh-learn-points-be72a8ed-e44c-42d2-8b64-fb1330e87fff.json',
  })
  const cwd = '/test-workspace'
  const result = {
    ...args,
    kind: 'foreground',
    cwd,
    exitCode: 0,
    signal: null,
    timedOut: false,
    aborted: false,
    stdout: { text: '{"result":{"status":"completed"}}\nLEARN_HTTP:200\n', truncated: false },
    stderr: { text: '', truncated: false },
  }
  expect(localSearchResponse(result, cwd, args.timeoutMs)).toMatchObject({
    kind: 'response',
    status: 200,
    body: { result: { status: 'completed' } },
  })
})

async function fakeLoopback(handler: RequestListener, observeConnect?: () => void) {
  const server = createServer(handler)
  if (observeConnect)
    server.on('connect', (_request, socket) => {
      observeConnect()
      socket.destroy()
    })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address === 'object')
  return {
    origin: `http://127.0.0.1:${String(address.port)}`,
    close: promisify(server.close.bind(server)),
  }
}

test('uses direct loopback for metadata and embeddings even when Node environment proxying is enabled', async () => {
  const requests: string[] = []
  const upstream = await fakeLoopback((request, response) => {
    requests.push(`${request.method ?? ''} ${request.url ?? ''}`)
    request.resume()
    response.end('{"fixture":true}')
  })
  const proxy = await fakeLoopback(
    (_request, response) => {
      requests.push('proxy')
      response.writeHead(502).end()
    },
    () => {
      requests.push('proxy CONNECT')
    },
  )
  const transport = new URL('../qa/t4-ollama/loopback.ts', import.meta.url)
  const child = `
    import { directLoopback } from ${JSON.stringify(transport.href)}
    const root = ${JSON.stringify(upstream.origin)}
    const options = { redirect: 'error', signal: AbortSignal.timeout(1000) }
    for (const [path, req] of [['/api/version', options], ['/api/embed', { ...options, method: 'POST', body: '{}' }]]) {
      const result = await directLoopback(root + path, req)
      if (result.status !== 200 || (await result.json()).fixture !== true) process.exitCode = 1
    }
  `
  try {
    await promisify(execFile)(
      process.execPath,
      ['--use-env-proxy', '--input-type=module', '--eval', child],
      {
        env: { HTTP_PROXY: proxy.origin, http_proxy: proxy.origin, NO_PROXY: '', no_proxy: '' },
        timeout: 5000,
      },
    )
    expect(requests).toEqual(['GET /api/version', 'POST /api/embed'])
  } finally {
    await Promise.all([upstream.close(), proxy.close()])
  }
})

test('preserves public search status and gaps without recording native work or vector fields', () => {
  const version = { materialId: 'target-material', materialVersion: 1 }
  const locator = { kind: 'unknown', label: 'Fixture passage', start: null, end: null }
  const fragments = [
    {
      version,
      position: 0,
      resultNumber: 2,
      text: 'Complete passage',
      title: 'Source',
      foundBy: 'meaning',
      locator,
      fragmentKind: 'verbatim',
      processingKind: null,
      recognised: false,
      checkOriginal: false,
      imageId: null,
    },
  ]
  const knowledgeBase = {
    state: 'partly-ready',
    operationId: null,
    expectedSeconds: null,
    model: null,
    reason: 'Unread gap',
    sources: [{ version, title: 'Source', indexedCount: 1, fragmentCount: 2 }],
  }
  const gaps = [
    {
      ref: { ...version, resultNumber: 2, gapId: 'one-gap' },
      locator,
      reason: 'unread',
      remedy: null,
      decision: null,
    },
  ]
  const raw = { searchMode: 'meaning', fragments, knowledgeBase, nextOffset: null, gaps }
  const observed = searchEvidence({
    ...raw,
    fragments: [{ ...fragments[0], vector: [1] }],
    localMeaning: { header: 'private' },
  })
  expect(observed.publicAnswer).toEqual(raw)
  expect(observed.answer).toEqual({
    searchMode: 'meaning',
    fragments: [
      { version, position: 0, resultNumber: 2, text: 'Complete passage', foundBy: 'meaning' },
    ],
  })
  const [first] = fragments
  assert(first)
  const unsupported = { ...first, foundBy: 'unverified', vector: [1] }
  const invalid = searchEvidence({ ...raw, fragments: [unsupported, { ...first, position: 1 }] })
  expect(invalid.answer).toBeNull()
  expect(invalid.publicAnswer).toMatchObject({
    ...raw,
    fragments: [
      { ...first, foundBy: 'unverified' },
      { ...first, position: 1 },
    ],
  })
  expect(invalid.publicAnswer.fragments?.[0]).not.toHaveProperty('vector')
  expect(invalid.validationIssues).toContainEqual({
    code: 'invalid_value',
    path: ['fragments', 0, 'foundBy'],
  })
  const six = [4, 0, 3, 5, 1, 2].map((position) => ({ ...first, position }))
  const overLimit = searchEvidence({ ...raw, fragments: six })
  expect(overLimit.answer).toBeNull()
  expect(overLimit.publicAnswer.fragments).toEqual(six)
  expect(overLimit.validationIssues).toContainEqual({ code: 'too_big', path: ['fragments'] })
})

test('isolates supplementary failures but does not hide a lost fixture or deadline', async () => {
  const code = 'dsh-learn/content-unavailable'
  const native = {
    info: { code, header: 'private' },
    message: `${code}: The content is unreadable. Next: report it. Details: {"entity":"material-version","id":"demo","reason":"missing","vector":[1]}`,
  }
  expect(publicLearnError(native)).toEqual({
    code,
    guidance: `${code}: The content is unreadable. Next: report it`,
    details: { entity: 'material-version', id: 'demo', reason: 'missing' },
  })
  expect(publicLearnError({ info: { code: 'UNRECOGNIZED' }, message: 'private output' })).toEqual({
    kind: 'unclassified-native-error',
  })
  const failure = new LearnEvidenceFailure(native)
  const run = vi.fn(() => Promise.reject(failure))
  expect(await nonGating(run, () => {})).toMatchObject({ status: 'failed', error: { code } })
  const revoked = vi
    .fn()
    .mockImplementationOnce(() => {})
    .mockImplementationOnce(() => {
      throw Error('owned endpoint lost')
    })
  await expect(nonGating(run, revoked)).rejects.toThrow('owned endpoint lost')
})

test('rejects a resolved supplementary sample when the owned endpoint was lost', async () => {
  const sample = Promise.withResolvers<string>()
  const lost = new Error('Owned endpoint lost')
  let owned = true
  const pending = nonGating(
    () => sample.promise,
    () => {
      if (!owned) throw lost
    },
  )
  owned = false
  sample.resolve('Late whole hit')
  await expect(pending).rejects.toBe(lost)
})

test('rejects a resolved supplementary sample after its run deadline aborts', async () => {
  const sample = Promise.withResolvers<string>()
  const deadline = new AbortController()
  const expired = new DOMException('Run deadline expired', 'TimeoutError')
  const pending = nonGating(
    () => sample.promise,
    () => {
      deadline.signal.throwIfAborted()
    },
  )
  deadline.abort(expired)
  sample.resolve('Late whole hit')
  await expect(pending).rejects.toBe(expired)
})

test('declares both cross-language questions against the opposite gold location and text', () => {
  const id = '56beb4343aeaaa14008c925b'
  const row = (lang: string) => ({
    query: `question-${lang}`,
    text: `text-${lang}`,
    mapping: {
      id,
      querySha256: `query-${lang}`,
      sourcePassage: `passage-${lang}`,
      sourceTextSha256: `text-sha-${lang}`,
      spans: [],
      expected: {
        courseId: `course-${lang}`,
        materialId: `material-${lang}`,
        materialVersion: 1,
        resultNumber: 2,
        position: 0,
      },
    },
  })
  const samples = crossLanguageSamples({ ru: [row('ru')], en: [row('en')] })
  expect(samples).toMatchObject([
    {
      source: 'ru',
      target: 'en',
      qid: id,
      query: 'question-ru',
      expected: { courseId: 'course-en', position: 0 },
      sourceTextSha256: 'text-sha-en',
    },
    {
      source: 'en',
      target: 'ru',
      qid: id,
      query: 'question-en',
      expected: { courseId: 'course-ru', position: 0 },
      sourceTextSha256: 'text-sha-ru',
    },
  ])
})
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { createServer, type RequestListener } from 'node:http'
import { promisify } from 'node:util'
