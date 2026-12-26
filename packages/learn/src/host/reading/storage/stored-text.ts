import { Readable } from 'node:stream'

import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { stageCourseFile } from '../../storage/stage-course-file.ts'
import { courseFileError, fileAccessError } from '../../storage/verified-course-file.ts'
import { createCourseFileRepository } from './course-file-repository.ts'
import {
  EXCERPT_CODE_POINT_LIMIT,
  INLINE_CODE_POINT_LIMIT,
  type StoredText,
} from './stored-text-schema.ts'

const textDisplay = {
  role: 'record-text',
  audience: 'server',
  fileName: 'text.txt',
  mediaType: 'text/plain',
} as const

function measure(text: string) {
  let length = 0
  let excerpt = ''
  for (const point of text) {
    if (length < EXCERPT_CODE_POINT_LIMIT) excerpt += point
    length += 1
  }
  return { length, excerpt }
}

/**
 * @param directory Proof from the held profile lock.
 * @param writer Guarded access to the matching native store.
 * @returns Internal read and write operations for complete text.
 */
export function createStoredText(
  directory: OwnedDirectory,
  writer: ReturnType<typeof createRecordWriter>,
) {
  const files = createCourseFileRepository(directory, writer)
  return {
    async write(courseId: string, text: string, signal?: AbortSignal): Promise<StoredText> {
      const { length, excerpt } = measure(text)
      if (length <= INLINE_CODE_POINT_LIMIT) return { kind: 'inline', text }
      // In Unicode mode, only unpaired surrogate code points match this range.
      if (/[\uD800-\uDFFF]/u.test(text)) throw new TypeError('Stored text must be valid Unicode')
      writer.requireCourseMutation(courseId)
      const source = Readable.from([Buffer.from(text, 'utf8')])
      const file = await stageCourseFile(directory, courseId, source, textDisplay)
      if (!(await files.confirm(file, signal))) signal?.throwIfAborted()
      return { kind: 'file', fileId: file.fileId, length, checksum: file.checksum, excerpt }
    },
    async read(courseId: string, value: StoredText): Promise<string> {
      if (value.kind === 'inline') return value.text
      const { fileId, checksum, length } = value
      try {
        const file = files.read(courseId, fileId)
        if (file.checksum.toLowerCase() !== checksum.toLowerCase())
          throw courseFileError(fileId, 'altered')
        const text = (await readCourseFile(directory, courseId, file)).toString('utf8')
        if (measure(text).length !== length) throw courseFileError(fileId, 'altered')
        return text
      } catch (error) {
        throw fileAccessError(fileId, error)
      }
    },
  }
}
