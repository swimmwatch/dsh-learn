import { DEFAULT_COURSE_PAGE_SIZE } from '../../shared/course-page.ts'
import { courseSearch, foldTitle } from '../../shared/course-search.ts'
import { recordId } from '../../shared/record-id.ts'
import type {
  CourseListPage,
  CourseView,
  GetCourseRequest,
  ListCoursesRequest,
  ValidationIssue,
} from '../types.ts'
import {
  type ActiveCourseCandidate,
  type CourseListRead,
  courseProgressUnavailable,
  type CourseRead,
  hasConfirmedProgress,
  projectCourseListItem,
  projectCourseView,
  sectionFor,
} from './model.ts'

const FIRST_OFFSET = 0
const MIN_LIMIT = 1
const MAX_LIMIT = 50
const LIBRARY_ORDER = 'library'

type ListCoursesOutcome =
  | { kind: 'page'; page: CourseListPage }
  | { kind: 'invalid-input'; issues: ValidationIssue[] }
  | Extract<CourseListRead, { kind: 'storage-unavailable' }>

type GetCourseOutcome =
  | { kind: 'view'; view: CourseView }
  | { kind: 'invalid-input'; issues: ValidationIssue[] }
  | { kind: 'course-not-found' }
  | Exclude<CourseRead, { kind: 'active' | 'missing' | 'draft' }>

export type ReadCourseListSnapshot = (signal?: AbortSignal) => Promise<CourseListRead>
export type ReadCourseSnapshot = (courseId: string, signal?: AbortSignal) => Promise<CourseRead>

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

function validatePaging(offset: number, limit: number): ValidationIssue[] {
  return [
    pagingIssue('offset', offset, FIRST_OFFSET),
    pagingIssue('limit', limit, MIN_LIMIT, MAX_LIMIT),
  ].filter((issue) => issue !== undefined)
}

function selectCourses(
  courses: Extract<CourseListRead, { kind: 'snapshot' }>['courses'],
  { section, hasActivity }: ListCoursesRequest,
  needle: string,
) {
  const active = courses.filter((course) => course.state === 'active')
  return active.filter((course) => {
    if (section !== undefined && sectionFor(course) !== section) return false
    if (hasActivity !== undefined && (course.lastActivityAt !== null) !== hasActivity) return false
    if (needle === '') return true
    const title = foldTitle(course.title)
    return title.includes(needle)
  })
}

/**
 * Default ordering groups by completion when no section was selected, even after filtering by
 * title or activity. Explicit activity ordering ignores creation.
 * @param courses Active courses already selected for the requested view.
 * @param request Effective ordering and section constraints.
 * @param request.section An explicit section needs no cross-section grouping.
 * @param request.sort The default order uses creation as a floor for activity.
 * @returns A total order suitable for slicing into stable pages of this snapshot.
 */
function orderCourses(
  courses: readonly ActiveCourseCandidate[],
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
 * @param readCourse The repository's addressed read of the confirmed course.
 * @returns The library's read workflow.
 */
export function createLibraryService(
  readSnapshot: ReadCourseListSnapshot,
  readCourse: ReadCourseSnapshot,
) {
  return {
    async getCourse(
      { courseId }: GetCourseRequest,
      signal?: AbortSignal,
    ): Promise<GetCourseOutcome> {
      if (!recordId.safeParse(courseId).success) {
        return {
          kind: 'invalid-input',
          issues: [{ path: 'courseId', reason: 'format', limit: null }],
        }
      }
      const read = await readCourse(courseId, signal)
      if (read.kind === 'missing' || read.kind === 'draft') return { kind: 'course-not-found' }
      if (read.kind !== 'active') return read
      return { kind: 'view', view: projectCourseView(read.course) }
    },
    /**
     * Verify paging and search before opening storage, then clamp the offset against the filtered set.
     * @param request Selection and paging as supplied by the library consumer.
     * @param signal Optional cancellation of snapshot acquisition.
     * @returns A page and diagnostics from the same snapshot, or a request/storage refusal.
     */
    async listCourses(
      request: ListCoursesRequest,
      signal?: AbortSignal,
    ): Promise<ListCoursesOutcome> {
      const { offset: requestedOffset = FIRST_OFFSET, limit = DEFAULT_COURSE_PAGE_SIZE } = request
      const search = courseSearch(request.search)
      const issues = validatePaging(requestedOffset, limit)
      if (search.kind === 'too-long') {
        issues.push({ path: 'search', reason: 'too-long', limit: search.limit })
        return { kind: 'invalid-input', issues }
      }
      if (issues.length > 0) return { kind: 'invalid-input', issues }

      const snapshot = await readSnapshot(signal)
      if (snapshot.kind === 'storage-unavailable') return snapshot
      const selected = orderCourses(selectCourses(snapshot.courses, request, search.value), request)
      const total = selected.length
      const offset = pageOffset(requestedOffset, total, limit)
      const items: CourseListPage['items'] = []
      for (const { course } of selected.slice(offset, offset + limit)) {
        if (!hasConfirmedProgress(course)) return courseProgressUnavailable
        items.push(projectCourseListItem(course))
      }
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
