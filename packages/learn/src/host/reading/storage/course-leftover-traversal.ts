import { readdirSync } from 'node:fs'

import { existingChild, type OwnedDirectory } from '../../storage/owned-directory-chain.ts'

/**
 * @param root The original lock-bound root.
 * @param read The operation for one course or candidate.
 * @returns The result, or undefined on local failure. Throws if the root proof is lost.
 */
export function inspectLocalLeftover<T>(root: OwnedDirectory, read: () => T) {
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
export function listCourseFiles(root: OwnedDirectory, id: string, known: (id: string) => boolean) {
  return inspectLocalLeftover(root, () => {
    if (!known(id)) return
    const folder = existingChild(root, id)
    return { folder, names: readdirSync(folder.path) }
  })
}
