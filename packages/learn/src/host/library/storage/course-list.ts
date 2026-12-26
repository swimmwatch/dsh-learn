import type { planContract } from '../../authoring/index.ts'
import type { compositionRecordContract } from '../../reading/index.ts'
import type { openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord, type RecordContract } from '../../storage/record-envelope.ts'
import type { createRecordReader } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type {
  CourseListFacts,
  CourseListRead,
  CourseModuleFacts,
  UnreadableCourse,
} from '../model.ts'
import { bindCourseRecords, type courseRecordContract } from './course-record.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>
type Report = Parameters<typeof createRecordReader>[3]
type Contracts = { plan: typeof planContract; composition: typeof compositionRecordContract }
type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  {
    state: 'active'
  }
>
type PlanRead =
  | { modules: CourseModuleFacts[] }
  | {
      table: 'plan_versions' | 'compositions'
      key: string
      problem: UnreadableCourse['problem']
    }

function readPointer<T>(
  rows: { get(key: string): unknown },
  key: string,
  contract: RecordContract<T>,
) {
  return classifyRecord(
    key,
    readConfirmed(() => rows.get(key)),
    contract,
  )
}

function readModules(store: Store, course: ActiveCourse, contracts: Contracts): PlanRead {
  const { courseId, currentPlanVersion, currentCompositions } = course
  const planKey = `${courseId}/${String(currentPlanVersion)}`
  const plans = readConfirmed(() => store.table('plan_versions'))
  const plan = readPointer(plans, planKey, contracts.plan)
  if (plan.kind === 'unreadable')
    return { table: 'plan_versions', key: planKey, problem: plan.problem }

  const table = 'compositions'
  const compositions = readConfirmed(() => store.table(table))
  const planned = new Set(plan.data.modules.map(({ moduleId }) => moduleId))
  const prepared = new Map<string, NonNullable<CourseModuleFacts['prepared']>>()
  for (const { moduleId, compositionNumber } of currentCompositions) {
    const key = `${courseId}/${moduleId}/${String(compositionNumber)}`
    if (!planned.has(moduleId)) return { table, key, problem: 'damaged' }
    const composition = readPointer(compositions, key, contracts.composition)
    if (composition.kind === 'unreadable') return { table, key, problem: composition.problem }
    // A published composition can predate the current plan, but cannot come from an unconfirmed one.
    if (composition.data.planVersion > currentPlanVersion) return { table, key, problem: 'damaged' }
    const { lessons } = composition.data
    prepared.set(moduleId, {
      lessons: lessons.length,
      steps: lessons.reduce((count, lesson) => count + lesson.steps.length, 0),
    })
  }
  return {
    modules: plan.data.modules.map(({ maxPoints, moduleId }) => ({
      maxPoints,
      prepared: prepared.get(moduleId) ?? null,
    })),
  }
}

function capture(store: Store, report: Report, contracts: Contracts): CourseListRead {
  const records = readConfirmed(() => bindCourseRecords(store, report))
  const courses: CourseListFacts[] = []
  const unreadable: UnreadableCourse[] = []
  for (const courseId of records.courseIds()) {
    const row = records.read(courseId)
    if (row.kind === 'missing') continue
    if (row.kind === 'unreadable') {
      unreadable.push({ courseId, title: null, problem: row.problem })
      continue
    }
    const { state, title, shortDescription, iconFileId, createdAt, origin, rules } = row.data
    if (state !== 'active') {
      courses.push({ courseId, state })
      continue
    }
    const authority = readModules(store, row.data, contracts)
    if (!('modules' in authority)) {
      report(authority)
      unreadable.push({ courseId, title, problem: authority.problem })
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
 * @param contracts The owning features' contracts for the course authority's pointers.
 * @returns A reader capturing all requested metadata synchronously from one profile opening.
 */
export function bindCourseListSnapshot(
  store: Store | undefined,
  report: Report,
  contracts: Contracts,
) {
  return function readCourseListSnapshot(): Promise<CourseListRead> {
    if (!store) return Promise.resolve({ kind: 'storage-unavailable', reason: 'not-open' })
    try {
      return Promise.resolve(capture(store, report, contracts))
    } catch (error) {
      if (error instanceof StoreError && error.outcome.kind === 'storage-unavailable')
        return Promise.resolve(error.outcome)
      return Promise.reject(
        error instanceof Error ? error : new Error('Unexpected snapshot failure'),
      )
    }
  }
}
