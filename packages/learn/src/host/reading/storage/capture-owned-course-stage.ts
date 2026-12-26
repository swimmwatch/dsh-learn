import { accessSync, constants, unlinkSync } from 'node:fs'

import { isCourseFilePair, isCourseFilePairAt } from '../../storage/course-file-placement.ts'
import { identityAt, sameIdentity } from '../../storage/owned-directory-chain.ts'
import {
  bindOwnedLeftoverCleanup,
  courseBytesFingerprint,
  type leftoverCleanupPaths,
} from './owned-leftover-cleanup.ts'

/**
 * @param names The managed paths in the retained directory chain.
 * @returns A proof for an owned temporary file or pair, independent of any metadata.
 */
export function captureOwnedCourseStage(names: ReturnType<typeof leftoverCleanupPaths>) {
  const { folder, temporary, final, receipt } = names
  folder.verify()
  const initial = identityAt(temporary)
  if (!initial?.isFile()) return
  const ownedTemporary = () => {
    folder.verify()
    if (identityAt(receipt.path)) return
    const live = identityAt(temporary)
    if (live && sameIdentity(live, initial) && live.ctimeNs === initial.ctimeNs) return live
  }
  const provenance = () => {
    const live = ownedTemporary()
    if (!live) return
    const blob = identityAt(final)
    const interrupted = isCourseFilePair(live, blob)
    if (!interrupted && (live.nlink !== 1n || blob)) return
    accessSync(temporary, constants.R_OK)
    return interrupted ? 'interrupted' : 'temporary'
  }
  if (!provenance()) return
  return {
    provenance,
    authorize(metadata: unknown) {
      const live = ownedTemporary()
      if (!live || !isCourseFilePairAt(live, final)) return
      const proof = receipt.write(metadata, courseBytesFingerprint(live))
      if (proof) return bindOwnedLeftoverCleanup(names, proof)
    },
    remove() {
      try {
        const origin = provenance()
        if (!origin) return false
        // Without metadata, the surviving temporary name is sufficient after an interruption.
        if (origin === 'interrupted') unlinkSync(final)
        unlinkSync(temporary)
        return true
      } catch {
        return false
      }
    },
  }
}
