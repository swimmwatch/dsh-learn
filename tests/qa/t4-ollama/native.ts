import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { unlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { qdrantVectorStore } from '../../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts'
import {
  type Agent,
  buildModelStep,
  call,
  rendered,
  valueOf,
} from '../../integration/fixtures/material-chat.ts'
import type { Context } from '../../integration/fixtures/native-store.ts'
import { wireAlias } from './bridge.ts'
import { RejectedCache } from './cache.ts'
import { LearnEvidenceFailure, searchEvidence } from './evidence.ts'

const dimensions = 2560
const json = z.record(z.string(), z.unknown())
const preview = z.object({
  previewId: z.string(),
  failedChecks: z.array(z.looseObject({ code: z.string() })),
})
const awaitingReconciliation = z.object({
  localCoverage: z.object({
    collection: z.string(),
    coverageBody: z
      .object({
        ids: z.array(z.string()).min(1),
        with_payload: z.literal(true),
        with_vector: z.literal(false),
      })
      .optional(),
    countBody: z.object({ exact: z.literal(true), filter: json }).optional(),
  }),
})
const part = z.object({
  collection: z.string(),
  partId: z.string(),
  offset: z.number(),
  total: z.number(),
  inputs: z.array(z.string()),
  points: z.array(
    z.object({ id: z.string(), payload: z.looseObject({ fragmentKey: z.string() }) }),
  ),
})
const meaning = z.object({
  collection: z.string(),
  coverageBody: json.optional(),
  countBody: json.optional(),
  verifyVectors: z.literal(true).optional(),
  embedding: json.optional(),
  groupBody: z
    .object({
      params: z.object({
        exact: z.boolean(),
        hnsw_ef: z.number().optional(),
        quantization: z.object({ ignore: z.literal(true) }),
      }),
    })
    .loose()
    .optional(),
})
const working = z.object({ localPortion: part.optional(), localMeaning: meaning.optional() })
const operation = z.object({ operation: z.object({ operationId: z.string(), state: z.string() }) })
const embeddings = z.object({
  model: z.literal(wireAlias),
  data: z.tuple([
    z.object({ index: z.literal(0), embedding: z.array(z.number()).length(dimensions) }),
  ]),
})
const geometry = z.object({
  size: z.literal(dimensions),
  distance: z.literal('Cosine'),
  datatype: z.enum(['float32', 'float16']).nullish(),
})
const addressShape = z.object({
  result: z.object({ config: z.object({ params: z.object({ vectors: geometry }) }) }),
})
const collectionInfo = z.object({
  result: z.object({
    config: z.object({
      params: z.object({ vectors: geometry }),
      hnsw_config: z.object({
        m: z.literal(16),
        ef_construct: z.literal(100),
        full_scan_threshold: z.literal(10000),
      }),
      optimizer_config: z.object({ indexing_threshold: z.literal(10000) }),
      quantization_config: z.null().optional(),
      metadata: json,
    }),
    payload_schema: z.record(z.string(), z.object({ data_type: z.string() })),
    points_count: z.number().nullish(),
    indexed_vectors_count: z.number().nullish(),
  }),
})
const fields = ['versionKey', 'fragmentKind', 'batchId'] as const
const control = 'DSH Learn local embedding control.'
export const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')

const answer = (result: Awaited<ReturnType<typeof call>>) => {
  if (result.isError) throw new LearnEvidenceFailure(result.error)
  return valueOf(result).answer
}
const handoff = (result: Awaited<ReturnType<typeof call>>) => {
  answer(result)
  return working.parse(workingFrame(result))
}
const workingFrame = (result: Awaited<ReturnType<typeof call>>) => {
  const supplemental = rendered(result).split('\n')[6]
  return supplemental ? (JSON.parse(supplemental) as unknown) : {}
}

/**
 * @param result The settled native preview from the same qualification turn.
 * @param purpose Whether the caller will build or perform a read-only search.
 * @param courseId Exact course whose pair is being qualified.
 * @returns The native preview after applying the corresponding QA guard.
 */
export function checkedQualification(
  result: Awaited<ReturnType<typeof call>>,
  purpose: 'build' | 'search',
  courseId: string,
) {
  const ready = preview.parse(answer(result))
  const [check] = ready.failedChecks
  if (
    purpose === 'search' &&
    ready.failedChecks.length === 1 &&
    check?.code === 'processor-not-ready'
  ) {
    // Build preview may still need same-base reconciliation after a qualified pair. Only that
    // native same-course handoff proves the pair; the subsequent search proves its own coverage.
    const coverage = awaitingReconciliation.safeParse(workingFrame(result)).data?.localCoverage
    if (
      coverage?.collection === `dsh_learn__${courseId}__1` &&
      (coverage.coverageBody || coverage.countBody)
    )
      return ready
  }
  assert.deepEqual(ready.failedChecks, [], `Native ${purpose} qualification failed for ${courseId}`)
  return ready
}
const vectorFrom = (result: unknown) => embeddings.parse(result).data[0].embedding

type Plugin = Parameters<Context['plugin']>[0]
type InstalledPlugin = { default: Plugin }

/**
 * @param ctx Mounted Learn fixture.
 * @param workspace New private curl workspace and shell home, not an installed profile.
 * @param anchor Manifest of the pinned installed DSH CLI.
 * @param run Work for the lifetime of these real native Bash and filesystem services.
 */
export async function withNativeBash(
  ctx: Context,
  workspace: string,
  anchor: string,
  run: () => Promise<void>,
) {
  const resolve = createRequire(anchor).resolve
  const installed = async <T>(name: string) =>
    (await import(pathToFileURL(resolve(`@deepseek-ai/dsh-${name}`)).href)) as T
  const [subprocess, shell, env, fs, bash] = await Promise.all([
    installed<InstalledPlugin>('subprocess-local'),
    installed<InstalledPlugin>('bash-local'),
    installed<Plugin>('shell-env'),
    installed<InstalledPlugin>('fs-local'),
    installed<Plugin>('tool-bash'),
  ])
  const workingDirectory = ctx.provide('workingDirectory', {
    get: () => workspace,
    ensure: () => Promise.resolve(workspace),
    host: () => undefined,
  })
  const scope = ctx.plugin(async (child) => {
    await child.plugin(subprocess.default)
    await child.plugin(shell.default, {})
    await child.plugin(env, { dshHome: workspace })
    await child.plugin(fs.default, { cwd: workspace })
    await child.plugin(bash, { enableRunInBackground: false })
  })
  try {
    await scope
    await run()
  } finally {
    await scope.dispose()
    workingDirectory()
  }
}

type Endpoint = { port: number; open(): boolean }
type Target = 'store' | 'model'
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'
type Request = {
  method: Method
  target: Target
  path: string
  body?: object | string
  authorization?: 'none' | 'wrong'
  status?: number
  cachedCourse?: string
}
const foreground = z.object({
  kind: z.literal('foreground'),
  exitCode: z.literal(0),
  stdout: z.object({ text: z.string(), truncated: z.literal(false) }),
  stderr: z.object({ text: z.literal(''), truncated: z.literal(false) }),
})

/**
 * @param request Exact existing native Bash request, including an optional checked spill path.
 * @param port Fixture-owned loopback port.
 * @returns The direct command supplied unchanged to the registry.
 */
export function commandFor(request: Request, port: number) {
  const { method, target, path, body, authorization } = request
  assert(/^\/[\w/?.=&-]+$/u.test(path), 'Invalid native QA address')
  const header =
    authorization === 'none'
      ? ''
      : ` --header '@./${authorization === 'wrong' ? 'wrong' : target}.headers'`
  const data =
    body === undefined
      ? undefined
      : typeof body === 'string'
        ? `--data-binary '@${body}'`
        : `--data-raw '${JSON.stringify(body).replaceAll("'", '\\u0027')}'`
  if (typeof body === 'string') assert(/^\.\/dsh-learn-points-[a-f0-9-]+\.json$/u.test(body))
  const entity = data === undefined ? '' : ` --header 'Content-Type: application/json' ${data}`
  return `curl --disable --silent --show-error --noproxy '*' --max-time 60 --request ${method}${header}${entity} --write-out '\\nLEARN_HTTP:%{http_code}\\n' 'http://127.0.0.1:${String(port)}${path}'`
}

/**
 * @param operationId The acknowledged build operation owning the spill.
 * @returns The file name for the body in the fixture workspace.
 */
export function pointSpillName(operationId: string) {
  assert(/^[a-f0-9-]+$/u.test(operationId))
  const name = `dsh-learn-points-${operationId}.json`
  return name
}

/**
 * @param courseId Exact cache-owned course; this is never an ordinary lookup fallback.
 * @param request Authenticated native request envelope.
 * @param request.method Method actually sent by native Bash.
 * @param request.path Exact addressed collection route.
 * @param request.target The owned local store or model listener.
 * @param request.authorization Explicit negative challenge, if any.
 * @param status Actual HTTP status from the owned listener.
 * @param body Untouched HTTP payload.
 * @returns Whether the exact cached collection is demonstrably absent.
 */
export function cachedLookupAbsent(
  courseId: string,
  request: { method: string; path: string; target: string; authorization?: string },
  status: number,
  body: unknown,
) {
  if (request.method !== 'GET' || request.target !== 'store' || request.authorization) return false
  if (request.path !== `/collections/dsh_learn__${courseId}__1` || status !== 404) return false
  const address = { courseId, baseNumber: 1 }
  return (
    qdrantVectorStore().observeMembership(
      { kind: 'response', status, body },
      address,
      [],
      new Map(),
    )?.kind === 'absent'
  )
}

function decodeNative(value: unknown, request: Request) {
  const result = foreground.safeParse(value)
  assert(result.success, `Unusable native foreground result: ${request.method} ${request.path}`)
  const { text } = result.data.stdout
  assert(Buffer.byteLength(text) <= 64_000, 'Native result exceeds inline budget')
  const status = /\nLEARN_HTTP:([1-5]\d\d)\n$/u.exec(text)
  if (status?.[1] === '404' && request.cachedCourse) {
    const body: unknown = JSON.parse(text.slice(0, status.index))
    if (cachedLookupAbsent(request.cachedCourse, request, 404, body))
      throw new RejectedCache('Owned Qdrant cached collection is absent')
  }
  assert(
    status && Number(status[1]) === (request.status ?? 200),
    `Unexpected local HTTP status for ${request.path}`,
  )
  return request.authorization ? undefined : (JSON.parse(text.slice(0, status.index)) as unknown)
}

/**
 * @param ctx Live native registry.
 * @param agent Original scoped course caller.
 * @param endpoints Two fixture-owned listener identities.
 * @param signal Hard deadline for native invocations.
 * @returns Native command execution without altering command bytes or results.
 */
export function nativeCommands(
  ctx: Context,
  agent: Agent,
  endpoints: Record<Target, Endpoint>,
  signal: AbortSignal,
) {
  let calls = 0
  const namespace = randomUUID()
  /**
   * @param request Exact existing native Bash request, never a subprocess substitute.
   * @returns Parsed unmodified native success body after verifying the original envelope.
   */
  async function bash(request: Request) {
    signal.throwIfAborted()
    const endpoint = endpoints[request.target]
    assert(endpoint.open(), `${request.target}: lost verified listener`)
    const command = commandFor(request, endpoint.port)
    calls++
    const id = `t4-bash-${namespace}-${String(calls)}`
    const {
      results: [one],
    } = await ctx.tools.execute({
      agent,
      toolStep: buildModelStep(agent),
      signal,
      calls: [
        {
          type: 'tool-call',
          name: 'bash',
          id: id as never,
          arguments: JSON.stringify({
            description: 'Run the admitted local T4 step',
            command,
            timeoutMs: 65_000,
          }),
        },
      ],
    })
    assert(one && !one.result.isError, `Native Bash refused ${request.method} ${request.path}`)
    return decodeNative(one.result.value, request)
  }
  const store = (method: Method, path: string, body?: object | string) =>
    bash({ method, target: 'store', path, ...(body !== undefined && { body }) })
  const cachedCollection = (courseId: string) =>
    bash({
      method: 'GET',
      target: 'store',
      path: `/collections/dsh_learn__${courseId}__1`,
      cachedCourse: courseId,
    })
  const embed = (body: object) =>
    bash({ method: 'POST', target: 'model', path: '/v1/embeddings', body })
  const previewOf = (courseId: string) =>
    tool('learn_preview', { view: 'knowledge-base', courseId })
  /**
   * @param courseId Exact course to qualify in this turn.
   * @param checkWrong Whether to prove the native wrong-model-header refusal as well.
   * @param purpose Build admission or read-only search authorization.
   * @returns Readiness on real model/store command evidence only.
   */
  async function qualify(
    courseId: string,
    checkWrong = false,
    purpose: 'build' | 'search' = 'build',
  ) {
    const cold = preview.parse(answer(await previewOf(courseId)))
    const path = `/collections/dsh_learn_probe__${cold.previewId}`
    await bash({
      method: 'GET',
      target: 'model',
      path: '/v1/models',
      authorization: 'none',
      status: 401,
    })
    if (checkWrong)
      await bash({
        method: 'GET',
        target: 'model',
        path: '/v1/models',
        authorization: 'wrong',
        status: 401,
      })
    await bash({ method: 'GET', target: 'model', path: '/v1/models' })
    const vector = vectorFrom(
      await embed({ model: wireAlias, input: [control], encoding_format: 'float' }),
    )
    await bash({
      method: 'GET',
      target: 'store',
      path: '/collections',
      authorization: 'none',
      status: 401,
    })
    await store('GET', '/collections')
    await store('PUT', path, { vectors: { size: dimensions, distance: 'Cosine' } })
    await store('PUT', `${path}/points?wait=true`, {
      points: [{ id: 1, vector, payload: { probe: 'learn' } }],
    })
    await store('POST', `${path}/points/query`, { query: vector, limit: 1, with_payload: true })
    await store('DELETE', path)
    return checkedQualification(await previewOf(courseId), purpose, courseId)
  }
  const tool = (name: string, dto: object, observed = true) =>
    call(ctx, agent, name, dto, observed, signal, `t4-${randomUUID()}`)
  return {
    store,
    cachedCollection,
    embed,
    qualify,
    tool,
    calls: () => calls,
    withSignal: (scoped: AbortSignal) => nativeCommands(ctx, agent, endpoints, scoped),
    requireLive() {
      signal.throwIfAborted()
      assert(
        endpoints.store.open() && endpoints.model.open(),
        'A fixture-owned endpoint disappeared',
      )
    },
  }
}

type Native = ReturnType<typeof nativeCommands>
const collectionPath = (collection: string, courseId: string) => {
  assert.equal(collection, `dsh_learn__${courseId}__1`)
  return `/collections/${collection}`
}

/**
 * @param native Exact course caller.
 * @param courseId Course owning the index.
 * @param operationId Its acknowledged creating operation.
 * @param collection The addressed slot from native Learn.
 * @returns Effective Qdrant configuration and exact admitted path.
 */
async function setup(native: Native, courseId: string, operationId: string, collection: string) {
  const path = collectionPath(collection, courseId)
  const metadata = { dsh_learn_setup: { courseId, baseNumber: 1, operationId } }
  const {
    result: { exists },
  } = z
    .object({ result: z.object({ exists: z.boolean() }) })
    .parse(await native.store('GET', `${path}/exists`))
  if (!exists)
    await native.store('PUT', path, {
      vectors: { size: dimensions, distance: 'Cosine' },
      hnsw_config: { m: 16, ef_construct: 100, full_scan_threshold: 10000 },
      optimizers_config: { indexing_threshold: 10000 },
      metadata,
    })
  const read = async () => collectionInfo.parse(await native.store('GET', path)).result
  let result = await read()
  if (!exists) {
    for (const field of fields) {
      assert(!result.payload_schema[field], 'Fresh store unexpectedly has a payload index')
      await native.store('PUT', `${path}/index?wait=true`, {
        field_name: field,
        field_schema: 'keyword',
      })
    }
    result = await read()
  }
  assert.deepEqual(result.config.metadata, metadata)
  for (const field of fields) assert.equal(result.payload_schema[field]?.data_type, 'keyword')
  return { path, exists, result }
}

type Start = () => Promise<Awaited<ReturnType<Native['tool']>>>
type Portion = z.infer<typeof part>
async function embedPortion(native: Native, start: Start, initial: Portion) {
  let portion = initial
  const points = []
  for (;;) {
    assert.equal(portion.partId, initial.partId)
    assert.equal(portion.offset, points.length)
    assert.equal(portion.points.length, portion.inputs.length)
    for (const [index, input] of portion.inputs.entries()) {
      const point = portion.points[index]
      assert(point)
      // One real response per input avoids the native 64 KB inline ceiling; never trim/re-encode floats.
      const vector = vectorFrom(
        await native.embed({ model: wireAlias, input: [input], encoding_format: 'float' }),
      )
      points.push({ ...point, vector })
    }
    if (points.length === portion.total) return points
    const next = handoff(await start()).localPortion
    assert(next, 'Native embedding did not advance')
    portion = next
  }
}

async function nextPortion(start: Start) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const result = await start()
    const { state } = operation.parse(answer(result)).operation
    assert(state !== 'failed' && state !== 'stopped', `Build became ${state}`)
    const next = handoff(result).localPortion
    if (next || state === 'done') return next
    await delay(25)
  }
  throw Error('Learn did not acknowledge the native upsert')
}

/**
 * @param native Exact course caller and real native commands.
 * @param workspace Owned spill directory for the original upsert bytes.
 * @param courseId Address of this one disposable course.
 * @param fragmentCount Expected complete saved corpus size.
 * @param checkWrong Whether to include the negative real bridge challenge in the probe.
 * @returns Measurements and initial/reused configuration readbacks.
 */
export async function build(
  native: Native,
  workspace: string,
  courseId: string,
  fragmentCount: number,
  checkWrong = false,
) {
  const first = performance.now()
  const { previewId } = await native.qualify(courseId, checkWrong)
  const start = () =>
    native.tool('learn_work_start', { kind: 'knowledge-base', courseId, previewId })
  const initial = await start()
  const { operationId } = operation.parse(answer(initial)).operation
  let portion = handoff(initial).localPortion
  assert(portion)
  let fragments = 0
  let parts = 0
  let created: z.infer<typeof collectionInfo>['result'] | undefined
  let reused: typeof created
  while (portion) {
    const { path, exists, result } = await setup(native, courseId, operationId, portion.collection)
    if (exists) reused ??= result
    else created ??= result
    const points = await embedPortion(native, start, portion)
    const name = pointSpillName(operationId)
    const file = join(workspace, name)
    await writeFile(file, JSON.stringify({ points }), { mode: 0o600, flag: 'wx' })
    try {
      await native.store('PUT', `${path}/points?wait=true`, `./${name}`)
      portion = await nextPortion(start)
    } finally {
      await unlink(file)
    }
    fragments += new Set(points.map(({ payload }) => payload.fragmentKey)).size
    parts++
  }
  const list = z.object({
    knowledgeBase: z.object({
      state: z.literal('ready'),
      sources: z.array(z.object({ indexedCount: z.number() })),
    }),
  })
  const { sources } = list.parse(
    answer(await native.tool('learn_material_read', { view: 'list', courseId })),
  ).knowledgeBase
  assert.equal(
    sources.reduce((sum, row) => sum + row.indexedCount, 0),
    fragmentCount,
  )
  assert.equal(fragments, fragmentCount)
  return {
    operationId,
    parts,
    fragments,
    created,
    reused,
    elapsedMs: Math.round(performance.now() - first),
    nativeCurlCalls: native.calls(),
  }
}

/**
 * @param native Fresh independently scoped native caller; no inherited build authority.
 * @param courseId Exact synthetic published course.
 * @param operationId Its deciding acknowledged native operation.
 * @param expected Independently reconstructed exact point identities and payloads.
 * @returns The verified collection suitable for a closed snapshot.
 */
export async function verifyPublished(
  native: Native,
  courseId: string,
  operationId: string,
  expected: ReadonlyMap<string, object>,
) {
  const collection = `dsh_learn__${courseId}__1`
  const path = collectionPath(collection, courseId)
  const info = await native.cachedCollection(courseId)
  await native.qualify(courseId, false, 'search')
  const missing = new Map(expected)
  for (let step = 0; step <= expected.size * 2; step++) {
    const result = await native.tool('learn_preview', { view: 'knowledge-base', courseId })
    const body = preview.parse(answer(result))
    const coverage = awaitingReconciliation.safeParse(workingFrame(result)).data?.localCoverage
    if (!coverage) {
      const checks = body.failedChecks.map(({ code }) => code)
      const completed = isDeepStrictEqual(checks, ['nothing-to-process'])
      if (!expected.size || missing.size || !completed)
        throw new RejectedCache('Cached Learn native coverage is incomplete')
      return verifyClosedIndex(native, path, collection, courseId, operationId, expected.size, info)
    }
    if (coverage.collection !== collection) throw new RejectedCache('Cached Learn foreign coverage')
    if (coverage.coverageBody) {
      const points = await native.store('POST', `${path}/points`, coverage.coverageBody)
      observeExpectedPoints(coverage.coverageBody.ids, points, missing)
    } else {
      assert(coverage.countBody)
      await native.store('POST', `${path}/points/count`, coverage.countBody)
    }
  }
  throw new RejectedCache('Published coverage did not settle')
}

const coveragePoints = z.object({
  result: z.array(z.object({ id: z.string(), payload: z.unknown() })),
})

function observeExpectedPoints(ids: readonly string[], raw: unknown, missing: Map<string, object>) {
  const points = coveragePoints.safeParse(raw).data?.result
  if (!points || points.length !== ids.length)
    throw new RejectedCache('Missing cached Qdrant points')
  const requested = new Set(ids)
  for (const { id, payload } of points) {
    const expected = missing.get(id)
    const samePayload = isDeepStrictEqual(payload, expected)
    if (!requested.delete(id) || !expected || !samePayload)
      throw new RejectedCache('Cached Qdrant point differs from frozen source')
    missing.delete(id)
  }
}

/**
 * Count the complete acknowledged set, not just its collection name, metadata or approximate size.
 * @param native Fresh course caller with the authenticated index endpoint.
 * @param path Already constrained Qdrant collection route.
 * @param collection Exact expected collection name.
 * @param courseId Synthetic course owning the collection.
 * @param operationId Its deciding acknowledged native operation.
 * @param fragments Exact frozen fragment count.
 * @param raw Settled authenticated collection lookup, prior to reconciliation.
 * @returns The verified synthetic collection name.
 */
async function verifyClosedIndex(
  native: Native,
  path: string,
  collection: string,
  courseId: string,
  operationId: string,
  fragments: number,
  raw: unknown,
) {
  const info = collectionInfo.safeParse(raw).data?.result
  if (!info) throw new RejectedCache('Cached Qdrant collection shape differs')
  const { config, payload_schema: payload } = info
  const sameMetadata = isDeepStrictEqual(config.metadata, {
    dsh_learn_setup: { courseId, baseNumber: 1, operationId },
  })
  const sameFields = isDeepStrictEqual(Object.keys(payload).sort(), [...fields].sort())
  const keyword = fields.every((field) => payload[field]?.data_type === 'keyword')
  if (!sameMetadata || !sameFields || !keyword || config.params.vectors.datatype === 'float16')
    throw new RejectedCache('Cached Qdrant collection pins differ')
  const total = await native.store('POST', `${path}/points/count`, { exact: true })
  // Qdrant's default, unnamed dense vector has the empty name. A payload-only point must not count.
  const vectors = await native.store('POST', `${path}/points/count`, {
    exact: true,
    filter: { must: [{ has_vector: '' }] },
  })
  if (readCount(total) !== fragments || readCount(vectors) !== fragments)
    throw new RejectedCache('Cached Qdrant exact point or vector count differs')
  return collection
}

const exactCount = z.object({ result: z.object({ count: z.number() }) })
const readCount = (value: unknown) => exactCount.safeParse(value).data?.result.count

/**
 * @param native Authenticated Qdrant fixture route.
 * @param collection Already verified synthetic collection id.
 * @returns A plain name of the synchronously finalized vendor snapshot.
 */
export async function snapshotCollection(native: Native, collection: string) {
  const snapshot = z.object({ result: z.object({ name: z.string().regex(/^[\w-]+\.snapshot$/u) }) })
  return snapshot.parse(
    await native.store('POST', `/collections/${collection}/snapshots?wait=true`),
  ).result.name
}

/**
 * @param native Exact country/course caller qualified for one fresh question.
 * @param courseId Only this course may contribute whole hits.
 * @param query Exact unmodified question text supplied to Learn.
 * @returns Whole results with exact vector identity and observed rank modes.
 */
export async function search(native: Native, courseId: string, query: string) {
  const rankModes: ('exact' | 'auto')[] = []
  const began = performance.now()
  const calls = native.calls()
  let vector: number[] | undefined
  let verified = false
  const read = () =>
    native.tool('learn_material_read', { view: 'search', courseId, query, limit: 5 })
  for (let step = 0; step < 512; step++) {
    const outcome = await read()
    const work = handoff(outcome).localMeaning
    if (!work)
      return {
        ...searchEvidence(answer(outcome)),
        rankModes,
        vectorSha256: vector ? sha256(JSON.stringify(vector)) : undefined,
        elapsedMs: Math.round(performance.now() - began),
        nativeCurlCalls: native.calls() - calls,
      }
    const path = collectionPath(work.collection, courseId)
    if (work.coverageBody) await native.store('POST', `${path}/points`, work.coverageBody)
    else if (work.countBody) await native.store('POST', `${path}/points/count`, work.countBody)
    else if (work.verifyVectors) {
      assert(!verified && !vector)
      addressShape.parse(await native.store('GET', path))
      verified = true
    } else {
      if (work.embedding) {
        assert(verified && !vector)
        vector = vectorFrom(await native.embed(work.embedding))
      }
      assert(vector)
      rankModes.push(await submitRank(native, path, vector, work.groupBody))
    }
  }
  throw Error('Native continuation was not exhausted; no corpus was dropped')
}

async function submitRank(
  native: Native,
  path: string,
  vector: number[],
  groupBody: z.infer<typeof meaning>['groupBody'],
) {
  assert(groupBody)
  const { exact, hnsw_ef: hnswEf } = groupBody.params
  if (!exact) assert.equal(hnswEf, 128)
  await native.store('POST', `${path}/points/query/groups`, { query: vector, ...groupBody })
  return exact ? ('exact' as const) : ('auto' as const)
}

/**
 * @param native Verified caller.
 * @param courseId Address of the course.
 */
export async function openCourse(native: Native, courseId: string) {
  answer(await native.tool('learn_course_read', { view: 'course', courseId }, false))
}

/**
 * @param native Verified caller.
 * @param courseId Address of the course.
 * @param title The synthetic source title.
 * @param text The literal fixture input.
 * @returns The admitted material identity.
 */
export async function saveMaterial(native: Native, courseId: string, title: string, text: string) {
  const result = await native.tool(
    'learn_material_write',
    {
      kind: 'add',
      courseId,
      source: { kind: 'chat-text', text },
      title,
      addedBy: 'agent',
      purpose: 'basis',
    },
    false,
  )
  return z.object({ materialId: z.string() }).parse(answer(result)).materialId
}
