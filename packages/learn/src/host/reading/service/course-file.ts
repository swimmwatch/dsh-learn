import { type CourseFileAccess, isBrowserCourseFile } from '../model/file-link.ts'

/**
 * @param access The ready binding for one profile opening or its typed storage refusal.
 * @param courseId The canonical identifier from the caller.
 * @param fileId The canonical file identifier.
 * @returns One admitted candidate, or the first product refusal.
 */
export function selectCourseFile(access: CourseFileAccess, courseId: string, fileId: string) {
  if (access.kind !== 'ready') return access
  const course = access.readCourse(courseId)
  if (course.kind !== 'active') return course
  const file = course.file(fileId)
  if (!file || file.courseId !== courseId || file.fileId !== fileId || !isBrowserCourseFile(file))
    return { kind: 'file-not-found' } as const
  if (file.role !== 'icon') {
    const diagnostic = course.diagnostic()
    if (typeof diagnostic !== 'boolean')
      return { kind: 'course-unreadable', reason: diagnostic } as const
    if (diagnostic) return { kind: 'diagnostic-required' } as const
  }
  return { kind: 'file', file } as const
}
