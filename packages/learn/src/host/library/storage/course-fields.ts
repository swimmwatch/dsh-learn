import { z } from 'zod'

import { recordId, recordLanguageTag, recordVersion } from '../../storage/record-formats.ts'

export const courseDescription = z.strictObject({
  about: z.string(),
  outcomes: z.string(),
  audience: z.string(),
  prerequisites: z.string(),
  learningFlow: z.string(),
})

export const courseRules = z.strictObject({
  passThreshold: z.int().positive(),
  attemptLimit: z.int().positive().nullable(),
  countingRule: z.enum(['best', 'last']),
})

const formatLimits = z.strictObject({
  impossible: z.array(z.string()),
  inconvenient: z.array(z.string()),
})

export const coursePreferences = z.strictObject({
  language: recordLanguageTag,
  detail: z.string().nullable(),
  readingLanguages: z.array(recordLanguageTag),
  exampleContext: z.string().nullable(),
  formatLimits: formatLimits.nullable(),
})

export const compositionPointer = z.strictObject({
  moduleId: recordId,
  compositionNumber: recordVersion,
})

export const draftFields = {
  currentPlanVersion: z.null(),
  currentCompositions: z.array(z.never()).max(0),
  preferences: z.null(),
  rules: z.null(),
}

export const activeFields = {
  currentPlanVersion: recordVersion,
  currentCompositions: z
    .array(compositionPointer)
    .refine(
      (pointers) => new Set(pointers.map(({ moduleId }) => moduleId)).size === pointers.length,
    ),
  preferences: coursePreferences,
  rules: courseRules,
}
