import { isDeepStrictEqual } from 'node:util'

import type { SourceLocator } from '../../types.ts'

export const KNOWLEDGE_BASE = 'knowledge-base'
export const SEARCH_DATA = 'search-data'
export const MAX_PORTION_FRAGMENTS = 64

type Version = { materialId: string; materialVersion: number }
export type SearchModel = { processorId: string; location: 'local'; modelName: string }
export type BuildSource = { version: Version; resultNumber: number; fragmentCount: number }
export type BaseRetirement = {
  replacementBaseNumber: number
  replacementOperationId: string
  pointId: string
  pointChecksum: string
  phase: 'attempted' | 'absent'
}
export type KnowledgeBase = {
  courseId: string
  baseNumber: number
  model: SearchModel
  sources: (BuildSource & { indexedCount: number })[]
  operationId: string
  completedAt: string | null
  updatedAt: string
  retirement?: BaseRetirement | undefined
}

export type BuildStart = {
  sessionId: string
  previewId: string
  requestedAt: string
  shown: string
  planVersion: null
  estimate: null
}
type PartCounts = { ready: number; unfinished: number; outcomeUnknown: 0; total: number }
export type BuildOperation = {
  kind: typeof KNOWLEDGE_BASE
  courseId: string
  operationId: string
  baseNumber: number
  subject: { kind: typeof KNOWLEDGE_BASE; model: SearchModel; materials: Version[]; scope: string }
  reconciliationSources?: BuildSource[] | undefined
  starts: BuildStart[]
  state: 'running' | 'stopped' | 'failed' | 'done'
  stopReason:
    | 'learner'
    | 'host-restarted'
    | 'plugin-disabled'
    | 'executor-lost'
    | 'environment-removed'
    | null
  failure: {
    reason: 'storage-error' | 'processor-unavailable' | 'source-file-missing'
    detail: string
    stepIds: []
  } | null
  executorSessionId: null
  lessons: []
  processingCounts: PartCounts
  repairs: []
  actualCost: null
  outcome: { kind: typeof KNOWLEDGE_BASE } | null
  closure: { reason: 'restarted'; at: string } | null
  createdAt: string
  updatedAt: string
  finishedAt: string | null
}
export type BuildPart = {
  operationId: string
  partId: string
  courseId: string
  version: Version
  locator: SourceLocator
  fragmentRange: { resultNumber: number; first: number; last: number }
  processingKind: typeof SEARCH_DATA
  processorId: string
  state: 'not-started' | 'processing' | 'read'
  unreadReason: null
  sends: []
  repeatConfirmationId: null
  contentFileId: null
  imageFileIds: []
  innerGaps: []
  cost: null
  updatedAt: string
}
export type KnowledgeBaseBuild = {
  operation: BuildOperation
  base: KnowledgeBase
  parts: BuildPart[]
  published?: false
}
export type BuildHistory = { builds: KnowledgeBaseBuild[]; lastBaseNumber: number }
export type BuildAdmission = KnowledgeBaseBuild & { kind: 'new' | 'resume' }
export type BuildBasis = { model: SearchModel | null; sources: readonly BuildSource[] }

/**
 * @param base The numbered build whose immutable model and source parts define its basis.
 * @returns Only the stable pins, independent of advancing progress.
 */
export function buildBasis(base: KnowledgeBase): BuildBasis {
  const { model, sources } = base
  return {
    model,
    sources: sources.map(({ version, resultNumber, fragmentCount }) => ({
      version,
      resultNumber,
      fragmentCount,
    })),
  }
}

/**
 * @param build The exact numbered base under the operation.
 * @param basis The retained, ordered pins, without its mutable indexing counts.
 * @returns Whether this is the same model and immutable source basis.
 */
export function matchesBuildBasis(build: KnowledgeBaseBuild, basis: BuildBasis) {
  return isDeepStrictEqual(buildBasis(build.base), { model: basis.model, sources: basis.sources })
}

export const compareBuildOrder = (left: KnowledgeBaseBuild, right: KnowledgeBaseBuild) =>
  left.base.baseNumber - right.base.baseNumber ||
  left.operation.createdAt.localeCompare(right.operation.createdAt)

export const currentBuild = (history: BuildHistory) =>
  [...history.builds].sort(compareBuildOrder).at(-1)

const BUILD_ACTIONS = {
  running: ['stop'],
  stopped: ['resume'],
  failed: ['resume'],
  done: [],
} as const

/**
 * @param operation The acknowledged local state and start history.
 * @param sessionId The calling conversation, never projected as data.
 * @returns The relative executor and actions permitted by that state.
 */
export function buildActivity(operation: BuildOperation, sessionId: string) {
  if (operation.closure) return { executor: 'none', allowedActions: [] } as const
  const { state, starts } = operation
  const ownStart = starts.at(-1)?.sessionId === sessionId
  const conversation = ownStart ? 'this-conversation' : 'other-conversation'
  return {
    executor: state === 'running' ? conversation : 'none',
    allowedActions: [...BUILD_ACTIONS[state]],
  } as const
}

/**
 * @param parts The exact joined plan, including its acknowledged completed portions.
 * @returns Counts from those parts, not the last stored progress projection.
 */
export function countBuildParts(parts: readonly BuildPart[]): PartCounts {
  const ready = parts.filter(({ state }) => state === 'read').length
  return { ready, unfinished: parts.length - ready, outcomeUnknown: 0, total: parts.length }
}
