import { z } from 'zod'

import { FRAGMENT_KINDS } from '../../../shared/source-reference.ts'
import { materialVersionRef } from '../../storage/record-formats.ts'

const label = z.string()
const ordinal = z.int().positive()
const seconds = z.number().nonnegative()

const sourceLocator = z.discriminatedUnion('kind', [
  z
    .strictObject({
      kind: z.enum(['page', 'section', 'step']),
      label,
      start: ordinal,
      end: ordinal,
    })
    .refine(({ start, end }) => start <= end),
  z
    .strictObject({ kind: z.literal('time'), label, start: seconds, end: seconds })
    .refine(({ start, end }) => start < end),
  z.strictObject({ kind: z.enum(['whole', 'unknown']), label, start: z.null(), end: z.null() }),
])

export const sourceRef = z.strictObject({
  ...materialVersionRef.shape,
  resultNumber: z.int().positive().nullable(),
  locator: sourceLocator,
  fragmentKind: z.enum(FRAGMENT_KINDS),
})
