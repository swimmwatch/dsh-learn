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

/**
 * @param store The open Learn domain.
 * @param id The course key to look up.
 * @returns Whether a row exists, without asserting that the row is readable.
 */
export function hasStoredCourse(store: Parameters<typeof listStoredCourseIds>[0], id: string) {
  return Boolean(store.table('courses').get(id))
}
