import { once } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import {
  checkSearchModelReadiness,
  describeSearchModelLaunch,
} from '../../packages/learn/src/host/materials/service/search-model.ts'

const OK = 200
const UNAUTHORIZED = 401
const NOT_FOUND = 404
const REDIRECT = 307

// Controlled replacement for the pinned server. The required exact-pin run remains blocked.
test('uses the controlled launcher’s private authenticator over loopback HTTP', async ({
  onTestFinished,
}) => {
  const key = 'fixture-only-credential'
  const model = 'Qwen3-Embedding-4B-Q4_K_M/1'
  const calls: string[] = []
  let received = ''
  let elapsedMs = 0
  let redirect = false
  let expectedAuthorization = ''
  const server = createServer((request, reply) => {
    calls.push(`${request.method ?? ''} ${request.url ?? ''}`)
    reply.setHeader('content-type', 'application/json')
    if (request.headers.authorization !== expectedAuthorization) {
      elapsedMs += 250
      reply.writeHead(UNAUTHORIZED).end('{"error":"missing or invalid key"}')
      return
    }
    if (request.method === 'GET' && request.url === '/v1/models') {
      elapsedMs += 750
      reply
        .writeHead(OK)
        .end(JSON.stringify({ object: 'list', data: [{ id: model, object: 'model' }] }))
      return
    }
    if (request.method !== 'POST' || request.url !== '/v1/embeddings') {
      reply.writeHead(NOT_FOUND).end()
      return
    }
    if (redirect) {
      reply.writeHead(REDIRECT, { location: '/must-not-follow' }).end()
      return
    }
    request.setEncoding('utf8')
    request.on('data', (chunk: string) => {
      received += chunk
    })
    request.on('end', () => {
      const data = Array.from({ length: 8 }, (_, index) => ({
        object: 'embedding',
        index,
        embedding: Array.from({ length: 2560 }, () => index / 8),
      }))
      elapsedMs += 3_000
      reply
        .writeHead(OK)
        .end(JSON.stringify({ model, object: 'list', data, timings: { total_ms: 17 } }))
    })
  })
  const host = '127.0.0.1'
  server.listen(0, host)
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string')
      throw new Error('Expected the loopback test listener')
    const directory = await mkdtemp(join(tmpdir(), 'learn-model-readiness-'))
    onTestFinished(() => rm(directory, { recursive: true, force: true }))
    const keyFile = join(directory, 'auth')
    await writeFile(keyFile, `${key}\n`, { flag: 'wx', mode: 0o600 })
    const { args } = describeSearchModelLaunch({
      executable: join(directory, 'llama-server'),
      weightsFile: join(directory, 'Qwen3-Embedding-4B-Q4_K_M.gguf'),
      keyFile,
      port: address.port,
    })
    const fileArgument = args[args.indexOf('--api-key-file') + 1]
    if (fileArgument !== keyFile) throw new Error('Expected only the private key file argument')
    const credential = await readFile(fileArgument, 'utf8')
    expectedAuthorization = `Bearer ${credential.trimEnd()}`
    expect(args.some((arg) => arg.includes(key))).toBe(false)

    const target = { host, port: address.port, isOwned: () => Promise.resolve(server.listening) }
    const signal = AbortSignal.timeout(2_000)
    const run = () =>
      checkSearchModelReadiness({ target, key, signal }, { request: fetch, nowMs: () => elapsedMs })

    await expect(run()).resolves.toEqual({
      state: 'ready',
      speed: { unit: 'search-text', seconds: 0.375 },
    })
    expect(calls).toEqual(['GET /v1/models', 'GET /v1/models', 'POST /v1/embeddings'])
    expect(JSON.parse(received)).toMatchObject({ model, encoding_format: 'float' })

    redirect = true
    calls.length = 0
    await expect(run()).resolves.toEqual({ state: 'unavailable', reason: 'request-failed' })
    expect(calls).toEqual(['GET /v1/models', 'GET /v1/models', 'POST /v1/embeddings'])
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error)
        else resolve()
      })
      server.closeAllConnections()
    })
  }
})
