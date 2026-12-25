import type { openNativeDomain } from '../../storage/native-domain.ts'
import { recordId } from '../../storage/record-formats.ts'
import { createRecordReader } from '../../storage/record-reader.ts'
import type { LastPlace, LastPlaceRepository } from '../service/last-place.ts'
import { parseLastPlaceRecord } from './last-place-record.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>

/**
 * @param store The native store for this read snapshot, if it opened.
 * @param report The private sink for metadata-only diagnostics.
 * @returns The feature repository over the classified snapshot.
 */
export function createLastPlaceRepository(
  store: Store | undefined,
  report: Parameters<typeof createRecordReader>[3],
): LastPlaceRepository {
  if (!store) return { read: () => ({ kind: 'unavailable', reason: 'not-open' }) }
  const reader = createRecordReader<LastPlace>(
    'last_places',
    store.table('last_places'),
    {
      version: 1,
      parse: parseLastPlaceRecord,
      ownerOf: (place) => place.courseId,
      ownerFromKey: (key) => (recordId.safeParse(key).success ? key : undefined),
    },
    report,
  )
  return {
    read(courseId) {
      const record = reader.read(courseId)
      if (record.kind === 'missing') return { kind: 'missing' }
      if (record.kind === 'readable') return { kind: 'readable', value: record.data }
      return record.problem === 'damaged'
        ? { kind: 'record-damaged' }
        : { kind: 'record-newer', version: record.version }
    },
  }
}
