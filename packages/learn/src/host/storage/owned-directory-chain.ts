import { type BigIntStats, lstatSync, mkdirSync } from 'node:fs'

export const identityAt = (path: string) => lstatSync(path, { bigint: true, throwIfNoEntry: false })
export const sameIdentity = (left: BigIntStats, right: BigIntStats) =>
  left.ino !== 0n && left.ino === right.ino && left.dev === right.dev

function readOrCreateChild(path: string) {
  const identity = identityAt(path)
  if (identity) return identity
  // The profile lock and synchronous checks exclude other managed creators here.
  mkdirSync(path, { mode: 0o700 })
  return identityAt(path)
}

/**
 * @param store The verified profile store directory.
 * @param children The managed directories, from parent to child.
 * @returns A proof check for the original directory chain.
 */
export function captureDirectoryChain(store: string, children: readonly string[]) {
  const storeIdentity = identityAt(store)
  if (!storeIdentity?.isDirectory()) throw new Error('Profile store directory is not owned')
  const directories = [{ path: store, identity: storeIdentity }]
  const isCurrent = () =>
    directories.every(({ path, identity }) => {
      const current = identityAt(path)
      return current?.isDirectory() && sameIdentity(identity, current)
    })
  for (const path of children) {
    if (!isCurrent()) throw new Error('Course storage directory changed')
    const identity = readOrCreateChild(path)
    if (!identity?.isDirectory()) throw new Error('Course storage directory is not owned')
    directories.push({ path, identity })
  }
  return isCurrent
}
