import { randomUUID } from 'node:crypto'
import { type BigIntStats, close, linkSync, openSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'

import { finalCourseFileName, ROOT_NAME, temporaryCourseFileName } from './course-file-names.ts'
import { retireCourseFilePair } from './course-file-placement.ts'
import {
  identityAt,
  ownedChild,
  type OwnedDirectory,
  sameIdentity,
} from './owned-directory-chain.ts'
import { recordId } from './record-formats.ts'

export const closeFile = promisify(close)
export class HardLinkUnsupported extends Error {}

/**
 * @param store The retained directory proof from the held profile gate.
 * @param courseId The owning course UUID, never a path.
 * @returns Generated paths and operations scoped to the unchanged directories and temporary inode.
 */
export function ownedCoursePath(store: OwnedDirectory, courseId: string) {
  if (!recordId.safeParse(courseId).success) throw new Error('Invalid owned course placement')
  const root = ownedChild(store, ROOT_NAME)
  const course = ownedChild(root, courseId)
  const fileId = randomUUID()
  const temporary = join(course.path, temporaryCourseFileName(fileId))
  const relativePath = finalCourseFileName(fileId)
  const final = join(course.path, relativePath)
  const ownTemporary = (expected: BigIntStats) => {
    course.verify()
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
      course.verify()
      // Do not yield between validating the path and creating the exclusive file.
      return openSync(temporary, 'wx+', 0o600)
    },
    assertWritable,
    publish(expected: BigIntStats) {
      assertWritable(expected)
      // Link publishes the complete inode without overwriting even a colliding destination.
      try {
        linkSync(temporary, final)
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ENOTSUP')
          throw new HardLinkUnsupported()
        throw error
      }
      return () => {
        retireCourseFilePair(course, temporary, final, expected)
      }
    },
    removeTemporary(expected: BigIntStats) {
      if (ownTemporary(expected)) unlinkSync(temporary)
    },
  }
}
