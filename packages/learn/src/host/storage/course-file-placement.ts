import { type BigIntStats, unlinkSync } from 'node:fs'

import { identityAt, type OwnedDirectory, sameIdentity } from './owned-directory-chain.ts'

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

export const isCourseFilePair = (file: BigIntStats, sibling: BigIntStats | undefined) =>
  file.nlink === 2n && sibling?.nlink === 2n && sameIdentity(file, sibling)

export const isCourseFilePairAt = (file: BigIntStats, siblingPath: string) => {
  const sibling = identityAt(siblingPath)
  return isCourseFilePair(file, sibling)
}

/**
 * @param course The retained directory from the original placement.
 * @param temporary The staging name supplying ownership evidence.
 * @param final The completed name an acknowledged record now references.
 * @param expected The original staged inode.
 */
export function retireCourseFilePair(
  course: OwnedDirectory,
  temporary: string,
  final: string,
  expected: BigIntStats,
) {
  try {
    course.verify()
    const live = identityAt(temporary)
    if (live && sameIdentity(expected, live) && isCourseFilePairAt(live, final))
      unlinkSync(temporary)
  } catch {
    // A durable reference protects the file even if the redundant name remains.
  }
}
