import { z } from 'zod'

import { recordChecksum, recordId } from '../../storage/record-formats.ts'

export const INLINE_CODE_POINT_LIMIT = 2_000
const EXCERPT_CODE_POINT_LIMIT = 200

/**
 * @param text The complete text, before storage placement.
 * @returns Its Unicode code-point length and bounded excerpt.
 */
export function measureStoredText(text: string) {
  let length = 0
  let excerpt = ''
  for (const point of text) {
    if (length < EXCERPT_CODE_POINT_LIMIT) excerpt += point
    length += 1
  }
  return { length, excerpt }
}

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
