import type { StorageUnavailableReason } from '../../types.ts'
import type { processingChange, ProcessingChangeKind } from '../model/processing-change.ts'

type StorageFailure = { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
type Pending = { kind: ReturnType<typeof processingChange>['kind']; operationId: string }
type CancellableChange = Exclude<ProcessingChangeKind, 'remove-processing'>
export type ProcessingStopResult =
  | { kind: 'confirmed' }
  | { kind: 'stale' }
  | { kind: 'unknown' }
  | { kind: 'stop-unconfirmed' }
  | { kind: 'write-failed'; reason: 'backend-error' | 'disk-full' }
  | StorageFailure

export interface ProcessingStopPorts<View> {
  inspect(
    signal: AbortSignal,
  ): Promise<{ kind: 'current'; pending: Pending | null } | StorageFailure>
  // The operation owner matches the identity, drains and compensates before its own deciding write.
  stopInstall(operationId: string): Promise<ProcessingStopResult>
  stopRestore(operationId: string): Promise<ProcessingStopResult>
  stopUpdate(operationId: string): Promise<ProcessingStopResult>
  readAfterReopen(change: CancellableChange): Promise<{ kind: 'read' } | StorageFailure>
  readEnvironment(): Promise<{ kind: 'view'; view: View } | StorageFailure>
}

const cancelled = (signal: AbortSignal) => signal.aborted

/**
 * Route explicit Stop to the exact operation owner, never to removal or unrelated work.
 * @param ports The ready profile's observation, operation-specific Stop and authoritative read ports.
 * @returns The post-compensation view, or the typed unresolved outcome without retrying effects.
 */
export function createProcessingStop<View>(ports: ProcessingStopPorts<View>) {
  const owners = {
    install: { change: 'install-processing', stop: (id: string) => ports.stopInstall(id) },
    restore: { change: 'restore-processing', stop: (id: string) => ports.stopRestore(id) },
    update: { change: 'update-processing', stop: (id: string) => ports.stopUpdate(id) },
  } as const

  return async (signal: AbortSignal) => {
    const aborted = { kind: 'ABORTED' } as const
    if (cancelled(signal)) return aborted
    const inspected = await ports.inspect(signal)
    if (signal.aborted) return aborted
    if (inspected.kind !== 'current') return inspected
    const { pending } = inspected
    if (pending === null || pending.kind === 'remove') return ports.readEnvironment()
    const owner = owners[pending.kind]
    const stopped = await owner.stop(pending.operationId)
    if (stopped.kind === 'confirmed' || stopped.kind === 'stale') return ports.readEnvironment()
    if (stopped.kind !== 'unknown') return stopped
    // Unknown is already fenced; do not retry compensation after reading the reopened record.
    const reopened = await ports.readAfterReopen(owner.change)
    return reopened.kind === 'read' ? ({ kind: 'TOOL_OUTCOME_UNKNOWN' } as const) : reopened
  }
}
