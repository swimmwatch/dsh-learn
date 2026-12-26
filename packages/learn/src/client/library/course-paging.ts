import type { CourseListPage } from 'dsh-learn/types'

import { DEFAULT_COURSE_PAGE_SIZE } from '../../shared/course-page.ts'

/**
 * @param offset - Requested or canonical offset.
 * @param limit - Known page size, or the default before the first result.
 * @returns The one-based page number.
 */
export function coursePageNumber(offset: number, limit = DEFAULT_COURSE_PAGE_SIZE): number {
  return Math.floor(offset / limit) + 1
}

/**
 * @param page - The canonical result, including any server correction.
 * @returns The visible pagination and its enabled read intents, if needed.
 */
export function coursePaging(page: CourseListPage) {
  const { offset, limit, total, hasMore, items } = page
  if (total <= limit) return undefined
  const current = coursePageNumber(offset, limit)
  const pages = Math.ceil(total / limit)
  return {
    first: offset + 1,
    last: offset + items.length,
    total,
    current,
    pages,
    previous: offset === 0 ? undefined : Math.max(0, offset - limit),
    next: hasMore ? offset + limit : undefined,
    choices: Array.from({ length: pages }, (_, index) => {
      const number = index + 1
      return { number, offset: number === current ? undefined : index * limit }
    }),
  }
}
