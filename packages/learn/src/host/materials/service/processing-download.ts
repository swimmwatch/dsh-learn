import { createHash } from 'node:crypto'
import { type BigIntStats, constants, readdirSync, unlinkSync } from 'node:fs'
import { type FileHandle, open } from 'node:fs/promises'
import { join } from 'node:path'

import {
  assetIdentity,
  ProcessingAssetFailure,
  type ProcessingProfileDirectory,
  sameAssetIdentity,
} from './processing-asset-layout.ts'

export interface NativeProcessingPin {
  readonly url: string
  readonly byteLength: number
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
  if (!Number.isSafeInteger(pin.byteLength) || pin.byteLength <= 0)
    throw new ProcessingAssetFailure('Invalid artifact pin')
  if (!SHA256_HEX.test(pin.sha256)) throw new ProcessingAssetFailure('Invalid artifact pin')
  const address = URL.parse(pin.url)
  if (
    !address ||
    address.protocol !== 'https:' ||
    address.username ||
    address.password ||
    address.hash
  )
    throw new ProcessingAssetFailure('Invalid artifact pin')
}

function partialName(pin: NativeProcessingPin) {
  const key = createHash('sha256').update(JSON.stringify([pin.url, pin.byteLength, pin.sha256]))
  return `pin-${key.digest('hex')}.part`
}

function retireStalePartials(directory: ProcessingProfileDirectory, keep: string) {
  directory.verify()
  for (const name of readdirSync(directory.path)) {
    if (name === keep || !PARTIAL_NAME.test(name)) continue
    const path = join(directory.path, name)
    const current = assetIdentity(path)
    // Only the private slot's own pin files are retired; never follow aliases.
    if (current?.isFile() && current.nlink === 1n) unlinkSync(path)
  }
}

class DiscardPartial extends ProcessingAssetFailure {}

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
  directory.verify()
  const initial = assetIdentity(path)
  if (initial && (!initial.isFile() || initial.nlink !== 1n))
    throw new ProcessingAssetFailure('Unowned partial')
  const verify = (identity: BigIntStats) => {
    directory.verify()
    const current = assetIdentity(path)
    if (current?.nlink !== 1n) throw new ProcessingAssetFailure('Unowned partial')
    const sameOpenedFile = sameAssetIdentity(identity, initial ?? current)
    const sameCurrentFile = sameAssetIdentity(identity, current)
    if (!sameOpenedFile || !sameCurrentFile) throw new ProcessingAssetFailure('Unowned partial')
  }
  return {
    open: () =>
      open(
        path,
        initial ? OPEN_PARTIAL : OPEN_PARTIAL | constants.O_CREAT | constants.O_EXCL,
        0o600,
      ),
    verify,
    discard(identity: BigIntStats) {
      verify(identity)
      unlinkSync(path)
    },
  }
}

function requestDownload(pin: NativeProcessingPin, offset: number, signal: AbortSignal) {
  const headers = new Headers({ 'Accept-Encoding': 'identity' })
  if (offset > 0)
    headers.set('Range', `${BYTE_RANGE_UNIT}=${String(offset)}-${String(pin.byteLength - 1)}`)
  return new Request(pin.url, { headers, redirect: 'error', signal })
}

function validResponse(response: Response, size: number, offset: number) {
  const range = response.headers.get('Content-Range')
  const encoding = response.headers.get('Content-Encoding')
  const length = response.headers.get('Content-Length')
  if (encoding !== null && encoding !== 'identity') return false
  if (length !== null && length !== String(size - offset)) return false
  if (offset === 0) return response.status === OK && range === null
  return (
    response.status === PARTIAL_CONTENT &&
    range === `${BYTE_RANGE_UNIT} ${String(offset)}-${String(size - 1)}/${String(size)}`
  )
}

/**
 * An invalid response is discarded without appending; an interruption preserves the prefix.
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
  const request = requestDownload(pin, offset, signal)
  const response = await transfer.transport(request)
  const body = response.body
  if (!validResponse(response, pin.byteLength, offset) || body === null) {
    await body?.cancel().catch(() => undefined)
    throw new DiscardPartial('Invalid artifact response')
  }
  let length = offset
  for await (const chunk of body) {
    signal.throwIfAborted()
    verify()
    if (chunk.byteLength > pin.byteLength - length) throw new DiscardPartial('Oversized artifact')
    await file.writeFile(chunk)
    length += chunk.byteLength
    transfer.progress?.(length)
    signal.throwIfAborted()
  }
  signal.throwIfAborted()
  if (length !== pin.byteLength) throw new ProcessingAssetFailure('Incomplete artifact transfer')
}

async function verifyDownload(file: FileHandle, pin: NativeProcessingPin, signal: AbortSignal) {
  const hash = createHash('sha256')
  let length = 0
  for await (const chunk of processingBytes(file, signal)) {
    length += chunk.byteLength
    if (length > pin.byteLength) throw new DiscardPartial('Artifact integrity check failed')
    hash.update(chunk)
  }
  if (length !== pin.byteLength || hash.digest('hex') !== pin.sha256)
    throw new DiscardPartial('Artifact integrity check failed')
}

/**
 * Verify the stored representation before staging consumes the same open descriptor.
 * @param directory The private downloads slot retained by the current profile.
 * @param pin Exact validated native pin; never selected by the downloader.
 * @param transfer Abort-aware transport and optional progress callback.
 * @param signal The authorized change's stop signal.
 * @param consume Stage bytes from the verified descriptor, without publishing them yet.
 */
export async function withProcessingDownload(
  directory: ProcessingProfileDirectory,
  pin: NativeProcessingPin,
  transfer: ProcessingTransfer,
  signal: AbortSignal,
  consume: (file: FileHandle) => Promise<void>,
): Promise<void> {
  const name = partialName(pin)
  retireStalePartials(directory, name)
  const placement = partialPlacement(directory, name)
  let identity: BigIntStats | undefined
  const transferAndConsume = async () => {
    await using file = await placement.open()
    const current = await file.stat({ bigint: true })
    const verify = () => {
      placement.verify(current)
    }
    verify()
    identity = current
    const offset = Number(current.size)
    transfer.progress?.(offset)
    signal.throwIfAborted()
    if (offset < pin.byteLength) await appendDownload(file, pin, transfer, signal, offset, verify)
    await file.sync()
    await verifyDownload(file, pin, signal)
    verify()
    await consume(file)
    return current
  }
  try {
    const completed = await transferAndConsume()
    placement.discard(completed)
  } catch (error) {
    if (identity && error instanceof DiscardPartial) placement.discard(identity)
    throw error
  }
}
