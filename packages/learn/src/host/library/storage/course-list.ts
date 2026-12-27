import type { readPlanVersion } from '../../authoring/index.ts'
import type { readModuleComposition } from '../../reading/index.ts'
import type { nativeDomain } from '../../storage/native-domain.ts'
import type { RecordDiagnostic, RecordDiagnosticSink } from '../../storage/record-reader.ts'
import {
  applyRecipientDiagnostic,
  type CourseListFacts,
  type CourseListRead,
  type CourseModuleFacts,
  type RecipientDiagnosticFact,
  type UnreadableCourse,
} from '../model.ts'
import { bindCourseRecords, type courseRecordContract } from './course-record.ts'
import { bindDiagnosticRecords } from './diagnostic-record.ts'

type TableName = keyof typeof nativeDomain.tables
export type PublishedCourseStore = {
  table(name: TableName): {
    entries(): Iterable<[string, unknown]>
    get(key: string): unknown
  }
}
export type PublishedModuleReaders = {
  plan: typeof readPlanVersion
  composition: typeof readModuleComposition
}
type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  {
    state: 'active'
  }
>
type Composition = Extract<
  ReturnType<typeof readModuleComposition>['record'],
  { kind: 'readable' }
>['data']

type PublishedModule = Pick<
  Extract<
    ReturnType<typeof readPlanVersion>['record'],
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

function listModuleFacts({ maxPoints, lessons }: PublishedModule): CourseModuleFacts {
  return {
    maxPoints,
    prepared: lessons && {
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

function capture(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
): CourseListRead {
  const records = bindCourseRecords(store, report)
  const courses: CourseListFacts[] = []
  const unreadable: UnreadableCourse[] = []
  let diagnostics: ReturnType<typeof readRecipientDiagnostics> | undefined
  for (const [courseId, row] of records.entries()) {
    if (row.owner === null) continue
    if (row.kind === 'unreadable') {
      unreadable.push({ courseId, title: null, problem: row.problem })
      continue
    }
    const { state, title, shortDescription, createdAt, origin, rules } = row.data
    if (state !== 'active') {
      courses.push({ courseId, state })
      continue
    }
    const authority = readPublishedModules(store, row.data, readers)
    if (!('modules' in authority)) {
      report(authority)
      unreadable.push({ courseId, title, problem: authority.problem })
      continue
    }
    // A snapshot of only created courses does not need to touch the diagnostics table.
    if (origin.kind === 'package') diagnostics ??= readRecipientDiagnostics(store, report)
    const course = applyRecipientDiagnostic(
      {
        state,
        courseId,
        title,
        shortDescription,
        createdAt,
        origin: origin.kind,
        modules: authority.modules.map(listModuleFacts),
        passThreshold: rules.passThreshold,
        // Scores and study activity have no persisted writer at this boundary yet.
        score: 0,
        progressPercent: 0,
        lastActivityAt: null,
      },
      diagnostics?.get(courseId),
    )
    if ('problem' in course) unreadable.push(course)
    else courses.push(course)
  }
  return { kind: 'snapshot', courses, unreadable }
}

/**
 * @param store The ready native domain for this profile opening, if available.
 * @param report The metadata-only storage diagnostic sink.
 * @param readers The owning features' reads for the course authority's pointers.
 * @returns A reader capturing all requested metadata synchronously from one profile opening.
 */
export function bindCourseListSnapshot(
  store: PublishedCourseStore | undefined,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
) {
  return function readCourseListSnapshot(): Promise<CourseListRead> {
    if (!store) return Promise.resolve({ kind: 'storage-unavailable', reason: 'not-open' })
    try {
      return Promise.resolve(capture(store, report, readers))
    } catch {
      return Promise.resolve({ kind: 'storage-unavailable', reason: 'read-failed' })
    }
  }
}
