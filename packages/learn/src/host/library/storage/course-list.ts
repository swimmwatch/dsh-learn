import type { readPlanVersion } from '../../authoring/index.ts'
import type { readModuleComposition } from '../../reading/index.ts'
import type { nativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import type { RecordDiagnostic, RecordDiagnosticSink } from '../../storage/record-reader.ts'
import {
  type ActiveCourseFacts,
  applyRecipientDiagnostic,
  type CourseListFacts,
  type CourseListRead,
  type CourseModuleFacts,
  type CourseRead,
  passThresholdFitsPlan,
  type RecipientDiagnosticFact,
  type UnreadableCourse,
} from '../model.ts'
import { bindCourseRecords, courseRecordContract } from './course-record.ts'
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
type SnapshotSource = {
  store: PublishedCourseStore
  report: RecordDiagnosticSink
  readers: PublishedModuleReaders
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
  if (!passThresholdFitsPlan(plan.data.modules, course.rules.passThreshold)) return damagedCourse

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
  moduleId,
  title,
  maxPoints,
  lessons,
}: PublishedModule): CourseModuleFacts & Pick<PublishedModule, 'moduleId' | 'title'> {
  return {
    moduleId,
    title,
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

function readActive(
  { store, report, readers }: SnapshotSource,
  course: ActiveCourse,
  diagnostics: () => readonly RecipientDiagnosticFact[] | undefined,
): ActiveCourseFacts | UnreadableCourse {
  const { courseId, title, shortDescription, description, rules, changeNumber } = course
  const authority = readPublishedModules(store, course, readers)
  if (!('modules' in authority)) {
    report(authority)
    return { courseId, title, problem: authority.problem }
  }
  return applyRecipientDiagnostic(
    {
      state: course.state,
      courseId,
      title,
      shortDescription,
      description,
      changeNumber,
      rules,
      createdAt: course.createdAt,
      origin: course.origin.kind,
      modules: authority.modules.map(listModuleFacts),
      passThreshold: rules.passThreshold,
      // Scores and study activity have no persisted writer at this boundary yet.
      score: 0,
      progressPercent: 0,
      lastActivityAt: null,
    },
    course.origin.kind === 'package' ? diagnostics() : undefined,
  )
}

function captureList(source: SnapshotSource): CourseListRead {
  const { store, report } = source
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
    const { state } = row.data
    if (state !== 'active') {
      courses.push({ courseId, state })
      continue
    }
    const course = readActive(source, row.data, () => {
      diagnostics ??= readRecipientDiagnostics(store, report)
      return diagnostics.get(courseId)
    })
    if ('problem' in course) unreadable.push(course)
    else courses.push(course)
  }
  return { kind: 'snapshot', courses, unreadable }
}

function captureCourse(source: SnapshotSource, courseId: string): CourseRead {
  const { store, report } = source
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
  return { kind: 'active', course }
}

/**
 * @param store The ready native domain for this profile opening, if available.
 * @param report The metadata-only storage diagnostic sink.
 * @param readers The owning features' reads for the course authority's pointers.
 * @returns List and addressed reads, each capturing metadata synchronously from one profile opening.
 */
export function bindCourseSnapshots(
  store: PublishedCourseStore | undefined,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
) {
  function readSnapshot<T>(
    capture: (source: SnapshotSource) => T,
  ): T | Extract<CourseRead, { kind: 'storage-unavailable' }> {
    if (!store) return { kind: 'storage-unavailable', reason: 'not-open' }
    try {
      // Do not yield between reading the deciding record and its confirmed pointers.
      return capture({ store, report, readers })
    } catch {
      return { kind: 'storage-unavailable', reason: 'read-failed' }
    }
  }
  return {
    readCourseListSnapshot: () => Promise.resolve(readSnapshot(captureList)),
    readCourseSnapshot: (courseId: string) =>
      Promise.resolve(readSnapshot((source) => captureCourse(source, courseId))),
  }
}
