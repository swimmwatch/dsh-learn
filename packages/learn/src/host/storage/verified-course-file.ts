import { join } from 'node:path'

import { type FinalPlacement, isPlacementFrom } from './course-file-placement.ts'
import { finalCourseFileName, ROOT_NAME } from './owned-course-path.ts'
import {
  captureDirectory,
  identityAt,
  type OwnedDirectory,
  sameIdentity,
} from './owned-directory-chain.ts'
import { recordId } from './record-formats.ts'
import { StoreError } from './store-error.ts'

type FileFailure = 'missing' | 'altered' | 'unreadable'

export const courseFileError = (id: string, reason: FileFailure) =>
  new StoreError(
    { kind: 'content-unavailable', entity: 'file', id, reason },
    'Course file unavailable',
  )

export const fileAccessError = (id: string, error: unknown) => {
  if (error instanceof StoreError) return error
  const missing = error instanceof Error && 'code' in error && error.code === 'ENOENT'
  return courseFileError(id, missing ? 'missing' : 'unreadable')
}

function fileIdentity(path: string, id: string) {
  const current = identityAt(path)
  if (!current) throw courseFileError(id, 'missing')
  if (!current.isFile() || current.nlink !== 1n) throw courseFileError(id, 'unreadable')
  return current
}

/**
 * @param store Directory proof from the selected profile's held store lock.
 * @param courseId The course authorized by the caller.
 * @param file A placement bound to the profile that supplied it.
 * @returns The generated path and an identity check for use at the operation boundary.
 */
export function ownedFinalFile(store: OwnedDirectory, courseId: string, file: FinalPlacement) {
  const { fileId, relativePath } = file
  const name = finalCourseFileName(fileId)
  const validIds = [courseId, fileId].every((id) => recordId.safeParse(id).success)
  const owned = isPlacementFrom(file, store) && file.courseId === courseId
  if (!owned || !validIds || relativePath !== name) throw courseFileError(fileId, 'unreadable')
  store.verify()
  const root = join(store.path, ROOT_NAME)
  const directory = join(root, courseId)
  for (const path of [root, directory]) {
    const identity = identityAt(path)
    if (!identity) throw courseFileError(fileId, 'missing')
    if (!identity.isDirectory()) throw courseFileError(fileId, 'unreadable')
  }
  const course = captureDirectory(directory)
  const path = join(course.path, name)
  const initial = fileIdentity(path, fileId)
  return {
    path,
    verify(expected: typeof initial) {
      store.verify()
      course.verify()
      const current = fileIdentity(path, fileId)
      if (!sameIdentity(initial, current) || !sameIdentity(expected, current))
        throw courseFileError(fileId, 'altered')
      return current
    },
  }
}
