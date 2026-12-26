import type { CourseListPage, ListCoursesRequest } from 'dsh-learn/types'

import { COURSE_READ_ERROR } from '../../shared/course-read-errors.ts'
import type { LibraryRemote, ListReply } from '../host-types.ts'

export type LoadResult =
  | { readonly kind: 'ready'; readonly page: CourseListPage }
  | { readonly kind: 'failed'; readonly reason: 'storage-unavailable' | 'unavailable' }
  | { readonly kind: 'fatal' }

export type ReadOutcome = LoadResult | { readonly kind: 'carrier-possible' }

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
  // Gateway folds unary carrier failures and Host internal faults into the same code.
  if (reply.error.code === 'gateway/internal') return { kind: 'carrier-possible' }
  return {
    kind: 'failed',
    reason:
      reply.error.code === COURSE_READ_ERROR.storageUnavailable
        ? 'storage-unavailable'
        : 'unavailable',
  }
}
