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
import { prepareLocalPortion } from '../model/local-portion.ts'
import type { IndexAddress } from '../model/vector-store.ts'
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
  address: IndexAddress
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
  obsolete: IndexPoint[]
  cleanupCurrent(): boolean
  finish: boolean
  current(): boolean
}

const sameVersion = (left: BuildSource['version'], right: BuildSource['version']) =>
  left.materialId === right.materialId && left.materialVersion === right.materialVersion

type PointEvidence = {
  expected: Lookup['expected']
  obsolete: Lookup['expected']
  currentIds: Map<SearchSource, ReadonlySet<string> | undefined>
}

/**
 * @param build The one acknowledged operation which prepared this exact part.
 * @param part A part dispatched or acknowledged in that operation.
 * @param source The verified historical result matching the part's pins.
 * @param current The eligible current text, absent only with separate cleanup-only proof.
 * @param evidence Identity observations accumulated for one base.
 */
function addPartEvidence(
  build: KnowledgeBaseBuild,
  part: BuildPart,
  source: SearchSource,
  current: SearchSource | undefined,
  evidence: PointEvidence,
) {
  const prepared = prepareLocalPortion(build.base, part, source)
  if (!prepared) return
  if (current && current !== source && !evidence.currentIds.has(current)) {
    const range = { resultNumber: current.resultNumber, first: 0, last: current.fragmentCount - 1 }
    const desired = prepareLocalPortion(build.base, { ...part, fragmentRange: range }, current)
    const ids = desired?.passages.map(({ point }) => point.id)
    evidence.currentIds.set(current, ids && new Set(ids))
  }
  for (const { point } of prepared.passages) {
    addExpectedPoint(evidence.expected, point)
    if (isObsolete(point, current, evidence.currentIds)) addExpectedPoint(evidence.obsolete, point)
  }
}

function isObsolete(
  point: IndexPoint,
  current: SearchSource | undefined,
  ids: PointEvidence['currentIds'],
) {
  if (!current) return true
  const knownIds = ids.get(current)
  return knownIds?.has(point.id) === false
}

/**
 * @param build The same-base operation, whose original numbered ranges are immutable.
 * @param snapshot Only currently eligible material can be considered for repair or reuse.
 * @param evidence Exact point alternatives, obsolete identities and the derived current IDs.
 * @param signal The bounded preview invocation; this function writes nothing.
 */
async function expectedPoints(
  build: KnowledgeBaseBuild,
  snapshot: Snapshot,
  evidence: PointEvidence,
  signal: AbortSignal,
) {
  for (const pin of build.base.sources) {
    const current = snapshot.value.sources.find((source) =>
      sameVersion(source.version, pin.version),
    )
    const source =
      current?.resultNumber === pin.resultNumber
        ? current
        : await snapshot.readPinned?.(pin, signal, current ? undefined : 'cleanup')
    if (!source) continue
    for (const part of build.parts) {
      if (part.state === 'not-started') continue
      addPartEvidence(build, part, source, current, evidence)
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
  const obsolete: Lookup['expected'] = new Map()
  const currentIds = new Map<SearchSource, ReadonlySet<string> | undefined>()
  for (const build of builds)
    await expectedPoints(build, snapshot, { expected, obsolete, currentIds }, signal)
  const { courseId, baseNumber } = base
  const lookup = { address: { courseId, baseNumber }, model, expected }
  return {
    lookup,
    /**
     * @param observed Exact point payloads corroborated by the owned store.
     * @param current Continuity of the observed history and qualified store.
     * @returns Only missing ranges and exact conditional cleanup data for this basis.
     */
    plan(observed: ObservedPoints, current: () => boolean): ReconciliationPlan {
      const { sources } = snapshot.value
      const retained = new Map<string, IndexPoint>()
      const slots = sources.flatMap((source) => {
        const { positions, points } = coveredSource(builds, source, undefined, observed)
        for (const { point } of points) retained.set(point.id, point)
        return missingSlots(source, positions)
      })
      const removals = [...observed].flatMap(([id, payload]) => {
        const gone = obsolete.get(id)?.some((prior) => isDeepStrictEqual(prior, payload))
        return gone && !retained.has(id) ? [{ id, payload }] : []
      })
      const first = sources[0]
      // Reuse a current passage rather than minting a special persisted cleanup part.
      if (removals.length && first && !slots.length)
        slots.push({ version: first.version, first: 0, last: 0 })
      const materials = sources.filter(({ version }) =>
        slots.some((slot) => sameVersion(slot.version, version)),
      )
      const finish = canFinish(latest, sources, slots)
      const cleanupPins = removals.map(
        ({ payload: { materialId, materialVersion, resultNumber } }) => ({
          materialId,
          materialVersion,
          resultNumber,
        }),
      )
      const cleanupCurrent =
        snapshot.cleanupCurrent?.bind(snapshot, cleanupPins) ??
        (() => snapshot.previewBasis.isCurrent() && !snapshot.checkCurrent())
      return {
        slots,
        materials: materials.map(({ version }) => version),
        key: `${latest.operation.operationId}/reconcile`,
        count: slots.reduce((count, { first, last }) => count + last - first + 1, 0),
        observed,
        retained: [...retained.values()],
        obsolete: removals,
        cleanupCurrent,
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
