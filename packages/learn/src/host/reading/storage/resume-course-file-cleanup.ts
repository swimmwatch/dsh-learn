import assert from 'node:assert/strict'

import { bindCourseFilePlacement } from '../../storage/course-file-placement.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import { courseFileKey } from './course-file-record.ts'
import { readCourseFileMetadata } from './course-file-repository.ts'
import type { bindOwnedLeftoverCleanup } from './owned-leftover-cleanup.ts'

type Placement = ReturnType<typeof bindOwnedLeftoverCleanup>
type Observed = NonNullable<ReturnType<Placement['remaining']>>
type File = { courseId: string; fileId: string }
type Removal = {
  check(): string | undefined
  deleteMetadata(): Promise<boolean>
} & ({ receipt: Placement } | { authorize: () => Placement | undefined })
const insufficient = 'insufficient-inventory'

function inspectRemoval(operation: Removal, metadata: unknown): Observed | undefined {
  if ('authorize' in operation) return { using: 'final' }
  if (metadata !== undefined && !operation.receipt.matches(metadata)) return
  return operation.receipt.remaining()
}

async function verifyMetadata(
  directory: OwnedDirectory,
  file: File,
  metadata: unknown,
  using: Observed['using'],
) {
  const { courseId, fileId } = file
  const data = readCourseFileMetadata(courseFileKey(courseId, fileId), metadata)
  assert(data, 'Cleanup requires readable file metadata')
  await readCourseFile(
    directory,
    courseId,
    bindCourseFilePlacement(directory, data),
    using === 'temporary' ? 'temporary' : undefined,
  )
}

function authorizeRemoval(authorize: () => Placement | undefined) {
  const receipt = authorize()
  const observed = receipt?.remaining()
  if (receipt && observed) return { receipt, observed }
}

export const continueCourseFileCleanup = async (
  directory: OwnedDirectory,
  file: File,
  metadata: unknown,
  operation: Removal,
) => {
  const blocked = operation.check()
  if (blocked) return blocked
  const observed = inspectRemoval(operation, metadata)
  if (!observed) return insufficient
  if (observed.using !== 'none') await verifyMetadata(directory, file, metadata, observed.using)
  const refusal = operation.check()
  if (refusal) return refusal
  const cleanup =
    'receipt' in operation
      ? { receipt: operation.receipt, observed }
      : authorizeRemoval(operation.authorize)
  if (!cleanup || !cleanup.receipt.remove(cleanup.observed)) return insufficient
  if (metadata !== undefined) await operation.deleteMetadata()
  cleanup.receipt.retire()
  return 'removed'
}
