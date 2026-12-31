import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { FragmentKind } from '../../../shared/source-reference.ts'
import type {
  MaterialGapView,
  SourceLocator,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'
import type { BuildSource } from '../model/knowledge-base.ts'
import type { AnsweringBaseView } from '../model/knowledge-base-view.ts'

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
export type SearchSource = {
  version: Version
  resultNumber: number
  title: string
  fragmentCount: number
  fragments: readonly Fragment[]
}
export type EligibleMaterialSnapshot = {
  sources: readonly SearchSource[]
  gaps: readonly MaterialGapView[]
}
export type SearchReadFailure =
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
  | { kind: 'entity-not-found'; entity: 'material'; id: string }
  | {
      kind: 'content-unavailable'
      entity: 'material-version'
      id: string
      reason: RecordReadReason | 'erased' | 'missing'
    }
export type ReadEligibleMaterials = (
  scope: Pick<Scope, 'courseId' | 'materialId'>,
  signal: AbortSignal,
) => Promise<
  | SearchReadFailure
  | {
      kind: 'readable'
      value: EligibleMaterialSnapshot
      firstBuildWithoutRequest?(): boolean
      planNeedsFragment?(source: SearchSource, fragment: Fragment): boolean
      checkCurrent(): SearchReadFailure | undefined
      buildCurrent?(pins: readonly BuildSource[]): boolean
      cleanupCurrent?(pins: readonly (Version & { resultNumber: number })[]): boolean
      readPinned?(
        pin: BuildSource,
        signal: AbortSignal,
        purpose?: 'cleanup' | 'retirement',
      ): Promise<SearchSource | undefined>
      previewBasis: { generation: number; isCurrent(): boolean }
    }
>

const MAX_QUERY = 200
const DEFAULT_LIMIT = 20
export const MAX_SEARCH_MATCHES = 50
export const MATERIAL_SEARCH_HELP = `Search current read material in one course by query (1–${String(MAX_QUERY)} characters after trimming), optional materialId and fragmentKind, and limit (1–${String(MAX_SEARCH_MATCHES)}, default ${String(DEFAULT_LIMIT)}). Returns whole hits with provenance and unread gaps.`
const tokenize = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
const fragmentWords = new WeakMap<Fragment, { text: string; words: Set<string> }>()
type Hit = Fragment & Pick<SearchSource, 'version' | 'title' | 'resultNumber'>
export type RankedHit = Hit & { foundBy: 'meaning' | 'words' }
export const compareSearchPlaces = (left: Hit, right: Hit) =>
  Number(left.version.materialId > right.version.materialId) -
    Number(left.version.materialId < right.version.materialId) || left.position - right.position

function invalid(field: string, reason: ValidationIssue['reason'], limit: number | null = null) {
  return { kind: 'invalid-input', issues: [{ path: `request.${field}`, reason, limit }] } as const
}

function checkQuery(query: string) {
  const start = query.search(/[^\p{White_Space}\uFEFF]/u)
  if (start === -1) return invalid('query', 'empty')
  let end = query.length
  while (/[\p{White_Space}\uFEFF]/u.test(query.charAt(end - 1))) end--
  const trimmed = query.slice(start, end)
  if (trimmed.length > MAX_QUERY * 2) return invalid('query', 'too-long', MAX_QUERY)
  if (Array.from(trimmed).length > MAX_QUERY) return invalid('query', 'too-long', MAX_QUERY)
  return trimmed
}

/**
 * Validate the typed search request before giving the repository only its scope, not the query.
 * @param request Closed search variant after wire validation.
 * @returns The normalized search terms and bounds or a typed validation failure.
 */
export function materialSearchInput(request: MaterialSearchRequest) {
  const query = checkQuery(request.query)
  if (typeof query !== 'string') return query
  const limit = request.limit ?? DEFAULT_LIMIT
  if (!Number.isSafeInteger(limit)) return invalid('limit', 'format')
  if (limit < 1) return invalid('limit', 'too-small', 1)
  if (limit > MAX_SEARCH_MATCHES) return invalid('limit', 'too-large', MAX_SEARCH_MATCHES)
  const { courseId, materialId, fragmentKind } = request
  const scope = {
    courseId,
    ...(materialId !== undefined && { materialId }),
    ...(fragmentKind !== undefined && { fragmentKind }),
  }
  return { kind: 'valid', scope, query, limit } as const
}

/**
 * Rank exact case-insensitive Unicode words by distinct overlap. Position is the original offset;
 * neither kind filtering nor omitting a nonfitting hit changes the address for a text read.
 * @param sources The confirmed read content, already restricted for this call.
 * @param query The normalized search query.
 * @param accepts Whether this read fragment belongs to the word-search remainder.
 * @returns Ranked, whole fragments with no score in the product payload.
 */
function matches(
  sources: EligibleMaterialSnapshot['sources'],
  query: string,
  accepts: (hit: Hit) => boolean,
) {
  const words = [...new Set(tokenize(query))]
  return sources
    .flatMap(({ version, title, resultNumber, fragments }) =>
      fragments.flatMap((fragment) => {
        const hit = { ...fragment, version, title, resultNumber, foundBy: 'words' as const }
        if (!accepts(hit)) return []
        let prepared = fragmentWords.get(fragment)
        if (prepared?.text !== fragment.text) {
          prepared = { text: fragment.text, words: new Set(tokenize(fragment.text)) }
          fragmentWords.set(fragment, prepared)
        }
        let count = 0
        for (const word of words) if (prepared.words.has(word)) count++
        return [{ count, hit }]
      }),
    )
    .filter(({ count }) => count > 0)
    .sort((left, right) => right.count - left.count || compareSearchPlaces(left.hit, right.hit))
    .map(({ hit }) => hit)
}

/**
 * @param snapshot The current, verified search basis.
 * @param query The validated search query.
 * @param kind The optional kind restriction, applied before word matching.
 * @param knowledgeBase The current acknowledgment-derived status.
 * @param meaning The verified semantic matches and their coverage, absent on fallback.
 * @param meaning.hits Whole fragments in verified semantic rank order.
 * @param meaning.covered Whether a whole passage participated in semantic search.
 * @returns Whole semantic matches followed by words from the unindexed read remainder.
 */
export function rankMaterialSearch(
  snapshot: EligibleMaterialSnapshot,
  query: string,
  kind: FragmentKind | undefined,
  knowledgeBase: AnsweringBaseView,
  meaning?: { hits: RankedHit[]; covered: (hit: Hit) => boolean },
) {
  const { sources, gaps } = snapshot
  const words = matches(sources, query, (hit) => {
    if (kind !== undefined && hit.fragmentKind !== kind) return false
    return !meaning?.covered(hit)
  })
  return {
    fragments: meaning ? [...meaning.hits, ...words] : words,
    searchMode: meaning ? 'meaning' : 'words',
    knowledgeBase,
    nextOffset: null,
    gaps,
  } as const
}
