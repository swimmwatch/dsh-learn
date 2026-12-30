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
  ): Promise<KnowledgeBase>
  decide(operation: BuildOperation, signal: AbortSignal): Promise<void>
}

/**
 * Only a confirmed part supplies counts. The base, not the last technical operation put,
 * decides publication. Each write must finish before the next dispatch; never catch an
 * uncertain ACK and try the next write.
 * @param records The same opening's observed native puts.
 * @param build The exact build rejoined by the admission fence under the course queue.
 * @param partId The portion already verified by the internal result consumer.
 * @param signal The captured admission's combined cancellation.
 * @param requireCurrent Recheck that admission immediately before each dispatch.
 * @returns Whether this result confirmed a portion, published the base, or was not applicable.
 */
export async function publishKnowledgeBasePortion(
  records: PortionWrites,
  build: KnowledgeBaseBuild,
  partId: string,
  signal: AbortSignal,
  requireCurrent: () => void,
) {
  const { base, operation, parts } = build
  const selected = parts.find((part) => part.partId === partId)
  if (!selected) return { kind: 'unexpected-portion' } as const
  const next = parts.find(({ state }) => state !== 'read')
  const updatedAt = new Date().toISOString()
  let confirmed = parts
  if (selected.state !== 'read') {
    if (selected !== next || selected.state !== 'processing')
      return { kind: 'unexpected-portion' } as const
    const finished = { ...selected, state: 'read', updatedAt } as const
    requireCurrent()
    await records.recordPart(finished, signal)
    confirmed = parts.map((part) => (part === selected ? finished : part))
  }
  requireCurrent()
  const progress = await records.recordProgress(base, confirmed, updatedAt, signal)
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
      finishedAt: completedAt,
    },
    signal,
  )
  return { kind: 'published', partId } as const
}

/**
 * Record a definite failure before the point write; retain all earlier confirmed portions.
 * @param records The same opening's observed deciding writer.
 * @param build The live joined operation; confirmed parts are never rewritten.
 * @param partId The exact unfinished portion.
 * @param detail The observed pre-upsert failure, without raw response data.
 * @param signal The captured admission's combined cancellation.
 * @param requireCurrent Recheck before each of the separately acknowledged writes.
 * @returns A terminal failure only after its native acknowledgement.
 */
export async function failLocalPortion(
  records: Pick<PortionWrites, 'decide' | 'recordPart'>,
  build: KnowledgeBaseBuild,
  partId: string,
  detail: string,
  signal: AbortSignal,
  requireCurrent: () => void,
) {
  const { operation, parts } = build
  const part = parts.find(({ state }) => state !== 'read')
  if (part?.partId !== partId) return { kind: 'unexpected-portion' } as const
  const updatedAt = new Date().toISOString()
  if (part.state === 'processing') {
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
        reason: 'processor-unavailable',
        detail,
        stepIds: [],
      },
      updatedAt,
    },
    signal,
  )
  return { kind: 'failed', partId } as const
}
