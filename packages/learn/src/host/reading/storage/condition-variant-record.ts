import { z } from 'zod'

import { exerciseAddress, uniqueIds } from '../../storage/choice-record-fields.ts'
import { recordId, recordTimestamp } from '../../storage/record-formats.ts'
import { draftKey } from './fixture-exercise-records.ts'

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
 * @param _key Ownership and variant address are proved by the course contract before decoding.
 * @param value Untrusted stored data, without the envelope.
 * @returns The choice variant only when its data corroborates the exact native slot.
 */
export function parseConditionVariant(_key: string, value: unknown) {
  return conditionVariant.safeParse(value).data
}
parseConditionVariant.recordSchema = conditionVariant
