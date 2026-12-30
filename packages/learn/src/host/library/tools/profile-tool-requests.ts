import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'

import { exceedsCharacterLimit, LEARN_INVALID_INPUT_CODE } from '../../../shared/input-limits.ts'
import { isLanguageTag } from '../../../shared/language-tag.ts'
import {
  containsBirthDate,
  CONTEXT_FACT_KEYS,
  MAX_FACT_TEXT,
  MAX_FACT_VALUES,
  overlappingFormatValues,
  type UndatedContextFact,
} from '../../../shared/learner-facts.ts'
import { PRACTICE_CHOICES } from '../../../shared/practice-choice.ts'
import { recordId } from '../../../shared/record-id.ts'
import {
  type LearnerBaseline,
  MAX_PROFILE_TEXT,
  PAIRED_EMPTY_FORMAT_SIDE,
  type SharedFactAction,
} from '../../authoring/index.ts'
import type { ValidationIssue, ValidationReason } from '../../types.ts'
import { diagnosticAnswerOutcomes, diagnosticKinds } from '../model.ts'

// Admit only an age or range; do not generalize this to detection of dates in arbitrary text.
// This is an input rule only. Previously stored text still uses the shipped record parser.
const ageText =
  /^(?:(?:about|around|approximately|около|примерно)\s+|~\s*)?(?:от\s+\d{1,3}\s+до\s+\d{1,3}|\d{1,3}(?:\s*[-–—]\s*\d{1,3}|\s+to\s+\d{1,3}|\+)?)(?:\s+(?:years?(?: old)?|yrs?\.?|лет|года?))?$/iu

export const courseToolId = z.string().superRefine((value, ctx) => {
  const parsed = recordId.safeParse(value)
  if (parsed.success) return
  // Keep a format issue for each failed check, even when both refer to the same field.
  parsed.error.issues.forEach(() => {
    ctx.addIssue({ code: 'invalid_format', format: 'uuid' })
  })
})

const text = z
  .string()
  .max(MAX_FACT_TEXT)
  .superRefine((value, ctx) => {
    if (value.trim() === '') ctx.addIssue({ code: 'too_small', origin: 'string', minimum: 1 })
  })
const fact = z.strictObject({
  key: z.enum(CONTEXT_FACT_KEYS),
  action: z.enum(['set', 'erase', 'exclude', 'include']),
  values: z.array(text).optional(),
  impossible: z.array(text).max(MAX_FACT_VALUES).optional(),
  inconvenient: z.array(text).max(MAX_FACT_VALUES).optional(),
})
const boundedProfileText = z.string().superRefine((value, ctx) => {
  if (exceedsCharacterLimit(value, MAX_PROFILE_TEXT))
    ctx.addIssue({ code: 'too_big', origin: 'string', maximum: MAX_PROFILE_TEXT })
})
const profileText = boundedProfileText.superRefine((value, ctx) => {
  if (value.trim() === '') ctx.addIssue({ code: 'too_small', origin: 'string', minimum: 1 })
})
const formatList = z.array(text).max(MAX_FACT_VALUES)
const profile = z.strictObject({
  goal: profileText.optional(),
  scope: profileText.optional(),
  motivation: profileText.optional(),
  subjectExperience: profileText.optional(),
  difficulties: profileText.optional(),
  hoursPerWeek: profileText.optional(),
  sessionLength: profileText.optional(),
  deadline: profileText.optional(),
  readingLanguages: z.array(text).min(1).optional(),
  exampleContext: profileText.optional(),
  impossibleFormats: formatList.optional(),
  inconvenientFormats: formatList.optional(),
})
const observedText = z.string().max(MAX_FACT_TEXT)
const observedList = z.array(observedText).max(MAX_FACT_VALUES)
const observedFormats = z.strictObject({ impossible: observedList, inconvenient: observedList })
const pairedEmptySide = z.strictObject({ kind: z.literal(PAIRED_EMPTY_FORMAT_SIDE) })
const observedFormatSide = z.union([observedList, pairedEmptySide])
const observedLanguages = observedList.refine((tags) => tags.every(isLanguageTag))
const observedSharedLanguages = observedLanguages.min(1).refine((tags) => {
  const folded = new Set(tags.map((tag) => tag.toLowerCase()))
  return folded.size === tags.length
})
const observedSharedFormats = observedFormats.refine(({ impossible, inconvenient }) => {
  const populated = impossible.length > 0 || inconvenient.length > 0
  return populated && inconvenient.every((name) => !impossible.includes(name))
})
const sharedBaseline = z.strictObject({
  scope: z.literal('shared'),
  field: z.enum(CONTEXT_FACT_KEYS),
  value: z.union([z.null(), boundedProfileText, observedList, observedFormats]),
})
const baselineEntry = z.discriminatedUnion('scope', [
  sharedBaseline,
  z.strictObject({
    scope: z.literal('profile'),
    field: profile.keyof(),
    value: z.union([z.null(), boundedProfileText, observedList, pairedEmptySide]),
  }),
  z.strictObject({
    scope: z.literal('exclusion'),
    field: z.enum(CONTEXT_FACT_KEYS),
    value: z.boolean(),
  }),
])
const facts = z.strictObject({
  kind: z.literal('facts'),
  courseId: courseToolId.optional(),
  facts: z.array(fact).min(1).max(CONTEXT_FACT_KEYS.length).optional(),
  profile: profile.optional(),
  clearProfile: z.array(profile.keyof()).optional(),
  baseline: z
    .array(baselineEntry)
    .min(1)
    .max(CONTEXT_FACT_KEYS.length + Object.keys(profile.shape).length)
    .optional(),
})

export const profileReadBranches = [
  z.strictObject({ view: z.literal('practice') }),
  z.strictObject({ view: z.literal('learner'), courseId: courseToolId.optional() }),
] as const
// Only decode the wire shape here. The diagnostic workflows own text and local-ID rules,
// the meaning of an empty update, and whether a prior observation was eligible.
const premise = z.strictObject({
  premiseId: z.string(),
  statement: z.string(),
  interpretation: z.string().optional(),
})
const question = z.strictObject({ questionId: z.string(), premiseId: z.string(), text: z.string() })
const clarification = z.strictObject({ questionId: z.string(), text: z.string() })
export const diagnosticRows = {
  premises: premise,
  questions: question,
  usedObservations: z.strictObject({
    source: z.string(),
    description: z.string(),
    observedAt: z.string(),
  }),
  addPremises: premise,
  addQuestions: question,
  answers: clarification.extend({ outcome: z.enum(diagnosticAnswerOutcomes) }),
  clarifications: clarification,
  interpretations: z.strictObject({ premiseId: z.string(), interpretation: z.string().nullable() }),
}
const diagnosticStart = z.strictObject({
  kind: z.literal('diagnostic-start'),
  courseId: courseToolId,
  diagnosticKind: z.enum(diagnosticKinds),
  premises: z.array(diagnosticRows.premises),
  questions: z.array(diagnosticRows.questions),
  usedObservations: z.array(diagnosticRows.usedObservations),
})
const diagnosticUpdate = z.strictObject({
  kind: z.literal('diagnostic-update'),
  courseId: courseToolId,
  diagnosticId: courseToolId,
  answers: z.array(diagnosticRows.answers).optional(),
  clarifications: z.array(diagnosticRows.clarifications).optional(),
  addPremises: z.array(diagnosticRows.addPremises).optional(),
  addQuestions: z.array(diagnosticRows.addQuestions).optional(),
  withdrawQuestionIds: z.array(z.string()).optional(),
  doubtfulPremiseIds: z.array(z.string()).optional(),
  interpretations: z.array(diagnosticRows.interpretations).optional(),
  finishOptional: z.boolean().optional(),
})
export const learnerWriteBranches = [
  z.strictObject({ kind: z.literal('practice'), choice: z.enum(PRACTICE_CHOICES) }),
  facts,
  diagnosticStart,
  diagnosticUpdate,
] as const
export const factFields = Object.keys(fact.shape)
export const profileFields = Object.keys(profile.shape)
export const baselineFields = Object.keys(sharedBaseline.shape)

type FactInput = z.output<typeof fact>
type FactField = keyof FactInput
export const factValueFields = ['values', 'impossible', 'inconvenient'] as const

function allowedFields(input: FactInput): readonly FactField[] {
  if (input.action !== 'set') return []
  return input.key === 'format-limits' ? ['impossible', 'inconvenient'] : ['values']
}

function formatLimits({ impossible = [], inconvenient = [] }: FactInput, issue: Issue) {
  if (!impossible.length && !inconvenient.length) {
    issue('', 'required')
    return
  }
  for (const index of overlappingFormatValues(inconvenient, impossible)) {
    issue(`inconvenient.${index.toString()}`, 'not-allowed-together')
  }
  return { impossible, inconvenient }
}

type Issue = (path: string, reason: ValidationReason, limit?: number) => void

function readingLanguages(values: string[], issue: Issue, field = 'values') {
  if (values.length > MAX_FACT_VALUES) {
    issue(field, 'too-large', MAX_FACT_VALUES)
    return values
  }
  const seen = new Set<string>()
  values.forEach((value, index) => {
    const path = `${field}.${index.toString()}`
    const folded = value.toLowerCase()
    if (!isLanguageTag(value)) issue(path, 'format')
    if (seen.has(folded)) issue(path, 'duplicate')
    seen.add(folded)
  })
  return values
}

function explanationLanguage(value: string, issue: Issue) {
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
function setValue(input: FactInput, issue: Issue): UndatedContextFact | undefined {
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

type Exclusion = { action: 'exclude' | 'include'; key: FactInput['key'] }

/**
 * Split the actions only after applying one key namespace across both scopes. A shared set and
 * a course exclusion of the same key are still duplicate actions in one facts request.
 * @param facts The structurally checked list, if supplied.
 * @param report All issues belong to the same request, not to independent writes.
 * @returns Candidate actions unusable until all pending issues have been rejected.
 */
function prepareActions(facts: FactInput[] | undefined, report: Issue) {
  const seen = new Set<FactInput['key']>()
  const actions: SharedFactAction[] = []
  const exclusions: Exclusion[] = []
  facts?.forEach((input, index) => {
    const root = `request.facts.${index.toString()}`
    const issue: Issue = (field, reason, limit) => {
      report(field ? `${root}.${field}` : root, reason, limit)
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
    else if (action === 'set') {
      const value = setValue(input, issue)
      if (value) actions.push({ action, value })
    } else exclusions.push({ action, key })
  })
  return { actions, exclusions }
}

type FactsInput = z.output<typeof facts>

const baselineValueTypes = new Map<string, z.ZodType>([
  ['shared:age', observedText.refine((value) => !containsBirthDate(value))],
  ['shared:explanation-language', observedText.refine(isLanguageTag)],
  ['shared:reading-languages', observedSharedLanguages],
  ['shared:format-limits', observedSharedFormats],
  ['profile:readingLanguages', observedLanguages],
  ['profile:impossibleFormats', observedFormatSide],
  ['profile:inconvenientFormats', observedFormatSide],
])
const fieldAddress = (scope: LearnerBaseline['scope'], field: string) => `${scope}:${field}`

function requestedFields(request: FactsInput, suppliedProfileFields: ReadonlySet<string>) {
  const fields = new Set<string>()
  for (const { action, key } of request.facts ?? []) {
    const scope = action === 'set' || action === 'erase' ? 'shared' : 'exclusion'
    fields.add(fieldAddress(scope, key))
  }
  for (const field of suppliedProfileFields) fields.add(fieldAddress('profile', field))
  return fields
}

function matchesBaselineType({ scope, value }: LearnerBaseline, address: string): boolean {
  if (scope === 'exclusion') return true
  if (value === null) return true
  const fallback = scope === 'shared' ? observedText : boundedProfileText
  return (baselineValueTypes.get(address) ?? fallback).safeParse(value).success
}

/**
 * One observation must address each submitted edit, not other facts from the learner view.
 * @param request The closed facts DTO before any write.
 * @param suppliedProfileFields The already validated set and clear field names.
 * @param report Report only sanitized validation paths, never observed content.
 */
function validateBaseline(
  request: FactsInput,
  suppliedProfileFields: ReadonlySet<string>,
  report: Issue,
) {
  if (request.baseline === undefined) return
  const remaining = requestedFields(request, suppliedProfileFields)
  const seen = new Set<string>()
  request.baseline.forEach((entry, index) => {
    const address = fieldAddress(entry.scope, entry.field)
    const path = `request.baseline.${index.toString()}`
    if (seen.has(address)) report(`${path}.field`, 'duplicate')
    else if (!remaining.delete(address)) report(`${path}.field`, 'not-allowed-together')
    seen.add(address)
    if (!matchesBaselineType(entry, address)) report(`${path}.value`, 'format')
  })
  if (remaining.size) report('request.baseline', 'required')
}

function validateProfile({ profile, clearProfile }: FactsInput, report: Issue) {
  const supplied = Object.entries(profile ?? {}).filter(([, value]) => value !== undefined)
  const seen = new Set(supplied.map(([field]) => field))
  if (profile && !seen.size) report('request.profile', 'required')
  clearProfile?.forEach((field, index) => {
    if (seen.has(field)) report(`request.clearProfile.${index.toString()}`, 'duplicate')
    seen.add(field)
  })
  if (!profile) return seen
  const { readingLanguages: languages, impossibleFormats = [], inconvenientFormats = [] } = profile
  if (languages) readingLanguages(languages, report, 'request.profile.readingLanguages')
  for (const index of overlappingFormatValues(inconvenientFormats, impossibleFormats)) {
    report(`request.profile.inconvenientFormats.${index.toString()}`, 'not-allowed-together')
  }
  return seen
}

function validateScope(
  { courseId, facts, profile, clearProfile }: FactsInput,
  hasExclusions: boolean,
  report: Issue,
) {
  if (courseId === undefined && (profile || clearProfile || hasExclusions))
    report('request.courseId', 'required')
  if (!facts && !profile && !clearProfile?.length) report('request', 'required')
}

/**
 * Admit the complete facts request before either scope can be dispatched.
 * @param request A closed, structurally checked learner write request.
 * @returns Diagnostic and practice requests unchanged, or validated facts actions.
 */
export function prepareLearnerWrite(request: z.output<(typeof learnerWriteBranches)[number]>) {
  if (request.kind !== 'facts') return request
  const { courseId, facts, profile, clearProfile } = request
  const issues: ValidationIssue[] = []
  const report: Issue = (path, reason, limit) => {
    issues.push({ path, reason, limit: limit ?? null })
  }
  const { actions, exclusions } = prepareActions(facts, report)
  const suppliedProfileFields = validateProfile(request, report)
  validateScope(request, exclusions.length > 0, report)
  validateBaseline(request, suppliedProfileFields, report)
  if (issues.length) {
    throw new RemoteError(LEARN_INVALID_INPUT_CODE, 'Correct the course tool request.', { issues })
  }
  const course =
    courseId === undefined ? undefined : { courseId, profile, clearProfile, exclusions }
  const { baseline } = request
  return { kind: request.kind, actions, ...(course && { course }), ...(baseline && { baseline }) }
}
