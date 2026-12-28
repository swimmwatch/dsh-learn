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

export const stepContentKey = (
  courseId: string,
  stepId: string,
  version: number,
  revision: number,
) => `${courseId}/${stepId}/${String(version)}/${String(revision)}`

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
  const expectedKey = stepContentKey(courseId, stepId, stepVersion, presentationRevision)
  return key === expectedKey ? parsed.data : undefined
}
parseStepContentRecord.recordSchema = stepContentRecord

/**
 * @param keys Occupied keys, including hidden and unreadable content revisions.
 * @param owner The course and step identity used in those keys.
 * @returns The next distinct step version, independent of presentation revisions.
 */
export function nextStepVersion(keys: Iterable<string>, owner: string) {
  let version = 1
  for (const key of keys) {
    if (key.startsWith(`${owner}/`)) version = Math.max(version, Number(key.split('/')[2]) + 1)
  }
  if (!Number.isSafeInteger(version)) throw new TypeError('Step version exhausted')
  return version
}
