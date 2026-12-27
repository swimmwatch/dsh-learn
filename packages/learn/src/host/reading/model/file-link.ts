import { courseFilePath } from '../../../shared/course-file-address.ts'
import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import { isCourseId } from '../../library/index.ts'
import type { EntityKind, StorageUnavailableReason } from '../../types.ts'

export { COURSE_FILE_PREFIX } from '../../../shared/course-file-address.ts'

export const DOWNLOAD_PARAMETER = 'download'
export const DOWNLOAD_VALUE = '1'

export type CourseFileUse = { courseId: string; fileId: string } & (
  { kind: 'structured-image' } | { kind: 'material-original' | 'material-result'; erased: boolean }
)

export const requiredCourseFileUse = (role: string): CourseFileUse['kind'] | undefined => {
  if (role === 'step-media') return 'structured-image'
  if (role === 'material-original' || role === 'material-result') return role
  return undefined
}

/**
 * @param file Course-scoped metadata and, when needed, evidence of its owning use.
 * @returns Whether this workflow may open or link the file; MIME does not establish ownership.
 */
export function isBrowserCourseFile(file: LinkFacts) {
  const { audience, role, courseId, fileId, use } = file
  if (audience !== 'browser') return false
  const required = requiredCourseFileUse(role)
  if (!required) return role === 'icon' || role === 'dataset' || role === 'answer'
  if (!use || use.kind !== required || use.courseId !== courseId || use.fileId !== fileId)
    return false
  return use.kind === 'structured-image' || !use.erased
}

/**
 * @param name The stored display name, independent of the stored file's placement.
 * @returns A normalized download basename for both the public link and the response.
 */
export function safeCourseFileName(name: string) {
  const separator = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'))
  const basename = name.slice(separator + 1)
  // Unicode mode matches lone surrogates, not the halves of a valid code point.
  const cleaned = basename.replaceAll(/[\uD800-\uDFFF\p{Cc}:*?"<>|]/gu, '_').trim()
  const stem = cleaned.replace(/^[. ]+|[. ]+$/g, '')
  // Treat a sole suffix as an empty stem, without discarding the original extension.
  if (/^\.[^. ]+$/.test(cleaned)) return `file${cleaned}`
  return stem || 'file'
}

type LinkFacts = {
  courseId: string
  fileId: string
  audience: 'browser' | 'server'
  role: string
  use?: CourseFileUse | undefined
  fileName: string
  mediaType: string
  byteSize: number
}

export type ByteSelection = { offset: number; length: number }
export type OpenedCourseFile = {
  byteSize: number
  readPrefix(maxBytes: number): Promise<Uint8Array>
  // Calling stream transfers descriptor ownership, including EOF, error and cancellation.
  stream(selection?: ByteSelection): ReadableStream<Uint8Array>
  dispose(): Promise<void>
}
export type CourseFileCandidate = LinkFacts & {
  open(signal: AbortSignal): Promise<OpenedCourseFile>
  // A published-use or erasure decision can change while the body is being prepared.
  isVisible?: (() => boolean) | undefined
}
export type CourseFileDiagnostic = boolean | RecordReadReason
export type CourseFileFacts = {
  kind: 'ready'
  // Storage shutdown is distinct from cancellation by the request, peer or route mount.
  opening?: AbortSignal
  readCourse(courseId: string):
    | {
        kind: 'active'
        diagnostic(): CourseFileDiagnostic
        file(fileId: string): CourseFileCandidate | undefined
      }
    | { kind: 'course-not-found' }
    | { kind: 'course-deleting'; cleanupFailed: boolean }
    | { kind: 'course-unreadable'; reason: RecordReadReason }
}

type StorageFailure = { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
export type CourseFileAccess = CourseFileFacts | StorageFailure
export type FileAccessFailure =
  | StorageFailure
  | {
      kind: 'content-unavailable'
      entity: EntityKind
      id: string
      reason: RecordReadReason | 'missing' | 'altered' | 'unreadable'
    }

/**
 * @param file Verified browser file metadata for the owning course, before projection.
 * @param downloadable Whether the product permits presenting a download action.
 * @param action Which address the caller needs; the ordinary FileLink uses open.
 * @returns Only public file link fields, or null if the requested action is not available.
 */
export function projectCourseFileLink(
  file: LinkFacts,
  downloadable: boolean,
  action: 'open' | 'download' = 'open',
) {
  const { courseId, fileId, fileName, mediaType, byteSize } = file
  if (!isBrowserCourseFile(file) || !isCourseId(courseId) || !isCourseId(fileId)) return null
  if (action === 'download' && !downloadable) return null
  const query = action === 'download' ? `?${DOWNLOAD_PARAMETER}=${DOWNLOAD_VALUE}` : ''
  const url = `${courseFilePath(courseId, fileId)}${query}`
  return { fileId, url, fileName: safeCourseFileName(fileName), mediaType, byteSize, downloadable }
}
