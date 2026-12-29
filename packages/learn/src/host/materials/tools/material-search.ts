import assert from 'node:assert/strict'

import { boundedToolPage, CourseToolError, MATERIAL_TEXT } from '../../library/index.ts'
import {
  materialSearchInput,
  type MaterialSearchRequest,
  type ReadEligibleMaterials,
  searchMaterialWords,
} from '../service/search-materials.ts'
import { MATERIAL_READ } from './material-tool-requests.ts'

type Page = ReturnType<typeof searchMaterialWords>
type Hit = Page['fragments'][number]
type Address = Pick<Hit, 'version' | 'resultNumber' | 'position'>
type Fits = (hits: Hit[], gapCount: number, sourceCount: number) => boolean
const NEXT = `explain the words fallback once, including why and what will help; before relying on a hit, read around its version and position with ${MATERIAL_TEXT} and check the result number; a missed hit does not prove absence, so try other words or read the section`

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

/**
 * Skip nonfitting hits without consuming their requested slots. Reserve space to name a gap and
 * source if possible, and never let excess metadata starve an otherwise fitting leading match.
 * @param page Ranked whole hits with the complete source and gap metadata.
 * @param limit The maximum number of matches to include, not a limit on candidates considered.
 * @returns A native frame without a cursor, with any size omissions announced before the data.
 */
function frameSearch(page: Page, limit: number) {
  const { fragments: ranked, gaps, knowledgeBase } = page
  const { sources } = knowledgeBase
  const frame = (fragments: Hit[], gapCount: number, sourceCount: number, next: string) =>
    boundedToolPage(
      `${MATERIAL_READ}:search`,
      {
        ...page,
        fragments,
        gaps: gaps.slice(0, gapCount),
        knowledgeBase: { ...knowledgeBase, sources: sources.slice(0, sourceCount) },
      },
      next,
    )
  const full = frame(
    ranked.slice(0, limit),
    gaps.length,
    sources.length,
    hint(0, 0, undefined, ranked.length > limit),
  )
  if (full) return full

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
  return result
}

/**
 * Native admission and the same opening's metadata guard must both hold at answer release.
 * @param read Repository for the confirmed search basis and its release guard.
 * @param request Closed native search variant.
 * @param signal Invocation and store lifetime.
 * @param requireLive Final native caller check after the asynchronous read.
 * @returns A bounded native words response or a classified native error.
 */
export async function readMaterialSearch(
  read: ReadEligibleMaterials,
  request: MaterialSearchRequest,
  signal: AbortSignal,
  requireLive: () => void,
) {
  const input = materialSearchInput(request)
  if (input.kind !== 'valid') throw new CourseToolError(input)
  const search = await read(input.scope, signal)
  signal.throwIfAborted()
  requireLive()
  if (search.kind !== 'readable') throw new CourseToolError(search)
  // The actual course queue may start a deciding write before the read returns to this handler.
  const failure = search.checkCurrent()
  if (failure) throw new CourseToolError(failure)
  return frameSearch(searchMaterialWords(search.value, input.query), input.limit)
}
