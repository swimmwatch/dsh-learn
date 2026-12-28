import { RECORD_READ_REASON, type RecordReadReason } from '../../shared/course-read-errors.ts'
import type { createGenerationFence } from './generation-fence.ts'
import { nativeDomain } from './native-domain.ts'
import { classifyRecord, type RecordContract } from './record-envelope.ts'
import {
  isProfileRecordTable,
  profileKey,
  profileRecordOwnership,
  profileRecordProblem,
  type profileRecordTables,
} from './record-formats.ts'
import { recordReadReason } from './record-read-errors.ts'
import { preservation } from './set-aside-record.ts'
import { storageUnavailable } from './store-error.ts'
import { isUnknownWriteFailure, putConfirmed, readConfirmed } from './store-write-errors.ts'

type ProfileTable = (typeof profileRecordTables)[number]
type Rows = {
  entries(): Iterable<[string, unknown]>
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
}
type ProfileStore = { table(table: ProfileTable | 'set_aside_records'): Rows }
// Rebinding a repository is not an authoritative reopen of the native domain.
const openingsWithUncertainWrites = new WeakSet<ProfileStore>()

type ProfileRead<T> =
  | { kind: 'missing' }
  | { kind: 'readable'; data: T }
  | { kind: 'unreadable'; reason: RecordReadReason }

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
  preservable?: { raw: unknown }
} {
  const [slot, extra] = readConfirmed(() => [...rows.entries()])
  if (!slot) return { state: { kind: 'missing' } }
  const [key, raw] = slot
  if (extra || key !== profileKey)
    return { state: { kind: 'unreadable', reason: RECORD_READ_REASON.damaged } }
  const previous = classifyRecord(key, raw, contract)
  if (previous.kind === 'readable') return { state: { kind: 'readable', data: previous.data } }
  // A declared newer version is protected even when the rest of the envelope is malformed.
  const reason =
    profileRecordProblem(key, raw, contract.version) ?? recordReadReason(previous.problem)
  const state = { kind: 'unreadable', reason } as const
  if (reason === RECORD_READ_REASON.damaged && previous.owner === '')
    return { state, preservable: { raw } }
  return { state }
}

/**
 * Bind independently acknowledged singleton writes to the admitted store opening.
 * The feature owns authorization and supplies its existing strict parser under the write queue.
 * @param store The opened native domain providing the singleton and preservation tables.
 * @param fence The established generation of this opening.
 * @returns A binding for either shipped profile record, never a course record.
 */
export function createProfileRecordWriter(
  store: ProfileStore,
  fence: ReturnType<typeof createGenerationFence>,
) {
  function requireAuthoritativeOpening() {
    if (openingsWithUncertainWrites.has(store))
      throw storageUnavailable('read-failed', 'Хранилище недоступно.')
  }

  /**
   * Keep the original refusal; only unknown native durability blocks the rest of the opening.
   * @param effect The native write with its own acknowledgement boundary.
   */
  async function observeWrite(effect: () => Promise<void>) {
    try {
      await effect()
    } catch (error) {
      if (isUnknownWriteFailure(error)) openingsWithUncertainWrites.add(store)
      throw error
    }
  }

  return {
    /**
     * Fixed profile coordinates keep feature callers from choosing a key or owner.
     * @param table The owning feature's shipped singleton table.
     * @param parse The strict current record parser for that table.
     * @returns Classified reads and guarded writes for that singleton only.
     */
    bind<T>(table: ProfileTable, parse: RecordContract<T>['parse']) {
      if (!isProfileRecordTable(table)) throw new TypeError('Invalid profile table')
      const contract = {
        version: nativeDomain.tables[table].recordVersion,
        parse,
        ...profileRecordOwnership,
      }
      const rows = store.table(table)
      return {
        read() {
          requireAuthoritativeOpening()
          return inspectSlot(rows, contract).state
        },
        /**
         * A failed or cancelled deciding effect never undoes a separately acknowledged preserve.
         * @param value The full candidate record, checked before any write.
         * @param options The caller's admitted write scope.
         * @param options.signal Combined request and store-opening cancellation.
         * @param options.replaceDamagedAt Supply only for explicit full replacement, not a patch or default.
         * @returns Native confirmation, cancellation before replacement or a sanitized record refusal.
         */
        async write(value: unknown, options: { signal: AbortSignal; replaceDamagedAt?: string }) {
          const { signal, replaceDamagedAt } = options
          const cancelled = () => signal.aborted
          if (cancelled()) return { kind: 'cancelled' } as const
          requireAuthoritativeOpening()
          fence.requireProfileMutation()
          const data = parse(profileKey, value)
          if (data === undefined) throw new TypeError('Invalid profile record write')
          const { state, preservable } = inspectSlot(rows, contract)
          if (state.kind === 'unreadable') {
            if (!preservable || replaceDamagedAt === undefined)
              return { kind: 'refused', reason: state.reason } as const
            const source = { table, raw: preservable.raw, at: replaceDamagedAt }
            await observeWrite(() =>
              preservation.writeProfile(store.table('set_aside_records'), source, signal),
            )
          }
          if (cancelled()) return { kind: 'cancelled' } as const
          await observeWrite(() =>
            putConfirmed(() => rows.put(profileKey, { v: contract.version, owner: '', data })),
          )
          return { kind: 'confirmed' } as const
        },
      }
    },
  }
}
