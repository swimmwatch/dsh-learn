import type { EntityKind } from '../types.ts'

type StorageUnavailable = { kind: 'storage-unavailable'; reason: 'not-open' | 'read-failed' }
type NativeCause = 'sqlite-full' | 'sqlite-error' | 'native-unknown-state' | 'unclassified'
export type CourseFileFailureReason = 'missing' | 'altered' | 'unreadable'
type StoreFailure =
  | StorageUnavailable
  | { kind: 'write-failed'; reason: 'disk-full' | 'backend-error' }
  | {
      kind: 'content-unavailable'
      reason: 'record-damaged' | 'record-newer' | CourseFileFailureReason
      entity: EntityKind
      id: string
    }

export class StoreError extends Error {
  readonly outcome: StoreFailure
  readonly #nativeCause: NativeCause | undefined

  constructor(outcome: StoreFailure, message: string, nativeCause?: NativeCause) {
    super(message)
    this.name = 'StoreError'
    this.outcome = outcome
    this.#nativeCause = nativeCause
  }

  // Host-only diagnostic; not an enumerable field or a public failure detail.
  get nativeCause() {
    return this.#nativeCause
  }
}

export const storageUnavailable = (reason: StorageUnavailable['reason'], message: string) =>
  new StoreError({ kind: 'storage-unavailable', reason }, message)
