import { join } from 'node:path'

import { courseFileError } from './course-file-errors.ts'
import { finalCourseFileName, ROOT_NAME, temporaryCourseFileName } from './course-file-names.ts'
import {
  type FinalPlacement,
  isCourseFilePairAt,
  isPlacementFrom,
} from './course-file-placement.ts'
import {
  captureDirectory,
  identityAt,
  type OwnedDirectory,
  sameIdentity,
} from './owned-directory-chain.ts'
import { recordId } from './record-formats.ts'

function fileIdentity(path: string, id: string, sibling: string) {
  const current = identityAt(path)
  if (!current) throw courseFileError(id, 'missing')
  if (!current.isFile()) throw courseFileError(id, 'unreadable')
  if (current.nlink !== 1n && !isCourseFilePairAt(current, sibling))
    throw courseFileError(id, 'unreadable')
  return current
}

/**
 * @param store Directory proof from the selected profile's held store lock.
 * @param courseId The course authorized by the caller.
 * @param file A placement bound to the profile that supplied it.
 * @param staged Select the temporary name only for verified cleanup resumption.
 * @returns The generated path and an identity check for use at the operation boundary.
 */
export function ownedCourseFile(
  store: OwnedDirectory,
  courseId: string,
  file: FinalPlacement,
  staged = false,
) {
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
  const temporary = temporaryCourseFileName(fileId)
  const [selected, other] = staged ? [temporary, name] : [name, temporary]
  const path = join(course.path, selected)
  const sibling = join(course.path, other)
  const initial = fileIdentity(path, fileId, sibling)
  return {
    path,
    verify(expected: typeof initial) {
      store.verify()
      course.verify()
      const current = fileIdentity(path, fileId, sibling)
      if (!sameIdentity(initial, current) || !sameIdentity(expected, current))
        throw courseFileError(fileId, 'altered')
      return current
    },
  }
}
