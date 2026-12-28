import { isDeepStrictEqual } from 'node:util'

import { overlappingFormatValues } from '../../../shared/learner-facts.ts'
import type { ValidationIssue } from '../../types.ts'
import type { FactKey, SavedCoursePreferences } from './learner-preferences.ts'

export const MAX_PROFILE_TEXT = 2_000

type TextFields = {
  goal: string | null
  scope: string | null
  motivation: string | null
  subjectExperience: string | null
  difficulties: string | null
}
type StudyTime = {
  hoursPerWeek: string | null
  sessionLength: string | null
  deadline: string | null
}
const formatFields = ['impossibleFormats', 'inconvenientFormats'] as const
type Preferences = {
  readingLanguages: string[]
  exampleContext: string
  impossibleFormats: string[]
  inconvenientFormats: string[]
}
type ProfileFields = {
  [K in keyof (TextFields & StudyTime & Preferences)]?:
    NonNullable<(TextFields & StudyTime & Preferences)[K]> | undefined
}
export type CourseProfileField = keyof ProfileFields

export type LearnerProfile = TextFields & {
  courseId: string
  time: StudyTime | null
  ownPreferences: SavedCoursePreferences
  excludedFacts: FactKey[]
  updatedAt: string
}

export type CourseFactEdit = {
  courseId: string
  profile?: ProfileFields | undefined
  clearProfile?: readonly CourseProfileField[] | undefined
  exclusions: readonly { action: 'exclude' | 'include'; key: FactKey }[]
}

const independentAnswers = new Set<string>([
  'goal',
  'scope',
  'motivation',
  'subjectExperience',
  'difficulties',
  'hoursPerWeek',
  'sessionLength',
  'deadline',
] satisfies readonly (keyof (TextFields & StudyTime))[])

/**
 * Admit only explicit course answers, without changing how the draft uses shared knowledge.
 * @param edit The requested course block, after whole-request validation.
 * @returns Whether this block can be applied without shared facts or defaults.
 */
export function isIndependentDraftBlock(edit: CourseFactEdit): boolean {
  const { profile, exclusions, clearProfile } = edit
  if (!profile || exclusions.length || clearProfile?.length) return false
  const fields = Object.keys(profile)
  return fields.length > 0 && fields.every((field) => independentAnswers.has(field))
}

const incompatible = (path: string): ValidationIssue => ({
  path,
  reason: 'not-allowed-together',
  limit: null,
})

function updateExclusions(previous: FactKey[], actions: CourseFactEdit['exclusions']) {
  const excluded = new Set(previous)
  for (const { action, key } of actions) {
    if (action === 'exclude') excluded.add(key)
    else excluded.delete(key)
  }
  return [...excluded]
}

function sameLanguages(old: string[] | null, incoming: string[] | null) {
  const fold = (tags: string[] | null) => tags?.map((tag) => tag.toLowerCase())
  return isDeepStrictEqual(fold(old), fold(incoming))
}

function valueFor<K extends keyof ProfileFields>(
  edit: CourseFactEdit,
  field: K,
  old: NonNullable<ProfileFields[K]> | null,
  fallback: NonNullable<ProfileFields[K]> | null = null,
) {
  if (edit.clearProfile?.includes(field)) return fallback
  return edit.profile?.[field] ?? old
}

const countFormats = (limits: NonNullable<SavedCoursePreferences['formatLimits']>) =>
  limits.impossible.length + limits.inconvenient.length

/**
 * The stored pair has no per-side presence. Clearing one empty side is a no-op; clearing both
 * sides or the last populated limit restores inheritance unless the edit supplies a replacement.
 * @param edit Supplied values and named clears.
 * @param previous Prior confirmed limits, not effective draft inheritance.
 * @param fallback Applicable shared limits to take once for a named active clear.
 * @returns Saved limits after merging, or null when neither list remains.
 */
function mergeFormats(
  edit: CourseFactEdit,
  previous: SavedCoursePreferences['formatLimits'],
  fallback?: SavedCoursePreferences['formatLimits'],
) {
  const before = previous ?? { impossible: [], inconvenient: [] }
  const impossible =
    valueFor(edit, 'impossibleFormats', before.impossible, fallback?.impossible) ?? []
  const inconvenient =
    valueFor(edit, 'inconvenientFormats', before.inconvenient, fallback?.inconvenient) ?? []
  const next = { impossible, inconvenient }
  if (countFormats(next)) return next
  const hasReplacement = formatFields.some((field) => edit.profile?.[field] !== undefined)
  if (hasReplacement) return next
  if (countFormats(before)) return null
  const clearsBoth = formatFields.every((field) => edit.clearProfile?.includes(field))
  return clearsBoth ? null : previous
}

function formatConflicts(edit: CourseFactEdit, limits: SavedCoursePreferences['formatLimits']) {
  if (!limits) return []
  const { impossible, inconvenient } = limits
  for (const [field, values, opposite] of [
    ['impossibleFormats', impossible, inconvenient],
    ['inconvenientFormats', inconvenient, impossible],
  ] as const) {
    const overlaps = overlappingFormatValues(values, opposite)
    if (!overlaps.length) continue
    if (edit.profile?.[field])
      return overlaps.map((index) => incompatible(`request.profile.${field}.${index.toString()}`))
    const clear = edit.clearProfile?.indexOf(field) ?? -1
    if (clear >= 0) return [incompatible(`request.clearProfile.${clear.toString()}`)]
  }
  return []
}

/**
 * Merge only the fields owned by facts. A clear can snapshot an applicable active fallback;
 * an omitted field always keeps its stored value, even if the shared value changed.
 * @param edit The addressed fields and indexed clear requests.
 * @param previous Stored overrides or the active course's preference snapshot.
 * @param fallback Applicable shared defaults for an active edit, never for a draft merge.
 * @returns The merged preferences or conflicts with the retained or restored format side.
 */
export function mergeFactPreferences(
  edit: CourseFactEdit,
  previous: SavedCoursePreferences,
  fallback?: Partial<SavedCoursePreferences>,
) {
  const formatLimits = mergeFormats(edit, previous.formatLimits, fallback?.formatLimits)
  const issues = formatConflicts(edit, formatLimits)
  const readingLanguages = valueFor(
    edit,
    'readingLanguages',
    previous.readingLanguages,
    fallback?.readingLanguages,
  )
  return {
    issues,
    preferences: {
      ...previous,
      readingLanguages: sameLanguages(previous.readingLanguages, readingLanguages)
        ? previous.readingLanguages
        : readingLanguages,
      exampleContext: valueFor(
        edit,
        'exampleContext',
        previous.exampleContext,
        fallback?.exampleContext,
      ),
      formatLimits,
    },
  }
}

function mergeTime(edit: CourseFactEdit, previous: StudyTime | null) {
  const empty = { hoursPerWeek: null, sessionLength: null, deadline: null }
  const before = previous ?? empty
  const next = {
    hoursPerWeek: valueFor(edit, 'hoursPerWeek', before.hoursPerWeek),
    sessionLength: valueFor(edit, 'sessionLength', before.sessionLength),
    deadline: valueFor(edit, 'deadline', before.deadline),
  }
  if (isDeepStrictEqual(before, next)) return previous
  return isDeepStrictEqual(next, empty) ? null : next
}

/**
 * Merge supplied fields into the confirmed course row. Validate format sets against any untouched
 * counterpart before a mixed request can modify shared context. A cleared field never copies a
 * shared value into the course row.
 * @param previous The acknowledged course answers read inside the course queue.
 * @param edit The structurally and semantically validated input fields.
 * @param state Selects whether draft overrides can be changed.
 * @returns A candidate row (same timestamp until written) or state-dependent validation issues.
 */
export function mergeCourseAnswers(
  previous: LearnerProfile,
  edit: CourseFactEdit,
  state: 'draft' | 'active',
): { kind: 'merged'; next: LearnerProfile } | { kind: 'invalid'; issues: ValidationIssue[] } {
  const draft = state === 'draft' ? mergeFactPreferences(edit, previous.ownPreferences) : undefined
  if (draft?.issues.length) return { kind: 'invalid', issues: draft.issues }
  const next = {
    ...previous,
    goal: valueFor(edit, 'goal', previous.goal),
    scope: valueFor(edit, 'scope', previous.scope),
    motivation: valueFor(edit, 'motivation', previous.motivation),
    subjectExperience: valueFor(edit, 'subjectExperience', previous.subjectExperience),
    difficulties: valueFor(edit, 'difficulties', previous.difficulties),
    time: mergeTime(edit, previous.time),
    ownPreferences: draft?.preferences ?? previous.ownPreferences,
    excludedFacts: updateExclusions(previous.excludedFacts, edit.exclusions),
  }
  return { kind: 'merged', next }
}
