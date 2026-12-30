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

function settledBase(readBuilds: ReadBuilds, { courseId, baseNumber }: ApprovedIndexTarget) {
  try {
    const { builds } = readBuilds(courseId)
    // Neither an acknowledged running build nor an unresolved upsert permits index retirement.
    if (
      builds.some(
        ({ operation, parts }) =>
          operation.state === 'running' || parts.some(({ state }) => state === 'processing'),
      )
    )
      return
    return builds.find(({ base }) => base.baseNumber === baseNumber)
  } catch {
    // A structurally valid but unjoined or unsettled operation carries no destructive authority.
  }
}

/**
 * Recover one exact positively known point from the same saved result and G8 point derivation.
 * @param readBuilds Materials' same-opening read of acknowledged, strictly joined build records.
 * @param readFragments The existing verified result reader, not a local service query.
 * @returns Only an immutable witness for a proved populated collection, never its source text.
 */
export function bindCourseIndexProvenance(readBuilds: ReadBuilds, readFragments: ReadFragments) {
  return async (target: ApprovedIndexTarget, signal: AbortSignal) => {
    const build = settledBase(readBuilds, target)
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
