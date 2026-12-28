import type { CourseToolAnswers } from '../../library/index.ts'
import {
  materialReleaseRefusal,
  type MaterialTextCaller,
  type ObserveMaterialEvidence,
} from './material-recipient.ts'

/**
 * Bind the unregistered material `more` adapter. Missing native evidence always refuses replay.
 * @param answers The existing answer owner shared with the initial page and course handlers.
 * @param evidence The trusted native proof lookup for the current tool invocation, if available.
 * @returns The handler for a material cursor, never a fallback to course continuation.
 */
export function bindMaterialContinuation<C extends MaterialTextCaller>(
  answers: Pick<CourseToolAnswers, 'materialMore'>,
  evidence?: ObserveMaterialEvidence<C>,
) {
  return (cursor: string, caller: C) =>
    answers.materialMore(caller.conversation, cursor, (data) =>
      materialReleaseRefusal(caller, evidence, () => data),
    )
}
