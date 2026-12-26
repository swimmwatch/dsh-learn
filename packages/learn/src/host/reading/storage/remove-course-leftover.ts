import {
  courseFileCleanupBlock,
  type LeftoverProof,
  type NativeFileInventory,
} from '../../storage/course-file-references.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import { removeCourseFile } from '../../storage/remove-course-file.ts'
import { writeConfirmed } from '../../storage/store-write-errors.ts'
import { courseFileKey } from './course-file-record.ts'
import { matchesCourseFileMetadata } from './course-file-repository.ts'

type Candidate =
  | { file: Parameters<typeof readCourseFile>[2]; metadata: unknown }
  | { file: { courseId: string; fileId: string }; metadata: undefined; remove(): boolean }
type RemovalProof = LeftoverProof & {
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
  inventory: NativeFileInventory<T>,
  directory: OwnedDirectory,
  candidate: Candidate,
  proof: RemovalProof,
) {
  const { file, metadata } = candidate
  const { courseId, fileId } = file
  const key = courseFileKey(courseId, fileId)
  const check = () => {
    const blocked = courseFileCleanupBlock(inventory, { key, fileId, metadata }, proof)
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
  if ('remove' in candidate) return candidate.remove() ? 'removed' : 'insufficient-inventory'
  if (!matchesCourseFileMetadata(key, metadata, candidate.file)) return 'insufficient-inventory'
  // Missing or damaged content does not authorize metadata deletion.
  await readCourseFile(directory, courseId, candidate.file)
  let refusal: ReturnType<typeof check>
  const removed = removeCourseFile(directory, courseId, candidate.file, () => {
    refusal = check()
    return refusal === undefined
  })
  if (!removed) return refusal
  if (metadata !== undefined)
    await writeConfirmed(() => inventory.table('course_files').delete(key))
  return 'removed'
}
