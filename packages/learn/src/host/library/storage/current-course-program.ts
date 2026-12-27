import type { readPlanVersion } from '../../authoring/index.ts'
import type { readModuleComposition } from '../../reading/index.ts'
import type { RecordDiagnostic } from '../../storage/record-reader.ts'
import { passThresholdFitsPlan } from '../model.ts'
import type { parseCourseRecord } from './course-record.ts'

type ActiveCourse = Extract<NonNullable<ReturnType<typeof parseCourseRecord>>, { state: 'active' }>
type Read = (table: 'plan_versions' | 'compositions', key: string) => unknown
export type CourseProgramReaders = {
  plan: typeof readPlanVersion
  composition: typeof readModuleComposition
}
type Plan = Extract<ReturnType<typeof readPlanVersion>['record'], { kind: 'readable' }>['data']
type Composition = Extract<
  ReturnType<typeof readModuleComposition>['record'],
  { kind: 'readable' }
>['data']

function newerDiagnostic({
  table,
  key,
  record,
}: ReturnType<typeof readPlanVersion | typeof readModuleComposition>):
  RecordDiagnostic | undefined {
  if (record.kind === 'unreadable' && record.problem === 'newer-version')
    return { table, key, problem: record.problem }
}

function firstOccurrence(ids: Set<string>, id: string) {
  if (ids.has(id)) return false
  ids.add(id)
  return true
}

/**
 * @param read Synchronous reads from one store opening.
 * @param course Readable authority naming exact current records.
 * @param readers Owning feature readers for plans and compositions.
 * @returns One complete current program or its most significant diagnostic.
 */
export function readCurrentCourseProgram(
  read: Read,
  course: ActiveCourse,
  readers: CourseProgramReaders,
): { plan: Plan; compositions: ReadonlyMap<string, Composition> } | RecordDiagnostic {
  const { courseId, currentPlanVersion } = course
  const planSlot = readers.plan(read, courseId, currentPlanVersion)
  const newerPlan = newerDiagnostic(planSlot)
  if (newerPlan) return newerPlan

  const { table, key, record: plan } = planSlot
  const planned =
    plan.kind === 'readable'
      ? new Set(plan.data.modules.map(({ moduleId }) => moduleId))
      : undefined
  const result = scanCompositions(read, course, readers.composition, planned)
  if ('problem' in result) return result
  if (plan.kind === 'unreadable') return { table, key, problem: plan.problem }
  if (!passThresholdFitsPlan(plan.data.modules, course.rules.passThreshold))
    return { table: 'courses', key: courseId, problem: 'damaged' }
  return { plan: plan.data, compositions: result.compositions }
}

function scanCompositions(
  read: Read,
  { courseId, currentPlanVersion, currentCompositions }: ActiveCourse,
  readComposition: typeof readModuleComposition,
  planned: ReadonlySet<string> | undefined,
) {
  const damagedCourse = { table: 'courses', key: courseId, problem: 'damaged' } as const
  const compositions = new Map<string, Composition>()
  const lessons = new Set<string>()
  const steps = new Set<string>()
  let damaged: RecordDiagnostic | undefined
  for (const pointer of currentCompositions) {
    const slot = readComposition(read, courseId, pointer)
    // The readable course already proves these addresses, even if its plan is damaged.
    const newerComposition = newerDiagnostic(slot)
    if (newerComposition) return newerComposition
    if (damaged || !planned) continue
    const data = applicableComposition(slot.record, currentPlanVersion)
    if (!planned.has(pointer.moduleId)) damaged = damagedCourse
    else if (!data) damaged = { table: slot.table, key: slot.key, problem: 'damaged' }
    else if (!uniqueComposition(data, lessons, steps)) damaged = damagedCourse
    else compositions.set(pointer.moduleId, data)
  }
  return damaged ?? { compositions }
}

function applicableComposition(
  record: ReturnType<typeof readModuleComposition>['record'],
  currentPlanVersion: number,
) {
  // Preparation under an older plan may remain current, but not preparation from a future plan.
  if (record.kind === 'readable' && record.data.planVersion <= currentPlanVersion)
    return record.data
}

function uniqueComposition(composition: Composition, lessons: Set<string>, steps: Set<string>) {
  return composition.lessons.every(
    (lesson) =>
      firstOccurrence(lessons, lesson.lessonId) &&
      lesson.steps.every(({ stepId }) => firstOccurrence(steps, stepId)),
  )
}
