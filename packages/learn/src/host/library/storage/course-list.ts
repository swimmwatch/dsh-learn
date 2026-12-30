import type { PreferencesAfterAck, SavedCoursePreferences } from '../../authoring/index.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord, type OccupiedRecord } from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import type { RecordDiagnostic, RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { isRecordPutSettled, requireSettledCourseAuthority } from '../../storage/record-writer.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import {
  type ActiveCourseCandidate,
  type ActiveCourseFacts,
  applyRecipientDiagnostic,
  type CourseListRead,
  type CourseModuleFacts,
  courseProgressUnavailable,
  type CourseRead,
  hasConfirmedProgress,
  passThresholdFitsPlan,
  type RecipientDiagnosticFact,
  type UnreadableCourse,
} from '../model.ts'
import type { AgentCourseListRead } from '../service/list-agent-courses.ts'
import { bindCourseRecords, courseRecordContract } from './course-record.ts'
import {
  type CourseProgramReaders,
  publishedProgramChecks,
  readCurrentCourseProgram,
} from './current-course-program.ts'
import { bindDiagnosticRecords } from './diagnostic-record.ts'

type TableName = keyof typeof nativeDomain.tables
export type PublishedCourseStore = {
  table(name: TableName): {
    entries(): Iterable<[string, unknown]>
    get(key: string): unknown
  }
}
export type PublishedModuleReaders = CourseProgramReaders & {
  readProgress?: (
    courseId: string,
    modules: PublishedModule[],
    report: RecordDiagnosticSink,
    activity?: {
      course: ActiveCourse
      awaitingDiagnostic: boolean
      readers: CourseProgramReaders
    },
  ) => Pick<ActiveCourseCandidate, 'progressPercent' | 'lastActivityAt' | 'currentLesson'>
}

const agentTables = [
  ['conversationLinks', 'conversation_links'],
  ['learnerProfiles', 'learner_profiles'],
  ['confirmations', 'confirmations'],
] as const
type ClassifiedAgentTables = Record<
  (typeof agentTables)[number][0],
  { entries(): Iterable<[key: string, record: OccupiedRecord<unknown>]> }
>
type AgentReaders = PublishedModuleReaders & {
  agentRecords: (store: PublishedCourseStore, report: RecordDiagnosticSink) => ClassifiedAgentTables
  // Only current, acknowledged decisions for this opening; not proposed or merely confirmed answers.
  pendingDeletionCourseIds: () => ReadonlySet<string>
  learnerContextDiagnostic?: () => RecordDiagnostic | undefined
}
type AgentSnapshot = Extract<AgentCourseListRead, { kind: 'snapshot' }>
type StorageUnavailable = Extract<CourseListRead, { kind: 'storage-unavailable' }>
type ReadPending = (id: string) => { lastFailure: string | null } | undefined
type PendingSnapshotReaders = {
  listPendingCourseIds?: () => ReadonlySet<string>
  readPendingCourseDeletion?: ReadPending
}
type SnapshotSource = {
  store: PublishedCourseStore
  report: RecordDiagnosticSink
  readers: PublishedModuleReaders
}
type CapturedActiveCourse = Omit<ActiveCourseFacts, 'progressPercent'> & ActiveCourseCandidate
type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  {
    state: 'active'
  }
>
function readAgentModules(
  store: PublishedCourseStore,
  course: ActiveCourse,
  readers: CourseProgramReaders,
): PublishedModules {
  const program = readCurrentCourseProgram(
    (table, key) => store.table(table).get(key),
    course,
    readers,
  )
  if ('problem' in program) return program
  return {
    modules: program.plan.modules.map(({ maxPoints, moduleId, title, weightPercent }) => {
      const composition = program.compositions.get(moduleId)
      return { maxPoints, moduleId, title, weightPercent, lessons: composition?.lessons ?? null }
    }),
  }
}

type Composition = Extract<
  ReturnType<PublishedModuleReaders['composition']>['record'],
  { kind: 'readable' }
>['data']

type PublishedModule = Pick<
  Extract<
    ReturnType<PublishedModuleReaders['plan']>['record'],
    { kind: 'readable' }
  >['data']['modules'][number],
  'moduleId' | 'title' | 'weightPercent' | 'maxPoints'
> & { lessons: Composition['lessons'] | null }

type PublishedModules = { modules: PublishedModule[] } | RecordDiagnostic

/**
 * @param store The current open store, with no asynchronous gap between reads.
 * @param course The active authority naming the exact plan and compositions.
 * @param readers The plan and composition record readers owned by their features.
 * @returns Ordered published metadata or the first broken authority.
 */
export function readPublishedModules(
  store: PublishedCourseStore,
  course: ActiveCourse,
  readers: PublishedModuleReaders,
): PublishedModules {
  const { courseId, currentPlanVersion, currentCompositions } = course
  const read = (table: TableName, key: string) => store.table(table).get(key)
  const {
    table: planTable,
    key: planKey,
    record: plan,
  } = readers.plan(read, courseId, currentPlanVersion)
  if (plan.kind === 'unreadable') return { table: planTable, key: planKey, problem: plan.problem }

  const damagedCourse = { table: 'courses', key: courseId, problem: 'damaged' } as const
  if (!passThresholdFitsPlan(plan.data.modules, course.rules.passThreshold)) return damagedCourse

  const checks = publishedProgramChecks(plan.data.modules, currentPlanVersion)
  const prepared = new Map<string, Composition['lessons']>()
  for (const pointer of currentCompositions) {
    if (!checks.hasModule(pointer.moduleId)) return damagedCourse
    const { table, key, record: composition } = readers.composition(read, courseId, pointer)
    if (composition.kind === 'unreadable') return { table, key, problem: composition.problem }
    if (!checks.acceptsPlanVersion(composition.data.planVersion))
      return { table, key, problem: 'damaged' }
    if (!checks.addUniqueMembers(composition.data.lessons)) return damagedCourse
    prepared.set(pointer.moduleId, composition.data.lessons)
  }
  return {
    modules: plan.data.modules.map(({ maxPoints, moduleId, title, weightPercent }) => ({
      maxPoints,
      moduleId,
      title,
      weightPercent,
      lessons: prepared.get(moduleId) ?? null,
    })),
  }
}

function listModuleFacts({
  maxPoints,
  lessons,
}: Pick<PublishedModule, 'maxPoints' | 'lessons'>): CourseModuleFacts {
  if (!lessons) return { maxPoints, prepared: null }
  return {
    maxPoints,
    prepared: {
      lessons: lessons.length,
      steps: lessons.reduce((count, lesson) => count + lesson.steps.length, 0),
    },
  }
}

/**
 * @param store The current open store.
 * @param report The metadata-only diagnostic sink.
 * @returns Classified recipient diagnostic facts grouped by owning course.
 */
export function readRecipientDiagnostics(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
) {
  const diagnostics = new Map<string, RecipientDiagnosticFact[]>()
  for (const [, record] of bindDiagnosticRecords(store, report).entries()) {
    if (!record.owner) continue
    const fact: RecipientDiagnosticFact =
      record.kind === 'readable'
        ? { kind: record.data.kind, state: record.data.state }
        : { kind: record.kind, problem: record.problem }
    const owned = diagnostics.get(record.owner)
    if (owned) owned.push(fact)
    else diagnostics.set(record.owner, [fact])
  }
  return diagnostics
}

/**
 * @param table The diagnosed native table.
 * @param key The untrusted storage address.
 * @returns A validated key or a non-identifying placeholder.
 */
export function safeProfileKey(table: string, key: string) {
  if (!isNativeRowKey(nativeDomain.tables, table, key)) return '[invalid-key]'
  // A valid opaque link key contains a reversible conversation address.
  return table === 'conversation_links' ? '[redacted-key]' : key
}

function addUnreadableProfileRecord(
  issues: RecordDiagnostic[],
  table: TableName,
  key: string,
  record: OccupiedRecord<unknown>,
) {
  if (record.kind === 'unreadable' && !record.owner)
    issues.push({ table, key: safeProfileKey(table, key), problem: record.problem })
}

function courseFacts<T extends CourseModuleFacts>(course: ActiveCourse, modules: T[]) {
  const { state, courseId, title, shortDescription, createdAt, origin, rules } = course
  return {
    state,
    courseId,
    title,
    shortDescription,
    createdAt,
    origin: origin.kind,
    modules,
    passThreshold: rules.passThreshold,
    // The current publication has no exercise result records.
    score: 0,
    lastActivityAt: null,
  }
}

/**
 * Read progress only after the plan and the required recipient diagnostic are classified.
 * @param source Same-opening record access and readers of active dependencies.
 * @param course Readable course authority.
 * @param diagnostics Classified recipient facts, used only for installed courses.
 * @param includeActivity Only library rows consume saved-place facts, not the addressed About view.
 * @returns Candidate metadata with the existing study metrics and the requested activity facts.
 */
function readActive(
  source: SnapshotSource,
  course: ActiveCourse,
  diagnostics: () => readonly RecipientDiagnosticFact[] | undefined,
  includeActivity = false,
): CapturedActiveCourse | UnreadableCourse {
  const { store, report, readers } = source
  const { courseId, title, description, rules, changeNumber } = course
  const authority = readPublishedModules(store, course, readers)
  if (!('modules' in authority)) {
    report(authority)
    return { courseId, title, problem: authority.problem }
  }
  const modules = authority.modules.map(({ moduleId, title, ...module }) => ({
    moduleId,
    title,
    ...listModuleFacts(module),
  }))
  const facts = applyRecipientDiagnostic(
    { ...courseFacts(course, modules), description, rules, changeNumber },
    course.origin.kind === 'package' ? diagnostics() : undefined,
  )
  if ('problem' in facts) return facts
  const activity = includeActivity
    ? { course, awaitingDiagnostic: facts.awaitingDiagnostic, readers }
    : undefined
  const study = readers.readProgress?.(courseId, authority.modules, report, activity)
  return { ...facts, ...(study ?? { progressPercent: 0 }) }
}

/**
 * An unreadable row without proved ownership belongs to profile diagnostics, not to an addressed
 * course result. Read dependent records only for active courses; drafts and deletions need neither.
 * @param store - Published course records for one inventory snapshot.
 * @param report - Sink for storage diagnostics during classification.
 * @param readCourse - Active-course projection after ownership and state have been established.
 * @returns Courses, per-course failures and unresolved profile-level records kept separately.
 */
function capture(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  readCourse: (course: ActiveCourse) => ActiveCourseCandidate | UnreadableCourse | undefined,
) {
  const records = bindCourseRecords(store, report)
  const courses: AgentSnapshot['courses'][number][] = []
  const unreadable: UnreadableCourse[] = []
  const unreadableProfileRecords: RecordDiagnostic[] = []
  for (const [courseId, row] of records.entries()) {
    if (!isRecordPutSettled(store, 'courses', courseId)) continue
    if (row.owner === null) {
      addUnreadableProfileRecord(unreadableProfileRecords, 'courses', courseId, row)
      continue
    }
    if (row.kind === 'unreadable') {
      unreadable.push({ courseId, title: null, problem: row.problem })
      continue
    }
    const { state, title, createdAt } = row.data
    if (state !== 'active') {
      courses.push(state === 'draft' ? { courseId, state, title, createdAt } : { courseId, state })
      continue
    }
    const course = readCourse(row.data)
    if (!course) continue
    if ('problem' in course) unreadable.push(course)
    else courses.push(course)
  }
  return { courses, unreadable, unreadableProfileRecords }
}

function bindSnapshot<Args extends unknown[], T>(
  store: PublishedCourseStore | undefined,
  read: (store: PublishedCourseStore, ...args: Args) => T,
) {
  return function readSnapshot(...args: Args): Promise<T | StorageUnavailable> {
    if (!store) return Promise.resolve({ kind: 'storage-unavailable', reason: 'not-open' })
    try {
      // Do not yield between reading a deciding record and its confirmed pointers.
      return Promise.resolve(read(store, ...args))
    } catch {
      return Promise.resolve({ kind: 'storage-unavailable', reason: 'read-failed' })
    }
  }
}

/**
 * Check pending deletion first, including decisions for a damaged row that cannot report its state.
 * @param source Same-opening record access and readers of active dependencies.
 * @param courseId Exact address; this read does not enumerate the library.
 * @param readPending The independent acknowledgement of deletion.
 * @returns Classified authority or an active projection of its confirmed dependencies.
 */
function captureCourse(
  source: SnapshotSource,
  courseId: string,
  readPending: ReadPending,
): CourseRead {
  const { store, report } = source
  requireSettledCourseAuthority(store, courseId)
  const pending = readPending(courseId)
  if (pending) return { kind: 'course-deleting', cleanupFailed: pending.lastFailure !== null }
  const raw = store.table('courses').get(courseId)
  if (raw === undefined) return { kind: 'missing' }
  const row = classifyRecord(courseId, raw, courseRecordContract)
  if (row.kind === 'unreadable') {
    report({ table: 'courses', key: courseId, problem: row.problem })
    return { kind: 'unreadable', problem: row.problem }
  }
  if (row.data.state === 'draft') return { kind: 'draft' }
  if (row.data.state === 'deleting') {
    return { kind: 'course-deleting', cleanupFailed: row.data.deletion.lastFailure !== null }
  }
  const course = readActive(source, row.data, () =>
    readRecipientDiagnostics(store, report).get(courseId),
  )
  if ('problem' in course) return { kind: 'unreadable', problem: course.problem }
  if (!hasConfirmedProgress(course)) return courseProgressUnavailable
  return { kind: 'active', course }
}

/**
 * @param store The ready native domain for this profile opening, if available.
 * @param report The metadata-only storage diagnostic sink.
 * @param readers The owning features' reads for the course authority's pointers.
 * @param readPendingIds The same-opening pending-deletion snapshot (throws if unknown).
 * @returns A reader capturing all requested metadata synchronously from one profile opening.
 */
export function bindCourseListSnapshot(
  store: PublishedCourseStore | undefined,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readPendingIds: () => ReadonlySet<string> = () => new Set(),
) {
  return bindSnapshot(store, (ready): Extract<CourseListRead, { kind: 'snapshot' }> => {
    const pending = readPendingIds()
    const source = { store: ready, report, readers }
    let diagnostics: ReturnType<typeof readRecipientDiagnostics> | undefined
    const { courses, unreadable } = capture(ready, report, (course) => {
      if (pending.has(course.courseId)) return
      return readActive(
        source,
        course,
        () => {
          diagnostics ??= readRecipientDiagnostics(ready, report)
          return diagnostics.get(course.courseId)
        },
        true,
      )
    })
    return {
      kind: 'snapshot',
      courses: courses
        .filter(({ courseId }) => !pending.has(courseId))
        .map((course) =>
          course.state === 'active' ? course : { courseId: course.courseId, state: course.state },
        ),
      unreadable: unreadable.filter(({ courseId }) => !pending.has(courseId)),
    }
  })
}

/**
 * @param store The ready native domain for this profile opening, if available.
 * @param report The metadata-only storage diagnostic sink.
 * @param readers The owning features' reads for the course authority's pointers.
 * @param pending Same-opening readers for the list's pending IDs and an addressed deletion status.
 * @returns List and addressed reads, each capturing metadata synchronously from one profile opening.
 */
export function bindCourseSnapshots(
  store: PublishedCourseStore | undefined,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  pending: PendingSnapshotReaders = {},
) {
  const { listPendingCourseIds, readPendingCourseDeletion = () => undefined } = pending
  return {
    readCourseListSnapshot: bindCourseListSnapshot(store, report, readers, listPendingCourseIds),
    readCourseSnapshot: bindSnapshot(store, (ready, courseId: string) =>
      captureCourse({ store: ready, report, readers }, courseId, readPendingCourseDeletion),
    ),
  }
}

/**
 * @param store The ready native domain for this profile opening, if available.
 * @param report The metadata-only storage diagnostic sink.
 * @param readers The authority, classified agent records and pending-deletion fact ports.
 * @returns A reader capturing the agent's typed facts within one synchronous profile read.
 */
export function bindAgentCourseListSnapshot(
  store: PublishedCourseStore | undefined,
  report: RecordDiagnosticSink,
  readers: AgentReaders,
) {
  return bindSnapshot(store, (ready): AgentSnapshot => {
    const pendingDeletionCourseIds = new Set(readers.pendingDeletionCourseIds())
    const reportAgent: RecordDiagnosticSink = ({ table, key, problem }) => {
      report({ table, key: safeProfileKey(table, key), problem })
    }
    const captured = capture(ready, reportAgent, (course) => {
      const authority = readAgentModules(ready, course, readers)
      if ('problem' in authority) {
        reportAgent(authority)
        return { courseId: course.courseId, title: course.title, problem: authority.problem }
      }
      if (pendingDeletionCourseIds.has(course.courseId)) return
      const modules = authority.modules.map(listModuleFacts)
      const progress = readers.readProgress?.(course.courseId, authority.modules, reportAgent)
      const progressPercent = progress ? progress.progressPercent : 0
      return applyRecipientDiagnostic({ ...courseFacts(course, modules), progressPercent })
    })
    const { unreadableProfileRecords } = captured
    const agentRecords = readers.agentRecords(ready, reportAgent)
    const diagnostics = bindDiagnosticRecords(ready, reportAgent)
    const saved = preservation.inspect(ready.table('set_aside_records'), () => {})
    const sources = [
      ...agentTables.map(([name, table]) => [table, agentRecords[name]] as const),
      ['diagnostics', diagnostics],
      ['set_aside_records', saved],
    ] as const
    for (const [table, source] of sources) {
      for (const [key, record] of source.entries())
        addUnreadableProfileRecord(unreadableProfileRecords, table, key, record)
    }
    const learnerContext = readers.learnerContextDiagnostic?.()
    if (learnerContext) {
      const { table, key, problem } = learnerContext
      unreadableProfileRecords.push({ table, key: safeProfileKey(table, key), problem })
      reportAgent(learnerContext)
    }
    return {
      ...captured,
      kind: 'snapshot',
      pendingDeletionCourseIds,
    }
  })
}

type SavedPreferenceReaders = {
  pendingIds: () => ReadonlySet<string>
  courseSettled: (id: string) => boolean
  draftPreferences: (id: string) => SavedCoursePreferences | undefined
}

/**
 * A draft can prove only a saved override; an active course needs readable published authority.
 * @param source Same-opening record access and readers of active dependencies.
 * @param source.store Access to the current plan and composition rows.
 * @param source.report Bounded metadata diagnostics for unreadable authority.
 * @param source.readers The owning features' readers of the active dependencies.
 * @param id Exact acknowledged address.
 * @param raw The course row for this address.
 * @param readDraft Read only the draft's acknowledged overrides, not its effective defaults.
 * @returns The title and saved preference values, excluding deleting and unreadable courses.
 */
function savedPreferences(
  { store, report, readers }: SnapshotSource,
  id: string,
  raw: unknown,
  readDraft: SavedPreferenceReaders['draftPreferences'],
) {
  const row = classifyRecord(id, raw, courseRecordContract)
  if (row.kind === 'unreadable') {
    report({ table: 'courses', key: id, problem: row.problem })
    return
  }
  const course = row.data
  if (course.state === 'deleting') return
  if (course.state === 'draft') {
    const preferences = readDraft(id)
    if (preferences) return { title: course.title, preferences }
    return
  }
  const program = readAgentModules(store, course, readers)
  if ('problem' in program) {
    report(program)
    return
  }
  return { title: course.title, preferences: course.preferences }
}

/**
 * Pending or unknown puts in this opening cannot supply either a preference or a title.
 * @param store The ready native domain for this profile opening.
 * @param report Metadata-only diagnostics for unreadable courses.
 * @param readers The plan and composition record readers owned by their features.
 * @param observed The existing deletion/draft decisions and observed preference-bearing puts.
 * @returns A synchronous capture for an erase report. A mixed write can supply its addressed
 * course's next saved preferences; only the course workflow can release that report after its ACK.
 */
export function bindSavedCoursePreferences(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  observed: SavedPreferenceReaders,
) {
  return (addressed?: PreferencesAfterAck) =>
    readConfirmed(() => {
      const pending = observed.pendingIds()
      const source = { store, report, readers }
      const captured = []
      for (const [id, raw] of store.table('courses').entries()) {
        if (pending.has(id) || !observed.courseSettled(id)) continue
        const next = addressed?.courseId === id ? addressed.preferences : undefined
        const draft = next ? () => next : observed.draftPreferences
        const saved = savedPreferences(source, id, raw, draft)
        if (saved) captured.push(next ? { ...saved, preferences: next } : saved)
      }
      return captured
    })
}
