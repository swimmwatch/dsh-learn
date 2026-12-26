import { nativeDomain } from '../../storage/native-domain.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'

export const courseChangesTable = 'course_changes' as const

export const courseChangeKey = {
  make: (courseId: string, number: number) => `${courseId}/${String(number)}`,
  owner: (key: string) =>
    isNativeRowKey(nativeDomain.tables, courseChangesTable, key) ? key.split('/', 1)[0] : undefined,
  // Only for keys in a classified course scope, after owner validation.
  number: (key: string) => Number(key.split('/')[1]),
}
