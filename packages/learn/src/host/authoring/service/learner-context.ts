import { RECORD_READ_REASON, type RecordReadReason } from '../../../shared/course-read-errors.ts'
import { CONTEXT_FACT_KEYS, type UndatedContextFact } from '../../../shared/learner-facts.ts'
import {
  displacedFact,
  type LearnerBaseline,
  type LearnerConflict,
  sameFactValue,
  sharedFactValue,
} from '../model/learner-fact-conflicts.ts'
import type {
  DatedContextFact as ContextFact,
  SavedCoursePreferences,
} from '../model/learner-preferences.ts'

type LearnerContextRecord = { facts: ContextFact[]; updatedAt: string }
export type SharedFactAction =
  { action: 'set'; value: UndatedContextFact } | { action: 'erase'; key: ContextFact['key'] }

type Unreadable = { kind: 'unreadable'; reason: RecordReadReason }
type StoredContext =
  { kind: 'readable'; data: LearnerContextRecord } | { kind: 'missing' } | Unreadable
interface LearnerContextRecords {
  read(): StoredContext
  write(
    data: LearnerContextRecord,
    options: { signal: AbortSignal; replaceDamagedAt?: string },
  ): Promise<
    { kind: 'confirmed' } | { kind: 'cancelled' } | { kind: 'refused'; reason: RecordReadReason }
  >
}
type WithinProfile = <T>(
  work: (active: AbortSignal) => Promise<T>,
  signal: AbortSignal,
) => Promise<T | undefined>
type SavedPreference = { title: string; preferences: SavedCoursePreferences }
export type PreferencesAfterAck = { courseId: string; preferences: SavedCoursePreferences }
type Preflight = (context: readonly UndatedContextFact[]) => PreferencesAfterAck | undefined

const view = (
  context: ContextFact[],
  erasedStillUsedIn: string[] = [],
  conflicts?: LearnerConflict[],
) => ({
  kind: 'view' as const,
  view: {
    context,
    profile: null,
    preferences: null,
    ownPreferences: null,
    erasedStillUsedIn,
    ...(conflicts?.length ? { conflicts } : {}),
  },
})
const cancelled = { kind: 'ABORTED' } as const
const foldTag = (tag: string) => tag.toLowerCase()
const intersects = (left: readonly string[], right: readonly string[]) =>
  left.some((value) => right.includes(value))

/**
 * Match any retained value in the same preference, not apparent matches in other course text.
 * @param fact The previous shared fact, never a guess based on a missing or damaged record.
 * @returns A matcher only for facts that can be retained as course preferences.
 */
function savedPreferenceMatch(
  fact: ContextFact,
): ((saved: SavedCoursePreferences) => boolean) | undefined {
  switch (fact.key) {
    case 'explanation-language':
      return (saved) =>
        saved.language !== null && foldTag(saved.language) === foldTag(fact.language)
    case 'explanation-detail':
      return (saved) => saved.detail === fact.text
    case 'example-context':
      return (saved) => saved.exampleContext === fact.text
    case 'reading-languages':
      return (saved) =>
        intersects(saved.readingLanguages?.map(foldTag) ?? [], fact.languages.map(foldTag))
    case 'format-limits':
      return ({ formatLimits }) => {
        if (!formatLimits) return false
        return (
          intersects(formatLimits.impossible, fact.limits.impossible) ||
          intersects(formatLimits.inconvenient, fact.limits.inconvenient)
        )
      }
    default:
      return undefined
  }
}

/**
 * Compute the delta from readable facts only. Omitted keys and equal values retain their old date.
 * @param facts The acknowledged context, or an empty starting point after explicit replacement.
 * @param actions Unique, validated actions from the whole-request decoder.
 * @returns Only actual changes; erased values are available for the saved-preference check.
 */
function contextChanges(facts: ContextFact[], actions: readonly SharedFactAction[]) {
  const values = new Map(facts.map((fact) => [fact.key, fact]))
  const erased: ContextFact[] = []
  const sets: UndatedContextFact[] = []
  for (const action of actions) {
    if (action.action === 'erase') {
      const previous = values.get(action.key)
      if (previous) {
        erased.push(previous)
        values.delete(action.key)
      }
      continue
    }
    const { value } = action
    const previous = values.get(value.key)
    if (previous) {
      const equal = sameFactValue(value.key, sharedFactValue(previous), sharedFactValue(value))
      if (equal) continue
    }
    sets.push(value)
  }
  return { values, erased, sets }
}

function sharedConflicts(
  baseline: readonly LearnerBaseline[],
  facts: ContextFact[],
  proposed: ReadonlyMap<string, UndatedContextFact>,
) {
  const before = new Map<string, UndatedContextFact>(facts.map((fact) => [fact.key, fact]))
  return baseline.flatMap((entry) => {
    if (entry.scope !== 'shared') return []
    const previous = sharedFactValue(before.get(entry.field))
    const desired = sharedFactValue(proposed.get(entry.field))
    const conflict = displacedFact(entry, previous, desired)
    return conflict ? [conflict] : []
  })
}

/**
 * Own only profile-wide facts. The course port supplies saved preferences for the erase report;
 * it has no mutation, learner-profile body or diagnostic access.
 * @param records The canonical singleton port of the same admitted native opening.
 * @param withinProfile The existing profile ordering, including cancellation.
 * @param readSavedPreferences Capture readable saved preferences, never live draft fallbacks.
 * @param now Supply a timestamp only when this operation will change the record.
 * @returns Dated shared readback and acknowledgement-aware writes.
 */
export function createLearnerContext(
  records: LearnerContextRecords,
  withinProfile: WithinProfile,
  readSavedPreferences: (addressed?: PreferencesAfterAck) => readonly SavedPreference[],
  now = () => new Date().toISOString(),
) {
  function erasedUses(erased: ContextFact[], addressed?: PreferencesAfterAck): string[] {
    const matches = erased.map(savedPreferenceMatch).filter((match) => match !== undefined)
    if (!matches.length) return []
    const courses = readSavedPreferences(addressed)
    return courses
      .filter(({ preferences }) => matches.some((match) => match(preferences)))
      .map(({ title }) => title)
  }

  /**
   * Capture any remaining uses before the write; return no success until the storage port acks.
   * @param facts The previous readable facts, or none for a separately admitted replacement.
   * @param actions The validated shared changes, prepared before admission.
   * @param signal The active profile scope's signal.
   * @param repairing Whether the whole request explicitly replaces the damaged singleton.
   * @param baseline The calling chat's field observations, if supplied.
   * @param preflight Validate and admit the addressed edit against the proposed shared context.
   * @returns The profile-only view or a refusal that does not expose preserved data.
   */
  async function commit(
    facts: ContextFact[],
    actions: readonly SharedFactAction[],
    signal: AbortSignal,
    repairing: boolean,
    baseline: readonly LearnerBaseline[],
    preflight?: Preflight,
  ) {
    const { values, erased, sets } = contextChanges(facts, actions)
    // Validate fallbacks against the same snapshot this request will confirm, before any put.
    const proposed = new Map<ContextFact['key'], UndatedContextFact>(values)
    for (const value of sets) proposed.set(value.key, value)
    const addressed = preflight?.([...proposed.values()])
    const changed = erased.length > 0 || sets.length > 0
    if (!repairing && !changed) return view(facts)

    const erasedStillUsedIn = erasedUses(erased, addressed)
    const conflicts = sharedConflicts(baseline, facts, proposed)
    const updatedAt = now()
    for (const value of sets) values.set(value.key, { ...value, updatedAt })
    const context = [...values.values()]
    const options = repairing ? { signal, replaceDamagedAt: updatedAt } : { signal }
    const result = await records.write({ facts: context, updatedAt }, options)
    if (result.kind === 'refused') return { kind: 'unreadable', reason: result.reason } as const
    if (result.kind === 'cancelled') return cancelled
    return view(context, erasedStillUsedIn, conflicts)
  }

  async function save(
    actions: readonly SharedFactAction[],
    signal: AbortSignal,
    baseline: readonly LearnerBaseline[],
    preflight?: Preflight,
  ) {
    const previous = records.read()
    if (previous.kind === 'unreadable') {
      // Require a decision for every unique key; neither omission nor damaged bytes fill gaps.
      if (previous.reason === RECORD_READ_REASON.newer) return previous
      if (actions.length !== CONTEXT_FACT_KEYS.length || baseline.length) return previous
      return commit([], actions, signal, true, baseline, preflight)
    }
    return commit(
      previous.kind === 'readable' ? previous.data.facts : [],
      actions,
      signal,
      false,
      baseline,
      preflight,
    )
  }

  return {
    read() {
      const current = records.read()
      if (current.kind === 'unreadable') return current
      return view(current.kind === 'readable' ? current.data.facts : [])
    },
    async write(
      actions: readonly SharedFactAction[],
      signal: AbortSignal,
      checkAdmission?: () => void,
      preflight?: Preflight,
      baseline: readonly LearnerBaseline[] = [],
    ) {
      return (
        (await withinProfile((active) => {
          // Identity can change while queued, independently of cancellation.
          checkAdmission?.()
          return save(actions, active, baseline, preflight)
        }, signal)) ?? cancelled
      )
    },
  }
}
