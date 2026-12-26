import { readdirSync } from 'node:fs'

import {
  courseCleanupId,
  ROOT_NAME,
  temporaryCourseFileId,
} from '../../storage/course-file-names.ts'
import { existingChild, type OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { recordId } from '../../storage/record-formats.ts'
import { captureOwnedCourseStage } from './capture-owned-course-stage.ts'
import { inspectLocalLeftover, listCourseFiles } from './course-leftover-traversal.ts'
import { bindOwnedLeftoverCleanup, leftoverCleanupPaths } from './owned-leftover-cleanup.ts'

/**
 * @param directory Proof from the existing profile lock.
 * @param known Whether the course has an existing authority record.
 * @yields {object} Managed placements with live provenance and scoped removal.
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
        const receiptId = courseCleanupId(name)
        const fileId = receiptId ?? temporaryCourseFileId(name)
        if (!fileId) continue
        const file = { courseId, fileId }
        const paths = leftoverCleanupPaths(folder, file)
        if (receiptId) {
          const receipt = inspectLocalLeftover(root, paths.receipt.capture)
          if (receipt) yield { file, receipt: bindOwnedLeftoverCleanup(paths, receipt) }
        } else {
          const staged = inspectLocalLeftover(root, () => captureOwnedCourseStage(paths))
          if (staged) yield { file, ...staged }
        }
      }
    }
  } catch {
    // Unknown placement is not evidence to delete it.
  }
}
