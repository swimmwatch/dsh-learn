import { z } from 'zod'

import { sourceRef } from '../../authoring/index.ts'
import { choiceForm, choiceScoring } from '../../storage/choice-record-fields.ts'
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

const textExerciseSpec = z.strictObject({
  form: z.strictObject({ kind: z.literal('text') }),
  maxPoints: formats.recordVersion,
  grading: z.strictObject({ kind: z.literal('exact') }),
  scoringText: z.string().min(1),
  successText: z.string().min(1),
  hasVariants: z.literal(false),
  origin: contentOrigin,
})
const choiceExerciseSpec = z
  .strictObject({
    ...textExerciseSpec.shape,
    ...choiceScoring,
    form: choiceForm,
    hasVariants: z.boolean(),
  })
  .refine(({ form, hasVariants, maxPoints, grading }) => {
    const { kind, shownCount, shuffled, options } = form
    if (hasVariants !== (shuffled || shownCount !== null)) return false
    if (shownCount !== null && shownCount > options.length) return false
    if (grading.kind === 'exact') return true
    return kind === 'multiple-choice' && maxPoints > 0 && maxPoints % grading.pointsPerPart === 0
  })

const common = {
  courseId: formats.recordId,
  stepId: formats.recordId,
  stepVersion: formats.recordVersion,
  presentationRevision: formats.recordCounter,
  blocks,
  video: z.null(),
  origin: contentOrigin,
  checksum: formats.recordChecksum,
  createdAt: formats.recordTimestamp,
}
const textContent = z.strictObject({ ...common, kind: z.literal('text'), exercise: z.null() })
const exerciseContent = z.strictObject({
  ...common,
  kind: z.literal('exercise'),
  exercise: z.union([textExerciseSpec, choiceExerciseSpec]),
})
const legacyExerciseContent = exerciseContent.extend({ exercise: textExerciseSpec })
const stepContentRecord = z.discriminatedUnion('kind', [textContent, exerciseContent])

// Only the old theory shape can cross the version boundary; its data is not rewritten.
export const stepContentTranslations = new Map<number, (data: unknown) => unknown>([
  [1, (data) => (textContent.safeParse(data).success ? data : undefined)],
  [2, (data) => (legacyStepContent.safeParse(data).success ? data : undefined)],
])
const legacyStepContent = z.discriminatedUnion('kind', [textContent, legacyExerciseContent])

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
