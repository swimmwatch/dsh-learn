import { z } from 'zod'

import { sourceRef } from '../../authoring/index.ts'
import { recordChecksum, recordId, recordVersion } from '../../storage/record-formats.ts'

const MAX_BLOCK_ID_LENGTH = 64
const INLINE_CODE_POINT_LIMIT = 2000
const EXCERPT_CODE_POINT_LIMIT = 200

function withinCodePointLimit(text: string, limit: number) {
  const points = text[Symbol.iterator]()
  for (let index = 0; index <= limit; index += 1) {
    if (points.next().done) return true
  }
  return false
}

const storedText = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('inline'),
    text: z.string().refine((value) => withinCodePointLimit(value, INLINE_CODE_POINT_LIMIT)),
  }),
  z.strictObject({
    kind: z.literal('file'),
    fileId: recordId,
    length: recordVersion.refine((value) => value > INLINE_CODE_POINT_LIMIT),
    checksum: recordChecksum,
    excerpt: z.string().refine((value) => withinCodePointLimit(value, EXCERPT_CODE_POINT_LIMIT)),
  }),
])

const blockFields = {
  blockId: z.string().refine((id) => id.length > 0 && id.length <= MAX_BLOCK_ID_LENGTH),
  modelSupplement: z.boolean(),
  sources: z.array(sourceRef),
}

export const textBlock = z.discriminatedUnion('kind', [
  z.strictObject({
    ...blockFields,
    kind: z.literal('text'),
    text: storedText,
  }),
  z.strictObject({
    ...blockFields,
    kind: z.literal('image'),
    fileId: recordId.nullable(),
    altText: z.string(),
    caption: z.string().nullable(),
  }),
])
