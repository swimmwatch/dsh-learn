import assert from 'node:assert/strict'

import { classifyRecord } from '../../storage/record-envelope.ts'
import { planContract } from './course-inventory.ts'
import { type parsePlanVersionRecord, planVersionKey } from './plan-version-record.ts'

type Plan = NonNullable<ReturnType<typeof parsePlanVersionRecord>>
interface PreparedTextModule {
  moduleId: string
  lessonId: string
  stepId: string
  text: string
}

export interface AuthoredContent {
  courseId: string
  createdAt: string
  plan: Omit<Plan, 'courseId' | 'planVersion' | 'createdAt'>
  preparedModules: readonly PreparedTextModule[]
}

/**
 * @param input The validated plan and the explicit prepared subset.
 * @returns Prepared text modules with their plan titles, in plan order.
 */
export function matchPreparedModules(input: AuthoredContent) {
  const { plan, preparedModules } = input
  const byId = new Map(preparedModules.map((module) => [module.moduleId, module]))
  assert(byId.size === preparedModules.length, 'Duplicate prepared module identity')
  const matched = plan.modules.flatMap(({ moduleId, title }) => {
    const prepared = byId.get(moduleId)
    return prepared ? [{ ...prepared, title }] : []
  })
  assert(matched.length === byId.size, 'Prepared module is not in the authored plan')
  const steps = new Set(matched.map(({ stepId }) => stepId))
  assert(steps.size === matched.length, 'Duplicate prepared step identity')
  return matched
}

/**
 * @param input The authored course plan.
 * @param planVersion The occupied-key-derived version of that plan.
 * @returns The validated, hidden authored plan row.
 */
export function authoredPlanRow(input: AuthoredContent, planVersion: number) {
  const { courseId, plan, createdAt } = input
  const row = {
    table: 'plan_versions',
    key: planVersionKey(courseId, planVersion),
    contract: planContract,
    value: {
      v: planContract.version,
      owner: courseId,
      data: { ...plan, courseId, planVersion, createdAt },
    },
  } as const
  const references = [plan.materials, plan.coverage, ...plan.modules.map(({ sources }) => sources)]
  assert(references.every((refs) => refs.length === 0))
  assert(
    classifyRecord(row.key, row.value, row.contract).kind === 'readable',
    'Invalid authored course plan',
  )
  return row
}
