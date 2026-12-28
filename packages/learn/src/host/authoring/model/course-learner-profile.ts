import { isDeepStrictEqual } from 'node:util'

import { overlappingFormatValues } from '../../../shared/learner-facts.ts'
import type { ValidationIssue } from '../../types.ts'
import type { FactKey, SavedCoursePreferences } from './learner-preferences.ts'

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
const preferenceFields = ['readingLanguages', 'exampleContext', ...formatFields] as const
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
  clearProfile?: readonly (keyof ProfileFields)[] | undefined
  exclusions: readonly { action: 'exclude' | 'include'; key: FactKey }[]
}

const incompatible = (path: string): ValidationIssue => ({
  path,
  reason: 'not-allowed-together',
  limit: null,
})

/**
 * Active preference publication needs its own numbered deciding write, not a draft override.
 * @param edit A validated request addressed to a confirmed active course.
 * @param edit.profile Fields the learner named.
 * @param edit.clearProfile Preference fields the learner wants to clear.
 * @returns The unsupported fields, before even the shared part may run.
 */
function activePreferenceIssues({ profile, clearProfile }: CourseFactEdit) {
  const issues: ValidationIssue[] = []
  for (const field of preferenceFields) {
    if (profile?.[field] !== undefined) issues.push(incompatible(`request.profile.${field}`))
  }
  clearProfile?.forEach((field, index) => {
    if (preferenceFields.some((preference) => preference === field))
      issues.push(incompatible(`request.clearProfile.${index.toString()}`))
  })
  return issues
}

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
) {
  if (edit.clearProfile?.includes(field)) return null
  return edit.profile?.[field] ?? old
}

const countFormats = (limits: NonNullable<SavedCoursePreferences['formatLimits']>) =>
  limits.impossible.length + limits.inconvenient.length

/**
 * The stored pair has no per-side presence. Clearing one empty side is a no-op; clearing both
 * sides or the last populated limit restores inheritance unless the edit supplies a replacement.
 * @param edit Supplied values and named clears.
 * @param previous Prior confirmed own limits, not the effective inherited values.
 * @returns Own limits after merging, or null when neither list is overridden.
 */
function mergeFormats(edit: CourseFactEdit, previous: SavedCoursePreferences['formatLimits']) {
  const before = previous ?? { impossible: [], inconvenient: [] }
  const impossible = valueFor(edit, 'impossibleFormats', before.impossible) ?? []
  const inconvenient = valueFor(edit, 'inconvenientFormats', before.inconvenient) ?? []
  const next = { impossible, inconvenient }
  if (countFormats(next)) return next
  const hasReplacement = formatFields.some((field) => edit.profile?.[field] !== undefined)
  if (hasReplacement) return next
  if (countFormats(before)) return null
  const clearsBoth = formatFields.every((field) => edit.clearProfile?.includes(field))
  return clearsBoth ? null : previous
}

function formatConflicts(
  profile: ProfileFields | undefined,
  limits: SavedCoursePreferences['formatLimits'],
) {
  if (!profile || !limits) return []
  const { impossible, inconvenient } = limits
  if (profile.impossibleFormats)
    return overlappingFormatValues(impossible, inconvenient).map((index) =>
      incompatible(`request.profile.impossibleFormats.${index.toString()}`),
    )
  if (profile.inconvenientFormats)
    return overlappingFormatValues(inconvenient, impossible).map((index) =>
      incompatible(`request.profile.inconvenientFormats.${index.toString()}`),
    )
  return []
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
  if (state === 'active') {
    const issues = activePreferenceIssues(edit)
    if (issues.length) return { kind: 'invalid', issues }
  }
  const old = previous.ownPreferences
  const formatLimits = mergeFormats(edit, old.formatLimits)
  const issues = formatConflicts(edit.profile, formatLimits)
  if (issues.length) return { kind: 'invalid', issues }
  const languages = valueFor(edit, 'readingLanguages', old.readingLanguages)
  const next = {
    ...previous,
    goal: valueFor(edit, 'goal', previous.goal),
    scope: valueFor(edit, 'scope', previous.scope),
    motivation: valueFor(edit, 'motivation', previous.motivation),
    subjectExperience: valueFor(edit, 'subjectExperience', previous.subjectExperience),
    difficulties: valueFor(edit, 'difficulties', previous.difficulties),
    time: mergeTime(edit, previous.time),
    ownPreferences: {
      ...old,
      readingLanguages: sameLanguages(old.readingLanguages, languages)
        ? old.readingLanguages
        : languages,
      exampleContext: valueFor(edit, 'exampleContext', old.exampleContext),
      formatLimits,
    },
    excludedFacts: updateExclusions(previous.excludedFacts, edit.exclusions),
  }
  return { kind: 'merged', next }
}
