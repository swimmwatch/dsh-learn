import { classifyRecord } from '../../storage/record-envelope.ts'
import { profileKey } from '../../storage/record-formats.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { draftExplanationLanguageOverride } from '../model/learner-preferences.ts'
import { learnerProfileContract } from './course-agent-records.ts'
import { bindLearnerContext } from './learner-context-record.ts'

/**
 * Reduce learner records to readiness facts before they leave Authoring. A damaged or newer
 * course profile cannot establish that the draft allows a shared language.
 * @param profiles The current opening's addressed learner profiles.
 * @param profiles.get Reads the raw slot at the admitted course address.
 * @param context The same opening's shared learner context table, never cached across reads.
 * @param report Metadata-only diagnostics for unreadable shared context.
 * @returns A synchronous read for an admitted draft with no learner values in the result.
 */
export function bindDraftLearnerFacts(
  profiles: { get(key: string): unknown },
  context: Parameters<typeof bindLearnerContext>[0],
  report: RecordDiagnosticSink,
) {
  const readSharedExplanationLanguage = () => {
    const shared = bindLearnerContext(context, report).read(profileKey)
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
