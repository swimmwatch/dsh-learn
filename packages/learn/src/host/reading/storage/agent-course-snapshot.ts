import { recordReadReason } from '../../../shared/course-read-errors.ts'
import { bindCourseChanges, readPlanVersion } from '../../authoring/index.ts'
import {
  bindCourseRecords,
  bindDiagnosticRecords,
  type CourseListFacts,
  isCourseId,
  type parseCourseRecord,
  projectCourseListItem,
  readCurrentCourseProgram,
  safeProfileKey,
} from '../../library/index.ts'
import { classifyRecord, type OccupiedRecord } from '../../storage/record-envelope.ts'
import { conversationLinkKey } from '../../storage/record-formats.ts'
import type { RecordDiagnostic } from '../../storage/record-reader.ts'
import {
  isRecordPutSettled,
  observedMainReservation,
  requireSettledCourseDiagnostics,
} from '../../storage/record-writer.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import { calculateProgramProgress } from '../model/program-progress.ts'
import type {
  AgentCourseReadFailure,
  AgentCourseRequest,
  AgentCourseSnapshot,
} from '../service/read-agent-course.ts'
import { readModuleComposition } from './course-inventory.ts'
import { lastPlaceContract } from './last-place-repository.ts'
import { publishedScore, readPublishedStudy } from './published-study.ts'
import { bindStudiedMarkRecords } from './studied-mark-record.ts'

type ActiveCourse = Extract<NonNullable<ReturnType<typeof parseCourseRecord>>, { state: 'active' }>
type VisibleCourse = Exclude<
  NonNullable<ReturnType<typeof parseCourseRecord>>,
  { state: 'deleting' }
>
type ActiveSummary = Extract<CourseListFacts, { state: 'active' }>
type TableName =
  'courses' | 'plan_versions' | 'compositions' | 'last_places' | 'course_changes' | 'diagnostics'
type Store = {
  table(
    name: TableName | 'studied_marks' | 'set_aside_records' | 'submissions' | 'closed_submissions',
  ): {
    get(key: string): unknown
    entries(): Iterable<[string, unknown]>
  }
}
type Link = { courseId: string; sessionId: string; linkedAt: string }
type ReadLinks = () => Iterable<readonly [string, OccupiedRecord<Link>]>
type ReadPendingDeletion = (courseId: string) => { lastFailure: string | null } | undefined
type ReadDraftFacts = (
  courseId: string,
) =>
  | ({ kind: 'facts' } & NonNullable<AgentCourseSnapshot['draftFacts']>)
  | { kind: 'unreadable'; problem: RecordDiagnostic['problem'] }
type SnapshotPorts = {
  readLinks: ReadLinks
  readDraftFacts: ReadDraftFacts
  readDraftMaterials?: (courseId: string) => NonNullable<AgentCourseSnapshot['draftMaterials']>
  readPendingDeletion?: ReadPendingDeletion
  captureUnconfirmedCourseIds?: () => readonly string[]
}
type DraftReaders = Pick<SnapshotPorts, 'readDraftFacts' | 'readDraftMaterials'>
type CourseVisibility = {
  settled(id: string): boolean
  observedMain(): boolean | undefined
}
type Read = (table: TableName, key: string) => unknown
type Composition = Extract<
  ReturnType<typeof readModuleComposition>['record'],
  { kind: 'readable' }
>['data']

const unavailableCourse = (
  id: string,
  reason: Extract<AgentCourseReadFailure, { kind: 'content-unavailable' }>['reason'],
) => ({ kind: 'content-unavailable', entity: 'course', id, reason }) as const

/**
 * Validate shared program authority before reporting a missing requested module; the unexpanded
 * modules still need their confirmed readiness and planned points.
 * @param store Synchronous reads in the opening that supplied the course.
 * @param course Active authority naming the current plan and composition versions.
 * @param moduleId Optional expansion address, not a filter on the program totals.
 * @param unreadable Receives metadata about unreadable marks, never their payloads.
 * @returns Program metadata and optional lesson expansion, or a classified failure.
 */
function program(
  store: Store,
  course: ActiveCourse,
  moduleId: string | undefined,
  unreadable: RecordDiagnostic[],
): Pick<AgentCourseSnapshot, 'modules' | 'selectedLessons' | 'metrics'> | AgentCourseReadFailure {
  const current = readCurrentCourseProgram((table, key) => store.table(table).get(key), course, {
    plan: readPlanVersion,
    composition: readModuleComposition,
  })
  if ('problem' in current)
    return unavailableCourse(course.courseId, recordReadReason(current.problem))
  const { plan, compositions } = current
  if (moduleId !== undefined && !plan.modules.some((module) => module.moduleId === moduleId))
    return { kind: 'entity-not-found', entity: 'module', id: moduleId } as const

  const selectedLessons = moduleId === undefined ? [] : (compositions.get(moduleId)?.lessons ?? [])
  // The current native writer publishes text steps only. Do not invent exercise type or maximum
  // for a reference with a check; later practice storage must supply marker metadata explicitly.
  if (selectedLessons.some(({ steps }) => steps.some(({ checkVersion }) => checkVersion !== null)))
    return unavailableCourse(course.courseId, 'unreadable')
  const published = plan.modules.map(({ moduleId, title, weightPercent, maxPoints }) => ({
    moduleId,
    title,
    weightPercent,
    maxPoints,
    lessons: compositions.get(moduleId)?.lessons ?? null,
  }))
  const facts = readPublishedStudy(store, course, published, ignoreDiagnostic)
  unreadable.push(...markDiagnostics(store, course.courseId))
  const progress = calculateProgramProgress(facts)
  const modules = progress.modules.map(
    ({ module: { lessons, ...module }, progress: { progressPercent, completed } }) => ({
      ...module,
      prepared: lessons !== null,
      progressPercent,
      completed,
    }),
  )
  return {
    modules,
    selectedLessons: facts.find((module) => module.moduleId === moduleId)?.lessons ?? [],
    metrics: courseMetrics(
      course,
      modules,
      compositions,
      progress.progressPercent,
      publishedScore(facts),
    ),
  }
}

/**
 * Reuse library metrics so the detailed view and the card agree on what is attainable now.
 * @param course Active authority supplying the pass threshold.
 * @param modules The full plan, including modules still unprepared.
 * @param compositions Confirmed preparation used to distinguish prepared and planned maxima.
 * @param progressPercent Weighted progress calculated from the same authoritative publication.
 * @param score Counted points from the same published exercises.
 * @returns Course metrics for the current publication.
 */
function courseMetrics(
  course: ActiveCourse,
  modules: AgentCourseSnapshot['modules'],
  compositions: ReadonlyMap<string, Composition>,
  progressPercent: number,
  score: number,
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
    score,
    progressPercent,
    lastActivityAt: null,
    awaitingDiagnostic: false, // Not used by the shared metrics projection.
  }
  return projectCourseListItem(facts).metrics
}

/**
 * A damaged owned link is not missing, but cannot supply conversation details. Other titles are
 * added only through the caller's visibility check.
 * @param readLinks Classified inventory from the same opening.
 * @param otherTitle Returns only safe titles of other courses permitted in this view.
 * @param course The authority naming the main conversation, independently of link health.
 * @param course.courseId Owner constraint for the addressed course's links.
 * @param course.mainSessionId Link expected to exist when a main conversation was assigned.
 * @param unreadable Receives classified failures without raw record fields.
 * @returns Readable links enriched with the safe titles of courses sharing those conversations.
 */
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

function markDiagnostics(store: Store, courseId: string) {
  const issues = new Map<string, RecordDiagnostic>()
  const originals = store.table('set_aside_records')
  const saved = preservation.inspect(originals, ignoreDiagnostic).course(courseId)
  for (const [id, record] of saved.records) {
    if (record.kind !== 'readable') continue
    // Only the v4 original proves a studied mark's exact source slot, not a legacy envelope.
    const owner = preservation.studiedMarkOwner(id, originals.get(id))
    if (owner !== courseId) continue
    const { table, key, problem } = record.data
    issues.set(key, { table, key, problem })
  }
  const { table, records } = bindStudiedMarkRecords(store, ignoreDiagnostic).course(courseId)
  for (const [key, record] of records) {
    // The current classification wins for a slot with an older archived original.
    if (record.kind === 'unreadable') issues.set(key, { table, key, problem: record.problem })
  }
  return issues.values()
}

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

function visibleCourse(record: ReturnType<ReturnType<typeof bindCourseRecords>['read']>) {
  if (record.kind === 'readable' && record.data.state !== 'deleting') return record.data
}

/**
 * Exclude unsettled authority and titles. A conversation reservation can use only a relation
 * proved independently of an unsettled put, not its visible bytes.
 * @param courses Current authority rows for identifying related courses.
 * @param course Already admitted course addressed by the read.
 * @param callingSessionId Conversation whose main role is checked.
 * @param readLinks Classified links from the same opening.
 * @param readPendingDeletion Confirmed deletion that takes precedence over visible rows.
 * @param unreadable Sink for metadata about links that cannot be read.
 * @param visibility Proof of settled authority or a separately established related reservation.
 * @returns Admitted links and whether the caller is already main for another course.
 */
function captureConversations(
  courses: ReturnType<typeof bindCourseRecords>,
  course: AgentCourseSnapshot['course'],
  callingSessionId: string,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion,
  unreadable: RecordDiagnostic[],
  visibility: CourseVisibility,
):
  | Pick<AgentCourseSnapshot, 'links' | 'callingConversationMainElsewhere'>
  | Extract<AgentCourseReadFailure, { kind: 'storage-unavailable' }> {
  const links = conversationFacts(
    readLinks,
    (id) => {
      if (!visibility.settled(id) || readPendingDeletion(id)) return
      return visibleCourse(courses.read(id))?.title
    },
    course,
    unreadable,
  )
  if (course.mainSessionId !== null) return { links, callingConversationMainElsewhere: false }
  const settledMain = [...courses.entries()].some(([id, record]) => {
    if (id === course.courseId || !visibility.settled(id)) return false
    const other = visibleCourse(record)
    return other?.mainSessionId === callingSessionId && !readPendingDeletion(id)
  })
  const callingConversationMainElsewhere = settledMain || visibility.observedMain()
  if (callingConversationMainElsewhere === undefined)
    return { kind: 'storage-unavailable', reason: 'read-failed' } as const
  return { links, callingConversationMainElsewhere }
}

function captureDraftFacts(
  store: Store,
  course: AgentCourseSnapshot['course'],
  { readDraftFacts, readDraftMaterials }: DraftReaders,
  unreadable: RecordDiagnostic[],
): Pick<AgentCourseSnapshot, 'draftFacts' | 'draftMaterials' | 'draftDiagnostic'> {
  if (course.state !== 'draft') return { draftFacts: null, draftDiagnostic: null }
  const { courseId } = course
  const result = readDraftFacts(courseId)
  const draftMaterials = readDraftMaterials?.(courseId)
  const draftDiagnostic = captureDraftDiagnostic(store, courseId)
  if (result.kind === 'unreadable') {
    unreadable.push({ table: 'learner_profiles', key: courseId, problem: result.problem })
    return { draftFacts: null, draftMaterials, draftDiagnostic }
  }
  const { hasGoalAndScope, hasExplanationLanguage } = result
  return {
    draftFacts: { hasGoalAndScope, hasExplanationLanguage },
    draftMaterials,
    draftDiagnostic,
  }
}

/**
 * @param store The opening that admitted the draft, with no lookup of prior courses.
 * @param courseId The owner of the required diagnostic.
 * @returns One readiness fact; an unreadable row without a proved owner cannot prove absence.
 */
function captureDraftDiagnostic(
  store: Store,
  courseId: string,
): NonNullable<AgentCourseSnapshot['draftDiagnostic']> {
  let required = false
  let finished = false
  for (const [key, record] of bindDiagnosticRecords(store, ignoreDiagnostic).entries()) {
    if (!isRecordPutSettled(store, 'diagnostics', key)) continue
    const { owner } = record
    if (owner !== null && owner !== courseId && isCourseId(owner)) continue
    if (record.kind === 'unreadable') {
      const { problem } = record
      return {
        kind: 'unreadable',
        record: { table: 'diagnostics', key: safeProfileKey('diagnostics', key), problem },
      }
    }
    if (record.data.kind !== 'required') continue
    required = true
    if (record.data.state === 'finished') finished = true
  }
  // A distinct unsettled slot cannot undo confirmed completion of the required block.
  return finished ? { kind: 'finished' } : captureUnfinishedDiagnostic(store, courseId, required)
}

/**
 * Unpublished slots cannot be ruled out by the inventory; neither open nor absent is proved.
 * @param store The same opening that supplied the visible record inventory.
 * @param courseId The owner whose unseen puts could still decide readiness.
 * @param required Whether a settled required record was seen without confirmed completion.
 * @returns An open or absent diagnostic only when the entire course inventory is settled.
 */
function captureUnfinishedDiagnostic(
  store: Store,
  courseId: string,
  required: boolean,
): NonNullable<AgentCourseSnapshot['draftDiagnostic']> {
  try {
    requireSettledCourseDiagnostics(store, courseId)
  } catch {
    // Like a missing material inventory, an unproved inventory uses the existing unreadable
    // shape. This synthetic entry does not classify any individual native row as damaged.
    return {
      kind: 'unreadable',
      record: { table: 'diagnostics', key: '[diagnostic-inventory]', problem: 'damaged' },
    }
  }
  return { kind: required ? 'open' : 'missing' }
}

/**
 * Refuse a draft's addressed module before inspecting links; draft authority publishes no outline.
 * @param store - Opening used for course authority, detail and diagnostics.
 * @param readLinks - Bound link lookup used when classifying conversation visibility.
 * @param readPendingDeletion - Deletion status that can override readable course data.
 * @param course - Settled authority that bounds the snapshot.
 * @param moduleId - Optional module to read from the active publication.
 * @param callingSessionId - Conversation whose relationship to the course is checked.
 * @param visibility - Same-opening proofs for authority and related main reservations.
 * @param draftReaders - Learner and material facts read only for an admitted draft in this opening.
 * @returns A snapshot with only admitted detail, or the earlier read refusal.
 */
function capture(
  store: Store,
  readLinks: ReadLinks,
  readPendingDeletion: ReadPendingDeletion,
  course: VisibleCourse,
  moduleId: AgentCourseRequest['moduleId'],
  callingSessionId: string,
  visibility: CourseVisibility,
  draftReaders: DraftReaders,
): AgentCourseSnapshot | AgentCourseReadFailure {
  const { courseId } = course
  const courses = bindCourseRecords(store, ignoreDiagnostic)

  const read: Read = (table, key) => store.table(table).get(key)
  const unreadable: RecordDiagnostic[] = []
  const detail =
    course.state === 'active'
      ? program(store, course, moduleId, unreadable)
      : { modules: [], selectedLessons: [], metrics: null }
  if ('kind' in detail) return detail
  if (course.state === 'draft' && moduleId !== undefined)
    return { kind: 'entity-not-found', entity: 'module', id: moduleId }

  unreadable.push(...lastPlaceDiagnostics(read, courseId), ...changeDiagnostics(store, courseId))
  const draftFields = captureDraftFacts(store, course, draftReaders, unreadable)
  const conversations = captureConversations(
    courses,
    course,
    callingSessionId,
    readLinks,
    readPendingDeletion,
    unreadable,
    visibility,
  )
  if ('kind' in conversations) return conversations
  return { kind: 'snapshot', course, ...draftFields, ...detail, ...conversations, unreadable }
}

/**
 * @param store The ready native store for the current profile.
 * @param ports Related reads captured synchronously in the same store opening.
 * @param ports.readLinks The fresh classified conversation-link inventory from Authoring.
 * @param ports.readPendingDeletion The separately acknowledged damaged-course deletion status, if wired.
 * @param ports.captureUnconfirmedCourseIds The opening's not-yet-acknowledged draft authorities.
 * @param ports.readDraftFacts Classified, minimal learner facts, never fact text.
 * @param ports.readDraftMaterials Classified material facts from the same opening, if wired.
 * @returns One synchronous capture of course authority before any native conversation lookup.
 */
export function bindAgentCourseSnapshot(
  store: Store | undefined,
  {
    readLinks,
    readPendingDeletion = () => undefined,
    captureUnconfirmedCourseIds = () => [],
    ...draftReaders
  }: SnapshotPorts,
) {
  const unsettled = { kind: 'storage-unavailable', reason: 'read-failed' } as const
  const notOpen = { kind: 'storage-unavailable', reason: 'not-open' } as const
  if (!store) {
    const unavailable = () => notOpen
    return Object.assign(unavailable, { readAuthority: unavailable })
  }
  const settled = (id: string, reserved: ReadonlySet<string>) =>
    !reserved.has(id) && isRecordPutSettled(store, 'courses', id)
  /**
   * Prove the deciding records without collecting any dependent diagnostics or links.
   * @param courseId The addressed course.
   * @param unconfirmed Reservations already captured for this synchronous read, if any.
   * @returns Visible course authority or a classified refusal, including unconfirmed draft facts.
   */
  const readAuthority = (courseId: string, unconfirmed?: ReadonlySet<string>) => {
    try {
      const reserved = unconfirmed ?? new Set(captureUnconfirmedCourseIds())
      if (!settled(courseId, reserved)) return unsettled
      // The confirmed decision can precede both the deleting marker and removal of the row.
      const pending = readPendingDeletion(courseId)
      if (pending)
        return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure } as const
      const course = bindCourseRecords(store, ignoreDiagnostic).read(courseId)
      if (course.kind === 'missing') return { kind: 'course-not-found', courseId } as const
      if (course.kind === 'unreadable')
        return unavailableCourse(courseId, recordReadReason(course.problem))
      const { data } = course
      if (data.state === 'deleting')
        return {
          kind: 'course-deleting',
          courseId,
          lastFailure: data.deletion.lastFailure,
        } as const
      if (data.state === 'draft' && !isRecordPutSettled(store, 'learner_profiles', courseId))
        return unsettled
      return { kind: 'admitted', course: data } as const
    } catch {
      return unsettled
    }
  }
  /**
   * @param request The addressed course and optional published module.
   * @param callingSessionId The native conversation that will receive the detail.
   * @returns A snapshot from the same opening, including confirmed links and draft facts.
   */
  const read = (
    request: AgentCourseRequest,
    callingSessionId: string,
  ): AgentCourseSnapshot | AgentCourseReadFailure => {
    try {
      const unconfirmed = new Set(captureUnconfirmedCourseIds())
      const authority = readAuthority(request.courseId, unconfirmed)
      if (authority.kind !== 'admitted') return authority
      const visibility: CourseVisibility = {
        settled: (id) => settled(id, unconfirmed),
        observedMain: () => observedMainReservation(store, callingSessionId, unconfirmed),
      }
      return capture(
        store,
        readLinks,
        readPendingDeletion,
        authority.course,
        request.moduleId,
        callingSessionId,
        visibility,
        draftReaders,
      )
    } catch {
      return unsettled
    }
  }
  return Object.assign(read, { readAuthority })
}
