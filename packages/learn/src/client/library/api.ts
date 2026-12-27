import type {
  CourseListPage,
  CourseView,
  GetCourseRequest,
  ListCoursesRequest,
} from 'dsh-learn/types'

import { COURSE_READ_ERROR, RECORD_READ_REASON } from '../../shared/course-read-errors.ts'
import {
  type CourseReply,
  GATEWAY_INTERNAL,
  type LibraryRemote,
  type ListReply,
  type PossibleCarrierFailure,
} from '../host-types.ts'

export type LoadResult =
  | { readonly kind: 'ready'; readonly page: CourseListPage }
  | { readonly kind: 'failed'; readonly reason: 'storage-unavailable' | 'unavailable' }
  | { readonly kind: 'fatal' }

export type ReadOutcome = LoadResult | PossibleCarrierFailure

export type AboutError = 'retryable' | 'unavailable' | 'record-damaged' | 'record-newer'
export type CourseGoneReason = 'not-found' | 'deleting'

type CourseOutcome =
  | { readonly kind: 'ready'; readonly course: CourseView }
  | { readonly kind: 'failed'; readonly reason: AboutError }
  | { readonly kind: 'gone'; readonly reason: CourseGoneReason }
  | PossibleCarrierFailure

function unreadableRecord(details: unknown): AboutError {
  if (typeof details !== 'object' || details === null || !('reason' in details))
    return 'unavailable'
  if (details.reason === RECORD_READ_REASON.newer || details.reason === RECORD_READ_REASON.damaged)
    return details.reason
  return 'unavailable'
}

function courseReadFailure(error: Extract<CourseReply, { ok: false }>['error']): CourseOutcome {
  switch (error.code) {
    case COURSE_READ_ERROR.missing:
      return { kind: 'gone', reason: 'not-found' }
    case COURSE_READ_ERROR.deleting:
      return { kind: 'gone', reason: 'deleting' }
    case COURSE_READ_ERROR.storageUnavailable:
      return { kind: 'failed', reason: 'retryable' }
    // The pinned Gateway folds unary carrier failures and Host faults into the same code.
    case GATEWAY_INTERNAL:
      return { kind: 'carrier-possible' }
    case COURSE_READ_ERROR.unreadable:
      return { kind: 'failed', reason: unreadableRecord(error.details) }
    default:
      return { kind: 'failed', reason: 'unavailable' }
  }
}

/**
 * @param remote - Scoped native About method.
 * @param request - The selected course.
 * @param signal - Request lifetime.
 * @returns The confirmed view, or a failure that leaves the entry data intact.
 */
export async function loadCourse(
  remote: LibraryRemote['getCourse'],
  request: GetCourseRequest,
  signal: AbortSignal,
): Promise<CourseOutcome> {
  try {
    const reply = await remote(request, signal)
    if (reply.ok) return { kind: 'ready', course: reply.value }
    return courseReadFailure(reply.error)
  } catch {
    // A local invocation fault is not the Gateway's offline reply.
    return { kind: 'failed', reason: 'unavailable' }
  }
}

/**
 * Read the native page; neither diagnostic text nor transport envelopes reach the view.
 * @param remote - Scoped library method.
 * @param request - Profile-wide library selection.
 * @param signal - Request lifetime.
 * @returns The page, a failure category, or an ambiguous carrier outcome for the window to correlate.
 */
export async function loadCourseList(
  remote: LibraryRemote['listCourses'],
  request: ListCoursesRequest,
  signal: AbortSignal,
): Promise<ReadOutcome> {
  let reply: ListReply
  try {
    reply = await remote(request, signal)
  } catch {
    // Gateway returns carrier failures as replies. A rejected invocation is a local fault.
    return { kind: 'fatal' }
  }
  if (reply.ok) return { kind: 'ready', page: reply.value }
  if (reply.error.code === GATEWAY_INTERNAL) return { kind: 'carrier-possible' }
  return {
    kind: 'failed',
    reason:
      reply.error.code === COURSE_READ_ERROR.storageUnavailable
        ? 'storage-unavailable'
        : 'unavailable',
  }
}
