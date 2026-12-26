import { planContract } from './course-inventory.ts'
import type { parsePlanVersionRecord } from './plan-version-record.ts'

type Plan = NonNullable<ReturnType<typeof parsePlanVersionRecord>>
export interface AuthoredContent {
  courseId: string
  lessonId: string
  stepId: string
  text: string
  createdAt: string
  plan: Omit<Plan, 'courseId' | 'planVersion' | 'createdAt' | 'modules'> & {
    modules: [Plan['modules'][number]]
  }
}

/**
 * @param input The authored course plan.
 * @param planVersion The occupied-key-derived version of that plan.
 * @returns The hidden authored plan row.
 */
export function authoredPlanRow(input: AuthoredContent, planVersion: number) {
  const { courseId, plan, createdAt } = input
  return {
    table: 'plan_versions',
    key: `${courseId}/${String(planVersion)}`,
    contract: planContract,
    value: {
      v: planContract.version,
      owner: courseId,
      data: { ...plan, courseId, planVersion, createdAt },
    },
  } as const
}
