import { expect, test, vi } from 'vitest'

import { createCourseFileHandler as createHandler } from '../../../packages/learn/src/host/reading/http/course-file.ts'
import { projectCourseFileLink } from '../../../packages/learn/src/host/reading/model/file-link.ts'
import {
  createStepService,
  type ReadBlock,
} from '../../../packages/learn/src/host/reading/service/step.ts'
import {
  bindCourseFileAccess,
  fileAccessFailure,
} from '../../../packages/learn/src/host/reading/storage/course-file-access.ts'
import { courseFileError } from '../../../packages/learn/src/host/storage/course-file-errors.ts'
import {
  storageUnavailable,
  StoreError,
} from '../../../packages/learn/src/host/storage/store-error.ts'
import { publication } from '../../fixtures/storage/course-crash-profile.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const fileId = '54ce411e-ecca-46f2-8379-c502d6199f64'
const base = `http://learn.test/dsh-learn/files/${courseId}/${fileId}`
const owner = { principal: { kind: 'owner' } }
const forbidden = 403
const badRequest = 400
const notFound = 404
const ok = 200
const partial = 206
const notModified = 304
const rangeNotSatisfiable = 416
const unavailable = 503
const deleting = 410
const etag = `"${fileId}"`
const createCourseFileHandler = (access: Parameters<typeof createHandler>[0]) =>
  createHandler(access, fileAccessFailure)

const facts = {
  courseId,
  fileId,
  audience: 'browser',
  role: 'material-original',
  fileName: 'lesson.txt',
  mediaType: 'text/plain',
  byteSize: 10,
} as const
const materialUse = { kind: 'material-original', courseId, fileId, erased: false } as const
type Access = Awaited<ReturnType<Parameters<typeof createCourseFileHandler>[0]>>
type Ready = Extract<Access, { kind: 'ready' }>
type Active = Extract<ReturnType<Ready['readCourse']>, { kind: 'active' }>
type Candidate = NonNullable<ReturnType<Active['file']>>
type Opened = Awaited<ReturnType<Candidate['open']>>

/**
 * Keep declared metadata independent from the opened bytes, so a caller can simulate disagreeing
 * evidence. Expose prefix, range and disposal separately to observe the handler's admission order.
 * @param data - Actual bytes behind the opened descriptor substitute.
 * @param metadata - Overrides to the candidate facts seen before opening.
 * @returns The resource handler and separately observable file effects.
 */
function fixture(data = new TextEncoder().encode('0123456789'), metadata: Partial<Candidate> = {}) {
  const dispose = vi.fn<Opened['dispose']>().mockResolvedValue(undefined)
  const readPrefix = vi.fn<Opened['readPrefix']>((maxBytes) =>
    Promise.resolve(data.subarray(0, maxBytes)),
  )
  const stream = vi.fn<Opened['stream']>((selection) => {
    const offset = selection?.offset ?? 0
    const chunk = data.subarray(offset, offset + (selection?.length ?? data.length))
    return new ReadableStream({
      start(controller) {
        controller.enqueue(chunk)
        controller.close()
      },
    })
  })
  const opened = { byteSize: data.length, dispose, readPrefix, stream }
  const open = vi.fn<Candidate['open']>().mockResolvedValue(opened)
  const file: Candidate = { ...facts, use: materialUse, byteSize: data.length, ...metadata, open }
  const active = {
    kind: 'active',
    file: () => file,
    diagnostic: vi.fn<Active['diagnostic']>(() => false),
  } as const
  const access = vi
    .fn<() => Promise<Access>>()
    .mockResolvedValue({ kind: 'ready', readCourse: () => active })
  const handle = createCourseFileHandler(access)
  return {
    send: (init?: RequestInit, url = base) => handle(new Request(url, init), owner),
    handle,
    opened,
    open,
    dispose,
    readPrefix,
    stream,
    active,
    access,
  }
}

// A failure here changes range and validator selection for the owned byte port.
test.each([
  ['bytes=2-4', '234', 'bytes 2-4/10', 2, 3],
  ['bytes=7-', '789', 'bytes 7-9/10', 7, 3],
  ['bytes=-2', '89', 'bytes 8-9/10', 8, 2],
  ['bytes=8-20', '89', 'bytes 8-9/10', 8, 2],
  ['bytes=-20', '0123456789', 'bytes 0-9/10', 0, 10],
] as const)(
  'delivers exactly the selected bytes for %s',
  async (range, body, contentRange, offset, length) => {
    const { send, stream } = fixture()
    const response = await send({ headers: { Range: range, 'If-Range': etag } })
    expect(response.status).toBe(partial)
    expect(response.headers.get('Content-Range')).toBe(contentRange)
    expect(response.headers.get('Content-Length')).toBe(String(length))
    expect(response.headers.get('ETag')).toBe(etag)
    expect(stream).toHaveBeenCalledWith({ offset, length })
    await expect(response.text()).resolves.toBe(body)
  },
)

test.each([
  {},
  { Range: 'bytes=0-1,4-5' },
  { Range: 'bytes=4-5', 'If-Range': '"older-file"' },
  { Range: 'items=4-5' },
  { Range: 'bytes=-' },
])('uses a whole response when no applicable single range is requested (%j)', async (headers) => {
  const { send, stream } = fixture()
  const response = await send({ headers: new Headers(Object.entries(headers)) })
  expect(response.status).toBe(ok)
  expect(response.headers.get('Content-Range')).toBeNull()
  expect(response.headers.get('Content-Length')).toBe('10')
  expect(response.headers.get('Accept-Ranges')).toBe('bytes')
  expect(response.headers.get('Cache-Control')).toBe('private, no-cache')
  expect(response.headers.get('ETag')).toBe(etag)
  expect(stream).toHaveBeenCalledWith()
  await expect(response.text()).resolves.toBe('0123456789')
})

test('HEAD ignores Range and releases its opened file without streaming', async () => {
  const { send, stream, dispose } = fixture()
  const response = await send({ method: 'HEAD', headers: { Range: 'bytes=3-5' } })
  expect(response.status).toBe(ok)
  expect(response.headers.get('Content-Length')).toBe('10')
  expect(response.headers.get('Content-Range')).toBeNull()
  expect(response.body).toBeNull()
  expect(stream).not.toHaveBeenCalled()
  expect(dispose).toHaveBeenCalledOnce()
})

test('an exact validator returns 304 only after verifying access and placement', async () => {
  const { send, open, stream, dispose } = fixture()
  const response = await send({ headers: { Range: 'bytes=20-', 'If-None-Match': etag } })
  expect(open).toHaveBeenCalledOnce()
  expect(response.status).toBe(notModified)
  expect(response.headers.get('ETag')).toBe(etag)
  expect(response.headers.get('Content-Length')).toBeNull()
  expect(response.body).toBeNull()
  expect(stream).not.toHaveBeenCalled()
  expect(dispose).toHaveBeenCalledOnce()
})

test.each(['bytes=10-', 'bytes=-0', 'bytes=7-4'])(
  'returns a bodyless 416 for %s',
  async (range) => {
    const { send, stream, dispose } = fixture()
    const response = await send({ headers: { Range: range } })
    expect(response.status).toBe(rangeNotSatisfiable)
    expect(response.headers.get('Content-Range')).toBe('bytes */10')
    expect(response.headers.get('Accept-Ranges')).toBe('bytes')
    expect(response.body).toBeNull()
    expect(stream).not.toHaveBeenCalled()
    expect(dispose).toHaveBeenCalledOnce()
  },
)

test('an empty admitted file has no satisfiable byte range', async () => {
  const { send, stream } = fixture(new Uint8Array())
  const response = await send({ headers: { Range: 'bytes=0-' } })
  expect(response.status).toBe(rangeNotSatisfiable)
  expect(response.headers.get('Content-Range')).toBe('bytes */0')
  expect(response.body).toBeNull()
  expect(stream).not.toHaveBeenCalled()
})

const encoder = new TextEncoder()
const png = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10)
const svg = encoder.encode('<svg xmlns="http://www.w3.org/2000/svg"/>')
const slides = encoder.encode('<!doctype html><title>Geometry</title>')
const protection = "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'"

test.each([
  { data: png, type: 'application/octet-stream', expected: 'image/png', attachment: false },
  { data: svg, type: 'text/plain', expected: 'image/svg+xml', attachment: false },
  {
    data: encoder.encode('%PDF-1.7\n'),
    type: 'application/pdf',
    expected: 'application/pdf',
    attachment: true,
  },
  {
    data: encoder.encode('WEBVTT\n\n'),
    type: 'text/plain',
    expected: 'text/vtt',
    attachment: false,
  },
  {
    data: encoder.encode('radius,2\n'),
    type: 'text/csv',
    expected: 'text/plain',
    attachment: false,
  },
  {
    data: encoder.encode('def radius(): pass\n'),
    type: 'text/x-python',
    expected: 'text/plain',
    attachment: false,
  },
  { data: slides, type: 'text/html', expected: 'application/octet-stream', attachment: true },
  {
    data: Uint8Array.of(0, 1, 2),
    type: 'image/png',
    expected: 'application/octet-stream',
    attachment: true,
  },
])(
  'uses verified bytes and protects the $expected response',
  async ({ data, type, expected, attachment }) => {
    const { send, readPrefix } = fixture(data, { mediaType: type })
    const response = await send()
    expect(response.headers.get('Content-Type')).toBe(expected)
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(response.headers.get('Content-Security-Policy')).toBe(protection)
    const disposition = response.headers.get('Content-Disposition')
    if (attachment) expect(disposition).toContain('attachment;')
    else expect(disposition).toBeNull()
    expect(readPrefix).toHaveBeenCalledOnce()
    await expect(response.bytes()).resolves.toEqual(data)
  },
)

const isoPrefix = (brand: string, size = 16) =>
  Uint8Array.of(0, 0, 0, size, ...encoder.encode(`ftyp${brand}`), 0, 0, 0, 0)
const riffPrefix = (format: string) =>
  Uint8Array.of(...encoder.encode('RIFF'), 4, 0, 0, 0, ...encoder.encode(format))
const ebml = [0x1a, 0x45, 0xdf, 0xa3, 0x42, 0x82]
const mpegFrame = (flags: number, rates: number) => Uint8Array.of(0xff, flags, rates, 0)
const id3Prefix = (version: number) => Uint8Array.of(73, 68, 51, version, 0, 0, 0, 0, 0, 0)
function oggPrefix(packet: string, version = 0) {
  const data = new Uint8Array(28 + packet.length)
  data.set(encoder.encode('OggS'))
  data[4] = version
  data[26] = 1
  data[27] = packet.length
  data.set(encoder.encode(packet), 28)
  return data
}

// Normal format prefixes and unsupported or incomplete neighbors: only our sniff decision is tested.
test.each([
  ['JPEG', Uint8Array.of(0xff, 0xd8, 0xff), 'image/jpeg'],
  ['GIF', encoder.encode('GIF89a'), 'image/gif'],
  ['WebP', riffPrefix('WEBP'), 'image/webp'],
  ['Wave', riffPrefix('WAVE'), 'audio/wav'],
  ['other RIFF', riffPrefix('AVI '), 'application/octet-stream'],
  ['AVIF', isoPrefix('avif'), 'image/avif'],
  ['AVIF sequence', isoPrefix('avis'), 'image/avif'],
  [
    'compatible AVIF',
    Uint8Array.of(...isoPrefix('mif1', 20), ...encoder.encode('avif')),
    'image/avif',
  ],
  ['M4A', isoPrefix('M4A '), 'audio/mp4'],
  ['M4B', isoPrefix('M4B '), 'audio/mp4'],
  ['MP4', isoPrefix('mp42'), 'video/mp4'],
  ['unsupported ISO file', isoPrefix('mif1'), 'application/octet-stream'],
  ['incomplete ISO box', isoPrefix('mp42', 8), 'application/octet-stream'],
  ['WebM', Uint8Array.of(...ebml, 0x84, ...encoder.encode('webm')), 'video/webm'],
  [
    'Matroska',
    Uint8Array.of(...ebml, 0x88, ...encoder.encode('matroska')),
    'application/octet-stream',
  ],
  ['Ogg Opus', oggPrefix('OpusHead'), 'audio/ogg'],
  ['Ogg Vorbis', oggPrefix('\x01vorbis'), 'audio/ogg'],
  ['unsupported Ogg codec', oggPrefix('Speex   '), 'application/octet-stream'],
  ['unsupported Ogg version', oggPrefix('OpusHead', 1), 'application/octet-stream'],
  ['incomplete Ogg page', Uint8Array.of(79, 103, 103, 83, 0), 'application/octet-stream'],
  ['ID3 tagged audio', id3Prefix(3), 'audio/mpeg'],
  ['unknown older ID3 version', id3Prefix(1), 'application/octet-stream'],
  ['unknown newer ID3 version', id3Prefix(5), 'application/octet-stream'],
  ['MPEG audio frame', mpegFrame(0xfb, 0x90), 'audio/mpeg'],
  ['unsupported MPEG version', mpegFrame(0xeb, 0x90), 'application/octet-stream'],
  ['unspecified MPEG bitrate', mpegFrame(0xfb, 0), 'application/octet-stream'],
  ['unsupported MPEG bitrate', mpegFrame(0xfb, 0xf0), 'application/octet-stream'],
  ['unsupported MPEG sample rate', mpegFrame(0xfb, 0x9c), 'application/octet-stream'],
  ['unclassified UTF-8', encoder.encode('Geometry notes'), 'application/octet-stream'],
] as const)('selects a closed MIME for %s', async (_label, data, expected) => {
  const { send } = fixture(data, { mediaType: 'application/octet-stream' })
  const response = await send({ method: 'HEAD' })
  expect(response.headers.get('Content-Type')).toBe(expected)
  expect(response.headers.get('Content-Security-Policy')).toBe(protection)
})

test('serves an owned structured image through the ordinary step-media role', async () => {
  const use = { kind: 'structured-image', courseId, fileId } as const
  const { send } = fixture(png, { role: 'step-media', mediaType: 'application/octet-stream', use })
  const response = await send()
  expect(response.status).toBe(ok)
  expect(response.headers.get('Content-Type')).toBe('image/png')
  expect(response.headers.get('Content-Security-Policy')).toBe(protection)
  await expect(response.bytes()).resolves.toEqual(png)
  expect(projectCourseFileLink({ ...facts, role: 'step-media', use }, true)?.fileId).toBe(fileId)
})

test('explicit download uses a localized basename and an independent ASCII fallback', async () => {
  const { send } = fixture(png, { fileName: 'examples\\Учёба%: обзор.png ' })
  const response = await send({ method: 'HEAD' }, `${base}?download=1`)
  expect(response.headers.get('Content-Type')).toBe('image/png')
  expect(response.headers.get('Content-Disposition')).toBe(
    'attachment; filename="_______ _____.png"; filename*=UTF-8\'\'%D0%A3%D1%87%D1%91%D0%B1%D0%B0%25_%20%D0%BE%D0%B1%D0%B7%D0%BE%D1%80.png',
  )
})

test('projects only approved link fields from verified metadata', () => {
  const file = {
    ...facts,
    use: materialUse,
    relativePath: 'stored/lesson.txt',
    checksum: 'fixture-only',
    fileName: 'notes/lesson.txt',
  }
  const url = `/dsh-learn/files/${courseId}/${fileId}`
  expect(projectCourseFileLink(file, true)).toStrictEqual({
    fileId,
    fileName: 'lesson.txt',
    mediaType: 'text/plain',
    byteSize: 10,
    url,
    downloadable: true,
  })
  expect(projectCourseFileLink({ ...file, audience: 'server' }, true)).toBeNull()
  expect(projectCourseFileLink({ ...file, role: 'step-media', use: undefined }, true)).toBeNull()
})

test.each([
  ['.pdf', 'file.pdf'],
  ['...', 'file'],
])('supplies a safe default for an empty basename %s', (fileName, expected) => {
  expect(projectCourseFileLink({ ...facts, use: materialUse, fileName }, true)?.fileName).toBe(
    expected,
  )
})

test.each(['dataset', 'answer'] as const)(
  'links an ordinary browser %s without material or image evidence',
  (role) => {
    expect(projectCourseFileLink({ ...facts, role }, true)?.fileId).toBe(fileId)
  },
)

// Failures here change the trusted download/open boundary in reading/http/course-file.ts.
test('diagnostic gating precedes a conditional response except for the course icon', async () => {
  const source = fixture()
  source.active.diagnostic.mockReturnValue(true)
  const response = await source.send({ headers: { 'If-None-Match': etag } })
  expect(response.status).toBe(forbidden)
  await expect(response.json()).resolves.toMatchObject({
    error: { code: 'dsh-learn/diagnostic-required', details: { courseId } },
  })
  expect(source.open).not.toHaveBeenCalled()
  const icon = fixture(png, { role: 'icon' })
  icon.active.diagnostic.mockReturnValue(true)
  const allowed = await icon.send({ headers: { 'If-None-Match': etag } })
  expect(allowed.status).toBe(notModified)
  expect(icon.active.diagnostic).not.toHaveBeenCalled()
})

test('HEAD returns safe product metadata and no error body', async () => {
  const { send, access } = fixture()
  access.mockResolvedValue({
    kind: 'ready',
    readCourse: () => ({ kind: 'course-deleting', cleanupFailed: true }),
  })
  const response = await send()
  expect(response.status).toBe(deleting)
  await expect(response.json()).resolves.toMatchObject({
    error: {
      code: 'dsh-learn/course-deleting',
      details: { courseId, lastFailure: 'При очистке курса произошёл сбой.' },
    },
  })
  const head = await send({ method: 'HEAD' })
  expect(head.status).toBe(deleting)
  expect(head.body).toBeNull()
  expect(head.headers.get('Content-Security-Policy')).toBe(protection)
})

test.each(['missing', 'altered', 'unreadable'] as const)(
  'reports an admitted file with %s placement as unavailable',
  async (reason) => {
    const { send, open } = fixture()
    open.mockRejectedValue(courseFileError(fileId, reason))
    const response = await send({ headers: { 'If-None-Match': etag } })
    expect(response.status).toBe(unavailable)
    expect(response.headers.has('ETag')).toBe(false)
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'file', id: fileId, reason },
      },
    })
  },
)

test('refuses verified length disagreement before conditional reuse', async () => {
  const { send, dispose, readPrefix } = fixture(png, { byteSize: 2 })
  const response = await send({ headers: { 'If-None-Match': etag } })
  expect(response.status).toBe(unavailable)
  await expect(response.json()).resolves.toMatchObject({
    error: { details: { entity: 'file', id: fileId, reason: 'altered' } },
  })
  expect(readPrefix).not.toHaveBeenCalled()
  expect(dispose).toHaveBeenCalledOnce()
})

test('cleans up a pre-body prefix failure and maps only typed product details', async () => {
  const { send, readPrefix, stream, dispose } = fixture()
  readPrefix.mockRejectedValue(courseFileError(fileId, 'unreadable'))
  const response = await send()
  expect(response.status).toBe(unavailable)
  await expect(response.json()).resolves.toMatchObject({
    error: { details: { entity: 'file', id: fileId, reason: 'unreadable' } },
  })
  expect(stream).not.toHaveBeenCalled()
  expect(dispose).toHaveBeenCalledOnce()
})

test('preserves the request abort while probing and disposes without starting a body', async () => {
  const { handle, open, readPrefix, stream, dispose } = fixture()
  const client = new AbortController()
  const request = new Request(base, { signal: client.signal })
  const reason = new Error('test disconnect')
  readPrefix.mockImplementation(() => {
    client.abort(reason)
    return Promise.resolve(png)
  })
  await expect(handle(request, owner)).rejects.toBe(reason)
  expect(open).toHaveBeenCalledWith(request.signal)
  expect(stream).not.toHaveBeenCalled()
  expect(dispose).toHaveBeenCalledOnce()
})

test('hands the request signal and response body to the verified read owner', async () => {
  const { handle, open, opened, stream, dispose } = fixture()
  const client = new AbortController()
  const request = new Request(base, { signal: client.signal })
  const reason = new Error('test disconnect')
  const aborted = vi.fn()
  open.mockImplementation((signal) => {
    signal.addEventListener('abort', aborted, { once: true })
    return Promise.resolve(opened)
  })
  const cancel = vi.fn()
  stream.mockReturnValue(new ReadableStream({ cancel }))
  const response = await handle(request, owner)
  client.abort(reason)
  await response.body?.cancel(reason)
  expect(response.status).toBe(ok)
  expect(open).toHaveBeenCalledWith(request.signal)
  expect(aborted).toHaveBeenCalledOnce()
  expect(cancel).toHaveBeenCalledWith(reason)
  expect(dispose).not.toHaveBeenCalled()
})

test('a failure after response bytes terminates that body without substituting a JSON error', async () => {
  const { send, stream } = fixture()
  const fault = courseFileError(fileId, 'unreadable')
  let first = true
  stream.mockReturnValue(
    new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (first) {
            first = false
            controller.enqueue(Uint8Array.of(48))
          } else controller.error(fault)
        },
      },
      { highWaterMark: 0 },
    ),
  )
  const response = await send()
  expect(response.status).toBe(ok)
  const reader = response.body?.getReader()
  if (!reader) throw new Error('Expected the verified body')
  await expect(reader.read()).resolves.toStrictEqual({ value: Uint8Array.of(48), done: false })
  await expect(reader.read()).rejects.toBe(fault)
})

test('maps an unavailable profile and typed backend read failure without exposing diagnostics', async () => {
  const { send, access } = fixture()
  access.mockResolvedValueOnce({ kind: 'storage-unavailable', reason: 'not-open' })
  access.mockRejectedValueOnce(storageUnavailable('read-failed', 'Fixture storage read detail'))
  for (const reason of ['not-open', 'read-failed']) {
    const response = await send()
    expect(response.status).toBe(unavailable)
    await expect(response.json()).resolves.toStrictEqual({
      error: {
        code: 'dsh-learn/storage-unavailable',
        message: 'Хранилище курсов недоступно.',
        details: { reason },
      },
    })
  }
})

test.each(['GET', 'HEAD'] as const)(
  'reports shutdown before handing off %s headers',
  async (method) => {
    const { access, active, dispose, send, stream } = fixture()
    const opening = new AbortController()
    const cancel = vi.fn()
    access.mockResolvedValue({ kind: 'ready', opening: opening.signal, readCourse: () => active })
    stream.mockImplementation(() => {
      queueMicrotask(() => {
        opening.abort()
      })
      return new ReadableStream({ cancel })
    })
    if (method === 'HEAD')
      dispose.mockImplementation(() => {
        opening.abort()
        return Promise.resolve()
      })
    const response = await send({ method })
    expect(response.status).toBe(unavailable)
    if (method === 'GET') {
      expect(cancel).toHaveBeenCalledOnce()
      await expect(response.json()).resolves.toMatchObject({
        error: { code: 'dsh-learn/storage-unavailable', details: { reason: 'not-open' } },
      })
    } else {
      expect(response.body).toBeNull()
      expect(dispose).toHaveBeenCalledOnce()
    }
  },
)

const { plan, createdAt, preferences } = publication('Fixture', 'Unused text', 0)
const activeRecord = {
  courseId,
  title: 'Geometry',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'active',
  currentPlanVersion: 1,
  currentCompositions: [],
  preferences,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: plan.rules,
  changeNumber: 1,
  createdAt,
  creationKey: 'fixture-course',
  deletion: null,
}
const fileRecord = {
  ...facts,
  relativePath: 'stored/lesson.txt',
  checksum: `sha256:${'a'.repeat(64)}`,
  createdAt,
}

/**
 * Swap the raw file record without reopening the handler to test changes in storage authority.
 * @param courses - Raw authority row read for the fixture course.
 * @param files - Initial metadata row, which can later be replaced in the same store view.
 * @param diagnostics - Rows visible to the binder while proving ownership.
 * @param readUse - Override the use that makes the file eligible for this read.
 * @returns The bound handler, read effects and an in-place metadata replacement control.
 */
function binding(
  courses: unknown,
  files: unknown,
  diagnostics: Iterable<[string, unknown]> = [],
  readUse: Parameters<typeof bindCourseFileAccess>[4] = () => materialUse,
) {
  const { open, opened, dispose, stream } = fixture()
  const directory = { path: 'fixture-directory', verify: vi.fn() }
  const report = vi.fn()
  let fileRecord = files
  const table = vi.fn<Parameters<typeof bindCourseFileAccess>[0]['table']>((name) => ({
    get: (key) => {
      if (name === 'courses' && key === courseId) return courses
      if (name === 'course_files' && key === `${courseId}/${fileId}`) return fileRecord
    },
    entries: () => (name === 'diagnostics' ? diagnostics : []),
  }))
  const ready = bindCourseFileAccess(
    { table },
    report,
    directory,
    (file, signal) => {
      expect(file).toMatchObject({ fileId, courseId })
      return open(signal)
    },
    readUse,
  )
  const handle = createCourseFileHandler(() => Promise.resolve(ready))
  return {
    send: (init?: RequestInit) => handle(new Request(base, init), owner),
    table,
    open,
    report,
    directory,
    ready,
    opened,
    dispose,
    stream,
    replaceFileRecord(replacement: unknown) {
      fileRecord = replacement
    },
  }
}

// Failures here change the native record-to-access projection, not the native store.
test('binds exact readable records and the same profile proof only when opening bytes', async () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const file = { v: 1, owner: courseId, data: fileRecord }
  const { send, directory, open, table } = binding(row, file)
  const response = await send()
  expect(response.status).toBe(ok)
  await expect(response.text()).resolves.toBe('0123456789')
  expect(directory.verify).toHaveBeenCalledOnce()
  expect(open).toHaveBeenCalledOnce()
  expect(table).not.toHaveBeenCalledWith('diagnostics')
})

// Failure changes the owned image metadata projection or the step's local image state.
test('preserves readable step material when an image has no verifiable link', async () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const imageFile = {
    v: 1,
    owner: courseId,
    data: { ...fileRecord, role: 'step-media', fileName: 'lesson.png', mediaType: 'image/png' },
  }
  const readUse = vi.fn<NonNullable<Parameters<typeof bindCourseFileAccess>[4]>>()
  const files = binding(row, undefined, [], readUse)
  const { open, send, table } = files
  const image = {
    kind: 'image',
    blockId: 'diagram',
    fileId,
    altText: 'A map showing the route',
    caption: 'Figure one',
    modelSupplement: false,
    sources: [
      {
        materialId: fileId,
        materialVersion: 1,
        resultNumber: null,
        locator: { kind: 'whole', label: 'Whole text', start: null, end: null },
        fragmentKind: 'verbatim',
      },
    ],
  } satisfies Extract<ReadBlock, { kind: 'image' }>
  const service = createStepService({
    read: () =>
      Promise.resolve({
        kind: 'snapshot',
        authority: { courseId, changeNumber: 1 },
        courseTitle: 'Map reading',
        stepVersion: 1,
        presentationRevision: 0,
        current: undefined,
        studied: null,
        blocks: [
          {
            kind: 'text',
            blockId: 'text',
            markdown: 'Full readable material',
            modelSupplement: false,
            sources: [],
          },
          image,
          { ...image, blockId: 'omitted', fileId: null, sources: [] },
        ],
      }),
    projectSource: () => 'Route notes',
    projectFile: (courseId, fileId) => files.ready.projectImage(courseId, fileId),
  })
  const read = () => service.getStep({ courseId, stepId: fileId })
  for (const record of [undefined, { ...imageFile, data: {} }, imageFile]) {
    files.replaceFileRecord(record)
    const outcome = await read()
    expect(outcome).toMatchObject({
      kind: 'step',
      step: {
        blocks: [
          { blockId: 'text', markdown: 'Full readable material' },
          {
            blockId: 'diagram',
            file: null,
            fileUnavailable: true,
            altText: 'A map showing the route',
            caption: 'Figure one',
            sources: ['Route notes'],
          },
          { blockId: 'omitted', file: null },
        ],
      },
    })
    if (outcome.kind !== 'step') throw new Error('Expected readable material')
    expect(outcome.step.blocks[2]).not.toHaveProperty('fileUnavailable')
  }
  expect(open).not.toHaveBeenCalled()

  readUse.mockReturnValue({ kind: 'structured-image', courseId, fileId })
  await expect(read()).resolves.toMatchObject({
    kind: 'step',
    step: {
      blocks: [
        expect.any(Object),
        {
          file: {
            fileId,
            url: '/dsh-learn/files/93e371c6-5518-4d58-bf62-3b3667e2a41f/54ce411e-ecca-46f2-8379-c502d6199f64',
            fileName: 'lesson.png',
            mediaType: 'image/png',
            byteSize: 10,
            downloadable: false,
          },
        },
        { file: null },
      ],
    },
  })
  expect(open).not.toHaveBeenCalled()
  open.mockRejectedValueOnce(courseFileError(fileId, 'missing'))
  const bytes = await send()
  expect(bytes.status).toBe(unavailable)
  await expect(bytes.json()).resolves.toMatchObject({
    error: {
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'file', id: fileId, reason: 'missing' },
    },
  })

  table.mockImplementationOnce(() => {
    throw new Error('Store read failed')
  })
  await expect(read()).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
  })
  const unexpected = new Error('Image proof failed unexpectedly')
  readUse.mockImplementationOnce(() => {
    throw unexpected
  })
  await expect(read()).rejects.toBe(unexpected)
})

test('does not request owning-use evidence for server-only file records', async () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const file = { v: 1, owner: courseId, data: { ...fileRecord, audience: 'server' } }
  const readUse = vi.fn<NonNullable<Parameters<typeof bindCourseFileAccess>[4]>>()
  const { send, open } = binding(row, file, [], readUse)
  const response = await send()
  expect(response.status).toBe(notFound)
  expect(readUse).not.toHaveBeenCalled()
  expect(open).not.toHaveBeenCalled()
})

test.each(['material-original', 'material-result'] as const)(
  'withholds a retained %s at the first erased record, even with its former link',
  async (role) => {
    const row = { v: 1, owner: courseId, data: activeRecord }
    const metadata = { ...fileRecord, role }
    const file = { v: 1, owner: courseId, data: metadata }
    let erased = false
    const readUse = vi.fn<NonNullable<Parameters<typeof bindCourseFileAccess>[4]>>(() => ({
      kind: role,
      courseId,
      fileId,
      erased,
    }))
    const { send, open } = binding(row, file, [], readUse)
    const formerLink = projectCourseFileLink(
      { ...metadata, use: { ...materialUse, kind: role } },
      true,
    )
    expect(formerLink?.url).toBe(`/dsh-learn/files/${courseId}/${fileId}`)
    const first = await send()
    expect(first.status).toBe(ok)
    await expect(first.text()).resolves.toBe('0123456789')
    expect(readUse).toHaveBeenCalledWith({ courseId, fileId, role })

    erased = true
    expect(
      projectCourseFileLink({ ...metadata, use: { ...materialUse, kind: role, erased } }, true),
    ).toBeNull()
    const response = await send({ headers: { 'If-None-Match': etag } })
    expect(response.status).toBe(notFound)
    expect(response.headers.has('ETag')).toBe(false)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'dsh-learn/entity-not-found', details: { entity: 'file', id: fileId } },
    })
    expect(open).toHaveBeenCalledOnce()
  },
)

test.each(['open', 'prefix'] as const)(
  'closes a selected file when the erasure arrives during %s',
  async (during) => {
    const row = { v: 1, owner: courseId, data: activeRecord }
    const file = { v: 1, owner: courseId, data: fileRecord }
    let erased = false
    const { send, open, opened, dispose, stream } = binding(row, file, [], () => ({
      ...materialUse,
      erased,
    }))
    if (during === 'open')
      open.mockImplementationOnce(() => {
        erased = true
        return Promise.resolve(opened)
      })
    else
      opened.readPrefix.mockImplementationOnce(() => {
        erased = true
        return Promise.resolve(Buffer.from('0123456789'))
      })
    const response = await send()
    expect(response.status).toBe(notFound)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'dsh-learn/entity-not-found' },
    })
    expect(dispose).toHaveBeenCalledOnce()
    expect(stream).not.toHaveBeenCalled()
  },
)

// Failure changes the owned HTTP body guard, not the supplied metadata or byte readers.
test.each([
  ['material-original', 'between'],
  ['material-result', 'during'],
] as const)('stops a %s body when material is erased %s pulls', async (role, timing) => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const file = { v: 1, owner: courseId, data: { ...fileRecord, role } }
  let erased = false
  const { send, stream } = binding(row, file, [], () => ({ ...materialUse, kind: role, erased }))
  const entered = Promise.withResolvers<undefined>()
  const finish = Promise.withResolvers<undefined>()
  const cancel = vi.fn()
  let pulls = 0
  stream.mockReturnValue(
    new ReadableStream<Uint8Array>(
      {
        async pull(controller) {
          pulls++
          if (pulls === 1) {
            controller.enqueue(Uint8Array.of(48))
            return
          }
          entered.resolve(undefined)
          await finish.promise
          controller.enqueue(Uint8Array.of(49))
        },
        cancel,
      },
      { highWaterMark: 0 },
    ),
  )
  const response = await send()
  expect(response.status).toBe(ok)
  const reader = response.body?.getReader()
  if (!reader) throw new Error('Expected the verified body')
  expect(pulls).toBe(0)
  await expect(reader.read()).resolves.toStrictEqual({ value: Uint8Array.of(48), done: false })
  expect(pulls).toBe(1)
  if (timing === 'between') erased = true
  const pending = reader.read()
  if (timing === 'during') {
    await entered.promise
    erased = true
  }
  finish.resolve(undefined)
  await expect(pending).rejects.toThrow('Course file use ended')
  expect(pulls).toBe(timing === 'between' ? 1 : 2)
  expect(cancel).toHaveBeenCalledOnce()
})

test('cancels the selected material read without checking proof after cancellation', async () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const file = { v: 1, owner: courseId, data: fileRecord }
  const readUse = vi.fn(() => materialUse)
  const { send, stream } = binding(row, file, [], readUse)
  const entered = Promise.withResolvers<undefined>()
  const finish = Promise.withResolvers<undefined>()
  const cancel = vi.fn()
  stream.mockReturnValue(
    new ReadableStream<Uint8Array>(
      {
        pull() {
          entered.resolve(undefined)
          return finish.promise
        },
        cancel,
      },
      { highWaterMark: 0 },
    ),
  )
  const response = await send()
  const reader = response.body?.getReader()
  if (!reader) throw new Error('Expected the verified body')
  const pending = reader.read()
  await entered.promise
  readUse.mockClear()
  await reader.cancel('viewer closed')
  finish.resolve(undefined)
  await expect(pending).resolves.toEqual({ done: true, value: undefined })
  expect(cancel).toHaveBeenCalledWith('viewer closed')
  expect(readUse).not.toHaveBeenCalled()
})

test('links a structured image only with scoped evidence and does not open its bytes', () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const file = {
    v: 1,
    owner: courseId,
    data: { ...fileRecord, role: 'step-media', mediaType: 'image/png' },
  }
  const scoped = binding(row, file, [], () => ({ courseId, fileId, kind: 'structured-image' }))
  expect(scoped.ready.projectImage(courseId, fileId)).toStrictEqual({
    fileId,
    url: `/dsh-learn/files/${courseId}/${fileId}`,
    fileName: 'lesson.txt',
    mediaType: 'image/png',
    byteSize: 10,
    downloadable: false,
  })
  const wrongRole = binding(row, { ...file, data: fileRecord })
  const noProof = binding(row, file)
  const absent = binding(row, undefined)
  for (const candidate of [wrongRole, noProof, absent]) {
    expect(candidate.ready.projectImage(courseId, fileId)).toBeNull()
    expect(candidate.open).not.toHaveBeenCalled()
  }
  expect(scoped.open).not.toHaveBeenCalled()
})

test('only projects a saved copy when its original proof and checksum still hold', async () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const metadata = {
    ...fileRecord,
    checksum: 'sha256:84d89877f0d4041efb6bf91a16f0248f2fd573e6af05c19f96bedb9f882f7882',
  }
  const file = { v: 1, owner: courseId, data: metadata }
  const signal = new AbortController().signal
  const safe = binding(row, file)
  await expect(safe.ready.readCopy(courseId, fileId, signal)).resolves.toStrictEqual({
    kind: 'verified',
    file: {
      fileId,
      url: `/dsh-learn/files/${courseId}/${fileId}`,
      fileName: 'lesson.txt',
      mediaType: 'text/plain',
      byteSize: 10,
      downloadable: true,
    },
  })
  const altered = binding(row, { ...file, data: fileRecord })
  await expect(altered.ready.readCopy(courseId, fileId, signal)).resolves.toEqual({
    kind: 'altered',
    fileName: 'lesson.txt',
  })
  const absent = binding(row, undefined)
  await expect(absent.ready.readCopy(courseId, fileId, signal)).resolves.toEqual({
    kind: 'missing',
    fileName: null,
  })
  const erased = binding(row, file, [], () => ({ ...materialUse, erased: true }))
  await expect(erased.ready.readCopy(courseId, fileId, signal)).resolves.toEqual({
    kind: 'unreadable',
    fileName: null,
  })
  expect(erased.open).not.toHaveBeenCalled()
  const changedUse = vi
    .fn(() => ({ ...materialUse, erased: true }))
    .mockReturnValueOnce(materialUse)
  const lateErasure = binding(row, file, [], changedUse)
  await expect(lateErasure.ready.readCopy(courseId, fileId, signal)).resolves.toEqual({
    kind: 'missing',
    fileName: null,
  })
  const removed = binding(row, file)
  removed.dispose.mockImplementationOnce(() => {
    removed.replaceFileRecord(undefined)
    return Promise.resolve()
  })
  await expect(removed.ready.readCopy(courseId, fileId, signal)).resolves.toEqual({
    kind: 'missing',
    fileName: null,
  })

  for (const kind of ['missing', 'unreadable'] as const) {
    const lost = binding(row, file)
    lost.open.mockRejectedValue(courseFileError(fileId, kind))
    await expect(lost.ready.readCopy(courseId, fileId, signal)).resolves.toEqual({
      kind,
      fileName: 'lesson.txt',
    })
  }
  const unavailable = binding(row, file)
  const failure = storageUnavailable('read-failed', 'Fixture read failed')
  unavailable.open.mockRejectedValue(failure)
  await expect(unavailable.ready.readCopy(courseId, fileId, signal)).rejects.toBe(failure)
})

test('stops at a missing or unreadable course without consulting file records', async () => {
  const absent = binding(undefined, undefined)
  const missing = await absent.send()
  expect(missing.status).toBe(notFound)
  await expect(missing.json()).resolves.toMatchObject({
    error: { code: 'dsh-learn/course-not-found', details: { courseId } },
  })
  const newer = binding({ v: 99, owner: courseId, data: activeRecord }, undefined)
  const unusable = await newer.send()
  expect(unusable.status).toBe(unavailable)
  await expect(unusable.json()).resolves.toMatchObject({
    error: { details: { entity: 'course', id: courseId, reason: 'record-newer' } },
  })
  expect(newer.report).toHaveBeenCalledWith({
    table: 'courses',
    key: courseId,
    problem: 'newer-version',
  })
  expect(newer.table).not.toHaveBeenCalledWith('course_files')
  expect(absent.table).not.toHaveBeenCalledWith('course_files')
})

test('rejects a draft before looking up file facts', async () => {
  const draft = {
    ...activeRecord,
    state: 'draft',
    currentPlanVersion: null,
    preferences: null,
    rules: null,
  }
  const { send, table } = binding({ v: 1, owner: courseId, data: draft }, undefined)
  const response = await send()
  expect(response.status).toBe(notFound)
  await expect(response.json()).resolves.toMatchObject({
    error: { code: 'dsh-learn/course-not-found', details: { courseId } },
  })
  expect(table).not.toHaveBeenCalledWith('course_files')
})

test('uses the installed course diagnostic facts only after file ownership', async () => {
  const data = {
    ...activeRecord,
    origin: {
      kind: 'package',
      packageTitle: 'Geometry',
      package: {
        packageId: fileId,
        sourceCourseId: courseId,
        packageVersion: 1,
        checksum: fileRecord.checksum,
      },
    },
  }
  const row = { v: 1, owner: courseId, data }
  const file = { v: 1, owner: courseId, data: fileRecord }
  const matched = binding(row, file)
  const response = await matched.send()
  expect(response.status).toBe(forbidden)
  await expect(response.json()).resolves.toMatchObject({
    error: { code: 'dsh-learn/diagnostic-required', details: { courseId } },
  })
  expect(matched.table).toHaveBeenCalledWith('diagnostics')
  expect(matched.open).not.toHaveBeenCalled()
  const damaged = binding(row, file, [[fileId, { v: 1, owner: courseId, data: null }]])
  const unreadable = await damaged.send()
  expect(unreadable.status).toBe(unavailable)
  await expect(unreadable.json()).resolves.toMatchObject({
    error: {
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'course', id: courseId, reason: 'record-damaged' },
    },
  })
  expect(damaged.open).not.toHaveBeenCalled()
  const absent = binding(row, undefined)
  expect((await absent.send()).status).toBe(notFound)
  expect(absent.table).not.toHaveBeenCalledWith('diagnostics')
})

test('keeps damaged file metadata out of the verified byte owner', async () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const { send, open } = binding(row, { v: 1, owner: courseId, data: null })
  const response = await send()
  expect(response.status).toBe(unavailable)
  await expect(response.json()).resolves.toMatchObject({
    error: {
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'file', id: fileId, reason: 'unreadable' },
    },
  })
  expect(open).not.toHaveBeenCalled()
})

test('marks a deleting course with no cleanup failure without inspecting file records', async () => {
  const data = {
    ...activeRecord,
    state: 'deleting',
    deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
  }
  const { send, table } = binding({ v: 1, owner: courseId, data }, undefined)
  const response = await send()
  expect(response.status).toBe(deleting)
  await expect(response.json()).resolves.toMatchObject({
    error: {
      code: 'dsh-learn/course-deleting',
      details: { courseId, lastFailure: null },
    },
  })
  expect(table).not.toHaveBeenCalledWith('course_files')
})

test.each([
  new Error('Unclassified fixture failure'),
  new StoreError({ kind: 'write-failed', reason: 'backend-error' }, 'Unrelated fixture outcome'),
])('does not project unrelated failures onto the public file response', async (failure) => {
  const { send, access } = fixture()
  access.mockRejectedValue(failure)
  await expect(send()).rejects.toBe(failure)
})

test('reports unavailable bytes if the retained profile placement no longer verifies', async () => {
  const row = { v: 1, owner: courseId, data: activeRecord }
  const file = { v: 1, owner: courseId, data: fileRecord }
  const { send, directory, open } = binding(row, file)
  directory.verify.mockImplementation(() => {
    throw new Error('Fixture directory changed')
  })
  const response = await send()
  expect(response.status).toBe(unavailable)
  await expect(response.json()).resolves.toMatchObject({
    error: { details: { entity: 'file', id: fileId, reason: 'unreadable' } },
  })
  expect(open).not.toHaveBeenCalled()
})

test.each([
  ['http://learn.test/other-resource', ['courseId', 'fileId'], 'format'],
  [`http://learn.test/dsh-learn/files/${courseId}/${fileId.toUpperCase()}`, ['fileId'], 'format'],
  [`${base}/extra`, ['path'], 'format'],
  [`${base}?download=1&download=1`, ['download'], 'duplicate'],
  [`${base}?preview=1`, ['query'], 'unknown-value'],
] as const)(
  'rejects invalid route and query shape before storage: %s',
  async (url, paths, reason) => {
    const { send, access } = fixture()
    const response = await send(undefined, url)
    expect(response.status).toBe(badRequest)
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'dsh-learn/invalid-input',
        message: 'Проверьте адрес файла.',
        details: { issues: paths.map((path) => ({ path, reason, limit: null })) },
      },
    })
    expect(access).not.toHaveBeenCalled()
  },
)

const deniedCandidates = [
  undefined,
  { ...facts, courseId: '4fea4735-a429-4d6a-9c39-c39a6f72a7bd' },
  { ...facts, fileId: '4fea4735-a429-4d6a-9c39-c39a6f72a7bd' },
  { ...facts, audience: 'server' },
  { ...facts, role: 'step-media' },
  { ...facts, use: undefined },
  { ...facts, use: { ...materialUse, fileId: '4fea4735-a429-4d6a-9c39-c39a6f72a7bd' } },
  { ...facts, use: { ...materialUse, courseId: '4fea4735-a429-4d6a-9c39-c39a6f72a7bd' } },
] as const

// A failure here changes file selection in reading/service/course-file.ts.
test.each([
  ...deniedCandidates.map((candidate, index) => ({ candidate, index, method: 'GET' as const })),
  {
    candidate: {
      ...facts,
      byteSize: png.length,
      role: 'step-media',
      mediaType: 'image/png',
      use: undefined,
    },
    index: deniedCandidates.length,
    method: 'HEAD',
  },
] as const)(
  'masks missing, foreign and excluded file facts alike ($method $index)',
  async ({ candidate, method }) => {
    const open = vi.fn<() => never>()
    const diagnostic = vi.fn<() => boolean>()
    const handle = createCourseFileHandler(() =>
      Promise.resolve({
        kind: 'ready',
        readCourse: () => ({
          kind: 'active',
          diagnostic,
          file: () => candidate && { ...candidate, open },
        }),
      }),
    )
    const request = new Request(
      base,
      method === 'HEAD' ? { method } : { method, headers: { 'If-None-Match': `"${fileId}"` } },
    )
    const response = await handle(request, owner)
    expect(response.status).toBe(notFound)
    if (method === 'HEAD') {
      expect(response.headers.get('Content-Security-Policy')).toBe(protection)
      expect(response.body).toBeNull()
    } else {
      await expect(response.json()).resolves.toStrictEqual({
        error: {
          code: 'dsh-learn/entity-not-found',
          message: 'Файл не найден.',
          details: { entity: 'file', id: fileId },
        },
      })
    }
    expect(diagnostic).not.toHaveBeenCalled()
    expect(open).not.toHaveBeenCalled()
  },
)

// A failure here changes the admission order in reading/http/course-file.ts.
test('requires the admitted owner before validating the file address or consulting the store', async () => {
  const access = vi.fn<Parameters<typeof createCourseFileHandler>[0]>().mockResolvedValue({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  const handle = createCourseFileHandler(access)
  const request = new Request(`${base}?download=2`)
  const denied = await handle(request, { principal: { kind: 'member' } })
  expect(denied.status).toBe(forbidden)
  expect(denied.body).toBeNull()
  const invalid = await handle(request, owner)
  expect(invalid.status).toBe(badRequest)
  await expect(invalid.json()).resolves.toMatchObject({
    error: {
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'download', reason: 'unknown-value', limit: null }] },
    },
  })
  expect(access).not.toHaveBeenCalled()
})
