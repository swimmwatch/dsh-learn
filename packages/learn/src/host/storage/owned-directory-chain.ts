import { type BigIntStats, lstatSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface OwnedDirectory {
  readonly path: string
  verify(): void
}

export const identityAt = (path: string) => lstatSync(path, { bigint: true, throwIfNoEntry: false })
export const sameIdentity = (left: BigIntStats, right: BigIntStats) =>
  left.ino !== 0n && left.ino === right.ino && left.dev === right.dev

function retainDirectory(path: string, parent?: OwnedDirectory): OwnedDirectory {
  const identity = identityAt(path)
  if (!identity?.isDirectory()) throw new Error('Storage directory is not owned')
  return {
    path,
    verify() {
      parent?.verify()
      const current = identityAt(path)
      if (!current?.isDirectory() || !sameIdentity(identity, current))
        throw new Error('Storage directory changed')
    },
  }
}

/**
 * @param path The launcher-verified canonical profile directory.
 * @returns The profile and ancestor identities captured during lock acquisition.
 */
export function captureDirectory(path: string): OwnedDirectory {
  const parent = dirname(path)
  return retainDirectory(path, parent === path ? undefined : captureDirectory(parent))
}

/**
 * @param parent The retained directory proof, never a caller path.
 * @param name The managed single path segment.
 * @returns The existing child bound to the same parent proof, without creating any directory.
 */
export function existingChild(parent: OwnedDirectory, name: string): OwnedDirectory {
  parent.verify()
  const child = retainDirectory(join(parent.path, name), parent)
  child.verify()
  return child
}

/**
 * @param parent The retained directory proof, never a caller path.
 * @param name The managed single path segment.
 * @returns The child and its parent's unchanged identities.
 */
export function ownedChild(parent: OwnedDirectory, name: string): OwnedDirectory {
  const path = join(parent.path, name)
  parent.verify()
  if (!identityAt(path)) mkdirSync(path, { mode: 0o700 })
  return retainDirectory(path, parent)
}
