import type { openNativeDomain } from '../../storage/native-domain.ts'

/**
 * @param store The open Learn domain.
 * @param id The course key to look up.
 * @returns Whether a row exists, without asserting that the row is readable.
 */
export function hasStoredCourse(
  store: Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>,
  id: string,
) {
  return Boolean(store.table('courses').get(id))
}
