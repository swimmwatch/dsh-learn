import { createHash } from 'node:crypto'
import { type BigIntStats, unlinkSync } from 'node:fs'
import { join } from 'node:path'

import {
  courseCleanupName,
  finalCourseFileName,
  temporaryCourseFileName,
} from '../../storage/course-file-names.ts'
import { isCourseFilePair } from '../../storage/course-file-placement.ts'
import { identityAt, type OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { courseCleanupReceipt } from './course-cleanup-receipt.ts'

export const courseBytesFingerprint = ({ dev, ino, mtimeNs, size }: BigIntStats) =>
  createHash('sha256').update([dev, ino, mtimeNs, size].join('/')).digest('hex')

type Names = ReturnType<typeof leftoverCleanupPaths>
type Receipt = NonNullable<ReturnType<Names['receipt']['capture']>>
type Remaining = { using: 'final' | 'temporary' | 'none'; changed?: bigint }

export const leftoverCleanupPaths = (
  folder: OwnedDirectory,
  file: { courseId: string; fileId: string },
) => ({
  folder,
  temporary: join(folder.path, temporaryCourseFileName(file.fileId)),
  final: join(folder.path, finalCourseFileName(file.fileId)),
  receipt: courseCleanupReceipt(folder, file, join(folder.path, courseCleanupName(file.fileId))),
})

/**
 * @param names The lock-bound names for one file identity.
 * @param receipt The captured exact authorization for file and row removal.
 * @returns Proof for resuming the ordered removal, never permission to discover new files.
 */
export function bindOwnedLeftoverCleanup(names: Names, receipt: Receipt) {
  const remaining = (): Remaining | undefined => {
    if (!receipt.unchanged()) return
    const temporary = identityAt(names.temporary)
    const final = identityAt(names.final)
    if (!temporary && !final) return { using: 'none' }
    if (!temporary?.isFile() || courseBytesFingerprint(temporary) !== receipt.bytes) return
    if (final ? !isCourseFilePair(temporary, final) : temporary.nlink !== 1n) return
    return { using: final ? 'final' : 'temporary', changed: temporary.ctimeNs }
  }
  return {
    remaining,
    matches: receipt.matches,
    remove(observed: Remaining) {
      const current = remaining()
      if (current?.using !== observed.using || current.changed !== observed.changed) return false
      if (current.using === 'final') unlinkSync(names.final)
      if (current.using !== 'none') unlinkSync(names.temporary)
      return true
    },
    retire() {
      if (receipt.unchanged()) unlinkSync(names.receipt.path)
    },
  }
}
