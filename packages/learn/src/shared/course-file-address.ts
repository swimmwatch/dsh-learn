export const COURSE_FILE_PREFIX = '/dsh-learn/files'

/**
 * @param courseId - Addressed course identity.
 * @param fileId - Addressed file identity.
 * @returns The issued path format, independent of validation and download policy.
 */
export function courseFilePath(courseId: string, fileId: string): string {
  return `${COURSE_FILE_PREFIX}/${courseId}/${fileId}`
}
