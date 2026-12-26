import type { readPlanVersion } from '../../authoring/index.ts'
import type { readModuleComposition } from '../../reading/index.ts'
import type { nativeDomain } from '../../storage/native-domain.ts'
import type { createRecordReader } from '../../storage/record-reader.ts'
import type {
  CourseListFacts,
  CourseListRead,
  CourseModuleFacts,
  UnreadableCourse,
} from '../model.ts'
import { bindCourseRecords, type courseRecordContract } from './course-record.ts'
import { bindDiagnosticRecords } from './diagnostic-record.ts'

type Store = {
  table(name: keyof typeof nativeDomain.tables): {
    entries(): Iterable<[string, unknown]>
    get(key: string): unknown
  }
}
type Report = Parameters<typeof createRecordReader>[3]
type AuthorityReaders = { plan: typeof readPlanVersion; composition: typeof readModuleComposition }
type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  {
    state: 'active'
  }
>
type PlanRead = { modules: CourseModuleFacts[] } | Parameters<Report>[0]
type Composition = Extract<
  ReturnType<typeof readModuleComposition>['record'],
  { kind: 'readable' }
>['data']

function prepareCounts(
  lessons: Composition['lessons'],
  lessonIds: Set<string>,
  stepIds: Set<string>,
) {
  let steps = 0
  for (const { lessonId, steps: lessonSteps } of lessons) {
    if (lessonIds.has(lessonId)) return undefined
    lessonIds.add(lessonId)
    for (const { stepId } of lessonSteps) {
      if (stepIds.has(stepId)) return undefined
      stepIds.add(stepId)
      steps++
    }
  }
  return { lessons: lessons.length, steps }
}

function readModules(store: Store, course: ActiveCourse, readers: AuthorityReaders): PlanRead {
  const { courseId, currentPlanVersion, currentCompositions } = course
  const read = (table: Parameters<Store['table']>[0], key: string) => store.table(table).get(key)
  const {
    table: planTable,
    key: planKey,
    record: plan,
  } = readers.plan(read, courseId, currentPlanVersion)
  if (plan.kind === 'unreadable') return { table: planTable, key: planKey, problem: plan.problem }

  const damagedCourse = { table: 'courses', key: courseId, problem: 'damaged' } as const
  const planned = new Set(plan.data.modules.map(({ moduleId }) => moduleId))
  const prepared = new Map<string, NonNullable<CourseModuleFacts['prepared']>>()
  const lessonIds = new Set<string>()
  const stepIds = new Set<string>()
  for (const pointer of currentCompositions) {
    if (!planned.has(pointer.moduleId)) return damagedCourse
    const { table, key, record: composition } = readers.composition(read, courseId, pointer)
    if (composition.kind === 'unreadable') return { table, key, problem: composition.problem }
    // A published composition can predate the current plan, but cannot come from an unconfirmed one.
    if (composition.data.planVersion > currentPlanVersion) return { table, key, problem: 'damaged' }
    const counts = prepareCounts(composition.data.lessons, lessonIds, stepIds)
    if (!counts) return damagedCourse
    prepared.set(pointer.moduleId, counts)
  }
  return {
    modules: plan.data.modules.map(({ maxPoints, moduleId }) => ({
      maxPoints,
      prepared: prepared.get(moduleId) ?? null,
    })),
  }
}

type DiagnosticStatus = 'finished' | UnreadableCourse['problem']

function readRecipientDiagnostics(store: Store, report: Report): Map<string, DiagnosticStatus> {
  const statuses = new Map<string, DiagnosticStatus>()
  for (const [, record] of bindDiagnosticRecords(store, report).entries()) {
    if (!record.owner) continue
    if (record.kind === 'readable') {
      if (record.data.kind === 'required' && record.data.state === 'finished')
        statuses.set(record.owner, 'finished')
      continue
    }
    const previous = statuses.get(record.owner)
    // Unknown rows matter only when no readable required completion establishes the result.
    if (previous !== 'finished' && previous !== 'newer-version')
      statuses.set(record.owner, record.problem)
  }
  return statuses
}

function capture(store: Store, report: Report, readers: AuthorityReaders): CourseListRead {
  const records = bindCourseRecords(store, report)
  const courses: CourseListFacts[] = []
  const unreadable: UnreadableCourse[] = []
  let diagnostics: Map<string, DiagnosticStatus> | undefined
  for (const [courseId, row] of records.entries()) {
    if (row.owner === null) continue
    if (row.kind === 'unreadable') {
      unreadable.push({ courseId, title: null, problem: row.problem })
      continue
    }
    const { state, title, shortDescription, iconFileId, createdAt, origin, rules } = row.data
    if (state !== 'active') {
      courses.push({ courseId, state })
      continue
    }
    const authority = readModules(store, row.data, readers)
    if (!('modules' in authority)) {
      report(authority)
      unreadable.push({ courseId, title, problem: authority.problem })
      continue
    }
    const diagnostic =
      origin.kind === 'created'
        ? 'finished'
        : (diagnostics ??= readRecipientDiagnostics(store, report)).get(courseId)
    if (diagnostic && diagnostic !== 'finished') {
      unreadable.push({ courseId, title, problem: diagnostic })
      continue
    }
    courses.push({
      state,
      courseId,
      title,
      shortDescription,
      iconFileId,
      createdAt,
      origin: origin.kind,
      awaitingDiagnostic: diagnostic !== 'finished',
      modules: authority.modules,
      passThreshold: rules.passThreshold,
      // Scores and study activity have no persisted writer at this boundary yet.
      score: 0,
      progressPercent: 0,
      lastActivityAt: null,
    })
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
  store: Store | undefined,
  report: Report,
  readers: AuthorityReaders,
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
