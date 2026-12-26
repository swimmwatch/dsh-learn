export interface LastPlace {
  courseId: string
  stepId: string
  openedAt: string
}

export type LastPlaceRead =
  | { kind: 'readable'; value: LastPlace }
  | { kind: 'missing' }
  | { kind: 'record-damaged' }
  | { kind: 'record-newer'; version: number; message: string }
  | { kind: 'unavailable'; reason: 'not-open' }

export interface LastPlaceRepository {
  read(courseId: string): LastPlaceRead
}

interface LastPlaceWriteIntent {
  value: LastPlace
  preserveAt: string | undefined
}

type LastPlaceWrite = { kind: 'confirmed' } | { kind: 'cancelled' }

export interface TransactionManager {
  within(prepare: () => LastPlaceWriteIntent, signal?: AbortSignal): Promise<LastPlaceWrite>
}

export class LastPlaceService {
  readonly read: LastPlaceRepository['read']
  readonly replace

  constructor(repository: LastPlaceRepository, transactions: TransactionManager) {
    this.read = (courseId) => repository.read(courseId)
    this.replace = (value: LastPlace, preserveAt?: string, signal?: AbortSignal) =>
      transactions.within(() => ({ value, preserveAt }), signal)
  }
}
