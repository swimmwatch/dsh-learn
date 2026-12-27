import { preMaterialGeneration } from '../../storage/generation-history.ts'
import type { PreMaterialDeletionRepository } from '../service/finish-course-deletion.ts'
import { bindCourseDeletionCleanup } from './cleanup-course-deletion.ts'
import {
  hasNonLegacyDeletionRows,
  priorDeletionAuthorities,
  type PriorDeletionAuthority,
} from './course-deletion-inventory.ts'

type CleanupArgs = Parameters<typeof bindCourseDeletionCleanup>
type Cleanup = ReturnType<typeof bindCourseDeletionCleanup>
function identifiesDecision(
  readPending: Cleanup['readPending'],
  authority: PriorDeletionAuthority,
) {
  if (typeof authority.courseId !== 'string') return false
  const pending = readPending(authority.courseId)
  if (authority.basis === 'readable') return pending?.basis === 'readable'
  return pending?.basis === 'damaged' && pending.confirmationId === authority.key
}

/**
 * @param store The open native store under the profile lock, stamped at generation 7.
 * @param queue The same course queue that normal startup uses after promotion.
 * @param captureFiles Exact managed-file evidence.
 * @param removeFiles The existing course-scoped remover.
 * @returns The legacy cleanup repository and checks that guard stamp promotion.
 */
export function bindPreMaterialDeletions(
  store: CleanupArgs[0],
  queue: CleanupArgs[1],
  captureFiles: CleanupArgs[2],
  removeFiles: CleanupArgs[3],
): PreMaterialDeletionRepository {
  const cleanup = bindCourseDeletionCleanup(
    store,
    queue,
    captureFiles,
    removeFiles,
    preMaterialGeneration.generation,
  )
  return {
    ...cleanup,
    requireEligible() {
      if (hasNonLegacyDeletionRows(store)) throw new Error('Rows outside the legacy inventory')
      for (const authority of priorDeletionAuthorities(store)) {
        if (!identifiesDecision(cleanup.readPending, authority))
          throw new Error('Legacy deletion authority could not be established')
      }
    },
    requireRetired() {
      const uncertain = [...cleanup.uncertainCourseIds()]
      const remaining = priorDeletionAuthorities(store).next()
      if (uncertain.length || !remaining.done)
        throw new Error('Legacy deletion cleanup is incomplete')
      if (hasNonLegacyDeletionRows(store)) throw new Error('Rows outside the legacy inventory')
    },
  }
}
