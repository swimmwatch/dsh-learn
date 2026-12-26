import { type FileHandle, open } from 'node:fs/promises'

import { tryLock, unlock } from 'fs-native-extensions'

type ProfileLock = { status: 'acquired'; release: () => Promise<void> } | { status: 'contended' }

async function releaseLock(file: FileHandle): Promise<void> {
  try {
    unlock(file.fd)
  } finally {
    await file.close()
  }
}

/**
 * Attempts one exclusive lock. File or native acquisition failures reject.
 * @param databasePath - Path of the unopened profile database.
 * @returns Ownership with a release callback, or a contention result.
 */
export async function tryAcquireProfileLock(databasePath: string): Promise<ProfileLock> {
  // Keep the sidecar in place: the open descriptor, not the file's existence, owns the lock.
  const file = await open(`${databasePath}.lock`, 'a+')
  let acquired = false
  try {
    acquired = tryLock(file.fd)
    if (!acquired) return { status: 'contended' }

    let release: Promise<void> | undefined
    return { status: 'acquired', release: () => (release ??= releaseLock(file)) }
  } finally {
    if (!acquired) await file.close()
  }
}
