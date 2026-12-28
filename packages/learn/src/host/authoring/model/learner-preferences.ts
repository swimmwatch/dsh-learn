type DraftLanguageProfile = {
  ownPreferences: { language: string | null }
  excludedFacts: readonly string[]
}

/**
 * Own language takes precedence even when the learner excludes the shared value.
 * @param profile A readable course profile, or undefined if no profile was stored.
 * @returns The own language, null for exclusion, or undefined to consult shared context.
 */
export function draftExplanationLanguageOverride(profile: DraftLanguageProfile | undefined) {
  const ownLanguage = profile?.ownPreferences.language ?? null
  if (ownLanguage !== null) return ownLanguage
  if (profile?.excludedFacts.includes('explanation-language')) return null
  return undefined
}
