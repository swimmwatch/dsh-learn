export const CONTEXT_TEXT_KEYS = [
  'age',
  'education',
  'occupation',
  'interests',
  'familiar-areas',
  'learning-experience',
  'explanation-detail',
  'example-context',
] as const

export const CONTEXT_FACT_KEYS = [
  ...CONTEXT_TEXT_KEYS,
  'explanation-language',
  'reading-languages',
  'format-limits',
] as const

export const MAX_FACT_TEXT = 500
export const MAX_FACT_VALUES = 20

export type UndatedContextFact =
  | { key: (typeof CONTEXT_TEXT_KEYS)[number]; text: string }
  | { key: 'explanation-language'; language: string }
  | { key: 'reading-languages'; languages: string[] }
  | { key: 'format-limits'; limits: { impossible: string[]; inconvenient: string[] } }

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

/**
 * @param value A learner's age text, not a coerced date.
 * @returns Whether it contains a recognizable date rather than just an age or range.
 */
export const containsBirthDate = (value: string) =>
  birthDatePatterns.some((date) => date.test(value))
