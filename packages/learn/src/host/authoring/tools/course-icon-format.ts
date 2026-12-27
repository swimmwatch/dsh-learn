import { crc32 } from 'node:zlib'

import type { CourseIcon } from '../service/update-course.ts'

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PNG_IHDR_BYTES = 13
const PNG_PALETTE_ENTRY_BYTES = 3
const PNG_PALETTE_MAX_ENTRIES = 256
const PNG_DEPTHS = new Map([
  [0, [1, 2, 4, 8, 16]],
  [2, [8, 16]],
  [3, [1, 2, 4, 8]],
  [4, [8, 16]],
  [6, [8, 16]],
])

const tagAt = (bytes: Buffer, offset: number) => bytes.toString('latin1', offset, offset + 4)

function pngHeader(bytes: Buffer) {
  const start = PNG_SIGNATURE.length + 8
  const width = bytes.readInt32BE(start)
  const height = bytes.readInt32BE(start + 4)
  const depth = bytes.readUInt8(start + 8)
  const colorDepths = PNG_DEPTHS.get(bytes.readUInt8(start + 9))
  const methods = bytes.readUInt16BE(start + 10)
  const interlace = bytes.readUInt8(start + 12)
  return width > 0 && height > 0 && colorDepths?.includes(depth) && methods === 0 && interlace <= 1
}

function pngChunk(bytes: Buffer, offset: number) {
  if (offset + 12 > bytes.length) return
  const size = bytes.readUInt32BE(offset)
  const end = offset + 8 + size
  if (end + 4 > bytes.length) return
  if (crc32(bytes.subarray(offset + 4, end)) !== bytes.readUInt32BE(end)) return
  return { type: tagAt(bytes, offset + 4), size, next: end + 4 }
}

const pngAncillary = (type: string) => /^[a-z][A-Za-z][A-Z][A-Za-z]$/.test(type)
const pngPalette = (size: number) =>
  size > 0 &&
  size <= PNG_PALETTE_MAX_ENTRIES * PNG_PALETTE_ENTRY_BYTES &&
  size % PNG_PALETTE_ENTRY_BYTES === 0

function isPng(bytes: Buffer) {
  const header = pngChunk(bytes, PNG_SIGNATURE.length)
  if (header?.type !== 'IHDR' || header.size !== PNG_IHDR_BYTES || !pngHeader(bytes)) return false
  return pngBeforeData(bytes, header.next)
}

function pngBeforeData(bytes: Buffer, start: number) {
  const indexed = bytes.readUInt8(PNG_SIGNATURE.length + 17) === 3
  let palette = false
  for (let offset = start; offset < bytes.length;) {
    const chunk = pngChunk(bytes, offset)
    if (!chunk) return false
    if (chunk.type === 'IDAT') return (!indexed || palette) && pngData(bytes, offset)
    if (chunk.type === 'PLTE') {
      if (palette || !pngPalette(chunk.size)) return false
      palette = true
    } else if (!pngAncillary(chunk.type)) return false
    offset = chunk.next
  }
  return false
}

const PNG_ZLIB_MIN_STREAM_BYTES = 8
const ZLIB_METHOD_MASK = 0x0f
const ZLIB_DEFLATE_METHOD = 8
const ZLIB_MAX_WINDOW_CODE = 7
const ZLIB_DICTIONARY_FLAG = 0x20
const ZLIB_HEADER_CHECK_DIVISOR = 31

function pngZlibHeader(prefix: Buffer, size: number) {
  const compression = prefix.readUInt8(0)
  const flags = prefix.readUInt8(1)
  return (
    size >= PNG_ZLIB_MIN_STREAM_BYTES &&
    (compression & ZLIB_METHOD_MASK) === ZLIB_DEFLATE_METHOD &&
    compression >>> 4 <= ZLIB_MAX_WINDOW_CODE &&
    (flags & ZLIB_DICTIONARY_FLAG) === 0 &&
    prefix.readUInt16BE() % ZLIB_HEADER_CHECK_DIVISOR === 0
  )
}

function pngData(bytes: Buffer, start: number) {
  const prefix = Buffer.alloc(2)
  let size = 0
  let ended = false
  for (let offset = start; offset < bytes.length;) {
    const chunk = pngChunk(bytes, offset)
    if (!chunk) return false
    if (chunk.type === 'IDAT') {
      if (ended) return false
      if (size < prefix.length) bytes.copy(prefix, size, offset + 8, chunk.next - 4)
      size += chunk.size
    } else {
      if (chunk.type === 'IEND')
        return chunk.size === 0 && chunk.next === bytes.length && pngZlibHeader(prefix, size)
      if (!pngAncillary(chunk.type)) return false
      ended = true
    }
    offset = chunk.next
  }
  return false
}

const JPEG_PREFIX = 0xff
const JPEG_BASELINE = 0xc0
const JPEG_SEGMENT_MARKER_MIN = 0xc0
const JPEG_SEGMENT_MARKER_MAX = 0xfe
const JPEG_FIRST_RESTART = 0xd0
const JPEG_LAST_RESTART = 0xd7
const JPEG_START = 0xd8
const JPEG_END = 0xd9
const JPEG_SCAN = 0xda
const JPEG_QUANTIZATION = 0xdb
const JPEG_QUANTIZERS = 64
const jpegFrameMarkers = new Set([
  JPEG_BASELINE,
  0xc1,
  0xc2,
  0xc3,
  0xc5,
  0xc6,
  0xc7,
  0xc9,
  0xca,
  0xcb,
  0xcd,
  0xce,
  0xcf,
])
const isRestart = (code: number) => code >= JPEG_FIRST_RESTART && code <= JPEG_LAST_RESTART

const JPEG_FRAME_HEADER_BYTES = 8
const JPEG_FRAME_COMPONENT_BYTES = 3

function validJpegFrameHeader(bytes: Buffer, start: number, size: number) {
  if (size < JPEG_FRAME_HEADER_BYTES + JPEG_FRAME_COMPONENT_BYTES) return false
  const height = bytes.readUInt16BE(start + 3)
  const width = bytes.readUInt16BE(start + 5)
  const components = bytes.readUInt8(start + 7)
  return (
    width > 0 &&
    height > 0 &&
    components > 0 &&
    size === JPEG_FRAME_HEADER_BYTES + JPEG_FRAME_COMPONENT_BYTES * components
  )
}

const JPEG_LOSSLESS_MIN_PRECISION = 2
const JPEG_LOSSLESS_MAX_PRECISION = 16
const JPEG_DCT_BASELINE_PRECISION = 8
const JPEG_DCT_EXTENDED_PRECISION = 12

function validJpegSamplePrecision(code: number, precision: number, lossless: boolean) {
  // T.81 B.2.2: only non-baseline DCT processes allow the extended precision.
  if (lossless)
    return precision >= JPEG_LOSSLESS_MIN_PRECISION && precision <= JPEG_LOSSLESS_MAX_PRECISION
  if (code === JPEG_BASELINE) return precision === JPEG_DCT_BASELINE_PRECISION
  return precision === JPEG_DCT_BASELINE_PRECISION || precision === JPEG_DCT_EXTENDED_PRECISION
}

function jpegScanEnd(bytes: Buffer, start: number) {
  let hasData = false
  for (let offset = start; offset < bytes.length;) {
    const marker = bytes.indexOf(JPEG_PREFIX, offset)
    if (marker === -1) return
    if (marker > offset) hasData = true
    let codeAt = marker + 1
    while (bytes[codeAt] === JPEG_PREFIX) codeAt++
    const code = bytes[codeAt]
    if (code === undefined) return
    if (code === 0)
      hasData = true // Byte-stuffed 0xff, not a marker.
    else if (!isRestart(code)) return hasData ? marker : undefined
    offset = codeAt + 1
  }
}

const jpegSegmentMarker = (code: number) =>
  code >= JPEG_SEGMENT_MARKER_MIN &&
  code <= JPEG_SEGMENT_MARKER_MAX &&
  code !== JPEG_START &&
  !isRestart(code)

function jpegSegment(bytes: Buffer, offset: number) {
  if (bytes[offset] !== JPEG_PREFIX) return
  while (bytes[offset] === JPEG_PREFIX) offset++
  const code = bytes[offset]
  const start = offset + 1
  if (code === JPEG_END) return { code, start, size: 0, end: start }
  if (code === undefined || !jpegSegmentMarker(code) || start + 2 > bytes.length) return
  const size = bytes.readUInt16BE(start)
  const end = start + size
  if (size >= 2 && end <= bytes.length) return { code, start, size, end }
}

type JpegSegment = NonNullable<ReturnType<typeof jpegSegment>>

function jpegFrame(bytes: Buffer, { code, start, size, end }: JpegSegment) {
  if (!validJpegFrameHeader(bytes, start, size)) return
  // SOF3, SOF7, SOF11 and SOF15 are lossless processes: they do not use DQT.
  const lossless = (code & 3) === 3
  const precision = bytes.readUInt8(start + 2)
  if (!validJpegSamplePrecision(code, precision, lossless)) return
  const components = new Map<number, number | null>()
  for (
    let offset = start + JPEG_FRAME_HEADER_BYTES;
    offset < end;
    offset += JPEG_FRAME_COMPONENT_BYTES
  ) {
    const id = bytes.readUInt8(offset)
    if (components.has(id)) return
    components.set(id, lossless ? null : bytes.readUInt8(offset + 2))
  }
  return { components, scanned: new Set<number>(), precision }
}

type JpegFrame = NonNullable<ReturnType<typeof jpegFrame>>
type JpegTables = Map<number, number>
const completeJpegFrame = (frame: JpegFrame) => frame.scanned.size === frame.components.size

function jpegQuantization(bytes: Buffer, { start, end }: JpegSegment, tables: JpegTables) {
  let offset = start + 2
  if (offset === end) return false
  while (offset < end) {
    const selector = bytes.readUInt8(offset++)
    const precision = selector >>> 4
    const id = selector & 0x0f
    if (precision > 1 || id > 3) return false
    const width = precision + 1
    const next = offset + JPEG_QUANTIZERS * width
    if (next > end) return false
    for (; offset < next; offset += width) {
      if (bytes.readUIntBE(offset, width) === 0) return false
    }
    tables.set(id, width)
  }
  return true
}

function usableJpegTable(tables: JpegTables, id: number | null, samplePrecision: number) {
  if (id === null) return true
  const width = tables.get(id)
  return width !== undefined && (samplePrecision !== 8 || width === 1)
}

function jpegScan(
  bytes: Buffer,
  { start, size, end }: JpegSegment,
  frame: JpegFrame,
  tables: JpegTables,
) {
  const count = bytes[start + 2] ?? 0
  if (count === 0 || size !== 6 + 2 * count) return
  const seen = new Set<number>()
  for (let offset = start + 3; offset < start + 3 + 2 * count; offset += 2) {
    const id = bytes.readUInt8(offset)
    const table = frame.components.get(id)
    if (table === undefined || seen.has(id)) return
    if (!usableJpegTable(tables, table, frame.precision)) return
    seen.add(id)
  }
  const next = jpegScanEnd(bytes, end)
  if (next !== undefined) for (const id of seen) frame.scanned.add(id)
  return next
}

interface JpegImage {
  frame?: JpegFrame | undefined
  tables: JpegTables
}

function nextJpegSegment(bytes: Buffer, segment: JpegSegment, image: JpegImage) {
  const { code, end } = segment
  if (jpegFrameMarkers.has(code)) {
    if (image.frame && !completeJpegFrame(image.frame)) return
    image.frame = jpegFrame(bytes, segment)
    return image.frame ? end : undefined
  }
  if (code === JPEG_QUANTIZATION)
    return jpegQuantization(bytes, segment, image.tables) ? end : undefined
  if (code !== JPEG_SCAN) return end
  if (!image.frame) return
  return jpegScan(bytes, segment, image.frame, image.tables)
}

function isJpeg(bytes: Buffer) {
  const image: JpegImage = { tables: new Map() }
  for (let offset = 2; offset < bytes.length;) {
    const segment = jpegSegment(bytes, offset)
    if (!segment) return false
    if (segment.code === JPEG_END)
      return (
        image.frame !== undefined && completeJpegFrame(image.frame) && segment.end === bytes.length
      )
    const next = nextJpegSegment(bytes, segment, image)
    if (next === undefined) return false
    offset = next
  }
  return false
}

function webpChunk(bytes: Buffer, offset: number, limit: number) {
  const start = offset + 8
  if (start > limit) return
  const size = bytes.readUInt32LE(offset + 4)
  const end = start + size
  const next = end + (size % 2)
  if (next > limit || (next !== end && bytes[end] !== 0)) return
  return { type: tagAt(bytes, offset), start, end, size, next }
}

type WebpChunk = NonNullable<ReturnType<typeof webpChunk>>
const isWebpImage = (type: string) => type === 'VP8 ' || type === 'VP8L'

const WEBP_VP8L_MIN_IMAGE_BYTES = 8
const WEBP_VP8L_SIGNATURE = 0x2f
const WEBP_VP8L_VERSION_MASK = 0xe0
const WEBP_VP8_FRAME_HEADER_BYTES = 10
const WEBP_VP8_KEY_FRAME_START_CODE = 0x9d012a
const WEBP_VP8_DIMENSION_MASK = 0x3fff

function webpImage(bytes: Buffer, { type, size, start }: WebpChunk) {
  if (type === 'VP8L')
    return (
      size >= WEBP_VP8L_MIN_IMAGE_BYTES &&
      bytes[start] === WEBP_VP8L_SIGNATURE &&
      (bytes.readUInt8(start + 4) & WEBP_VP8L_VERSION_MASK) === 0
    )
  if (size <= WEBP_VP8_FRAME_HEADER_BYTES) return false
  const tag = bytes.readUIntLE(start, 3)
  const startCode = bytes.readUIntBE(start + 3, 3)
  const width = bytes.readUInt16LE(start + 6) & WEBP_VP8_DIMENSION_MASK
  const height = bytes.readUInt16LE(start + 8) & WEBP_VP8_DIMENSION_MASK
  const partitionSize = tag >>> 5
  return (
    (tag & 1) === 0 &&
    startCode === WEBP_VP8_KEY_FRAME_START_CODE &&
    width > 0 &&
    height > 0 &&
    partitionSize > 0 &&
    partitionSize < size - WEBP_VP8_FRAME_HEADER_BYTES
  )
}

const WEBP_CONTAINER_CHUNKS = new Set(['VP8X', 'ANIM', 'ANMF'])
const WEBP_ANIM_HEADER_BYTES = 6
const WEBP_ANMF_HEADER_BYTES = 16
const WEBP_VP8X_HEADER_BYTES = 10
const WEBP_VP8X_RESERVED_BITS_MASK = 0xc1ff_ffff
const WEBP_VP8X_ANIMATION_FLAG = 2

function webpStill(bytes: Buffer, start: number, end: number) {
  let image = false
  for (let offset = start; offset < end;) {
    const chunk = webpChunk(bytes, offset, end)
    if (!chunk || WEBP_CONTAINER_CHUNKS.has(chunk.type)) return false
    if (isWebpImage(chunk.type)) {
      if (image || !webpImage(bytes, chunk)) return false
      image = true
    }
    offset = chunk.next
  }
  return image
}

function validAnimationFrame(bytes: Buffer, chunk: WebpChunk, hasHeader: boolean) {
  return hasHeader && webpStill(bytes, chunk.start + WEBP_ANMF_HEADER_BYTES, chunk.end)
}

function webpAnimation(bytes: Buffer, start: number) {
  let header = false
  let frame = false
  for (let offset = start; offset < bytes.length;) {
    const chunk = webpChunk(bytes, offset, bytes.length)
    if (!chunk || chunk.type === 'VP8X' || isWebpImage(chunk.type)) return false
    if (chunk.type === 'ANIM') {
      if (header || chunk.size !== WEBP_ANIM_HEADER_BYTES) return false
      header = true
    } else if (chunk.type === 'ANMF') {
      if (!validAnimationFrame(bytes, chunk, header)) return false
      frame = true
    }
    offset = chunk.next
  }
  return frame
}

function isWebp(bytes: Buffer) {
  if (bytes.readUInt32LE(4) !== bytes.length - 8) return false
  const first = webpChunk(bytes, 12, bytes.length)
  if (!first) return false
  if (first.type !== 'VP8X') return isWebpImage(first.type) && webpStill(bytes, 12, bytes.length)
  if (
    first.size !== WEBP_VP8X_HEADER_BYTES ||
    (bytes.readUInt32BE(first.start) & WEBP_VP8X_RESERVED_BITS_MASK) !== 0
  )
    return false
  return (bytes.readUInt8(first.start) & WEBP_VP8X_ANIMATION_FLAG) !== 0
    ? webpAnimation(bytes, first.next)
    : webpStill(bytes, first.next, bytes.length)
}

/**
 * Check container structure without decoding pixels or allocating from image dimensions.
 * @param bytes The already size-bounded bytes from a stable, authorized native read.
 * @returns The supported format only when its required image structures are present.
 */
export function courseIconFormat(bytes: Uint8Array): CourseIcon['format'] | undefined {
  const image = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const signature = image.subarray(0, PNG_SIGNATURE.length)
  if (signature.equals(PNG_SIGNATURE) && isPng(image)) return 'png'
  if (image[0] === JPEG_PREFIX && image[1] === JPEG_START && isJpeg(image)) return 'jpeg'
  if (tagAt(image, 0) === 'RIFF' && tagAt(image, 8) === 'WEBP' && isWebp(image)) return 'webp'
}
