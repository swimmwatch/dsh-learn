import { createHash } from 'node:crypto'

import type { PublishedCourseStore } from '../../library/index.ts'
import { courseFileError, fileAccessError } from '../../storage/course-file-errors.ts'
import {
  bindCourseFilePlacement,
  type FinalPlacement,
} from '../../storage/course-file-placement.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { matchesChecksum } from '../../storage/record-formats.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import {
  type CourseFileFacts,
  type CourseFileUse,
  type FileAccessFailure,
  isBrowserCourseFile,
  type OpenedCourseFile,
  projectCourseFileLink,
  requiredCourseFileUse,
} from '../model/file-link.ts'
import { courseFileKey } from './course-file-record.ts'
import { readCourseFileMetadata } from './course-file-repository.ts'
import {
  confirmedCourseTables,
  readCourseDiagnostic,
  readCourseState,
  type ReadPendingCourseDeletion,
} from './course-read-facts.ts'

type Metadata = NonNullable<ReturnType<typeof readCourseFileMetadata>>
type OpenFile = (file: Metadata & FinalPlacement, signal: AbortSignal) => Promise<OpenedCourseFile>
type ReadUse = (file: Pick<Metadata, 'courseId' | 'fileId' | 'role'>) => CourseFileUse | undefined

const copyLoss = (reason: Extract<FileAccessFailure, { kind: 'content-unavailable' }>['reason']) =>
  reason === 'missing' || reason === 'altered' ? reason : 'unreadable'

/**
 * @param store The ready native domain in the same profile as the held directory.
 * @param report Metadata-only diagnostics for unreadable course records.
 * @param directory Proof from that opening's profile lock.
 * @param open The injected verified byte owner, using an already bound placement.
 * @param readUse The trusted same-opening metadata owner (absent until composed).
 * @param readPending The same opening's authoritative deletion status.
 * @returns Scoped course, diagnostic and file metadata facts with a deferred opener.
 */
export function bindCourseFileAccess(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  directory: OwnedDirectory,
  open: OpenFile,
  readUse?: ReadUse,
  readPending?: ReadPendingCourseDeletion,
) {
  const confirmed = confirmedCourseTables(store)
  const readMetadata = (courseId: string, fileId: string) => {
    const key = courseFileKey(courseId, fileId)
    const raw = readConfirmed(() => store.table('course_files').get(key))
    if (raw === undefined) return undefined
    return readCourseFileMetadata(key, raw) ?? null
  }
  /**
   * Bind access to the verified placement but read required use again when checking visibility.
   * @param data Same-opening file metadata, before deciding browser admission.
   * @returns Deferred byte access with independent checks for live use and copy integrity.
   */
  const candidate = (data: Metadata) => {
    const { courseId, fileId, role, audience, fileName, mediaType, byteSize } = data
    const requiredUse = audience === 'browser' ? requiredCourseFileUse(role) : undefined
    const facts = { courseId, fileId, role, audience, fileName, mediaType, byteSize }
    const evidence = () => readUse?.({ courseId, fileId, role })
    const openFile = async (signal: AbortSignal) => {
      signal.throwIfAborted()
      try {
        return await open(bindCourseFilePlacement(directory, data), signal)
      } catch (error) {
        signal.throwIfAborted()
        throw fileAccessError(fileId, error)
      }
    }
    return {
      ...facts,
      use: requiredUse ? evidence() : undefined,
      isVisible: requiredUse ? () => isBrowserCourseFile({ ...facts, use: evidence() }) : undefined,
      open: openFile,
      async verifyCopy(signal: AbortSignal) {
        const opened = await openFile(signal)
        try {
          const hash = createHash('sha256')
          for await (const chunk of opened.stream()) hash.update(chunk)
          if (!matchesChecksum(hash.digest('hex'), data.checksum))
            throw courseFileError(fileId, 'altered')
        } finally {
          await opened.dispose()
        }
      },
    }
  }
  const readFile = (courseId: string, fileId: string) => {
    const data = readMetadata(courseId, fileId)
    if (data === null) throw courseFileError(fileId, 'unreadable')
    return data === undefined ? undefined : candidate(data)
  }
  const access: CourseFileFacts = {
    kind: 'ready',
    readCourse(courseId) {
      const state = readCourseState(confirmed, courseId, report, readPending)
      if (state.kind !== 'active') return state
      return {
        kind: 'active',
        file: (fileId) => readFile(courseId, fileId),
        diagnostic: () => readConfirmed(() => readCourseDiagnostic(store, state.course, report)),
      }
    },
  }
  return {
    ...access,
    projectImage(courseId: string, fileId: string) {
      // Without readable metadata and proven image use, there is no address to issue.
      const data = readMetadata(courseId, fileId)
      return data?.role === 'step-media' ? projectCourseFileLink(candidate(data), false) : null
    },
    async readCopy(courseId: string, fileId: string, signal: AbortSignal) {
      let fileName: string | null = null
      try {
        const file = readFile(courseId, fileId)
        if (file?.role !== 'material-original') return { kind: 'missing', fileName } as const
        const selected = projectCourseFileLink(file, true)
        if (!selected) return { kind: 'unreadable', fileName: null } as const
        fileName = selected.fileName
        await file.verifyCopy(signal)
        const current = readFile(courseId, fileId)
        const link =
          current?.role === 'material-original' ? projectCourseFileLink(current, true) : null
        return link
          ? ({ kind: 'verified', file: link } as const)
          : ({ kind: 'missing', fileName: null } as const)
      } catch (error) {
        signal.throwIfAborted()
        const failure = fileAccessFailure(error)
        if (failure.kind === 'storage-unavailable') throw error
        return { kind: copyLoss(failure.reason), fileName } as const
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
