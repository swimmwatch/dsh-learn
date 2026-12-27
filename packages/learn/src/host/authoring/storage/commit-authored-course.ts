import { coursePreferences, courseRecordContract } from '../../library/index.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { authoredAuthority, type VerifiedPublication } from './authored-course-authority.ts'
import { courseChangeKey, courseChangesTable } from './course-change-key.ts'
import { courseChangeContract } from './course-rename-records.ts'

/**
 * @param current Authority inputs captured before staging any dependents.
 * @returns The validation callback for prepared publication data.
 */
export function verifyAuthoredAuthority(current: Omit<VerifiedPublication, 'prepared'>) {
  return (prepared: VerifiedPublication['prepared']) => {
    const { courseId, preferences } = current.input
    const basis: unknown = current.input.basis
    const { change, course } = authoredAuthority({ ...current, prepared })
    const validPreferences = () => {
      const parsed = coursePreferences.safeParse(preferences)
      return parsed.success
    }
    const parsePreparedChange = () =>
      courseChangeContract.parse(courseChangeKey.make(courseId, change.changeNumber), change)
    if (
      typeof basis !== 'object' ||
      basis === null ||
      !('kind' in basis) ||
      basis.kind !== 'confirmation' ||
      !validPreferences() ||
      !parsePreparedChange() ||
      !courseRecordContract.parse(courseId, course)
    )
      throw new TypeError('Invalid authored course authority')
  }
}

/**
 * @param writer The guarded writer for this store opening.
 * @returns The native port for committing verified authored content in the active course scope.
 */
export function createCommitAuthoredCourse(writer: ReturnType<typeof createRecordWriter>) {
  return async (verified: VerifiedPublication, signal: AbortSignal) => {
    const { courseId } = verified.input
    const { change, course } = authoredAuthority(verified)
    const acknowledged = await writer.write({
      table: courseChangesTable,
      key: courseChangeKey.make(courseId, change.changeNumber),
      courseId,
      contract: courseChangeContract,
      value: { v: courseChangeContract.version, owner: courseId, data: change },
      signal,
    })
    if (!acknowledged) return false
    return writer.write({
      table: 'courses',
      key: courseId,
      courseId,
      contract: courseRecordContract,
      value: { v: courseRecordContract.version, owner: courseId, data: course },
      signal,
    })
  }
}
