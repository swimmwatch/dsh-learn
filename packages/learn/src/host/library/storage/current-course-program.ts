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

/**
 * @param modules The modules in the readable published plan for this snapshot.
 * @param currentPlanVersion The exact version named by the course's authority.
 * @returns Publication checks with member IDs tracked across its current compositions.
 */
export function publishedProgramChecks(modules: Plan['modules'], currentPlanVersion: number) {
  const moduleIds = new Set(modules.map(({ moduleId }) => moduleId))
  const lessonIds = new Set<string>()
  const stepIds = new Set<string>()
  return {
    hasModule: (moduleId: string) => moduleIds.has(moduleId),
    // Older preparation may remain current, but an unconfirmed plan cannot supply it.
    acceptsPlanVersion: (planVersion: number) => planVersion <= currentPlanVersion,
    addUniqueMembers(lessons: Composition['lessons']) {
      for (const { lessonId, steps } of lessons) {
        if (lessonIds.has(lessonId)) return false
        lessonIds.add(lessonId)
        for (const { stepId } of steps) {
          if (stepIds.has(stepId)) return false
          stepIds.add(stepId)
        }
      }
      return true
    },
  }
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
  const checks =
    plan.kind === 'readable'
      ? publishedProgramChecks(plan.data.modules, currentPlanVersion)
      : undefined
  const result = scanCompositions(read, course, readers.composition, checks)
  if ('problem' in result) return result
  if (plan.kind === 'unreadable') return { table, key, problem: plan.problem }
  if (!passThresholdFitsPlan(plan.data.modules, course.rules.passThreshold))
    return { table: 'courses', key: courseId, problem: 'damaged' }
  return { plan: plan.data, compositions: result.compositions }
}

/**
 * Keep scanning proved addresses after damage so newer-version evidence can take precedence.
 * @param read Synchronous reads from the opening that supplied the course.
 * @param course Course authority naming the only composition addresses to inspect.
 * @param course.courseId Owner of the confirmed pointers.
 * @param course.currentCompositions Exact published composition versions.
 * @param readComposition The feature's classifier for a named composition slot.
 * @param checks Omitted when the plan cannot prove membership or uniqueness.
 * @returns The strongest diagnostic found, or the applicable compositions.
 */
function scanCompositions(
  read: Read,
  { courseId, currentCompositions }: ActiveCourse,
  readComposition: typeof readModuleComposition,
  checks: ReturnType<typeof publishedProgramChecks> | undefined,
) {
  const damagedCourse = { table: 'courses', key: courseId, problem: 'damaged' } as const
  const compositions = new Map<string, Composition>()
  let damaged: RecordDiagnostic | undefined
  for (const pointer of currentCompositions) {
    const slot = readComposition(read, courseId, pointer)
    // The readable course already proves these addresses, even if its plan is damaged.
    const newerComposition = newerDiagnostic(slot)
    if (newerComposition) return newerComposition
    if (damaged || !checks) continue
    const { record } = slot
    const applicable =
      record.kind === 'readable' && checks.acceptsPlanVersion(record.data.planVersion)
    if (!checks.hasModule(pointer.moduleId)) damaged = damagedCourse
    else if (!applicable) damaged = { table: slot.table, key: slot.key, problem: 'damaged' }
    else if (!checks.addUniqueMembers(record.data.lessons)) damaged = damagedCourse
    else compositions.set(pointer.moduleId, record.data)
  }
  return damaged ?? { compositions }
}
