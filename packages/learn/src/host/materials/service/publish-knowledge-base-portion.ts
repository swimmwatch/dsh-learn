import {
  type BuildOperation,
  type BuildPart,
  countBuildParts,
  KNOWLEDGE_BASE,
  type KnowledgeBase,
  type KnowledgeBaseBuild,
} from '../model/knowledge-base.ts'

type PortionWrites = {
  recordPart(value: BuildPart, signal: AbortSignal): Promise<void>
  recordProgress(
    target: KnowledgeBase,
    rows: BuildPart[],
    updatedAt: string,
    signal: AbortSignal,
    operation?: BuildOperation,
    requireCurrent?: () => void,
  ): Promise<KnowledgeBase>
  decide(operation: BuildOperation, signal: AbortSignal): Promise<void>
}

/**
 * Only a confirmed part supplies counts. The base, not the last technical operation put,
 * decides publication. Each write must finish before the next dispatch; never catch an
 * uncertain ACK and try the next write.
 * @param records The same opening's observed native puts.
 * @param build The exact build rejoined by the admission fence under the course queue.
 * @param selected The exact joined marked or confirmed part selected by the deciding scope.
 * @param signal The captured admission's combined cancellation.
 * @param requireCurrent Recheck that admission immediately before each dispatch.
 * @returns Whether this result confirmed a portion, published the base, or was not applicable.
 */
export async function publishKnowledgeBasePortion(
  records: PortionWrites,
  build: KnowledgeBaseBuild,
  selected: BuildPart,
  signal: AbortSignal,
  requireCurrent: () => void,
) {
  const { base, operation, parts } = build
  const { partId } = selected
  const updatedAt = new Date().toISOString()
  let confirmed = parts
  if (selected.state !== 'read') {
    const finished = { ...selected, state: 'read', updatedAt } as const
    requireCurrent()
    await records.recordPart(finished, signal)
    confirmed = parts.map((part) => (part === selected ? finished : part))
  }
  requireCurrent()
  const progress = await records.recordProgress(
    base,
    confirmed,
    updatedAt,
    signal,
    operation,
    requireCurrent,
  )
  const { completedAt } = progress
  if (completedAt === null) return { kind: 'confirmed', partId } as const
  requireCurrent()
  await records.decide(
    {
      ...operation,
      state: 'done',
      processingCounts: countBuildParts(confirmed),
      outcome: { kind: KNOWLEDGE_BASE },
      updatedAt,
      finishedAt: operation.reconciliationSources ? updatedAt : completedAt,
    },
    signal,
  )
  return { kind: 'published', partId } as const
}

export type LocalPortionFailure = {
  detail: string
  reason: 'processor-unavailable' | 'storage-error'
  effect: 'not-dispatched' | 'refused' | 'uncertain'
}

/**
 * Record a proved failure, never clearing a possible point effect or rewriting confirmed portions.
 * @param records The same opening's observed deciding writer.
 * @param build The live joined operation; confirmed parts are never rewritten.
 * @param part The exact joined unfinished part selected by the deciding scope.
 * @param failure The classified failure and exact effect evidence, without raw response data.
 * @param signal The captured admission's combined cancellation.
 * @param requireCurrent Recheck before each of the separately acknowledged writes.
 * @returns A terminal failure only after its native acknowledgement.
 */
export async function failLocalPortion(
  records: Pick<PortionWrites, 'decide' | 'recordPart'>,
  build: KnowledgeBaseBuild,
  part: BuildPart,
  failure: LocalPortionFailure,
  signal: AbortSignal,
  requireCurrent: () => void,
) {
  const { operation, parts } = build
  const { partId } = part
  const updatedAt = new Date().toISOString()
  if (part.state === 'processing' && failure.effect !== 'uncertain') {
    requireCurrent()
    await records.recordPart({ ...part, state: 'not-started', updatedAt }, signal)
  }
  requireCurrent()
  await records.decide(
    {
      ...operation,
      state: 'failed',
      processingCounts: countBuildParts(parts),
      failure: {
        reason: failure.reason,
        detail: failure.detail,
        stepIds: [],
      },
      updatedAt,
    },
    signal,
  )
  return { kind: 'failed', partId } as const
}
