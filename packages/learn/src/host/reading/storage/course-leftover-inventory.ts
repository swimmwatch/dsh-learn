import { accessSync, constants, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

import {
  finalCourseFileName,
  ROOT_NAME,
  temporaryCourseFileId,
} from '../../storage/owned-course-path.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { existingChild, identityAt, sameIdentity } from '../../storage/owned-directory-chain.ts'
import { recordId } from '../../storage/record-formats.ts'
import { inspectLocalLeftover, listCourseFiles } from './course-leftover-traversal.ts'

/**
 * @param directory Proof from the existing profile lock.
 * @param known Whether the course has an existing authority record.
 * @yields {object} Managed placements with freshly verified provenance and scoped removal.
 */
export function* captureCourseLeftoverFiles(
  directory: OwnedDirectory,
  known: (id: string) => boolean,
) {
  try {
    const root = existingChild(directory, ROOT_NAME)
    for (const courseId of readdirSync(root.path).filter((id) => recordId.safeParse(id).success)) {
      const listing = listCourseFiles(root, courseId, known)
      if (!listing) continue
      const { folder, names } = listing
      for (const name of names) {
        const fileId = temporaryCourseFileId(name)
        if (!fileId) continue
        const path = join(folder.path, name)
        const final = join(folder.path, finalCourseFileName(fileId))
        const initial = inspectLocalLeftover(root, () => identityAt(path))
        if (!initial?.isFile()) continue
        const provenance = () => {
          folder.verify()
          const live = identityAt(path)
          if (!live || !sameIdentity(live, initial) || live.ctimeNs !== initial.ctimeNs) return
          const blob = identityAt(final)
          const temporary = live.nlink === 1n && !blob
          const interrupted = live.nlink === 2n && blob && sameIdentity(live, blob)
          if (!temporary && !interrupted) return
          accessSync(path, constants.R_OK)
          return interrupted ? 'interrupted' : 'temporary'
        }
        if (!inspectLocalLeftover(root, provenance)) continue
        yield {
          file: { courseId, fileId },
          metadata: undefined,
          provenance,
          remove() {
            try {
              folder.verify()
            } catch {
              return false
            }
            // Staging publishes by hard link. Leave the temporary name until the final is gone.
            if (initial.nlink === 2n) unlinkSync(final)
            unlinkSync(path)
            return true
          },
        }
      }
    }
  } catch {
    // Unknown placement is not evidence to delete it.
  }
}
