import { z } from 'zod'

import { PRACTICE_CHOICES } from '../../shared/practice-choice.ts'
import { profileKey, recordLanguageTag, recordTimestamp } from './record-formats.ts'

const textKeys = [
  'age',
  'education',
  'occupation',
  'interests',
  'familiar-areas',
  'learning-experience',
  'explanation-detail',
  'example-context',
] as const
const explanationLanguage = 'explanation-language'
const readingLanguages = 'reading-languages'
const formatLimits = 'format-limits'
const factKeys = [...textKeys, explanationLanguage, readingLanguages, formatLimits] as const
export const contextFactKey = z.enum(factKeys)

// Catch numeric dates and common Russian and English forms, not arbitrary free text.
const englishMonth =
  /jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december/
    .source
const birthDatePatterns = [
  /\b(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})\b/,
  /\b\d{4}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\b/,
  /\b\d{1,2}\s+(?:янв(?:аря)?|фев|февр|февраля|мар(?:та)?|апр(?:еля)?|мая|июня?|июля?|авг(?:уста)?|сен|сент|сентября|окт(?:ября)?|ноя|нояб|ноября|дек(?:абря)?)\.?\s+\d{4}\b/iu,
  new RegExp(
    String.raw`\b(?:\d{1,2}\s+(?:${englishMonth})\.?|(?:${englishMonth})\.?\s+\d{1,2},?)\s+\d{4}\b`,
    'iu',
  ),
]
const text = z
  .strictObject({
    key: z.enum(textKeys),
    text: z.string().min(1).max(500),
    updatedAt: recordTimestamp,
  })
  .refine((fact) => fact.key !== 'age' || !birthDatePatterns.some((date) => date.test(fact.text)))
const language = z.strictObject({
  key: z.literal(explanationLanguage),
  language: recordLanguageTag,
  updatedAt: recordTimestamp,
})
const reading = z.strictObject({
  key: z.literal(readingLanguages),
  languages: z
    .array(recordLanguageTag)
    .min(1)
    .max(20)
    .refine((tags) => new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length),
  updatedAt: recordTimestamp,
})
const formatNames = z.array(z.string().min(1)).max(20)
const formats = z.strictObject({
  key: z.literal(formatLimits),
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
    .max(factKeys.length)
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
