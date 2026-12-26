import { courseContract } from '../../reading/index.ts'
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

interface Versions {
  planVersion: number
  compositionNumber: number
  stepVersion: number
}

/**
 * @param input The authored module and its step identities.
 * @param versions The occupied-key-derived native versions.
 * @returns Hidden rows in dependency order after verified text.
 */
export function authoredCourseRecords(input: AuthoredContent, versions: Versions) {
  const { courseId, plan, lessonId, stepId, createdAt } = input
  const { planVersion, compositionNumber, stepVersion } = versions
  const { moduleId, title } = plan.modules[0]
  const step = {
    stepId,
    stepVersion,
    presentationRevision: 0,
    checkVersion: null,
    learnerActions: [],
  }
  const composition = courseContract('compositions')
  const envelope = (v: number, data: unknown) => ({ v, owner: courseId, data })
  return [
    {
      table: 'plan_versions',
      key: `${courseId}/${String(planVersion)}`,
      contract: planContract,
      value: envelope(planContract.version, { ...plan, courseId, planVersion, createdAt }),
    },
    {
      table: 'compositions',
      key: `${courseId}/${moduleId}/${String(compositionNumber)}`,
      contract: composition,
      value: envelope(composition.version, {
        compositionNumber,
        moduleId,
        courseId,
        planVersion,
        createdAt,
        reason: 'proposed-change',
        operationId: null,
        lessons: [{ lessonId, title, steps: [step] }],
      }),
    },
  ] as const
}
