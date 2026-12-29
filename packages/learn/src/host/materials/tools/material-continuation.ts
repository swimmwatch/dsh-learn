import { type CourseToolAnswers, CourseToolError } from '../../library/index.ts'
import {
  materialReleaseRefusal,
  type MaterialTextCaller,
  type ObserveMaterialEvidence,
} from './material-recipient.ts'

/**
 * Bind the unregistered material `more` adapter. Missing native evidence always refuses replay.
 * @param answers The existing answer owner shared with the initial page and course handlers.
 * @param evidence The trusted native proof lookup for the current tool invocation, if available.
 * @param requireTranscriptSettled The native opening fence for the stored course, not a cursor argument.
 * @returns The handler for a material cursor, never a fallback to course continuation.
 */
export function bindMaterialContinuation<C extends MaterialTextCaller>(
  answers: Pick<CourseToolAnswers, 'materialMore'>,
  evidence?: ObserveMaterialEvidence<C>,
  requireTranscriptSettled?: (courseId: string) => void,
) {
  return (cursor: string, caller: C) =>
    answers.materialMore(caller.conversation, cursor, ({ courseId, data }) => {
      const refusal = materialReleaseRefusal(caller, evidence, () => data)
      if (refusal) return refusal
      try {
        requireTranscriptSettled?.(courseId)
        return null
      } catch {
        return new CourseToolError({ kind: 'storage-unavailable', reason: 'read-failed' })
      }
    })
}
