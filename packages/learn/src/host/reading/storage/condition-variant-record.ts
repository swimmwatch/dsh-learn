import { z } from 'zod'

import { recordId, recordTimestamp } from '../../storage/record-formats.ts'
import { uniqueIds } from './choice-record-fields.ts'
import { draftKey, exerciseAddress } from './fixture-exercise-records.ts'

const conditionVariant = z.strictObject({
  ...exerciseAddress,
  variantId: recordId,
  values: z.tuple([]),
  orders: z.tuple([
    z.strictObject({
      list: z.literal('options'),
      gapId: z.null(),
      itemIds: uniqueIds.refine((ids) => ids.length >= 2),
    }),
  ]),
  createdAt: recordTimestamp,
})

type ConditionVariant = z.infer<typeof conditionVariant>
export const choiceVariantKey = ({
  courseId,
  stepId,
  stepVersion,
  variantId,
}: Omit<ConditionVariant, 'createdAt' | 'orders' | 'values'>) =>
  `${draftKey(courseId, stepId, stepVersion)}/${variantId}`

/**
 * @param key The exact course, step, version and condition address.
 * @param value Untrusted stored data, without the envelope.
 * @returns The choice variant only when its data corroborates the exact native slot.
 */
export function parseConditionVariant(key: string, value: unknown) {
  const { data } = conditionVariant.safeParse(value)
  if (data && choiceVariantKey(data) === key) return data
}
parseConditionVariant.recordSchema = conditionVariant
