import { isDeepStrictEqual } from 'node:util'

import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import {
  MAX_FACT_TEXT,
  MAX_FACT_VALUES,
  type UndatedContextFact,
} from '../../../shared/learner-facts.ts'
import {
  type CourseProfileField,
  type LearnerProfile,
  MAX_PROFILE_TEXT,
} from './course-learner-profile.ts'
import type { FactKey, SavedCoursePreferences } from './learner-preferences.ts'

type FormatLists = { impossible: string[]; inconvenient: string[] }
type ProfileValue = string | string[] | null
type SharedValue = ProfileValue | FormatLists
type FieldValue = SharedValue | boolean
type Field = UndatedContextFact['key'] | CourseProfileField
export const PAIRED_EMPTY_FORMAT_SIDE = 'paired-empty'
const pairedEmptySide = { kind: PAIRED_EMPTY_FORMAT_SIDE } as const
type ObservedValue = FieldValue | typeof pairedEmptySide

type FieldAddress =
  | { scope: 'shared' | 'exclusion'; field: FactKey }
  | { scope: 'profile'; field: CourseProfileField }
export type LearnerBaseline =
  | { scope: 'shared'; field: FactKey; value: SharedValue }
  | { scope: 'profile'; field: CourseProfileField; value: ProfileValue | typeof pairedEmptySide }
  | { scope: 'exclusion'; field: FactKey; value: boolean }
export type LearnerConflict = FieldAddress & ({ value: FieldValue } | { withheld: true })

/**
 * Project the stored fact itself, without a date or an addressed course's inherited value.
 * @param fact The current fact or its proven absence.
 * @returns The value used for comparison and, after acknowledgement, evidence.
 */
export function sharedFactValue(fact: UndatedContextFact | undefined) {
  if (!fact) return null
  switch (fact.key) {
    case 'explanation-language':
      return fact.language
    case 'reading-languages':
      return fact.languages
    case 'format-limits':
      return fact.limits
    default:
      return fact.text
  }
}

function comparable(field: Field, value: ObservedValue) {
  if (field === 'explanation-language' && typeof value === 'string') return value.toLowerCase()
  const isLanguages = field === 'reading-languages' || field === 'readingLanguages'
  return isLanguages && Array.isArray(value) ? value.map((tag) => tag.toLowerCase()) : value
}

/**
 * @param field The affected field whose normal comparison rules apply.
 * @param left A submitted or authoritative value, not its timestamp.
 * @param right The comparison value from the same field and scope.
 * @returns Whether the values agree under the existing write rules.
 */
export function sameFactValue(field: Field, left: ObservedValue, right: ObservedValue): boolean {
  return isDeepStrictEqual(comparable(field, left), comparable(field, right))
}

function boundedList(items: string[]): boolean {
  return items.length <= MAX_FACT_VALUES && items.every((value) => value.length <= MAX_FACT_TEXT)
}

function boundedEvidence(scope: FieldAddress['scope'], value: FieldValue): boolean {
  if (typeof value === 'string') {
    if (scope === 'profile') return !exceedsCharacterLimit(value, MAX_PROFILE_TEXT)
    return value.length <= MAX_FACT_TEXT
  }
  if (Array.isArray(value)) return boundedList(value)
  if (value === null || typeof value === 'boolean') return true
  return boundedList(value.impossible) && boundedList(value.inconvenient)
}

function displacedEvidence(address: FieldAddress, value: FieldValue): LearnerConflict {
  if (!boundedEvidence(address.scope, value)) return { ...address, withheld: true }
  return { ...address, value }
}

/**
 * Build an evidence candidate only for a competing value. Callers attach it only after ACK.
 * @param observed The submitted observation of this field.
 * @param values The two saved values for comparison.
 * @param values.previous The confirmed value about to be displaced.
 * @param values.desired The admitted result for comparison.
 * @returns Only an affected field and its bounded displaced value, never the submitted baseline.
 */
export function displacedFact(
  observed: LearnerBaseline,
  { previous, desired }: { previous: FieldValue; desired: FieldValue },
): LearnerConflict | undefined {
  const { value, ...address } = observed
  const { field } = address
  if (sameFactValue(field, previous, desired) || sameFactValue(field, value, previous)) return
  return displacedEvidence(address, previous)
}

type AddressedFacts = { profile: LearnerProfile; preferences: SavedCoursePreferences }
type FormatField = 'impossibleFormats' | 'inconvenientFormats'

function isFormatField(field: CourseProfileField): field is FormatField {
  return field === 'impossibleFormats' || field === 'inconvenientFormats'
}

/**
 * No stored pair is different from the explicit empty pair. Only an empty side backed by a
 * populated sibling has no independent restriction; its saved value is still an empty list.
 * @param limits The saved own or active limits, not effective draft inheritance.
 * @param field The affected side.
 * @returns The actual saved value and the side observation supplied by the calling chat.
 */
function formatSide(limits: SavedCoursePreferences['formatLimits'], field: FormatField) {
  if (!limits) return { saved: null, comparison: null }
  const { impossible, inconvenient } = limits
  const [saved, sibling] =
    field === 'impossibleFormats' ? [impossible, inconvenient] : [inconvenient, impossible]
  const comparison = saved.length === 0 && sibling.length > 0 ? pairedEmptySide : saved
  return { saved, comparison }
}

function absentOrEmpty(value: ObservedValue): boolean {
  return value === null || (Array.isArray(value) && value.length === 0)
}

/**
 * A paired-empty observation carries no independent restriction. It bridges absence and an
 * empty list for side edits only; absence and an explicit empty pair remain unequal to each other.
 * @param left The calling chat's observation or the currently saved side.
 * @param right The saved or proposed observation of the same side.
 * @returns Whether this side agrees without conflating absence with a whole empty pair.
 */
function agreesOnFormatSide(left: ObservedValue, right: ObservedValue): boolean {
  if (isDeepStrictEqual(left, right)) return true
  if (isDeepStrictEqual(left, pairedEmptySide)) return absentOrEmpty(right)
  return isDeepStrictEqual(right, pairedEmptySide) && absentOrEmpty(left)
}

function displacedFormat(
  entry: LearnerBaseline,
  field: FormatField,
  before: SavedCoursePreferences['formatLimits'],
  after: SavedCoursePreferences['formatLimits'],
) {
  const { value, ...address } = entry
  const previous = formatSide(before, field)
  if (agreesOnFormatSide(value, previous.comparison)) return
  const desired = formatSide(after, field)
  if (agreesOnFormatSide(previous.comparison, desired.comparison)) return
  return displacedEvidence(address, previous.saved)
}

function courseFactValues({ profile, preferences }: AddressedFacts) {
  const { goal, scope, motivation, subjectExperience, difficulties, time } = profile
  const { readingLanguages, exampleContext } = preferences
  const storedTime = time ?? { hoursPerWeek: null, sessionLength: null, deadline: null }
  return {
    goal,
    scope,
    motivation,
    subjectExperience,
    difficulties,
    ...storedTime,
    readingLanguages,
    exampleContext,
  } satisfies Record<Exclude<CourseProfileField, FormatField>, FieldValue>
}

/**
 * Compare only addressed course fields. Draft preferences must be own overrides;
 * active preferences must be the saved or preflighted numbered snapshot, never a live fallback.
 * @param baseline The calling chat's observations for its submitted edit.
 * @param before Confirmed facts under the course scope.
 * @param after The admitted replacement in the same scope.
 * @returns Candidates safe to attach only after successful acknowledgement and readback.
 */
export function addressedConflicts(
  baseline: readonly LearnerBaseline[],
  before: AddressedFacts,
  after: AddressedFacts,
) {
  const previousAnswers = courseFactValues(before)
  const desiredAnswers = courseFactValues(after)
  return baseline.flatMap((entry) => {
    if (entry.scope === 'shared') return []
    let conflict: LearnerConflict | undefined
    if (entry.scope === 'profile') {
      const { field } = entry
      conflict = isFormatField(field)
        ? displacedFormat(
            entry,
            field,
            before.preferences.formatLimits,
            after.preferences.formatLimits,
          )
        : displacedFact(entry, { previous: previousAnswers[field], desired: desiredAnswers[field] })
    } else {
      const { field } = entry
      conflict = displacedFact(entry, {
        previous: before.profile.excludedFacts.includes(field),
        desired: after.profile.excludedFacts.includes(field),
      })
    }
    return conflict ? [conflict] : []
  })
}

/**
 * @param conflicts Already acknowledged evidence attached to an addressed answer.
 * @param profile The course projection controlling exposure of shared values.
 * @returns A marker without a value for an affected shared fact excluded from this course.
 */
export function applicableConflicts(conflicts: LearnerConflict[], profile: LearnerProfile) {
  return conflicts.map((conflict): LearnerConflict => {
    if (conflict.scope !== 'shared' || !profile.excludedFacts.includes(conflict.field))
      return conflict
    return { scope: conflict.scope, field: conflict.field, withheld: true }
  })
}
