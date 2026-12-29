import { boundedToolPage, CourseToolError, MATERIAL_TEXT } from '../../library/index.ts'
import type { MaterialGapView, SourceLocator, ValidationIssue } from '../../types.ts'

type FragmentKind = 'verbatim' | 'derived'
type Version = { materialId: string; materialVersion: number }
type Fragment = {
  locator: SourceLocator
  fragmentKind: FragmentKind
  processingKind: 'documents' | 'speech' | 'search-data' | 'image-description' | null
  recognised: boolean
  checkOriginal: boolean
  text: string
  imageId: string | null
  position: number
}
export type MaterialSearchRequest = {
  view: 'search'
  courseId: string
  query: string
  materialId?: string
  fragmentKind?: FragmentKind
  limit?: number
}
type Scope = Pick<MaterialSearchRequest, 'courseId' | 'materialId' | 'fragmentKind'>
export type EligibleSearchSource = {
  version: Version
  resultNumber: number
  title: string
  fragments: readonly Fragment[]
}
export type EligibleMaterialSnapshot = {
  sources: readonly EligibleSearchSource[]
  gaps: readonly MaterialGapView[]
}
export type ReadEligibleMaterials = (
  scope: Scope,
  signal: AbortSignal,
) => Promise<EligibleMaterialSnapshot>

const MAX_QUERY = 200
const DEFAULT_LIMIT = 20
const MAX_LIMIT = 50
export const MATERIAL_SEARCH_HELP = `Search current read material in one course by query (1–${String(MAX_QUERY)} characters after trimming), optional materialId and fragmentKind, and limit (1–${String(MAX_LIMIT)}, default ${String(DEFAULT_LIMIT)}). Returns whole hits with provenance and unread gaps.`
const REASON = 'База знаний ещё не построена. Постройте её для поиска по смыслу.'
const NEXT = `explain the words fallback once, including why and what will help; before relying on a hit, read around its version and position with ${MATERIAL_TEXT} and check the result number; a missed hit does not prove absence, so try other words or read the section`
const tokenize = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
const orderId = (left: string, right: string) => Number(left > right) - Number(left < right)

function invalid(field: string, reason: ValidationIssue['reason'], limit: number | null = null) {
  return new CourseToolError({
    kind: 'invalid-input',
    issues: [{ path: `request.${field}`, reason, limit }],
  })
}

function checkQuery(query: string) {
  const start = query.search(/[^\p{White_Space}\uFEFF]/u)
  if (start === -1) throw invalid('query', 'empty')
  let end = query.length
  while (/[\p{White_Space}\uFEFF]/u.test(query.charAt(end - 1))) end--
  const trimmed = query.slice(start, end)
  if (trimmed.length > MAX_QUERY * 2) throw invalid('query', 'too-long', MAX_QUERY)
  if (Array.from(trimmed).length > MAX_QUERY) throw invalid('query', 'too-long', MAX_QUERY)
  return trimmed
}

function checkLimit(limit: number) {
  if (!Number.isSafeInteger(limit)) throw invalid('limit', 'format')
  if (limit < 1) throw invalid('limit', 'too-small', 1)
  if (limit > MAX_LIMIT) throw invalid('limit', 'too-large', MAX_LIMIT)
  return limit
}

/**
 * Rank exact case-insensitive Unicode words by distinct overlap. Positions are assigned by the
 * repository before filtering, so the surrounding text can still be read at the same offset.
 * @param sources The confirmed eligible read content, already restricted for this call.
 * @param query The normalized search query.
 * @param limit The greatest number of whole hits to consider for framing.
 * @returns Ranked, whole fragments with no score in the product payload.
 */
function matches(sources: EligibleMaterialSnapshot['sources'], query: string, limit: number) {
  const words = new Set(tokenize(query))
  return sources
    .flatMap(({ version, title, resultNumber, fragments }) =>
      fragments.map((fragment) => {
        const terms = new Set(tokenize(fragment.text))
        const count = [...words].filter((word) => terms.has(word)).length
        return {
          count,
          hit: { ...fragment, version, title, resultNumber, foundBy: 'words' as const },
        }
      }),
    )
    .filter(({ count }) => count > 0)
    .sort((left, right) => {
      const byId = orderId(left.hit.version.materialId, right.hit.version.materialId)
      return right.count - left.count || byId || left.hit.position - right.hit.position
    })
    .slice(0, limit)
    .map(({ hit }) => hit)
}

/**
 * @param read Repository for the confirmed basis; never sends the query to a storage or vendor API.
 * @param request The closed native search variant.
 * @param signal The invoking chat and opening lifetime.
 * @param requireLive The final native caller check, after asynchronous content verification.
 * @returns A bounded native frame, with no search cursor or partial fragment.
 */
export async function searchMaterials(
  read: ReadEligibleMaterials,
  request: MaterialSearchRequest,
  signal: AbortSignal,
  requireLive: () => void,
) {
  const query = checkQuery(request.query)
  const limit = checkLimit(request.limit ?? DEFAULT_LIMIT)
  const { courseId, materialId, fragmentKind } = request
  const scope = {
    courseId,
    ...(materialId && { materialId }),
    ...(fragmentKind && { fragmentKind }),
  }
  const { sources, gaps } = await read(scope, signal)
  signal.throwIfAborted()
  requireLive()
  const fragments = matches(sources, query, limit)
  const knowledgeBase = {
    state: 'none',
    model: null,
    operationId: null,
    expectedSeconds: null,
    reason: REASON,
    sources: sources.map(({ version, title, fragments: parts }) => ({
      version,
      title,
      indexedCount: 0,
      fragmentCount: parts.length,
    })),
  } as const
  for (let count = fragments.length; count >= 0; count--) {
    const answer = {
      fragments: fragments.slice(0, count),
      searchMode: 'words',
      knowledgeBase,
      nextOffset: null,
      gaps,
    } as const
    const next =
      count < fragments.length
        ? `narrow the search; some whole hits did not fit. Then ${NEXT}`
        : NEXT
    const framed = boundedToolPage('learn_material_read:search', answer, next)
    if (framed) return framed
  }
  // Never claim complete gap coverage if even the metadata cannot fit in a native answer.
  throw new CourseToolError({ kind: 'TOOL_OUTCOME_UNKNOWN' })
}
