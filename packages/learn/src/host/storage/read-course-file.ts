import { createHash, type Hash } from 'node:crypto'
import { close, constants, fstatSync, openSync, read } from 'node:fs'
import { promisify } from 'node:util'

import { courseFileError, fileAccessError } from './course-file-errors.ts'
import type { FinalPlacement } from './course-file-placement.ts'
import type { OwnedDirectory } from './owned-directory-chain.ts'
import { formatChecksum } from './record-formats.ts'
import { ownedFinalFile } from './verified-course-file.ts'

const readBytes = promisify(read)
const closeFile = promisify(close)
const READ_CHUNK_SIZE = 64 * 1024
const READ_FLAGS = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
type FileMetadata = FinalPlacement & { byteSize: number; checksum: string }
type ByteRange = { offset: number; length: number }
const isByteIndex = (value: number) => Number.isSafeInteger(value) && value >= 0
const inBounds = ({ offset, length }: ByteRange, size: number) =>
  [offset, length].every(isByteIndex) && length <= size - offset
const matchesChecksum = (hash: Hash | undefined, checksum: string) =>
  !hash || formatChecksum(hash.digest('hex')) === checksum.toLowerCase()

async function readExact(fd: number, { offset, length }: ByteRange, hash?: Hash) {
  const bytes = Buffer.alloc(length)
  for (let filled = 0; filled < length;) {
    const count = Math.min(READ_CHUNK_SIZE, length - filled)
    const { bytesRead } = await readBytes(fd, bytes, filled, count, offset + filled)
    if (bytesRead === 0) return undefined
    hash?.update(bytes.subarray(filled, filled + bytesRead))
    filled += bytesRead
  }
  return bytes
}

/**
 * @param store Directory proof from the selected profile's held store lock.
 * @param courseId The course authorized by the caller.
 * @param file Immutable metadata bound to that profile at ingestion.
 * @param range Optional zero-based offset and exact length, bounded by the recorded size.
 * @returns The verified byte contents of the complete file or exact range.
 */
export async function readCourseFile(
  store: OwnedDirectory,
  courseId: string,
  file: FileMetadata,
  range?: ByteRange,
) {
  const { fileId, byteSize, checksum } = file
  if (range && !inBounds(range, byteSize))
    throw new RangeError('Course file range is outside the recorded size')
  try {
    const placement = ownedFinalFile(store, courseId, file)
    const descriptor = openSync(placement.path, READ_FLAGS)
    try {
      const opened = fstatSync(descriptor, { bigint: true })
      const size = BigInt(byteSize)
      if (placement.verify(opened).size !== size) throw courseFileError(fileId, 'altered')
      const hash = range ? undefined : createHash('sha256')
      const bytes = await readExact(descriptor, range ?? { offset: 0, length: byteSize }, hash)
      if (!bytes || placement.verify(opened).size !== size) throw courseFileError(fileId, 'altered')
      if (!matchesChecksum(hash, checksum)) throw courseFileError(fileId, 'altered')
      return bytes
    } finally {
      await closeFile(descriptor)
    }
  } catch (error) {
    throw fileAccessError(fileId, error)
  }
}
