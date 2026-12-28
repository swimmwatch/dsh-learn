import { isDeepStrictEqual } from 'node:util'

import type { AgentCourseSnapshot, readAgentCourse } from '../../reading/index.ts'
import type { ValidationIssue } from '../../types.ts'
import { type CourseMetadataWrites, publishCourseMetadata } from './change-course.ts'
import type { CourseScope } from './course-publication-port.ts'

type Course = Pick<
  AgentCourseSnapshot['course'],
  | 'courseId'
  | 'state'
  | 'changeNumber'
  | 'title'
  | 'shortDescription'
  | 'description'
  | 'preferences'
> & { iconFileId: string | null }
type Preferences = Pick<NonNullable<Course['preferences']>, 'language' | 'detail'>
type DraftPreferences = Omit<Preferences, 'language'> & { language: string | null }
type Texts = Pick<Course, 'title' | 'shortDescription' | 'description'>
type Metadata = Partial<Texts & { preferences: NonNullable<Course['preferences']> }>

type Request = {
  courseId: string
  title?: string | undefined
  shortDescription?: string | undefined
  description?: NonNullable<Course['description']> | undefined
  iconPath?: string | undefined
  language?: string | null | undefined
  detail?: string | null | undefined
}

export type CourseIcon = {
  bytes: Uint8Array
  format: 'png' | 'jpeg' | 'webp'
}
type InvalidInput = { kind: 'invalid-input'; issues: readonly ValidationIssue[] }
export type CourseIconFailure =
  | InvalidInput
  | {
      kind: 'material-unavailable'
      address: string
      reason: 'not-found' | 'not-a-file' | 'access-denied' | 'changed-while-reading' | 'unreachable'
    }

type BlockedCourse =
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }

type Abort = { kind: 'ABORTED' }
type Readback = Awaited<ReturnType<typeof readAgentCourse>> | Abort
interface Caller {
  sessionId: string
  loadIcon: (path: string, signal: AbortSignal) => Promise<CourseIcon | CourseIconFailure>
  readback(courseId: string, signal: AbortSignal): Promise<Readback>
}

interface Publication {
  fields: Metadata
  icon: CourseIcon | undefined
  changeNumber: number
  sessionId: string
  createdAt: string
}
interface ReadyCourse {
  kind: 'ready'
  course: Course
  prepare(update: Publication, signal: AbortSignal): Promise<CourseMetadataWrites | undefined>
}

/**
 * Both callers already hold the course scope and have admitted the same numbered slot.
 * @param prepare Existing metadata preparation, including optional staging.
 * @param update Exact numbered metadata and its direct-request basis.
 * @param signal Active scope, checked before dispatch but not after the deciding ACK.
 * @param beforeDecision Optional live-caller proof just before deciding dispatch.
 * @returns Whether the deciding course put confirmed.
 */
export async function publishPreparedMetadata(
  prepare: (update: Publication, signal: AbortSignal) => Promise<CourseMetadataWrites | undefined>,
  update: Publication,
  signal: AbortSignal,
  beforeDecision?: () => void,
) {
  if (signal.aborted) return false
  const writes = await prepare(update, signal)
  return writes !== undefined && publishCourseMetadata(writes, signal, beforeDecision)
}

export interface CourseUpdateRepository {
  inspect(courseId: string): ReadyCourse | BlockedCourse
  admit(courseId: string, nextNumber: number | undefined): void
  sameIcon(courseId: string, fileId: string, icon: CourseIcon): boolean
  draftPreferences(courseId: string): {
    current: DraftPreferences
    save: (next: DraftPreferences, at: string, signal: AbortSignal) => Promise<boolean>
  }
}

const aborted = { kind: 'ABORTED' } as const
const invalidLanguage = {
  kind: 'invalid-input',
  issues: [{ path: 'request.language', reason: 'required', limit: null }],
} as const

function exactTexts(request: Request, course: Course): Metadata {
  const { title, shortDescription, description } = request
  const patch: Metadata = {}
  if (title !== undefined && title !== course.title) patch.title = title
  if (shortDescription !== undefined && shortDescription !== course.shortDescription)
    patch.shortDescription = shortDescription
  if (description !== undefined && !isDeepStrictEqual(description, course.description))
    patch.description = description
  return patch
}

function activePreferences(
  request: Request,
  previous: NonNullable<Course['preferences']>,
  readSharedDetail: () => string | null,
) {
  const language = request.language ?? previous.language
  const detail = request.detail === null ? readSharedDetail() : (request.detail ?? previous.detail)
  if (language !== previous.language || detail !== previous.detail)
    return { ...previous, language, detail }
}

function draftEdit(request: Request, repository: CourseUpdateRepository) {
  const { courseId, language, detail } = request
  if (language === undefined && detail === undefined) return
  const { current, save } = repository.draftPreferences(courseId)
  const next = {
    language: language === undefined ? current.language : language,
    detail: detail === undefined ? current.detail : detail,
  }
  if (!isDeepStrictEqual(current, next)) return { next, save }
}

async function iconEdit(facts: {
  iconPath: string | undefined
  course: Course
  loadIcon: Caller['loadIcon']
  repository: CourseUpdateRepository
  signal: AbortSignal
}) {
  const { iconPath, course, loadIcon, repository, signal } = facts
  if (iconPath === undefined) return
  const result = await loadIcon(iconPath, signal)
  if ('kind' in result) return result
  const { courseId, iconFileId } = course
  if (iconFileId !== null && repository.sameIcon(courseId, iconFileId, result)) return
  return result
}

async function readSaved(caller: Caller, courseId: string, signal: AbortSignal): Promise<Readback> {
  try {
    return await caller.readback(courseId, signal)
  } catch {
    // Even a failed projection must not erase the deciding write's acknowledgement.
    return signal.aborted ? aborted : { kind: 'storage-unavailable', reason: 'read-failed' }
  }
}

async function saveEdits(facts: {
  repository: CourseUpdateRepository
  draft: ReturnType<typeof draftEdit>
  current: ReadyCourse
  change: Omit<Publication, 'createdAt' | 'changeNumber'> & { changeNumber: number | undefined }
  now: () => string
  signal: AbortSignal
}) {
  const { repository, draft, current, change, now, signal } = facts
  const { changeNumber } = change
  if (changeNumber === undefined && !draft) return true
  repository.admit(current.course.courseId, changeNumber)
  const createdAt = now()
  // The profile ACK is independent of numbered publication; no compensating write follows it.
  if (draft && !(await draft.save(draft.next, createdAt, signal))) return false
  if (changeNumber === undefined) return true
  const prepare = (update: Publication, active: AbortSignal) => current.prepare(update, active)
  return publishPreparedMetadata(prepare, { ...change, changeNumber, createdAt }, signal)
}

const activeAcknowledgement = ({ state, courseId }: Course, changeNumber: number | undefined) =>
  state === 'active' && changeNumber !== undefined ? { courseId, changeNumber } : null

/**
 * Number only an effective course edit; saving draft preferences alone does not publish a revision.
 * Capture the deciding acknowledgement before readback so a failed projection cannot erase it.
 * @param facts - Admitted update and the capabilities of its ordered scope.
 * @param facts.repository - Update and draft-preference ports for this opening.
 * @param facts.request - Exact fields supplied by the caller.
 * @param facts.current - Authority inspected inside the course queue.
 * @param facts.caller - Icon and readback capabilities bound to the invocation.
 * @param facts.signal - Signal of the admitted operation.
 * @param facts.readSharedDetail - Current inherited detail when an active override is cleared.
 * @param facts.now - Clock read when an actual write is needed.
 * @returns A refusal or readback with any separately acknowledged active revision.
 */
async function publishUpdate(facts: {
  repository: CourseUpdateRepository
  request: Request
  current: ReadyCourse
  caller: Caller
  signal: AbortSignal
  readSharedDetail: (courseId: string) => string | null
  now: () => string
}) {
  const { repository, request, current, caller, signal, readSharedDetail, now } = facts
  const { courseId } = request
  const { course } = current
  const icon = await iconEdit({
    iconPath: request.iconPath,
    course,
    loadIcon: caller.loadIcon,
    repository,
    signal,
  })
  if (signal.aborted) return aborted
  if (icon && 'kind' in icon) return icon
  const fields = exactTexts(request, course)
  const { preferences } = course
  if (preferences !== null) {
    const next = activePreferences(request, preferences, () => readSharedDetail(courseId))
    if (next) fields.preferences = next
  }
  const draft = preferences === null ? draftEdit(request, repository) : undefined
  const effectiveEdit = icon ? icon : Object.keys(fields).length > 0
  const changeNumber = effectiveEdit ? course.changeNumber + 1 : undefined
  const change = { fields, icon, changeNumber, sessionId: caller.sessionId }
  if (!(await saveEdits({ repository, draft, current, change, now, signal }))) return aborted
  const acknowledged = activeAcknowledgement(course, changeNumber)
  const readback = await readSaved(caller, courseId, signal)
  return { kind: 'readback' as const, readback, acknowledged }
}

/**
 * @param repository Metadata and draft-override access for the current profile.
 * @param queue The existing single course write queue of that store.
 * @param readSharedDetail The current applicable shared detail (null when absent).
 * @param now Timestamp for effective changes only.
 * @returns The exact-update workflow for a request decoded by the course tool Forms.
 */
export function updateCourse(
  repository: CourseUpdateRepository,
  queue: CourseScope,
  readSharedDetail: (courseId: string) => string | null,
  now = () => new Date().toISOString(),
) {
  return async (request: Request, caller: Caller, signal?: AbortSignal) => {
    const { courseId } = request
    const result = await queue.within(
      courseId,
      async (active) => {
        const current = repository.inspect(courseId)
        if (current.kind !== 'ready') return current
        if (current.course.state === 'active' && request.language === null) return invalidLanguage
        return publishUpdate({
          repository,
          request,
          current,
          caller,
          signal: active,
          readSharedDetail,
          now,
        })
      },
      signal,
    )
    return result ?? aborted
  }
}
