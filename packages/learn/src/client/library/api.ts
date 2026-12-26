import type { CourseListPage, ListCoursesRequest } from 'dsh-learn/types'

import type { LibraryRemote } from '../host-types.ts'

export type LoadResult =
  | { readonly kind: 'ready'; readonly page: CourseListPage }
  | { readonly kind: 'failed'; readonly reason: 'storage-unavailable' | 'unavailable' }

/**
 * Read the native page; neither diagnostic text nor transport envelopes reach the view.
 * @param remote - Scoped library method.
 * @param request - Profile-wide library selection.
 * @param signal - Request lifetime.
 * @returns The page or a localized-view failure category.
 */
export async function loadCourseList(
  remote: LibraryRemote['listCourses'],
  request: ListCoursesRequest,
  signal: AbortSignal,
): Promise<LoadResult> {
  const reply = await remote(request, signal)
  if (reply.ok) return { kind: 'ready', page: reply.value }
  return {
    kind: 'failed',
    reason:
      reply.error.code === 'dsh-learn/storage-unavailable' ? 'storage-unavailable' : 'unavailable',
  }
}
