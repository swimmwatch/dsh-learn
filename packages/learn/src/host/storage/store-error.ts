import type { EntityKind } from '../types.ts'

type StorageUnavailable = { kind: 'storage-unavailable'; reason: 'not-open' | 'read-failed' }
type StoreFailure =
  | StorageUnavailable
  | { kind: 'write-failed'; reason: 'disk-full' | 'backend-error' }
  | {
      kind: 'content-unavailable'
      reason: 'record-damaged' | 'record-newer' | 'missing' | 'altered' | 'unreadable'
      entity: EntityKind
      id: string
    }

export class StoreError extends Error {
  readonly outcome: StoreFailure

  constructor(outcome: StoreFailure, message: string) {
    super(message)
    this.name = 'StoreError'
    this.outcome = outcome
  }
}

export const storageUnavailable = (reason: StorageUnavailable['reason'], message: string) =>
  new StoreError({ kind: 'storage-unavailable', reason }, message)
