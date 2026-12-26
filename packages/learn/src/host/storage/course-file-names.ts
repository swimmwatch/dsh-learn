import { recordId } from './record-formats.ts'

export const ROOT_NAME = 'course-files'
const TEMPORARY_SUFFIX = '.tmp'
const FINAL_SUFFIX = '.blob'
const CLEANUP_SUFFIX = '.cleanup'

const idFromName = (name: string, suffix: string) =>
  name.endsWith(suffix) ? recordId.safeParse(name.slice(0, -suffix.length)).data : undefined

export const finalCourseFileName = (id: string) => `${id}${FINAL_SUFFIX}`
export const temporaryCourseFileName = (id: string) => `${id}${TEMPORARY_SUFFIX}`
export const temporaryCourseFileId = (name: string) => idFromName(name, TEMPORARY_SUFFIX)
export const courseCleanupName = (id: string) => `${id}${CLEANUP_SUFFIX}`
export const courseCleanupId = (name: string) => idFromName(name, CLEANUP_SUFFIX)
export const COURSE_FILE_PLACEMENTS = [
  `${ROOT_NAME}/<course-id>/<file-id>${TEMPORARY_SUFFIX}`,
  `${ROOT_NAME}/<course-id>/<file-id>${FINAL_SUFFIX}`,
  `${ROOT_NAME}/<course-id>/<file-id>${CLEANUP_SUFFIX}`,
] as const
