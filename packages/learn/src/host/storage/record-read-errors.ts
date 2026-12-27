import { RECORD_READ_REASON } from '../../shared/course-read-errors.ts'
import type { EntityKind } from '../types.ts'
import { classifyRecord, type RecordContract, type UnreadableRecord } from './record-envelope.ts'
import { StoreError } from './store-error.ts'

export const recordReadReason = (problem: UnreadableRecord['problem']) =>
  problem === 'damaged' ? RECORD_READ_REASON.damaged : RECORD_READ_REASON.newer

export const newerRecordAdvice = (version?: string) =>
  version
    ? `Обновите DSH Learn до версии ${version} или новее.`
    : 'Обновите DSH Learn до последней версии.'

/**
 * Describe the unreadable record only for an item that needs it.
 * @param entity The dependent entity kind.
 * @param id The dependent entity identifier.
 * @param record The preserved unreadable record's classification.
 * @param requiredVersion The known release for a newer record version, if available.
 * @returns The typed content-unavailable failure.
 */
export function dependentRecordError(
  entity: EntityKind,
  id: string,
  record: UnreadableRecord,
  requiredVersion?: (version: number) => string | undefined,
) {
  const damaged = record.problem === 'damaged'
  return new StoreError(
    {
      kind: 'content-unavailable',
      entity,
      id,
      reason: recordReadReason(record.problem),
    },
    damaged ? 'Запись повреждена.' : newerRecordAdvice(requiredVersion?.(record.version)),
  )
}

/**
 * @param entity The dependent entity kind.
 * @param key Its authoritative row key.
 * @returns A typed content failure for an inconsistent record.
 */
export const mismatchedRecord = (entity: EntityKind, key: string) =>
  dependentRecordError(entity, key, { kind: 'unreadable', owner: null, problem: 'damaged' })

/**
 * @param entity The kind of the required row.
 * @param key The exact key from the authoritative pointer.
 * @param raw The acknowledged value, if one occupies that key.
 * @param contract The owning feature's validation for that row.
 * @returns The decoded row, never an empty result for a broken pointer.
 */
export function requireDependentRecord<T>(
  entity: EntityKind,
  key: string,
  raw: unknown,
  contract: RecordContract<NoInfer<T>> & Pick<RecordContract<T>, 'parse'>,
): T {
  const record = classifyRecord<T>(key, raw, contract)
  if (record.kind !== 'readable') throw dependentRecordError(entity, key, record)
  return record.data
}
