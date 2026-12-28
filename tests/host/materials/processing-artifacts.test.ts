import { fstatSync, readSync, renameSync } from 'node:fs'
import {
  mkdir,
  mkdtempDisposable,
  readdir,
  readFile,
  rename,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { stageProcessingArtifact } from '../../../packages/learn/src/host/materials/service/processing-artifacts.ts'

vi.mock('node:fs', { spy: true })

const route = {
  kind: 'native',
  slot: 'vector-store',
  pin: {
    url: 'https://artifacts.example.invalid/archive',
    byteLength: 3,
    sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  },
} as const

async function* bytes(text: string) {
  yield await Promise.resolve(Buffer.from(text))
}

test('passes only verified bytes to the archive reader and stages files inside the profile', async () => {
  await using profile = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const readArchive = vi.fn(async function* (source: AsyncIterable<Uint8Array>) {
    const chunks: Uint8Array[] = []
    for await (const chunk of source) chunks.push(Buffer.from(chunk))
    expect(Buffer.concat(chunks).toString()).toBe('abc')
    yield { kind: 'directory', path: 'program' } as const
    yield {
      kind: 'file',
      path: 'program/server',
      bytes: bytes('fixture tool'),
      executable: true,
    } as const
  })
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('abc'))
  const evidence = await stageProcessingArtifact(
    { path: profile.path, verify() {} },
    route,
    { transport, readArchive },
    new AbortController().signal,
  )

  expect(readArchive).toHaveBeenCalledOnce()
  expect(
    evidence.directory.startsWith(join(profile.path, 'processing-environment', 'vector-store')),
  ).toBe(true)
  expect(await readFile(join(evidence.directory, 'program', 'server'), 'utf8')).toBe('fixture tool')
})

test('erases a complete bad checksum before the archive reader can see any bytes', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const signal = new AbortController().signal
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('xyz'))
    .mockResolvedValueOnce(new Response('abc'))
  const readArchive = vi.fn(async function* () {
    yield await Promise.resolve(executable)
  })
  await expect(
    stageProcessingArtifact(profile, route, { transport, readArchive }, signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  expect(readArchive).not.toHaveBeenCalled()
  await stageProcessingArtifact(profile, route, { transport, readArchive }, signal)
  expect(transport.mock.calls.map(([request]) => request.headers.get('Range'))).toEqual([
    null,
    null,
  ])
  expect(readArchive).toHaveBeenCalledOnce()
})

const executable = {
  kind: 'file',
  path: 'program/server',
  bytes: bytes('fixture tool'),
  executable: true,
} as const

test.each(['stop after extraction', 'promotion failed', 'promotion outcome unknown'])(
  'reuses verified bytes after %s without another transfer',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    const controller = new AbortController()
    const transport = vi
      .fn<(request: Request) => Promise<Response>>()
      .mockResolvedValueOnce(new Response('abc'))
    const { renameSync: renameDirectory } = await vi.importActual<{
      renameSync: typeof renameSync
    }>('node:fs')
    const promote = vi.mocked(renameSync)
    promote.mockClear()
    if (failure !== 'stop after extraction')
      promote.mockImplementationOnce((from, to) => {
        if (failure === 'promotion outcome unknown') renameDirectory(from, to)
        throw new Error('private promotion diagnostic')
      })
    try {
      await expect(
        stageProcessingArtifact(
          profile,
          route,
          {
            transport,
            async *readArchive() {
              yield await Promise.resolve({ ...executable, bytes: bytes('checked candidate') })
              if (failure === 'stop after extraction')
                controller.abort(new Error('private stop diagnostic'))
            },
          },
          controller.signal,
        ),
      ).rejects.toMatchObject({
        code: failure === 'stop after extraction' ? 'cancelled' : 'unavailable',
      })
      if (failure === 'stop after extraction') expect(promote).not.toHaveBeenCalled()
      else expect(promote).toHaveBeenCalledOnce()
    } finally {
      promote.mockReset()
    }
    const result = await stageProcessingArtifact(
      profile,
      route,
      {
        transport,
        async *readArchive() {
          yield await Promise.resolve({ ...executable, bytes: bytes('restaged candidate') })
        },
      },
      new AbortController().signal,
    )
    expect(transport).toHaveBeenCalledOnce()
    expect(await readFile(join(result.directory, 'program', 'server'), 'utf8')).toBe(
      'restaged candidate',
    )
  },
)
const container = {
  kind: 'container',
  slot: 'vector-store',
  imageDigest: `sha256:${'a'.repeat(64)}`,
} as const

test('hands only the explicitly authorized immutable image and owned placement to the installer', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const signal = new AbortController().signal
  const transport = vi.fn<(request: Request) => Promise<Response>>()
  const installImage = vi
    .fn<
      (request: {
        imageDigest: string
        directory: string
        signal: AbortSignal
      }) => Promise<{ imageDigest: string }>
    >()
    .mockResolvedValueOnce({ imageDigest: `sha256:${'a'.repeat(64)}` })
  const evidence = await stageProcessingArtifact(
    profile,
    container,
    { transport, installImage },
    signal,
  )

  expect(transport).not.toHaveBeenCalled()
  expect(installImage).toHaveBeenCalledExactlyOnceWith({
    imageDigest: `sha256:${'a'.repeat(64)}`,
    directory: join(dirname(evidence.directory), 'pending'),
    signal,
  })
  expect(evidence).toEqual({
    kind: 'container',
    directory: evidence.directory,
    imageDigest: `sha256:${'a'.repeat(64)}`,
  })
  expect(
    evidence.directory.startsWith(join(profile.path, 'processing-environment', 'vector-store')),
  ).toBe(true)
})

test('refuses a tagged image or mismatched installer evidence without publishing', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const signal = new AbortController().signal
  const installImage = vi
    .fn<() => Promise<{ imageDigest: string }>>()
    .mockResolvedValueOnce({ imageDigest: `sha256:${'b'.repeat(64)}` })
  const tagged = { ...container, imageDigest: 'example/image:latest' }
  await expect(
    stageProcessingArtifact(profile, tagged, { installImage }, signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  await expect(stageProcessingArtifact(profile, container, {}, signal)).rejects.toMatchObject({
    code: 'transfer-unavailable',
  })
  expect(installImage).not.toHaveBeenCalled()
  expect(await readdir(profile.path)).toEqual([])

  await expect(
    stageProcessingArtifact(profile, container, { installImage }, signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  expect(installImage).toHaveBeenCalledOnce()
  expect(await readdir(join(profile.path, 'processing-environment', 'vector-store'))).toEqual([
    '.dsh-learn-owner',
  ])
})

test('refuses an aliased processing directory before a transfer touches foreign files', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  await using foreign = await mkdtempDisposable(join(tmpdir(), 'learn-foreign-'))
  await writeFile(join(foreign.path, 'keep'), 'other installation')
  await symlink(foreign.path, join(temp.path, 'processing-environment'), 'junction')
  const transport = vi.fn<(request: Request) => Promise<Response>>()
  const readArchive = vi.fn(async function* () {
    yield await Promise.resolve(executable)
  })

  await expect(
    stageProcessingArtifact(
      { path: temp.path, verify() {} },
      route,
      { transport, readArchive },
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({ code: 'ownership' })
  expect(transport).not.toHaveBeenCalled()
  expect(await readdir(foreign.path)).toEqual(['keep'])
  expect(await readFile(join(foreign.path, 'keep'), 'utf8')).toBe('other installation')
})

test.each(['changed link count', 'short read'])(
  'refuses a directory receipt after a %s',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    const installImage = vi.fn(() => Promise.resolve({ imageDigest: container.imageDigest }))
    const signal = new AbortController().signal
    await stageProcessingArtifact(profile, container, { installImage }, signal)
    const proof = join(temp.path, 'processing-environment', '.dsh-learn-owner')
    if (failure === 'changed link count') {
      const opened = await stat(proof, { bigint: true })
      opened.nlink = 2n
      vi.mocked(fstatSync).mockReturnValueOnce(opened)
    } else vi.mocked(readSync).mockReturnValueOnce(0)
    await expect(
      stageProcessingArtifact(profile, container, { installImage }, signal),
    ).rejects.toMatchObject({ code: 'ownership' })
    expect(installImage).toHaveBeenCalledOnce()
    expect((await stat(proof)).isFile()).toBe(true)
  },
)

test.each(['unexpected directory', 'unlisted nested entry', 'replacement for a staged file'])(
  'preserves an %s and the verified download when staging fails',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    const slot = join(temp.path, 'processing-environment', 'vector-store')
    const transport = vi
      .fn<(request: Request) => Promise<Response>>()
      .mockResolvedValueOnce(new Response('abc'))
    let sentinel = ''
    await expect(
      stageProcessingArtifact(
        profile,
        route,
        {
          transport,
          async *readArchive() {
            const placement = (await readdir(slot)).find((name) => name.startsWith('asset-'))
            if (!placement) throw new Error('Expected a staging placement')
            const program = join(slot, placement, 'pending', 'program')
            if (failure !== 'unexpected directory') {
              yield { ...executable, bytes: bytes('owned executable') }
              if (failure === 'unlisted nested entry') sentinel = join(program, 'keep')
              else {
                sentinel = join(program, 'server')
                await rename(sentinel, join(temp.path, 'removed-by-fixture'))
              }
              await writeFile(sentinel, 'not a Learn file')
              throw new Error('private decode failure')
            }
            await mkdir(program)
            sentinel = join(program, 'keep')
            await writeFile(sentinel, 'not a Learn file')
            yield { ...executable, bytes: bytes('fixture') }
          },
        },
        new AbortController().signal,
      ),
    ).rejects.toMatchObject({
      code: failure === 'unexpected directory' ? 'ownership' : 'unavailable',
    })
    expect(await readFile(sentinel, 'utf8')).toBe('not a Learn file')
    const evidence = await stageProcessingArtifact(
      profile,
      route,
      {
        transport,
        async *readArchive() {
          yield await Promise.resolve({ ...executable, bytes: bytes('restaged') })
        },
      },
      new AbortController().signal,
    )
    expect(transport).toHaveBeenCalledOnce()
    expect(await readFile(join(evidence.directory, 'program', 'server'), 'utf8')).toBe('restaged')
    expect(await readFile(sentinel, 'utf8')).toBe('not a Learn file')
  },
)

test.each(['disk full', 'stopped'])(
  'keeps the working asset and no partial executable when staging is %s',
  async (failure) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    const transport = vi.fn<(request: Request) => Promise<Response>>(() =>
      Promise.resolve(new Response('abc')),
    )
    const abort = new AbortController()
    const working = await stageProcessingArtifact(
      profile,
      route,
      {
        transport,
        async *readArchive() {
          yield await Promise.resolve({ ...executable, bytes: bytes('working') })
        },
      },
      abort.signal,
    )
    const slot = join(profile.path, 'processing-environment', 'vector-store')
    const before = await readdir(slot)

    async function* interruptedBytes() {
      yield await Promise.resolve(Buffer.from('candidate prefix'))
      if (failure === 'disk full')
        throw Object.assign(new Error('private path detail'), { code: 'ENOSPC' })
      abort.abort(new Error('private stop detail'))
    }
    await expect(
      stageProcessingArtifact(
        profile,
        route,
        {
          transport,
          async *readArchive() {
            yield await Promise.resolve({ ...executable, bytes: interruptedBytes() })
          },
        },
        abort.signal,
      ),
    ).rejects.toMatchObject({ code: failure === 'disk full' ? 'disk-full' : 'cancelled' })

    expect(await readdir(slot)).toEqual(before)
    expect(await readFile(join(working.directory, 'program', 'server'), 'utf8')).toBe('working')
  },
)

test.each(['alias', 'replacement'])(
  'refuses an installer stage whose directory became an %s',
  async (change) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    await using foreign = await mkdtempDisposable(join(tmpdir(), 'learn-foreign-'))
    await writeFile(join(foreign.path, 'keep'), 'foreign')
    const profile = { path: temp.path, verify() {} }
    const installImage = vi.fn(async ({ directory }: { directory: string }) => {
      await rename(directory, join(dirname(directory), 'original'))
      if (change === 'alias') await symlink(foreign.path, directory, 'junction')
      else {
        await mkdir(directory)
        await writeFile(join(directory, 'keep'), 'replacement')
      }
      return { imageDigest: `sha256:${'a'.repeat(64)}` }
    })
    await expect(
      stageProcessingArtifact(profile, container, { installImage }, new AbortController().signal),
    ).rejects.toMatchObject({ code: 'ownership' })
    const placement = installImage.mock.calls[0]?.[0].directory
    if (!placement) throw new Error('Expected the installer to receive the staged directory')
    expect(await readdir(dirname(placement))).toEqual(['original', 'pending'])
    expect(await readFile(join(placement, 'keep'), 'utf8')).toBe(
      change === 'alias' ? 'foreign' : 'replacement',
    )
  },
)

test('does not replace or clean a foreign publication slot', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const installImage = vi.fn(async ({ directory }: { directory: string }) => {
    const occupied = join(dirname(directory), 'files')
    await mkdir(occupied)
    await writeFile(join(occupied, 'keep'), 'foreign')
    return { imageDigest: `sha256:${'a'.repeat(64)}` }
  })
  await expect(
    stageProcessingArtifact(profile, container, { installImage }, new AbortController().signal),
  ).rejects.toMatchObject({ code: 'ownership' })
  const placement = installImage.mock.calls[0]?.[0].directory
  if (!placement) throw new Error('Expected the installer to receive the staged directory')
  expect(await readdir(dirname(placement))).toEqual(['files'])
  expect(await readFile(join(dirname(placement), 'files', 'keep'), 'utf8')).toBe('foreign')
})

const unsafeEntries = [
  { ...executable, path: '../escape' },
  { ...executable, path: '/outside' },
  { ...executable, path: 'dir\\escape' },
  { ...executable, path: 'C:/outside' },
  { ...executable, path: 'dir/stream:other' },
  { ...executable, path: 'dir/CON.txt' },
  { ...executable, path: 'program./server' },
  { ...executable, path: 'PROGRAM/other' },
  { kind: 'symlink', path: 'program/link' },
  { kind: 'hardlink', path: 'program/link' },
  { kind: 'other', path: 'program/special' },
] as const

test('does not treat an empty archive or a missing decoder as an installed asset', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
  const profile = { path: temp.path, verify() {} }
  const signal = new AbortController().signal
  const transport = vi
    .fn<(request: Request) => Promise<Response>>()
    .mockResolvedValueOnce(new Response('abc'))
  await expect(
    stageProcessingArtifact(profile, route, { transport }, signal),
  ).rejects.toMatchObject({ code: 'transfer-unavailable' })
  expect(transport).not.toHaveBeenCalled()

  const readArchive = vi.fn(async function* () {
    yield await Promise.resolve({ kind: 'directory', path: 'program' } as const)
  })
  await expect(
    stageProcessingArtifact(profile, route, { transport, readArchive }, signal),
  ).rejects.toMatchObject({ code: 'integrity' })
  expect(await readdir(join(profile.path, 'processing-environment', 'vector-store'))).toEqual([
    '.dsh-learn-owner',
    'downloads',
  ])
})

test.each(unsafeEntries)(
  'rejects unsafe archive entry $kind $path without replacing a working asset',
  async (entry) => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'learn-processing-'))
    const profile = { path: temp.path, verify() {} }
    const signal = new AbortController().signal
    const transport = vi.fn<(request: Request) => Promise<Response>>(() =>
      Promise.resolve(new Response('abc')),
    )
    const working = await stageProcessingArtifact(
      profile,
      route,
      {
        transport,
        async *readArchive() {
          yield await Promise.resolve({ ...executable, bytes: bytes('working') })
        },
      },
      signal,
    )
    const before = await readdir(join(profile.path, 'processing-environment', 'vector-store'))

    await expect(
      stageProcessingArtifact(
        profile,
        route,
        {
          transport,
          async *readArchive() {
            yield await Promise.resolve({ ...executable, bytes: bytes('candidate') })
            yield entry
          },
        },
        signal,
      ),
    ).rejects.toMatchObject({ code: 'integrity' })

    expect(await readdir(join(profile.path, 'processing-environment', 'vector-store'))).toEqual(
      before,
    )
    expect(await readFile(join(working.directory, 'program', 'server'), 'utf8')).toBe('working')
  },
)
