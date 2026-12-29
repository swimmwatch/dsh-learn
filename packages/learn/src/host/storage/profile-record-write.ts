import { RECORD_READ_REASON, type RecordReadReason } from '../../shared/course-read-errors.ts'
import type { createGenerationFence } from './generation-fence.ts'
import { nativeDomain } from './native-domain.ts'
import {
  parseLearnerContextRecord,
  parsePracticeChoiceRecord,
  parseProcessingEnvironmentRecord,
} from './profile-record-shapes.ts'
import { classifyRecord, type RecordContract } from './record-envelope.ts'
import {
  isProfileRecordTable,
  isReplaceableProfileTable,
  profileKey,
  profileRecordOwnership,
  profileRecordProblem,
  type profileRecordTables,
  type replaceableProfileTables,
} from './record-formats.ts'
import { recordReadReason } from './record-read-errors.ts'
import type { RecordDiagnostic, RecordDiagnosticSink } from './record-reader.ts'
import { preservation } from './set-aside-record.ts'
import { storageUnavailable } from './store-error.ts'
import { isUnknownWriteFailure, putConfirmed, readConfirmed } from './store-write-errors.ts'

type ProfileTable = (typeof profileRecordTables)[number]
type ProfileData = {
  learner_context: NonNullable<ReturnType<typeof parseLearnerContextRecord>>
  practice_choice: NonNullable<ReturnType<typeof parsePracticeChoiceRecord>>
  processing_environment: NonNullable<ReturnType<typeof parseProcessingEnvironmentRecord>>
}
const canonicalParsers: { [T in ProfileTable]: RecordContract<ProfileData[T]>['parse'] } = {
  learner_context: parseLearnerContextRecord,
  practice_choice: parsePracticeChoiceRecord,
  processing_environment: parseProcessingEnvironmentRecord,
}
type Rows = {
  entries(): Iterable<[string, unknown]>
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
}
export type ProfileRecordStore<T extends ProfileTable = (typeof replaceableProfileTables)[number]> =
  {
    table(table: T | 'set_aside_records'): Rows
  }
type ProfileOpening = {
  writes: Map<ProfileTable, 'preparing' | 'deciding'>
  uncertain: Set<ProfileTable>
}
const openings = new WeakMap<object, ProfileOpening>()

function profileOpening(store: object): ProfileOpening {
  const existing = openings.get(store)
  if (existing) return existing
  // Rebinding a repository is not an authoritative reopen of the native domain.
  const opening: ProfileOpening = { writes: new Map(), uncertain: new Set() }
  openings.set(store, opening)
  return opening
}

const unavailableOpening = () => storageUnavailable('read-failed', 'Хранилище недоступно.')

type ProfileRead<T> =
  | { kind: 'missing' }
  | { kind: 'readable'; data: T }
  | { kind: 'unreadable'; reason: RecordReadReason }

type WriteOptions = { signal: AbortSignal; replaceDamagedAt?: string }

/**
 * An empty canonical key is not absence if the table has any misaddressed entry.
 * @param rows The occupied singleton slots in this opening.
 * @param contract The exact address, ownership and current table shape.
 * @returns Classified data and, only for proved damage, the private preservation source.
 */
function inspectSlot<T>(
  rows: Rows,
  contract: RecordContract<T>,
): {
  state: ProfileRead<T>
  diagnostic?: Pick<RecordDiagnostic, 'key' | 'problem'>
  preservable?: { raw: unknown }
} {
  const [slot, extra] = readConfirmed(() => [...rows.entries()])
  if (!slot) return { state: { kind: 'missing' } }
  const [key, raw] = slot
  if (extra || key !== profileKey)
    return {
      state: { kind: 'unreadable', reason: RECORD_READ_REASON.damaged },
      diagnostic: { key: '[invalid-key]', problem: 'damaged' },
    }
  const previous = classifyRecord(key, raw, contract)
  if (previous.kind === 'readable') return { state: { kind: 'readable', data: previous.data } }
  // A declared newer version is protected even when the rest of the envelope is malformed.
  const reason =
    profileRecordProblem(key, raw, contract.version) ?? recordReadReason(previous.problem)
  const state = { kind: 'unreadable', reason } as const
  const problem = reason === RECORD_READ_REASON.newer ? 'newer-version' : 'damaged'
  const diagnostic = { key: profileKey, problem } as const
  if (reason === RECORD_READ_REASON.damaged && previous.owner === '')
    return { state, diagnostic, preservable: { raw } }
  return { state, diagnostic }
}

/**
 * Resolve both classification and replacement from the native table identity. A feature owns
 * authorization, but neither a feature nor a dynamic caller can supply the persisted shape.
 * @param store The opened native domain providing the singleton and preservation tables.
 * @param fence The established generation of this opening.
 * @param table The profile singleton table, not a caller-supplied record contract.
 * @param report Metadata-only diagnostics for unreadable profile data.
 * @returns Classified reads and guarded writes for that singleton only.
 */
export function bindProfileRecord<T extends ProfileTable>(
  store: ProfileRecordStore<NoInfer<T>>,
  fence: ReturnType<typeof createGenerationFence>,
  table: T,
  report: RecordDiagnosticSink,
) {
  if (!isProfileRecordTable(table)) throw new TypeError('Invalid profile table')
  const parse = canonicalParsers[table]
  const contract: RecordContract<ProfileData[T]> = {
    ...profileRecordOwnership,
    version: nativeDomain.tables[table].recordVersion,
    parse,
  }
  const rows = store.table(table)
  const opening = profileOpening(store)
  function requireAuthoritativeOpening() {
    if (opening.uncertain.size > 0) throw unavailableOpening()
  }

  /**
   * Preserve before replacement, but do not assume authority survived the preservation await.
   * @param value The proposed complete replacement.
   * @param options The admitted scope, cancellation and explicit preservation permission.
   * @param options.signal Combined request and store-opening cancellation.
   * @param options.replaceDamagedAt Supply only for explicit full replacement.
   * @returns The independently acknowledged outcome for the singleton.
   */
  async function replace(value: unknown, { signal, replaceDamagedAt }: WriteOptions) {
    fence.requireProfileMutation()
    const data = parse(profileKey, value)
    if (data === undefined) throw new TypeError('Invalid profile record write')
    const { state, preservable } = inspectSlot(rows, contract)
    if (state.kind === 'unreadable') {
      if (!isReplaceableProfileTable(table) || !preservable || replaceDamagedAt === undefined)
        return { kind: 'refused', reason: state.reason } as const
      const source = { table, raw: preservable.raw, at: replaceDamagedAt }
      await preservation.writeProfile(store.table('set_aside_records'), source, signal)
    }
    if (signal.aborted) return { kind: 'cancelled' } as const
    requireAuthoritativeOpening()
    // The native table may expose the new value before its put settles.
    opening.writes.set(table, 'deciding')
    await putConfirmed(() => rows.put(profileKey, { v: contract.version, owner: '', data }))
    return { kind: 'confirmed' } as const
  }

  return {
    /**
     * An unsettled put proves neither damage nor absence, but cannot block an unrelated list.
     * @returns Only classified metadata about known damage or newer data.
     */
    diagnostic(): RecordDiagnostic | undefined {
      if (opening.writes.get(table) === 'deciding' || opening.uncertain.has(table)) return
      const { diagnostic } = inspectSlot(rows, contract)
      if (diagnostic) return { table, ...diagnostic }
    },
    read: (projection?: 'draft-learner-facts') => {
      // Draft readiness depends on the shared language, not on the independent practice slot.
      // This projection does not grant mutation authority or admit unacknowledged context.
      if (projection === 'draft-learner-facts' && table === 'learner_context') {
        if (opening.uncertain.has(table)) throw unavailableOpening()
      } else {
        requireAuthoritativeOpening()
      }
      if (opening.writes.get(table) === 'deciding') throw unavailableOpening()
      const { state, diagnostic } = inspectSlot(rows, contract)
      if (diagnostic) report({ table, ...diagnostic })
      return state
    },
    /**
     * A failed or cancelled deciding effect never undoes a separately acknowledged preserve.
     * @param value The full candidate record, checked before any write.
     * @param options The caller's admitted write scope.
     * @param options.signal Combined request and store-opening cancellation.
     * @param options.replaceDamagedAt Supply only for explicit full replacement, not a patch or default.
     * @returns Native confirmation, cancellation before replacement or a sanitized record refusal.
     */
    async write(value: unknown, options: WriteOptions) {
      if (options.signal.aborted) return { kind: 'cancelled' } as const
      requireAuthoritativeOpening()
      // Exclude another writer before even inspecting or preserving this singleton.
      if (opening.writes.has(table)) throw unavailableOpening()
      opening.writes.set(table, 'preparing')
      try {
        return await replace(value, options)
      } catch (error) {
        if (isUnknownWriteFailure(error)) opening.uncertain.add(table)
        throw error
      } finally {
        opening.writes.delete(table)
      }
    },
  }
}
