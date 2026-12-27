import type { FileLink } from 'dsh-learn/types'

const courseFilePath = /^\/dsh-learn\/files\/([\da-f-]{36})\/([\da-f-]{36})$/

/**
 * @param file - The file link from the structured read model, not course-authored text.
 * @param courseId - The address of the shown step.
 * @returns The issued same-course path unchanged, or no navigation target.
 */
export function stepFileUrl(file: FileLink, courseId: string) {
  const path = courseFilePath.exec(file.url)
  return path?.[1] === courseId && path[2] === file.fileId ? file.url : undefined
}
