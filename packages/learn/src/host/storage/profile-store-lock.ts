import { lstatSync } from 'node:fs'
import { mkdir, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'

import { tryAcquireProfileLock } from './profile-lock.ts'

export const PROFILE_GATE = 'dshLearnProfileStoreLock'
export const STORE_OPEN = 'dshLearnPrivateStore'
const STORE_DIRECTORY = 'dsh-learn'
const DATABASE_FILENAME = 'courses.sqlite'
const SQLITE_FILE_SUFFIXES = ['', '-wal', '-shm', '-journal']
type TakeFresh = (onAlias?: () => void) => boolean
type Activate = (path: string, takeFresh: TakeFresh, release: () => Promise<void>) => void
function isProfileName(name: unknown): name is string {
  if (typeof name !== 'string') return false
  return name.trim() !== '' && !/[/\\]/u.test(name) && name !== 'node_modules'
}

async function storeDirectory(profile: unknown): Promise<string> {
  const { home, dir, name } = Object(profile) as Record<string, unknown>
  if (!isProfileName(name) || typeof home !== 'string' || typeof dir !== 'string')
    throw new Error('No launcher profile identity')
  // Match the launcher layout without normalizing the name into another profile.
  const expected = `profiles${sep}${name}`
  if (!isAbsolute(home) || !isAbsolute(dir) || relative(home, dir) !== expected)
    throw new Error('Launcher profile does not match DSH_HOME and name')
  const [actualHome, actualDir] = await Promise.all([realpath(home), realpath(dir)])
  if (relative(actualHome, actualDir) !== expected) throw new Error('Launcher profile is aliased')
  const directory = join(actualDir, STORE_DIRECTORY)
  await mkdir(directory, { recursive: true, mode: 0o700 })
  if (!lstatSync(directory).isDirectory()) throw new Error('Private store directory is not owned')
  return directory
}

/**
 * @param profile - launcher-provided profile service.
 * @param activate - register the gate and take ownership of the lock.
 * @returns Whether lock acquisition was contended.
 */
export async function acquireProfileStore(profile: unknown, activate: Activate): Promise<boolean> {
  const databasePath = join(await storeDirectory(profile), DATABASE_FILENAME)
  const lock = await tryAcquireProfileLock(databasePath)
  if (lock.status === 'contended') return true
  let firstStart = true
  const inspectFiles = (onAlias?: () => void) =>
    SQLITE_FILE_SUFFIXES.reduce((fresh, suffix) => {
      const file = lstatSync(databasePath + suffix, { throwIfNoEntry: false })
      if (!file || (file.isFile() && file.nlink === 1)) return fresh && !file
      if (onAlias) queueMicrotask(onAlias) // Let gate publication finish before revoking it.
      throw new Error('Private SQLite file is aliased')
    }, true)
  const takeFreshness: TakeFresh = (onAlias) => {
    const fresh = firstStart
    firstStart = false
    return inspectFiles(onAlias) && fresh
  }
  const release = () => {
    firstStart = false
    return lock.release()
  }
  try {
    inspectFiles()
    activate(databasePath, takeFreshness, release)
    return false
  } catch (error) {
    await release()
    throw error
  }
}
