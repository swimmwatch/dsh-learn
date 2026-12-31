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
import {
  collection,
  collectionPath,
  disableQuantization,
  indexPath,
  match,
  pathFor,
  qdrantError,
} from './qdrant-wire.ts'
import type {
  BlockedIndexSetup,
  IndexReply,
  IndexRequest,
  IndexSetup,
  IndexSetupAdmission,
  StoreQualification,
  VectorStore,
} from './vector-store.ts'

const pointWindow = 32
const ok = 200
const notFound = 404
const body = (reply: IndexReply): unknown =>
  reply?.kind === 'response' && reply.status === ok ? reply.body : undefined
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
const hnsw = { m: 16, ef_construct: 100, full_scan_threshold: 10000 }
const optimizers = { indexing_threshold: 10000 }
const nonnegative = z.number().int().nonnegative()
const quantizationOptions = z.record(z.string(), z.unknown())
const quantizationConfig = z
  .union([
    z.strictObject({ scalar: quantizationOptions }),
    z.strictObject({ product: quantizationOptions }),
    z.strictObject({ binary: quantizationOptions }),
    z.strictObject({ turbo: quantizationOptions }),
  ])
  .nullish()
const vectorGeometry = z.object({
  size: z.literal(EMBEDDING_DIMENSIONS),
  distance: z.literal('Cosine'),
  datatype: z.string().nullish(),
})
const vectorConfig = z.object({
  result: z.object({ config: z.object({ params: z.object({ vectors: vectorGeometry }) }) }),
})
const config = z.object({
  result: z.object({
    config: z.object({
      params: z.object({
        vectors: z.object({
          size: z.literal(EMBEDDING_DIMENSIONS),
          distance: z.literal('Cosine'),
          datatype: z.string().nullish(),
          quantization_config: quantizationConfig,
        }),
      }),
      hnsw_config: z.object({
        m: nonnegative,
        ef_construct: nonnegative.nullish(),
        full_scan_threshold: nonnegative,
      }),
      optimizer_config: z.object({ indexing_threshold: nonnegative }),
      metadata: z.unknown().optional(),
      quantization_config: quantizationConfig,
    }),
    payload_schema: z.record(z.string(), z.object({ data_type: z.string(), points: nonnegative })),
  }),
})
const pointName = { probe: 'learn' } as const
const found = z.object({
  result: z.object({ points: z.tuple([z.object({ id: z.literal(1), payload: z.unknown() })]) }),
})
const fields = ['versionKey', 'fragmentKind', 'batchId'] as const
type Field = (typeof fields)[number]
type ProbeStage = 'create' | 'write' | 'query' | 'remove'
const ready = { kind: 'ready' } as const
const afterProbe = { create: 'write', write: 'query', query: 'remove' } as const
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
  const error = qdrantError.safeParse(reply.body).data?.status.error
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

const blocked = (reason: BlockedIndexSetup['reason']): BlockedIndexSetup => ({
  kind: 'blocked',
  reason,
})

function observedProfile(observed: z.infer<typeof config>['result']['config'], existing: boolean) {
  const { hnsw_config: graph, optimizer_config: optimizer } = observed
  const { datatype } = observed.params.vectors
  if (!supportsOriginalVectors(datatype)) return
  if (isDeepStrictEqual(graph, hnsw) && isDeepStrictEqual(optimizer, optimizers))
    return 'configured'
  if (existing && graph.m === 0 && optimizer.indexing_threshold === 0) return 'legacy-unchanged'
}

const supplied = (value: unknown) => value !== undefined && value !== null
const supportsOriginalVectors = (datatype: string | null | undefined) =>
  !supplied(datatype) || datatype === 'float32' || datatype === 'float16'

type SetupMarker = { dsh_learn_setup: IndexAddress & { operationId: string } }
type SetupBasis = { path: string; marker: SetupMarker; mayResumeUnused: boolean }
type SetupPhase = 'existing' | 'created' | 'unquantized' | 'verified' | 'verified-resume'

function addIndexes(
  basis: SetupBasis,
  missing: readonly Field[],
  verify: 'verified' | 'verified-resume' = 'verified',
): IndexSetup {
  const [field, ...next] = missing
  if (!field) return inspectIndex(basis, verify)
  return {
    kind: 'pending',
    request: {
      method: 'PUT',
      path: `${basis.path}/index?wait=true`,
      body: { field_name: field, field_schema: 'keyword' },
    },
    observe: (reply) =>
      completed.safeParse(body(reply)).success ? addIndexes(basis, next, verify) : undefined,
  }
}

function confirmEmpty(basis: SetupBasis, missing: readonly Field[]): IndexSetup {
  return {
    kind: 'pending',
    request: { method: 'POST', path: `${basis.path}/points/count`, body: { exact: true } },
    observe(reply) {
      const count = counted.safeParse(body(reply)).data?.result.count
      if (count === undefined) return
      return count === 0 ? addIndexes(basis, missing, 'verified-resume') : blocked('index-missing')
    },
  }
}

function removeInheritedQuantization(basis: SetupBasis): IndexSetup {
  return {
    kind: 'pending',
    request: { method: 'POST', path: `${basis.path}/points/count`, body: { exact: true } },
    observe(reply) {
      const observed = counted.safeParse(body(reply)).data
      if (!observed) return
      if (observed.result.count !== 0) return blocked('config-conflict')
      return {
        kind: 'pending',
        request: { method: 'PATCH', path: basis.path, body: disableQuantization },
        reobserveAfterDispatch: () => inspectIndex(basis, 'unquantized'),
        observe(patched) {
          if (changed.safeParse(body(patched)).success) return inspectIndex(basis, 'unquantized')
        },
      }
    },
  }
}

function sameSetup(observed: unknown, marker: SetupMarker) {
  return isDeepStrictEqual(observed, marker)
}

function resumeSetup(basis: SetupBasis, profile: string, ownedSetup: boolean, missing: Field[]) {
  if (profile === 'configured' && basis.mayResumeUnused && ownedSetup)
    return confirmEmpty(basis, missing)
  return blocked('index-missing')
}

/**
 * Read config and payload evidence before admitting any setup mutation or vector work.
 * @param basis The exact admitted index path and creation marker.
 * @param phase Whether this turn checks a reused slot, a new creation, or final verification.
 * @returns One exact pending readback.
 */
function inspectIndex(basis: SetupBasis, phase: SetupPhase): IndexSetup {
  return {
    kind: 'pending',
    request: { method: 'GET', path: basis.path },
    observe(reply) {
      const observed = config.safeParse(body(reply)).data?.result
      if (!observed) return
      const profile = observedProfile(observed.config, phase === 'existing')
      if (!profile) return blocked('config-conflict')
      const ownedSetup = sameSetup(observed.config.metadata, basis.marker)
      if (phase !== 'existing' && !ownedSetup) return blocked('config-conflict')
      return decideIndexSetup(basis, phase, observed, profile, ownedSetup)
    },
  }
}

/**
 * Only a just-created unpopulated slot may remove inherited quantization.
 * @param basis The exact admitted index and marker.
 * @param phase Where the observed config was required.
 * @param observed The config and required field schema from that read.
 * @param profile The recognized collection profile, independently of quantization.
 * @param ownedSetup Whether the creation marker matches the original admitted operation.
 * @returns The next allowed setup observation, readiness, or a specific refusal.
 */
function decideIndexSetup(
  basis: SetupBasis,
  phase: SetupPhase,
  observed: z.infer<typeof config>['result'],
  profile: NonNullable<ReturnType<typeof observedProfile>>,
  ownedSetup: boolean,
): IndexSetup | BlockedIndexSetup {
  const inherited = supplied(observed.config.quantization_config)
  const vectorOverride = supplied(observed.config.params.vectors.quantization_config)
  const schema = observed.payload_schema
  if (phase === 'created' && inherited && !vectorOverride) {
    if (Object.keys(schema).length === 0) return removeInheritedQuantization(basis)
  }
  const quantized = inherited || vectorOverride
  if (quantized && phase !== 'existing' && phase !== 'verified-resume')
    return blocked('config-conflict')
  return inspectRequiredFields(basis, phase, schema, { profile, ownedSetup })
}

/**
 * @param basis The exact admitted index and marker.
 * @param phase The observed setup stage.
 * @param schema The collection's actual payload schema.
 * @param evidence The recognized profile and matching creation marker.
 * @param evidence.profile The recognized collection profile.
 * @param evidence.ownedSetup Whether the creation marker matches.
 * @returns A specific refusal, readiness, or the next authorized setup observation.
 */
function inspectRequiredFields(
  basis: SetupBasis,
  phase: SetupPhase,
  schema: z.infer<typeof config>['result']['payload_schema'],
  evidence: {
    profile: NonNullable<ReturnType<typeof observedProfile>>
    ownedSetup: boolean
  },
): IndexSetup | BlockedIndexSetup {
  const { profile, ownedSetup } = evidence
  const conflicting = fields.find((field) => {
    const index = schema[field]
    return index !== undefined && index.data_type !== 'keyword'
  })
  if (conflicting) return blocked('index-conflict')
  const missing = fields.filter((field) => !schema[field])
  if (!missing.length) return { kind: 'ready', profile }
  if (phase === 'created' || phase === 'unquantized') return addIndexes(basis, missing)
  return phase === 'existing'
    ? resumeSetup(basis, profile, ownedSetup, missing)
    : blocked('index-missing')
}

function createIndex(basis: SetupBasis): IndexSetup {
  return {
    kind: 'pending',
    request: {
      method: 'PUT',
      path: basis.path,
      body: { vectors, hnsw_config: hnsw, optimizers_config: optimizers, metadata: basis.marker },
    },
    observe: (reply) =>
      changed.safeParse(body(reply)).success ? inspectIndex(basis, 'created') : undefined,
  }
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

function prepareIndex(
  address: IndexAddress,
  { operationId, mayResumeUnused }: IndexSetupAdmission,
): IndexSetup {
  const path = pathFor(address)
  const basis = { path, marker: { dsh_learn_setup: { ...address, operationId } }, mayResumeUnused }
  return {
    kind: 'pending',
    request: { method: 'GET', path: `${path}/exists` },
    observe(reply) {
      const observed = exists.safeParse(body(reply)).data
      if (!observed) return
      return observed.result.exists ? inspectIndex(basis, 'existing') : createIndex(basis)
    },
  }
}

function probeControl(name: string, vector: number[], stage: ProbeStage): StoreQualification {
  return {
    kind: 'pending',
    access: 'authenticated',
    request: probe(name, stage, vector),
    observe(reply) {
      if (!observeProbe(reply, stage)) return
      return stage === 'remove' ? ready : probeControl(name, vector, afterProbe[stage])
    },
  }
}

/**
 * Require anonymous refusal, an authenticated free probe slot and a full control round trip.
 * @param previewId The native authority already assigned to this probe.
 * @param vector Verified control embedding from the same authorized model probe.
 * @returns Only the first request; each matching response supplies the next observation.
 */
function qualify(
  previewId: string,
  vector: number[],
): Extract<StoreQualification, { kind: 'pending' }> {
  const name = `dsh_learn_probe__${previewId}`
  const request = { method: 'GET', path: '/collections' } as const
  return {
    kind: 'pending',
    access: 'anonymous',
    request,
    observe(reply) {
      if (reply?.kind !== 'response' || reply.status !== 401) return
      return {
        kind: 'pending',
        access: 'authenticated',
        request,
        observe(authenticated) {
          const observed = inventory.safeParse(body(authenticated)).data
          if (
            !observed ||
            observed.result.collections.some(({ name: occupied }) => occupied === name)
          )
            return
          return probeControl(name, vector, 'create')
        },
      }
    },
  }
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
    indexPath,
    deleteIndex: (address) => ({ method: 'DELETE', path: pathFor(address) }),
    absence: (address) => ({ method: 'GET', path: `${pathFor(address)}/exists` }),
    observeAbsence: (reply) => absent.safeParse(body(reply)).success,
    observeWitness: (reply, point) =>
      isDeepStrictEqual(resultValue.safeParse(body(reply)).data?.result, [point]),
    prepareIndex,
    qualify,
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
    verifyVectors: (address) => ({ method: 'GET', path: pathFor(address) }),
    observeVectors(reply) {
      const observed = vectorConfig.safeParse(body(reply)).data
      if (!observed) return false
      return supportsOriginalVectors(observed.result.config.params.vectors.datatype)
    },
    partitions,
    rankWindowLimit: 8,
    /**
     * @param partition Exact already-admitted partition.
     * @param excluded Groups already proved by preceding requests in this partition.
     * @param vector Verified query vector, omitted from the agent's structural handoff.
     * @param strategy Whether Learn needs an exact safety check rather than planner ranking.
     * @returns The existing bounded exact grouped command.
     */
    rank(partition, excluded, vector, strategy = 'planned') {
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
      const exact = strategy === 'require-exact'
      return {
        method: 'POST',
        path: `${pathFor(address)}/points/query/groups`,
        limit,
        proof: exact ? 'exact' : 'bounded',
        body: {
          ...(vector && { query: vector }),
          group_by: 'fragmentKey',
          group_size: 1,
          limit,
          with_payload: true,
          with_vector: false,
          params: { exact, quantization: { ignore: true }, ...(!exact && { hnsw_ef: 128 }) },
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
