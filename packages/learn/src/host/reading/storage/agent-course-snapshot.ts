import { readPlanVersion } from '../../authoring/index.ts'
import {
  bindCourseRecords,
  type CourseListFacts,
  type parseCourseRecord,
  projectCourseListItem,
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
type TableName = 'courses' | 'plan_versions' | 'compositions' | 'last_places'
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

const unreadableReason = (problem: RecordDiagnostic['problem']) =>
  problem === 'newer-version' ? 'record-newer' : 'record-damaged'

function uniqueCount(ids: Set<string>, id: string) {
  if (ids.has(id)) return false
  ids.add(id)
  return true
}

function currentCompositions(read: Read, course: ActiveCourse, planned: ReadonlySet<string>) {
  const { courseId, currentPlanVersion } = course
  const compositions = new Map<string, Composition>()
  const lessons = new Set<string>()
  const steps = new Set<string>()
  let damaged = false
  for (const pointer of course.currentCompositions) {
    if (!planned.has(pointer.moduleId)) {
      damaged = true
      continue
    }
    const { record } = readModuleComposition(read, courseId, pointer)
    // Keep checking known current pointers after damage, since newer authority takes precedence.
    if (record.kind === 'unreadable') {
      if (record.problem === 'newer-version') return unavailableCourse(courseId, 'record-newer')
      damaged = true
      continue
    }
    const composition = record.data
    // A prepared composition can still apply under a later plan, but never under an earlier one.
    if (
      composition.planVersion > currentPlanVersion ||
      !composition.lessons.every(
        (lesson) =>
          uniqueCount(lessons, lesson.lessonId) &&
          lesson.steps.every(({ stepId }) => uniqueCount(steps, stepId)),
      )
    )
      damaged = true
    compositions.set(pointer.moduleId, composition)
  }
  return damaged ? unavailableCourse(courseId, 'record-damaged') : compositions
}

function program(
  read: Read,
  course: ActiveCourse,
  moduleId: string | undefined,
): Pick<AgentCourseSnapshot, 'modules' | 'selectedLessons' | 'metrics'> | AgentCourseReadFailure {
  const { courseId, currentPlanVersion } = course
  const { record: plan } = readPlanVersion(read, courseId, currentPlanVersion)
  if (plan.kind === 'unreadable') return unavailableCourse(courseId, unreadableReason(plan.problem))
  const planned = new Set(plan.data.modules.map((module) => module.moduleId))
  const compositions = currentCompositions(read, course, planned)
  if (!(compositions instanceof Map)) return compositions
  if (moduleId !== undefined && !planned.has(moduleId))
    return { kind: 'entity-not-found', entity: 'module', id: moduleId } as const

  const modules = plan.data.modules.map(({ moduleId, title, weightPercent, maxPoints }) => ({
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
    return unavailableCourse(courseId, 'unreadable')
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
      else unreadable.push({ table, key, problem: record.problem })
    } else if (record.kind === 'readable') {
      const title = otherTitle(record.data.courseId)
      if (title === undefined) continue
      const { sessionId } = record.data
      const titles = others.get(sessionId) ?? []
      titles.push(title)
      others.set(sessionId, titles)
    }
  }
  if (missingMain !== null) unreadable.push({ table, key: missingMain, problem: 'damaged' })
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

function visibleCourse(record: ReturnType<ReturnType<typeof bindCourseRecords>['read']>) {
  if (record.kind === 'readable' && record.data.state !== 'deleting') return record.data
}

function captureConversations(
  courses: ReturnType<typeof bindCourseRecords>,
  course: AgentCourseSnapshot['course'],
  callingSessionId: string,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion,
  unreadable: RecordDiagnostic[],
) {
  const links = conversationFacts(
    readLinks,
    (id) => (readPendingDeletion(id) ? undefined : visibleCourse(courses.read(id))?.title),
    course,
    unreadable,
  )
  const callingConversationMainElsewhere =
    course.mainSessionId === null &&
    [...courses.entries()].some(
      ([id, record]) =>
        id !== course.courseId &&
        visibleCourse(record)?.mainSessionId === callingSessionId &&
        !readPendingDeletion(id),
    )
  return { links, callingConversationMainElsewhere }
}

function capture(
  store: Store,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion,
  { courseId, moduleId }: AgentCourseRequest,
  callingSessionId: string,
): AgentCourseSnapshot | AgentCourseReadFailure {
  const pending = readPendingDeletion(courseId)
  if (pending) return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure }
  const courses = bindCourseRecords(store, ignoreDiagnostic)
  const row = courses.read(courseId)
  if (row.kind === 'missing') return { kind: 'course-not-found', courseId }
  if (row.kind === 'unreadable') return unavailableCourse(courseId, unreadableReason(row.problem))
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

  const unreadable = lastPlaceDiagnostics(read, courseId)
  const conversations = captureConversations(
    courses,
    course,
    callingSessionId,
    readLinks,
    readPendingDeletion,
    unreadable,
  )
  return { kind: 'snapshot', course, ...detail, ...conversations, unreadable }
}

/**
 * @param store The ready native store for the current profile.
 * @param readLinks The fresh classified conversation-link inventory from Authoring.
 * @param readPendingDeletion The separately acknowledged damaged-course deletion status, if wired.
 * @returns One synchronous capture of course authority before any native conversation lookup.
 */
export function bindAgentCourseSnapshot(
  store: Store | undefined,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion = () => undefined,
) {
  return (
    request: AgentCourseRequest,
    callingSessionId: string,
  ): AgentCourseSnapshot | AgentCourseReadFailure => {
    if (!store) return { kind: 'storage-unavailable', reason: 'not-open' }
    try {
      return capture(store, readLinks, readPendingDeletion, request, callingSessionId)
    } catch {
      return { kind: 'storage-unavailable', reason: 'read-failed' }
    }
  }
}
