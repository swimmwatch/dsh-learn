import type { OwnedDirectory } from './owned-directory-chain.ts'

const profileProof = Symbol('course file profile proof')
type Placement = { fileId: string; courseId: string; relativePath: string }
export interface FinalPlacement extends Readonly<Placement> {
  readonly [profileProof]: OwnedDirectory
}

/**
 * @param store The retained proof of the locked profile that supplied the placement.
 * @param file Metadata obtained inside that profile, not caller-provided metadata.
 * @returns Immutable metadata with in-process evidence, not part of the persisted record.
 */
export function bindCourseFilePlacement<T extends Placement>(
  store: OwnedDirectory,
  file: T,
): Readonly<T> & FinalPlacement {
  store.verify()
  const placement = { ...file, [profileProof]: store }
  Object.defineProperty(placement, profileProof, { enumerable: false })
  return Object.freeze(placement)
}

export const isPlacementFrom = (file: FinalPlacement, store: OwnedDirectory) =>
  Object.hasOwn(file, profileProof) && file[profileProof] === store
