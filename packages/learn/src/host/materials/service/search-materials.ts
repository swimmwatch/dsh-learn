import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { FragmentKind } from '../../../shared/source-reference.ts'
import type {
  MaterialGapView,
  SourceLocator,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'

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
type SearchSource = {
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
  scope: Scope,
  signal: AbortSignal,
) => Promise<
  | SearchReadFailure
  | {
      kind: 'readable'
      value: EligibleMaterialSnapshot
      checkCurrent(): SearchReadFailure | undefined
      previewBasis: { generation: number; isCurrent(): boolean }
    }
>

const MAX_QUERY = 200
const DEFAULT_LIMIT = 20
const MAX_LIMIT = 50
export const MATERIAL_SEARCH_HELP = `Search current read material in one course by query (1–${String(MAX_QUERY)} characters after trimming), optional materialId and fragmentKind, and limit (1–${String(MAX_LIMIT)}, default ${String(DEFAULT_LIMIT)}). Returns whole hits with provenance and unread gaps.`
const REASON = 'База знаний ещё не построена. Постройте её для поиска по смыслу.'
const tokenize = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
const orderId = (left: string, right: string) => Number(left > right) - Number(left < right)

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
  if (limit > MAX_LIMIT) return invalid('limit', 'too-large', MAX_LIMIT)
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
 * @returns Ranked, whole fragments with no score in the product payload.
 */
function matches(sources: EligibleMaterialSnapshot['sources'], query: string) {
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
    .map(({ hit }) => hit)
}

/**
 * @param snapshot The current, verified search basis.
 * @param query The validated search query.
 * @returns Unframed word matches and metadata for all eligible read sources and unread gaps.
 */
export function searchMaterialWords(snapshot: EligibleMaterialSnapshot, query: string) {
  const { sources, gaps } = snapshot
  return {
    fragments: matches(sources, query),
    searchMode: 'words',
    knowledgeBase: {
      state: 'none',
      model: null,
      operationId: null,
      expectedSeconds: null,
      reason: REASON,
      sources: sources.map(({ version, title, fragmentCount }) => ({
        version,
        title,
        indexedCount: 0,
        fragmentCount,
      })),
    },
    nextOffset: null,
    gaps,
  } as const
}
