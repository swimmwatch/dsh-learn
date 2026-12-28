import { z } from 'zod'

import * as library from '../../library/index.ts'
import * as formats from '../../storage/record-formats.ts'
import { courseChangeKey } from './course-change-key.ts'

const changeBasis = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('confirmation'),
    confirmationId: formats.recordId,
    proposalId: formats.recordId,
  }),
  z.strictObject({ kind: z.literal('preparation-request'), operationId: formats.recordId }),
  z.strictObject({ kind: z.literal('direct-request'), sessionId: formats.recordSessionId }),
  z.strictObject({ kind: z.literal('package-install'), operationId: formats.recordId }),
])

const courseInfoChange = z.discriminatedUnion('field', [
  z.strictObject({ field: z.literal('title'), value: z.string() }),
  z.strictObject({ field: z.literal('short-description'), value: z.string().nullable() }),
  z.strictObject({ field: z.literal('description'), value: library.courseDescription.nullable() }),
  z.strictObject({ field: z.literal('icon'), value: formats.recordId.nullable() }),
  z.strictObject({ field: z.literal('preferences'), value: library.coursePreferences }),
])

const courseChangeRecord = z
  .strictObject({
    courseId: formats.recordId,
    changeNumber: formats.recordVersion,
    planVersion: formats.recordVersion.nullable(),
    compositions: z.array(library.compositionPointer),
    removedModuleIds: z.array(formats.recordId),
    rulesBefore: library.courseRules.nullable(),
    rulesAfter: library.courseRules.nullable(),
    regradedSubmissionIds: z.array(formats.recordId),
    acceptedMaterials: z.array(formats.materialVersionRef),
    infoChanges: z.array(courseInfoChange),
    basis: changeBasis,
    createdAt: formats.recordTimestamp,
  })
  .refine(({ rulesBefore, rulesAfter }) => rulesBefore === null || rulesAfter !== null)
  .refine(({ compositions, removedModuleIds }) => {
    const removed = new Set(removedModuleIds)
    return compositions.every(({ moduleId }) => !removed.has(moduleId))
  })
  .refine(({ infoChanges: info }) => new Set(info.map(({ field }) => field)).size === info.length)
  .refine(
    (change) =>
      change.planVersion !== null ||
      (['passThreshold', 'attemptLimit', 'countingRule'] as const).some(
        (field) => change.rulesBefore?.[field] !== change.rulesAfter?.[field],
      ) ||
      change.compositions.length > 0 ||
      change.removedModuleIds.length > 0 ||
      change.regradedSubmissionIds.length > 0 ||
      change.acceptedMaterials.length > 0 ||
      change.infoChanges.length > 0,
  )
/**
 * @param key The record key in storage.
 * @param value The untrusted record data.
 * @returns The change record, or undefined if its data or key is invalid.
 */
export function parseCourseChangeRecord(key: string, value: unknown) {
  const parsed = courseChangeRecord.safeParse(value)
  if (!parsed.success) return undefined
  const { courseId, changeNumber } = parsed.data
  return key === courseChangeKey.make(courseId, changeNumber) ? parsed.data : undefined
}

parseCourseChangeRecord.recordSchema = courseChangeRecord
