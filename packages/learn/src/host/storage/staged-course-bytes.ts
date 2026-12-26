import { createHash } from 'node:crypto'
import { fsync, read, writeFile } from 'node:fs'
import { promisify } from 'node:util'

import { formatChecksum } from './record-formats.ts'

const VERIFY_BUFFER_SIZE = 64 * 1024
const readBytes = promisify(read)
const writeBytes = promisify(writeFile)
const flush = promisify(fsync)

async function matchesWrittenBytes(file: number, size: number, digest: string) {
  const hash = createHash('sha256')
  const buffer = Buffer.alloc(VERIFY_BUFFER_SIZE)
  let position = 0
  while (position <= size) {
    const length = Math.min(buffer.length, size - position + 1)
    const { bytesRead } = await readBytes(file, buffer, 0, length, position)
    if (bytesRead === 0) return position === size && hash.digest('hex') === digest
    hash.update(buffer.subarray(0, bytesRead))
    position += bytesRead
  }
  return false
}

/**
 * @param file The open, exclusively created staging file.
 * @param source The bytes supplied by the caller.
 * @param assertWritable Check that the open inode still belongs to the retained placement.
 * @returns The size and digest shared by the source and the completely written bytes.
 */
export async function writeVerifiedCourseBytes(
  file: number,
  source: AsyncIterable<Uint8Array>,
  assertWritable: () => void,
) {
  const hash = createHash('sha256')
  let byteSize = 0
  for await (const chunk of source) {
    const bytes = Buffer.from(chunk)
    assertWritable()
    await writeBytes(file, bytes)
    hash.update(bytes)
    byteSize += bytes.byteLength
  }
  assertWritable()
  await flush(file)
  const digest = hash.digest('hex')
  if (!(await matchesWrittenBytes(file, byteSize, digest)))
    throw new Error('Staged course file differs from the stream')
  return { byteSize, checksum: formatChecksum(digest) }
}
