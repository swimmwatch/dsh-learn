import { courseFileError } from '../../storage/course-file-errors.ts'
import { bindCourseFilePlacement } from '../../storage/course-file-placement.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { classifyRecord, type RecordContract } from '../../storage/record-envelope.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { courseFileKey, parseCourseFileRecord } from './course-file-record.ts'

const table = 'course_files'
type CourseFileRecord = NonNullable<ReturnType<typeof parseCourseFileRecord>>

const courseFileContract: RecordContract<CourseFileRecord> = {
  version: nativeDomain.tables[table].recordVersion,
  parse: parseCourseFileRecord,
  ownerOf: ({ courseId }) => courseId,
}
export const readCourseFileMetadata = (key: string, raw: unknown) => {
  const row = classifyRecord(key, raw, courseFileContract)
  return row.kind === 'readable' ? row.data : undefined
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
  const data = readCourseFileMetadata(key, metadata)
  if (!data) return false
  return (['relativePath', 'checksum', 'byteSize'] as const).every(
    (field) => data[field] === file[field],
  )
}

/**
 * @param directory Proof from the held profile lock.
 * @param writer Guarded access to the matching native store.
 * @param publication The feature scope when file placement belongs to a material publication.
 * @returns File metadata operations for this profile opening.
 */
export function createCourseFileRepository(
  directory: OwnedDirectory,
  writer: ReturnType<typeof createRecordWriter>,
  publication?: 'material',
) {
  return {
    confirm(data: CourseFileRecord, signal?: AbortSignal) {
      const { courseId, fileId } = data
      const key = courseFileKey(courseId, fileId)
      const value = { v: courseFileContract.version, owner: courseId, data }
      const materialPublication = publication === 'material' ? true : undefined
      return writer.write({
        table,
        key,
        courseId,
        value,
        contract: courseFileContract,
        signal,
        materialPublication,
      })
    },
    read(courseId: string, fileId: string) {
      const key = courseFileKey(courseId, fileId)
      const raw = writer.read(table, key)
      if (raw === undefined) throw courseFileError(fileId, 'missing')
      const data = readCourseFileMetadata(key, raw)
      if (!data) throw courseFileError(fileId, 'unreadable')
      return bindCourseFilePlacement(directory, data)
    },
  }
}
