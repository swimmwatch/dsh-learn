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

type FieldAddress =
  | { scope: 'shared' | 'exclusion'; field: FactKey }
  | { scope: 'profile'; field: CourseProfileField }
export type LearnerBaseline =
  | { scope: 'shared'; field: FactKey; value: SharedValue }
  | { scope: 'profile'; field: CourseProfileField; value: ProfileValue }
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

function comparable(field: Field, value: FieldValue) {
  if (field === 'explanation-language' && typeof value === 'string') return value.toLowerCase()
  // Creating a format pair by editing the opposite side does not supply a value for this side.
  if (value === null && (field === 'impossibleFormats' || field === 'inconvenientFormats'))
    return []
  const isLanguages = field === 'reading-languages' || field === 'readingLanguages'
  return isLanguages && Array.isArray(value) ? value.map((tag) => tag.toLowerCase()) : value
}

/**
 * @param field The affected field whose normal comparison rules apply.
 * @param left A submitted or authoritative value, not its timestamp.
 * @param right The comparison value from the same field and scope.
 * @returns Whether the values agree under the existing write rules.
 */
export function sameFactValue(field: Field, left: FieldValue, right: FieldValue): boolean {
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

/**
 * Build an evidence candidate only for a competing value. Callers attach it only after ACK.
 * @param observed The submitted observation of this field.
 * @param previous A readable, authoritative value about to be overwritten.
 * @param desired The write's actual proposed value of the same field.
 * @returns Only an affected field and its bounded displaced value, never the submitted baseline.
 */
export function displacedFact(
  observed: LearnerBaseline,
  previous: FieldValue,
  desired: FieldValue,
): LearnerConflict | undefined {
  const { value, ...address } = observed
  const { scope, field } = address
  if (sameFactValue(field, previous, desired) || sameFactValue(field, value, previous)) return
  if (!boundedEvidence(scope, previous)) return { ...address, withheld: true }
  return { ...address, value: previous }
}

type AddressedFacts = { profile: LearnerProfile; preferences: SavedCoursePreferences }

function courseFactValues({ profile, preferences }: AddressedFacts) {
  const { goal, scope, motivation, subjectExperience, difficulties, time } = profile
  const { readingLanguages, exampleContext, formatLimits } = preferences
  const storedTime = time ?? { hoursPerWeek: null, sessionLength: null, deadline: null }
  const lists = formatLimits ?? { impossible: null, inconvenient: null }
  return {
    goal,
    scope,
    motivation,
    subjectExperience,
    difficulties,
    ...storedTime,
    readingLanguages,
    exampleContext,
    impossibleFormats: lists.impossible,
    inconvenientFormats: lists.inconvenient,
  } satisfies Record<CourseProfileField, FieldValue>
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
    const previous =
      entry.scope === 'profile'
        ? previousAnswers[entry.field]
        : before.profile.excludedFacts.includes(entry.field)
    const desired =
      entry.scope === 'profile'
        ? desiredAnswers[entry.field]
        : after.profile.excludedFacts.includes(entry.field)
    const conflict = displacedFact(entry, previous, desired)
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
