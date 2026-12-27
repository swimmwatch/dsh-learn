import { nativeDomain } from '../../storage/native-domain.ts'
import type { OccupiedRecord } from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import type { RecordDiagnostic, RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import {
  applyRecipientDiagnostic,
  type CourseListRead,
  type CourseModuleFacts,
  type RecipientDiagnosticFact,
  type UnreadableCourse,
} from '../model.ts'
import type { AgentCourseListRead } from '../service/list-agent-courses.ts'
import { bindCourseRecords, type courseRecordContract } from './course-record.ts'
import { type CourseProgramReaders, readCurrentCourseProgram } from './current-course-program.ts'
import { bindDiagnosticRecords } from './diagnostic-record.ts'

type TableName = keyof typeof nativeDomain.tables
export type PublishedCourseStore = {
  table(name: TableName): {
    entries(): Iterable<[string, unknown]>
    get(key: string): unknown
  }
}
export type PublishedModuleReaders = CourseProgramReaders

const agentTables = [
  ['conversationLinks', 'conversation_links'],
  ['learnerProfiles', 'learner_profiles'],
  ['confirmations', 'confirmations'],
] as const
type ClassifiedAgentTables = Record<
  (typeof agentTables)[number][0],
  { entries(): Iterable<[key: string, record: OccupiedRecord<unknown>]> }
>
type AgentReaders = CourseProgramReaders & {
  agentRecords: (store: PublishedCourseStore, report: RecordDiagnosticSink) => ClassifiedAgentTables
  // Only current, acknowledged decisions for this opening; not proposed or merely confirmed answers.
  pendingDeletionCourseIds: () => ReadonlySet<string>
}
type AgentSnapshot = Extract<AgentCourseListRead, { kind: 'snapshot' }>
type StorageUnavailable = Extract<CourseListRead, { kind: 'storage-unavailable' }>
type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  {
    state: 'active'
  }
>
type PlanRead = { modules: CourseModuleFacts[] } | RecordDiagnostic

function readAgentModules(
  store: PublishedCourseStore,
  course: ActiveCourse,
  readers: CourseProgramReaders,
): PlanRead {
  const program = readCurrentCourseProgram(
    (table, key) => store.table(table).get(key),
    course,
    readers,
  )
  if ('problem' in program) return program
  return {
    modules: program.plan.modules.map(({ maxPoints, moduleId }) => {
      const composition = program.compositions.get(moduleId)
      return listModuleFacts({ maxPoints, lessons: composition?.lessons ?? null })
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

function uniqueMembers(
  lessons: Composition['lessons'],
  lessonIds: Set<string>,
  stepIds: Set<string>,
) {
  for (const { lessonId, steps } of lessons) {
    if (lessonIds.has(lessonId)) return false
    lessonIds.add(lessonId)
    for (const { stepId } of steps) {
      if (stepIds.has(stepId)) return false
      stepIds.add(stepId)
    }
  }
  return true
}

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
  const planned = new Set(plan.data.modules.map(({ moduleId }) => moduleId))
  const prepared = new Map<string, Composition['lessons']>()
  const lessonIds = new Set<string>()
  const stepIds = new Set<string>()
  for (const pointer of currentCompositions) {
    if (!planned.has(pointer.moduleId)) return damagedCourse
    const { table, key, record: composition } = readers.composition(read, courseId, pointer)
    if (composition.kind === 'unreadable') return { table, key, problem: composition.problem }
    // A published composition can predate the current plan, but cannot come from an unconfirmed one.
    if (composition.data.planVersion > currentPlanVersion) return { table, key, problem: 'damaged' }
    if (!uniqueMembers(composition.data.lessons, lessonIds, stepIds)) return damagedCourse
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

function capture(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  readModules: (course: ActiveCourse) => PlanRead,
  recipientFacts: (course: ActiveCourse) => readonly RecipientDiagnosticFact[] | undefined,
) {
  const records = bindCourseRecords(store, report)
  const courses: AgentSnapshot['courses'][number][] = []
  const unreadable: UnreadableCourse[] = []
  const unreadableProfileRecords: RecordDiagnostic[] = []
  for (const [courseId, row] of records.entries()) {
    if (row.owner === null) {
      addUnreadableProfileRecord(unreadableProfileRecords, 'courses', courseId, row)
      continue
    }
    if (row.kind === 'unreadable') {
      unreadable.push({ courseId, title: null, problem: row.problem })
      continue
    }
    const { state, title, shortDescription, createdAt, origin, rules } = row.data
    if (state !== 'active') {
      courses.push(state === 'draft' ? { courseId, state, title, createdAt } : { courseId, state })
      continue
    }
    const authority = readModules(row.data)
    if (!('modules' in authority)) {
      report(authority)
      unreadable.push({ courseId, title, problem: authority.problem })
      continue
    }
    const course = applyRecipientDiagnostic(
      {
        state,
        courseId,
        title,
        shortDescription,
        createdAt,
        origin: origin.kind,
        modules: authority.modules,
        passThreshold: rules.passThreshold,
        // Scores and study activity have no persisted writer at this boundary yet.
        score: 0,
        progressPercent: 0,
        lastActivityAt: null,
      },
      recipientFacts(row.data),
    )
    if ('problem' in course) unreadable.push(course)
    else courses.push(course)
  }
  return { courses, unreadable, unreadableProfileRecords }
}

function bindSnapshot<T>(
  store: PublishedCourseStore | undefined,
  read: (store: PublishedCourseStore) => T,
) {
  return function readSnapshot(): Promise<T | StorageUnavailable> {
    if (!store) return Promise.resolve({ kind: 'storage-unavailable', reason: 'not-open' })
    try {
      return Promise.resolve(read(store))
    } catch {
      return Promise.resolve({ kind: 'storage-unavailable', reason: 'read-failed' })
    }
  }
}

/**
 * @param store The ready native domain for this profile opening, if available.
 * @param report The metadata-only storage diagnostic sink.
 * @param readers The owning features' reads for the course authority's pointers.
 * @param readPending The same-opening pending-deletion snapshot (throws if unknown).
 * @returns A reader capturing all requested metadata synchronously from one profile opening.
 */
export function bindCourseListSnapshot(
  store: PublishedCourseStore | undefined,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readPending: () => ReadonlySet<string> = () => new Set(),
) {
  return bindSnapshot(store, (ready): Extract<CourseListRead, { kind: 'snapshot' }> => {
    const pending = readPending()
    const readModules = (course: ActiveCourse): PlanRead => {
      const authority = readPublishedModules(ready, course, readers)
      if ('problem' in authority) return authority
      return { modules: authority.modules.map(listModuleFacts) }
    }
    let diagnostics: ReturnType<typeof readRecipientDiagnostics> | undefined
    const { courses, unreadable } = capture(ready, report, readModules, ({ courseId, origin }) => {
      // Only panel package cards need to evaluate the recipient diagnostic wait.
      if (origin.kind !== 'package') return undefined
      diagnostics ??= readRecipientDiagnostics(ready, report)
      return diagnostics.get(courseId)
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
    const captured = capture(
      ready,
      reportAgent,
      (course) => readAgentModules(ready, course, readers),
      () => undefined,
    )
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
    return {
      ...captured,
      kind: 'snapshot',
      pendingDeletionCourseIds,
    }
  })
}
