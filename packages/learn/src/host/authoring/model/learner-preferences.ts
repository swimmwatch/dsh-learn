import type { UndatedContextFact } from '../../../shared/learner-facts.ts'

export type FactKey = UndatedContextFact['key']
export type DatedContextFact = UndatedContextFact & { updatedAt: string }
export type SavedCoursePreferences = {
  language: string | null
  detail: string | null
  readingLanguages: string[] | null
  exampleContext: string | null
  formatLimits: { impossible: string[]; inconvenient: string[] } | null
}

type DraftLanguageProfile = {
  ownPreferences: { language: string | null }
  excludedFacts: readonly string[]
}

type Exclusions = Pick<DraftLanguageProfile, 'excludedFacts'>

const mayInherit = (profile: Exclusions | undefined, key: FactKey) =>
  !profile?.excludedFacts.includes(key)

/**
 * Own language takes precedence even when the learner excludes the shared value.
 * @param profile A readable course profile, or undefined if no profile was stored.
 * @param readShared The acknowledged shared value, read only when applicable.
 * @returns The effective draft language, or null when none applies.
 */
export function draftExplanationLanguage(
  profile: DraftLanguageProfile | undefined,
  readShared: () => string | null,
) {
  const own = profile?.ownPreferences.language ?? null
  if (own !== null) return own
  return mayInherit(profile, 'explanation-language') ? readShared() : null
}

/**
 * Translate only named shared preferences, not other context such as occupation or experience.
 * @param profile The course's exclusions, including any edits in the current request.
 * @param context Shared facts from its acknowledged or preflighted snapshot.
 * @returns Fallbacks whose omissions mean the learner has not supplied an applicable value.
 */
export function inheritedPreferences(profile: Exclusions, context: readonly UndatedContextFact[]) {
  const shared: Partial<SavedCoursePreferences> = {}
  for (const fact of context) {
    if (!mayInherit(profile, fact.key)) continue
    switch (fact.key) {
      case 'explanation-language':
        shared.language = fact.language
        break
      case 'explanation-detail':
        shared.detail = fact.text
        break
      case 'reading-languages':
        shared.readingLanguages = fact.languages
        break
      case 'example-context':
        shared.exampleContext = fact.text
        break
      case 'format-limits':
        shared.formatLimits = fact.limits
        break
    }
  }
  return shared
}

/**
 * Apply the same draft language rule as course readiness, plus the other preference keys.
 * @param profile The addressed draft's acknowledged profile or its empty starting values.
 * @param context Dated shared context from the same opening, including excluded facts.
 * @returns Only applicable shared context and effective draft preferences.
 */
export function resolveDraftPreferences(
  profile: DraftLanguageProfile & { ownPreferences: SavedCoursePreferences },
  context: DatedContextFact[],
) {
  const applicable = applicableContext(profile, context)
  const shared = inheritedPreferences(profile, context)
  const own = profile.ownPreferences
  return {
    context: applicable,
    preferences: {
      language: draftExplanationLanguage(profile, () => shared.language ?? null),
      detail: own.detail ?? shared.detail ?? null,
      readingLanguages: own.readingLanguages ?? shared.readingLanguages ?? null,
      exampleContext: own.exampleContext ?? shared.exampleContext ?? null,
      formatLimits: own.formatLimits ?? shared.formatLimits ?? null,
    },
  }
}

/**
 * Filtering classifies a fact's use in one course; it never creates or deletes a shared fact.
 * @param profile The addressed course profile carrying the exclusion list.
 * @param context Dated shared context in canonical order.
 * @returns The visible facts in their original order.
 */
export function applicableContext(profile: DraftLanguageProfile, context: DatedContextFact[]) {
  return context.filter(({ key }) => mayInherit(profile, key))
}
