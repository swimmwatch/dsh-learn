import { bindCourseRecords, courseRecordContract } from '../../library/index.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import {
  type createRecordWriter,
  isRecordPutSettled,
  requireSettledCourseAuthority,
} from '../../storage/record-writer.ts'
import { StoreError } from '../../storage/store-error.ts'
import { isUnknownWriteFailure, readConfirmed } from '../../storage/store-write-errors.ts'
import { CourseOperationFailure } from '../model/course-operation-failure.ts'
import type { CourseLinkRepository } from '../service/link-course-conversation.ts'
import {
  bindCourseAgentRecords,
  conversationLinkContract,
  conversationLinkKey,
} from './course-agent-records.ts'

// Shares the open store's queue and shutdown signal; the key cannot be a course ID.
const CONVERSATION_ORDER = 'course-conversations'
const ignoreDiagnostic = () => {}
type Courses = ReturnType<typeof bindCourseRecords>
type AgentRecords = ReturnType<typeof bindCourseAgentRecords>
type Store = Parameters<typeof bindCourseRecords>[0] & Parameters<typeof bindCourseAgentRecords>[0]
type Writer = Pick<ReturnType<typeof createRecordWriter>, 'write'>
type Pending = (id: string) => { lastFailure: string | null } | undefined
type LinkAdmission = { readPending: Pending; canChangeCourse(courseId: string): boolean }
type ConversationLinks = CourseLinkRepository & {
  captureUnconfirmedCourseIds: () => readonly string[]
  confirmAuthority(write: () => Promise<boolean>, draftId?: string): Promise<boolean>
  readPending: Pending | undefined
  mainTaken(courses: Courses, courseId: string, sessionId: string): boolean
}
const unreadableTitle = 'Курс недоступен'

/**
 * @param store The open Learn domain for this profile.
 * @param report Metadata-only storage diagnostics.
 * @param readPending The deletion status of a linked course.
 * @returns Classified link evidence, with titles only from readable records.
 */
export function bindCourseLinkFacts(
  store: Store,
  report: Parameters<typeof bindCourseRecords>[1],
  readPending: Pending,
) {
  const readLinks = () => bindCourseAgentRecords(store, report).conversationLinks.entries()
  function* linkedCourses(sessionId: string) {
    const courses = bindCourseRecords(store, report)
    for (const [, link] of readLinks()) {
      if (link.kind !== 'readable' || link.data.sessionId !== sessionId) continue
      const { courseId } = link.data
      if (!isRecordPutSettled(store, 'courses', courseId)) continue
      const course = courses.read(courseId)
      if (course.kind === 'missing' || readPending(courseId)) continue
      if (course.kind === 'readable' && course.data.state === 'deleting') continue
      yield { courseId, title: course.kind === 'readable' ? course.data.title : null }
    }
  }
  return {
    readLinks,
    hasCourseLink: (id: string, captureUnconfirmedCourseIds: () => readonly string[]) => {
      const unconfirmed = captureUnconfirmedCourseIds()
      for (const { courseId, title } of linkedCourses(id)) {
        if (title !== null && !unconfirmed.includes(courseId)) return true
      }
      return false
    },
    otherCourseTitles: (courseId: string, sessionId: string) =>
      [...linkedCourses(sessionId)]
        .filter((other) => other.courseId !== courseId)
        .map(({ title }) => title ?? unreadableTitle),
  }
}

function mainTaken(
  store: Store,
  courses: Courses,
  courseId: string,
  sessionId: string,
  readPending?: Pending,
): boolean {
  const records = readConfirmed(() => [...courses.entries()])
  for (const [id, row] of records) {
    if (id === courseId || row.kind !== 'readable' || row.data.mainSessionId !== sessionId) continue
    requireSettledCourseAuthority(store, id)
    if (row.data.state !== 'deleting') return true
  }
  // An unreadable authority could already own the main role. Links alone cannot prove otherwise.
  for (const [id, row] of records) {
    if (row.kind === 'unreadable' && !readPending?.(id))
      throw dependentRecordError('course', id, row)
  }
  return false
}

function otherCourseTitles(
  store: Store,
  courses: Courses,
  links: AgentRecords['conversationLinks'],
  courseId: string,
  sessionId: string,
): string[] {
  const titles: string[] = []
  for (const [, link] of links.entries()) {
    if (link.kind !== 'readable' || link.data.courseId === courseId) continue
    if (link.data.sessionId !== sessionId) continue
    if (!isRecordPutSettled(store, 'courses', link.data.courseId)) continue
    const other = courses.read(link.data.courseId)
    if (other.kind === 'readable' && other.data.state !== 'deleting') titles.push(other.data.title)
  }
  return titles.sort()
}

/**
 * @param store The open Learn domain for this profile.
 * @param writer The same store's writer, including the classified record and generation guards.
 * @param queue The shared course ordering of this store lifetime.
 * @param admission Same-opening deletion status and startup write eligibility, when mounted.
 * @returns Link operations inside the existing queue, profile order before course order.
 */
export function bindCourseConversationLinks(
  store: Store,
  writer: Writer,
  queue: Pick<CourseLinkRepository, 'within'>,
  admission?: LinkAdmission,
): ConversationLinks {
  let authorityUnknown = false
  let decidingDraftId: string | undefined
  function requireKnownAuthority() {
    if (authorityUnknown) throw new CourseOperationFailure({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  }
  function captureUnconfirmedCourseIds() {
    requireKnownAuthority()
    return decidingDraftId === undefined ? [] : [decidingDraftId]
  }
  async function confirmAuthority(write: () => Promise<boolean>, draftId?: string) {
    decidingDraftId = draftId
    try {
      return await write()
    } catch (error) {
      if (isUnknownWriteFailure(error)) authorityUnknown = true
      throw error
    } finally {
      decidingDraftId = undefined
    }
  }
  const repository: CourseLinkRepository = {
    async within(courseId, work, signal) {
      try {
        return await queue.within(
          CONVERSATION_ORDER,
          (active) => {
            requireKnownAuthority()
            return queue.within(courseId, work, active)
          },
          signal,
        )
      } catch (error) {
        if (isUnknownWriteFailure(error))
          throw new CourseOperationFailure({ kind: 'TOOL_OUTCOME_UNKNOWN' })
        if (error instanceof StoreError) throw new CourseOperationFailure(error.outcome)
        throw error
      }
    },
    /**
     * Separate deletion authority takes precedence over a readable course or existing link.
     * @param courseId Authority addressed inside the active course scope.
     * @param sessionId Trusted conversation identity for the exact link slot.
     * @returns Refusal or bounded link facts and effects based on the current rows.
     */
    inspect(courseId, sessionId) {
      requireSettledCourseAuthority(store, courseId)
      const pending = admission?.readPending(courseId)
      if (pending) return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure }
      const [courses, { conversationLinks }] = readConfirmed(
        () =>
          [
            bindCourseRecords(store, ignoreDiagnostic),
            bindCourseAgentRecords(store, ignoreDiagnostic),
          ] as const,
      )
      const course = courses.read(courseId)
      if (course.kind === 'missing') return { kind: 'course-not-found', courseId }
      if (course.kind === 'unreadable') throw dependentRecordError('course', courseId, course)
      const data = course.data
      if (data.state === 'deleting')
        return { kind: 'course-deleting', courseId, lastFailure: data.deletion.lastFailure }
      const link = conversationLinks.read(conversationLinkKey(courseId, sessionId))
      if (link.kind === 'unreadable') throw dependentRecordError('conversation', sessionId, link)
      if (admission?.canChangeCourse(courseId) === false)
        throw new CourseOperationFailure({ kind: 'storage-unavailable', reason: 'read-failed' })
      return {
        kind: 'ready',
        mainSessionId: data.mainSessionId,
        linkedAt: link.kind === 'readable' ? link.data.linkedAt : undefined,
        otherCourseTitles: otherCourseTitles(
          store,
          courses,
          conversationLinks,
          courseId,
          sessionId,
        ),
        mainTaken: () => mainTaken(store, courses, courseId, sessionId, admission?.readPending),
        writeMain: (signal) =>
          confirmAuthority(() =>
            writer.write({
              table: 'courses',
              key: courseId,
              courseId,
              value: {
                v: courseRecordContract.version,
                owner: courseId,
                data: { ...data, mainSessionId: sessionId },
              },
              contract: courseRecordContract,
              signal,
            }),
          ),
      }
    },
    writeLink(data, signal) {
      const { courseId, sessionId } = data
      return writer.write({
        table: 'conversation_links',
        key: conversationLinkKey(courseId, sessionId),
        courseId,
        value: { v: conversationLinkContract.version, owner: courseId, data },
        contract: conversationLinkContract,
        signal,
      })
    },
  }
  return {
    ...repository,
    captureUnconfirmedCourseIds,
    confirmAuthority,
    readPending: admission?.readPending,
    mainTaken: (courses: Courses, courseId: string, sessionId: string) =>
      mainTaken(store, courses, courseId, sessionId, admission?.readPending),
  }
}
