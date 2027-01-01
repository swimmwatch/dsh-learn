import assert from 'node:assert/strict'

import {
  appendModelData,
  boundedToolPage,
  CourseToolError,
  MATERIAL_TEXT,
} from '../../library/index.ts'
import {
  materialSearchInput,
  type MaterialSearchRequest,
  rankMaterialSearch,
  type ReadEligibleMaterials,
} from '../service/search-materials.ts'
import { MATERIAL_READ } from './material-tool-requests.ts'
import type { bindIndexedMaterialSearch } from './native-indexed-search.ts'

type Page = ReturnType<typeof rankMaterialSearch>
type Hit = Page['fragments'][number]
type Address = Pick<Hit, 'version' | 'resultNumber' | 'position'>
type Fits = (hits: Hit[], gapCount: number, sourceCount: number) => boolean
type IndexedSearch = ReturnType<typeof bindIndexedMaterialSearch>['prepare']
const NEXT = `explain the words fallback once, including why and what will help; before relying on a hit, read around its version and position with ${MATERIAL_TEXT} and check the result number; a missed hit does not prove absence, so try other words or read the section`
const MEANING_NEXT = 'follow Search the answering base in the course onboarding skill'

function hint(gaps: number, sources: number, skipped: Address | undefined, overLimit: boolean) {
  const steps = []
  if (skipped) {
    const {
      version: { materialId, materialVersion },
      resultNumber,
      position,
    } = skipped
    steps.push(
      `some whole hits did not fit; inspect the first skipped hit with ${MATERIAL_TEXT} for materialId ${materialId}, materialVersion ${String(materialVersion)}, offset ${String(position)} and check resultNumber ${String(resultNumber)}`,
    )
  }
  if (overLimit) steps.push('more matches are beyond the requested limit')
  if (gaps || sources)
    steps.push(
      `${String(gaps)} gaps and ${String(sources)} sources omitted to fit; use ${MATERIAL_READ}:list and ${MATERIAL_TEXT} for full details, using the continuation route indicated there when offered`,
    )
  return [...steps, NEXT].join('; ')
}

// Fit whole metadata entries in their original order; adding entries never shrinks the frame.
function fittingPrefix(minimum: number, total: number, fits: (count: number) => boolean) {
  let first = minimum
  let last = total
  while (first < last) {
    const middle = Math.ceil((first + last) / 2)
    if (fits(middle)) first = middle
    else last = middle - 1
  }
  return first
}

function initialDetails(ranked: Hit[], gaps: number, sources: number, fits: Fits) {
  const best = ranked.find((hit) => fits([hit], 0, 0))
  const leading = best ? [best] : []
  if (fits(leading, gaps, sources)) return { gapCount: gaps, sourceCount: sources }
  // Keep the leading usable match and name one whole entry of each metadata kind when it fits.
  const gapCount = gaps > 0 && fits(leading, 1, 0) ? 1 : 0
  const sourceCount = sources > 0 && fits(leading, gapCount, 1) ? 1 : 0
  return { gapCount, sourceCount }
}

function rankNote(boundedRank: boolean, lowerRanksUnchecked: boolean) {
  if (boundedRank) return 'bounded planner ranking, not an exact cutoff; '
  return lowerRanksUnchecked ? 'lower-ranked meaning groups were not checked; ' : ''
}

/**
 * Skip nonfitting hits without consuming their requested slots. Reserve space to name a gap and
 * source if possible, and never let excess metadata starve an otherwise fitting leading match.
 * @param page Ranked whole hits with the complete source and gap metadata.
 * @param limit The maximum number of matches to include, not a limit on candidates considered.
 * @param localMeaning The optional native command handoff, counted in the same frame budget.
 * @param note Qualification about the returned rank, if needed.
 * @returns A bounded native frame without a cursor, or no room for the supplementary handoff.
 */
function frameSearch(page: Page, limit: number, localMeaning?: object, note = '') {
  const { fragments: ranked, gaps, knowledgeBase } = page
  const { sources } = knowledgeBase
  const frame = (fragments: Hit[], gapCount: number, sourceCount: number, next: string) => {
    const plain = boundedToolPage(
      `${MATERIAL_READ}:search`,
      {
        ...page,
        fragments,
        gaps: gaps.slice(0, gapCount),
        knowledgeBase: { ...knowledgeBase, sources: sources.slice(0, sourceCount) },
      },
      `${note}${next}`,
    )
    return plain && localMeaning ? appendModelData(plain, { localMeaning }, MEANING_NEXT) : plain
  }
  const leading = ranked.slice(0, limit)
  const full = frame(
    leading,
    gaps.length,
    sources.length,
    hint(0, 0, undefined, ranked.length > limit),
  )
  if (full) return { result: full, hits: leading, omittedForSize: false }

  // Reserve the longest possible omission hint before measuring candidate pages. The final hint
  // contains only exact counts and one validated address, never source text or a stored title.
  const first = ranked[0]
  const max = Number.MAX_SAFE_INTEGER
  const longest = first && {
    version: { materialId: first.version.materialId, materialVersion: max },
    resultNumber: max,
    position: max,
  }
  const reserve = hint(gaps.length, sources.length, longest, ranked.length > limit)
  const fits = (hits: Hit[], gapCount: number, sourceCount: number) =>
    frame(hits, gapCount, sourceCount, reserve) !== null
  if (localMeaning && !fits([], 0, 0)) return null
  let { gapCount, sourceCount } = initialDetails(ranked, gaps.length, sources.length, fits)

  const hits: Hit[] = []
  let skipped: Hit | undefined
  let considered = 0
  for (const hit of ranked) {
    if (hits.length === limit) break
    considered++
    if (fits([...hits, hit], gapCount, sourceCount)) hits.push(hit)
    else skipped ??= hit
  }
  gapCount = fittingPrefix(gapCount, gaps.length, (count) => fits(hits, count, sourceCount))
  sourceCount = fittingPrefix(sourceCount, sources.length, (count) => fits(hits, gapCount, count))
  const next = hint(
    gaps.length - gapCount,
    sources.length - sourceCount,
    skipped,
    considered < ranked.length,
  )
  const result = frame(hits, gapCount, sourceCount, next)
  // The chosen page fit with the longest hint; its exact counts and address cannot be longer.
  assert(result, 'Measured search page exceeds its reserved frame')
  return { result, hits, omittedForSize: skipped !== undefined }
}

/**
 * Native admission and the same opening's metadata guard must both hold at answer release.
 * @param read Repository for the confirmed search basis and its release guard.
 * @param request Closed native search variant.
 * @param signal Invocation and store lifetime.
 * @param requireLive Final native caller check after the asynchronous read.
 * @param indexed The same-opening answering-base consumer, including words-only outcomes.
 * @returns A bounded native search response or a classified native error.
 */
export async function readMaterialSearch(
  read: ReadEligibleMaterials,
  request: MaterialSearchRequest,
  signal: AbortSignal,
  requireLive: () => void,
  indexed: (
    input: Parameters<IndexedSearch>[0],
    snapshot: Parameters<IndexedSearch>[1],
    cutoff: Parameters<IndexedSearch>[3],
  ) => ReturnType<IndexedSearch>,
) {
  const input = materialSearchInput(request)
  if (input.kind !== 'valid') throw new CourseToolError(input)
  // The verifier needs original positions, including unselected kinds, to prove occurrence IDs.
  const { courseId, materialId, fragmentKind } = input.scope
  const search = await read({ courseId, ...(materialId !== undefined && { materialId }) }, signal)
  signal.throwIfAborted()
  requireLive()
  if (search.kind !== 'readable') throw new CourseToolError(search)
  // The actual course queue may start a deciding write before the read returns to this handler.
  const failure = search.checkCurrent()
  if (failure) throw new CourseToolError(failure)
  const { base, meaning, localMeaning, lowerRanksUnchecked, boundedRank } = indexed(
    input,
    search,
    (base, passages, covered, frame) => {
      const candidates = { hits: passages.map(({ hit }) => hit), covered }
      const page = rankMaterialSearch(search.value, input.query, fragmentKind, base, candidates)
      const partial = frame === 'exact-partial'
      const framed = frameSearch(
        page,
        input.limit,
        undefined,
        rankNote(frame === 'bounded', partial),
      )
      const last =
        partial && framed?.omittedForSize
          ? framed.hits.filter(({ foundBy }) => foundBy === 'meaning').at(-1)
          : framed?.hits[input.limit - 1]
      return passages.find(({ hit }) => hit === last)?.score
    },
  )
  const page = rankMaterialSearch(search.value, input.query, fragmentKind, base, meaning)
  if (localMeaning) {
    const prepared = frameSearch(page, input.limit, localMeaning)
    if (prepared) return prepared.result
  }
  const framed = frameSearch(
    page,
    input.limit,
    undefined,
    rankNote(boundedRank === true, lowerRanksUnchecked === true),
  )
  assert(framed, 'A search without supplemental data must fit its reserved frame')
  return framed.result
}
