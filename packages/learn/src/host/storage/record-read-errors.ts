import type { EntityKind } from '../types.ts'
import type { UnreadableRecord } from './record-envelope.ts'
import { StoreError } from './store-error.ts'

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
      reason: damaged ? 'record-damaged' : 'record-newer',
    },
    damaged ? 'Запись повреждена.' : newerRecordAdvice(requiredVersion?.(record.version)),
  )
}
