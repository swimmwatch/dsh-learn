import { z } from 'zod'

import { SHORT_ANSWER_LIMIT, singleLineAnswer } from '../../../shared/fixture-text.ts'
import * as formats from '../../storage/record-formats.ts'
import { storedText } from './stored-text-schema.ts'

const exerciseAddress = {
  courseId: formats.recordId,
  stepId: formats.recordId,
  stepVersion: formats.recordVersion,
}
const singleLine = z
  .string()
  .regex(singleLineAnswer)
  .refine((value) => Array.from(value).length <= SHORT_ANSWER_LIMIT)
const draft = z.strictObject({
  ...exerciseAddress,
  answer: z.strictObject({ kind: z.literal('text'), value: singleLine }),
  // This fixture never issues a generated condition or accepts a reset.
  variantId: z.null(),
  revision: formats.recordVersion,
  resetFromRevision: z.null(),
  updatedAt: formats.recordTimestamp,
})

const exerciseCheck = z.strictObject({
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
