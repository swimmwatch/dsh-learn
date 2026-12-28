import { recordReadReason } from '../../../shared/course-read-errors.ts'
import { bindCourseChanges, readPlanVersion } from '../../authoring/index.ts'
import {
  bindCourseRecords,
  type CourseListFacts,
  type parseCourseRecord,
  projectCourseListItem,
  readCurrentCourseProgram,
  safeProfileKey,
} from '../../library/index.ts'
import { classifyRecord, type OccupiedRecord } from '../../storage/record-envelope.ts'
import { conversationLinkKey } from '../../storage/record-formats.ts'
import type { RecordDiagnostic } from '../../storage/record-reader.ts'
import type {
  AgentCourseReadFailure,
  AgentCourseRequest,
  AgentCourseSnapshot,
} from '../service/read-agent-course.ts'
import { readModuleComposition } from './course-inventory.ts'
import { lastPlaceContract } from './last-place-repository.ts'

type ActiveCourse = Extract<NonNullable<ReturnType<typeof parseCourseRecord>>, { state: 'active' }>
type ActiveSummary = Extract<CourseListFacts, { state: 'active' }>
type TableName = 'courses' | 'plan_versions' | 'compositions' | 'last_places' | 'course_changes'
type Store = {
  table(name: TableName): { get(key: string): unknown; entries(): Iterable<[string, unknown]> }
}
type Link = { courseId: string; sessionId: string; linkedAt: string }
type ReadLinks = () => Iterable<readonly [string, OccupiedRecord<Link>]>
type ReadPendingDeletion = (courseId: string) => { lastFailure: string | null } | undefined
type Read = (table: TableName, key: string) => unknown
type Composition = Extract<
  ReturnType<typeof readModuleComposition>['record'],
  { kind: 'readable' }
>['data']

const unavailableCourse = (
  id: string,
  reason: Extract<AgentCourseReadFailure, { kind: 'content-unavailable' }>['reason'],
) => ({ kind: 'content-unavailable', entity: 'course', id, reason }) as const

function program(
  read: Read,
  course: ActiveCourse,
  moduleId: string | undefined,
): Pick<AgentCourseSnapshot, 'modules' | 'selectedLessons' | 'metrics'> | AgentCourseReadFailure {
  const current = readCurrentCourseProgram(read, course, {
    plan: readPlanVersion,
    composition: readModuleComposition,
  })
  if ('problem' in current)
    return unavailableCourse(course.courseId, recordReadReason(current.problem))
  const { plan, compositions } = current
  if (moduleId !== undefined && !plan.modules.some((module) => module.moduleId === moduleId))
    return { kind: 'entity-not-found', entity: 'module', id: moduleId } as const

  const modules = plan.modules.map(({ moduleId, title, weightPercent, maxPoints }) => ({
    moduleId,
    title,
    weightPercent,
    maxPoints,
    prepared: compositions.has(moduleId),
  }))
  const selectedLessons = moduleId === undefined ? [] : (compositions.get(moduleId)?.lessons ?? [])
  // The current native writer publishes text steps only. Do not invent exercise type or maximum
  // for a reference with a check; later practice storage must supply marker metadata explicitly.
  if (selectedLessons.some(({ steps }) => steps.some(({ checkVersion }) => checkVersion !== null)))
    return unavailableCourse(course.courseId, 'unreadable')
  return { modules, selectedLessons, metrics: courseMetrics(course, modules, compositions) }
}

function courseMetrics(
  course: ActiveCourse,
  modules: AgentCourseSnapshot['modules'],
  compositions: ReadonlyMap<string, Composition>,
) {
  const facts: ActiveSummary = {
    ...course,
    origin: course.origin.kind,
    modules: modules.map(({ moduleId, maxPoints }) => {
      const current = compositions.get(moduleId)
      const prepared = current
        ? {
            lessons: current.lessons.length,
            steps: current.lessons.reduce((sum, { steps }) => sum + steps.length, 0),
          }
        : null
      return { maxPoints, prepared }
    }),
    passThreshold: course.rules.passThreshold,
    score: 0,
    progressPercent: 0,
    lastActivityAt: null,
    awaitingDiagnostic: false, // Not used by the shared metrics projection.
  }
  return projectCourseListItem(facts).metrics
}

function conversationFacts(
  readLinks: ReadLinks,
  otherTitle: (courseId: string) => string | undefined,
  { courseId, mainSessionId }: AgentCourseSnapshot['course'],
  unreadable: RecordDiagnostic[],
) {
  const table = 'conversation_links'
  const linked: Link[] = []
  const others = new Map<string, string[]>()
  let missingMain = mainSessionId === null ? null : conversationLinkKey(courseId, mainSessionId)
  for (const [key, record] of readLinks()) {
    if (record.owner === courseId) {
      if (key === missingMain) missingMain = null
      if (record.kind === 'readable') linked.push(record.data)
      else unreadable.push({ table, key: safeProfileKey(table, key), problem: record.problem })
    } else if (record.kind === 'readable') {
      const title = otherTitle(record.data.courseId)
      if (title === undefined) continue
      const { sessionId } = record.data
      const titles = others.get(sessionId) ?? []
      titles.push(title)
      others.set(sessionId, titles)
    }
  }
  if (missingMain !== null)
    unreadable.push({ table, key: safeProfileKey(table, missingMain), problem: 'damaged' })
  return linked.map(({ sessionId, linkedAt }) => ({
    sessionId,
    linkedAt,
    otherCourseTitles: (others.get(sessionId) ?? []).sort(),
  }))
}

const ignoreDiagnostic = () => {}

function lastPlaceDiagnostics(read: Read, courseId: string): RecordDiagnostic[] {
  const table = 'last_places'
  const raw = read(table, courseId)
  if (raw === undefined) return []
  const record = classifyRecord(courseId, raw, lastPlaceContract)
  return record.kind === 'unreadable' ? [{ table, key: courseId, problem: record.problem }] : []
}

function changeDiagnostics(store: Store, courseId: string): RecordDiagnostic[] {
  const { table, records } = bindCourseChanges(store, ignoreDiagnostic).course(courseId)
  return records.flatMap(([key, record]) =>
    record.kind === 'unreadable'
      ? [{ table, key: safeProfileKey(table, key), problem: record.problem }]
      : [],
  )
}

function visibleCourse(
  record: ReturnType<ReturnType<typeof bindCourseRecords>['read']>,
  unconfirmed: boolean,
) {
  if (!unconfirmed && record.kind === 'readable' && record.data.state !== 'deleting')
    return record.data
}

function captureConversations(
  courses: ReturnType<typeof bindCourseRecords>,
  course: AgentCourseSnapshot['course'],
  callingSessionId: string,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion,
  unreadable: RecordDiagnostic[],
  unconfirmed: ReadonlySet<string>,
) {
  const links = conversationFacts(
    readLinks,
    (id) =>
      readPendingDeletion(id)
        ? undefined
        : visibleCourse(courses.read(id), unconfirmed.has(id))?.title,
    course,
    unreadable,
  )
  if (course.mainSessionId !== null) return { links, callingConversationMainElsewhere: false }
  const callingConversationMainElsewhere = [...courses.entries()].some(([id, record]) => {
    if (id === course.courseId) return false
    const other = visibleCourse(record, unconfirmed.has(id))
    return other?.mainSessionId === callingSessionId && !readPendingDeletion(id)
  })
  return { links, callingConversationMainElsewhere }
}

function capture(
  store: Store,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion,
  { courseId, moduleId }: AgentCourseRequest,
  callingSessionId: string,
  unconfirmed: ReadonlySet<string>,
): AgentCourseSnapshot | AgentCourseReadFailure {
  const pending = readPendingDeletion(courseId)
  if (pending) return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure }
  const courses = bindCourseRecords(store, ignoreDiagnostic)
  const row = courses.read(courseId)
  if (row.kind === 'missing') return { kind: 'course-not-found', courseId }
  if (row.kind === 'unreadable') return unavailableCourse(courseId, recordReadReason(row.problem))
  const course = row.data
  if (course.state === 'deleting')
    return { kind: 'course-deleting', courseId, lastFailure: course.deletion.lastFailure }

  const read: Read = (table, key) => store.table(table).get(key)
  const detail =
    course.state === 'active'
      ? program(read, course, moduleId)
      : { modules: [], selectedLessons: [], metrics: null }
  if ('kind' in detail) return detail
  if (course.state === 'draft' && moduleId !== undefined)
    return { kind: 'entity-not-found', entity: 'module', id: moduleId }

  const unreadable = [
    ...lastPlaceDiagnostics(read, courseId),
    ...changeDiagnostics(store, courseId),
  ]
  const conversations = captureConversations(
    courses,
    course,
    callingSessionId,
    readLinks,
    readPendingDeletion,
    unreadable,
    unconfirmed,
  )
  return { kind: 'snapshot', course, ...detail, ...conversations, unreadable }
}

/**
 * @param store The ready native store for the current profile.
 * @param readLinks The fresh classified conversation-link inventory from Authoring.
 * @param readPendingDeletion The separately acknowledged damaged-course deletion status, if wired.
 * @param captureUnconfirmedCourseIds The same opening's not-yet-acknowledged draft authorities.
 * @returns One synchronous capture of course authority before any native conversation lookup.
 */
export function bindAgentCourseSnapshot(
  store: Store | undefined,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion = () => undefined,
  captureUnconfirmedCourseIds: () => readonly string[] = () => [],
) {
  return (
    request: AgentCourseRequest,
    callingSessionId: string,
  ): AgentCourseSnapshot | AgentCourseReadFailure => {
    if (!store) return { kind: 'storage-unavailable', reason: 'not-open' }
    try {
      const unconfirmed = new Set(captureUnconfirmedCourseIds())
      if (unconfirmed.has(request.courseId))
        return { kind: 'storage-unavailable', reason: 'read-failed' }
      return capture(store, readLinks, readPendingDeletion, request, callingSessionId, unconfirmed)
    } catch {
      return { kind: 'storage-unavailable', reason: 'read-failed' }
    }
  }
}
