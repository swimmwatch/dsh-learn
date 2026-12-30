import { isDeepStrictEqual } from 'node:util'

import {
  type bindSourceSnapshot,
  inspectKnowledgeBaseInventory,
  prepareLocalPortion,
} from '../../materials/index.ts'
import type { ApprovedIndexTarget } from '../service/finish-course-deletion.ts'

type Store = Parameters<typeof inspectKnowledgeBaseInventory>[0]
type ReadFragments = ReturnType<typeof bindSourceSnapshot>['readPinnedFragments']

/**
 * Recover one exact positively known point from the same saved result and G8 point derivation.
 * @param store The selected opening; the caller checks the acknowledged deletion before and after.
 * @param readFragments The existing verified result reader, not a local service query.
 * @returns Only an immutable witness for a proved populated collection, never its source text.
 */
export function bindCourseIndexProvenance(store: Store, readFragments: ReadFragments) {
  type Inventory = ReturnType<typeof inspectKnowledgeBaseInventory>
  function confirmedBase(
    { courseId, baseNumber }: ApprovedIndexTarget,
    [operations, bases]: Inventory,
  ) {
    const base = bases.read(`${courseId}/${String(baseNumber)}`)
    if (base.kind !== 'readable') return
    const { operationId, model } = base.data
    const operation = operations.read(operationId)
    if (operation.kind !== 'readable') return
    const owner = operation.data
    if (owner.courseId !== courseId || owner.baseNumber !== baseNumber) return
    if (!isDeepStrictEqual(owner.subject.model, model)) return
    return base.data
  }

  return async (target: ApprovedIndexTarget, signal: AbortSignal) => {
    // The classified readers are snapshots; do not capture one before the course builds its base.
    const inventory = inspectKnowledgeBaseInventory(store, () => {})
    const base = confirmedBase(target, inventory)
    if (!base) return
    const { courseId, operationId, model } = base
    const [, , parts] = inventory
    const { records } = parts.course(courseId)
    const rows = records.flatMap(([, row]) => (row.kind === 'readable' ? [row.data] : []))
    // A visible processing mark may still own an unfinished native upsert despite its stored ACK.
    if (rows.some(({ state }) => state === 'processing')) return
    const part = rows.find((row) => row.operationId === operationId && row.state === 'read')
    if (!part || part.processorId !== model.processorId) return
    const { resultNumber } = part.fragmentRange
    const source = base.sources.find(
      (item) => item.resultNumber === resultNumber && isDeepStrictEqual(item.version, part.version),
    )
    if (!source) return
    const fragments = await readFragments(courseId, { ...part.version, resultNumber }, signal)
    if (fragments.kind !== 'readable') return
    const positioned = fragments.value.map((fragment, position) => ({ ...fragment, position }))
    const derived = prepareLocalPortion(base, part, { ...source, fragments: positioned })
    if (!derived?.passages[0]) return
    const witness = derived.passages[0]
    return { collection: derived.collection, point: witness.point }
  }
}
