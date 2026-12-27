import { Buffer } from 'node:buffer'

import {
  type ByteSelection,
  type CourseFileCandidate,
  safeCourseFileName,
} from '../model/file-link.ts'

const OK = 200
const PARTIAL_CONTENT = 206
const NOT_MODIFIED = 304
const RANGE_NOT_SATISFIABLE = 416
const BYTE_UNIT = 'bytes'
const singleRange = /^bytes=(\d*)-(\d*)$/i
const protection = {
  'Accept-Ranges': BYTE_UNIT,
  'Cache-Control': 'private, no-cache',
  'Content-Security-Policy':
    "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'",
  'X-Content-Type-Options': 'nosniff',
}

export const courseFileHeaders = () => new Headers(protection)

function byteInterval(
  first: string | undefined,
  last: string | undefined,
  size: number,
): ByteSelection | null | undefined {
  if (!first && !last) return undefined
  if (size === 0) return null
  if (!first) {
    const length = Math.min(Number(last), size)
    return length > 0 ? { offset: size - length, length } : null
  }
  const offset = Number(first)
  const end = last ? Math.min(Number(last), size - 1) : size - 1
  return offset <= end ? { offset, length: end - offset + 1 } : null
}

function rangeForRequest(request: Request, size: number, etag: string) {
  if (request.method === 'HEAD') return undefined
  const ifRange = request.headers.get('If-Range')
  if (ifRange !== null && ifRange !== etag) return undefined
  const match = request.headers.get('Range')?.match(singleRange)
  return match ? byteInterval(match[1], match[2], size) : undefined
}

/**
 * @param request The owner request after access and placement checks.
 * @param file Immutable identity and verified byte length.
 * @returns Response framing and, when selected, the descriptor's exact byte interval.
 */
export function selectFileResponse(
  request: Request,
  file: Pick<CourseFileCandidate, 'fileId' | 'byteSize'>,
) {
  const { fileId, byteSize } = file
  const size = String(byteSize)
  const headers = courseFileHeaders()
  const etag = `"${fileId}"`
  headers.set('ETag', etag)
  if (request.headers.get('If-None-Match') === etag)
    return { status: NOT_MODIFIED, headers, representation: false } as const
  const range = rangeForRequest(request, byteSize, etag)
  if (range === null) {
    headers.set('Content-Range', `${BYTE_UNIT} */${size}`)
    return { status: RANGE_NOT_SATISFIABLE, headers, representation: false } as const
  }
  headers.set('Content-Length', String(range?.length ?? byteSize))
  if (range) {
    const end = range.offset + range.length - 1
    headers.set('Content-Range', `${BYTE_UNIT} ${String(range.offset)}-${String(end)}/${size}`)
  }
  return { status: range ? PARTIAL_CONTENT : OK, headers, representation: true, range } as const
}

export const COURSE_FILE_PREFIX_BYTES = 4096
const UNKNOWN = 'application/octet-stream'
const PDF = 'application/pdf'
const binarySignatures = [
  ['image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10])],
  ['image/jpeg', Buffer.from([0xff, 0xd8, 0xff])],
  ['image/gif', Buffer.from('GIF87a')],
  ['image/gif', Buffer.from('GIF89a')],
  ['video/webm', Buffer.from([0x1a, 0x45, 0xdf, 0xa3])],
] as const
const webmDocType = Buffer.from([0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d])

function isoMedia(bytes: Buffer) {
  const boxSize = bytes.readUInt32BE(0)
  if (boxSize < 16) return undefined
  const end = Math.min(boxSize, bytes.length)
  const brands = [bytes.toString('latin1', 8, 12)]
  for (let offset = 16; offset + 4 <= end; offset += 4)
    brands.push(bytes.toString('latin1', offset, offset + 4))
  if (brands.some((brand) => brand === 'avif' || brand === 'avis')) return 'image/avif'
  if (brands.some((brand) => brand === 'M4A ' || brand === 'M4B ')) return 'audio/mp4'
  if (brands.some((brand) => ['mp41', 'mp42', 'avc1', 'isom'].includes(brand))) return 'video/mp4'
}

function signatureAt(bytes: Buffer, offset: number, signature: string) {
  return bytes.toString('latin1', offset, offset + signature.length) === signature
}

function hasOggAudio(bytes: Buffer) {
  if (!signatureAt(bytes, 0, 'OggS') || bytes[4] !== 0) return false
  const firstPacket = 27 + (bytes[26] ?? 0)
  return (
    signatureAt(bytes, firstPacket, 'OpusHead') || signatureAt(bytes, firstPacket, '\x01vorbis')
  )
}

const MPEG_FRAME_HEADER_BYTES = 4
const MPEG_LAYER_THREE_SYNC_MASK = 0xffe6
const MPEG_LAYER_THREE_SYNC = 0xffe2
const MPEG_VERSION_MASK = 0x18
const MPEG_RESERVED_VERSION = 0x08
const MPEG_UNSPECIFIED_BITRATE_INDEX = 0
const MPEG_INVALID_BITRATE_INDEX = 15
const MPEG_SAMPLE_RATE_MASK = 0x0c
const MPEG_RESERVED_SAMPLE_RATE = 0x0c

function hasMpegAudioFrame(bytes: Buffer) {
  if (bytes.length < MPEG_FRAME_HEADER_BYTES) return false
  const header = bytes.readUInt16BE(0)
  const isLayerThree = (header & MPEG_LAYER_THREE_SYNC_MASK) === MPEG_LAYER_THREE_SYNC
  const validVersion = (header & MPEG_VERSION_MASK) !== MPEG_RESERVED_VERSION
  const rates = bytes.readUInt8(2)
  const bitrateIndex = rates >> 4
  return (
    isLayerThree &&
    validVersion &&
    bitrateIndex > MPEG_UNSPECIFIED_BITRATE_INDEX &&
    bitrateIndex < MPEG_INVALID_BITRATE_INDEX &&
    (rates & MPEG_SAMPLE_RATE_MASK) !== MPEG_RESERVED_SAMPLE_RATE
  )
}

const ID3_HEADER_BYTES = 10
const ID3_MIN_MAJOR_VERSION = 2
const ID3_MAX_MAJOR_VERSION = 4

function audioType(bytes: Buffer) {
  if (hasOggAudio(bytes)) return 'audio/ogg'
  if (bytes.length >= ID3_HEADER_BYTES && signatureAt(bytes, 0, 'ID3')) {
    const version = bytes.readUInt8(3)
    if (version >= ID3_MIN_MAJOR_VERSION && version <= ID3_MAX_MAJOR_VERSION) return 'audio/mpeg'
  }
  if (hasMpegAudioFrame(bytes)) return 'audio/mpeg'
}

function riffMedia(bytes: Buffer) {
  if (signatureAt(bytes, 8, 'WEBP')) return 'image/webp'
  if (signatureAt(bytes, 8, 'WAVE')) return 'audio/wav'
}

function binaryType(bytes: Buffer) {
  const signature = binarySignatures.find(([, marker]) =>
    bytes.subarray(0, marker.length).equals(marker),
  )
  if (signature?.[0] === 'video/webm') return bytes.includes(webmDocType) ? signature[0] : undefined
  if (signature) return signature[0]
  if (signatureAt(bytes, 0, 'RIFF')) return riffMedia(bytes)
  if (bytes.length >= 16 && signatureAt(bytes, 4, 'ftyp')) return isoMedia(bytes)
  if (/^%PDF-[12]\.\d/.test(bytes.toString('latin1', 0, 8))) return PDF
  return audioType(bytes)
}

function textPrefix(bytes: Buffer, complete: boolean) {
  try {
    return new TextDecoder('utf-8', { fatal: true })
      .decode(bytes, { stream: !complete })
      .trimStart()
  } catch {
    return ''
  }
}

function isPlainTextHint(mediaType: string) {
  return (
    [
      'text/plain',
      'text/markdown',
      'text/csv',
      'text/javascript',
      'application/javascript',
      'application/json',
    ].includes(mediaType) || mediaType.startsWith('text/x-')
  )
}

function textType(bytes: Buffer, file: { mediaType: string; byteSize: number }) {
  const text = textPrefix(bytes, bytes.length === file.byteSize)
  if (!text || /[^\t\n\r\P{Cc}]/u.test(text)) return UNKNOWN
  if (/^WEBVTT(?:[\t\n\r ]|$)/.test(text)) return 'text/vtt'
  const markup = text.replace(/^<\?xml[^?]*\?>\s*/i, '')
  if (/^<svg[\s/>]/i.test(markup)) return 'image/svg+xml'
  if (/^(?:<!doctype\s+html\b|<html[\s>])/i.test(markup)) return UNKNOWN
  const hint = file.mediaType.replace(/;.*/s, '').trim().toLowerCase()
  return isPlainTextHint(hint) ? 'text/plain' : UNKNOWN
}

function attachment(name: string) {
  const filename = safeCourseFileName(name)
  const fallback = Array.from(filename, (character) =>
    /^[\x20-\x7e]$/.test(character) && character !== '%' ? character : '_',
  ).join('')
  const encoded = encodeURIComponent(filename).replaceAll(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  )
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`
}

/**
 * @param headers The product file response headers.
 * @param prefix A bounded prefix from the exact opened descriptor that will supply the response.
 * @param file Immutable file metadata (the declared MIME is only a hint).
 * @param download Whether the caller requested an attachment.
 */
export function setFilePresentation(
  headers: Headers,
  prefix: Uint8Array,
  file: Pick<CourseFileCandidate, 'mediaType' | 'byteSize' | 'fileName'>,
  download: boolean,
): void {
  const bytes = Buffer.from(prefix)
  const mediaType = binaryType(bytes) ?? textType(bytes, file)
  headers.set('Content-Type', mediaType)
  // No verified native PDF viewer consumes this route; retain the full CSP for its download.
  if (download || mediaType === UNKNOWN || mediaType === PDF)
    headers.set('Content-Disposition', attachment(file.fileName))
}
