import { recordId } from '../../../shared/record-id.ts'
import type {
  LearnMaterialReadListRequest,
  MaterialView,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'
import type { AnsweringBaseView } from '../model/knowledge-base-view.ts'
import type { MaterialSnapshot } from './material-ports.ts'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

type Snapshot =
  | (Extract<MaterialSnapshot, { kind: 'readable' }> & { courseId: string })
  | Exclude<MaterialSnapshot, { kind: 'readable' }>
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }

export type MaterialListReader = (courseId: string) => Snapshot | Promise<Snapshot>

const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' } as const
const invalid = (field: string, reason: ValidationIssue['reason'], limit: number | null = null) =>
  ({ kind: 'invalid-input', issues: [{ path: `request.${field}`, reason, limit }] }) as const

function pageIssue(courseId: string, offset: number, limit: number) {
  if (!recordId.safeParse(courseId).success) return invalid('courseId', 'format')
  if (!Number.isSafeInteger(offset)) return invalid('offset', 'format')
  if (offset < 0) return invalid('offset', 'too-small', 0)
  if (!Number.isSafeInteger(limit)) return invalid('limit', 'format')
  if (limit < 1) return invalid('limit', 'too-small', 1)
  if (limit > MAX_LIMIT) return invalid('limit', 'too-large', MAX_LIMIT)
}

function decisionNeeded({ state, gaps, versions }: MaterialView) {
  if (state === 'excluded') return false
  // An answered replace/postpone gap is not unasked, even though it still blocks readiness.
  const unanswered = gaps.some(({ decision }) => decision === null)
  return unanswered || versions.some(({ state }) => state === 'proposed')
}

const lexicalOrder = (left: string, right: string) => Number(left > right) - Number(left < right)

function orderedItems(items: readonly MaterialView[], request: LearnMaterialReadListRequest) {
  const { state, completeness, addedBy } = request
  return items
    .filter((item) => {
      if (state !== undefined && item.state !== state) return false
      if (completeness !== undefined && item.completeness !== completeness) return false
      return addedBy === undefined || item.addedBy === addedBy
    })
    .map((item) => ({ item, rank: decisionNeeded(item) ? 0 : 1 }))
    .sort((left, right) => {
      // The records carry canonical UTC ISO timestamps and canonical material IDs.
      const byTime = lexicalOrder(left.item.addedAt, right.item.addedAt)
      const byId = lexicalOrder(left.item.materialId, right.item.materialId)
      return left.rank - right.rank || byTime || byId
    })
}

function pageFor(
  items: MaterialView[],
  total: number,
  offset: number,
  limit: number,
  knowledgeBase: AnsweringBaseView,
) {
  return {
    items,
    total,
    offset,
    limit,
    hasMore: offset + items.length < total,
    knowledgeBase,
  } as const
}

/**
 * @param read A metadata-only capture of one course.
 * @param request The addressed material page request.
 * @param base The course-wide acknowledged base view, unaffected by paging and filters.
 * @returns One page or a typed refusal, without exposing source contents.
 */
export async function listMaterials(
  read: MaterialListReader,
  request: LearnMaterialReadListRequest,
  base?: () => Promise<AnsweringBaseView>,
) {
  const { courseId, offset = 0, limit = DEFAULT_LIMIT } = request
  const issue = pageIssue(courseId, offset, limit)
  if (issue) return issue
  const snapshot = await read(courseId)
  if (snapshot.kind === 'storage-unavailable') return snapshot
  if (snapshot.kind === 'unreadable') {
    if (snapshot.reason === 'missing') return { kind: 'course-not-found', courseId } as const
    return unavailable
  }
  if (snapshot.courseId !== courseId) return unavailable
  const selected = orderedItems(snapshot.items, request)
  const items = selected.slice(offset, offset + limit).map(({ item }) => item)
  const knowledgeBase = base ? await base() : emptyBase
  return {
    kind: 'page',
    page: pageFor(items, selected.length, offset, limit, knowledgeBase),
  } as const
}

const emptyBase: AnsweringBaseView = {
  state: 'none',
  model: null,
  sources: [],
  operationId: null,
  expectedSeconds: null,
  reason: null,
}
