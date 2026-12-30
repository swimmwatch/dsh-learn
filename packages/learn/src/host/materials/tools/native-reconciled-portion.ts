import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import type { IndexPoint, ObservedPoints } from '../service/resolve-indexed-hits.ts'

type Passage = { text: string; point: IndexPoint }
const POINT_WINDOW = 32
const retrieved = z.object({
  result: z.array(z.object({ id: z.string(), payload: z.unknown() })).max(POINT_WINDOW),
})
const updates = z.object({ result: z.array(z.object({ status: z.literal('completed') })) })
const ordinary = z.object({ result: z.object({ status: z.literal('completed') }) })
const match = (key: string, value: string | number) => ({ key, match: { value } })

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

function reusePayload(point: IndexPoint, observed: ObservedPoints | undefined) {
  const prior = observed?.get(point.id)
  if (!prior) return
  const place = identity(point.payload)
  const { batchId, resultNumber, position } = prior
  const equal = isDeepStrictEqual(place, identity(prior))
  if (!equal) return
  // Match the exact previously observed payload in-place, without obtaining or changing vectors.
  const proof = Object.entries({ ...place, batchId, resultNumber, position }).map(([key, value]) =>
    match(key, value),
  )
  return {
    id: point.id,
    operation: {
      set_payload: { filter: { must: [{ has_id: [point.id] }, ...proof] }, payload: point.payload },
    },
  }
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

export type Reused = ReturnType<typeof reusedPassages>['reused']

/**
 * @param obsolete Exact observed prior identities from this same admitted reconciliation.
 * @returns Conditional effect for each identity, already restricted to its exact ID.
 */
export function deleteOperations(obsolete: IndexPoint[]) {
  return obsolete.map(({ id, payload }) => {
    const fields = Object.entries(payload)
      .sort(([left], [right]) => (left < right ? -1 : Number(left > right)))
      .map(([key, value]) => (value === null ? { is_null: { key } } : match(key, value)))
    return { delete: { filter: { must: [{ has_id: [id] }, ...fields] } } }
  })
}

/**
 * Old payloads have already been returned in bounded lookup windows; repeat only changed fields.
 * @param reused The exact re-derived reused points of a single version/result and portion.
 * @returns Compact working data, with no vectors or repeated full payloads.
 */
export function reusedHandoff(reused: Reused) {
  const first = reused[0]
  if (!first) return
  const { batchId, batchSize, resultNumber } = first.operation.set_payload.payload
  const points = reused.map(
    ({
      id,
      operation: {
        set_payload: { payload },
      },
    }) => [id, payload.position, payload.fragmentKind, payload.processingKind] as const,
  )
  return { batchId, batchSize, resultNumber, points }
}

/**
 * @param points Exact points populated by the observed model responses for this portion.
 * @param reused Conditional metadata changes to points whose vectors are already indexed.
 * @param removed Conditional deletes of exact obsolete point identities.
 * @returns The existing upsert or one exact mixed update of the addressed portion.
 */
export function portionUpdate(
  points: (IndexPoint & { vector: number[] })[],
  reused: Reused,
  removed: ReturnType<typeof deleteOperations>,
) {
  if (!reused.length && !removed.length) return { points }
  const updates = [...reused.map(({ operation }) => operation), ...removed]
  return { operations: points.length ? [{ upsert: { points } }, ...updates] : updates }
}

/**
 * Count the metadata envelope without constructing the full JSON string or retaining vectors.
 * @param reused Conditional updates admitted for this portion.
 * @param removed Conditional deletes admitted for this portion.
 * @param hasUpsert Whether new vectors will occupy the first operation.
 * @returns Exact compact bytes before adding the first vector point.
 */
export function portionEnvelopeBytes(
  reused: Reused,
  removed: ReturnType<typeof deleteOperations>,
  hasUpsert: boolean,
) {
  if (!reused.length && !removed.length) return Buffer.byteLength('{"points":[]}')
  let bytes = Buffer.byteLength(
    hasUpsert ? '{"operations":[{"upsert":{"points":[]}}]}' : '{"operations":[]}',
  )
  let operations = Number(hasUpsert)
  for (const { operation } of reused) {
    bytes += Number(operations++ > 0) + Buffer.byteLength(JSON.stringify(operation))
  }
  for (const operation of removed) {
    bytes += Number(operations++ > 0) + Buffer.byteLength(JSON.stringify(operation))
  }
  return bytes
}

/**
 * @param raw Normalized response from the exact native invocation.
 * @param points Number of new vector points in the independent upsert (one operation).
 * @param metadata Number of individual metadata updates and deletes admitted for this portion.
 * @returns Whether every requested update, not merely its HTTP status, completed.
 */
export function completedUpdate(raw: unknown, points: number, metadata: number) {
  if (!metadata) return ordinary.safeParse(raw).success
  const reply = updates.safeParse(raw).data
  return reply?.result.length === metadata + Number(points > 0)
}

/**
 * @param points Exact points of the settled portion, in original fragment/span order.
 * @param offset Start of the next native read window.
 * @returns One bounded metadata request after a conditional update, without returning vectors.
 */
export function verifyPortionWindow(
  points: Array<{ id: string; payload: IndexPoint['payload'] | null }>,
  offset: number,
) {
  const expected = points.slice(offset, offset + POINT_WINDOW)
  const body = { ids: expected.map(({ id }) => id), with_payload: true, with_vector: false }
  return { expected, body }
}

/**
 * @param raw Normalized response from the exact native foreground lookup.
 * @param points The requested exact IDs and expected text-free payloads.
 * @returns True only for exactly all requested stable IDs with their acknowledged new payloads.
 */
export function completePortionWindow(
  raw: unknown,
  points: ReturnType<typeof verifyPortionWindow>['expected'],
) {
  const reply = retrieved.safeParse(raw).data
  const present = points.filter(({ payload }) => payload !== null)
  if (reply?.result.length !== present.length) return false
  const expected = new Map(present.map(({ id, payload }) => [id, payload]))
  for (const { id, payload } of reply.result) {
    const target = expected.get(id)
    if (!target || !isDeepStrictEqual(target, payload)) return false
    expected.delete(id)
  }
  return true
}
