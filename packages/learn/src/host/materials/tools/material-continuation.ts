import { type CourseToolAnswers, CourseToolError } from '../../library/index.ts'
import type { MaterialTextCaller } from './material-recipient.ts'

/**
 * Replay an admitted chat's material snapshot only while its owning course is settled.
 * @param answers The existing answer owner shared with the initial page and course handlers.
 * @param requireTranscriptSettled The native opening fence for the stored course, not a cursor argument.
 * @returns The handler for a material cursor, never a fallback to course continuation.
 */
export function bindMaterialContinuation(
  answers: Pick<CourseToolAnswers, 'materialMore'>,
  requireTranscriptSettled: (courseId: string) => void,
) {
  return (cursor: string, caller: MaterialTextCaller) => {
    caller.signal.throwIfAborted()
    return answers.materialMore(caller.conversation, cursor, (courseId) => {
      try {
        requireTranscriptSettled(courseId)
      } catch {
        throw new CourseToolError({ kind: 'storage-unavailable', reason: 'read-failed' })
      } finally {
        // Cancellation at settlement wins over both a late frame and a sanitized failure.
        caller.signal.throwIfAborted()
      }
    })
  }
}
