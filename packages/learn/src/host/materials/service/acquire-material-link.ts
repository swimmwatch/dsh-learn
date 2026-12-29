import { isIP } from 'node:net'
import { type CompressionFormat, DecompressionStream, ReadableStream } from 'node:stream/web'

import {
  checkedAddress,
  checkedLink,
  linkHostname,
  MaterialLinkFailure,
  type MaterialLinkLimit,
} from './material-link-policy.ts'
import type { AuthorizedMaterialSource, MaterialAcquisition } from './material-ports.ts'

const LINK_TIMEOUT_MS = 30_000
const MAX_REDIRECTS = 5
const FIRST_SUCCESS = 200
const FIRST_REDIRECT = 300
const PARTIAL_CONTENT = 206
const UNAUTHORIZED = 401
const PAYMENT_REQUIRED = 402
const FORBIDDEN = 403
const NOT_FOUND = 404
const MOVED_PERMANENTLY = 301
const FOUND = 302
const SEE_OTHER = 303
const TEMPORARY_REDIRECT = 307
const PERMANENT_REDIRECT = 308
const REDIRECTS = new Set([
  MOVED_PERMANENTLY,
  FOUND,
  SEE_OTHER,
  TEMPORARY_REDIRECT,
  PERMANENT_REDIRECT,
])
const HTML = 'text/html'
const MAX_FILE_BYTES = 32 * 1024 * 1024
const MAX_HTML_BYTES = 4 * 1024 * 1024
const WIRE_WINDOW_BYTES = 64 * 1024
const FORMAT_PREFIX_LENGTH = 512
const SIGNATURE_BYTES = 12 // Longest fixed container header below (RIFF or ISO media).
const HTML_OPENING =
  /^(?:<!--|<!doctype\s+html\b|<(?:[abp]|article|body|br|div|footer|form|h[1-6]|head|header|html|iframe|img|input|link|main|meta|nav|ol|script|section|span|style|table|title|ul)(?=[\s/>]))/iu
const BINARY_SIGNATURES = [
  ['PK\x03\x04', 'application/zip'],
  ['PK\x05\x06', 'application/zip'],
  ['PK\x07\x08', 'application/zip'],
  ['\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1', 'application/x-ole-storage'],
  ['\x89PNG\r\n\x1a\n', 'image/png'],
  ['\xff\xd8\xff', 'image/jpeg'],
  ['GIF87a', 'image/gif'],
  ['GIF89a', 'image/gif'],
  ['OggS\x00', 'application/ogg'],
  ['fLaC', 'audio/flac'],
] as const
const RIFF_TYPES = new Map([
  ['WEBP', 'image/webp'],
  ['WAVE', 'audio/wav'],
])
const SRT_TIMING =
  /^\d{2,}:[0-5]\d:[0-5]\d,\d{3}[\t ]+-->[\t ]+\d{2,}:[0-5]\d:[0-5]\d,\d{3}(?=[\t \r\n])/u
const COMPRESSION_FORMATS = new Map<string, CompressionFormat>([
  ['gzip', 'gzip'],
  ['deflate', 'deflate'],
  ['br', 'brotli'],
])

export type MaterialLinkAcquisition =
  | Readonly<{
      kind: 'acquired'
      source: Extract<AuthorizedMaterialSource, { kind: 'link' | 'source-course' }> & {
        kind: 'link'
      }
    }>
  | (Extract<MaterialAcquisition, { kind: 'material-unavailable' }> & {
      readonly limit?: MaterialLinkLimit
    })

export interface MaterialLinkTransport {
  resolve(hostname: string): Promise<readonly string[]>
  connect(address: string, port: number, signal: AbortSignal): Promise<MaterialLinkConnection>
}

interface MaterialLinkConnection {
  readonly peerAddress: string | undefined
  read(url: URL, signal: AbortSignal): Promise<MaterialLinkResponse>
  close(): void
}

interface MaterialLinkResponse {
  readonly status: number
  readonly location: string | undefined
  readonly mediaType: string | undefined
  readonly contentEncoding: string | undefined
  readonly body: AsyncIterable<Uint8Array>
}

/**
 * Use one cancellation/deadline boundary, including DNS which cannot itself be cancelled.
 * @param address Original link supplied to acquisition.
 * @param transport Direct resolver and connection port.
 * @param cancellation Optional cancellation of the calling operation.
 * @returns A confirmed source or a typed refusal, with the bound that stopped the read if known.
 */
export async function acquireMaterialLink(
  address: string,
  transport: MaterialLinkTransport,
  cancellation?: AbortSignal,
): Promise<MaterialLinkAcquisition> {
  const deadline = new AbortController()
  const timedOut = new MaterialLinkFailure('unreachable', 'time')
  const timeout = setTimeout(() => {
    deadline.abort(timedOut)
  }, LINK_TIMEOUT_MS)
  const signal = cancellation ? AbortSignal.any([deadline.signal, cancellation]) : deadline.signal
  let removeAbortListener: (() => void) | undefined
  const interrupted = new Promise<never>((_resolve, reject) => {
    const interrupt = () => {
      reject(deadline.signal.aborted ? timedOut : new MaterialLinkFailure('unreachable'))
    }
    signal.addEventListener('abort', interrupt, { once: true })
    removeAbortListener = () => {
      signal.removeEventListener('abort', interrupt)
    }
  })
  try {
    signal.throwIfAborted()
    return await Promise.race([loadLink(address, transport, signal), interrupted])
  } catch (error) {
    const failure = error instanceof MaterialLinkFailure ? error : null
    const reason = failure?.reason ?? 'unreachable'
    return failure?.limit
      ? { kind: 'material-unavailable', reason, limit: failure.limit }
      : { kind: 'material-unavailable', reason }
  } finally {
    removeAbortListener?.()
    clearTimeout(timeout)
  }
}

async function loadLink(
  address: string,
  transport: MaterialLinkTransport,
  signal: AbortSignal,
): Promise<MaterialLinkAcquisition> {
  let url = checkedLink(address)
  for (let followed = 0; ; followed += 1) {
    const hop = await readHop(address, url, transport, signal)
    if (hop.kind !== 'redirect') return hop
    if (followed === MAX_REDIRECTS) throw new MaterialLinkFailure('unreachable', 'redirects')
    url = checkedLink(hop.location, url)
  }
}

/**
 * Use one verified peer for each hop, closing it before considering any redirect.
 * @param address Original address to retain for the material, not the current redirect URL.
 * @param url Current URL, already checked by the URL policy.
 * @param transport Resolver and direct connection port used for this hop.
 * @param signal Shared cancellation and deadline signal.
 * @returns A completed acquisition or a redirect location awaiting admission.
 */
async function readHop(
  address: string,
  url: URL,
  transport: MaterialLinkTransport,
  signal: AbortSignal,
): Promise<MaterialLinkAcquisition | { kind: 'redirect'; location: string }> {
  signal.throwIfAborted()
  const hostname = linkHostname(url)
  const addresses = isIP(hostname) ? [hostname] : await transport.resolve(hostname)
  signal.throwIfAborted()
  // Mapping the whole answer before selecting one address prevents order-dependent admissions.
  const [selected] = addresses.map(checkedAddress)
  if (!selected) throw new MaterialLinkFailure('unreachable')
  const defaultPort = url.protocol === 'https:' ? 443 : 80
  const connection = await transport.connect(selected, Number(url.port || defaultPort), signal)
  try {
    signal.throwIfAborted()
    if (!connection.peerAddress || checkedAddress(connection.peerAddress) !== selected) {
      throw new MaterialLinkFailure('address-not-allowed')
    }
    const response = await connection.read(url, signal)
    signal.throwIfAborted()
    if (REDIRECTS.has(response.status) && response.location) {
      return { kind: 'redirect', location: response.location }
    }
    return await acquiredBody(address, response, signal)
  } finally {
    connection.close()
  }
}

/**
 * Publish a replayable snapshot only after the entire body and both size checks complete.
 * @param address Original address to retain for the material.
 * @param response The terminal HTTP response.
 * @param signal Shared cancellation and deadline signal.
 * @returns An acquired source with or without readable bytes.
 */
async function acquiredBody(
  address: string,
  response: MaterialLinkResponse,
  signal: AbortSignal,
): Promise<MaterialLinkAcquisition> {
  const { status } = response
  if ([UNAUTHORIZED, PAYMENT_REQUIRED, FORBIDDEN].includes(status)) {
    return { kind: 'acquired', source: { kind: 'link', address, mediaType: HTML, open: null } }
  }
  if (status === NOT_FOUND) throw new MaterialLinkFailure('not-found')
  const isSuccessful = status >= FIRST_SUCCESS && status < FIRST_REDIRECT
  if (!isSuccessful || status === PARTIAL_CONTENT) {
    throw new MaterialLinkFailure('unreachable')
  }
  const budget = new LinkByteBudget(response.mediaType)
  const decoded = decodedBody(response, budget, signal)
  const chunks: Uint8Array[] = []
  for await (const chunk of decoded) {
    signal.throwIfAborted()
    budget.decoded(chunk)
    chunks.push(Buffer.from(chunk))
  }
  return {
    kind: 'acquired',
    source: {
      kind: 'link',
      address,
      mediaType: budget.finish(),
      open: () => ReadableStream.from(replayChunks(chunks)),
    },
  }
}

function* replayChunks(chunks: readonly Uint8Array[]) {
  for (const chunk of chunks) yield Buffer.from(chunk)
}

function binaryFileType(bytes: Buffer): string | undefined {
  const signature = bytes.toString('latin1')
  if (/^%PDF-\d\.\d[\r\n]/u.test(signature)) return 'application/pdf'
  const fixed = BINARY_SIGNATURES.find(([magic]) => signature.startsWith(magic))
  if (fixed) return fixed[1]
  if (signature.startsWith('RIFF')) return RIFF_TYPES.get(signature.slice(8, 12))
  if (signature.startsWith('\x00\x00') && signature.slice(4, 8) === 'ftyp') return 'application/mp4'
}

function subtitleFileType(prefix: string): string | null {
  if (/^WEBVTT(?=[\t \r\n])/u.test(prefix)) return 'text/vtt'
  // SRT has no magic bytes: require an actual timing line, not just a sequence number.
  const firstTiming = prefix.replace(/^\d+[\t ]*\r?\n/u, '')
  return SRT_TIMING.test(firstTiming) ? 'application/x-subrip' : null
}

/** Enforce both caps; only positive file-format evidence can raise the default HTML cap. */
class LinkByteBudget {
  private wireBytes = 0
  private decodedBytes = 0
  private prefix = ''
  private signature = Buffer.alloc(0)
  private firstBytes = Buffer.alloc(0)
  private decoder: TextDecoder | null = null
  private detectedType: string | null = null
  private readonly declaredType: string | null

  constructor(contentType: string | undefined) {
    const [mainType = ''] = (contentType ?? '').split(';', 1)
    const type = mainType.trim().toLowerCase()
    this.declaredType = type === 'application/xhtml+xml' ? HTML : validMediaType(type)
  }

  wire(size: number): void {
    this.wireBytes += size
    this.checkSize(this.wireBytes)
  }

  decoded(chunk: Uint8Array): void {
    this.decodedBytes += chunk.byteLength
    if (!this.detectedType && this.prefix.length < FORMAT_PREFIX_LENGTH) this.sniff(chunk)
    this.checkSize(Math.max(this.wireBytes, this.decodedBytes))
  }

  finish(): string | null {
    // At EOF MIME can describe a small unresolved source, but never grants the file budget.
    return this.detectedType ?? this.declaredType
  }

  private checkSize(size: number): void {
    const provedFile = this.detectedType !== null && this.detectedType !== HTML
    if (!provedFile && size > MAX_HTML_BYTES) {
      throw new MaterialLinkFailure('too-large', 'html-bytes')
    }
    if (size > MAX_FILE_BYTES) throw new MaterialLinkFailure('too-large', 'file-bytes')
  }

  /** @param chunk Decoded byte window; binary and markup prefixes use separate evidence. */
  private sniff(chunk: Uint8Array): void {
    // Text decoding (or trimming a BOM) must not manufacture a binary file signature.
    const needed = SIGNATURE_BYTES - this.signature.length
    this.signature = Buffer.concat([this.signature, chunk.subarray(0, needed)])
    const binaryType = binaryFileType(this.signature)
    if (binaryType) {
      this.detectedType = binaryType
      return
    }
    let bytes = chunk
    if (!this.decoder) {
      bytes = Buffer.concat([this.firstBytes, chunk])
      if (bytes.byteLength < 2) {
        this.firstBytes = Buffer.from(bytes)
        return
      }
      this.decoder = new TextDecoder(prefixEncoding(bytes))
      this.firstBytes = Buffer.alloc(0)
    }
    const text = this.decoder.decode(bytes.subarray(0, FORMAT_PREFIX_LENGTH * 2), { stream: true })
    this.prefix = (this.prefix + text).slice(0, FORMAT_PREFIX_LENGTH)
    let markup = this.prefix.trimStart()
    const declarationEnd = markup.startsWith('<?xml ') ? markup.indexOf('?>') : -1
    if (declarationEnd !== -1) markup = markup.slice(declarationEnd + 2).trimStart()
    this.detectedType = HTML_OPENING.test(markup) ? HTML : subtitleFileType(this.prefix)
  }
}

function validMediaType(type: string): string | null {
  return /^[\w+.-]+\/[\w+.-]+$/u.test(type) ? type : null
}

function prefixEncoding(bytes: Uint8Array): string {
  const [first, second] = bytes
  if (first === 0xff && second === 0xfe) return 'utf-16le'
  if (first === 0xfe && second === 0xff) return 'utf-16be'
  return 'utf-8'
}

function decodedBody(
  response: MaterialLinkResponse,
  budget: LinkByteBudget,
  signal: AbortSignal,
): AsyncIterable<Uint8Array> {
  const encoding = response.contentEncoding?.trim().toLowerCase()
  if (!encoding || encoding === 'identity') return wireBody(response.body, budget, signal)
  const format = COMPRESSION_FORMATS.get(encoding)
  if (!format) throw new MaterialLinkFailure('unreachable')
  return ReadableStream.from(wireBody(response.body, budget, signal)).pipeThrough(
    new DecompressionStream(format),
    { signal },
  )
}

async function* wireBody(
  body: AsyncIterable<Uint8Array>,
  budget: LinkByteBudget,
  signal: AbortSignal,
): AsyncIterable<Buffer<ArrayBuffer>> {
  for await (const chunk of body) {
    // A native chunk may straddle a cap. Let its prefix identify the branch before charging the rest.
    for (let offset = 0; offset < chunk.byteLength; offset += WIRE_WINDOW_BYTES) {
      signal.throwIfAborted()
      const window = chunk.subarray(offset, offset + WIRE_WINDOW_BYTES)
      budget.wire(window.byteLength)
      yield Buffer.from(window)
    }
  }
}
