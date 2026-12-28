import { link, mkdtempDisposable, readdir, readFile, rename, writeFile } from 'node:fs/promises'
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

const remaining = () =>
  new Response('bc', {
    status: 206,
    headers: { 'Content-Range': 'bytes 1-2/3', 'Content-Length': '2' },
  })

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

test('never reuses an older partial after the authorized pin changes', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const transport = vi.fn<(request: Request) => Promise<Response>>(() =>
    Promise.resolve(new Response('abc')),
  )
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
  await expect(stageProcessingArtifact(profile, route, { transport }, signal)).rejects.toThrow(
    'Incomplete artifact transfer',
  )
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
  ).rejects.toThrow('Artifact staging stopped')
  const evidence = await stageProcessingArtifact(
    profile,
    route,
    { transport },
    new AbortController().signal,
  )
  expect(transport).toHaveBeenCalledOnce()
  expect(await readFile(join(evidence.directory, 'weights.gguf'), 'utf8')).toBe('abc')
})

test('does not resume or erase a hard-linked partial', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  await using foreign = await mkdtempDisposable(join(tmpdir(), 'learn-foreign-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
  const entries = await readdir(downloads)
  expect(entries).toHaveLength(1)
  await link(join(downloads, entries.join('')), join(foreign.path, 'alias'))
  const transport = vi.fn<(request: Request) => Promise<Response>>()
  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toThrow('Unowned partial')
  expect(transport).not.toHaveBeenCalled()
  transport.mockResolvedValueOnce(new Response('abc'))
  const replacement = {
    ...route,
    pin: { ...pin, url: 'https://artifacts.example.invalid/new-pin' },
  }
  await stageProcessingArtifact(profile, replacement, { transport }, new AbortController().signal)
  expect(await readdir(downloads)).toEqual(entries)
  expect(await readFile(join(foreign.path, 'alias'), 'utf8')).toBe('a')
})

test('rehashes the saved prefix and never publishes bytes altered between attempts', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
  const entries = await readdir(downloads)
  expect(entries).toHaveLength(1)
  await writeFile(join(downloads, entries.join('')), 'z')
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(remaining())

  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toThrow('Artifact integrity check failed')
  expect(transport.mock.calls[0]?.[0].headers.get('Range')).toBe('bytes=1-2')
  expect(await readdir(downloads)).toEqual([])
})

test.each(['missing', 'replaced'])(
  'refuses to append or erase a partial %s after transport starts',
  async (change) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interrupt(profile)
    const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
    const entries = await readdir(downloads)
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
    ).rejects.toThrow('Unowned partial')
    expect(await readFile(moved, 'utf8')).toBe('a')
    if (change === 'replaced') expect(await readFile(original, 'utf8')).toBe('unowned')
    else expect(await readdir(downloads)).toEqual([])
  },
)

test('discards an overlong saved file without making a request', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  await interrupt(profile)
  const downloads = join(profile.path, 'processing-environment', 'search-weights', 'downloads')
  const entries = await readdir(downloads)
  expect(entries).toHaveLength(1)
  await writeFile(join(downloads, entries.join('')), 'abcd')
  const transport = vi.fn<(request: Request) => Promise<Response>>()
  await expect(
    stageProcessingArtifact(profile, route, { transport }, new AbortController().signal),
  ).rejects.toThrow('Artifact integrity check failed')
  expect(transport).not.toHaveBeenCalled()
  expect(await readdir(downloads)).toEqual([])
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
  await expect(stageProcessingArtifact(profile, route, { transport }, signal)).rejects.toThrow(
    /^Artifact staging failed$/u,
  )
  await stageProcessingArtifact(profile, route, { transport }, signal)
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
    'bytes=1-2',
    'bytes=1-2',
  ])
})

const badResumes = [
  ['full instead of partial', () => new Response('abc'), 'Invalid artifact response'],
  [
    'wrong start',
    () => new Response('bc', { status: 206, headers: { 'Content-Range': 'bytes 0-2/3' } }),
    'Invalid artifact response',
  ],
  [
    'wrong end',
    () => new Response('bc', { status: 206, headers: { 'Content-Range': 'bytes 1-3/3' } }),
    'Invalid artifact response',
  ],
  [
    'wrong total',
    () => new Response('bc', { status: 206, headers: { 'Content-Range': 'bytes 1-2/4' } }),
    'Invalid artifact response',
  ],
  [
    'wrong size header',
    () =>
      new Response('bc', {
        status: 206,
        headers: { 'Content-Range': 'bytes 1-2/3', 'Content-Length': '3' },
      }),
    'Invalid artifact response',
  ],
  [
    'encoded representation',
    () =>
      new Response('bc', {
        status: 206,
        headers: { 'Content-Range': 'bytes 1-2/3', 'Content-Encoding': 'gzip' },
      }),
    'Invalid artifact response',
  ],
  [
    'missing body',
    () => new Response(null, { status: 206, headers: { 'Content-Range': 'bytes 1-2/3' } }),
    'Invalid artifact response',
  ],
  [
    'too many streamed bytes',
    () => new Response('bcd', { status: 206, headers: { 'Content-Range': 'bytes 1-2/3' } }),
    'Oversized artifact',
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
  ).rejects.toThrow('Invalid artifact pin')
  expect(transport).not.toHaveBeenCalled()
  expect(await readdir(profile.path)).toEqual([])
})

test.each(badResumes)(
  'discards the partial on %s and makes no implicit retry',
  async (_label, respond, error) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    await interrupt(profile)
    const signal = new AbortController().signal
    const transport = vi
      .fn<(request: Request) => Promise<Response>>()
      .mockResolvedValueOnce(respond())
      .mockResolvedValueOnce(new Response('abc'))

    await expect(stageProcessingArtifact(profile, route, { transport }, signal)).rejects.toThrow(
      error,
    )
    expect(transport).toHaveBeenCalledOnce()
    await stageProcessingArtifact(profile, route, { transport }, signal)
    expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
      'bytes=1-2',
      null,
    ])
  },
)
