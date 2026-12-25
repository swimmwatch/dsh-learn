export interface LastPlace {
  courseId: string
  stepId: string
  openedAt: string
}

export type LastPlaceRead =
  | { kind: 'readable'; value: LastPlace }
  | { kind: 'missing' }
  | { kind: 'record-damaged' }
  | { kind: 'record-newer'; version: number }
  | { kind: 'unavailable'; reason: 'not-open' }

export interface LastPlaceRepository {
  read(courseId: string): LastPlaceRead
}

export class LastPlaceService {
  readonly read: LastPlaceRepository['read']

  constructor(repository: LastPlaceRepository) {
    this.read = (courseId) => repository.read(courseId)
  }
}
