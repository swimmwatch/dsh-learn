import { join } from 'node:path'

import { courseFileError } from './course-file-errors.ts'
import { type FinalPlacement, isCourseFilePair, isPlacementFrom } from './course-file-placement.ts'
import { finalCourseFileName, ROOT_NAME, temporaryCourseFileName } from './owned-course-path.ts'
import {
  captureDirectory,
  identityAt,
  type OwnedDirectory,
  sameIdentity,
} from './owned-directory-chain.ts'
import { recordId } from './record-formats.ts'

function fileIdentity(path: string, id: string, temporary: string) {
  const current = identityAt(path)
  if (!current) throw courseFileError(id, 'missing')
  if (
    !current.isFile() ||
    (current.nlink !== 1n && !isCourseFilePair(current, identityAt(temporary)))
  )
    throw courseFileError(id, 'unreadable')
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
  const temporary = join(course.path, temporaryCourseFileName(fileId))
  const initial = fileIdentity(path, fileId, temporary)
  return {
    path,
    verify(expected: typeof initial) {
      store.verify()
      course.verify()
      const current = fileIdentity(path, fileId, temporary)
      if (!sameIdentity(initial, current) || !sameIdentity(expected, current))
        throw courseFileError(fileId, 'altered')
      return current
    },
  }
}
