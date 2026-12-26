import { accessSync, constants, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

import { isCourseFilePair } from '../../storage/course-file-placement.ts'
import {
  finalCourseFileName,
  ROOT_NAME,
  temporaryCourseFileId,
} from '../../storage/owned-course-path.ts'
import * as owned from '../../storage/owned-directory-chain.ts'
import { recordId } from '../../storage/record-formats.ts'
import { inspectLocalLeftover, listCourseFiles } from './course-leftover-traversal.ts'

/**
 * @param directory Proof from the existing profile lock.
 * @param known Whether the course has an existing authority record.
 * @yields {object} Managed placements with live provenance and scoped removal.
 */
export function* captureCourseLeftoverFiles(
  directory: owned.OwnedDirectory,
  known: (id: string) => boolean,
) {
  try {
    const root = owned.existingChild(directory, ROOT_NAME)
    for (const courseId of readdirSync(root.path).filter((id) => recordId.safeParse(id).success)) {
      const listing = listCourseFiles(root, courseId, known)
      if (!listing) continue
      const { folder, names } = listing
      for (const name of names) {
        const fileId = temporaryCourseFileId(name)
        if (!fileId) continue
        const path = join(folder.path, name)
        const final = join(folder.path, finalCourseFileName(fileId))
        const initial = inspectLocalLeftover(root, () => owned.identityAt(path))
        if (!initial?.isFile()) continue
        const provenance = () => {
          folder.verify()
          const live = owned.identityAt(path)
          if (!live || !owned.sameIdentity(live, initial) || live.ctimeNs !== initial.ctimeNs)
            return
          const blob = owned.identityAt(final)
          const interrupted = isCourseFilePair(live, blob)
          if (!interrupted && (live.nlink !== 1n || blob)) return
          accessSync(path, constants.R_OK)
          return interrupted ? 'interrupted' : 'temporary'
        }
        if (!inspectLocalLeftover(root, provenance)) continue
        yield {
          file: { courseId, fileId },
          provenance,
          remove() {
            try {
              const origin = provenance()
              if (!origin) return false
              // Staging publishes by hard link. Leave the temporary name until the final is gone.
              if (origin === 'interrupted') unlinkSync(final)
              unlinkSync(path)
              return true
            } catch {
              return false
            }
          },
        }
      }
    }
  } catch {
    // Unknown placement is not evidence to delete it.
  }
}
