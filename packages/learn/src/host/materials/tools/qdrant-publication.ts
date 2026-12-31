import { z } from 'zod'

import type { IndexPoint, ReusedPoint, VectorPoint } from '../model/vector-store.ts'
import type { IndexPublication, IndexReply } from './vector-store.ts'

// Qdrant v1.21.0 service.max_request_size_mb is 32; its REST validator uses MiB.
export const QDRANT_BODY_LIMIT = 32 * 1024 * 1024
const HTTP_OK = 200
const HTTP_UNAUTHORIZED = 401
const HTTP_FORBIDDEN = 403
const HTTP_INSUFFICIENT_STORAGE = 507
const switched = z.object({ result: z.array(z.object({ status: z.literal('completed') })) })
const ordinary = z.object({ result: z.object({ status: z.literal('completed') }) })
const errorReply = z.object({
  result: z.undefined().optional(),
  status: z.strictObject({ error: z.string() }),
  time: z.number().nonnegative(),
})
const middlewareRefusals = new Map([
  [HTTP_UNAUTHORIZED, 'Invalid API key or JWT'],
  [HTTP_FORBIDDEN, 'Invalid JWT, stateful validation failed'],
])
const match = (key: string, value: string | number) => ({ key, match: { value } })

/**
 * Match the original point in place without obtaining or changing the vector.
 * @param reuse Exact observed identity and the admitted new placement.
 * @returns The conditional metadata-only update.
 */
function rewrite(reuse: ReusedPoint) {
  const { id, before, after } = reuse
  const {
    courseId,
    baseNumber,
    versionKey,
    fragmentKey,
    textChecksum,
    textStart,
    textEnd,
    batchId,
    resultNumber,
    position,
  } = before
  const proof = Object.entries({
    courseId,
    baseNumber,
    versionKey,
    fragmentKey,
    textChecksum,
    textStart,
    textEnd,
    batchId,
    resultNumber,
    position,
  }).map(([key, value]) => match(key, value))
  return { set_payload: { filter: { must: [{ has_id: [id] }, ...proof] }, payload: after } }
}

function remove({ id, payload }: IndexPoint) {
  const fields = Object.entries(payload)
    .sort(([left], [right]) => (left < right ? -1 : Number(left > right)))
    .map(([key, value]) => (value === null ? { is_null: { key } } : match(key, value)))
  return { delete: { filter: { must: [{ has_id: [id] }, ...fields] } } }
}

/**
 * Count compact bytes before allocating a request. One over-limit portion cannot be split.
 * @param used Bytes of the envelope and already accepted vector points.
 * @param point One complete vector point; omitted for an envelope-only check.
 * @param first Whether this is the first point in its array.
 * @returns The exact compact size or no admissible request.
 */
export function bodyBytes(used: number, point?: object, first = true) {
  const next =
    point === undefined ? used : used + Number(!first) + Buffer.byteLength(JSON.stringify(point))
  if (next <= QDRANT_BODY_LIMIT) return next
}

function completedWrite(body: unknown, written: number, metadata: number) {
  if (!metadata) return ordinary.safeParse(body).success
  const batch = switched.safeParse(body).data
  return batch?.result.length === metadata + Number(written > 0)
}

function exhausted(body: unknown) {
  const error = errorReply.safeParse(body).data?.status.error
  return error?.startsWith('Insufficient storage: ') === true
}

function observeWrite(reply: IndexReply, written: number, metadata: number) {
  if (reply?.kind !== 'response') return
  const { status, rawBody, body } = reply
  if (status === HTTP_OK) return completedWrite(body, written, metadata) ? 'completed' : undefined
  // These exact middleware failures occur before the Qdrant handler could write any points.
  const refusal = middlewareRefusals.get(status)
  if (refusal !== undefined && rawBody === refusal) return 'refused'
  if (status === HTTP_INSUFFICIENT_STORAGE && exhausted(body)) return 'insufficient-storage'
}

/**
 * Freeze the exact conditional mutations before accepting any new vector for this portion.
 * @param path The adapter's owned index path.
 * @param reused Previously observed spans with unchanged identity and new placement metadata.
 * @param obsolete Exact observed points that the workflow authorized for removal.
 * @param newVectors Whether this portion must contain a vector upsert.
 * @returns A bounded native request, its encoder and a decoder for only its own outcome.
 */
export function publication(
  path: string,
  reused: ReusedPoint[],
  obsolete: IndexPoint[],
  newVectors: boolean,
): IndexPublication {
  const changes = [...reused.map(rewrite), ...obsolete.map(remove)]
  const mixed = changes.length > 0
  let envelopeBytes = Buffer.byteLength(
    !mixed
      ? '{"points":[]}'
      : newVectors
        ? '{"operations":[{"upsert":{"points":[]}}]}'
        : '{"operations":[]}',
  )
  let operations = Number(newVectors)
  for (const change of changes)
    envelopeBytes += Number(operations++ > 0) + Buffer.byteLength(JSON.stringify(change))
  return {
    request: mixed
      ? { method: 'POST', path: `${path}/points/batch?wait=true` }
      : { method: 'PUT', path: `${path}/points?wait=true` },
    envelopeBytes,
    body(points: VectorPoint[]) {
      if (!mixed) return { points }
      return { operations: points.length ? [{ upsert: { points } }, ...changes] : changes }
    },
    observe: (reply, written) => observeWrite(reply, written, changes.length),
  }
}
