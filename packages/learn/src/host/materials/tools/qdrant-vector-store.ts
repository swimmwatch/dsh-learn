import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import type {
  IndexAddress,
  IndexedPortion,
  IndexPoint,
  RankBasis,
  RankPartition,
} from '../model/vector-store.ts'
import { MAX_SEARCH_MATCHES } from '../service/search-materials.ts'
import { EMBEDDING_DIMENSIONS } from './native-local-search-command.ts'
import { bodyBytes, publication, QDRANT_BODY_LIMIT } from './qdrant-publication.ts'
import type {
  IndexReply,
  IndexRequest,
  ProbeStage,
  SetupStage,
  VectorStore,
} from './vector-store.ts'

const collectionPrefix = 'dsh_learn__'
const collectionPath = '/collections/'
const pointWindow = 32
const ok = 200
const notFound = 404
const match = (key: string, value: string | number) => ({ key, match: { value } })
const collection = ({ courseId, baseNumber }: IndexAddress) =>
  `${collectionPrefix}${courseId}__${String(baseNumber)}`
const pathFor = (address: IndexAddress) => `${collectionPath}${collection(address)}`
function collectionSlot(name: string) {
  if (!name.startsWith(collectionPrefix)) return
  const [courseId, ordinal] = name.slice(collectionPrefix.length).split('__')
  const baseNumber = Number(ordinal)
  if (!courseId || !Number.isSafeInteger(baseNumber) || baseNumber < 1) return
  const address = { courseId, baseNumber }
  if (collection(address) === name) return address
}
const body = (reply: IndexReply): unknown =>
  reply?.kind === 'response' && reply.status === ok ? reply.body : undefined
const lookupError = z.object({
  result: z.undefined().optional(),
  status: z.strictObject({ error: z.string() }),
  time: z.number().nonnegative(),
})
const retrieved = z.object({
  result: z.array(z.object({ id: z.string(), payload: z.unknown() })).max(pointWindow),
})
const counted = z.object({ result: z.object({ count: z.number().int().nonnegative() }) })
const inventory = z.object({
  result: z.object({ collections: z.array(z.object({ name: z.string() })) }),
})
const changed = z.object({ result: z.literal(true) })
const completed = z.object({ result: z.object({ status: z.literal('completed') }) })
const exists = z.object({ result: z.object({ exists: z.boolean() }) })
const absent = z.object({ result: z.strictObject({ exists: z.literal(false) }) })
const resultValue = z.object({ result: z.unknown() })
const vectors = { size: EMBEDDING_DIMENSIONS, distance: 'Cosine' }
const config = z.object({
  result: z.object({
    config: z.object({
      params: z.object({
        vectors: z.object({ size: z.literal(EMBEDDING_DIMENSIONS), distance: z.literal('Cosine') }),
      }),
    }),
  }),
})
const pointName = { probe: 'learn' } as const
const found = z.object({
  result: z.object({ points: z.tuple([z.object({ id: z.literal(1), payload: z.unknown() })]) }),
})
const fields = {
  'source-index': 'versionKey',
  'kind-index': 'fragmentKind',
  'portion-index': 'batchId',
} as const
const groupReply = z.object({
  result: z.object({
    groups: z
      .array(
        z.object({
          id: z.string(),
          hits: z.tuple([z.object({ id: z.string(), score: z.number(), payload: z.unknown() })]),
        }),
      )
      .max(MAX_SEARCH_MATCHES),
  }),
})

function missingCollection(reply: IndexReply, address: IndexAddress) {
  if (reply?.kind !== 'response' || reply.status !== notFound) return false
  // Qdrant 1.21 resolves this exact collection before lookup. A bare 404 is not that proof.
  const error = lookupError.safeParse(reply.body).data?.status.error
  return error === `Not found: Collection \`${collection(address)}\` doesn't exist!`
}

function portionFilter({ versionKey, resultNumber, batchId, first, last }: IndexedPortion) {
  return {
    must: [
      match('versionKey', versionKey),
      match('resultNumber', resultNumber),
      match('batchId', batchId),
      { key: 'position', range: { gte: first, lte: last } },
    ],
  }
}

function setup(address: IndexAddress, stage: SetupStage): IndexRequest {
  const path = pathFor(address)
  switch (stage) {
    case 'exists':
      return { method: 'GET', path: `${path}/exists` }
    case 'inspect':
      return { method: 'GET', path }
    case 'create':
      return {
        method: 'PUT',
        path,
        body: { vectors, hnsw_config: { m: 0 }, optimizers_config: { indexing_threshold: 0 } },
      }
    default:
      return {
        method: 'PUT',
        path: `${path}/index?wait=true`,
        body: { field_name: fields[stage], field_schema: 'keyword' },
      }
  }
}

function observeSetup(reply: IndexReply, stage: SetupStage) {
  const data = body(reply)
  if (stage === 'exists') return exists.safeParse(data).data?.result.exists
  const schema = stage === 'inspect' ? config : stage === 'create' ? changed : completed
  const acknowledged = schema.safeParse(data).success
  return acknowledged ? true : undefined
}

function probe(name: string, stage: ProbeStage, vector: number[]): IndexRequest {
  const path = `${collectionPath}${name}`
  switch (stage) {
    case 'create':
      return { method: 'PUT', path, body: { vectors } }
    case 'write':
      return {
        method: 'PUT',
        path: `${path}/points?wait=true`,
        body: { points: [{ id: 1, vector, payload: pointName }] },
      }
    case 'query':
      return {
        method: 'POST',
        path: `${path}/points/query`,
        body: { query: vector, limit: 1, with_payload: true },
      }
    case 'remove':
      return { method: 'DELETE', path }
  }
}

function observeProbe(reply: IndexReply, stage: ProbeStage) {
  const data = body(reply)
  if (stage === 'write') return completed.safeParse(data).success
  if (stage === 'query') {
    const observed = found.safeParse(data).data?.result.points[0].payload
    return isDeepStrictEqual(observed, pointName)
  }
  return changed.safeParse(data).success
}

/**
 * Split the exact admitted point set before a Qdrant filter or its exclusion window grows too large.
 * @param basis The feature-owned scope and points verified against whole saved fragments.
 * @param basis.address The addressed course and base slot.
 * @param basis.candidates Exact scope before partitioning.
 * @param basis.kind Optional fragment-kind restriction.
 * @returns Disjoint partitions with a bounded group count for each request.
 */
function partitions({ address, candidates, kind }: RankBasis): RankPartition[] {
  const batches = new Set(candidates.map(({ portion }) => portion))
  const fitsSingle =
    candidates.length <= 3 * MAX_SEARCH_MATCHES && batches.size <= MAX_SEARCH_MATCHES
  const size = fitsSingle ? candidates.length : MAX_SEARCH_MATCHES
  const result = []
  for (let offset = 0; offset < candidates.length; offset += size) {
    const window = candidates.slice(offset, offset + size)
    const ids = new Set(window.map(({ point }) => point.id))
    const keys = new Set(window.map(({ point }) => point.payload.fragmentKey))
    result.push({ address, kind, candidates: window, ids, count: keys.size })
  }
  return result
}

/**
 * Bind the one native wire adapter. The caller still owns leases and dispatch.
 * @returns The operations available to Learn's native command observer and presenter.
 */
export function qdrantVectorStore(): VectorStore {
  return {
    collection,
    indexPath: (path) =>
      path.startsWith(collectionPath)
        ? collectionSlot(path.slice(collectionPath.length))
        : undefined,
    deleteIndex: (address) => ({ method: 'DELETE', path: pathFor(address) }),
    absence: (address) => ({ method: 'GET', path: `${pathFor(address)}/exists` }),
    observeAbsence: (reply) => absent.safeParse(body(reply)).success,
    observeWitness: (reply, point) =>
      isDeepStrictEqual(resultValue.safeParse(body(reply)).data?.result, [point]),
    setup,
    observeSetup,
    inventory: () => ({ method: 'GET', path: '/collections' }),
    probeName: (previewId) => `dsh_learn_probe__${previewId}`,
    anonymousRefused: (reply) => reply?.kind === 'response' && reply.status === 401,
    observeInventory(reply, name) {
      const observed = inventory.safeParse(body(reply)).data
      return (
        observed !== undefined &&
        !observed.result.collections.some(({ name: occupied }) => occupied === name)
      )
    },
    probe,
    observeProbe,
    publication: (address, reused, obsolete, newVectors) =>
      publication(pathFor(address), reused, obsolete, newVectors),
    bodyBytes,
    bodyLimit: QDRANT_BODY_LIMIT,
    membershipWindow: (ids, offset) => ids.slice(offset, offset + pointWindow),
    readbackWindow: (points, offset) => points.slice(offset, offset + pointWindow),
    observeReadback(reply, points) {
      const observed = retrieved.safeParse(body(reply)).data
      const present = points.filter(({ payload }) => payload !== null)
      if (observed?.result.length !== present.length) return false
      const expected = new Map(present.map(({ id, payload }) => [id, payload]))
      for (const { id, payload } of observed.result) {
        const target = expected.get(id)
        if (!target || !isDeepStrictEqual(target, payload)) return false
        expected.delete(id)
      }
      return true
    },
    membership: (address, ids) => ({
      method: 'POST',
      path: `${pathFor(address)}/points`,
      body: { ids, with_payload: true, with_vector: false },
    }),
    observeMembership(reply, address, ids, expected) {
      if (missingCollection(reply, address)) return { kind: 'absent' }
      const read = retrieved.safeParse(body(reply)).data
      if (!read) return
      const requested = new Set(ids)
      const points = new Map<string, IndexPoint['payload']>()
      for (const { id, payload } of read.result) {
        if (!requested.delete(id)) return
        const witness = expected.get(id)?.find((candidate) => isDeepStrictEqual(candidate, payload))
        if (!witness) return
        points.set(id, witness)
      }
      return { kind: 'present', points }
    },
    count: (address, batchId) => ({
      method: 'POST',
      path: `${pathFor(address)}/points/count`,
      body: {
        exact: true,
        ...(batchId !== undefined && { filter: { must: [match('batchId', batchId)] } }),
      },
    }),
    observeCount: (reply) => counted.safeParse(body(reply)).data?.result.count,
    partitions,
    rankWindowLimit: 8,
    /**
     * @param partition Exact already-admitted partition.
     * @param excluded Groups already proved by preceding requests in this partition.
     * @param vector Verified query vector, omitted from the agent's structural handoff.
     * @returns The existing bounded exact grouped command.
     */
    rank(partition, excluded, vector) {
      const { address, candidates, ids, count, kind } = partition
      const required = new Set(candidates.map(({ portion }) => portion))
      const must = [
        match('courseId', address.courseId),
        match('baseNumber', address.baseNumber),
        { should: [...required].map(portionFilter) },
        ...(kind === undefined ? [] : [match('fragmentKind', kind)]),
        { has_id: [...ids] },
      ]
      const limit = Math.min(MAX_SEARCH_MATCHES, count - excluded.length)
      return {
        method: 'POST',
        path: `${pathFor(address)}/points/query/groups`,
        limit,
        body: {
          ...(vector && { query: vector }),
          group_by: 'fragmentKey',
          group_size: 1,
          limit,
          with_payload: true,
          with_vector: false,
          params: { exact: true },
          filter: {
            must,
            ...(excluded.length > 0 && {
              must_not: [{ key: 'fragmentKey', match: { any: excluded } }],
            }),
          },
        },
      }
    },
    observeRank(reply, partition, limit) {
      const groups = groupReply.safeParse(body(reply)).data?.result.groups
      if (!groups?.length || groups.length > limit) return
      const expected = new Map(partition.candidates.map(({ point }) => [point.id, point.payload]))
      const ranked = []
      for (const {
        id: key,
        hits: [hit],
      } of groups) {
        const payload = expected.get(hit.id)
        if (!payload || !isDeepStrictEqual(payload, hit.payload)) return
        ranked.push({ key, id: hit.id, score: hit.score, payload })
      }
      return ranked
    },
  }
}
