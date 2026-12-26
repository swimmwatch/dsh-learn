import type { openNativeDomain } from '../../storage/native-domain.ts'

/**
 * @param store The open Learn domain.
 * @yields {string} Stored course keys in native order, including unreadable courses.
 */
export function* listStoredCourseIds(
  store: Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>,
) {
  for (const [id] of store.table('courses').entries()) yield id
}
