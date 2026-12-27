import { z } from 'zod'

import { courseDescription, courseRules, passThresholdFitsPlan } from '../../library/index.ts'
import * as formats from '../../storage/record-formats.ts'
import { plannedModule } from './planned-module.ts'

const courseTexts = z.strictObject({
  title: z.string(),
  shortDescription: z.string().nullable(),
  description: courseDescription.nullable(),
})

const learnerSummary = z.strictObject({
  learnerWords: z.string(),
  observations: z.string(),
  assumptions: z.string(),
  unverified: z.string(),
  planImpact: z.string(),
})

const topicCoverage = z.strictObject({
  materialId: formats.recordId,
  topic: z.string(),
  included: z.boolean(),
  reason: z.string(),
})

const TOTAL_WEIGHT_PERCENT = 100

const planVersionRecord = z
  .strictObject({
    courseId: formats.recordId,
    planVersion: formats.recordVersion,
    modules: z.array(plannedModule).min(1),
    materials: z.array(formats.materialVersionRef),
    rules: courseRules,
    courseTexts: courseTexts.nullable(),
    summary: learnerSummary.nullable(),
    limitations: z.array(z.string()),
    coverage: z.array(topicCoverage),
    withoutFullBase: z.boolean(),
    createdAt: formats.recordTimestamp,
  })
  .refine(({ planVersion, withoutFullBase }) => planVersion === 1 || !withoutFullBase)
  .refine(({ modules }) => new Set(modules.map(({ moduleId }) => moduleId)).size === modules.length)
  .refine(
    ({ modules }) =>
      modules.reduce((sum, { weightPercent }) => sum + weightPercent, 0) === TOTAL_WEIGHT_PERCENT,
  )
  .refine(({ modules, rules }) => passThresholdFitsPlan(modules, rules.passThreshold))

export const planVersionKey = (courseId: string, planVersion: number) =>
  `${courseId}/${String(planVersion)}`

/**
 * Validate one plan snapshot without consulting live course state or sources.
 * @param key The record key in courseId/planVersion form.
 * @param value The untrusted record data.
 * @returns The plan snapshot, or undefined if its data or key is invalid.
 */
export function parsePlanVersionRecord(key: string, value: unknown) {
  const parsed = planVersionRecord.safeParse(value)
  if (!parsed.success) return undefined
  const { courseId, planVersion } = parsed.data
  return key === planVersionKey(courseId, planVersion) ? parsed.data : undefined
}

parsePlanVersionRecord.recordSchema = planVersionRecord
