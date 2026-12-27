import type { EntityKind, StorageUnavailableReason } from '../../types.ts'

// A port failure carries facts, not backend details or a transport error message.
type CourseOperationOutcome =
  | {
      kind: 'content-unavailable'
      entity: EntityKind
      id: string
      reason: 'record-newer' | 'record-damaged' | 'missing' | 'altered' | 'unreadable'
    }
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | { kind: 'write-failed'; reason: 'disk-full' | 'backend-error' }
  | { kind: 'TOOL_OUTCOME_UNKNOWN' }

export class CourseOperationFailure extends Error {
  readonly outcome: CourseOperationOutcome

  constructor(outcome: CourseOperationOutcome) {
    super(outcome.kind)
    this.name = 'CourseOperationFailure'
    this.outcome = outcome
  }
}
