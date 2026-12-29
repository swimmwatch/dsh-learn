import { crc32 } from 'node:zlib'

import { Inflate } from 'fflate'
import { SaxesParser, type SaxesTagNS } from 'saxes'

export const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024
const MAX_PART_BYTES = 4 * 1024 * 1024
const MAX_TOTAL_XML_BYTES = 8 * 1024 * 1024
const MAX_ENTRIES = 4_096
const MAX_ENTRY_NAME_BYTES = 1_024
const MAX_XML_DEPTH = 64
const MAX_XML_EVENTS = 200_000
const MAX_READ_MS = 2_000
// A DEFLATE match emits at most 258 bytes. Small pushes bound the work and allocation
// before fflate yields its next output chunk, independently of the ZIP's claimed sizes.
const DEFLATE_INPUT_STEP = 256
const XML_STEP = 4_096
const ZIP_END = 0x06054b50
const ZIP_CENTRAL = 0x02014b50
const ZIP_LOCAL = 0x04034b50
const ZIP_STORED = 0
const ZIP_DEFLATE = 8
const ZIP_DATA_DESCRIPTOR = 0x0008
const ZIP_ALLOWED_FLAGS = 0x080e

export class OfficeContainerError extends Error {
  readonly kind: 'invalid' | 'limit'

  constructor(kind: 'invalid' | 'limit') {
    super(kind === 'limit' ? 'Office input exceeds the reader bounds' : 'Unreadable Office input')
    this.kind = kind
  }
}

interface XmlVisitor {
  open?(tag: SaxesTagNS, depth: number): void
  close?(tag: SaxesTagNS, depth: number): void
  text?(text: string): void
}

interface ZipPart {
  readonly offset: number
  readonly compressed: number
  readonly expanded: number
  readonly crc: number
  readonly flags: number
  readonly method: number
}

const invalid = (): never => {
  throw new OfficeContainerError('invalid')
}
const limited = (): never => {
  throw new OfficeContainerError('limit')
}

function directoryEnd(view: DataView, checkTime: () => void): number {
  const end = view.byteLength - 22
  for (let at = end; at >= Math.max(0, end - 65_535); at -= 1) {
    if ((at & 255) === 0) checkTime()
    if (view.getUint32(at, true) !== ZIP_END) continue
    if (view.getUint16(at + 20, true) === end - at) return at
  }
  return invalid()
}

function directoryInfo(view: DataView, end: number) {
  if (view.getUint32(end + 4, true) !== 0) invalid() // no split archives
  const count = view.getUint16(end + 10, true)
  const start = view.getUint32(end + 16, true)
  if (view.getUint16(end + 8, true) !== count) invalid()
  if (start + view.getUint32(end + 12, true) !== end) invalid()
  if (count > MAX_ENTRIES) limited() // also excludes the ZIP64 count marker
  return { start, count }
}

/**
 * Index exact member names and offsets without opening anything; non-XML assets are not inflated.
 * @param bytes Archive bytes owned by the caller.
 * @param view Bounds-checked little-endian view of the same bytes.
 * @param checkTime The archive-wide time check, including directory scanning.
 * @returns Exact entries and the boundary that local data must not cross.
 */
function archiveIndex(bytes: Uint8Array, view: DataView, checkTime: () => void) {
  const end = directoryEnd(view, checkTime)
  const { start, count } = directoryInfo(view, end)
  const index = new Map<string, ZipPart>()
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  let at = start
  for (let ordinal = 0; ordinal < count; ordinal += 1) {
    checkTime()
    if (at + 46 > end || view.getUint32(at, true) !== ZIP_CENTRAL) invalid()
    if (view.getUint16(at + 34, true) !== 0) invalid()
    const nameSize = view.getUint16(at + 28, true)
    if (nameSize > MAX_ENTRY_NAME_BYTES) limited()
    const nameEnd = at + 46 + nameSize
    const next = nameEnd + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
    if (next > end) invalid()
    const name = decoder.decode(bytes.subarray(at + 46, nameEnd))
    if (name.length === 0 || index.has(name)) invalid()
    index.set(name, {
      offset: view.getUint32(at + 42, true),
      compressed: view.getUint32(at + 20, true),
      expanded: view.getUint32(at + 24, true),
      crc: view.getUint32(at + 16, true),
      flags: view.getUint16(at + 8, true),
      method: view.getUint16(at + 10, true),
    })
    at = next
  }
  if (at !== end) invalid()
  return { index, start }
}

function validateLocalHeader(view: DataView, entry: ZipPart, directoryStart: number) {
  const { offset, flags, method } = entry
  if (offset + 30 > directoryStart || view.getUint32(offset, true) !== ZIP_LOCAL) invalid()
  if (view.getUint16(offset + 6, true) !== flags || view.getUint16(offset + 8, true) !== method)
    invalid()
  if ((flags & ~ZIP_ALLOWED_FLAGS) !== 0) invalid() // encrypted or unsupported features
  if ((flags & ZIP_DATA_DESCRIPTOR) !== 0) return
  const actual = [entry.crc, entry.compressed, entry.expanded]
  if (!actual.every((part, index) => view.getUint32(offset + 14 + index * 4, true) === part))
    invalid()
}

function compressedPart(
  bytes: Uint8Array,
  view: DataView,
  entry: ZipPart,
  name: string,
  directoryStart: number,
) {
  validateLocalHeader(view, entry, directoryStart)
  const first = entry.offset + 30
  const nameEnd = first + view.getUint16(entry.offset + 26, true)
  const data = nameEnd + view.getUint16(entry.offset + 28, true)
  const end = data + entry.compressed
  if (end > directoryStart) invalid()
  const localName = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  if (localName.decode(bytes.subarray(first, nameEnd)) !== name) invalid()
  return bytes.subarray(data, end)
}

function forEachInflatedChunk(
  bytes: Uint8Array,
  method: number,
  accept: (chunk: Uint8Array) => void,
  checkTime: () => void,
) {
  if (method === ZIP_STORED) {
    for (let at = 0; at < bytes.length; at += XML_STEP) accept(bytes.subarray(at, at + XML_STEP))
    return
  }
  if (method !== ZIP_DEFLATE || bytes.length === 0) invalid()
  const stream = new Inflate(accept)
  for (let at = 0; at < bytes.length; at += DEFLATE_INPUT_STEP) {
    checkTime()
    const next = Math.min(at + DEFLATE_INPUT_STEP, bytes.length)
    stream.push(bytes.subarray(at, next), next === bytes.length)
  }
}

/**
 * Install limits before handing off any XML events, including events from ignored elements.
 * @param visitor Consumer of namespace-resolved elements and ready text.
 * @param checkTime Bounds time in parser callbacks as well as between XML chunks.
 * @returns The namespace-aware, document-mode parser for one local part.
 */
function xmlParser(visitor: XmlVisitor, checkTime: () => void) {
  const parser = new SaxesParser({ xmlns: true })
  let depth = 0
  let events = 0
  const tick = () => {
    events += 1
    if (events > MAX_XML_EVENTS) limited()
    if ((events & 255) === 0) checkTime()
  }
  parser.on('doctype', invalid)
  parser.on('error', invalid) // undefined entities are errors; never install custom entities
  parser.on('xmldecl', ({ encoding }) => {
    if (encoding !== undefined && encoding.toLowerCase() !== 'utf-8') invalid()
  })
  parser.on('attribute', tick)
  parser.on('opentagstart', () => {
    tick()
    depth += 1
    if (depth > MAX_XML_DEPTH) limited()
  })
  parser.on('opentag', (tag) => visitor.open?.(tag, depth))
  parser.on('closetag', (tag) => {
    visitor.close?.(tag, depth)
    depth -= 1
  })
  parser.on('text', (text) => visitor.text?.(text))
  parser.on('cdata', (text) => visitor.text?.(text))
  return parser
}

/**
 * Check every emitted chunk before decoding it, then require a complete, verified XML part.
 * @param compressed Bytes of exactly one selected ZIP member.
 * @param entry Declared metadata; it never sizes a decompression allocation.
 * @param visitor Local part observer, whose result is usable only after success.
 * @param consume Enforces the shared expanded-byte budget and time limit.
 * @param checkTime Time check between bounded decoder/parser calls.
 */
function parsePart(
  compressed: Uint8Array,
  entry: ZipPart,
  visitor: XmlVisitor,
  consume: (bytes: number) => void,
  checkTime: () => void,
) {
  const parser = xmlParser(visitor, checkTime)
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let part = 0
  let checksum = 0
  const accept = (chunk: Uint8Array) => {
    checkTime()
    part += chunk.byteLength
    consume(chunk.byteLength)
    if (part > MAX_PART_BYTES) limited()
    if (part > entry.expanded) invalid()
    checksum = crc32(chunk, checksum)
    for (let at = 0; at < chunk.length; at += XML_STEP) {
      checkTime()
      parser.write(decoder.decode(chunk.subarray(at, at + XML_STEP), { stream: true }))
    }
  }
  forEachInflatedChunk(compressed, entry.method, accept, checkTime)
  if (part !== entry.expanded || checksum !== entry.crc) invalid()
  parser.write(decoder.decode()).close()
  checkTime()
}

/**
 * Read exact ZIP members in memory only. An absent local part returns false; malformed or bounded-out
 * input throws OfficeContainerError. Discard a visitor's partial observations if its read throws.
 * @param bytes Authorized Office copy, never a path or a relationship URL.
 * @returns The bounded reader shared by DOCX and PPTX, with a single cumulative budget.
 */
export function openOfficeReadyContainer(bytes: Uint8Array) {
  if (bytes.length > MAX_ARCHIVE_BYTES) limited()
  const deadline = performance.now() + MAX_READ_MS
  const checkTime = () => {
    if (performance.now() >= deadline) limited()
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  try {
    const { index, start } = archiveIndex(bytes, view, checkTime)
    let total = 0
    const consume = (size: number) => {
      total += size
      if (total > MAX_TOTAL_XML_BYTES) limited()
    }
    return {
      hasPart: (name: string) => index.has(name),
      readXml(name: string, visitor: XmlVisitor): boolean {
        checkTime()
        const entry = index.get(name)
        if (!entry) return false
        try {
          if (entry.compressed > MAX_PART_BYTES || entry.expanded > MAX_PART_BYTES) limited()
          const compressed = compressedPart(bytes, view, entry, name, start)
          parsePart(compressed, entry, visitor, consume, checkTime)
          return true
        } catch (error) {
          throw containerError(error)
        }
      },
    }
  } catch (error) {
    throw containerError(error)
  }
}

const containerError = (error: unknown) =>
  error instanceof OfficeContainerError ? error : new OfficeContainerError('invalid')

type OpenOffice = ReturnType<typeof openOfficeReadyContainer>
export type OfficeReadyInput = Uint8Array | { office: OpenOffice; identified(): void }

/**
 * Use the format's existing identity proof before any extraction. A ZIP index can rule out a
 * candidate but cannot identify it. Generic ZIP dispatch shares one archive-wide budget.
 * @param input Exact named-format bytes or a candidate in an already opened generic ZIP.
 * @param mainPart The format's conventional local body.
 * @param prove The format's content-type and root-relationship proof.
 * @returns The same bounded archive for ready extraction.
 */
export function proveOfficeReadyInput(
  input: OfficeReadyInput,
  mainPart: string,
  prove: (office: OpenOffice) => void,
) {
  if (input instanceof Uint8Array) {
    const office = openOfficeReadyContainer(input)
    prove(office)
    return office
  }
  const { office } = input
  if (!office.hasPart(mainPart)) invalid()
  prove(office)
  input.identified()
  return office
}
