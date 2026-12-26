import {
  courseFileCleanupBlock,
  type LeftoverProof,
  type NativeFileInventory,
} from '../../storage/course-file-references.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { removeCourseFile } from '../../storage/remove-course-file.ts'
import { writeConfirmed } from '../../storage/store-write-errors.ts'
import { courseFileContract } from './course-file-repository.ts'

type Candidate = { file: Parameters<typeof readCourseFile>[2]; metadata: unknown }

function matchesMetadata({ file, metadata }: Candidate, key: string): boolean {
  if (metadata === undefined) return true
  const row = classifyRecord(key, metadata, courseFileContract)
  if (row.kind !== 'readable') return false
  return (['relativePath', 'checksum', 'byteSize'] as const).every(
    (field) => row.data[field] === file[field],
  )
}

/**
 * @param inventory The native inventory for the locked profile.
 * @param directory Proof from that profile's held lock.
 * @param candidate A captured candidate, not an instruction to discover new leftovers.
 * @param proof Current eligibility facts supplied by the recovery owner.
 * @returns The refusal or completion status, after metadata acknowledgement when applicable.
 */
export async function removeCourseLeftover<T extends string>(
  inventory: NativeFileInventory<T>,
  directory: OwnedDirectory,
  candidate: Candidate,
  proof: LeftoverProof,
) {
  const { file, metadata } = candidate
  const { courseId, fileId } = file
  const key = `${courseId}/${fileId}`
  const check = () => courseFileCleanupBlock(inventory, { courseId, fileId, metadata }, proof)
  const blocked = check()
  if (blocked) return blocked
  if (!matchesMetadata(candidate, key)) return 'insufficient-inventory'
  // Missing or damaged content does not authorize metadata deletion.
  await readCourseFile(directory, courseId, file)
  let refusal: ReturnType<typeof check>
  const removed = removeCourseFile(directory, courseId, file, () => {
    refusal = check()
    return refusal === undefined
  })
  if (!removed) return refusal
  if (metadata !== undefined)
    await writeConfirmed(() => inventory.table('course_files').delete(key))
  return 'removed'
}
