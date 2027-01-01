import { z } from 'zod'

import { SHORT_ANSWER_LIMIT, singleLineAnswer } from '../../../shared/fixture-text.ts'
import * as formats from '../../storage/record-formats.ts'
import { choiceKind, draftChoiceAnswer, formItemId, uniqueIds } from './choice-record-fields.ts'
import { storedText } from './stored-text-schema.ts'

export const exerciseAddress = {
  courseId: formats.recordId,
  stepId: formats.recordId,
  stepVersion: formats.recordVersion,
}
const singleLine = z
  .string()
  .regex(singleLineAnswer)
  .refine((value) => Array.from(value).length <= SHORT_ANSWER_LIMIT)
const textDraft = z.strictObject({
  ...exerciseAddress,
  answer: z.strictObject({ kind: z.literal('text'), value: singleLine }),
  variantId: z.null(),
  revision: formats.recordVersion,
  resetFromRevision: z.null(),
  updatedAt: formats.recordTimestamp,
})
const choiceDraft = textDraft
  .extend({
    answer: draftChoiceAnswer,
    variantId: formats.recordId.nullable(),
    resetFromRevision: formats.recordCounter.nullable(),
  })
  .refine(({ resetFromRevision, answer }) => {
    if (resetFromRevision !== null) return answer.optionIds.length === 0
    return answer.kind === 'multiple-choice' || answer.optionIds.length <= 1
  })
const draft = z.union([textDraft, choiceDraft])

const textCheck = z.strictObject({
  ...exerciseAddress,
  checkVersion: formats.recordVersion,
  content: z.strictObject({
    key: z.strictObject({
      kind: z.literal('text'),
      pattern: z.null(),
      parts: z.null(),
      accepted: z.array(singleLine).min(1),
      caseSensitive: z.boolean(),
    }),
    mistakeNotes: z.tuple([]),
    correctComment: z.null(),
    incorrectComment: z.null(),
    variantRule: z.null(),
    solution: storedText,
    samples: z.tuple([]),
  }),
  checksum: formats.recordChecksum,
  createdAt: formats.recordTimestamp,
})
const choiceCheck = textCheck
  .extend({
    content: textCheck.shape.content.extend({
      key: z.strictObject({
        kind: choiceKind,
        correctIds: uniqueIds.refine((ids) => ids.length > 0),
      }),
      mistakeNotes: z.array(z.strictObject({ itemId: formItemId, message: z.string().min(1) })),
      correctComment: z.string().nullable(),
      incorrectComment: z.string().nullable(),
      samples: z.array(
        z.strictObject({
          correct: z.boolean(),
          values: z.array(z.string()),
          fileId: z.null(),
          languageProfileId: z.null(),
        }),
      ),
    }),
  })
  .refine(({ content: { key, mistakeNotes } }) => {
    if (key.kind === 'single-choice' && key.correctIds.length !== 1) return false
    const notedIds = mistakeNotes.map(({ itemId }) => itemId)
    const distinctNotes = new Set(notedIds)
    return (
      distinctNotes.size === notedIds.length && notedIds.every((id) => !key.correctIds.includes(id))
    )
  })
const exerciseCheck = z.union([textCheck, choiceCheck])

export const draftTranslations = new Map<number, (data: unknown) => unknown>([
  [1, (data) => (textDraft.safeParse(data).success ? data : undefined)],
])
export const exerciseCheckTranslations = new Map<number, (data: unknown) => unknown>([
  [1, (data) => (textCheck.safeParse(data).success ? data : undefined)],
])

export const draftKey = (courseId: string, stepId: string, version: number) =>
  `${courseId}/${stepId}/${String(version)}`

export const exerciseCheckKey = (
  courseId: string,
  stepId: string,
  version: number,
  check: number,
) => `${draftKey(courseId, stepId, version)}/${String(check)}`

/**
 * @param key Exact course, step and semantic version.
 * @param value Untrusted stored answer data.
 * @returns The single-line draft without normalization, or undefined if unproved.
 */
export function parseDraftRecord(key: string, value: unknown) {
  const { data } = draft.safeParse(value)
  if (data && key === draftKey(data.courseId, data.stepId, data.stepVersion)) return data
}
parseDraftRecord.recordSchema = draft

/**
 * @param key Exact course, step, semantic version and check version.
 * @param value Untrusted private check record.
 * @returns The fixture's verified metadata, not a checker or a public answer.
 */
export function parseExerciseCheckRecord(key: string, value: unknown) {
  const { data } = exerciseCheck.safeParse(value)
  if (!data) return
  if (key === exerciseCheckKey(data.courseId, data.stepId, data.stepVersion, data.checkVersion))
    return data
}
parseExerciseCheckRecord.recordSchema = exerciseCheck
