import {
  buildActivity,
  type BuildHistory,
  countBuildParts,
  type KnowledgeBaseBuild,
} from '../model/knowledge-base.ts'

const FIRST_OFFSET = 0
const DEFAULT_LIMIT = 10

type Filters = {
  courseId?: string | undefined
  moduleId?: string | undefined
  operationId?: string | undefined
  offset?: number | undefined
  limit?: number | undefined
}
type MissingOperation = { kind: 'entity-not-found'; entity: 'operation'; id: string }
type MissingCourse = { kind: 'course-not-found'; courseId: string }
type DeletingCourse = { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
type ReadPorts = {
  readTitle(courseId: string): { kind: 'admitted'; title: string } | MissingCourse | DeletingCourse
  admitRead(courseId: string): () => BuildHistory
}
type OperationPage = {
  items: ReturnType<typeof summary>[]
  total: number
  offset: number
  limit: number
  hasMore: boolean
  details: ReturnType<typeof buildOperationDetails> | null
}
type Outcome =
  { kind: 'page'; page: OperationPage } | MissingOperation | MissingCourse | DeletingCourse

function summary({ operation, parts }: KnowledgeBaseBuild, title: string, sessionId: string) {
  const { operationId, kind, courseId, state, stopReason, failure, updatedAt } = operation
  return {
    operationId,
    kind,
    courseId,
    title,
    state,
    stopReason,
    failureReason: failure?.reason ?? null,
    closeReason: operation.closure?.reason ?? null,
    partCounts: countBuildParts(parts),
    ...buildActivity(operation, sessionId),
    updatedAt,
  }
}

/**
 * Addressed detail adds unfinished portions and reported outcome, not internal write evidence.
 * @param build The one admitted build selected by the request.
 * @param title Its current course title.
 * @param sessionId The calling chat for the relative executor label.
 * @returns The public operation view.
 */
export function buildOperationDetails(build: KnowledgeBaseBuild, title: string, sessionId: string) {
  const { failureReason, ...head } = summary(build, title, sessionId)
  const { subject, outcome, actualCost, createdAt } = build.operation
  const parts = build.parts
    .filter(({ state }) => state !== 'read')
    .map((part) => ({
      kind: 'processing' as const,
      partId: part.partId,
      version: part.version,
      locator: part.locator,
      state: part.state,
      unreadReason: part.unreadReason,
      outcomeCheckable: null,
    }))
  return {
    ...head,
    subject,
    outcome,
    actualCost,
    createdAt,
    parts,
    // Use confirmed counts for the explanation instead of the stored diagnostic.
    failure:
      failureReason === null
        ? null
        : {
            reason: failureReason,
            detail: `The knowledge-base build did not finish. Unfinished parts for semantic search: ${head.partCounts.unfinished.toString()}.`,
            stepIds: [],
          },
    exportedPackage: null,
  }
}

function order({ operation: a }: KnowledgeBaseBuild, { operation: b }: KnowledgeBaseBuild) {
  const unfinishedFirst = Number(a.state === 'done') - Number(b.state === 'done')
  return (
    unfinishedFirst ||
    b.createdAt.localeCompare(a.createdAt) ||
    a.operationId.localeCompare(b.operationId)
  )
}

/**
 * @param builds The same addressed history used by the operations tool.
 * @param title Its current course title.
 * @param sessionId The calling conversation for the relative executor.
 * @returns Only unfinished, unclosed operation summaries for the course snapshot.
 */
export function unfinishedBuilds(builds: BuildHistory['builds'], title: string, sessionId: string) {
  return builds
    .filter(({ operation }) => operation.state !== 'done' && operation.closure === null)
    .sort(order)
    .map((build) => summary(build, title, sessionId))
}

const missing = (id: string): MissingOperation => ({
  kind: 'entity-not-found',
  entity: 'operation',
  id,
})

function pageOf(
  { offset = FIRST_OFFSET, limit = DEFAULT_LIMIT }: Filters,
  items: OperationPage['items'] = [],
  total = 0,
  details: OperationPage['details'] = null,
): Outcome {
  return {
    kind: 'page',
    page: { items, details, offset, limit, total, hasMore: offset + limit < total },
  }
}

function readPage(
  builds: KnowledgeBaseBuild[],
  title: string,
  sessionId: string,
  filters: Filters,
) {
  const { operationId, offset = FIRST_OFFSET, limit = DEFAULT_LIMIT } = filters
  if (operationId === undefined) {
    const ordered = [...builds].sort(order)
    const items = ordered
      .slice(offset, offset + limit)
      .map((build) => summary(build, title, sessionId))
    return pageOf(filters, items, ordered.length)
  }
  const addressed = builds.find(({ operation }) => operation.operationId === operationId)
  if (!addressed) return missing(operationId)
  const items = offset === FIRST_OFFSET ? [summary(addressed, title, sessionId)] : []
  return pageOf(filters, items, 1, buildOperationDetails(addressed, title, sessionId))
}

/**
 * Gate build facts after profile admission and immediately before projecting or releasing an answer.
 * @param ports Same-opening course authority and acknowledged local build history.
 * @returns The scoped read and a release fence that does not read build history.
 */
export function bindReadBuildOperations(ports: ReadPorts) {
  // An addressed detail can already hold current course authority when framing the answer.
  const requireSettled = (courseId: string) => {
    ports.admitRead(courseId)
  }
  return {
    read(filters: Filters, sessionId: string): Outcome {
      const { courseId, moduleId, operationId } = filters
      if (courseId === undefined) return operationId ? missing(operationId) : pageOf(filters)

      const course = ports.readTitle(courseId)
      if (course.kind === 'course-not-found' && operationId) return missing(operationId)
      if (course.kind !== 'admitted') return course
      // A module selects preparation operations only; this opening has no such builds.
      if (moduleId !== undefined) return operationId ? missing(operationId) : pageOf(filters)

      const readHistory = ports.admitRead(courseId)
      const { builds } = readHistory()
      return readPage(builds, course.title, sessionId, filters)
    },
    checkRelease(courseId: string) {
      const course = ports.readTitle(courseId)
      // A retained answer needs current authority but never a replacement history snapshot.
      if (course.kind === 'admitted') requireSettled(courseId)
      return course
    },
    requireSettled,
  }
}
