import { z } from 'zod'

import { sourceRef } from '../../authoring/index.ts'
import * as formats from '../../storage/record-formats.ts'
import { storedContentBlock } from './text-blocks.ts'

const contentOrigin = z
  .strictObject({
    origin: z.enum(['transferred', 'adapted', 'created']),
    source: sourceRef.nullable(),
    changes: z.string().nullable(),
    checkIsOwn: z.boolean(),
    licence: z.string().nullable(),
  })
  .refine(({ origin, source }) => (origin === 'created' ? source === null : source !== null))
  .refine(({ origin, changes }) => origin !== 'adapted' || changes !== null)
  .refine(({ origin, licence }) => origin !== 'created' || licence === null)

const blocks = z
  .array(storedContentBlock)
  .min(1)
  .refine((items) => new Set(items.map(({ blockId }) => blockId)).size === items.length)

const stepContentRecord = z.strictObject({
  courseId: formats.recordId,
  stepId: formats.recordId,
  kind: z.literal('text'),
  stepVersion: formats.recordVersion,
  presentationRevision: formats.recordCounter,
  blocks,
  video: z.null(),
  exercise: z.null(),
  origin: contentOrigin,
  checksum: formats.recordChecksum,
  createdAt: formats.recordTimestamp,
})

/**
 * Validate one keyed content revision without looking up sources or files.
 * @param key The record key in courseId/stepId/stepVersion/presentationRevision form.
 * @param value The untrusted record data.
 * @returns The content, or undefined if its data or key is invalid.
 */
export function parseStepContentRecord(key: string, value: unknown) {
  const parsed = stepContentRecord.safeParse(value)
  if (!parsed.success) return undefined
  const { courseId, stepId, stepVersion, presentationRevision } = parsed.data
  const expectedKey = `${courseId}/${stepId}/${String(stepVersion)}/${String(presentationRevision)}`
  return key === expectedKey ? parsed.data : undefined
}
