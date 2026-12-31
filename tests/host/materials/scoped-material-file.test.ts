import assert from 'node:assert/strict'
import {
  mkdtemp,
  mkdtempDisposable,
  open,
  realpath,
  rm,
  truncate,
  writeFile,
} from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import {
  learnerSupplied,
  prepareMaterialSource,
} from '../../../packages/learn/src/host/materials/tools/prepare-material-source.ts'
import { qdrantVectorStore } from '../../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts'
import {
  acquireConversationFile as withConversationFile,
  readLocalSearchBody,
} from '../../../packages/learn/src/host/materials/tools/scoped-material-file.ts'
import type { Context } from '../../integration/fixtures/native-store.ts'

vi.mock('node:fs/promises', { spy: true })

const cwd = join('fixture', 'conversation')
const location = 'lesson.txt'
const bytes = new TextEncoder().encode('Original lesson')
const file = { type: 'file', version: 'v1', size: bytes.length } as const
const signal = new AbortController().signal
const attachmentPath = resolve('fixture', 'objects', 'object.bin')
const denied = { kind: 'material-unavailable', reason: 'access-denied' }
const changed = { kind: 'material-unavailable', reason: 'changed-while-reading' }
const vectorStore = qdrantVectorStore()
const extendLocalSearchBody = vectorStore.bodyBytes.bind(vectorStore)

test('allows one index request above 16 MiB up to the pinned REST ceiling', () => {
  const point = { label: 'я' }
  expect(extendLocalSearchBody(13, point, true)).toBe(27)
  expect(extendLocalSearchBody(16_777_202, point, false)).toBe(16_777_217)
  expect(extendLocalSearchBody(33_554_417, point, false)).toBe(33_554_432)
  expect(extendLocalSearchBody(33_554_418, point, false)).toBeUndefined()
  // The same shared byte decision also handles an envelope before any point is appended.
  expect(extendLocalSearchBody(33_554_432)).toBe(33_554_432)
  expect(extendLocalSearchBody(33_554_433)).toBeUndefined()
})

test('accounts for a sparse finite vector at the last available byte', () => {
  const vector = Array.from({ length: 2560 }, (_, index) => (index === 0 ? -1.5e-100 : 0))
  expect(extendLocalSearchBody(33_549_291, { vector }, false)).toBe(33_554_432)
  expect(extendLocalSearchBody(33_549_292, { vector }, false)).toBeUndefined()
})

test('accounts for a conditional delete in the same request as the vector array', () => {
  const removed = {
    id: '00000000-0000-8000-8000-000000000001',
    payload: {
      courseId: 'course',
      baseNumber: 1,
      materialId: 'material',
      materialVersion: 1,
      versionKey: 'material/1',
      resultNumber: 1,
      position: 0,
      fragmentKey: 'fragment',
      fragmentKind: 'verbatim' as const,
      processingKind: null,
      textChecksum: 'checksum',
      textStart: 0,
      textEnd: 10,
      batchId: 'operation/p0001',
      batchSize: 1,
    },
  }
  const address = { courseId: 'course', baseNumber: 1 }
  const mutation = vectorStore.publication(address, [], [removed], true)
  const removal = vectorStore.publication(address, [], [removed], false)
  expect(removal.envelopeBytes).toBe(Buffer.byteLength(JSON.stringify(removal.body([]))))
  const written = { ...removed, vector: [0.125] }
  const meta = mutation.envelopeBytes
  expect(meta + Buffer.byteLength(JSON.stringify(written))).toBe(
    Buffer.byteLength(JSON.stringify(mutation.body([written]))),
  )
  const point = { vector: [0.125] }
  const one = Buffer.byteLength(JSON.stringify(point))
  const precedingBytes = 33_554_432 - meta - one
  expect(extendLocalSearchBody(meta + precedingBytes, point, true)).toBe(33_554_432)
  expect(extendLocalSearchBody(meta + precedingBytes, point, false)).toBeUndefined()
})

type Agent = NonNullable<Parameters<typeof withConversationFile>[1]['agent']>
type Session = Agent['session']
type Events = Awaited<ReturnType<Session['readEvents']>>
type Message = Extract<Events[number], { type: 'user/message' }>
type Metadata = { type: 'file' | 'directory' | 'other'; size?: number; version: string }
const ref = {
  attachmentId: 'fixture' as never,
  name: 'lesson.txt',
  bytes: 15,
}

const message: Message = {
  type: 'user/message',
  seq: 4 as Message['seq'],
  time: 0,
  data: {
    id: 'human-message' as Message['data']['id'],
    role: 'user',
    source: { kind: 'user' },
    content: [
      { type: 'text', text: 'My lesson' },
      { type: 'file', attachment: ref },
    ],
  },
  surfaceOp: 'append',
}

async function* streamOf(chunks: readonly Uint8Array[]) {
  for (const chunk of chunks) yield await Promise.resolve(chunk)
}
const originalAttachment = () => streamOf([bytes.slice(0, 9), bytes.slice(9)])

const nativeError = (code: string) => Object.assign(new Error(attachmentPath), { code })

/** @returns Replaceable native service seams with synthetic sessions and content. */
function fixture() {
  const session = {
    inheritedEventCount: 3 as Session['inheritedEventCount'],
    readEvents: vi.fn<Session['readEvents']>().mockResolvedValue([]),
  }
  const fs = {
    resolve: vi.fn((path: string) => Promise.resolve({ targetKey: path })),
    contains: vi.fn(() => true),
    stat: vi.fn<() => Promise<Metadata | undefined>>().mockResolvedValue(file),
    readByteRange: vi.fn((_target: unknown, range: { offset: number; length: number }) =>
      Promise.resolve(bytes.slice(range.offset, range.offset + range.length)),
    ),
    processPath: vi.fn(({ targetKey }: { targetKey: string }) => resolve(cwd, targetKey)),
    processPathFromHostPath: vi.fn<(path: string) => string | undefined>((path) => path),
  }
  const workingDirectory = {
    ensure: vi.fn(() => Promise.resolve(cwd)),
    get: vi.fn(() => cwd),
    host: vi.fn((): unknown => undefined),
  }
  const attachments = {
    fileHostPath: vi.fn<() => string | undefined>(() => attachmentPath),
    readFileStream: vi.fn(originalAttachment),
  }
  const services: {
    fs?: typeof fs
    workingDirectory?: typeof workingDirectory
    attachments?: typeof attachments
  } = { fs, workingDirectory }
  const agent = { session, ctx: { get: (name: keyof typeof services) => services[name] } }
  return { caller: { agent, signal }, fs, services, workingDirectory, session, attachments }
}

test.each([
  ['command authority lost', 0],
  ['optional filesystem missing', 0],
  ['canonical placement changed', 0],
  ['authority lost between read windows', 1],
  ['file root changed after reading', 1],
  ['file version changed after reading', 1],
] as const)('discards an ordinary upsert body when %s', async (phase, expectedReads) => {
  const { caller, fs, services } = fixture()
  let authorized = phase !== 'command authority lost'
  if (phase === 'optional filesystem missing') delete services.fs
  if (phase === 'canonical placement changed')
    fs.processPath.mockReturnValue(resolve(cwd, 'other.json'))
  if (phase === 'authority lost between read windows') {
    fs.stat.mockResolvedValue({ ...file, size: 1_048_577 })
    fs.readByteRange.mockImplementationOnce((_target, range) => {
      authorized = false
      return Promise.resolve(new Uint8Array(range.length))
    })
  }
  if (phase === 'file root changed after reading') {
    fs.resolve
      .mockResolvedValueOnce({ targetKey: cwd })
      .mockResolvedValueOnce({ targetKey: location })
      .mockResolvedValueOnce({ targetKey: 'moved-workspace' })
  }
  if (phase === 'file version changed after reading') {
    fs.stat.mockResolvedValueOnce(file).mockResolvedValueOnce({ ...file, version: 'v2' })
  }
  await expect(
    readLocalSearchBody(
      location,
      caller.agent,
      { cwd, signal, maxBytes: vectorStore.bodyLimit },
      () => authorized,
    ),
  ).resolves.toBeUndefined()
  expect(fs.readByteRange).toHaveBeenCalledTimes(expectedReads)
})

async function opened(open: () => AsyncIterable<Uint8Array>) {
  const chunks: Uint8Array[] = []
  for await (const chunk of open()) chunks.push(chunk)
  return chunks
}

const acquireConversationFile = (
  location: string,
  caller: Parameters<typeof withConversationFile>[1],
) =>
  withConversationFile(location, caller, async ({ kind, source: { open, ...metadata } }) => ({
    kind,
    source: metadata,
    chunks: await opened(open),
  }))

test('hands off the checked byte copy without reopening the workspace file', async () => {
  const { caller, fs } = fixture()
  const result = await withConversationFile(location, caller, async ({ source }) => {
    fs.readByteRange.mockRejectedValue(new Error('Original is no longer available'))
    const [delivered] = await opened(source.open)
    delivered?.fill(0)
    expect(await opened(source.open)).toEqual([new TextEncoder().encode('Original lesson')])
    return { kind: 'verified', open: source.open }
  })
  expect(result).toMatchObject({
    kind: 'verified',
  })
  assert('open' in result)
  await expect(opened(result.open)).rejects.toThrow('Material staging failed')
  expect(fs.readByteRange).toHaveBeenCalledExactlyOnceWith(
    { targetKey: location },
    { offset: 0, length: 15 },
    signal,
  )
})

test('acquires a multi-window file through bounded native reads', async () => {
  const { caller, fs } = fixture()
  const size = 2 * 1024 * 1024 + 17
  fs.stat.mockResolvedValue({ ...file, size })
  fs.readByteRange.mockImplementation((_target, range) =>
    Promise.resolve(new Uint8Array(range.length).fill(range.offset === 0 ? 1 : 2)),
  )
  const acquired = await acquireConversationFile(location, caller)
  assert('chunks' in acquired)
  const copy = Buffer.concat(acquired.chunks)
  expect(copy.byteLength).toBe(size)
  expect(copy[0]).toBe(1)
  expect(copy.at(-1)).toBe(2)
  expect(fs.readByteRange.mock.calls.length).toBeGreaterThan(1)
})

/** @returns An owned staging directory whose cleanup can be observed independently. */
async function observeStaging() {
  const path = await mkdtemp(join(tmpdir(), 'dsh-learn-material-observed-'))
  const remove = vi.fn(() => rm(path, { recursive: true, force: true }))
  vi.mocked(mkdtempDisposable).mockResolvedValueOnce({
    path,
    remove,
    [Symbol.asyncDispose]: remove,
  })
  return { path, remove }
}

test('reports disk exhaustion without releasing bytes and retires private staging', async () => {
  const { caller } = fixture()
  const { remove } = await observeStaging()
  vi.mocked(open).mockImplementationOnce(async (...arguments_) => {
    const handle = await open(...arguments_)
    vi.spyOn(handle, 'writeFile').mockRejectedValueOnce(nativeError('ENOSPC'))
    return handle
  })
  const consume = vi.fn()
  await expect(withConversationFile(location, caller, consume)).resolves.toEqual({
    kind: 'write-failed',
    reason: 'disk-full',
  })
  expect(consume).not.toHaveBeenCalled()
  expect(remove).toHaveBeenCalledOnce()
})

test('does not silently replay a damaged staged copy and retires its directory', async () => {
  const { caller } = fixture()
  const { path, remove } = await observeStaging()
  const outcome = await withConversationFile(location, caller, async ({ source }) => {
    await truncate(join(path, 'source'), 0)
    return opened(source.open)
  })
  expect(outcome).toEqual({ kind: 'write-failed', reason: 'backend-error' })
  expect(remove).toHaveBeenCalledOnce()
})

test.each(['missing-agent', 'missing-fs', 'missing-directory', 'remote-call', 'remote-directory'])(
  'denies %s without reading content',
  async (kind) => {
    const { caller, fs, services, workingDirectory } = fixture()
    if (kind === 'missing-fs') delete services.fs
    if (kind === 'missing-directory') delete services.workingDirectory
    if (kind === 'remote-directory') workingDirectory.host.mockReturnValue('remote')
    const scopedCaller = {
      ...caller,
      agent: kind === 'missing-agent' ? undefined : caller.agent,
      host: kind === 'remote-call' ? 'remote' : undefined,
    }
    await expect(acquireConversationFile(location, scopedCaller)).resolves.toEqual(denied)
    expect(fs.readByteRange).not.toHaveBeenCalled()
  },
)

test.each(['', 'https://example.invalid/synthetic.txt', 'synthetic.txt:alternate'])(
  'denies a non-file location %j before native resolution',
  async (address) => {
    const { caller, fs } = fixture()
    await expect(acquireConversationFile(address, caller)).resolves.toEqual(denied)
    expect(fs.resolve).not.toHaveBeenCalled()
  },
)

test('rejects native containment failure before metadata or content', async () => {
  const { caller, fs } = fixture()
  fs.contains.mockReturnValue(false)
  await expect(acquireConversationFile('../outside.txt', caller)).resolves.toEqual(denied)
  expect(fs.stat).not.toHaveBeenCalled()
  expect(fs.readByteRange).not.toHaveBeenCalled()
})

test('denies a native target without a canonical absolute source location before content', async () => {
  const { caller, fs } = fixture()
  fs.processPath.mockReturnValue('relative/lesson.txt')
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.readByteRange).not.toHaveBeenCalled()
})

test('denies a failed directory proof even when the native cause says not-found', async () => {
  const { caller, fs, workingDirectory } = fixture()
  workingDirectory.ensure.mockRejectedValue(nativeError('FS_NOT_FOUND'))
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.resolve).not.toHaveBeenCalled()
})

test('does not resolve a root after the workspace changes following capture', async () => {
  const { caller, fs, workingDirectory } = fixture()
  workingDirectory.get.mockImplementationOnce(() => {
    queueMicrotask(() => {
      workingDirectory.get.mockReturnValue('other-conversation')
    })
    return cwd
  })
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.resolve).not.toHaveBeenCalled()
})

test('does not release staged bytes after the caller changes conversation', async () => {
  const { caller, fs } = fixture()
  fs.readByteRange.mockImplementation(() => {
    caller.agent.session = fixture().session
    return Promise.resolve(bytes)
  })
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
})

test('refuses workspace content when the directory becomes remote', async () => {
  const { caller, fs, workingDirectory } = fixture()
  workingDirectory.host.mockReturnValueOnce(undefined).mockReturnValue('remote')
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.readByteRange).not.toHaveBeenCalled()
})

test('propagates cancellation after a native read without handing off content', async () => {
  const { caller, fs } = fixture()
  const controller = new AbortController()
  const stopped = new Error('Stopped')
  fs.readByteRange.mockImplementation(() => {
    controller.abort(stopped)
    return Promise.resolve(bytes)
  })
  await expect(
    acquireConversationFile(location, { ...caller, signal: controller.signal }),
  ).rejects.toBe(stopped)
})

test.each<[Metadata | undefined, string]>([
  [undefined, 'not-found'],
  [{ type: 'directory', version: 'v1' }, 'not-a-file'],
  [{ type: 'file', version: '' }, 'access-denied'],
  [{ type: 'file', version: 'v1' }, 'access-denied'],
  [{ type: 'file', version: 'v1', size: 2.5 }, 'access-denied'],
  [{ type: 'file', version: 'v1', size: -1 }, 'access-denied'],
])('does not read unchecked metadata %j (%s)', async (metadata, reason) => {
  const { caller, fs } = fixture()
  fs.stat.mockResolvedValue(metadata)
  await expect(acquireConversationFile(location, caller)).resolves.toEqual({
    kind: 'material-unavailable',
    reason,
  })
  expect(fs.readByteRange).not.toHaveBeenCalled()
})

test.each([
  [new Error(attachmentPath), 'access-denied'],
  ['native unavailable', 'access-denied'],
])('fails closed without a usable native error code (%j)', async (error, reason) => {
  const { caller, fs } = fixture()
  fs.readByteRange.mockRejectedValue(error)
  await expect(acquireConversationFile(location, caller)).resolves.toEqual({
    kind: 'material-unavailable',
    reason,
  })
})

test.each([
  ['alias', 4, 'changed-while-reading'],
  ['workspace', 3, 'access-denied'],
] as const)('discards staged bytes when the %s retargets', async (_change, lookup, reason) => {
  const { caller, fs } = fixture()
  fs.resolve.mockImplementation((path) =>
    Promise.resolve({
      targetKey: fs.resolve.mock.calls.length === lookup ? 'changed' : path,
    }),
  )
  await expect(acquireConversationFile(location, caller)).resolves.toEqual({
    kind: 'material-unavailable',
    reason,
  })
  expect(fs.readByteRange).toHaveBeenCalledTimes(1)
})

test.each<Metadata | undefined>([undefined, { ...file, version: 'v2' }, { ...file, size: 16 }])(
  'discards staging when post-read metadata is %j',
  async (after) => {
    const { caller, fs } = fixture()
    fs.stat.mockResolvedValueOnce(file).mockResolvedValueOnce(after)
    await expect(acquireConversationFile(location, caller)).resolves.toEqual(changed)
  },
)

test('discards short reads without exposing partial bytes', async () => {
  const { caller, fs } = fixture()
  fs.readByteRange.mockResolvedValue(bytes.subarray(0, 3))
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(changed)
})

test('requires a content read even for an empty native file', async () => {
  const { caller, fs } = fixture()
  fs.stat.mockResolvedValue({ ...file, size: 0 })
  fs.readByteRange.mockRejectedValueOnce(nativeError('FS_PERMISSION_DENIED'))
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  fs.readByteRange.mockResolvedValue(new Uint8Array(0))
  await expect(acquireConversationFile(location, caller)).resolves.toMatchObject({
    kind: 'acquired',
    chunks: [],
  })
})

test.each([
  ['workspace selection', 0],
  ['root resolution', 0],
  ['file resolution', 0],
  ['initial metadata', 0],
  ['root revalidation', 1],
  ['final metadata', 1],
] as const)('denies a scope change during %s', async (phase, expectedReads) => {
  const { caller, fs, workingDirectory } = fixture()
  const leave = () => {
    workingDirectory.get.mockReturnValue('other-conversation')
  }
  const resolveWhileLeaving = (path: string) => {
    leave()
    return Promise.resolve({ targetKey: path })
  }
  const statWhileLeaving = () => {
    leave()
    return Promise.resolve(file)
  }
  if (phase === 'workspace selection') {
    workingDirectory.ensure.mockImplementationOnce(() => {
      leave()
      return Promise.resolve(cwd)
    })
  } else if (phase === 'root resolution') fs.resolve.mockImplementationOnce(resolveWhileLeaving)
  else if (phase === 'file resolution')
    fs.resolve.mockResolvedValueOnce({ targetKey: cwd }).mockImplementationOnce(resolveWhileLeaving)
  else if (phase === 'initial metadata') fs.stat.mockImplementationOnce(statWhileLeaving)
  else if (phase === 'root revalidation')
    fs.resolve
      .mockResolvedValueOnce({ targetKey: cwd })
      .mockResolvedValueOnce({ targetKey: location })
      .mockImplementationOnce(resolveWhileLeaving)
  else fs.stat.mockResolvedValueOnce(file).mockImplementationOnce(statWhileLeaving)
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.readByteRange).toHaveBeenCalledTimes(expectedReads)
})

test.each([
  ['FS_PERMISSION_DENIED', 'access-denied'],
  ['FS_NOT_FOUND', 'changed-while-reading'],
  ['FS_NOT_REGULAR_FILE', 'changed-while-reading'],
  ['FS_TOO_LARGE', 'changed-while-reading'],
  ['FS_STALE_VERSION', 'changed-while-reading'],
])('maps %s during copying without exposing the native error', async (code, reason) => {
  const { caller, fs } = fixture()
  fs.readByteRange.mockRejectedValue(nativeError(code))
  await expect(acquireConversationFile(location, caller)).resolves.toEqual({
    kind: 'material-unavailable',
    reason,
  })
})

test.each([
  ['FS_NOT_FOUND', 'not-found'],
  ['FS_NOT_REGULAR_FILE', 'not-a-file'],
])('maps a %s from the initial native metadata lookup', async (code, reason) => {
  const { caller, fs } = fixture()
  fs.stat.mockRejectedValue(nativeError(code))
  await expect(acquireConversationFile(location, caller)).resolves.toEqual({
    kind: 'material-unavailable',
    reason,
  })
})

test('reads only a file reference proved by the calling conversation', async () => {
  const { caller, attachments, session, services, fs } = fixture()
  services.attachments = attachments
  fs.contains.mockReturnValue(false)
  session.readEvents.mockResolvedValue([message])
  const result = await acquireConversationFile(attachmentPath, caller)
  expect(result).toMatchObject({
    kind: 'acquired',
    source: { kind: 'file', address: 'lesson.txt' },
  })
  assert('chunks' in result)
  expect(result.chunks.map((chunk) => new TextDecoder().decode(chunk)).join('')).toBe(
    'Original lesson',
  )
  expect(session.readEvents).toHaveBeenCalledExactlyOnceWith(3)
  expect(attachments.readFileStream).toHaveBeenCalledExactlyOnceWith(ref, signal)
  expect(fs.readByteRange).not.toHaveBeenCalled()
})

const untrustedHistory = [
  { kind: 'no reference', events: [] },
  {
    kind: 'another event kind',
    events: [{ type: 'step/start', data: { turn: 1, step: 1 }, time: 0, seq: message.seq }],
  },
  {
    kind: 'replaced surface',
    events: [
      { ...message, surfaceOp: { op: 'replace', startSeq: message.seq, endSeq: message.seq } },
    ],
  },
  { kind: 'derived message', events: [{ ...message, sourceEventSeqs: [message.seq] }] },
  {
    kind: 'nonhuman message',
    events: [{ ...message, data: { ...message.data, source: { kind: 'system-prompt' as const } } }],
  },
] satisfies { kind: string; events: Events }[]

test.each(untrustedHistory)('never uses $kind as attachment proof', async ({ events }) => {
  const { caller, attachments, session, services, fs } = fixture()
  services.attachments = attachments
  fs.contains.mockReturnValue(false)
  session.readEvents.mockResolvedValue(events)
  await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(denied)
  expect(attachments.readFileStream).not.toHaveBeenCalled()
  expect(fs.readByteRange).not.toHaveBeenCalled()
})

const addRequest = {
  kind: 'add',
  courseId: '00000000-0000-4000-8000-000000000001',
  addedBy: 'learner',
  purpose: 'basis',
} as const

// Failure changes prepared-source provenance, not native session history or the adapter's file proof.
test('uses only committed human text, and does not infer a local file from a mention', async () => {
  const { caller, session } = fixture()
  const chat = { ...addRequest, source: { kind: 'chat-text', text: 'My lesson' } } as const
  session.readEvents.mockResolvedValue(
    untrustedHistory.flatMap<Events[number]>(({ events }) => events),
  )
  expect(await learnerSupplied(chat, caller)).toBe(false)
  session.readEvents.mockRejectedValueOnce(new Error('Synthetic history unavailable'))
  expect(await learnerSupplied(chat, caller)).toBe(false)
  expect(await learnerSupplied({ ...addRequest, source: { kind: 'file' } }, caller)).toBe(false)
  expect(await learnerSupplied({ ...chat, source: { kind: 'chat-text', text: ' ' } }, caller)).toBe(
    false,
  )

  const link = 'https://owned.invalid/lesson'
  const mentioned: Message = {
    ...message,
    data: {
      ...message.data,
      content: [
        { type: 'file', attachment: ref },
        { type: 'text', text: `Read lesson.txt or ${link}` },
      ],
    },
  }
  session.readEvents.mockResolvedValue([mentioned])
  for (const kind of ['file', 'source-course'] as const) {
    expect(await learnerSupplied({ ...addRequest, source: { kind, location } }, caller)).toBe(false)
  }
  expect(
    await learnerSupplied(
      { ...chat, source: { kind: 'chat-text', text: 'Read lesson.txt' } },
      caller,
    ),
  ).toBe(false)
  expect(
    await learnerSupplied({ ...addRequest, source: { kind: 'link', location: link } }, caller),
  ).toBe(true)
  expect(
    await learnerSupplied(
      { ...addRequest, source: { kind: 'link', location: `${link}/other` } },
      caller,
    ),
  ).toBe(false)
})

// Failure changes the prepared format dispatch, not the existing Office parser bounds.
test('reports the Office input limit and unknown HTML encoding at the scoped preparation handoff', async () => {
  for (const [location, size, content, gap] of [
    [
      'oversized.docx',
      64 * 1_024 * 1_024 + 128,
      null,
      {
        reason: 'file-damaged',
        remedy: 'Документ превышает пределы чтения. Разделите его или передайте текст.',
      },
    ],
    ['unknown.html', 3, Uint8Array.of(0xff, 0xfe, 0x41), { reason: 'no-access' }],
  ] as const) {
    const { caller, fs } = fixture()
    fs.stat.mockResolvedValue({ ...file, size })
    fs.readByteRange.mockImplementation((_target, { offset, length }) =>
      Promise.resolve(content ? content.slice(offset, offset + length) : new Uint8Array(length)),
    )
    const prepare = prepareMaterialSource(
      { ...addRequest, source: { kind: 'file', location } },
      caller,
      vi.fn(),
    )
    const stage = vi.fn<Parameters<typeof prepare>[0]>().mockResolvedValue({ kind: 'staged' })
    expect(await prepare(stage, signal, location)).toEqual({ kind: 'staged' })
    expect(stage).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        extraction: {
          fragments: [],
          gaps: [expect.objectContaining(gap)],
        },
      }),
    )
  }
})

test('does not read an attachment that lacks a native execution-world mapping', async () => {
  const { caller, attachments, session, services, fs } = fixture()
  services.attachments = attachments
  fs.contains.mockReturnValue(false)
  attachments.fileHostPath.mockReturnValue(undefined)
  session.readEvents.mockResolvedValue([message])
  await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(denied)
  expect(attachments.readFileStream).not.toHaveBeenCalled()
})

test.each([
  ['ATTACHMENT_FILES_UNSUPPORTED', 'access-denied'],
  ['ATTACHMENT_NOT_FOUND', 'not-found'],
  ['ATTACHMENT_CORRUPT', 'changed-while-reading'],
])('discards staged attachment bytes when the native stream ends with %s', async (code, reason) => {
  const { caller, attachments, session, services, fs } = fixture()
  services.attachments = attachments
  session.readEvents.mockResolvedValue([message])
  attachments.readFileStream.mockImplementation(async function* () {
    yield await Promise.resolve(bytes)
    throw nativeError(code)
  })
  await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual({
    kind: 'material-unavailable',
    reason,
  })
  expect(fs.readByteRange).not.toHaveBeenCalled()
})

test.each([14, 16])('refuses an attachment with %i rather than 15 staged bytes', async (length) => {
  const { caller, attachments, session, services } = fixture()
  services.attachments = attachments
  session.readEvents.mockResolvedValue([message])
  attachments.readFileStream.mockImplementation(() => streamOf([new Uint8Array(length)]))
  await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(changed)
})

test.each([1, 2])(
  'does not release an attachment after its execution mapping changes (%i matches)',
  async (before) => {
    const { caller, attachments, session, services, fs } = fixture()
    services.attachments = attachments
    session.readEvents.mockResolvedValue([message])
    fs.processPathFromHostPath.mockImplementation(() =>
      fs.processPathFromHostPath.mock.calls.length <= before ? attachmentPath : undefined,
    )
    await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(changed)
    expect(attachments.readFileStream).toHaveBeenCalledTimes(before - 1)
  },
)

test.each([2, 3, 4])(
  'does not release or read an attachment under a changed scope at %i',
  async (at) => {
    const { caller, attachments, session, services, workingDirectory } = fixture()
    services.attachments = attachments
    session.readEvents.mockResolvedValue([message])
    workingDirectory.get.mockImplementation(() =>
      workingDirectory.get.mock.calls.length < at ? cwd : '',
    )
    await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(denied)
    expect(attachments.readFileStream).toHaveBeenCalledTimes(at === 4 ? 1 : 0)
  },
)

test('reads an owned workspace file through the installed native filesystem service', async ({
  skip,
  onTestFinished,
}) => {
  const install = process.env.DSH_INSTALL_DIR
  if (!install) return skip()
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-material-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const source = join(root, location)
  await writeFile(source, 'Native lesson fixture')
  const load = createRequire(join(install, 'package.json')).resolve
  const cordis = pathToFileURL(load('@deepseek-ai/cordis')).href
  const files = pathToFileURL(load('@deepseek-ai/dsh-fs-local')).href
  const { Context } = (await import(cordis)) as { Context: new () => Context }
  const { default: FileSystem } = (await import(files)) as {
    default: new (ctx: Context, config: { cwd: string }) => object
  }
  const ctx = new Context()
  const mount = ctx.plugin(FileSystem, { cwd: root })
  try {
    await mount
    const { caller, workingDirectory } = fixture()
    workingDirectory.ensure.mockResolvedValue(root)
    workingDirectory.get.mockReturnValue(root)
    const nativeFiles: unknown = ctx.get('fs')
    const agent = {
      session: caller.agent.session,
      ctx: {
        get: (name: 'fs' | 'workingDirectory' | 'attachments') =>
          name === 'fs' ? nativeFiles : caller.agent.ctx.get(name),
      },
    }
    const result = await withConversationFile(location, { agent, signal }, async (result) => {
      expect(result).toMatchObject({
        kind: 'acquired',
        source: { kind: 'file', address: 'lesson.txt', sourceLocation: await realpath(source) },
      })
      await writeFile(source, 'Overwritten after acquisition')
      return opened(result.source.open)
    })
    expect(result).toEqual([new TextEncoder().encode('Native lesson fixture')])
  } finally {
    await mount.dispose()
  }
})
