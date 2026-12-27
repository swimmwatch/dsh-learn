import type { FileLink } from 'dsh-learn/types'

import { courseFilePath } from '../../shared/course-file-address.ts'

const issuedIdShape = /^[\da-f-]{36}$/

/**
 * @param file - The file link from the structured read model, not course-authored text.
 * @param courseId - The address of the shown step.
 * @returns The issued same-course path unchanged, or no navigation target.
 */
export function stepFileUrl(file: FileLink, courseId: string) {
  if (!issuedIdShape.test(courseId) || !issuedIdShape.test(file.fileId)) return undefined
  return file.url === courseFilePath(courseId, file.fileId) ? file.url : undefined
}
