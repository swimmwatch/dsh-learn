import { LastPlaceService } from './service/last-place.ts'
import { createReadingWriter } from './storage/course-inventory.ts'
import { createLastPlaceRepository } from './storage/last-place-repository.ts'
import { createLastPlaceTransactions } from './storage/last-place-write.ts'

/**
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param logger The private metadata-only log sink.
 * @returns The internal reading workflow for this opening.
 */
export function createReading(
  store: Parameters<typeof createReadingWriter>[0],
  generation: Parameters<typeof createReadingWriter>[1],
  logger: Required<Parameters<typeof createLastPlaceTransactions>>[1] & {
    warn(format: string, metadata: object): void
  },
): LastPlaceService {
  const { writer, report } = createReadingWriter(store, generation, (detail) => {
    logger.warn('Private store %o', detail)
  })
  return new LastPlaceService(
    createLastPlaceRepository(store, report),
    createLastPlaceTransactions(writer, logger),
  )
}
