import assert from 'node:assert/strict'

import {
  type bindKnowledgeBaseRecords,
  type bindSourceSnapshot,
  prepareLocalPortion,
} from '../../materials/index.ts'
import { deletionEvidenceChecksum } from '../../storage/deletion-scope-evidence.ts'
import type { ApprovedIndexTarget } from '../service/finish-course-deletion.ts'

type ReadBuilds = ReturnType<typeof bindKnowledgeBaseRecords>['read']
type ReadFragments = ReturnType<typeof bindSourceSnapshot>['readPinnedFragments']
type DeletionQuiescent = (courseId: string) => boolean

/**
 * @param readBuilds The same-opening joined knowledge-base history.
 * @param courseId The addressed deletion preview's owner.
 * @returns Only active index work the preview can name without leaking a native read failure.
 */
export function activeCourseIndexWork(readBuilds: ReadBuilds, courseId: string) {
  try {
    return readBuilds(courseId).builds.flatMap(({ operation }) =>
      operation.state === 'running'
        ? [{ operationId: operation.operationId, title: 'Построение базы знаний' }]
        : [],
    )
  } catch {
    // Unreadable builds do not prevent hiding a course, and cannot authorize index cleanup.
    return []
  }
}

function settledBase(
  readBuilds: ReadBuilds,
  quiescent: DeletionQuiescent,
  { courseId, baseNumber }: ApprovedIndexTarget,
) {
  try {
    if (!quiescent(courseId)) return
    const { builds } = readBuilds(courseId)
    // The tombstone and retired executor fence future native work, not an already uncertain upsert.
    if (builds.some(({ parts }) => parts.some(({ state }) => state === 'processing'))) return
    // Same-model reconciliation retains prior operation history at the same collection number.
    return builds.find(
      ({ base, published }) => base.baseNumber === baseNumber && published !== false,
    )
  } catch {
    // A structurally valid but unjoined or unsettled operation carries no destructive authority.
  }
}

/**
 * Recover one exact positively known point from the same saved result and G8 point derivation.
 * @param readBuilds Materials' same-opening read of acknowledged, strictly joined build records.
 * @param readFragments The existing verified result reader, not a local service query.
 * @param quiescent The existing executor and course gate prove no active native admission.
 * @returns Only an immutable witness for a proved populated collection, never its source text.
 */
export function bindCourseIndexProvenance(
  readBuilds: ReadBuilds,
  readFragments: ReadFragments,
  quiescent: DeletionQuiescent,
) {
  return async (target: ApprovedIndexTarget, signal: AbortSignal) => {
    const build = settledBase(readBuilds, quiescent, target)
    if (!build) return
    const { base, parts } = build
    const part = parts.find(({ state }) => state === 'read')
    if (!part) return
    const source = base.sources.find(
      ({ version }) => version.materialId === part.version.materialId,
    )
    assert(source, 'Joined portion must name its exact source')
    const { version, resultNumber } = source
    const fragments = await readFragments(target.courseId, { ...version, resultNumber }, signal)
    if (fragments.kind !== 'readable') return
    const positioned = fragments.value.map((fragment, position) => ({ ...fragment, position }))
    const derived = prepareLocalPortion(base, part, { ...source, fragments: positioned })
    if (!derived?.passages[0]) return
    const { point } = derived.passages[0]
    return { collection: derived.collection, point, pointChecksum: deletionEvidenceChecksum(point) }
  }
}
