import { RECORD_READ_REASON } from '../../../shared/course-read-errors.ts'
import {
  applyRecipientDiagnostic,
  courseRecordContract,
  type PublishedCourseStore,
  readRecipientDiagnostics,
} from '../../library/index.ts'
import { courseFileError, fileAccessError } from '../../storage/course-file-errors.ts'
import {
  bindCourseFilePlacement,
  type FinalPlacement,
} from '../../storage/course-file-placement.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { classifyRecord, type UnreadableRecord } from '../../storage/record-envelope.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type {
  CourseFileCandidate,
  CourseFileDiagnostic,
  CourseFileFacts,
  FileAccessFailure,
  OpenedCourseFile,
} from '../model/file-link.ts'
import { courseFileKey } from './course-file-record.ts'
import { readCourseFileMetadata } from './course-file-repository.ts'

type Metadata = NonNullable<ReturnType<typeof readCourseFileMetadata>>
type OpenFile = (file: Metadata & FinalPlacement, signal: AbortSignal) => Promise<OpenedCourseFile>

const readReason = (problem: UnreadableRecord['problem']) =>
  problem === 'damaged' ? RECORD_READ_REASON.damaged : RECORD_READ_REASON.newer

function readDiagnostic(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  data: { courseId: string; title: string; origin: { kind: 'package' | 'created' } },
): CourseFileDiagnostic {
  const { courseId, title, origin } = data
  const facts = origin.kind === 'package' ? readRecipientDiagnostics(store, report) : undefined
  const result = applyRecipientDiagnostic(
    { courseId, title, origin: origin.kind },
    facts?.get(courseId),
  )
  return 'problem' in result ? readReason(result.problem) : result.awaitingDiagnostic
}

/**
 * @param store The ready native domain in the same profile as the held directory.
 * @param report Metadata-only diagnostics for unreadable course records.
 * @param directory Proof from that opening's profile lock.
 * @param open The injected verified byte owner, using an already bound placement.
 * @returns Scoped course, diagnostic and file metadata facts with a deferred opener.
 */
export function bindCourseFileAccess(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  directory: OwnedDirectory,
  open: OpenFile,
): CourseFileFacts {
  const readFile = (courseId: string, fileId: string): CourseFileCandidate | undefined => {
    const key = courseFileKey(courseId, fileId)
    const raw = readConfirmed(() => store.table('course_files').get(key))
    if (raw === undefined) return undefined
    const data = readCourseFileMetadata(key, raw)
    if (!data) throw courseFileError(fileId, 'unreadable')
    const { role, audience, fileName, mediaType, byteSize } = data
    return {
      courseId,
      fileId,
      role,
      audience,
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
      const table = 'courses'
      const raw = readConfirmed(() => store.table(table).get(courseId))
      if (raw === undefined) return { kind: 'course-not-found' }
      const row = classifyRecord(courseId, raw, courseRecordContract)
      if (row.kind === 'unreadable') {
        report({ table, key: courseId, problem: row.problem })
        return { kind: 'course-unreadable', reason: readReason(row.problem) }
      }
      const data = row.data
      if (data.state === 'draft') return { kind: 'course-not-found' }
      if (data.state === 'deleting')
        return { kind: 'course-deleting', cleanupFailed: data.deletion.lastFailure !== null }
      return {
        kind: 'active',
        file: (fileId) => readFile(courseId, fileId),
        diagnostic: () => readConfirmed(() => readDiagnostic(store, report, data)),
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
