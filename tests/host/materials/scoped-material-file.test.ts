import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import { acquireConversationFile } from '../../../packages/learn/src/host/materials/tools/scoped-material-file.ts'
import type { Context } from '../../integration/fixtures/native-store.ts'

const cwd = join('fixture', 'conversation')
const location = 'lesson.txt'
const bytes = new TextEncoder().encode('Original lesson')
const file = { type: 'file', version: 'v1', size: bytes.length } as const
const signal = new AbortController().signal
const attachmentPath = resolve('fixture', 'objects', 'object.bin')
const denied = { kind: 'material-unavailable', reason: 'access-denied' }
const changed = { kind: 'material-unavailable', reason: 'changed-while-reading' }

type Agent = NonNullable<Parameters<typeof acquireConversationFile>[1]['agent']>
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
    readBytes: vi.fn(() => Promise.resolve(bytes.slice())),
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

async function opened(result: Awaited<ReturnType<typeof acquireConversationFile>>) {
  assert(result.kind === 'acquired')
  assert(result.source.kind === 'file')
  assert(result.source.open)
  const chunks: Uint8Array[] = []
  for await (const chunk of result.source.open()) chunks.push(chunk)
  return chunks
}

test('hands off the checked byte copy without reopening the workspace file', async () => {
  const { caller, fs } = fixture()
  const result = await acquireConversationFile(join(cwd, location), caller)
  expect(result).toMatchObject({
    kind: 'acquired',
    source: { kind: 'file', address: 'lesson.txt', mediaType: null },
  })
  fs.readBytes.mockRejectedValue(new Error('Original is no longer available'))
  const [delivered] = await opened(result)
  delivered?.fill(0)
  expect(await opened(result)).toEqual([new TextEncoder().encode('Original lesson')])
  expect(fs.readBytes).toHaveBeenCalledExactlyOnceWith(
    { targetKey: join(cwd, location) },
    signal,
    15,
  )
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
    expect(fs.readBytes).not.toHaveBeenCalled()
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
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test('denies a failed directory proof even when the native cause says not-found', async () => {
  const { caller, fs, workingDirectory } = fixture()
  workingDirectory.ensure.mockRejectedValue(nativeError('FS_NOT_FOUND'))
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.resolve).not.toHaveBeenCalled()
})

test('does not release staged bytes after the caller changes conversation', async () => {
  const { caller, fs } = fixture()
  fs.readBytes.mockImplementation(() => {
    caller.agent.session = fixture().session
    return Promise.resolve(bytes)
  })
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
})

test('refuses workspace content when the directory becomes remote', async () => {
  const { caller, fs, workingDirectory } = fixture()
  workingDirectory.host.mockReturnValueOnce(undefined).mockReturnValue('remote')
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test('propagates cancellation after a native read without handing off content', async () => {
  const { caller, fs } = fixture()
  const controller = new AbortController()
  const stopped = new Error('Stopped')
  fs.readBytes.mockImplementation(() => {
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
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test.each([
  [new Error(attachmentPath), 'access-denied'],
  ['native unavailable', 'access-denied'],
])('fails closed without a usable native error code (%j)', async (error, reason) => {
  const { caller, fs } = fixture()
  fs.readBytes.mockRejectedValue(error)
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
  expect(fs.readBytes).toHaveBeenCalledTimes(1)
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
  fs.readBytes.mockResolvedValue(bytes.subarray(0, 3))
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(changed)
})

test.each([1, 2, 3, 4, 5])('denies a scope change at checkpoint %i', async (checkpoint) => {
  const { caller, fs, workingDirectory } = fixture()
  workingDirectory.get.mockImplementation(() =>
    workingDirectory.get.mock.calls.length < checkpoint ? cwd : 'other-conversation',
  )
  await expect(acquireConversationFile(location, caller)).resolves.toEqual(denied)
  expect(fs.readBytes).toHaveBeenCalledTimes(checkpoint < 4 ? 0 : 1)
})

test.each([
  ['FS_PERMISSION_DENIED', 'access-denied'],
  ['FS_NOT_FOUND', 'changed-while-reading'],
  ['FS_NOT_REGULAR_FILE', 'changed-while-reading'],
  ['FS_TOO_LARGE', 'changed-while-reading'],
  ['FS_STALE_VERSION', 'changed-while-reading'],
])('maps %s during copying without exposing the native error', async (code, reason) => {
  const { caller, fs } = fixture()
  fs.readBytes.mockRejectedValue(nativeError(code))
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
  expect((await opened(result)).map((chunk) => new TextDecoder().decode(chunk)).join('')).toBe(
    'Original lesson',
  )
  expect(session.readEvents).toHaveBeenCalledExactlyOnceWith(3)
  expect(attachments.readFileStream).toHaveBeenCalledExactlyOnceWith(ref, signal)
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test.each([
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
] satisfies { kind: string; events: Events }[])(
  'never uses $kind as attachment proof',
  async ({ events }) => {
    const { caller, attachments, session, services, fs } = fixture()
    services.attachments = attachments
    fs.contains.mockReturnValue(false)
    session.readEvents.mockResolvedValue(events)
    await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(denied)
    expect(attachments.readFileStream).not.toHaveBeenCalled()
    expect(fs.readBytes).not.toHaveBeenCalled()
  },
)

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
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test.each([14, 16])('refuses an attachment with %i rather than 15 staged bytes', async (length) => {
  const { caller, attachments, session, services } = fixture()
  services.attachments = attachments
  session.readEvents.mockResolvedValue([message])
  attachments.readFileStream.mockImplementation(() => streamOf([new Uint8Array(length)]))
  await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(changed)
})

test('does not release an attachment after its execution mapping changes', async () => {
  const { caller, attachments, session, services, fs } = fixture()
  services.attachments = attachments
  session.readEvents.mockResolvedValue([message])
  fs.processPathFromHostPath.mockReturnValueOnce(attachmentPath).mockReturnValueOnce(undefined)
  await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(changed)
})

test.each([2, 3])(
  'does not release or read an attachment under a changed scope at %i',
  async (at) => {
    const { caller, attachments, session, services, workingDirectory } = fixture()
    services.attachments = attachments
    session.readEvents.mockResolvedValue([message])
    workingDirectory.get.mockImplementation(() =>
      workingDirectory.get.mock.calls.length < at ? cwd : '',
    )
    await expect(acquireConversationFile(attachmentPath, caller)).resolves.toEqual(denied)
    expect(attachments.readFileStream).toHaveBeenCalledTimes(at - 2)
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
    const result = await acquireConversationFile(source, { agent, signal })
    expect(result).toMatchObject({
      kind: 'acquired',
      source: { kind: 'file', address: 'lesson.txt' },
    })
    await writeFile(source, 'Overwritten after acquisition')
    expect(await opened(result)).toEqual([new TextEncoder().encode('Native lesson fixture')])
  } finally {
    await mount.dispose()
  }
})
