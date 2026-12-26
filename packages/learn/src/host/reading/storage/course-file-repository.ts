import { bindCourseFilePlacement } from '../../storage/course-file-placement.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { classifyRecord, type RecordContract } from '../../storage/record-envelope.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { courseFileError } from '../../storage/verified-course-file.ts'
import { courseFileKey, parseCourseFileRecord } from './course-file-record.ts'

const table = 'course_files'
type CourseFileRecord = NonNullable<ReturnType<typeof parseCourseFileRecord>>

const courseFileContract: RecordContract<CourseFileRecord> = {
  version: nativeDomain.tables[table].recordVersion,
  parse: parseCourseFileRecord,
  ownerOf: ({ courseId }) => courseId,
}

/**
 * @param key The candidate's canonical file key.
 * @param metadata The exact metadata observed for that key, if present.
 * @param file The expected size, checksum and placement of the file.
 * @returns Whether any present metadata is readable and agrees with the file.
 */
export function matchesCourseFileMetadata(
  key: string,
  metadata: unknown,
  file: Pick<CourseFileRecord, 'relativePath' | 'checksum' | 'byteSize'>,
): boolean {
  if (metadata === undefined) return true
  const row = classifyRecord(key, metadata, courseFileContract)
  if (row.kind !== 'readable') return false
  return (['relativePath', 'checksum', 'byteSize'] as const).every(
    (field) => row.data[field] === file[field],
  )
}

/**
 * @param directory Proof from the held profile lock.
 * @param writer Guarded access to the matching native store.
 * @returns File metadata operations for this profile opening.
 */
export function createCourseFileRepository(
  directory: OwnedDirectory,
  writer: ReturnType<typeof createRecordWriter>,
) {
  return {
    async confirm(data: CourseFileRecord) {
      const { courseId, fileId } = data
      const key = courseFileKey(courseId, fileId)
      const value = { v: courseFileContract.version, owner: courseId, data }
      // With no cancellation signal, the guarded writer either acknowledges or throws.
      await writer.write({ table, key, courseId, value, contract: courseFileContract })
    },
    read(courseId: string, fileId: string) {
      const key = courseFileKey(courseId, fileId)
      const raw = writer.read(table, key)
      if (raw === undefined) throw courseFileError(fileId, 'missing')
      const record = classifyRecord(key, raw, courseFileContract)
      if (record.kind !== 'readable') throw courseFileError(fileId, 'unreadable')
      return bindCourseFilePlacement(directory, record.data)
    },
  }
}
