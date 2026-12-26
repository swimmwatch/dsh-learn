import { z } from 'zod'

import { recordChecksum, recordId } from '../../storage/record-formats.ts'

export const INLINE_CODE_POINT_LIMIT = 2_000
export const EXCERPT_CODE_POINT_LIMIT = 200

function withinCodePointLimit(text: string, limit: number) {
  const points = text[Symbol.iterator]()
  for (let index = 0; index <= limit; index += 1) {
    if (points.next().done) return true
  }
  return false
}

export const storedText = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('inline'),
    text: z.string().refine((value) => withinCodePointLimit(value, INLINE_CODE_POINT_LIMIT)),
  }),
  z.strictObject({
    kind: z.literal('file'),
    fileId: recordId,
    length: z.int().refine((value) => value > INLINE_CODE_POINT_LIMIT),
    checksum: recordChecksum,
    excerpt: z.string().refine((value) => withinCodePointLimit(value, EXCERPT_CODE_POINT_LIMIT)),
  }),
])

export type StoredText = z.infer<typeof storedText>
