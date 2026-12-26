import { bindCourseFilePlacement } from '../../storage/course-file-placement.ts'
import * as references from '../../storage/course-file-references.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import { removeCourseFile } from '../../storage/remove-course-file.ts'
import { writeConfirmed } from '../../storage/store-write-errors.ts'
import { courseFileKey } from './course-file-record.ts'
import { matchesCourseFileMetadata, readCourseFileMetadata } from './course-file-repository.ts'

type Candidate =
  | { file: Parameters<typeof readCourseFile>[2]; metadata: unknown }
  | { file: { courseId: string; fileId: string }; metadata: unknown; remove(): boolean }
type RemovalProof = references.LeftoverProof & {
  provenance(candidate: Readonly<Candidate>): 'interrupted' | 'temporary' | undefined
}

/**
 * @param inventory The native inventory for the locked profile.
 * @param directory Proof from that profile's held lock.
 * @param candidate A captured candidate, not an instruction to discover new leftovers.
 * @param proof Current eligibility and candidate provenance from the recovery owner.
 * @returns The refusal or completion status, after metadata acknowledgement when applicable.
 */
export async function removeCourseLeftover<T extends string>(
  inventory: references.NativeFileInventory<T>,
  directory: OwnedDirectory,
  candidate: Candidate,
  proof: RemovalProof,
) {
  const { file, metadata } = candidate
  const { courseId, fileId } = file
  const key = courseFileKey(courseId, fileId)
  const check = () => {
    const blocked = references.courseFileCleanupBlock(inventory, { key, fileId, metadata }, proof)
    if (blocked) return blocked
    try {
      const origin = proof.provenance(candidate)
      return origin === 'interrupted' || (origin === 'temporary' && metadata === undefined)
        ? undefined
        : 'insufficient-inventory'
    } catch {
      return 'insufficient-inventory'
    }
  }
  const blocked = check()
  if (blocked) return blocked
  let remove: () => boolean
  if ('remove' in candidate) {
    if (metadata !== undefined) {
      const current = readCourseFileMetadata(key, metadata)
      if (!current) return 'insufficient-inventory'
      // Missing or damaged content does not authorize metadata deletion.
      await readCourseFile(directory, courseId, bindCourseFilePlacement(directory, current))
    }
    remove = () => candidate.remove()
  } else {
    if (!matchesCourseFileMetadata(key, metadata, candidate.file)) return 'insufficient-inventory'
    await readCourseFile(directory, courseId, candidate.file)
    remove = () => removeCourseFile(directory, courseId, candidate.file, () => true)
  }
  const refusal = check()
  if (refusal) return refusal
  if (!remove()) return 'insufficient-inventory'
  if (metadata !== undefined)
    await writeConfirmed(() => inventory.table('course_files').delete(key))
  return 'removed'
}
