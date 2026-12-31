import {
  type CourseToolAnswers,
  CourseToolError,
  type MaterialAnswerAddress,
} from '../../library/index.ts'
import type { MaterialTextCaller } from './material-recipient.ts'

/**
 * Replay an admitted chat's material snapshot only while its exact stored result is readable.
 * @param answers The existing answer owner shared with the initial page and course handlers.
 * @param requireReplayAuthority The native opening fence for the address retained by the cursor.
 * @returns The handler for a material cursor, never a fallback to course continuation.
 */
export function bindMaterialContinuation(
  answers: Pick<CourseToolAnswers, 'materialMore'>,
  requireReplayAuthority: (address: MaterialAnswerAddress) => void,
) {
  return (cursor: string, caller: MaterialTextCaller) => {
    caller.signal.throwIfAborted()
    return answers.materialMore(caller.conversation, cursor, (address) => {
      try {
        requireReplayAuthority(address)
      } catch {
        throw new CourseToolError({ kind: 'storage-unavailable', reason: 'read-failed' })
      } finally {
        // Cancellation during the fence wins over both a late frame and a sanitized failure.
        caller.signal.throwIfAborted()
      }
    })
  }
}
