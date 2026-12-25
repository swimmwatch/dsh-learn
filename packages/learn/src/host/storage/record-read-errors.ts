import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'

import type { EntityKind } from '../types.ts'
import type { UnreadableRecord } from './record-envelope.ts'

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
  const code = 'dsh-learn/content-unavailable'
  if (record.problem === 'damaged') {
    return new RemoteError(code, 'Запись повреждена.', { entity, id, reason: 'record-damaged' })
  }
  const version = requiredVersion?.(record.version)
  const message = version
    ? `Обновите DSH Learn до версии ${version} или новее.`
    : 'Обновите DSH Learn до последней версии.'
  return new RemoteError(code, message, { entity, id, reason: 'record-newer' })
}
