import type { openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { recordId } from '../../storage/record-formats.ts'
import { newerRecordAdvice } from '../../storage/record-read-errors.ts'
import type { createRecordReader } from '../../storage/record-reader.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { LastPlace, LastPlaceRepository } from '../service/last-place.ts'
import { parseLastPlaceRecord } from './last-place-record.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>

export const lastPlaceContract = {
  version: 1,
  parse: parseLastPlaceRecord,
  ownerOf: (place: LastPlace) => place.courseId,
  ownerFromKey: (key: string) => (recordId.safeParse(key).success ? key : undefined),
}

/**
 * @param store The native store, if it opened.
 * @param report The private sink for metadata-only diagnostics.
 * @param requiredVersion The plugin release from a validated newer generation stamp.
 * @returns The feature repository over native acknowledged state.
 */
export function createLastPlaceRepository(
  store: Store | undefined,
  report: Parameters<typeof createRecordReader>[3],
  requiredVersion?: string,
): LastPlaceRepository {
  if (!store) return { read: () => ({ kind: 'unavailable', reason: 'not-open' }) }
  const table = 'last_places'
  const rows = readConfirmed(() => store.table(table))
  for (const [key, raw] of readConfirmed(() => rows.entries())) {
    const record = classifyRecord(key, raw, lastPlaceContract)
    if (record.kind === 'unreadable') report({ table, key, problem: record.problem })
  }
  return {
    read(courseId) {
      const raw = readConfirmed(() => rows.get(courseId))
      if (raw === undefined) return { kind: 'missing' }
      const record = classifyRecord(courseId, raw, lastPlaceContract)
      if (record.kind === 'readable') return { kind: 'readable', value: record.data }
      return record.problem === 'damaged'
        ? { kind: 'record-damaged' }
        : {
            kind: 'record-newer',
            version: record.version,
            message: newerRecordAdvice(requiredVersion),
          }
    },
  }
}
