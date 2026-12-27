import type {
  CourseListPage,
  CourseView,
  GetCourseRequest,
  ListCoursesRequest,
} from 'dsh-learn/types'

import type { LibraryRemote, ListReply } from '../host-types.ts'

export type LoadResult =
  | { readonly kind: 'ready'; readonly page: CourseListPage }
  | { readonly kind: 'failed'; readonly reason: 'storage-unavailable' | 'unavailable' }
  | { readonly kind: 'fatal' }

export type ReadOutcome = LoadResult | { readonly kind: 'carrier-possible' }

type CourseOutcome =
  { readonly kind: 'ready'; readonly course: CourseView } | { readonly kind: 'failed' }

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
  } catch {
    return { kind: 'failed' }
  }
  return { kind: 'failed' }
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
  // Gateway folds unary carrier failures and Host internal faults into the same code.
  if (reply.error.code === 'gateway/internal') return { kind: 'carrier-possible' }
  return {
    kind: 'failed',
    reason:
      reply.error.code === 'dsh-learn/storage-unavailable' ? 'storage-unavailable' : 'unavailable',
  }
}
