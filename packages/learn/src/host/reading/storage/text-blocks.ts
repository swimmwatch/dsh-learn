import { z } from 'zod'

import { sourceRef } from '../../authoring/index.ts'
import { recordId } from '../../storage/record-formats.ts'
import { storedText } from './stored-text-schema.ts'

const MAX_BLOCK_ID_LENGTH = 64

const blockFields = {
  blockId: z.string().refine((id) => id.length > 0 && id.length <= MAX_BLOCK_ID_LENGTH),
  modelSupplement: z.boolean(),
  sources: z.array(sourceRef),
}

export const storedContentBlock = z.discriminatedUnion('kind', [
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
