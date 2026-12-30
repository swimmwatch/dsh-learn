import { isDeepStrictEqual } from 'node:util'

import {
  type BuildHistory,
  type BuildPart,
  type BuildSource,
  currentBuild,
  type KnowledgeBaseBuild,
  matchesBuildBasis,
  type SearchModel,
} from '../model/knowledge-base.ts'
import { localCollection, prepareLocalPortion } from '../model/local-portion.ts'
import {
  addExpectedPoint,
  coveredSource,
  type IndexPoint,
  type ObservedPoints,
  sameBaseBuilds,
} from './resolve-indexed-hits.ts'
import type { ReadEligibleMaterials, SearchSource } from './search-materials.ts'

type Snapshot = Extract<Awaited<ReturnType<ReadEligibleMaterials>>, { kind: 'readable' }>
type Position = { version: BuildSource['version']; first: number; last: number }
type Lookup = {
  courseId: string
  collection: string
  model: SearchModel
  expected: Map<string, IndexPoint['payload'][]>
}
export type ReconciliationPlan = {
  count: number
  materials: BuildSource['version'][]
  key: string
  slots: Position[]
  observed: ObservedPoints
  retained: IndexPoint[]
  finish: boolean
  current(): boolean
}

const sameVersion = (left: BuildSource['version'], right: BuildSource['version']) =>
  left.materialId === right.materialId && left.materialVersion === right.materialVersion

/**
 * @param build The same-base operation, whose original numbered ranges are immutable.
 * @param snapshot Only currently eligible material can be considered for repair or reuse.
 * @param expected Exact point alternatives from every settled same-model operation.
 * @param signal The bounded preview invocation; this function writes nothing.
 */
async function expectedPoints(
  build: KnowledgeBaseBuild,
  snapshot: Snapshot,
  expected: Lookup['expected'],
  signal: AbortSignal,
) {
  for (const pin of build.base.sources) {
    const current = snapshot.value.sources.find((source) =>
      sameVersion(source.version, pin.version),
    )
    if (!current) continue
    const source =
      current.resultNumber === pin.resultNumber ? current : await snapshot.readPinned?.(pin, signal)
    if (!source) continue
    for (const part of build.parts) {
      if (part.state === 'not-started') continue
      const prepared = prepareLocalPortion(build.base, part, source)
      if (!prepared) continue
      for (const { point } of prepared.passages) addExpectedPoint(expected, point)
    }
  }
}

function missingSlots(source: SearchSource, covered: ReadonlySet<number>) {
  const slots: Position[] = []
  let slot: Position | undefined
  for (const { position } of source.fragments) {
    if (covered.has(position)) {
      slot = undefined
      continue
    }
    if (slot) slot.last = position
    else {
      slot = { version: source.version, first: position, last: position }
      slots.push(slot)
    }
  }
  return slots
}

/**
 * Re-derive expected identities from saved bytes. A processing row supplies only an address to
 * check on an explicit retry, never indexed progress or a search hit.
 * @param history Settled acknowledged history from the existing course scope.
 * @param snapshot Current eligible saved content and its captured authority guard.
 * @param model The locally selected model; changing it belongs to a different workflow.
 * @param signal The read-only native preview lifetime.
 * @returns A same-base exact coverage plan or nothing for another model or the first build.
 */
export async function inspectReconciliation(
  history: BuildHistory,
  snapshot: Snapshot,
  model: SearchModel,
  signal: AbortSignal,
) {
  const latest = currentBuild(history)
  if (!latest || latest.operation.state === 'running') return
  const { base } = latest
  if (!isDeepStrictEqual(base.model, model)) return
  const builds = sameBaseBuilds(history, base)
  const expected: Lookup['expected'] = new Map()
  for (const build of builds) await expectedPoints(build, snapshot, expected, signal)
  const lookup = { courseId: base.courseId, model, collection: localCollection(base), expected }
  return {
    lookup,
    plan(observed: ObservedPoints, current: () => boolean): ReconciliationPlan {
      const { sources } = snapshot.value
      const retained = new Map<string, IndexPoint>()
      const slots = sources.flatMap((source) => {
        const { positions, points } = coveredSource(builds, source, undefined, observed)
        for (const { point } of points) retained.set(point.id, point)
        return missingSlots(source, positions)
      })
      const materials = sources.filter(({ version }) =>
        slots.some((slot) => sameVersion(slot.version, version)),
      )
      const finish = canFinish(latest, sources, slots)
      return {
        slots,
        materials: materials.map(({ version }) => version),
        key: `${latest.operation.operationId}/reconcile`,
        count: slots.reduce((count, { first, last }) => count + last - first + 1, 0),
        observed,
        retained: [...retained.values()],
        finish,
        current,
      }
    },
  }
}

/**
 * Recover only a fully observed undecided publication, without ordering any point work.
 * @param latest The latest settled operation and its exact own parts.
 * @param sources The verified current source pins.
 * @param slots The currently missing exact positions, if any.
 * @returns True only when the existing operation can finish without new native effects.
 */
function canFinish(
  latest: KnowledgeBaseBuild,
  sources: readonly SearchSource[],
  slots: Position[],
) {
  const { operation, base, parts } = latest
  // The strict joined history already projects an acknowledged base pointer as done, including
  // a lagging technical mark. It never presents a started operation without its exact parts.
  if (slots.length || operation.closure || operation.state === 'done') return false
  const pins = sources.map(({ version, resultNumber, fragmentCount }) => ({
    version,
    resultNumber,
    fragmentCount,
  }))
  return (
    matchesBuildBasis(latest, { model: base.model, sources: pins }) &&
    parts.every(({ state }) => state === 'read')
  )
}

/**
 * @param parts The exact joined plan for this previously admitted operation.
 * @param plan The observed missing positions of current eligible results.
 * @returns True only when the missing set is exactly the existing resumable plan.
 */
export function exactRemaining(parts: readonly BuildPart[], plan: ReconciliationPlan) {
  let count = 0
  for (const {
    state,
    version,
    fragmentRange: { first, last },
  } of parts) {
    if (state === 'read') continue
    if (state === 'processing') return false
    if (
      !plan.slots.some(
        (slot) => sameVersion(slot.version, version) && first >= slot.first && last <= slot.last,
      )
    )
      return false
    count += last - first + 1
  }
  return count === plan.count
}
