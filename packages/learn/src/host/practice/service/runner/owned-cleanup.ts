import { Console } from 'node:console'

import { matchesOwnership, type ObjectInventory, type ObjectRef } from './owned-objects.ts'

const diagnostics = new Console({ stdout: process.stderr })

type StopObserver = {
  deadlinePending(): boolean
  onInactive(receipt: Awaited<ReturnType<ObjectInventory['stop']>>, deadlinePending?: boolean): void
}

/**
 * Reconcile the recorded resources without altering the check outcome.
 * @param inventory - Exact inspection and conditional mutation boundary.
 * @param installationId - The server's installation mark.
 * @param targets - Recorded identities, containers before dependent objects.
 * @param outcome - The check outcome before cleanup.
 * @param observer - Checks deadline eligibility at the stop call and signals stop or absence.
 * @returns The original outcome and safe technical evidence.
 */
export async function cleanupOwnedObjects<T>(
  inventory: ObjectInventory,
  installationId: string,
  targets: readonly ObjectRef[],
  outcome: T,
  observer?: StopObserver,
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
        const eligible = observer?.deadlinePending()
        const receipt = observed ? await inventory.stop(expected) : undefined
        observer?.onInactive(receipt, eligible)
      }
      if (!observed) continue
      operation = 'remove'
      await inventory.remove(expected)
    } catch {
      failures.push({ kind: expected.kind, operation })
      diagnostics.warn('Runner cleanup failed: %s %s', operation, expected.kind)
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
