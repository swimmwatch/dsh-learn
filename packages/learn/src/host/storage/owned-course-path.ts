import { randomUUID } from 'node:crypto'
import { type BigIntStats, linkSync, lstatSync, mkdirSync, unlinkSync } from 'node:fs'
import { dirname, isAbsolute, join } from 'node:path'

import { recordId } from './record-formats.ts'

const rootName = 'course-files'
const temporarySuffix = '.tmp'
const finalSuffix = '.blob'
export const courseFilePlacements = [
  `${rootName}/<course-id>/<file-id>${temporarySuffix}`,
  `${rootName}/<course-id>/<file-id>${finalSuffix}`,
] as const

const identityAt = (path: string) => lstatSync(path, { bigint: true, throwIfNoEntry: false })
const same = (left: BigIntStats, right: BigIntStats) =>
  left.ino !== 0n && left.ino === right.ino && left.dev === right.dev

function directoryIdentity(path: string, create: boolean) {
  if (create) mkdirSync(path, { recursive: true, mode: 0o700 })
  const identity = identityAt(path)
  if (!identity?.isDirectory()) throw new Error('Course storage directory is not owned')
  return identity
}

/**
 * @param databasePath The verified database path borrowed from the held profile gate.
 * @param courseId The owning course UUID, never a path.
 * @returns Generated paths and operations scoped to the unchanged directories and temporary inode.
 */
export function ownedCoursePath(databasePath: string, courseId: string) {
  if (!isAbsolute(databasePath) || !recordId.safeParse(courseId).success)
    throw new Error('Invalid owned course placement')
  const store = dirname(databasePath)
  const root = join(store, rootName)
  const course = join(root, courseId)
  const directories = [
    [store, directoryIdentity(store, false)],
    [root, directoryIdentity(root, true)],
    [course, directoryIdentity(course, true)],
  ] as const
  const fileId = randomUUID()
  const temporary = join(course, `${fileId}${temporarySuffix}`)
  const relativePath = `${fileId}${finalSuffix}`
  const ownTemporary = (expected: BigIntStats) => {
    for (const [path, original] of directories) {
      const current = identityAt(path)
      if (!current?.isDirectory() || !same(original, current)) return undefined
    }
    const current = identityAt(temporary)
    return current?.isFile() && same(expected, current) ? current : undefined
  }
  return {
    fileId,
    relativePath,
    temporary,
    publish(expected: BigIntStats) {
      if (ownTemporary(expected)?.nlink !== 1n) throw new Error('Temporary course file changed')
      // Link publishes the complete inode without overwriting even a colliding destination.
      linkSync(temporary, join(course, relativePath))
    },
    removeTemporary(expected: BigIntStats) {
      if (ownTemporary(expected)) unlinkSync(temporary)
    },
  }
}
