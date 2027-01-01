import { indexRetirementGeneration } from '../../storage/generation-history.ts'
import type { StoreInventory } from '../../storage/store-state.ts'
import type { PreMaterialDeletionRepository } from '../service/finish-course-deletion.ts'
import { bindCourseDeletionCleanup } from './cleanup-course-deletion.ts'
import {
  hasRowsOutsideDeletionInventory,
  priorDeletionAuthorities,
  type PriorDeletionAuthority,
} from './course-deletion-inventory.ts'

type CleanupArgs = Parameters<typeof bindCourseDeletionCleanup>
type Cleanup = ReturnType<typeof bindCourseDeletionCleanup>
function identifiesDecision(
  readPending: Cleanup['readPending'],
  authority: Exclude<PriorDeletionAuthority, { basis: 'unproved' }>,
) {
  const pending = readPending(authority.courseId)
  if (authority.basis === 'readable') return pending?.basis === 'readable'
  return pending?.basis === 'damaged' && pending.confirmationId === authority.key
}

/**
 * @param store The open native store under the profile lock.
 * @param queue The same course queue that normal startup uses after promotion.
 * @param captureFiles Exact managed-file evidence.
 * @param removeFiles The existing course-scoped remover.
 * @param prior The immutable inventory of the profile's actual prior stamp.
 * @returns The prior cleanup repository and checks that guard stamp promotion.
 */
export function bindPriorDeletions(
  store: CleanupArgs[0],
  queue: CleanupArgs[1],
  captureFiles: CleanupArgs[2],
  removeFiles: CleanupArgs[3],
  prior: StoreInventory,
): PreMaterialDeletionRepository {
  const cleanup = bindCourseDeletionCleanup(store, queue, captureFiles, removeFiles, prior)
  return {
    ...cleanup,
    requireEligible() {
      for (const authority of priorDeletionAuthorities(store)) {
        if (authority.basis === 'unproved' || !identifiesDecision(cleanup.readPending, authority))
          throw new Error('Legacy deletion authority could not be established')
        const proof = cleanup.indexScope(authority.courseId)
        if (!proof) throw new Error('Legacy deletion authority could not be established')
        if (prior.generation < indexRetirementGeneration && proof.targets.length)
          throw new Error('Legacy index retirement has no durable attempt evidence')
      }
      if (hasRowsOutsideDeletionInventory(store, prior))
        throw new Error('Rows outside the legacy inventory')
    },
    requireRetired() {
      const uncertain = [...cleanup.uncertainCourseIds()]
      const remaining = priorDeletionAuthorities(store).next()
      if (uncertain.length || !remaining.done)
        throw new Error('Legacy deletion cleanup is incomplete')
      if (hasRowsOutsideDeletionInventory(store, prior))
        throw new Error('Rows outside the legacy inventory')
    },
  }
}
