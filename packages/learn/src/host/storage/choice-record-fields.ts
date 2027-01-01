import { z } from 'zod'

import { recordCounter, recordId, recordVersion } from './record-formats.ts'

export const exerciseAddress = { courseId: recordId, stepId: recordId, stepVersion: recordVersion }

export const choiceKind = z.enum(['single-choice', 'multiple-choice'])
export const formItemId = z.string().min(1).max(64)
export const uniqueIds = z.array(formItemId).refine((ids) => new Set(ids).size === ids.length)
export const draftChoiceAnswer = z.strictObject({ kind: choiceKind, optionIds: uniqueIds })
export const choiceForm = z.strictObject({
  kind: choiceKind,
  options: z
    .array(z.strictObject({ itemId: formItemId, markdown: z.string().min(1) }))
    .min(2)
    .refine((items) => new Set(items.map(({ itemId }) => itemId)).size === items.length),
  shuffled: z.boolean(),
  shownCount: recordVersion.min(2).nullable(),
})
export const choiceScoring = {
  maxPoints: recordCounter,
  grading: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('exact') }),
    z.strictObject({ kind: z.literal('per-part'), pointsPerPart: recordVersion }),
  ]),
}
