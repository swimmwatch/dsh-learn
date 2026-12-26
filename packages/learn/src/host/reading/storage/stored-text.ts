import { Readable } from 'node:stream'

import { courseFileError, fileAccessError } from '../../storage/course-file-errors.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { stageCourseFile } from '../../storage/stage-course-file.ts'
import { createCourseFileRepository } from './course-file-repository.ts'
import {
  INLINE_CODE_POINT_LIMIT,
  measureStoredText,
  type StoredText,
} from './stored-text-schema.ts'

const textDisplay = {
  role: 'record-text',
  audience: 'server',
  fileName: 'text.txt',
  mediaType: 'text/plain',
} as const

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
    async write(
      courseId: string,
      text: string,
      signal?: AbortSignal,
    ): Promise<{
      value: StoredText
      retire?: () => void
    }> {
      const { length, excerpt } = measureStoredText(text)
      if (length <= INLINE_CODE_POINT_LIMIT) return { value: { kind: 'inline', text } }
      // In Unicode mode, only unpaired surrogate code points match this range.
      if (/[\uD800-\uDFFF]/u.test(text)) throw new TypeError('Stored text must be valid Unicode')
      writer.requireCourseMutation(courseId)
      const source = Readable.from([Buffer.from(text, 'utf8')])
      const { file, retire } = await stageCourseFile(directory, courseId, source, textDisplay)
      if (!(await files.confirm(file, signal))) signal?.throwIfAborted()
      const { fileId, checksum } = file
      return { value: { kind: 'file', fileId, length, checksum, excerpt }, retire }
    },
    async read(courseId: string, value: StoredText): Promise<string> {
      if (value.kind === 'inline') return value.text
      const { fileId, checksum, length } = value
      try {
        const file = files.read(courseId, fileId)
        if (file.checksum.toLowerCase() !== checksum.toLowerCase())
          throw courseFileError(fileId, 'altered')
        const text = (await readCourseFile(directory, courseId, file)).toString('utf8')
        if (measureStoredText(text).length !== length) throw courseFileError(fileId, 'altered')
        return text
      } catch (error) {
        throw fileAccessError(fileId, error)
      }
    },
  }
}
