import type { PublishedCourseStore } from '../../library/index.ts'
import { courseFileError, fileAccessError } from '../../storage/course-file-errors.ts'
import {
  bindCourseFilePlacement,
  type FinalPlacement,
} from '../../storage/course-file-placement.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import {
  type CourseFileCandidate,
  type CourseFileFacts,
  type CourseFileUse,
  type FileAccessFailure,
  type OpenedCourseFile,
  requiredCourseFileUse,
} from '../model/file-link.ts'
import { courseFileKey } from './course-file-record.ts'
import { readCourseFileMetadata } from './course-file-repository.ts'
import { readCourseDiagnostic, readCourseState } from './course-read-facts.ts'

type Metadata = NonNullable<ReturnType<typeof readCourseFileMetadata>>
type OpenFile = (file: Metadata & FinalPlacement, signal: AbortSignal) => Promise<OpenedCourseFile>
type ReadUse = (file: Pick<Metadata, 'courseId' | 'fileId' | 'role'>) => CourseFileUse | undefined

/**
 * @param store The ready native domain in the same profile as the held directory.
 * @param report Metadata-only diagnostics for unreadable course records.
 * @param directory Proof from that opening's profile lock.
 * @param open The injected verified byte owner, using an already bound placement.
 * @param readUse The trusted same-opening metadata owner (absent until composed).
 * @returns Scoped course, diagnostic and file metadata facts with a deferred opener.
 */
export function bindCourseFileAccess(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  directory: OwnedDirectory,
  open: OpenFile,
  readUse?: ReadUse,
): CourseFileFacts {
  const readFile = (courseId: string, fileId: string): CourseFileCandidate | undefined => {
    const key = courseFileKey(courseId, fileId)
    const raw = readConfirmed(() => store.table('course_files').get(key))
    if (raw === undefined) return undefined
    const data = readCourseFileMetadata(key, raw)
    if (!data) throw courseFileError(fileId, 'unreadable')
    const { role, audience, fileName, mediaType, byteSize } = data
    const requiredUse = audience === 'browser' ? requiredCourseFileUse(role) : undefined
    return {
      courseId,
      fileId,
      role,
      audience,
      use: requiredUse ? readUse?.({ courseId, fileId, role }) : undefined,
      fileName,
      mediaType,
      byteSize,
      async open(signal) {
        signal.throwIfAborted()
        try {
          return await open(bindCourseFilePlacement(directory, data), signal)
        } catch (error) {
          signal.throwIfAborted()
          throw fileAccessError(fileId, error)
        }
      },
    }
  }
  return {
    kind: 'ready',
    readCourse(courseId) {
      const state = readConfirmed(() => readCourseState(store, courseId, report))
      if (state.kind !== 'active') return state
      return {
        kind: 'active',
        file: (fileId) => readFile(courseId, fileId),
        diagnostic: () => readConfirmed(() => readCourseDiagnostic(store, state.course, report)),
      }
    },
  }
}

/**
 * @param error The typed failure from the ready binding or its verified byte owner.
 * @returns Only public read failure facts; unrelated exceptions remain exceptional.
 */
export function fileAccessFailure(error: unknown): FileAccessFailure {
  if (!(error instanceof StoreError)) throw error
  const failure = error.outcome
  if (failure.kind === 'write-failed') throw error
  return failure
}
