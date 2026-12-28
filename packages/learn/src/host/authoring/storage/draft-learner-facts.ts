import { classifyRecord } from '../../storage/record-envelope.ts'
import { draftExplanationLanguageOverride } from '../model/learner-preferences.ts'
import { learnerProfileContract } from './course-agent-records.ts'
import type { bindLearnerContext } from './learner-context-record.ts'

/**
 * Reduce learner records to readiness facts before they leave Authoring. A damaged or newer
 * course profile cannot establish that the draft allows a shared language.
 * @param profiles The current opening's addressed learner profiles.
 * @param profiles.get Reads the raw slot at the admitted course address.
 * @param readContext The same opening's canonical acknowledgement-aware shared-context getter.
 * @returns A synchronous read for an admitted draft with no learner values in the result.
 */
export function bindDraftLearnerFacts(
  profiles: { get(key: string): unknown },
  readContext: ReturnType<typeof bindLearnerContext>['read'],
) {
  const readSharedExplanationLanguage = () => {
    const shared = readContext()
    if (shared.kind !== 'readable') return null
    return shared.data.facts.find((fact) => fact.key === 'explanation-language')?.language ?? null
  }

  return (courseId: string) => {
    const raw = profiles.get(courseId)
    const row =
      raw === undefined ? undefined : classifyRecord(courseId, raw, learnerProfileContract)
    if (row?.kind === 'unreadable') return { kind: 'unreadable', problem: row.problem } as const
    const profile = row?.data
    const hasGoalAndScope = [profile?.goal, profile?.scope].every((text) => Boolean(text?.trim()))
    const override = draftExplanationLanguageOverride(profile)
    const language = override === undefined ? readSharedExplanationLanguage() : override
    return {
      kind: 'facts',
      hasGoalAndScope,
      hasExplanationLanguage: language !== null,
    } as const
  }
}
