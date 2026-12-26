import { exceedsCharacterLimit } from './input-limits.ts'

const MAX_SEARCH_CHARACTERS = 200

/**
 * @param text The course title or query to fold for literal matching.
 * @returns The NFC, case- and ё-insensitive spelling.
 */
export function foldTitle(text: string): string {
  return text.normalize('NFC').toLowerCase().replaceAll('ё', 'е')
}

/**
 * @param search The learner's original query, if present.
 * @returns The effective title query, or the limit it exceeded before folding.
 */
export function courseSearch(search = '') {
  const trimmed = search.trim()
  // Count submitted code points, not the shorter string NFC might produce.
  return exceedsCharacterLimit(trimmed, MAX_SEARCH_CHARACTERS)
    ? ({ kind: 'too-long', limit: MAX_SEARCH_CHARACTERS } as const)
    : ({ kind: 'query', value: foldTitle(trimmed) } as const)
}
