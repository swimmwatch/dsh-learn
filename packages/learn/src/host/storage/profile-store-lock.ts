import { lstatSync } from 'node:fs'
import { mkdir, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'

import { tryAcquireProfileLock } from './profile-lock.ts'

export const PROFILE_GATE = 'dshLearnProfileStoreLock'
export const STORE_OPEN = 'dshLearnPrivateStore'
const STORE_DIRECTORY = 'dsh-learn'
const DATABASE_FILENAME = 'courses.sqlite'
const SQLITE_SIDECARS = ['', '-wal', '-shm', '-journal']
type Activate = (databasePath: string, fresh: boolean, release: () => Promise<void>) => void

function contains(home: string, dir: string): boolean {
  if (!isAbsolute(home) || !isAbsolute(dir)) return false
  const path = relative(home, dir)
  return path !== '' && path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path)
}

async function storeDirectory(profile: unknown): Promise<string> {
  const { home, dir, name } = Object(profile) as Record<string, unknown>
  const named = typeof name === 'string' && name.trim()
  if (!named || typeof home !== 'string' || typeof dir !== 'string')
    throw new Error('No launcher profile identity')
  if (!contains(home, dir)) throw new Error('Launcher profile is outside DSH_HOME')
  const [actualHome, actualDir] = await Promise.all([realpath(home), realpath(dir)])
  if (!contains(actualHome, actualDir)) throw new Error('Resolved profile is outside DSH_HOME')
  const directory = join(actualDir, STORE_DIRECTORY)
  await mkdir(directory, { recursive: true, mode: 0o700 })
  if (!lstatSync(directory).isDirectory()) throw new Error('Private store directory is not owned')
  return directory
}

/**
 * @param profile - launcher-provided profile service.
 * @param activate - register the gate while holding the lock and transfer release ownership.
 * @returns Whether lock acquisition was contended.
 */
export async function acquireProfileStore(profile: unknown, activate: Activate): Promise<boolean> {
  const databasePath = join(await storeDirectory(profile), DATABASE_FILENAME)
  const lock = await tryAcquireProfileLock(databasePath)
  if (lock.status === 'contended') return true
  try {
    const fresh = SQLITE_SIDECARS.every(
      (suffix) => !lstatSync(databasePath + suffix, { throwIfNoEntry: false }),
    )
    activate(databasePath, fresh, lock.release)
    return false
  } catch (error) {
    await lock.release()
    throw error
  }
}
