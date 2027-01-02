import { isDeepStrictEqual } from 'node:util'

import type { IndexPoint, ObservedPoints, ReusedPoint } from '../model/vector-store.ts'

type Passage = { text: string; point: IndexPoint }

function identity({
  courseId,
  baseNumber,
  versionKey,
  fragmentKey,
  textChecksum,
  textStart,
  textEnd,
}: IndexPoint['payload']) {
  return { courseId, baseNumber, versionKey, fragmentKey, textChecksum, textStart, textEnd }
}

function reusePayload(
  point: IndexPoint,
  observed: ObservedPoints | undefined,
): ReusedPoint | undefined {
  const prior = observed?.get(point.id)
  if (!prior) return
  const place = identity(point.payload)
  const equal = isDeepStrictEqual(place, identity(prior))
  if (!equal) return
  return { id: point.id, before: prior, after: point.payload }
}

/**
 * @param passages The exact frozen numbered portion, re-derived from verified saved bytes.
 * @param observed The earlier complete qualified observation tied to this deliberate admission.
 * @returns New model inputs and exact conditional metadata-only updates for reusable spans.
 */
export function reusedPassages(passages: Passage[], observed: ObservedPoints | undefined) {
  const remaining: Passage[] = []
  const reused: NonNullable<ReturnType<typeof reusePayload>>[] = []
  for (const passage of passages) {
    const update = reusePayload(passage.point, observed)
    if (update) reused.push(update)
    else remaining.push(passage)
  }
  return { remaining, reused }
}

/**
 * Old payloads have already been returned in bounded lookup windows; repeat only changed fields.
 * @param reused The exact re-derived reused points of a single version/result and portion.
 * @returns Compact working data, with no vectors or repeated full payloads.
 */
export function reusedHandoff(reused: ReusedPoint[]) {
  const first = reused[0]
  if (!first) return
  const { batchId, batchSize, resultNumber } = first.after
  const points = reused.map(
    ({ id, after }) => [id, after.position, after.fragmentKind, after.processingKind] as const,
  )
  return { batchId, batchSize, resultNumber, points }
}
