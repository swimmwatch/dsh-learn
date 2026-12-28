import {
  link,
  mkdir,
  mkdtempDisposable,
  readdir,
  readFile,
  rename,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { stageProcessingArtifact } from '../../../packages/learn/src/host/materials/service/processing-artifacts.ts'

const pin = {
  url: 'https://artifacts.example.invalid/pinned',
  byteLength: 3,
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
}
const route = { kind: 'native', slot: 'search-weights', pin } as const
const unknown = { ...route, pin: { ...pin, byteLength: null } }

const remaining = () =>
  new Response('bc', {
    status: 206,
    headers: { 'Content-Range': 'bytes 1-2/3', 'Content-Length': '2' },
  })

async function partialFiles(directory: string) {
  return (await readdir(directory)).filter((name) => name.endsWith('.part'))
}

async function interrupt(profile: { path: string; verify(): void }) {
  const abort = new AbortController()
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('a'))
  await expect(
    stageProcessingArtifact(
      profile,
      route,
      {
        transport,
        progress(bytes) {
          if (bytes === 1) abort.abort()
        },
      },
      abort.signal,
    ),
  ).rejects.toThrow()
}

test('stages bytes from the exact authorized URL without claiming readiness', async () => {
  await using profile = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('abc'))
  const progress = vi.fn<(downloadedBytes: number) => void>()
  const evidence = await stageProcessingArtifact(
    { path: profile.path, verify() {} },
    route,
    { transport, progress },
    new AbortController().signal,
  )

  const request = transport.mock.calls[0]?.[0]
  expect(request?.url).toBe('https://artifacts.example.invalid/pinned')
  expect(request?.method).toBe('GET')
  expect(request?.headers.get('Range')).toBeNull()
  expect(request?.headers.get('Accept-Encoding')).toBe('identity')
  expect(request?.redirect).toBe('error')
  expect(progress.mock.calls).toEqual([[0], [3]])
  expect(evidence.kind).toBe('native')
  expect(Object.keys(evidence).sort()).toEqual(['directory', 'kind'])
  expect(await readFile(join(evidence.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

test('resumes saved bytes with the exact remaining interval after explicit stop', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)

  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(remaining())
  const progress = vi.fn<(downloadedBytes: number) => void>()
  const evidence = await stageProcessingArtifact(
    profile,
    route,
    { transport, progress },
    new AbortController().signal,
  )
  expect(transport.mock.calls[0]?.[0].headers.get('Range')).toBe('bytes=1-2')
  expect(progress.mock.calls).toEqual([[1], [3]])
  expect(await readFile(join(evidence.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

async function interruptUnknown(profile: { path: string; verify(): void }, total: string | null) {
  const stop = new AbortController()
  const headers = new Headers()
  if (total !== null) headers.set('Content-Length', total)
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('a', { headers }))
  await expect(
    stageProcessingArtifact(
      profile,
      unknown,
      {
        transport,
        progress(size) {
          if (size === 1) stop.abort()
        },
      },
      stop.signal,
    ),
  ).rejects.toMatchObject({ code: 'cancelled' })
  expect(transport.mock.calls[0]?.[0].headers.get('Range')).toBeNull()
}

test.each([
  [null, 'bytes=1-'],
  ['3', 'bytes=1-2'],
] as const)('resumes an unknown-size pin with observed length %s', async (total, range) => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interruptUnknown(profile, total)
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(remaining())
  const result = await stageProcessingArtifact(
    profile,
    unknown,
    { transport },
    new AbortController().signal,
  )
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([range])
  expect(await readFile(join(result.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

test.each(['stop', 'stream failure', 'short replay'])(
  'preserves the unknown-size prefix when a full replacement encounters %s',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interruptUnknown(profile, '3')
    const stop = new AbortController()
    const body = new ReadableStream<Uint8Array>(
      {
        pull(stream) {
          if (failure === 'stop') {
            stop.abort()
            stream.close()
          } else if (failure === 'stream failure') stream.error(new Error('private stream failure'))
          else stream.close()
        },
      },
      { highWaterMark: 0 },
    )
    const transport = vi
      .fn<(request: Request) => Promise<Response>>()
      .mockResolvedValueOnce(new Response(body, { headers: { 'Content-Length': '3' } }))
      .mockResolvedValueOnce(remaining())
    await expect(
      stageProcessingArtifact(profile, unknown, { transport }, stop.signal),
    ).rejects.toMatchObject({ code: failure === 'stop' ? 'cancelled' : 'transfer-unavailable' })
    const result = await stageProcessingArtifact(
      profile,
      unknown,
      { transport },
      new AbortController().signal,
    )
    expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
      'bytes=1-2',
      'bytes=1-2',
    ])
    expect(await readFile(join(result.directory, 'weights.gguf'), 'utf8')).toBe('abc')
  },
)

test('rejects a range total contradicting previously observed full framing', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interruptUnknown(profile, '3')
  const transport = vi.fn<(request: Request) => Promise<Response>>().mockResolvedValueOnce(
    new Response('bcd', {
      status: 206,
      headers: { 'Content-Range': 'bytes 1-3/4' },
    }),
  )
  transport.mockResolvedValueOnce(remaining())
  const signal = new AbortController().signal
  await expect(
    stageProcessingArtifact(profile, unknown, { transport }, signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  await stageProcessingArtifact(profile, unknown, { transport }, signal)
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
    'bytes=1-2',
    'bytes=1-2',
  ])
})

test.each(['ignored', 'refused'])(
  'verifies a full replay when an unknown-size range is %s',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interruptUnknown(profile, null)
    const transport = vi.fn<(request: Request) => Promise<Response>>()
    if (failure === 'refused') transport.mockResolvedValueOnce(new Response(null, { status: 416 }))
    const body = new ReadableStream<Uint8Array>({
      start(stream) {
        stream.enqueue(Buffer.from('a'))
        stream.enqueue(Buffer.from('bc'))
        stream.close()
      },
    })
    transport.mockResolvedValueOnce(new Response(body, { headers: { 'Content-Length': '3' } }))
    const result = await stageProcessingArtifact(
      profile,
      unknown,
      { transport },
      new AbortController().signal,
    )
    const ranges = failure === 'refused' ? ['bytes=1-', null] : ['bytes=1-']
    expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual(ranges)
    expect(await readFile(join(result.directory, 'weights.gguf'), 'utf8')).toBe('abc')
  },
)

test('rejects a full replay that disagrees with the original prefix without erasing it', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interruptUnknown(profile, '3')
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('xbc'))
    .mockResolvedValueOnce(remaining())
  const signal = new AbortController().signal
  await expect(
    stageProcessingArtifact(profile, unknown, { transport }, signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  const result = await stageProcessingArtifact(profile, unknown, { transport }, signal)
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
    'bytes=1-2',
    'bytes=1-2',
  ])
  expect(await readFile(join(result.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

test('preserves the framed prefix when a full replay overruns before or after appending', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interruptUnknown(profile, '3')

  const afterAppend = new ReadableStream<Uint8Array>({
    start(stream) {
      stream.enqueue(Buffer.from('ab'))
      stream.enqueue(Buffer.from('de'))
      stream.close()
    },
  })
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('abcd'))
    .mockResolvedValueOnce(new Response(afterAppend))
    .mockResolvedValueOnce(
      new Response('c', {
        status: 206,
        headers: { 'Content-Range': 'bytes 2-2/3', 'Content-Length': '1' },
      }),
    )
  const signal = new AbortController().signal
  for (let attempt = 0; attempt < 2; attempt++) {
    await expect(
      stageProcessingArtifact(profile, unknown, { transport }, signal),
    ).rejects.toMatchObject({ code: 'integrity' })
  }
  const result = await stageProcessingArtifact(profile, unknown, { transport }, signal)
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
    'bytes=1-2',
    'bytes=1-2',
    'bytes=2-2',
  ])
  expect(await readFile(join(result.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

test.each(['oversized', 'wrong identity', 'invalid length'] as const)(
  'does not trust a saved framing receipt that is %s',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interruptUnknown(profile, '3')
    const directory = join(temp.path, 'processing-environment', 'search-weights', 'downloads')
    const [name] = await partialFiles(directory)
    if (!name) throw new Error('Expected the interrupted download')
    const path = join(directory, `${name}.frame`)
    const proof = await readFile(path, 'utf8')
    const damaged = {
      oversized: proof + '0'.repeat(100),
      'wrong identity': `x${proof.slice(1)}`,
      'invalid length': `${proof.slice(0, -1)}x`,
    }[failure]
    await writeFile(path, damaged)
    const transport = vi.fn<(request: Request) => Promise<Response>>()
    await expect(
      stageProcessingArtifact(profile, unknown, { transport }, new AbortController().signal),
    ).rejects.toMatchObject({ code: 'ownership' })
    expect(transport).not.toHaveBeenCalled()
    expect(await readFile(join(directory, name), 'utf8')).toBe('a')
  },
)

test('requires a valid checksum even when an authorized pin has no length', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  await expect(
    stageProcessingArtifact(
      { path: temp.path, verify() {} },
      unknown,
      {
        transport: () => Promise.resolve(new Response('wrong')),
      },
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({ code: 'integrity' })
})

test.each(['HTTP unavailable', 'missing body', 'stopped while awaiting the reply'])(
  'retains a proven prefix when a range request is %s',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interrupt(profile)
    const stop = new AbortController()
    const pending = Promise.withResolvers<Response>()
    const received = Promise.withResolvers<undefined>()
    const transport = vi
      .fn<(request: Request) => Promise<Response>>()
      .mockImplementationOnce(() => {
        received.resolve(undefined)
        return pending.promise
      })
      .mockResolvedValueOnce(remaining())
    const operation = stageProcessingArtifact(profile, route, { transport }, stop.signal)
    await received.promise
    const cancelled = failure === 'stopped while awaiting the reply'
    if (cancelled) stop.abort(new Error('private cancellation detail'))
    const reply =
      failure === 'missing body'
        ? new Response(null, { status: 206, headers: { 'Content-Range': 'bytes 1-2/3' } })
        : new Response('private response detail', { status: 503 })
    pending.resolve(reply)
    await expect(operation).rejects.toMatchObject({
      code: cancelled ? 'cancelled' : 'transfer-unavailable',
    })
    const result = await stageProcessingArtifact(
      profile,
      route,
      { transport },
      new AbortController().signal,
    )
    expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
      'bytes=1-2',
      'bytes=1-2',
    ])
    expect(await readFile(join(result.directory, 'weights.gguf'), 'utf8')).toBe('abc')
  },
)

test('preserves a regular sentinel at an unproved processing location', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const downloads = join(temp.path, 'processing-environment', 'search-weights', 'downloads')
  await mkdir(downloads, { recursive: true })
  const sentinel = join(downloads, `pin-${'a'.repeat(64)}.part`)
  await writeFile(sentinel, 'not a Learn download')
  const transport = vi.fn(() => Promise.resolve(new Response('abc')))
  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toMatchObject({ code: 'ownership' })
  expect(transport).not.toHaveBeenCalled()
  expect(await readFile(sentinel, 'utf8')).toBe('not a Learn download')
})

test.each(['missing', 'replaced'])(
  'preserves unproved entries when the exact partial is %s between attempts',
  async (part) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interrupt(profile)
    const downloads = join(temp.path, 'processing-environment', 'search-weights', 'downloads')
    const [name] = await partialFiles(downloads)
    if (!name) throw new Error('Expected the interrupted download')
    const sentinel = join(downloads, name)
    const retained = join(temp.path, 'retained-download')
    await rename(sentinel, retained)
    if (part === 'replaced') await writeFile(sentinel, 'not a Learn download')
    const transport = vi.fn(() => Promise.resolve(new Response('abc')))
    await expect(
      stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
    ).rejects.toMatchObject({ code: 'ownership' })
    expect(transport).not.toHaveBeenCalled()
    const other = {
      ...route,
      pin: { ...pin, url: 'https://artifacts.example.invalid/another-pin' },
    }
    await stageProcessingArtifact(profile, other, { transport }, new AbortController().signal)
    if (part === 'replaced') expect(await readFile(sentinel, 'utf8')).toBe('not a Learn download')
    expect(await readFile(retained, 'utf8')).toBe('a')
  },
)

test('never reuses an older partial after the authorized pin changes', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('abc'))
    .mockResolvedValueOnce(new Response('abc'))
  const changed = { ...route, pin: { ...pin, url: 'https://artifacts.example.invalid/new-pin' } }
  const signal = new AbortController().signal

  await stageProcessingArtifact(profile, changed, { transport }, signal)
  await stageProcessingArtifact(profile, route, { transport }, signal)

  expect(
    transport.mock.calls.map(([request]) => [request.url, request.headers.get('Range')]),
  ).toEqual([
    ['https://artifacts.example.invalid/new-pin', null],
    ['https://artifacts.example.invalid/pinned', null],
  ])
})

test('preserves a short but valid prefix when the transport ends early', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const signal = new AbortController().signal
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(
      new Response('a', { headers: { 'Content-Encoding': 'identity', 'Content-Length': '3' } }),
    )
    .mockResolvedValueOnce(remaining())
  await expect(
    stageProcessingArtifact(profile, route, { transport }, signal),
  ).rejects.toMatchObject({ code: 'transfer-unavailable' })
  const evidence = await stageProcessingArtifact(profile, route, { transport }, signal)
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
    null,
    'bytes=1-2',
  ])
  expect(await readFile(join(evidence.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

test('checks a complete file kept after stop without downloading it again', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const abort = new AbortController()
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('abc'))
  await expect(
    stageProcessingArtifact(
      profile,
      route,
      {
        transport,
        progress(count) {
          if (count === 3) abort.abort()
        },
      },
      abort.signal,
    ),
  ).rejects.toMatchObject({ code: 'cancelled' })
  const evidence = await stageProcessingArtifact(
    profile,
    route,
    { transport },
    new AbortController().signal,
  )
  expect(transport).toHaveBeenCalledOnce()
  expect(await readFile(join(evidence.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

test('rejects a complete bad checksum retained by an earlier stop without another request', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const stop = new AbortController()
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('xyz'))
  await expect(
    stageProcessingArtifact(
      profile,
      route,
      {
        transport,
        progress(size) {
          if (size === 3) stop.abort()
        },
      },
      stop.signal,
    ),
  ).rejects.toMatchObject({ code: 'cancelled' })
  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  expect(transport).toHaveBeenCalledOnce()
})

test('does not resume or erase a hard-linked partial', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  await using foreign = await mkdtempDisposable(join(tmpdir(), 'learn-foreign-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
  const entries = await partialFiles(downloads)
  expect(entries).toHaveLength(1)
  await link(join(downloads, entries.join('')), join(foreign.path, 'alias'))
  const transport = vi.fn<(request: Request) => Promise<Response>>()
  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toMatchObject({ code: 'ownership' })
  expect(transport).not.toHaveBeenCalled()
  transport.mockResolvedValueOnce(new Response('abc'))
  const replacement = {
    ...route,
    pin: { ...pin, url: 'https://artifacts.example.invalid/new-pin' },
  }
  await stageProcessingArtifact(profile, replacement, { transport }, new AbortController().signal)
  expect(await partialFiles(downloads)).toEqual(entries)
  expect(await readFile(join(foreign.path, 'alias'), 'utf8')).toBe('a')
})

test('rehashes the saved prefix and never publishes bytes altered between attempts', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
  const entries = await partialFiles(downloads)
  expect(entries).toHaveLength(1)
  await writeFile(join(downloads, entries.join('')), 'z')
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(remaining())

  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  expect(transport.mock.calls[0]?.[0].headers.get('Range')).toBe('bytes=1-2')
  expect(await partialFiles(downloads)).toEqual([])
})

test.each(['missing', 'replaced'])(
  'refuses to append or erase a partial %s after transport starts',
  async (change) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interrupt(profile)
    const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
    const entries = await partialFiles(downloads)
    expect(entries).toHaveLength(1)
    const original = join(downloads, entries.join(''))
    const moved = join(temp.path, 'keep-old-prefix')
    const transport = vi.fn(async () => {
      await rename(original, moved)
      if (change === 'replaced') await writeFile(original, 'unowned')
      return remaining()
    })
    await expect(
      stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
    ).rejects.toMatchObject({ code: 'ownership' })
    expect(await readFile(moved, 'utf8')).toBe('a')
    if (change === 'replaced') expect(await readFile(original, 'utf8')).toBe('unowned')
    else expect(await partialFiles(downloads)).toEqual([])
  },
)

test('discards an overlong saved file without making a request', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
  const entries = await partialFiles(downloads)
  expect(entries).toHaveLength(1)
  await writeFile(join(downloads, entries.join('')), 'abcd')
  const transport = vi.fn<(request: Request) => Promise<Response>>()
  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  expect(transport).not.toHaveBeenCalled()
  expect(await partialFiles(downloads)).toEqual([])
})

test('retains the resumable prefix but does not expose a transport diagnostic', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const signal = new AbortController().signal
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockRejectedValueOnce(new Error('private transport diagnostic'))
    .mockResolvedValueOnce(remaining())
  await expect(
    stageProcessingArtifact(profile, route, { transport }, signal),
  ).rejects.toMatchObject({
    code: 'transfer-unavailable',
    message: 'transfer-unavailable',
  })
  await stageProcessingArtifact(profile, route, { transport }, signal)
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
    'bytes=1-2',
    'bytes=1-2',
  ])
})

const badResumes = [
  ['full instead of partial', () => new Response('abc')],
  ['missing content range', () => new Response('bc', { status: 206 })],
  [
    'malformed content range',
    () => new Response('bc', { status: 206, headers: { 'Content-Range': 'invalid' } }),
  ],
  [
    'wrong start',
    () => new Response('bc', { status: 206, headers: { 'Content-Range': 'bytes 0-2/3' } }),
  ],
  [
    'wrong end',
    () => new Response('bc', { status: 206, headers: { 'Content-Range': 'bytes 1-3/3' } }),
  ],
  [
    'wrong total',
    () => new Response('bc', { status: 206, headers: { 'Content-Range': 'bytes 1-2/4' } }),
  ],
  [
    'wrong size header',
    () =>
      new Response('bc', {
        status: 206,
        headers: { 'Content-Range': 'bytes 1-2/3', 'Content-Length': '3' },
      }),
  ],
  [
    'malformed size header',
    () =>
      new Response('bc', {
        status: 206,
        headers: { 'Content-Range': 'bytes 1-2/3', 'Content-Length': 'invalid' },
      }),
  ],
  [
    'encoded representation',
    () =>
      new Response('bc', {
        status: 206,
        headers: { 'Content-Range': 'bytes 1-2/3', 'Content-Encoding': 'gzip' },
      }),
  ],
  [
    'too many streamed bytes',
    () => new Response('bcd', { status: 206, headers: { 'Content-Range': 'bytes 1-2/3' } }),
  ],
] as const

test.each([
  { ...pin, url: 'http://artifacts.example.invalid/pinned' },
  { ...pin, url: 'not-an-address' },
  { ...pin, url: 'https://artifacts.example.invalid/pinned#fragment' },
  { ...pin, byteLength: 0 },
  { ...pin, byteLength: 2.5 },
  { ...pin, sha256: 'not-a-digest' },
])('does not open a transfer or placement for a malformed native pin %#', async (invalidPin) => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const transport = vi.fn<(request: Request) => Promise<Response>>()
  await expect(
    stageProcessingArtifact(
      profile,
      { ...route, pin: invalidPin },
      { transport },
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({ code: 'integrity' })
  expect(transport).not.toHaveBeenCalled()
  expect(await readdir(profile.path)).toEqual([])
})

test.each(badResumes)(
  'discards the partial on %s and makes no implicit retry',
  async (_label, respond) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interrupt(profile)
    const signal = new AbortController().signal
    const transport = vi
      .fn<(request: Request) => Promise<Response>>()
      .mockResolvedValueOnce(respond())
      .mockResolvedValueOnce(new Response('abc'))

    await expect(
      stageProcessingArtifact(profile, route, { transport }, signal),
    ).rejects.toMatchObject({ code: 'integrity' })
    expect(transport).toHaveBeenCalledOnce()
    await stageProcessingArtifact(profile, route, { transport }, signal)
    expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
      'bytes=1-2',
      null,
    ])
  },
)
