import { createHash } from 'node:crypto'
import { type BigIntStats, constants, readdirSync, unlinkSync } from 'node:fs'
import { type FileHandle, open } from 'node:fs/promises'
import { join } from 'node:path'

import {
  assetIdentity,
  ProcessingAssetFailure,
  processingAssetFailure,
  type ProcessingProfileDirectory,
  readAssetFraming,
  recordAssetFraming,
  recordAssetOwnership,
  requireAssetOwnership,
  sameAssetIdentity,
} from './processing-asset-layout.ts'

export interface NativeProcessingPin {
  readonly url: string
  readonly byteLength: number | null
  readonly sha256: string
}

export interface ProcessingTransfer {
  transport(request: Request): Promise<Response>
  progress?: ((downloadedBytes: number) => void) | undefined
}

const OK = 200
const PARTIAL_CONTENT = 206
const RANGE_NOT_SATISFIABLE = 416
const BYTE_RANGE_UNIT = 'bytes'
const OPEN_PARTIAL =
  constants.O_RDWR | constants.O_APPEND | constants.O_NOFOLLOW | constants.O_NONBLOCK
const PARTIAL_NAME = /^pin-[a-f0-9]{64}\.part$/u
const SHA256_HEX = /^[a-f0-9]{64}$/u

/** @param pin The exact native artifact resolved by the caller, with no learner-supplied fields. */
export function validateNativeProcessingPin(pin: NativeProcessingPin) {
  const { byteLength } = pin
  if (byteLength !== null && (!Number.isSafeInteger(byteLength) || byteLength <= 0))
    throw new ProcessingAssetFailure('integrity')
  if (!SHA256_HEX.test(pin.sha256)) throw new ProcessingAssetFailure('integrity')
  const address = URL.parse(pin.url)
  if (
    !address ||
    address.protocol !== 'https:' ||
    address.username ||
    address.password ||
    address.hash
  )
    throw new ProcessingAssetFailure('integrity')
}

function partialName(pin: NativeProcessingPin) {
  const key = createHash('sha256').update(JSON.stringify([pin.url, pin.byteLength, pin.sha256]))
  return `pin-${key.digest('hex')}.part`
}

class DiscardPartial extends ProcessingAssetFailure {
  constructor() {
    super('integrity')
  }
}

/**
 * @param file A retained descriptor; no later reopen by path is needed.
 * @param signal The authorized change's stop signal.
 * @yields {Uint8Array} Stored bytes from the beginning without changing the append offset.
 */
export async function* processingBytes(file: FileHandle, signal: AbortSignal) {
  const buffer = Buffer.alloc(64 * 1024)
  for (let position = 0; ;) {
    signal.throwIfAborted()
    const byteCount = await file.read(buffer, 0, buffer.length, position)
    signal.throwIfAborted()
    if (byteCount.bytesRead === 0) return
    yield new Uint8Array(buffer.subarray(0, byteCount.bytesRead))
    position += byteCount.bytesRead
  }
}

/**
 * Do not resume or unlink by name alone after asynchronous transfer work.
 * @param directory The retained private downloads directory.
 * @param name The exact pin-derived name within the directory.
 * @returns Operations that open or retire only the checked partial.
 */
function partialPlacement(directory: ProcessingProfileDirectory, name: string) {
  const path = join(directory.path, name)
  const proof = join(directory.path, `${name}.owner`)
  const frame = join(directory.path, `${name}.frame`)
  directory.verify()
  const initial = assetIdentity(path)
  if (initial) {
    if (!initial.isFile() || initial.nlink !== 1n) throw new ProcessingAssetFailure('ownership')
    requireAssetOwnership(directory, name, proof, initial)
  } else if (assetIdentity(proof) || assetIdentity(frame))
    throw new ProcessingAssetFailure('ownership')
  const verify = (identity: BigIntStats) => {
    directory.verify()
    const current = assetIdentity(path)
    if (!current?.isFile() || current.nlink !== 1n) throw new ProcessingAssetFailure('ownership')
    const sameOpenedFile = sameAssetIdentity(identity, initial ?? current)
    const sameCurrentFile = sameAssetIdentity(identity, current)
    if (!sameOpenedFile || !sameCurrentFile) throw new ProcessingAssetFailure('ownership')
  }
  return {
    open: () =>
      open(
        path,
        initial ? OPEN_PARTIAL : OPEN_PARTIAL | constants.O_CREAT | constants.O_EXCL,
        0o600,
      ),
    verify,
    record(identity: BigIntStats) {
      if (!initial) recordAssetOwnership(directory, name, proof, identity)
    },
    framing(identity: BigIntStats) {
      return readAssetFraming(directory, name, frame, identity)
    },
    recordFraming(identity: BigIntStats, size: number) {
      verify(identity)
      recordAssetFraming(directory, name, frame, identity, size)
    },
    discard(identity: BigIntStats, signal?: AbortSignal) {
      requireAssetOwnership(directory, name, proof, identity)
      verify(identity)
      const observed = readAssetFraming(directory, name, frame, identity)
      signal?.throwIfAborted()
      if (observed !== null) unlinkSync(frame)
      unlinkSync(path)
      unlinkSync(proof)
    },
  }
}

function retireStalePartials(
  directory: ProcessingProfileDirectory,
  keep: string,
  signal: AbortSignal,
) {
  directory.verify()
  for (const name of readdirSync(directory.path)) {
    signal.throwIfAborted()
    if (name === keep || !PARTIAL_NAME.test(name)) continue
    try {
      const placement = partialPlacement(directory, name)
      const identity = assetIdentity(join(directory.path, name))
      if (identity) placement.discard(identity, signal)
    } catch {
      // A new pin retires earlier owned transfers, not unproved or unreadable entries.
      signal.throwIfAborted()
    }
  }
}

function requestDownload(
  pin: NativeProcessingPin,
  size: number | null,
  offset: number,
  signal: AbortSignal,
) {
  const headers = new Headers({ 'Accept-Encoding': 'identity' })
  if (offset > 0) {
    const end = size === null ? '' : String(size - 1)
    headers.set('Range', `${BYTE_RANGE_UNIT}=${String(offset)}-${end}`)
  }
  return new Request(pin.url, { headers, redirect: 'error', signal })
}

function responseFraming(response: Response, size: number | null, start: number) {
  // HTTP/transport refusal describes this attempt, not the already saved bytes.
  if (response.status !== OK && response.status !== PARTIAL_CONTENT)
    throw new ProcessingAssetFailure('transfer-unavailable')
  const range = response.headers.get('Content-Range')
  const encoding = response.headers.get('Content-Encoding')
  const length = response.headers.get('Content-Length')
  if (encoding !== null && encoding !== 'identity') throw new DiscardPartial()
  if (response.status === PARTIAL_CONTENT && start > 0) {
    const total = rangeTotal(range, start, size)
    return { start, total: framedLength(length, total, start) }
  }
  if (response.status !== OK || start !== 0 || range !== null) throw new DiscardPartial()
  return { start, total: framedLength(length, size, start) }
}

function rangeTotal(range: string | null, start: number, size: number | null): number {
  const digits = /^bytes \d+-\d+\/(\d+)$/u.exec(range ?? '')?.[1]
  const total = Number(digits)
  if (!Number.isSafeInteger(total) || total <= start) throw new DiscardPartial()
  if (size !== null && size !== total) throw new DiscardPartial()
  if (range !== `${BYTE_RANGE_UNIT} ${String(start)}-${String(total - 1)}/${String(total)}`)
    throw new DiscardPartial()
  return total
}

function framedLength(header: string | null, size: number | null, offset: number) {
  if (header === null) return size
  const length = Number(header)
  if (!/^\d+$/u.test(header) || !Number.isSafeInteger(length)) throw new DiscardPartial()
  if (size !== null && length !== size - offset) throw new DiscardPartial()
  return size ?? length
}

/**
 * Abort and transport refusal are checked before classifying a reply's framing.
 * @param pin The authorized URL and digest.
 * @param transfer The controlled transfer port.
 * @param size The pin length or previously observed HTTP total, if known.
 * @param offset The requested start in the representation.
 * @param signal The current authorized operation's stop signal.
 * @returns A stream with its independently checked response framing.
 */
async function requestBody(
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  size: number | null,
  offset: number,
  signal: AbortSignal,
) {
  const request = requestDownload(pin, size, offset, signal)
  let reply = await requestTransfer(request, transfer)
  const canReplay = pin.byteLength === null && offset > 0
  let requestedStart = offset
  if (canReplay && reply.status === RANGE_NOT_SATISFIABLE) {
    void reply.body?.cancel().catch(() => undefined)
    requestedStart = 0
    reply = await requestTransfer(requestDownload(pin, size, requestedStart, signal), transfer)
  }
  const start = canReplay && reply.status === OK ? 0 : requestedStart
  return verifyTransferReply(reply, size, start, canReplay, signal)
}

function verifyTransferReply(
  reply: Response,
  size: number | null,
  start: number,
  canReplay: boolean,
  signal: AbortSignal,
) {
  const body = reply.body
  try {
    signal.throwIfAborted()
    if (body === null) throw new ProcessingAssetFailure('transfer-unavailable')
    const framing = responseFraming(reply, size, start)
    return { body, ...framing }
  } catch (error) {
    void body?.cancel().catch(() => undefined)
    if (canReplay && error instanceof DiscardPartial) throw new ProcessingAssetFailure('integrity')
    throw error
  }
}

async function requestTransfer(request: Request, transfer: ProcessingTransfer) {
  request.signal.throwIfAborted()
  try {
    return await transfer.transport(request)
  } catch {
    throw new ProcessingAssetFailure('transfer-unavailable')
  }
}

async function* transferChunks(body: ReadableStream<Uint8Array>) {
  try {
    yield* body
  } catch {
    throw new ProcessingAssetFailure('transfer-unavailable')
  }
}

async function compareSavedPrefix(
  file: FileHandle,
  chunk: Uint8Array,
  position: number,
  signal: AbortSignal,
) {
  const buffer = Buffer.alloc(Math.min(chunk.length, 64 * 1024))
  for (let offset = 0; offset < chunk.length;) {
    const length = Math.min(buffer.length, chunk.length - offset)
    const { bytesRead } = await file.read(buffer, 0, length, position + offset)
    signal.throwIfAborted()
    // A replacement is not authority to destroy an earlier prefix if they disagree.
    const matches = buffer.subarray(0, length).equals(chunk.subarray(offset, offset + length))
    if (bytesRead !== length || !matches) throw new ProcessingAssetFailure('integrity')
    offset += length
  }
}

type SavedTransfer = {
  offset: number
  total: number | null
  verify(): void
  recordFraming(size: number): void
}

function requireFramedChunk(end: number, limit: number, replaying: boolean) {
  if (end <= limit) return
  // The offending replay chunk was never written; it cannot invalidate the retained bytes.
  if (replaying) throw new ProcessingAssetFailure('integrity')
  throw new DiscardPartial()
}

/**
 * Resume a range, or replay a full reply over the existing prefix without truncating it.
 * @param file The owned open append descriptor.
 * @param pin The exact expected complete representation.
 * @param transfer The controlled abort-aware transport and optional progress callback.
 * @param signal The authorized change's stop signal.
 * @param saved Saved offset, observed framing and the receipt for these exact bytes.
 */
async function appendDownload(
  file: FileHandle,
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  signal: AbortSignal,
  saved: SavedTransfer,
) {
  const { body, start, total } = await requestBody(pin, transfer, saved.total, saved.offset, signal)
  const replaying = start < saved.offset
  // An ignored range does not replace earlier framing or establish new facts about the prefix.
  retainResponseFraming(body, saved, replaying ? null : total, signal)
  const limit = total ?? Number.MAX_SAFE_INTEGER
  let length = start
  for await (const chunk of transferChunks(body)) {
    signal.throwIfAborted()
    const after = length + chunk.byteLength
    requireFramedChunk(after, limit, replaying)
    await appendNewBytes(file, chunk, length, saved, signal)
    length = after
    if (length > saved.offset) transfer.progress?.(length)
    signal.throwIfAborted()
  }
  signal.throwIfAborted()
  if (length < saved.offset || (total !== null && length !== total))
    throw new ProcessingAssetFailure('transfer-unavailable')
}

function retainResponseFraming(
  body: ReadableStream<Uint8Array>,
  saved: SavedTransfer,
  total: number | null,
  signal: AbortSignal,
) {
  try {
    signal.throwIfAborted()
    if (saved.total === null && total !== null) saved.recordFraming(total)
  } catch (error) {
    void body.cancel().catch(() => undefined)
    throw error
  }
}

async function appendNewBytes(
  file: FileHandle,
  chunk: Uint8Array,
  position: number,
  saved: SavedTransfer,
  signal: AbortSignal,
) {
  saved.verify()
  const replayed = Math.min(chunk.byteLength, Math.max(0, saved.offset - position))
  if (replayed > 0) await compareSavedPrefix(file, chunk.subarray(0, replayed), position, signal)
  if (replayed === chunk.byteLength) return
  saved.verify()
  signal.throwIfAborted()
  await file.writeFile(chunk.subarray(replayed))
  signal.throwIfAborted()
}

async function verifyDownload(file: FileHandle, pin: NativeProcessingPin, signal: AbortSignal) {
  const hash = createHash('sha256')
  let length = 0
  const { byteLength } = pin
  for await (const chunk of processingBytes(file, signal)) {
    length += chunk.byteLength
    hash.update(chunk)
  }
  return (byteLength === null || length === byteLength) && hash.digest('hex') === pin.sha256
}

async function ensureVerified(
  file: FileHandle,
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  signal: AbortSignal,
  saved: SavedTransfer,
) {
  const { byteLength } = pin
  const { offset, total } = saved
  const limit = total ?? Number.MAX_SAFE_INTEGER
  if (offset > limit) throw new DiscardPartial()
  // A matching digest proves a complete unknown-size file without a second request.
  const couldBeComplete = byteLength === null ? offset > 0 : offset === byteLength
  if (couldBeComplete && (await verifyDownload(file, pin, signal))) return
  if (offset === total) throw new DiscardPartial()
  await appendDownload(file, pin, transfer, signal, saved)
  if (!(await verifyDownload(file, pin, signal))) throw new DiscardPartial()
}

/**
 * Verify the stored representation before staging consumes the same open descriptor.
 * @param directory The private downloads slot retained by the current profile.
 * @param pin Exact validated native pin; never selected by the downloader.
 * @param transfer Abort-aware transport and optional progress callback.
 * @param signal The authorized change's stop signal.
 * @param publish Stage and publish from the verified descriptor; retain it unless this succeeds.
 * @returns The acknowledged publication evidence, not readiness.
 */
export async function withProcessingDownload<T>(
  directory: ProcessingProfileDirectory,
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  signal: AbortSignal,
  publish: (file: FileHandle) => Promise<T>,
): Promise<T> {
  try {
    signal.throwIfAborted()
    const name = partialName(pin)
    const placement = partialPlacement(directory, name)
    retireStalePartials(directory, name, signal)
    const completed = await downloadAndPublish(placement, pin, transfer, signal, publish)
    try {
      placement.discard(completed.identity)
    } catch {
      // Publication is already known; leave leftover files for owned cleanup, not republishing.
    }
    return completed.result
  } catch (error) {
    throw processingAssetFailure(error, signal)
  }
}

/**
 * Only transfer verification may reject stored bytes as incompatible, never publication.
 * @param placement The exclusive, pin-specific partial and its ownership proof.
 * @param pin The authorized transfer identity.
 * @param transfer Transfer and progress ports.
 * @param signal The current authorized operation's stop signal.
 * @param publish The owned staging and promotion effect.
 * @returns Acknowledged evidence and the exact partial that can now be cleared.
 */
async function downloadAndPublish<T>(
  placement: ReturnType<typeof partialPlacement>,
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  signal: AbortSignal,
  publish: (file: FileHandle) => Promise<T>,
) {
  await using file = await placement.open()
  const identity = await file.stat({ bigint: true })
  const verify = () => {
    placement.verify(identity)
  }
  verify()
  placement.record(identity)
  const offset = Number(identity.size)
  const saved = {
    offset,
    total: pin.byteLength ?? placement.framing(identity),
    verify,
    recordFraming(size: number) {
      placement.recordFraming(identity, size)
    },
  }
  signal.throwIfAborted()
  transfer.progress?.(offset)
  signal.throwIfAborted()
  try {
    await ensureVerified(file, pin, transfer, signal, saved)
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof DiscardPartial) {
      await file.close()
      signal.throwIfAborted()
      placement.discard(identity, signal)
    }
    throw error
  }
  signal.throwIfAborted()
  await file.sync()
  signal.throwIfAborted()
  verify()
  return { identity, result: await publish(file) }
}
