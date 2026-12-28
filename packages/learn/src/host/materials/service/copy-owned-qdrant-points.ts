type PointId = string | number
type Vector = readonly number[]
type Point = Readonly<{
  id: PointId
  vector: Vector
  payload: Readonly<Record<string, unknown>> | null
}>
type Collection = Readonly<{
  name: string
  vectorSize: number
  configuration: Readonly<Record<string, unknown>>
}>

type Count = (collection: string, signal: AbortSignal) => Promise<number>
type Source = {
  // This inventory includes only proved-owned collections, not a prefix match or the trial collection.
  collections(signal: AbortSignal): Promise<readonly Collection[]>
  count: Count
  scroll(
    collection: string,
    options: Readonly<{ offset: PointId | null; withVector: true; withPayload: true }>,
    signal: AbortSignal,
  ): Promise<{ points: readonly Point[]; next: PointId | null }>
}
type Destination = {
  // Create exclusively and acknowledge writes only after the vector store has applied them.
  create(collection: Collection, signal: AbortSignal): Promise<void>
  write(collection: string, points: readonly Point[], signal: AbortSignal): Promise<void>
  count: Count
  query(
    collection: string,
    trial: Pick<Point, 'id' | 'vector'>,
    signal: AbortSignal,
  ): Promise<readonly { id: PointId; score: number }[]>
}

export class PointCopyFailure extends Error {
  readonly reason: 'point-copy-mismatch' | 'trial-search-mismatch'

  constructor(reason: 'point-copy-mismatch' | 'trial-search-mismatch') {
    super(reason)
    this.reason = reason
  }
}

const requireCopy = (condition: boolean) => {
  if (!condition) throw new PointCopyFailure('point-copy-mismatch')
}

function validId(id: PointId) {
  return typeof id === 'string' ? id.length > 0 : Number.isSafeInteger(id) && id >= 0
}

function verifyPoints(points: readonly Point[], vectorSize: number) {
  for (const point of points) {
    const vector = point.vector
    requireCopy(validId(point.id) && Array.isArray(vector))
    requireCopy(vector.length === vectorSize && [...vector].every(Number.isFinite))
  }
}

/**
 * Use the source's exact count as an upper bound even if the scroll never terminates.
 * @param collection Already owned, fixed-schema collection to preserve.
 * @param source Read-only serving store.
 * @param destination Fresh successor store.
 * @param signal Bounds the transfer and verification.
 */
async function copyCollection(
  collection: Collection,
  source: Source,
  destination: Destination,
  signal: AbortSignal,
) {
  const { name, vectorSize } = collection
  const expected = await source.count(name, signal)
  requireCopy(Number.isSafeInteger(expected) && expected >= 0)
  signal.throwIfAborted()
  await destination.create(collection, signal)

  let offset: PointId | null = null
  let copied = 0
  let sample: Point | undefined
  const cursors = new Set<PointId>()
  do {
    signal.throwIfAborted()
    const { points, next } = await source.scroll(
      name,
      { offset, withVector: true, withPayload: true },
      signal,
    )
    verifyPoints(points, vectorSize)
    copied += points.length
    requireCopy(copied <= expected)
    if (next !== null) {
      requireCopy(points.length > 0 && validId(next) && !cursors.has(next))
      cursors.add(next)
    }
    if (points.length > 0) {
      sample ??= points[0]
      signal.throwIfAborted()
      await destination.write(name, points, signal)
    }
    offset = next
  } while (offset !== null)

  signal.throwIfAborted()
  requireCopy(copied === expected)
  requireCopy((await source.count(name, signal)) === expected)
  requireCopy((await destination.count(name, signal)) === expected)
  if (sample) await proveTrial(destination, name, sample, signal)
}

async function proveTrial(
  destination: Destination,
  name: string,
  { id, vector }: Point,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  const [found, ...rest] = await destination.query(name, { id, vector }, signal)
  if (rest.length || found?.id !== id || !Number.isFinite(found.score))
    throw new PointCopyFailure('trial-search-mismatch')
}

/**
 * Migrate owned points, not directory files or re-embedded text. The existing process/readiness
 * adapters guard the bound stores; the source stays read-only and the fresh destination unpublished.
 * @param source The serving store's scoped reads and exact counts.
 * @param destination The separately checked stage's scoped writes, counts and ID-filtered trial.
 * @param signal The update lifetime, not the approving chat's lifetime.
 */
export async function copyOwnedQdrantPoints(
  source: Source,
  destination: Destination,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  const collections = await source.collections(signal)
  const names = new Set<string>()
  for (const collection of collections) {
    signal.throwIfAborted()
    const { name, vectorSize } = collection
    requireCopy(name.length > 0 && !names.has(name))
    requireCopy(Number.isSafeInteger(vectorSize) && vectorSize > 0)
    names.add(name)
    await copyCollection(collection, source, destination, signal)
  }
  signal.throwIfAborted()
}
