import { constants } from 'node:fs'
import { type FileHandle, open } from 'node:fs/promises'

import { courseFileError, fileAccessError } from './course-file-errors.ts'
import type { FinalPlacement } from './course-file-placement.ts'
import type { OwnedDirectory } from './owned-directory-chain.ts'
import { ownedCourseFile } from './verified-course-file.ts'

const READ_FLAGS = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
const CHUNK_SIZE = 64 * 1024
const isByteCount = (value: number) => Number.isSafeInteger(value) && value >= 0

type ByteSelection = Readonly<{ offset: number; length: number }>

/**
 * Keep prefix inspection and body delivery on the verified descriptor: reopening
 * the path could read a different file.
 * @param descriptor The verified handle whose ownership passes to this opening.
 * @param fileId The stored identity to report on read and close failures.
 * @param byteSize The verified extent used to bound prefix and body reads.
 * @param signal Cancellation that applies even before a body is selected.
 * @returns An opening whose `closed` promise resolves after the close attempt, even if it fails.
 */
function fileBody(descriptor: FileHandle, fileId: string, byteSize: number, signal?: AbortSignal) {
  let release!: () => void
  const closed = new Promise<void>((resolve) => {
    release = resolve
  })
  let closing: Promise<void> | undefined
  let activeBody: ReadableStreamDefaultController<Uint8Array> | undefined
  const close = () => {
    signal?.removeEventListener('abort', abort)
    closing ??= descriptor
      .close()
      .catch((error: unknown) => {
        throw fileAccessError(fileId, error)
      })
      .finally(release)
    return closing
  }
  const stopBody = (reason: unknown) => {
    activeBody?.error(reason)
    activeBody = undefined
    return close()
  }
  const abort = () => {
    void stopBody(signal?.reason).catch(() => undefined)
  }
  const requireOpen = () => {
    signal?.throwIfAborted()
    if (closing) throw courseFileError(fileId, 'unreadable')
  }
  const readExact = async (position: number, length: number) => {
    const bytes = new Uint8Array(length)
    try {
      for (let filled = 0; filled < length;) {
        requireOpen()
        const { bytesRead } = await descriptor.read(
          bytes,
          filled,
          length - filled,
          position + filled,
        )
        requireOpen()
        if (bytesRead === 0) throw courseFileError(fileId, 'altered')
        filled += bytesRead
      }
      return bytes
    } catch (error) {
      await close().catch(() => undefined)
      signal?.throwIfAborted()
      throw fileAccessError(fileId, error)
    }
  }
  signal?.addEventListener('abort', abort, { once: true })
  return {
    byteSize,
    closed,
    async readPrefix(maxBytes: number) {
      requireOpen()
      if (!isByteCount(maxBytes) || maxBytes > CHUNK_SIZE)
        throw new RangeError('Course file prefix exceeds the read limit')
      return readExact(0, Math.min(maxBytes, byteSize))
    },
    /**
     * Withhold the last chunk until the descriptor closes so a close failure or
     * late request abort cannot look like successful completion.
     * @param selection The byte range to deliver; omission selects the entire file.
     * @param selection.offset Absolute byte position, independent of prefix reads.
     * @param selection.length Bytes to deliver; zero still retires the opening.
     * @returns A demand-driven body that takes over descriptor retirement from the caller.
     */
    stream({ offset, length }: ByteSelection = { offset: 0, length: byteSize }) {
      requireOpen()
      if (!isByteCount(offset) || !isByteCount(length) || length > byteSize - offset)
        throw new RangeError('Course file range is outside the recorded size')
      if (activeBody) throw new Error('Course file stream was already selected')
      let position = offset
      const end = offset + length
      return new ReadableStream<Uint8Array>(
        {
          start(controller) {
            activeBody = controller
          },
          async pull(controller) {
            try {
              const count = Math.min(CHUNK_SIZE, end - position)
              const chunk = count === 0 ? undefined : await readExact(position, count)
              position += count
              const finished = position === end
              if (finished) {
                await close()
                signal?.throwIfAborted()
              }
              if (chunk) controller.enqueue(chunk)
              if (finished) controller.close()
            } catch (error) {
              controller.error(error)
              await close().catch(() => undefined)
            } finally {
              if (position === end || closing) activeBody = undefined
            }
          },
          cancel() {
            activeBody = undefined
            return close()
          },
        },
        // A paused consumer must not advance the file read.
        { highWaterMark: 0 },
      )
    },
    dispose() {
      return stopBody(courseFileError(fileId, 'unreadable'))
    },
  }
}

/**
 * Opens one course-owned descriptor for prefix inspection and one exact body stream.
 * @param store Directory proof from the selected profile's held store lock.
 * @param courseId The course authorized by the caller.
 * @param file Immutable metadata bound to that profile at ingestion.
 * @param signal The request lifetime, including before a body is selected.
 * @returns A verified file body to stream or dispose, without exposing its path.
 */
export async function openCourseFile(
  store: OwnedDirectory,
  courseId: string,
  file: FinalPlacement & { readonly byteSize: number },
  signal?: AbortSignal,
) {
  const { fileId, byteSize } = file
  signal?.throwIfAborted()
  try {
    const placement = ownedCourseFile(store, courseId, file)
    const descriptor = await open(placement.path, READ_FLAGS)
    try {
      const opened = await descriptor.stat({ bigint: true })
      const current = placement.verify(opened)
      if (!isByteCount(byteSize)) throw courseFileError(fileId, 'altered')
      const expected = BigInt(byteSize)
      if (opened.size !== expected || current.size !== expected)
        throw courseFileError(fileId, 'altered')
      signal?.throwIfAborted()
      return fileBody(descriptor, fileId, byteSize, signal)
    } catch (error) {
      await descriptor.close().catch(() => undefined)
      throw error
    }
  } catch (error) {
    signal?.throwIfAborted()
    throw fileAccessError(fileId, error)
  }
}
