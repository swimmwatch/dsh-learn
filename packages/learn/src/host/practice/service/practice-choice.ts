import { RECORD_READ_REASON, type RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { PracticeChoice } from '../../../shared/practice-choice.ts'

type ChoiceRecord = { choice: PracticeChoice; updatedAt: string }
type Unreadable = { kind: 'unreadable'; reason: RecordReadReason }
type StoredChoice = { kind: 'readable'; data: ChoiceRecord } | { kind: 'missing' } | Unreadable

interface PracticeChoiceRecords {
  read(): StoredChoice
  write(
    value: ChoiceRecord,
    options: { signal: AbortSignal; replaceDamagedAt?: string },
  ): Promise<
    { kind: 'confirmed' } | { kind: 'cancelled' } | { kind: 'refused'; reason: RecordReadReason }
  >
}

type WithinProfile = <T>(
  work: (signal: AbortSignal) => Promise<T>,
  signal: AbortSignal,
) => Promise<T | undefined>

const practiceView = (choice?: PracticeChoice) =>
  ({
    kind: 'view',
    view: {
      choice: choice ?? 'unanswered',
      asked: choice !== undefined,
      environment: 'not-installed',
      reason: null,
      pendingChange: null,
      languages: [],
      availableLanguages: [],
      affected: [],
    },
  }) as const

/**
 * Decide against acknowledged data under profile ordering. Publish only after that scope ends;
 * a turn cancelled after confirmation cannot suppress the invalidation or undo the save.
 * @param records The admitted practice singleton, with preservation and native acknowledgement.
 * @param withinProfile The existing profile write ordering for this store opening.
 * @param changed Invalidate practice after a newly confirmed explicit choice.
 * @param now Supply the date only for a new record or an actual change.
 * @returns Practice operations with no access to the execution environment.
 */
export function createPracticeChoice(
  records: PracticeChoiceRecords,
  withinProfile: WithinProfile,
  changed: () => void,
  now = () => new Date().toISOString(),
) {
  const cancelled = { kind: 'ABORTED' } as const

  /**
   * Never treat an unreadable slot as absence. Only an explicit yes/no can authorize replacing it.
   * @param choice The learner's explicit reply or the marker for a question that went unanswered.
   * @param signal The active profile write scope's lifetime.
   * @returns The result from this scope and whether a change is ready to publish.
   */
  async function save(choice: PracticeChoice, signal: AbortSignal) {
    const previous = records.read()
    const explicit = choice !== 'unanswered'
    if (
      previous.kind === 'unreadable' &&
      (!explicit || previous.reason === RECORD_READ_REASON.newer)
    )
      return { result: previous, notify: false }
    if (previous.kind === 'readable' && (!explicit || previous.data.choice === choice))
      return { result: practiceView(previous.data.choice), notify: false }

    const updatedAt = now()
    const options =
      previous.kind === 'unreadable' ? { signal, replaceDamagedAt: updatedAt } : { signal }
    const result = await records.write({ choice, updatedAt }, options)
    if (result.kind === 'refused')
      return { result: { kind: 'unreadable', reason: result.reason } as const, notify: false }
    if (result.kind === 'cancelled') return { result: cancelled, notify: false }
    return { result: practiceView(choice), notify: explicit }
  }

  return {
    read() {
      const state = records.read()
      if (state.kind === 'unreadable') return state
      return state.kind === 'missing' ? practiceView() : practiceView(state.data.choice)
    },
    async write(choice: PracticeChoice, signal: AbortSignal) {
      const saved = await withinProfile((active) => save(choice, active), signal)
      if (saved === undefined) return cancelled
      if (saved.notify) {
        try {
          changed()
        } catch {
          // A failed observer cannot turn a confirmed save into a failed tool operation.
        }
      }
      return saved.result
    },
  }
}
