import { z } from 'zod'

import {
  containsBirthDate,
  CONTEXT_FACT_KEYS,
  CONTEXT_TEXT_KEYS,
  MAX_FACT_TEXT,
  MAX_FACT_VALUES,
} from '../../shared/learner-facts.ts'
import { PRACTICE_CHOICES } from '../../shared/practice-choice.ts'
import { profileKey, recordId, recordLanguageTag, recordTimestamp } from './record-formats.ts'

export const contextFactKey = z.enum(CONTEXT_FACT_KEYS)

const text = z
  .strictObject({
    key: z.enum(CONTEXT_TEXT_KEYS),
    text: z.string().min(1).max(MAX_FACT_TEXT),
    updatedAt: recordTimestamp,
  })
  .refine((fact) => fact.key !== 'age' || !containsBirthDate(fact.text))
const language = z.strictObject({
  key: z.literal('explanation-language'),
  language: recordLanguageTag,
  updatedAt: recordTimestamp,
})
const reading = z.strictObject({
  key: z.literal('reading-languages'),
  languages: z
    .array(recordLanguageTag)
    .min(1)
    .max(MAX_FACT_VALUES)
    .refine((tags) => new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length),
  updatedAt: recordTimestamp,
})
const formatNames = z.array(z.string().min(1)).max(MAX_FACT_VALUES)
const formats = z.strictObject({
  key: z.literal('format-limits'),
  limits: z
    .strictObject({ impossible: formatNames, inconvenient: formatNames })
    .refine((limits) => {
      const { impossible, inconvenient } = limits
      if (!impossible.length && !inconvenient.length) return false
      const blocked = new Set(impossible)
      return inconvenient.every((name) => !blocked.has(name))
    }),
  updatedAt: recordTimestamp,
})
const learnerContext = z.strictObject({
  facts: z
    .array(z.union([text, language, reading, formats]))
    .max(CONTEXT_FACT_KEYS.length)
    .refine((facts) => new Set(facts.map((fact) => fact.key)).size === facts.length),
  updatedAt: recordTimestamp,
})

/**
 * @param key The stored singleton address.
 * @param value Untrusted persisted data.
 * @returns Dated shared facts without defaults or coercion.
 */
export function parseLearnerContextRecord(key: string, value: unknown) {
  const row = learnerContext.safeParse(value).data
  if (key === profileKey) return row
}

parseLearnerContextRecord.recordSchema = learnerContext

const practiceChoice = z.strictObject({
  choice: z.enum(PRACTICE_CHOICES),
  updatedAt: recordTimestamp,
})

/**
 * @param key The stored singleton address.
 * @param value Untrusted persisted data.
 * @returns A dated practice choice, not execution readiness.
 */
export function parsePracticeChoiceRecord(key: string, value: unknown) {
  const row = practiceChoice.safeParse(value).data
  if (key === profileKey) return row
}

parsePracticeChoiceRecord.recordSchema = practiceChoice

const panelPreferences = z.strictObject({
  lastCourseId: recordId.nullable(),
  outlineVisible: z.boolean(),
  updatedAt: recordTimestamp,
})

/**
 * @param key The stored singleton address.
 * @param value Untrusted persisted data.
 * @returns The exact stored selection and beside preference, without read defaults.
 */
export function parsePanelPreferencesRecord(key: string, value: unknown) {
  const row = panelPreferences.safeParse(value).data
  if (key === profileKey) return row
}

parsePanelPreferencesRecord.recordSchema = panelPreferences
