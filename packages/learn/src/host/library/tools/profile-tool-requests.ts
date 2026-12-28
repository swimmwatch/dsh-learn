import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'

import { LEARN_INVALID_INPUT_CODE } from '../../../shared/input-limits.ts'
import { isLanguageTag } from '../../../shared/language-tag.ts'
import {
  CONTEXT_FACT_KEYS,
  MAX_FACT_TEXT,
  MAX_FACT_VALUES,
  type UndatedContextFact,
} from '../../../shared/learner-facts.ts'
import { PRACTICE_CHOICES } from '../../../shared/practice-choice.ts'
import type { SharedFactAction } from '../../authoring/index.ts'
import type { ValidationIssue, ValidationReason } from '../../types.ts'

// Admit only an age or range; do not generalize this to detection of dates in arbitrary text.
// This is an input rule only. Previously stored text still uses the shipped record parser.
const ageText =
  /^(?:(?:about|around|approximately|около|примерно)\s+|~\s*)?(?:от\s+\d{1,3}\s+до\s+\d{1,3}|\d{1,3}(?:\s*[-–—]\s*\d{1,3}|\s+to\s+\d{1,3}|\+)?)(?:\s+(?:years?(?: old)?|yrs?\.?|лет|года?))?$/iu

const text = z
  .string()
  .max(MAX_FACT_TEXT)
  .superRefine((value, ctx) => {
    if (value.trim() === '') ctx.addIssue({ code: 'too_small', origin: 'string', minimum: 1 })
  })
const fact = z.strictObject({
  key: z.enum(CONTEXT_FACT_KEYS),
  action: z.enum(['set', 'erase']),
  values: z.array(text).optional(),
  impossible: z.array(text).max(MAX_FACT_VALUES).optional(),
  inconvenient: z.array(text).max(MAX_FACT_VALUES).optional(),
})
const facts = z.strictObject({
  kind: z.literal('facts'),
  facts: z.array(fact).min(1).max(CONTEXT_FACT_KEYS.length),
})

export const profileReadBranches = [
  z.strictObject({ view: z.literal('practice') }),
  z.strictObject({ view: z.literal('learner') }),
] as const
export const learnerWriteBranches = [
  z.strictObject({ kind: z.literal('practice'), choice: z.enum(PRACTICE_CHOICES) }),
  facts,
] as const
export const factFields = Object.keys(fact.shape)

type FactInput = z.output<typeof fact>
type FactField = keyof FactInput
export const factValueFields = ['values', 'impossible', 'inconvenient'] as const

function allowedFields(input: FactInput): readonly FactField[] {
  if (input.action === 'erase') return []
  return input.key === 'format-limits' ? ['impossible', 'inconvenient'] : ['values']
}

function formatLimits({ impossible = [], inconvenient = [] }: FactInput, issue: FactIssue) {
  if (!impossible.length && !inconvenient.length) {
    issue('', 'required')
    return
  }
  const blocked = new Set(impossible)
  inconvenient.forEach((value, index) => {
    if (blocked.has(value)) issue(`inconvenient.${index.toString()}`, 'not-allowed-together')
  })
  return { impossible, inconvenient }
}

type FactIssue = (
  field: '' | FactField | `${'values' | 'inconvenient'}.${string}`,
  reason: ValidationReason,
  limit?: number,
) => void

function readingLanguages(values: string[], issue: FactIssue) {
  if (values.length > MAX_FACT_VALUES) {
    issue('values', 'too-large', MAX_FACT_VALUES)
    return values
  }
  const seen = new Set<string>()
  values.forEach((value, index) => {
    const path = `values.${index.toString()}` as const
    const folded = value.toLowerCase()
    if (!isLanguageTag(value)) issue(path, 'format')
    if (seen.has(folded)) issue(path, 'duplicate')
    seen.add(folded)
  })
  return values
}

function explanationLanguage(value: string, issue: FactIssue) {
  if (!isLanguageTag(value)) issue('values.0', 'format')
  return value
}

/**
 * Validate the value variant separately from the action's field compatibility. This builds only
 * domain facts; the wire names and the allowlisted issue paths do not reach the service.
 * @param input The structurally checked candidate.
 * @param issue Collector rooted at this array element.
 * @returns A dated-record value without a timestamp, or no value for an incomplete action.
 */
function setValue(input: FactInput, issue: FactIssue): UndatedContextFact | undefined {
  const { key, values } = input
  if (key === 'format-limits') {
    const limits = formatLimits(input, issue)
    if (limits) return { key, limits }
    return
  }
  if (values === undefined) {
    issue('values', 'required')
    return
  }
  const first = values[0]
  if (first === undefined) {
    issue('values', 'empty')
    return
  }
  if (key === 'reading-languages') return { key, languages: readingLanguages(values, issue) }
  if (values.length > 1) issue('values', 'too-large', 1)
  if (key === 'explanation-language') return { key, language: explanationLanguage(first, issue) }
  if (key === 'age') {
    const age = first.trim()
    if (!ageText.test(age)) issue('values.0', 'format')
  }
  return { key, text: first }
}

/**
 * Admit the complete facts request as a unit. Later course actions must join this decoder before
 * either scope can be dispatched; no valid prefix is ever sent to the shared workflow.
 * @param request A closed, structurally checked learner write request.
 * @returns The practice reply or a complete normalized plan for the shared facts write.
 */
export function prepareLearnerWrite(request: z.output<(typeof learnerWriteBranches)[number]>) {
  if (request.kind === 'practice') return request
  const issues: ValidationIssue[] = []
  const seen = new Set<FactInput['key']>()
  const actions: SharedFactAction[] = []
  request.facts.forEach((input, index) => {
    const root = `request.facts.${index.toString()}`
    const issue: FactIssue = (field, reason, limit) => {
      issues.push({ path: field ? `${root}.${field}` : root, reason, limit: limit ?? null })
    }
    const { key, action } = input
    if (seen.has(key)) issue('key', 'duplicate')
    seen.add(key)
    const allowed = allowedFields(input)
    for (const field of factValueFields) {
      if (input[field] !== undefined && !allowed.includes(field))
        issue(field, 'not-allowed-together')
    }
    if (action === 'erase') actions.push({ action, key })
    else {
      const value = setValue(input, issue)
      if (value) actions.push({ action, value })
    }
  })
  if (issues.length) {
    throw new RemoteError(LEARN_INVALID_INPUT_CODE, 'Correct the course tool request.', { issues })
  }
  return { kind: request.kind, actions }
}
