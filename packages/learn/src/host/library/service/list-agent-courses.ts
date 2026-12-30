import {
  type ActiveCourseCandidate,
  type ActiveCourseListFacts,
  type CourseListRead,
  courseProgressUnavailable,
  hasConfirmedProgress,
  projectCourseListItem,
  type UnreadableCourse,
} from '../model.ts'

const DEFAULT_AGENT_PAGE_LIMIT = 20

type DraftCourse = { state: 'draft'; courseId: string; title: string; createdAt: string }
type VisibleCourse = ActiveCourseCandidate | DraftCourse
type StorageUnavailable = Extract<CourseListRead, { kind: 'storage-unavailable' }>
interface AgentCourseListQuery {
  state?: VisibleCourse['state'] | undefined
  search?: string | undefined
  sort?: 'activity' | 'title' | undefined
  offset?: number | undefined
  limit?: number | undefined
}

export type AgentCourseListRead =
  | {
      kind: 'snapshot'
      courses: readonly (VisibleCourse | { state: 'deleting'; courseId: string })[]
      unreadable: readonly UnreadableCourse[]
      unreadableProfileRecords: readonly {
        table: string
        key: string
        problem: UnreadableCourse['problem']
      }[]
      pendingDeletionCourseIds: ReadonlySet<string>
    }
  | StorageUnavailable

function projectAgentItem(course: ActiveCourseListFacts | DraftCourse) {
  const { courseId, title, state, createdAt } = course
  const active = state === 'active' ? projectCourseListItem(course) : null
  return {
    courseId,
    title,
    state,
    metrics: active?.metrics ?? null,
    preparedModules: active?.counts.preparedModules ?? 0,
    totalModules: active?.counts.modules ?? 0,
    activeOperation: null,
    lastActivityAt: active?.lastActivityAt ?? null,
    createdAt,
  }
}

function activityRank(course: VisibleCourse) {
  const studiedAt = course.state === 'active' ? course.lastActivityAt : null
  // Persisted timestamps have fixed UTC ISO format, so lexical order is chronological.
  return studiedAt === null ? `0${course.createdAt}` : `1${studiedAt}`
}

const lexicalOrder = (left: string, right: string) => Number(left > right) - Number(left < right)

function courseOrder(sort: AgentCourseListQuery['sort'], locale: string) {
  const titles = sort === 'title' ? new Intl.Collator(locale) : null
  return (left: VisibleCourse, right: VisibleCourse) => {
    const order = titles
      ? titles.compare(left.title, right.title)
      : lexicalOrder(activityRank(right), activityRank(left))
    return order || lexicalOrder(left.courseId, right.courseId)
  }
}

interface AgentCoursePage {
  items: ReturnType<typeof projectAgentItem>[]
  offset: number
  limit: number
  total: number
  hasMore: boolean
  unreadable: readonly UnreadableCourse[]
  unreadableProfileRecords: Extract<
    AgentCourseListRead,
    { kind: 'snapshot' }
  >['unreadableProfileRecords']
}

/**
 * @param readSnapshot The repository's current-profile capture.
 * @param request The validated list form from the tool adapter.
 * @param locale The caller's DSH language.
 * @returns One agent page, or the storage failure without an absence conclusion.
 */
export async function listAgentCourses(
  readSnapshot: () => Promise<AgentCourseListRead>,
  request: AgentCourseListQuery,
  locale: string,
): Promise<{ kind: 'page'; page: AgentCoursePage } | StorageUnavailable> {
  const snapshot = await readSnapshot()
  if (snapshot.kind === 'storage-unavailable') return snapshot

  const { state, offset = 0, limit = DEFAULT_AGENT_PAGE_LIMIT } = request
  // Unlike the panel query, the agent contract ignores case but does not collapse ё into е.
  const needle = (request.search ?? '').trim().toLowerCase()
  const { pendingDeletionCourseIds } = snapshot
  const selected = snapshot.courses
    .filter((course) => course.state !== 'deleting')
    .filter((course) => {
      if (state !== undefined && course.state !== state) return false
      if (pendingDeletionCourseIds.has(course.courseId)) return false
      const title = course.title.toLowerCase()
      return title.includes(needle)
    })
    .sort(courseOrder(request.sort, locale))
  const items: AgentCoursePage['items'] = []
  for (const course of selected.slice(offset, offset + limit)) {
    if (course.state === 'active' && !hasConfirmedProgress(course)) return courseProgressUnavailable
    items.push(projectAgentItem(course))
  }
  return {
    kind: 'page',
    page: {
      items,
      offset,
      limit,
      total: selected.length,
      hasMore: offset + items.length < selected.length,
      // Only a proven damaged-course decision can suppress an unreadable course.
      unreadable: snapshot.unreadable.filter(
        ({ courseId, problem }) => problem !== 'damaged' || !pendingDeletionCourseIds.has(courseId),
      ),
      unreadableProfileRecords: snapshot.unreadableProfileRecords,
    },
  }
}
