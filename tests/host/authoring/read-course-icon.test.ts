import { crc32 } from 'node:zlib'

import { expect, test, vi } from 'vitest'

import { readCourseIcon } from '../../../packages/learn/src/host/authoring/tools/read-course-icon.ts'

const address = 'icon.png'
const cwd = '/fixture'
const agent = { session: 'own-conversation' }
const signal = new AbortController().signal
const png = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c631091d3f80f0001fe015a43b50ea20000000049454e44ae426082',
  'hex',
)
const jpegStart = Buffer.from('ffd8', 'hex')
const jpegEnd = Buffer.from('ffd9', 'hex')
const baselineFrame = Buffer.from('ffc0000b080001000101011100', 'hex')
const baselineScan = Buffer.from('ffda0008010100003f003f', 'hex')
const twoComponentFrame = Buffer.from('ffc0000e080001000102011100021100', 'hex')
const secondComponentScan = Buffer.from('ffda0008010200003f003f', 'hex')
const singleCode = Buffer.from(`01${'00'.repeat(16)}`, 'hex')
const baselineHuffman = Buffer.concat([
  Buffer.from('ffc4002600', 'hex'),
  singleCode,
  Buffer.of(0x10),
  singleCode,
])
const quantization = Buffer.concat([Buffer.from('ffdb004300', 'hex'), Buffer.alloc(64, 1)])
const wideQuantization = Buffer.from(`ffdb008310${'0001'.repeat(64)}`, 'hex')
const twoTables = Buffer.concat([
  Buffer.from('ffdb008400', 'hex'),
  Buffer.alloc(64, 1),
  Buffer.of(1),
  Buffer.alloc(64, 2),
])
// Self-contained 1×1 grayscale: DQT 0, Huffman DC/AC 0, zero DC and end of block.
const jpeg = Buffer.concat([
  jpegStart,
  quantization,
  baselineFrame,
  baselineHuffman,
  baselineScan,
  jpegEnd,
])
// Lossless Huffman frame: predictor 1, difference zero, only a DC Huffman table.
const losslessJpeg = Buffer.concat([
  jpegStart,
  Buffer.from('ffc3000b080001000101011100ffc4001400', 'hex'),
  singleCode,
  Buffer.from('ffda00080101000100007f', 'hex'),
  jpegEnd,
])
const losslessAtPrecision = (precision: number) =>
  Buffer.concat([losslessJpeg.subarray(0, 6), Buffer.of(precision), losslessJpeg.subarray(7)])
const dctJpeg = (frame: Buffer, scan: Buffer, ...tables: Buffer[]) =>
  Buffer.concat([jpegStart, frame, ...tables, baselineHuffman, scan, jpegEnd])
// 1×1 lossless: no transforms or cache, five single-symbol prefix codes.
const webp = Buffer.from('5249464614000000574542505650384c080000002f00000010888808', 'hex')
const vp8 = Buffer.from(
  '52494646220000005745425056503820160000003001009d012a010001000ec0fe25a400037000000000',
  'hex',
)
const animatedWebp = Buffer.concat([
  Buffer.from('524946464c00000057454250', 'hex'),
  Buffer.from('565038580a00000012000000000000000000', 'hex'),
  Buffer.from('414e494d06000000000000000000', 'hex'),
  Buffer.from('414e4d462000000000000000000000000000000064000000', 'hex'),
  webp.subarray(12),
])
const fixturePngChunk = (name: string, data: Uint8Array) => {
  const chunk = Buffer.concat([Buffer.alloc(4), Buffer.from(name), data, Buffer.alloc(4)])
  chunk.writeUInt32BE(data.length)
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), chunk.length - 4)
  return chunk
}
const pngSignature = png.subarray(0, 8)
const pngHeader = png.subarray(8, 33)
const pngIdat = png.subarray(33, -12)
const pngIend = png.subarray(-12)
const pngText = fixturePngChunk('tEXt', Buffer.from('Comment\0Synthetic'))
const indexedIhdr = fixturePngChunk('IHDR', Buffer.from('00000001000000010803000000', 'hex'))
const palette = fixturePngChunk('PLTE', Buffer.of(0, 0, 0))
const indexedIdat = fixturePngChunk('IDAT', Buffer.from('789c6360000000020001', 'hex'))
const fixtureWebp = (...chunks: Buffer[]) => {
  const riff = Buffer.concat([Buffer.from('RIFF0000WEBP'), ...chunks])
  riff.writeUInt32LE(riff.length - 8, 4)
  return riff
}
const stillHeader = Buffer.from('565038580a00000010000000000000000000', 'hex')
const jpegWith = (replacement: string) =>
  Buffer.concat([jpeg.subarray(0, -3), Buffer.from(replacement, 'hex')])
const file = { type: 'file', version: 'v1', size: jpeg.byteLength } as const
const nativeRead = readCourseIcon<typeof agent, { targetKey: string }>
type Services = Parameters<typeof nativeRead>[0]

function fixture() {
  const fs = {
    resolve: vi.fn<NonNullable<Services['fs']>['resolve']>((path) =>
      Promise.resolve({ targetKey: path }),
    ),
    contains: vi.fn(() => true),
    stat: vi.fn<NonNullable<Services['fs']>['stat']>(() => Promise.resolve(file)),
    readBytes: vi.fn<NonNullable<Services['fs']>['readBytes']>(() => Promise.resolve(jpeg)),
  }
  const workingDirectory = {
    ensure: vi.fn(() => Promise.resolve(cwd)),
    get: vi.fn(() => cwd),
    host: vi.fn<NonNullable<Services['workingDirectory']>['host']>(() => undefined),
  }
  const services = { workingDirectory, fs }
  return {
    services,
    fs,
    workingDirectory,
    read: () => nativeRead(services, agent, address, signal),
  }
}

const unavailable = (reason: string) => ({ kind: 'material-unavailable', address, reason })
const invalid = (reason: string, limit: number | null) => ({
  kind: 'invalid-input',
  issues: [{ path: 'request.iconPath', reason, limit }],
})

test('requires a calling agent and both native services', async () => {
  const { services, fs, workingDirectory } = fixture()
  await expect(nativeRead(services, undefined, address, signal)).resolves.toEqual(
    unavailable('access-denied'),
  )
  await expect(
    nativeRead({ fs: undefined, workingDirectory }, agent, address, signal),
  ).resolves.toEqual(unavailable('access-denied'))
  await expect(
    nativeRead({ fs, workingDirectory: undefined }, agent, address, signal),
  ).resolves.toEqual(unavailable('access-denied'))
  expect(fs.resolve).not.toHaveBeenCalled()
})

test('denies a remote selection and an out-of-scope canonical target before reading', async () => {
  const { workingDirectory, fs, read } = fixture()
  workingDirectory.host.mockReturnValueOnce({ id: 'remote-fixture' })
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(workingDirectory.ensure).not.toHaveBeenCalled()
  fs.contains.mockReturnValueOnce(false)
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(workingDirectory.ensure).toHaveBeenCalledExactlyOnceWith(agent, signal)
  expect(fs.resolve).toHaveBeenCalledWith(address, { cwd, signal })
  expect(fs.stat).not.toHaveBeenCalled()
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test.each([
  [undefined, unavailable('not-found')],
  [{ ...file, type: 'directory' }, unavailable('not-a-file')],
  [{ ...file, version: '' }, unavailable('changed-while-reading')],
  [{ ...file, size: 1_048_577 }, invalid('too-large', 1_048_576)],
] as const)('rejects unusable native metadata %j without reading', async (metadata, expected) => {
  const { fs, read } = fixture()
  fs.stat.mockResolvedValueOnce(metadata)
  await expect(read()).resolves.toEqual(expected)
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test.each([
  ['FS_NOT_FOUND', unavailable('not-found')],
  ['FS_NOT_REGULAR_FILE', unavailable('not-a-file')],
  ['FS_PERMISSION_DENIED', unavailable('access-denied')],
  ['FS_SANDBOX_DENIED', unavailable('access-denied')],
  ['FS_STALE_VERSION', unavailable('changed-while-reading')],
  ['FS_TOO_LARGE', invalid('too-large', 1_048_576)],
  ['FS_IO_ERROR', unavailable('unreachable')],
  [undefined, unavailable('unreachable')],
] as const)(
  'classifies native read rejection %s without returning backend details',
  async (code, expected) => {
    const { fs, read } = fixture()
    fs.readBytes.mockRejectedValueOnce(
      Object.assign(new Error('private backend details'), { code }),
    )
    await expect(read()).resolves.toEqual(expected)
  },
)

test('checks target identity as well as native versions', async () => {
  const { fs, read } = fixture()
  fs.resolve
    .mockResolvedValueOnce({ targetKey: cwd })
    .mockResolvedValueOnce({ targetKey: address })
    .mockResolvedValueOnce({ targetKey: 'out-of-scope-alias' })
  await expect(read()).resolves.toEqual(unavailable('changed-while-reading'))
  expect(fs.stat).toHaveBeenCalledExactlyOnceWith({ targetKey: address }, signal)
})

test('does not expose an unclassified thrown value from a backend', async () => {
  const { fs, read } = fixture()
  fs.readBytes.mockRejectedValueOnce('foreign-backend diagnostic')
  await expect(read()).resolves.toEqual(unavailable('unreachable'))
})

test.each([undefined, { ...file, type: 'other' }, { ...file, version: 'v2' }] as const)(
  'discards bytes when the authorizing version is no longer available (%j)',
  async (metadata) => {
    const { fs, read } = fixture()
    fs.stat.mockResolvedValueOnce(file).mockResolvedValueOnce(metadata)
    await expect(read()).resolves.toEqual(unavailable('changed-while-reading'))
  },
)

test('refuses bytes if workspace scope changes before confirmation', async () => {
  const { fs, workingDirectory, read } = fixture()
  workingDirectory.host.mockReturnValueOnce(undefined).mockReturnValueOnce({ id: 'remote-fixture' })
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(fs.readBytes).not.toHaveBeenCalled()
  workingDirectory.get.mockReturnValueOnce(cwd).mockReturnValueOnce('other-scope')
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(fs.readBytes).toHaveBeenCalledTimes(1)
})

test('passes an inclusive native byte cap and detects the image from bytes, not its name', async () => {
  const { fs, read } = fixture()
  fs.stat.mockResolvedValueOnce({ type: 'file', version: 'v1' })
  await expect(read()).resolves.toEqual({ format: 'jpeg', bytes: jpeg })
  expect(fs.readBytes).toHaveBeenCalledExactlyOnceWith({ targetKey: address }, signal, 1_048_576)
  fs.readBytes.mockResolvedValueOnce(new Uint8Array(1_048_577))
  await expect(read()).resolves.toEqual(invalid('too-large', 1_048_576))
})

test.each([
  ['png', png],
  ['png', Buffer.concat([pngSignature, indexedIhdr, pngText, palette, indexedIdat, pngIend])],
  [
    'png',
    Buffer.concat([
      pngSignature,
      pngHeader,
      fixturePngChunk('IDAT', pngIdat.subarray(8, 9)),
      fixturePngChunk('IDAT', pngIdat.subarray(9, -4)),
      fixturePngChunk('IDAT', Buffer.alloc(0)),
      pngText,
      pngIend,
    ]),
  ],
  ['jpeg', jpeg],
  [
    'jpeg',
    dctJpeg(twoComponentFrame, Buffer.concat([baselineScan, secondComponentScan]), quantization),
  ],
  ['jpeg', losslessJpeg],
  ['jpeg', losslessAtPrecision(2)],
  ['jpeg', losslessAtPrecision(16)],
  ['jpeg', dctJpeg(Buffer.from('ffc0000b080001000101011101', 'hex'), baselineScan, twoTables)],
  [
    'jpeg',
    dctJpeg(Buffer.from('ffc1000b0c0001000101011100', 'hex'), baselineScan, wideQuantization),
  ],
  [
    'jpeg',
    dctJpeg(
      Buffer.from('ffc2000b080001000101011100', 'hex'),
      Buffer.from('ffda00080101000000007fffda0008010100013f007f', 'hex'),
      quantization,
    ),
  ],
  ['webp', webp],
  ['webp', vp8],
  ['webp', fixtureWebp(stillHeader, webp.subarray(12))],
  ['webp', animatedWebp],
  ['webp', fixtureWebp(animatedWebp.subarray(12), Buffer.from('4a554e4b00000000', 'hex'))],
] as const)(
  'accepts a complete synthetic %s icon regardless of the path suffix',
  async (format, bytes) => {
    const { fs, read } = fixture()
    fs.readBytes.mockResolvedValueOnce(bytes)
    await expect(read()).resolves.toEqual({ format, bytes })
  },
)

test.each([
  ['signature-only PNG', png.subarray(0, 8)],
  ['PNG without image data', Buffer.concat([png.subarray(0, 33), png.subarray(-12)])],
  ['PNG without IEND', png.subarray(0, -12)],
  ['PNG with a truncated IEND', png.subarray(0, -1)],
  [
    'PNG with a damaged header checksum',
    Buffer.concat([png.subarray(0, 32), Buffer.of(0), png.subarray(33)]),
  ],
  ['JPEG without a frame', Uint8Array.of(0xff, 0xd8, 0xff, 0xd9)],
  ['JPEG with no scan payload', Uint8Array.from([...jpeg.subarray(0, -3), 0xff, 0xd9])],
  ['JPEG without EOI', jpeg.subarray(0, -2)],
  ['JPEG with a truncated segment', Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 0, 1, 0xff, 0xd9)],
  ['WebP with no image chunk', Buffer.from('524946460400000057454250', 'hex')],
  ['WebP with wrong RIFF length', webp.subarray(0, -1)],
  [
    'WebP with a truncated chunk',
    Buffer.concat([webp.subarray(0, 16), Buffer.of(9), webp.subarray(17)]),
  ],
  [
    'WebP with an invalid lossless header',
    Buffer.concat([webp.subarray(0, 20), Buffer.of(0), webp.subarray(21)]),
  ],
  [
    'PNG with header in the wrong position',
    Buffer.concat([pngSignature, pngText, pngHeader, pngIdat, pngIend]),
  ],
  [
    'PNG with short IHDR',
    Buffer.concat([pngSignature, fixturePngChunk('IHDR', Buffer.of(0)), pngIend]),
  ],
  [
    'PNG with invalid IHDR dimensions',
    Buffer.concat([
      pngSignature,
      fixturePngChunk('IHDR', Buffer.from('00000000000000010806000000', 'hex')),
      pngIdat,
      pngIend,
    ]),
  ],
  ['PNG with truncated IDAT', png.subarray(0, 47)],
  [
    'PNG with indexed image data but no palette',
    Buffer.concat([pngSignature, indexedIhdr, indexedIdat, pngIend]),
  ],
  [
    'PNG with malformed palette',
    Buffer.concat([
      pngSignature,
      indexedIhdr,
      fixturePngChunk('PLTE', Buffer.alloc(2)),
      indexedIdat,
      pngIend,
    ]),
  ],
  [
    'PNG with duplicate palette',
    Buffer.concat([pngSignature, indexedIhdr, palette, palette, indexedIdat, pngIend]),
  ],
  [
    'PNG with nonconsecutive data chunks',
    Buffer.concat([pngSignature, pngHeader, pngIdat, pngText, pngIdat, pngIend]),
  ],
  [
    'PNG with an unexpected critical chunk after data',
    Buffer.concat([pngSignature, pngHeader, pngIdat, pngHeader, pngIend]),
  ],
  [
    'PNG with nonempty IEND',
    Buffer.concat([png.subarray(0, -12), fixturePngChunk('IEND', Buffer.of(1))]),
  ],
  ['PNG with trailing bytes after IEND', Buffer.concat([png, Buffer.of(0)])],
  ['JPEG with a malformed frame', Buffer.from('ffd8ffc00002ffd9', 'hex')],
  [
    'baseline JPEG with two-bit sample precision',
    dctJpeg(Buffer.from('ffc0000b020001000101011100', 'hex'), baselineScan, quantization),
  ],
  [
    'baseline JPEG with twelve-bit sample precision',
    dctJpeg(Buffer.from('ffc0000b0c0001000101011100', 'hex'), baselineScan, quantization),
  ],
  [
    'progressive JPEG with sixteen-bit sample precision',
    dctJpeg(
      Buffer.from('ffc2000b100001000101011100', 'hex'),
      Buffer.from('ffda00080101000000007fffda0008010100013f007f', 'hex'),
      quantization,
    ),
  ],
  ['lossless JPEG with one-bit sample precision', losslessAtPrecision(1)],
  ['lossless JPEG with seventeen-bit sample precision', losslessAtPrecision(17)],
  [
    'JPEG ending before all frame components are scanned',
    dctJpeg(twoComponentFrame, baselineScan, quantization),
  ],
  [
    'JPEG starting a new frame before all prior components are scanned',
    dctJpeg(
      twoComponentFrame,
      Buffer.concat([baselineScan, baselineFrame, baselineScan]),
      quantization,
    ),
  ],
  [
    'JPEG counting scans from a previous frame as current component data',
    dctJpeg(
      baselineFrame,
      Buffer.concat([baselineScan, twoComponentFrame, secondComponentScan]),
      quantization,
    ),
  ],
  [
    'JPEG with a scan component absent from its frame',
    dctJpeg(baselineFrame, Buffer.from('ffda0008010200003f003f', 'hex'), quantization),
  ],
  [
    'JPEG with a duplicate frame component',
    dctJpeg(Buffer.from('ffc0000e080001000102011100011100', 'hex'), baselineScan, quantization),
  ],
  [
    'JPEG with a duplicate component in one scan',
    dctJpeg(
      Buffer.from('ffc0000e080001000102011100021100', 'hex'),
      Buffer.from('ffda000a0201000100003f000f', 'hex'),
      quantization,
    ),
  ],
  ['baseline JPEG with no quantization definition', dctJpeg(baselineFrame, baselineScan)],
  [
    'JPEG with only an unrelated quantization table',
    dctJpeg(
      baselineFrame,
      baselineScan,
      Buffer.concat([Buffer.from('ffdb004301', 'hex'), Buffer.alloc(64, 1)]),
    ),
  ],
  [
    'JPEG with a quantization table defined too late',
    Buffer.concat([jpegStart, baselineFrame, baselineHuffman, baselineScan, quantization, jpegEnd]),
  ],
  [
    'JPEG with no entries in a quantization segment',
    dctJpeg(baselineFrame, baselineScan, Buffer.from('ffdb0002', 'hex')),
  ],
  [
    'JPEG with a reserved quantization precision',
    dctJpeg(
      baselineFrame,
      baselineScan,
      Buffer.concat([Buffer.from('ffdb004320', 'hex'), Buffer.alloc(64, 1)]),
    ),
  ],
  [
    'JPEG with an invalid quantization table identifier',
    dctJpeg(
      Buffer.from('ffc0000b080001000101011104', 'hex'),
      baselineScan,
      Buffer.concat([Buffer.from('ffdb004304', 'hex'), Buffer.alloc(64, 1)]),
    ),
  ],
  [
    'JPEG with a truncated quantization definition',
    dctJpeg(
      baselineFrame,
      baselineScan,
      Buffer.concat([Buffer.from('ffdb004310', 'hex'), Buffer.alloc(64, 1)]),
    ),
  ],
  [
    'JPEG with a zero quantization coefficient',
    dctJpeg(
      baselineFrame,
      baselineScan,
      Buffer.concat([Buffer.from('ffdb004300', 'hex'), Buffer.alloc(64)]),
    ),
  ],
  [
    'baseline JPEG referring to a wide quantization table',
    dctJpeg(baselineFrame, baselineScan, wideQuantization),
  ],
  ['JPEG with a scan before its frame', Buffer.concat([jpeg.subarray(0, 2), jpeg.subarray(-13)])],
  [
    'JPEG with a scan missing its components',
    Buffer.concat([jpeg.subarray(0, -13), Buffer.from('ffda0002', 'hex')]),
  ],
  ['JPEG with unmarked data before the scan', Buffer.from('ffd800ffd9', 'hex')],
  ['JPEG with a partial segment marker', Buffer.from('ffd8ff', 'hex')],
  ['JPEG with a stuffed scan byte but no EOI', jpegWith('ffff00')],
  ['JPEG with a restart marker but no EOI', jpegWith('3fffd0')],
  ['JPEG with a partial marker in the scan', jpegWith('3fff')],
  [
    'WebP with nonzero RIFF padding',
    fixtureWebp(webp.subarray(12), Buffer.from('4a554e4b010000000001', 'hex')),
  ],
  [
    'WebP with malformed extended header',
    fixtureWebp(Buffer.from('56503858080000000000000000000000', 'hex'), webp.subarray(12)),
  ],
  ['WebP with a short lossy image chunk', fixtureWebp(Buffer.from('56503820020000000000', 'hex'))],
  [
    'WebP with an animation in the still container',
    fixtureWebp(webp.subarray(12), animatedWebp.subarray(30, 44)),
  ],
  [
    'WebP with lossy data instead of an animation frame',
    fixtureWebp(animatedWebp.subarray(12, 44), vp8.subarray(12)),
  ],
  [
    'WebP with duplicate animation control',
    fixtureWebp(animatedWebp.subarray(12, 44), animatedWebp.subarray(30)),
  ],
  [
    'WebP with a control but no valid animation frame',
    fixtureWebp(animatedWebp.subarray(12, 44), Buffer.from('414e4d4600000000', 'hex')),
  ],
  ['WebP with a checked extension but no image', fixtureWebp(stillHeader)],
  ['unsupported RIFF data', new TextEncoder().encode('RIFF0000TEXT')],
] as const)('rejects %s as format before it can become an icon copy', async (_label, bytes) => {
  const { fs, read } = fixture()
  fs.readBytes.mockResolvedValueOnce(bytes)
  await expect(read()).resolves.toEqual(invalid('format', null))
})

test('accepts a supported icon at exactly the inclusive size limit', async () => {
  const bytes = Buffer.alloc(1_048_576)
  webp.copy(bytes)
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('JUNK', webp.length)
  bytes.writeUInt32LE(bytes.length - webp.length - 8, webp.length + 4)
  const { fs, read } = fixture()
  fs.stat.mockResolvedValue({ ...file, size: 1_048_576 })
  fs.readBytes.mockResolvedValueOnce(bytes)
  await expect(read()).resolves.toEqual({ format: 'webp', bytes })
})

test('propagates the caller’s abort rather than returning an access error', async () => {
  const { fs, services } = fixture()
  const controller = new AbortController()
  const cancellation = new Error('call cancelled')
  fs.readBytes.mockImplementationOnce(() => {
    controller.abort(cancellation)
    return Promise.reject(cancellation)
  })
  await expect(nativeRead(services, agent, address, controller.signal)).rejects.toBe(cancellation)
  await expect(nativeRead(services, agent, address, controller.signal)).rejects.toBe(cancellation)
  expect(fs.readBytes).toHaveBeenCalledTimes(1)
})
