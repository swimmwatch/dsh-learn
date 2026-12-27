import { samePlace } from '../../../shared/source-reference.ts'
import type { sourceRef } from '../../authoring/index.ts'

export { samePlace, sameSource } from '../../../shared/source-reference.ts'

export type SourceReference = ReturnType<typeof sourceRef.parse>

export type SourceFragment = Pick<SourceReference, 'locator' | 'fragmentKind'> & { text: string }

export const isErasedResult = (
  resultNumber: number | null,
  erasedThrough: number | null,
): boolean => resultNumber !== null && erasedThrough !== null && resultNumber <= erasedThrough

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
