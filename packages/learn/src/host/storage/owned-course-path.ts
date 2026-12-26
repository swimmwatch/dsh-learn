import { randomUUID } from 'node:crypto'
import { type BigIntStats, linkSync, unlinkSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { dirname, isAbsolute, join } from 'node:path'

import { captureDirectoryChain, identityAt, sameIdentity } from './owned-directory-chain.ts'
import { recordId } from './record-formats.ts'

const ROOT_NAME = 'course-files'
const TEMPORARY_SUFFIX = '.tmp'
const FINAL_SUFFIX = '.blob'
export const COURSE_FILE_PLACEMENTS = [
  `${ROOT_NAME}/<course-id>/<file-id>${TEMPORARY_SUFFIX}`,
  `${ROOT_NAME}/<course-id>/<file-id>${FINAL_SUFFIX}`,
] as const

/**
 * @param databasePath The verified database path borrowed from the held profile gate.
 * @param courseId The owning course UUID, never a path.
 * @returns Generated paths and operations scoped to the unchanged directories and temporary inode.
 */
export function ownedCoursePath(databasePath: string, courseId: string) {
  if (!isAbsolute(databasePath) || !recordId.safeParse(courseId).success)
    throw new Error('Invalid owned course placement')
  const store = dirname(databasePath)
  const root = join(store, ROOT_NAME)
  const course = join(root, courseId)
  const originalDirectories = captureDirectoryChain(store, [root, course])
  const fileId = randomUUID()
  const temporary = join(course, `${fileId}${TEMPORARY_SUFFIX}`)
  const relativePath = `${fileId}${FINAL_SUFFIX}`
  const ownTemporary = (expected: BigIntStats) => {
    if (!originalDirectories()) return undefined
    const current = identityAt(temporary)
    return current?.isFile() && sameIdentity(expected, current) ? current : undefined
  }
  const assertWritable = (expected: BigIntStats) => {
    if (ownTemporary(expected)?.nlink !== 1n) throw new Error('Temporary course file changed')
  }
  return {
    fileId,
    relativePath,
    openTemporary() {
      if (!originalDirectories()) throw new Error('Course storage directory changed')
      return open(temporary, 'wx+', 0o600)
    },
    assertWritable,
    publish(expected: BigIntStats) {
      assertWritable(expected)
      // Link publishes the complete inode without overwriting even a colliding destination.
      linkSync(temporary, join(course, relativePath))
    },
    removeTemporary(expected: BigIntStats) {
      if (ownTemporary(expected)) unlinkSync(temporary)
    },
  }
}
