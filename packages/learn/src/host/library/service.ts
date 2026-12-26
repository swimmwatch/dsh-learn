import { exceedsCharacterLimit } from '../input-limits.ts'
import type { CourseListPage, ListCoursesRequest, ValidationIssue } from '../types.ts'
import {
  type ActiveCourseListFacts,
  type CourseListRead,
  projectCourseListItem,
  sectionFor,
} from './model.ts'

const FIRST_OFFSET = 0
const DEFAULT_LIMIT = 5
const MIN_LIMIT = 1
const MAX_LIMIT = 50
const MAX_SEARCH_CHARACTERS = 200
const LIBRARY_ORDER = 'library'

type ListCoursesOutcome =
  | { kind: 'page'; page: CourseListPage }
  | { kind: 'invalid-input'; issues: ValidationIssue[] }
  | Extract<CourseListRead, { kind: 'storage-unavailable' }>

function pagingIssue(
  path: 'offset' | 'limit',
  value: number,
  min: number,
  max = Infinity,
): ValidationIssue | undefined {
  if (!Number.isInteger(value)) return { path, reason: 'not-integer', limit: null }
  if (value < min) return { path, reason: 'too-small', limit: min }
  if (value > max) return { path, reason: 'too-large', limit: max }
}

function validateBounds(offset: number, limit: number, search: string): ValidationIssue[] {
  const issues = [
    pagingIssue('offset', offset, FIRST_OFFSET),
    pagingIssue('limit', limit, MIN_LIMIT, MAX_LIMIT),
  ].filter((issue) => issue !== undefined)
  if (exceedsCharacterLimit(search, MAX_SEARCH_CHARACTERS)) {
    issues.push({ path: 'search', reason: 'too-long', limit: MAX_SEARCH_CHARACTERS })
  }
  return issues
}

function foldTitle(value: string) {
  return value.normalize('NFC').toLowerCase().replaceAll('ё', 'е')
}

function selectCourses(
  courses: Extract<CourseListRead, { kind: 'snapshot' }>['courses'],
  { section, hasActivity }: ListCoursesRequest,
  search: string,
) {
  const needle = foldTitle(search)
  const active = courses.filter((course) => course.state === 'active')
  return active.filter(
    (course) =>
      (section === undefined || sectionFor(course) === section) &&
      (hasActivity === undefined || (course.lastActivityAt !== null) === hasActivity) &&
      (needle === '' || foldTitle(course.title).includes(needle)),
  )
}

function orderCourses(
  courses: readonly ActiveCourseListFacts[],
  { section, sort = LIBRARY_ORDER }: ListCoursesRequest,
) {
  const libraryOrder = sort === LIBRARY_ORDER
  const groupBySection = libraryOrder && section === undefined
  return courses
    .map((course) => {
      const { lastActivityAt, createdAt, courseId } = course
      const activity = lastActivityAt === null ? -Infinity : Date.parse(lastActivityAt)
      return {
        course,
        courseId,
        time: libraryOrder ? Math.max(Date.parse(createdAt), activity) : activity,
        group: Number(groupBySection && sectionFor(course) === 'completed'),
      }
    })
    .sort((left, right) => {
      if (left.group !== right.group) return left.group - right.group
      if (left.time !== right.time) return right.time - left.time
      // Canonical identifiers use code-unit order, not the Host's collation locale.
      return Number(left.courseId > right.courseId) - Number(left.courseId < right.courseId)
    })
}

function pageOffset(requested: number, total: number, limit: number) {
  if (total === 0) return FIRST_OFFSET
  if (requested < total) return requested
  return Math.floor((total - 1) / limit) * limit
}

/**
 * @param readSnapshot The repository's profile-local snapshot reader.
 * @returns The library's read workflow.
 */
export function createLibraryService(readSnapshot: () => Promise<CourseListRead>) {
  return {
    async listCourses(request: ListCoursesRequest): Promise<ListCoursesOutcome> {
      const { offset: requestedOffset = FIRST_OFFSET, limit = DEFAULT_LIMIT, search = '' } = request
      const trimmedSearch = search.trim()
      const issues = validateBounds(requestedOffset, limit, trimmedSearch)
      if (issues.length > 0) return { kind: 'invalid-input', issues }

      const snapshot = await readSnapshot()
      if (snapshot.kind === 'storage-unavailable') return snapshot
      const selected = orderCourses(
        selectCourses(snapshot.courses, request, trimmedSearch),
        request,
      )
      const total = selected.length
      const offset = pageOffset(requestedOffset, total, limit)
      // Ticket 05 supplies the diagnostic fact in the snapshot; it never comes from the request.
      const items = selected
        .slice(offset, offset + limit)
        .map(({ course }) => projectCourseListItem(course, false))
      return {
        kind: 'page',
        page: {
          items,
          offset,
          limit,
          total,
          hasMore: offset + items.length < total,
          unreadable: [...snapshot.unreadable],
        },
      }
    },
  }
}
