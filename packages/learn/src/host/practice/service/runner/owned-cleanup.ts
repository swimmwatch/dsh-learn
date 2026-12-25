import type { InventoryObject, ObjectInventory, ObjectRef, OwnedObject } from './owned-objects.ts'

function matchesOwnership(expected: OwnedObject, observed: InventoryObject): boolean {
  return (
    expected.installationId.length > 0 &&
    expected.id.length > 0 &&
    (expected.kind !== 'container' || Boolean(expected.runId)) &&
    observed.kind === expected.kind &&
    observed.id === expected.id &&
    observed.installationId === expected.installationId &&
    observed.runId === expected.runId
  )
}

/**
 * Reconcile the recorded resources without altering the check outcome.
 * @param inventory - Exact inspection and conditional mutation boundary.
 * @param installationId - The server's installation mark.
 * @param targets - Recorded identities, containers before dependent objects.
 * @param outcome - The check outcome before cleanup.
 * @param onContainerInactive - Signals exact stop or absence, independently of removal.
 * @returns The original outcome and safe technical evidence.
 */
export async function cleanupOwnedObjects<T>(
  inventory: ObjectInventory,
  installationId: string,
  targets: readonly ObjectRef[],
  outcome: T,
  onContainerInactive?: () => void,
) {
  const failures: Readonly<{ kind: ObjectRef['kind']; operation: keyof ObjectInventory }>[] = []
  for (const target of targets) {
    const expected = { ...target, installationId }
    let operation: keyof ObjectInventory = 'inspect'
    try {
      const observed = await inventory.inspect(target)
      if (observed && !matchesOwnership(expected, observed)) continue
      if (expected.kind === 'container') {
        operation = 'stop'
        if (observed) await inventory.stop(expected)
        onContainerInactive?.()
      }
      if (!observed) continue
      operation = 'remove'
      await inventory.remove(expected)
    } catch {
      failures.push({ kind: expected.kind, operation })
    }
  }
  return { outcome, failures }
}

/**
 * Stop an interrupted check whose live bound and report collection cannot be restored.
 * @param inventory - Exact inspection and conditional mutation boundary.
 * @param installationId - The server's installation mark.
 * @param targets - Recorded identities for the interrupted check.
 * @param savedOutcome - The same check's already saved bounded outcome, if one exists.
 * @returns Cleanup evidence and interruption status, never an exit-derived outcome.
 */
export async function recoverInterruptedCheck<T>(
  inventory: ObjectInventory,
  installationId: string,
  targets: readonly ObjectRef[],
  savedOutcome?: T,
) {
  const cleanup = await cleanupOwnedObjects(inventory, installationId, targets, savedOutcome)
  return { ...cleanup, interrupted: savedOutcome === undefined }
}
