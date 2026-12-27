import { readdirSync } from 'node:fs'

import {
  courseCleanupId,
  ROOT_NAME,
  temporaryCourseFileId,
} from '../../storage/course-file-names.ts'
import { existingChild, type OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { recordId } from '../../storage/record-formats.ts'
import { captureOwnedCourseStage } from './capture-owned-course-stage.ts'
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

/**
 * @param root The original lock-bound root.
 * @param read The operation for one course or candidate.
 * @returns The result, or undefined on local failure. Throws if the root proof is lost.
 */
function inspectLocalLeftover<T>(root: OwnedDirectory, read: () => T) {
  try {
    return read()
  } catch {
    root.verify()
  }
}

/**
 * @param root The original lock-bound root.
 * @param id The course key.
 * @param known The Library authority query.
 * @returns The verified course directory and its names, if available.
 */
function listCourseFiles(root: OwnedDirectory, id: string, known: (id: string) => boolean) {
  return inspectLocalLeftover(root, () => {
    if (!known(id)) return
    const folder = existingChild(root, id)
    return { folder, names: readdirSync(folder.path) }
  })
}
