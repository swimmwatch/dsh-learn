export const FRAGMENT_KINDS = ['verbatim', 'derived'] as const
export type FragmentKind = (typeof FRAGMENT_KINDS)[number]

const placeFields = ['kind', 'label', 'start', 'end'] as const
const sourceFields = ['materialId', 'materialVersion', 'resultNumber', 'fragmentKind'] as const

// The comparator needs these fields, not the Host declarations or their generated bindings.
type PlaceFields = Record<(typeof placeFields)[number], unknown>
type SourceFields = Record<(typeof sourceFields)[number], unknown> & { locator: PlaceFields }

/**
 * @param a - One place in the source.
 * @param b - The place to compare against it.
 * @returns Whether every locator field matches exactly.
 */
export function samePlace(a: PlaceFields, b: PlaceFields): boolean {
  return placeFields.every((field) => a[field] === b[field])
}

/**
 * @param a - One source reference.
 * @param b - The source reference to compare against it.
 * @returns Whether every field of the pin, including the locator, matches exactly.
 */
export function sameSource(a: SourceFields, b: SourceFields): boolean {
  return sourceFields.every((field) => a[field] === b[field]) && samePlace(a.locator, b.locator)
}
