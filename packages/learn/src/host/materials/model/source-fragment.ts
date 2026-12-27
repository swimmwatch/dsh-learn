import type { sourceRef } from '../../authoring/index.ts'
import type { SourceLocator, SourceRef } from '../../types.ts'

export type SourceReference = ReturnType<typeof sourceRef.parse>

export type SourceFragment = Pick<SourceReference, 'locator' | 'fragmentKind'> & { text: string }

export const isErasedResult = (
  resultNumber: number | null,
  erasedThrough: number | null,
): boolean => resultNumber !== null && erasedThrough !== null && resultNumber <= erasedThrough

/**
 * @param a One place in the source.
 * @param b The place to compare against it.
 * @returns Whether the locator fields refer to the same place.
 */
export function samePlace(a: SourceLocator, b: SourceLocator): boolean {
  return a.kind === b.kind && a.label === b.label && a.start === b.start && a.end === b.end
}

/**
 * @param ref The reference proved by publication.
 * @param fragments Readable fragments from its exact pinned result.
 * @returns Only matching text, or null when the exact fragment has no text.
 */
export function exactExcerpt(ref: SourceReference, fragments: readonly SourceFragment[]) {
  const match = fragments.find(
    (fragment) =>
      fragment.fragmentKind === ref.fragmentKind && samePlace(fragment.locator, ref.locator),
  )
  return match?.text || null
}

/**
 * @param a The saved candidate from an ever-published step.
 * @param b The source reference to prove.
 * @returns Whether every field matches the published candidate.
 */
export function sameSource(a: SourceRef, b: SourceRef): boolean {
  return (
    a.materialId === b.materialId &&
    a.materialVersion === b.materialVersion &&
    a.resultNumber === b.resultNumber &&
    a.fragmentKind === b.fragmentKind &&
    samePlace(a.locator, b.locator)
  )
}
