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
type Store = {
  table(name: TableName): {
    entries(): Iterable<[string, unknown]>
    get(key: string): unknown
  }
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
type AgentReaders = CourseProgramReaders & {
  agentRecords: (store: Store, report: RecordDiagnosticSink) => ClassifiedAgentTables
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

function readModules(store: Store, course: ActiveCourse, readers: CourseProgramReaders): PlanRead {
  const program = readCurrentCourseProgram(
    (table, key) => store.table(table).get(key),
    course,
    readers,
  )
  if ('problem' in program) return program
  return {
    modules: program.plan.modules.map(({ maxPoints, moduleId }) => {
      const current = program.compositions.get(moduleId)
      const prepared = current
        ? {
            lessons: current.lessons.length,
            steps: current.lessons.reduce((sum, { steps }) => sum + steps.length, 0),
          }
        : null
      return { maxPoints, prepared }
    }),
  }
}

function readRecipientDiagnostics(store: Store, report: RecordDiagnosticSink) {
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
  store: Store,
  report: RecordDiagnosticSink,
  readers: CourseProgramReaders,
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
    const authority = readModules(store, row.data, readers)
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

function bindSnapshot<T>(store: Store | undefined, read: (store: Store) => T) {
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
 * @returns A reader capturing all requested metadata synchronously from one profile opening.
 */
export function bindCourseListSnapshot(
  store: Store | undefined,
  report: RecordDiagnosticSink,
  readers: CourseProgramReaders,
) {
  return bindSnapshot(store, (ready): Extract<CourseListRead, { kind: 'snapshot' }> => {
    let diagnostics: ReturnType<typeof readRecipientDiagnostics> | undefined
    const { courses, unreadable } = capture(ready, report, readers, ({ courseId, origin }) => {
      // Only panel package cards need to evaluate the recipient diagnostic wait.
      if (origin.kind !== 'package') return undefined
      diagnostics ??= readRecipientDiagnostics(ready, report)
      return diagnostics.get(courseId)
    })
    return {
      kind: 'snapshot',
      courses: courses.map((course) =>
        course.state === 'active' ? course : { courseId: course.courseId, state: course.state },
      ),
      unreadable,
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
  store: Store | undefined,
  report: RecordDiagnosticSink,
  readers: AgentReaders,
) {
  return bindSnapshot(store, (ready): AgentSnapshot => {
    const reportAgent: RecordDiagnosticSink = ({ table, key, problem }) => {
      report({ table, key: safeProfileKey(table, key), problem })
    }
    const captured = capture(ready, reportAgent, readers, () => undefined)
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
      pendingDeletionCourseIds: new Set(readers.pendingDeletionCourseIds()),
    }
  })
}
