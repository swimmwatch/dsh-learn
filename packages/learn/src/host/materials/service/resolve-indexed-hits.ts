import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import type { FragmentKind } from '../../../shared/source-reference.ts'
import type { BuildHistory, BuildPart, KnowledgeBaseBuild } from '../model/knowledge-base.ts'
import { answeringBuild, answeringView } from '../model/knowledge-base-view.ts'
import { localCollection, prepareLocalPortion } from '../model/local-portion.ts'
import {
  compareSearchPlaces,
  type EligibleMaterialSnapshot,
  type RankedHit,
  type SearchSource,
} from './search-materials.ts'

type Point = NonNullable<ReturnType<typeof prepareLocalPortion>>['passages'][number]['point']
type Group = { id: string; hits: [{ id: string; score: number; payload: unknown }] }
type SavedPoint = { point: Point; hit: RankedHit }
export type ScoredPassage = { key: string; score: number; hit: RankedHit }
const match = (key: string, value: string | number) => ({ key, match: { value } })
const byRank = (a: ScoredPassage, b: ScoredPassage) =>
  b.score - a.score || compareSearchPlaces(a.hit, b.hit)

function coverageFilter(part: BuildPart, versionKey: string) {
  const { resultNumber, first, last } = part.fragmentRange
  return {
    must: [
      match('versionKey', versionKey),
      match('resultNumber', resultNumber),
      match('batchId', `${part.operationId}/${part.partId}`),
      { key: 'position', range: { gte: first, lte: last } },
    ],
  }
}

/**
 * Verify coverage from acknowledged ranges, not approximate counts or returned payloads.
 * @param build The one answering base, never a union of different model generations.
 * @param source The verified current source, including original positions of all kinds.
 * @param kind The optional requested kind.
 * @returns Exact positions for coverage and searchable points for this source only.
 */
function coveredSource(
  build: KnowledgeBaseBuild | undefined,
  source: SearchSource,
  kind: FragmentKind | undefined,
) {
  const positions = new Set<number>()
  const points: SavedPoint[] = []
  const confirmed: ReturnType<typeof coverageFilter>[] = []
  const { version, resultNumber, title, fragments } = source
  if (!build) return { positions, points, confirmed }
  for (const part of build.parts) {
    if (part.state !== 'read' || part.version.materialId !== version.materialId) continue
    const portion = prepareLocalPortion(build.base, part, source)
    if (!portion) continue
    let versionKey: string | undefined
    for (const { point } of portion.passages) {
      const { payload } = point
      const fragment = fragments[payload.position]
      assert(fragment, 'A prepared part must address one verified whole fragment')
      positions.add(payload.position)
      if (kind !== undefined && kind !== payload.fragmentKind) continue
      versionKey = payload.versionKey
      points.push({ point, hit: { ...fragment, version, resultNumber, title, foundBy: 'meaning' } })
    }
    if (versionKey) confirmed.push(coverageFilter(part, versionKey))
  }
  return { positions, points, confirmed }
}

/**
 * Intersect the actual admitted material basis with acknowledged portions, not Qdrant's contents.
 * @param history Readable course build records from the same opening.
 * @param snapshot Verified full fragments, before the optional kind restriction.
 * @param kind Optional restriction on searchable fragment kind.
 * @returns Read-only status and the exact prefilter/point proof for the answering base.
 */
export function prepareIndexedSearch(
  history: BuildHistory,
  snapshot: EligibleMaterialSnapshot,
  kind: FragmentKind | undefined,
) {
  const build = answeringBuild(history)
  const answering = build?.answering
  const points = new Map<string, SavedPoint>()
  const keys = new Set<string>()
  const confirmed: ReturnType<typeof coverageFilter>[] = []
  const coverage = new Map<string, Set<number>>()
  const sources = snapshot.sources.map((source) => {
    const { version, resultNumber, title, fragmentCount } = source
    const saved = coveredSource(answering, source, kind)
    const { positions } = saved
    coverage.set(version.materialId, positions)
    confirmed.push(...saved.confirmed)
    for (const savedPoint of saved.points) {
      points.set(savedPoint.point.id, savedPoint)
      keys.add(savedPoint.point.payload.fragmentKey)
    }
    return { version, resultNumber, title, fragmentCount, indexedCount: positions.size }
  })
  const status = { build, sources, hasGaps: snapshot.gaps.length > 0 }
  const view = (unavailable: boolean) => answeringView(status, unavailable)
  if (!answering || confirmed.length === 0) return { view, indexed: undefined }
  const { courseId, baseNumber, model } = answering.base
  const must = [match('courseId', courseId), match('baseNumber', baseNumber), { should: confirmed }]
  if (kind !== undefined) must.push(match('fragmentKind', kind))
  return {
    view,
    indexed: {
      courseId,
      collection: localCollection(answering.base),
      model,
      filter: { must },
      count: keys.size,
      covered: ({ version, position }: Pick<RankedHit, 'version' | 'position'>) =>
        coverage.get(version.materialId)?.has(position) === true,
      /**
       * Reject the entire observation if a foreign or malformed group could have displaced a hit.
       * @param groups Bounded, typed groups from the exact native grouped query.
       * @param earlier Groups already proved by the preceding native rank window.
       * @returns Ranked verified complete fragments, or no usable observation.
       */
      resolve(groups: Group[], earlier: ScoredPassage[]) {
        const used = new Set(earlier.map(({ key }) => key))
        const accepted = [...earlier]
        for (const {
          id,
          hits: [candidate],
        } of groups) {
          const saved = points.get(candidate.id)
          if (!saved || used.has(id)) return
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
