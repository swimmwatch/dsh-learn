import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import type { FragmentKind } from '../../../shared/source-reference.ts'
import type { BuildHistory, BuildPart, KnowledgeBaseBuild } from '../model/knowledge-base.ts'
import { answeringBuild, answeringView } from '../model/knowledge-base-view.ts'
import {
  bindLocalPortions,
  localCollection,
  type prepareLocalPortion,
} from '../model/local-portion.ts'
import {
  compareSearchPlaces,
  type EligibleMaterialSnapshot,
  MAX_SEARCH_MATCHES,
  type RankedHit,
  type SearchSource,
} from './search-materials.ts'

export type IndexPoint = NonNullable<
  ReturnType<typeof prepareLocalPortion>
>['passages'][number]['point']
type Point = IndexPoint
export type ObservedPoints = ReadonlyMap<string, IndexPoint['payload']>
type Group = { id: string; hits: [{ id: string; score: number; payload: unknown }] }
type SavedPoint = { point: Point; hit: RankedHit; proof: ReturnType<typeof coverageFilter> }
export type ScoredPassage = { key: string; score: number; hit: RankedHit }
const match = (key: string, value: string | number) => ({ key, match: { value } })
const byRank = (a: ScoredPassage, b: ScoredPassage) =>
  b.score - a.score || compareSearchPlaces(a.hit, b.hit)

function coverageFilter(part: BuildPart, versionKey: string) {
  const { resultNumber, first, last } = part.fragmentRange
  const batchId = `${part.operationId}/${part.partId}`
  return {
    must: [
      match('versionKey', versionKey),
      match('resultNumber', resultNumber),
      match('batchId', batchId),
      { key: 'position', range: { gte: first, lte: last } },
    ],
  }
}

/**
 * Use disjoint point windows when the complete filter or the later exclusions would be too large.
 * @param common The exact course and base payload constraints.
 * @param points The verified and currently eligible point IDs with known fragment keys.
 * @param kind An optional caller-selected fragment kind.
 * @returns Bounded scopes using only each window's own points and covering portions.
 */
function rankScopes(
  common: ReturnType<typeof match>[],
  points: ReadonlyMap<string, SavedPoint>,
  kind: FragmentKind | undefined,
) {
  const entries = [...points.values()]
  const batches = new Set(entries.map(({ proof }) => proof))
  // Keep the existing single-stream rank/frontier path for small indexes. In a split index
  // each window has at most one reply's worth of groups, independent of long fragment spans.
  const fitsSingle = entries.length <= 3 * MAX_SEARCH_MATCHES && batches.size <= MAX_SEARCH_MATCHES
  const size = fitsSingle ? entries.length : MAX_SEARCH_MATCHES
  const scopes = []
  for (let offset = 0; offset < entries.length; offset += size) {
    const window = entries.slice(offset, offset + size)
    const ids = window.map(({ point }) => point.id)
    const keys = new Set(window.map(({ point }) => point.payload.fragmentKey))
    const required = new Set(window.map(({ proof }) => proof))
    scopes.push({
      count: keys.size,
      ids: new Set(ids),
      filter: {
        must: [
          ...common,
          { should: [...required] },
          ...(kind === undefined ? [] : [match('fragmentKind', kind)]),
          { has_id: ids },
        ],
      },
    })
  }
  return scopes
}

/**
 * Each completed partition supplies its maximum score per fragment; the maximum across disjoint
 * partitions is the whole-base score. Rank after collapsing duplicates, preserving place ties.
 * @param earlier Best verified occurrences from completed partitions.
 * @param current The newly completed partition's fragment maxima.
 * @returns One globally ordered candidate per distinct saved occurrence.
 */
export function mergeRankedPassages(earlier: ScoredPassage[], current: ScoredPassage[]) {
  const best = new Map(earlier.map((entry) => [entry.key, entry]))
  for (const entry of current) {
    const previous = best.get(entry.key)
    if (!previous || byRank(entry, previous) < 0) best.set(entry.key, entry)
  }
  return [...best.values()].sort(byRank)
}

function meaningPoint(point: Point, source: SearchSource, kind: FragmentKind | undefined) {
  if (kind !== undefined && kind !== point.payload.fragmentKind) return
  const { version, resultNumber, title, fragments } = source
  const fragment = fragments[point.payload.position]
  assert(fragment, 'A prepared part must address one verified whole fragment')
  const hit = { ...fragment, version, resultNumber, title, foundBy: 'meaning' } as const
  return { point, hit }
}

/**
 * Verify coverage from acknowledged ranges, not approximate counts or returned payloads.
 * @param builds The acknowledged operations of one answering base and one model only.
 * @param source The verified current source, including original positions of all kinds.
 * @param kind The optional requested kind.
 * @param observed Exact IDs proved by a completed native lookup, when required.
 * @returns Exact positions for coverage and searchable points for this source only.
 */
export function coveredSource(
  builds: readonly KnowledgeBaseBuild[],
  source: SearchSource,
  kind: FragmentKind | undefined,
  observed: ObservedPoints | undefined,
) {
  const positions = new Set<number>()
  const points: SavedPoint[] = []
  const expected: Point[] = []
  const { version } = source
  const preparePortion = bindLocalPortions(source)
  for (const [build, part] of builds.flatMap((build) =>
    build.parts.map((part) => [build, part] as const),
  )) {
    if (part.state !== 'read' || part.version.materialId !== version.materialId) continue
    const portion = preparePortion(build.base, part)
    if (!portion) continue
    expected.push(...portion.passages.map(({ point }) => point))
    // A hit from one surviving span cannot prove the rest of its acknowledged portion.
    if (observed && !portion.passages.every(({ point }) => isObserved(observed, point))) continue
    const proof = coverageFilter(part, `${version.materialId}/${String(version.materialVersion)}`)
    for (const { point } of portion.passages) {
      positions.add(point.payload.position)
      const saved = meaningPoint(point, source, kind)
      if (!saved) continue
      points.push({ ...saved, proof })
    }
  }
  return { positions, points, expected }
}

/**
 * Intersect current saved content, acknowledged portions, and exact observed point identities.
 * @param history Readable course build records from the same opening.
 * @param snapshot Verified full fragments, before the optional kind restriction.
 * @param kind Optional restriction on searchable fragment kind.
 * @param observed Exact point IDs whose full saved payloads were observed in the native store.
 * @returns Current coverage, and a prefilter using only complete observed portions.
 */
export function prepareIndexedSearch(
  history: BuildHistory,
  snapshot: EligibleMaterialSnapshot,
  kind: FragmentKind | undefined,
  observed?: ObservedPoints,
) {
  const build = answeringBuild(history)
  const answering = build?.answering
  const points = new Map<string, SavedPoint>()
  const expected = new Map<string, Point['payload'][]>()
  const coverage = new Map<string, Set<number>>()
  const sameBase = answering ? sameBaseBuilds(history, answering.base) : []
  const sources = snapshot.sources.map((source) => {
    const { version, resultNumber, title, fragmentCount } = source
    const saved = coveredSource(sameBase, source, kind, observed)
    const { positions } = saved
    coverage.set(version.materialId, positions)
    for (const point of saved.expected) addExpectedPoint(expected, point)
    for (const savedPoint of saved.points) {
      points.set(savedPoint.point.id, savedPoint)
    }
    return { version, resultNumber, title, fragmentCount, indexedCount: positions.size }
  })
  const status = { build, sources, hasGaps: snapshot.gaps.length > 0 }
  const view = (unavailable: boolean, allSources = false) =>
    answeringView(status, unavailable, allSources)
  if (!answering) return { view, indexed: undefined, lookup: undefined }
  const { courseId, baseNumber, model } = answering.base
  const collection = localCollection(answering.base)
  const lookup = expected.size ? { courseId, model, collection, expected } : undefined
  if (!points.size) return { view, indexed: undefined, lookup }
  const common = [match('courseId', courseId), match('baseNumber', baseNumber)]
  return {
    view,
    lookup,
    indexed: {
      collection,
      model,
      scopes: rankScopes(common, points, kind),
      covered: ({ version, position }: Pick<RankedHit, 'version' | 'position'>) =>
        coverage.get(version.materialId)?.has(position) === true,
      /**
       * Reject the entire observation if a foreign or malformed group could have displaced a hit.
       * @param groups Bounded, typed groups from the exact native grouped query.
       * @param earlier Groups already proved by the preceding native rank window.
       * @param ids The exact pre-rank set of this partition, not just the overall index set.
       * @returns Ranked verified complete fragments, or no usable observation.
       */
      resolve(groups: Group[], earlier: ScoredPassage[], ids: ReadonlySet<string>) {
        const used = new Set(earlier.map(({ key }) => key))
        const accepted = [...earlier]
        for (const {
          id,
          hits: [candidate],
        } of groups) {
          const saved = points.get(candidate.id)
          if (!saved || used.has(id) || !ids.has(candidate.id)) return
          const exact = isDeepStrictEqual(candidate.payload, saved.point.payload)
          if (id !== saved.point.payload.fragmentKey || !exact) return
          used.add(id)
          accepted.push({ key: id, score: candidate.score, hit: saved.hit })
        }
        return accepted.sort(byRank)
      },
    },
  }
}

/**
 * @param observed The completed scoped native read.
 * @param point The exact expected stable ID and payload.
 * @returns True only for a complete metadata match at that ID.
 */
function isObserved(observed: ObservedPoints, point: IndexPoint) {
  return isDeepStrictEqual(observed.get(point.id), point.payload)
}

/**
 * @param history The acknowledged joined operations of one course.
 * @param base The one addressed collection/model.
 * @returns Acknowledged operations only, never another course, base slot or model.
 */
export function sameBaseBuilds(history: BuildHistory, base: KnowledgeBaseBuild['base']) {
  return history.builds.filter(({ base: candidate }) => {
    if (candidate.courseId !== base.courseId || candidate.baseNumber !== base.baseNumber)
      return false
    return isDeepStrictEqual(candidate.model, base.model)
  })
}

/**
 * Allow multiple historical payloads for a stable ID; only one can exist in the index.
 * @param expected The exact alternatives from owned saved portions.
 * @param point Another acknowledged point for the same collection, independently re-derived.
 */
export function addExpectedPoint(expected: Map<string, Point['payload'][]>, point: IndexPoint) {
  const payloads = expected.get(point.id)
  if (payloads) payloads.push(point.payload)
  else expected.set(point.id, [point.payload])
}
