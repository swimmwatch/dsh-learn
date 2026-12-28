import { createHash } from 'node:crypto'
import { type BigIntStats, constants, readdirSync, unlinkSync } from 'node:fs'
import { type FileHandle, open } from 'node:fs/promises'
import { join } from 'node:path'

import {
  assetIdentity,
  ProcessingAssetFailure,
  processingAssetFailure,
  type ProcessingProfileDirectory,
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
  directory.verify()
  const initial = assetIdentity(path)
  if (initial) {
    if (!initial.isFile() || initial.nlink !== 1n) throw new ProcessingAssetFailure('ownership')
    requireAssetOwnership(directory, name, proof, initial)
  } else if (assetIdentity(proof)) throw new ProcessingAssetFailure('ownership')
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
    discard(identity: BigIntStats, signal?: AbortSignal) {
      requireAssetOwnership(directory, name, proof, identity)
      verify(identity)
      signal?.throwIfAborted()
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

function requestDownload(pin: NativeProcessingPin, offset: number, signal: AbortSignal) {
  const headers = new Headers({ 'Accept-Encoding': 'identity' })
  if (offset > 0 && pin.byteLength !== null)
    headers.set('Range', `${BYTE_RANGE_UNIT}=${String(offset)}-${String(pin.byteLength - 1)}`)
  return new Request(pin.url, { headers, redirect: 'error', signal })
}

function responseLength(response: Response, size: number | null, offset: number): number | null {
  // HTTP/transport refusal describes this attempt, not the already saved bytes.
  if (response.status !== OK && response.status !== PARTIAL_CONTENT)
    throw new ProcessingAssetFailure('transfer-unavailable')
  const range = response.headers.get('Content-Range')
  const encoding = response.headers.get('Content-Encoding')
  const length = response.headers.get('Content-Length')
  if (encoding !== null && encoding !== 'identity') throw new DiscardPartial()
  const resumed = size !== null && offset > 0
  const expectedStatus = resumed ? PARTIAL_CONTENT : OK
  const expectedRange = resumed
    ? `${BYTE_RANGE_UNIT} ${String(offset)}-${String(size - 1)}/${String(size)}`
    : null
  if (response.status !== expectedStatus || range !== expectedRange) throw new DiscardPartial()
  return framedLength(length, size, offset)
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
 * @param request The exact URL, range and operation abort signal.
 * @param transfer The controlled transfer port.
 * @param size The pin's descriptive length, if known.
 * @param offset The requested start in the representation.
 * @returns A stream with its independently checked response framing.
 */
async function requestBody(
  request: Request,
  transfer: ProcessingTransfer,
  size: number | null,
  offset: number,
) {
  request.signal.throwIfAborted()
  let reply: Response
  try {
    reply = await transfer.transport(request)
  } catch {
    throw new ProcessingAssetFailure('transfer-unavailable')
  }
  const body = reply.body
  try {
    request.signal.throwIfAborted()
    if (body === null) throw new ProcessingAssetFailure('transfer-unavailable')
    const expected = responseLength(reply, size, offset)
    return { body, expected }
  } catch (error) {
    void body?.cancel().catch(() => undefined)
    throw error
  }
}

async function* transferChunks(body: ReadableStream<Uint8Array>) {
  try {
    yield* body
  } catch {
    throw new ProcessingAssetFailure('transfer-unavailable')
  }
}

async function prepareTransferFile(
  body: ReadableStream<Uint8Array>,
  file: FileHandle,
  reset: boolean,
  verify: () => void,
  signal: AbortSignal,
) {
  try {
    signal.throwIfAborted()
    if (!reset) return
    verify()
    signal.throwIfAborted()
    await file.truncate(0)
    signal.throwIfAborted()
  } catch (error) {
    void body.cancel().catch(() => undefined)
    throw error
  }
}

/**
 * Resume a known interval, or restart an unframed prefix only once a full reply is accepted.
 * @param file The owned open append descriptor.
 * @param pin The exact expected complete representation.
 * @param transfer The controlled abort-aware transport and optional progress callback.
 * @param signal The authorized change's stop signal.
 * @param offset The already saved length for this exact pin.
 * @param verify Check the original file and directory identities before a write.
 */
async function appendDownload(
  file: FileHandle,
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  signal: AbortSignal,
  offset: number,
  verify: () => void,
) {
  let length = pin.byteLength === null ? 0 : offset
  const request = requestDownload(pin, length, signal)
  const { body, expected } = await requestBody(request, transfer, pin.byteLength, length)
  const reset = length !== offset
  await prepareTransferFile(body, file, reset, verify, signal)
  for await (const chunk of transferChunks(body)) {
    signal.throwIfAborted()
    verify()
    const after = length + chunk.byteLength
    if (!Number.isSafeInteger(after)) throw new DiscardPartial()
    if (expected !== null && after > expected) throw new DiscardPartial()
    signal.throwIfAborted()
    await file.writeFile(chunk)
    signal.throwIfAborted()
    length = after
    transfer.progress?.(length)
    signal.throwIfAborted()
  }
  signal.throwIfAborted()
  if (expected !== null && length !== expected)
    throw new ProcessingAssetFailure('transfer-unavailable')
}

async function verifyDownload(file: FileHandle, pin: NativeProcessingPin, signal: AbortSignal) {
  const hash = createHash('sha256')
  let length = 0
  const { byteLength } = pin
  for await (const chunk of processingBytes(file, signal)) {
    length += chunk.byteLength
    if (byteLength !== null && length > byteLength) return false
    hash.update(chunk)
  }
  return (byteLength === null || length === byteLength) && hash.digest('hex') === pin.sha256
}

async function ensureVerified(
  file: FileHandle,
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  signal: AbortSignal,
  offset: number,
  verify: () => void,
) {
  const { byteLength } = pin
  if (!Number.isSafeInteger(offset)) throw new DiscardPartial()
  if (byteLength !== null && offset > byteLength) throw new DiscardPartial()
  // A matching digest proves a complete unknown-size file without a second request.
  const couldBeComplete = byteLength === null ? offset > 0 : offset === byteLength
  if (couldBeComplete && (await verifyDownload(file, pin, signal))) return
  if (offset === byteLength) throw new DiscardPartial()
  await appendDownload(file, pin, transfer, signal, offset, verify)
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
  signal.throwIfAborted()
  transfer.progress?.(offset)
  signal.throwIfAborted()
  try {
    await ensureVerified(file, pin, transfer, signal, offset, verify)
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
