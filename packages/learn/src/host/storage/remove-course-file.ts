import { unlinkSync } from 'node:fs'

import { fileAccessError } from './course-file-errors.ts'
import type { FinalPlacement } from './course-file-placement.ts'
import type { OwnedDirectory } from './owned-directory-chain.ts'
import { ownedCourseFile } from './verified-course-file.ts'

/**
 * @param store Directory proof from the selected profile's held store lock.
 * @param courseId The course authorized by the caller.
 * @param file A managed placement bound to that profile at ingestion.
 * @param isEligible The caller's current decision under its operation scope.
 * @returns Whether the owned file was removed.
 */
export function removeCourseFile(
  store: OwnedDirectory,
  courseId: string,
  file: FinalPlacement,
  isEligible: () => boolean,
): boolean {
  if (!isEligible()) return false
  try {
    const placement = ownedCourseFile(store, courseId, file)
    unlinkSync(placement.path)
    return true
  } catch (error) {
    throw fileAccessError(file.fileId, error)
  }
}
