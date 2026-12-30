import { isDeepStrictEqual } from 'node:util'

import type { ToolExecution, ToolExecutionResult, ToolsService } from '@deepseek-ai/dsh-tools'
import { z } from 'zod'

import type { BuildTurn } from '../service/stop-knowledge-base.ts'
import type { LocalSearchObservationSource } from './knowledge-base-requests.ts'
import type { bindBuildPortions } from './local-search-results.ts'
import { localSearchCommand, localSearchResponse } from './native-local-search-command.ts'
import type { MaterialCaller } from './prepare-material-source.ts'
import { readLocalSearchBody } from './scoped-material-file.ts'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Scope = Parameters<LocalSearchObservationSource['read']>[0]
type Pin = Scope & { previewId: string; turn: BuildTurn }
type Command = NonNullable<ReturnType<typeof localSearchCommand>>
type Response = NonNullable<ReturnType<typeof localSearchResponse>>
type Capture = {
  workspace: string
  before?: ((signal: AbortSignal) => Promise<boolean>) | undefined
  accept(response: Response, signal: AbortSignal): void | Promise<void>
}
type Hooks = (call: ToolExecution, command: Command) => Promise<Capture | undefined>
type Work = Extract<Awaited<ReturnType<ReturnType<typeof bindBuildPortions>>>, { kind: 'prepared' }>
const OK = 200
const UNAUTHORIZED = 401
const DIMS = 2_560
const CONTROL = 'DSH Learn local embedding control.'
const controlPoint = { probe: 'learn' } as const
const MAX_AGE = 5 * 60 * 1_000
const models = z.object({ data: z.array(z.object({ id: z.string() })).length(1) })
const collections = z.object({
  result: z.object({ collections: z.array(z.object({ name: z.string() })) }),
})
const changed = z.object({ result: z.literal(true) })
const completed = z.object({ result: z.object({ status: z.literal('completed') }) })
const found = z.object({
  result: z.object({ points: z.tuple([z.object({ id: z.literal(1), payload: z.unknown() })]) }),
})
const embedded = z.object({
  model: z.string(),
  data: z.array(
    z.object({ index: z.number().int().min(0), embedding: z.array(z.number()).length(DIMS) }),
  ),
})
const exists = z.object({ result: z.object({ exists: z.boolean() }) })
const collectionInfo = z.object({
  result: z.object({
    config: z.object({
      params: z.object({
        vectors: z.object({ size: z.literal(DIMS), distance: z.literal('Cosine') }),
      }),
    }),
  }),
})
const collectionConfig = {
  vectors: { size: DIMS, distance: 'Cosine' },
  hnsw_config: { m: 0 },
  optimizers_config: { indexing_threshold: 0 },
}
const pointIndexes = ['versionKey', 'fragmentKind', 'batchId'] as const
const buildInput = z.strictObject({
  model: z.string(),
  input: z.array(z.string()).min(1).max(64),
  encoding_format: z.literal('float'),
})

const current = (scope: Scope, pin: Pin) =>
  scope.session === pin.session &&
  scope.opening === pin.opening &&
  scope.workspace === pin.workspace &&
  isDeepStrictEqual(scope.basis, pin.basis)

const directBash = (call: ToolExecution) =>
  call.name === 'bash' &&
  call.definition &&
  call.toolStep &&
  call.agent &&
  !call.parent &&
  !call.host

/**
 * Record only the registry's own direct native call and require the final result to preserve its
 * normalized command value. This is ordinary native functional evidence, not OS attestation.
 * @param ctx The Learn Host activation scope owning the native registrations.
 * @param capture The admissions of the currently ready storage opening.
 */
export function registerLocalSearchCommands(ctx: Context, capture: Hooks) {
  const pending = new WeakMap<
    ToolExecution,
    { workspace: string; accept: Capture['accept']; candidate?: ToolExecutionResult }
  >()
  ctx.on('tools/pre-execute', async (call, next) => {
    if (directBash(call)) {
      const request = localSearchCommand(call.arguments)
      if (request) {
        const scope = await capture(call, request).catch(() => undefined)
        if (scope) {
          if (scope.before) {
            const allowed = await scope.before(call.signal).catch(() => false)
            if (!allowed)
              return {
                kind: 'deny',
                reason: 'Не подтверждён допуск этой порции к локальной обработке.',
              }
          }
          pending.set(call, scope)
        }
      }
    }
    return next()
  })
  ctx.on('tools/post-execute', (call, result, next) => {
    const active = pending.get(call)
    if (active && !result.isError) active.candidate = result
    return next()
  })
  ctx.on('tools/result', (call, result) => {
    const active = pending.get(call)
    if (!active) return undefined
    pending.delete(call)
    if (result.isError || active.candidate?.isError !== false || call.signal.aborted)
      return undefined
    if (!isDeepStrictEqual(active.candidate.value, result.value)) return undefined
    const request = localSearchCommand(call.arguments)
    if (!request) return undefined
    const response = localSearchResponse(result.value, active.workspace, request.timeoutMs)
    if (response) void Promise.resolve(active.accept(response, call.signal)).catch(() => {})
    return undefined
  })
}

type Endpoint = { port: number; header: string }
type Probes = {
  pin: Pin
  at: number
  stage: number
  modelPort?: number
  storePort?: number
  model?: Endpoint
  store?: Endpoint
  vector?: number[]
  observedAt?: number
}

function addressed(
  command: Command,
  endpoint: Endpoint | undefined,
  method: string,
  path: string,
  body?: unknown,
) {
  return (
    command.method === method &&
    command.path === path &&
    command.port === endpoint?.port &&
    command.header === endpoint.header &&
    isDeepStrictEqual(command.body, body)
  )
}

function noHeader(command: Command, path: string) {
  return (
    command.method === 'GET' &&
    command.path === path &&
    !command.header &&
    command.body === undefined
  )
}

function withHeader(command: Command, path: string, port: number | undefined) {
  return (
    command.method === 'GET' &&
    command.path === path &&
    command.port === port &&
    command.body === undefined
  )
}

const challenge = (response: Response) =>
  response.kind === 'response' && response.status === UNAUTHORIZED

/**
 * Check anonymous refusal, authenticated exact alias, and a real bounded control vector in order.
 * @param state The original captured preview and completed checks.
 * @param request The exact direct native invocation before dispatch.
 * @returns A validator for this one expected model response, if addressed.
 */
function modelStep(state: Probes, request: Command): ((reply: Response) => boolean) | undefined {
  const model = state.pin.basis.model?.modelName
  if (!model) return
  if (state.stage === 0 && noHeader(request, '/v1/models'))
    return (reply) => {
      if (!challenge(reply)) return false
      state.modelPort = request.port
      return true
    }
  const { header, port } = request
  if (state.stage === 1 && header && withHeader(request, '/v1/models', state.modelPort))
    return (reply) => {
      if (reply.kind !== 'response' || reply.status !== OK) return false
      if (models.safeParse(reply.body).data?.data[0]?.id !== model) return false
      state.model = { port, header }
      return true
    }
  const payload = { model, input: [CONTROL], encoding_format: 'float' }
  if (state.stage === 2 && addressed(request, state.model, 'POST', '/v1/embeddings', payload))
    return (reply) => {
      if (reply.kind !== 'response' || reply.status !== OK) return false
      const embedding = embedded.safeParse(reply.body).data
      if (embedding?.model !== model || embedding.data.length !== 1) return false
      const [item] = embedding.data
      if (item?.index !== 0) return false
      state.vector = item.embedding
      return true
    }
}

const resultOf = (reply: Response) =>
  reply.kind === 'response' && reply.status === OK ? reply.body : undefined

function storeAdmission(state: Probes, request: Command, probe: string) {
  if (state.stage === 3 && request.port !== state.modelPort && noHeader(request, '/collections'))
    return (reply: Response) => {
      if (!challenge(reply)) return false
      state.storePort = request.port
      return true
    }
  const { header, port } = request
  if (state.stage === 4 && header && withHeader(request, '/collections', state.storePort))
    return (reply: Response) => {
      const inventory = collections.safeParse(resultOf(reply)).data
      if (!inventory || inventory.result.collections.some(({ name }) => name === probe))
        return false
      state.store = { port, header }
      return true
    }
}

function storeProbe(state: Probes, request: Command, probe: string) {
  const path = `/collections/${probe}`
  const { store, stage, vector } = state
  if (!vector || !store) return
  const created = { vectors: { size: DIMS, distance: 'Cosine' } }
  if (stage === 5) return collectionChange(request, store, 'PUT', path, created)
  const point = { id: 1, vector, payload: controlPoint }
  if (
    stage === 6 &&
    addressed(request, store, 'PUT', `${path}/points?wait=true`, { points: [point] })
  )
    return (reply: Response) => completed.safeParse(resultOf(reply)).success
  const query = { query: vector, limit: 1, with_payload: true }
  if (stage === 7 && addressed(request, store, 'POST', `${path}/points/query`, query))
    return (reply: Response) => {
      const agreed = found.safeParse(resultOf(reply)).data
      return isDeepStrictEqual(agreed?.result.points[0].payload, controlPoint)
    }
  if (stage === 8) return collectionChange(request, store, 'DELETE', path)
}

function collectionChange(
  request: Command,
  store: Endpoint,
  method: 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
) {
  if (addressed(request, store, method, path, body))
    return (reply: Response) => changed.safeParse(resultOf(reply)).success
}

function live(state: Probes, now: number) {
  return !state.pin.opening.aborted && state.pin.turn.live() && now - state.at <= MAX_AGE
}

type Embedding = {
  request: { method: 'POST'; path: '/v1/embeddings'; body: z.infer<typeof buildInput> }
  statusCode: number
  model: string
  data: z.infer<typeof embedded>['data']
}
type Build = {
  work: Work
  embeddings: Embedding[]
  vectors: number[][]
  maxBatch: number
  collectionCheck: 'exists' | 'create' | 'inspect' | 'indexes' | 'ready'
  indexes: number
  dispatched: boolean
}

/**
 * Check or create only this build's collection and confirm its indexes before indexing passages.
 * @param build The one admitted portion and current collection preparation stage.
 * @param store The previously qualified local store endpoint.
 * @param command The immutable request that the Session agent is about to execute.
 * @returns The consumer for this stage's exact collection result.
 */
function prepareCollection(build: Build, store: Endpoint, command: Command) {
  const path = `/collections/${build.work.handoff.collection}`
  const { collectionCheck } = build
  if (collectionCheck === 'exists' && addressed(command, store, 'GET', `${path}/exists`))
    return (reply: Response) => {
      const present = exists.safeParse(resultOf(reply)).data
      if (present) build.collectionCheck = present.result.exists ? 'inspect' : 'create'
    }
  if (collectionCheck === 'inspect' && addressed(command, store, 'GET', path))
    return (reply: Response) => {
      if (collectionInfo.safeParse(resultOf(reply)).success) build.collectionCheck = 'indexes'
    }
  if (collectionCheck === 'create' && addressed(command, store, 'PUT', path, collectionConfig))
    return (reply: Response) => {
      if (changed.safeParse(resultOf(reply)).success) build.collectionCheck = 'indexes'
    }
  const index = pointIndexes[build.indexes]
  const params = { field_name: index, field_schema: 'keyword' }
  if (
    collectionCheck === 'indexes' &&
    index &&
    addressed(command, store, 'PUT', `${path}/index?wait=true`, params)
  )
    return (reply: Response) => {
      if (!completed.safeParse(resultOf(reply)).success) return
      if (++build.indexes === pointIndexes.length) build.collectionCheck = 'ready'
    }
}

/**
 * Match only the next contiguous passages, reassembling the response by the model's index.
 * @param build The one admitted portion and earlier accepted calls.
 * @param model The qualified local embedding endpoint.
 * @param command The immutable native call to check before trusting its response.
 * @returns The matched response consumer; a known timeout only reduces this attempt's next call.
 */
function captureEmbeddings(build: Build, model: Endpoint, command: Command) {
  const body = buildInput.safeParse(command.body).data
  if (!body || body.model !== build.work.handoff.model) return
  const { input } = body
  const first = build.vectors.length
  if (input.length > build.maxBatch) return
  const expected = build.work.handoff.inputs.slice(first, first + input.length)
  if (!isDeepStrictEqual(input, expected)) return
  if (!addressed(command, model, 'POST', '/v1/embeddings', body)) return
  const request = { method: 'POST', path: '/v1/embeddings', body } as const
  return async (reply: Response, signal: AbortSignal) => {
    if (build.vectors.length !== first) return
    const { work } = build
    if (reply.kind === 'timeout') {
      build.maxBatch = Math.max(1, Math.floor(input.length / 2))
      if (input.length === 1)
        await work.consume(
          { scope: work.observationScope, singlePassageTimeout: { index: first, request } },
          signal,
        )
      return
    }
    const response = embedded.safeParse(resultOf(reply)).data
    if (!response || response.model !== body.model || response.data.length !== input.length) return
    const ordered = [...response.data].sort((a, b) => a.index - b.index)
    if (!ordered.every(({ index }, position) => index === position)) return
    build.embeddings.push({ request, statusCode: OK, ...response })
    build.vectors.push(...ordered.map(({ embedding }) => embedding))
  }
}

/**
 * Match the complete admitted write before dispatch and preserve uncertainty if it loses its ACK.
 * @param build The portion and all its observed embeddings.
 * @param store The verified store endpoint, independent of the current request.
 * @param command The direct upsert with already verified inline or scoped file data.
 * @returns The deciding consumer for this one write, never a retry command.
 */
function captureUpsert(build: Build, store: Endpoint, command: Command) {
  const { work, vectors, embeddings } = build
  const { collection, points } = work.handoff
  if (build.collectionCheck !== 'ready' || build.dispatched || vectors.length !== points.length)
    return
  const complete = points.map((point, index) => ({ ...point, vector: vectors[index] }))
  if (
    !addressed(command, store, 'PUT', `/collections/${collection}/points?wait=true`, {
      points: complete,
    })
  )
    return
  // Once an exact upsert is dispatched, no new attempt may use this in-memory handoff.
  build.dispatched = true
  return async (reply: Response, signal: AbortSignal) => {
    if (!completed.safeParse(resultOf(reply)).success) return
    await work.consume(
      {
        scope: work.observationScope,
        embeddings,
        upsert: {
          method: 'PUT',
          collection,
          wait: true,
          statusCode: OK,
          status: 'completed',
          points: complete,
        },
      },
      signal,
    )
  }
}

/**
 * The native Bash argv cannot carry a large batch. Use the ordinary scoped FS only for the exact
 * admitted upsert filename, and compare the same verified file before and after the command.
 * @param work The build held by this command's captured native turn.
 * @param store The verified Qdrant endpoint.
 * @param command The direct native command whose body refers to this workspace file.
 * @param caller The original native invocation, never an address supplied by the learner.
 * @returns The matched upsert candidate, or no proof for file presence or contents alone.
 */
async function captureFileUpsert(
  work: Build,
  store: Endpoint,
  command: Command,
  caller: MaterialCaller,
) {
  const {
    work: { handoff, observationScope },
  } = work
  const path = `/collections/${handoff.collection}/points?wait=true`
  if (!addressed(command, store, 'PUT', path)) return
  const location = `./dsh-learn-points-${observationScope.address.operationId}.json`
  if (command.bodyFile !== location) return
  const before = await readLocalSearchBody(location, caller.agent, caller.signal)
  if (!before) return
  const body: unknown = JSON.parse(before.text)
  const accept = captureUpsert(work, store, { ...command, body })
  if (!accept) return
  return async (reply: Response, signal: AbortSignal) => {
    const after = await readLocalSearchBody(location, caller.agent, signal)
    if (isDeepStrictEqual(before, after)) await accept(reply, signal)
  }
}

/**
 * Correlate a build command before launch and consume its result only while the same work is live.
 * @param build The current captured portion of this Session.
 * @param state Its previously qualified model and store, not endpoints supplied by this call.
 * @param input The validated native command and original local caller.
 * @param input.command The immutable parsed direct call.
 * @param input.caller The original native Agent and cancellation scope.
 * @param input.current Whether this captured build is still current in the same live turn.
 * @returns The ordered capture and pre-dispatch acknowledgement, or no matched work.
 */
async function buildCommand(
  build: Build,
  state: Probes,
  input: { command: Command; caller: MaterialCaller; current: () => boolean },
) {
  const { model, store } = state
  if (!model || !store) return
  const { command, caller, current } = input
  const { collection } = build.work.handoff
  const prepare = prepareCollection(build, store, command)
  const accept = command.bodyFile
    ? await captureFileUpsert(build, store, command, caller).catch(() => undefined)
    : build.collectionCheck === 'ready'
      ? (captureEmbeddings(build, model, command) ?? captureUpsert(build, store, command))
      : prepare
  if (!accept) {
    // Refuse malformed data or a repeat only for this exact course's reserved upsert address.
    const ownsUpsert = addressed(
      command,
      store,
      'PUT',
      `/collections/${collection}/points?wait=true`,
      command.body,
    )
    if (ownsUpsert)
      return {
        workspace: state.pin.workspace,
        before: () => Promise.resolve(false),
        accept() {},
      }
    return
  }
  return {
    workspace: state.pin.workspace,
    before: (signal: AbortSignal) => build.work.begin(signal),
    accept(reply: Response, signal: AbortSignal) {
      if (!current() || signal.aborted) return
      return accept(reply, signal)
    },
  }
}

/**
 * Correlate ordered local probe results to the exact preview of this opening. The agent runs all
 * commands and their ordinary approvals; the producer does not acquire credentials or launch tools.
 * @returns The opening-local preview producer and the existing observation reader.
 */
export function localSearchPreviews() {
  const pending = new WeakMap<object, Probes>()
  const working = new WeakMap<object, Build>()
  return {
    qualified(session: object) {
      const state = pending.get(session)
      if (state?.observedAt === undefined) return false
      return live(state, performance.now())
    },
    prepare(pin: Pin) {
      const prior = pending.get(pin.session)
      const now = performance.now()
      if (prior?.observedAt !== undefined && prior.pin.turn.identity === pin.turn.identity) {
        const same = current(pin, prior.pin)
        if (same && live(prior, now)) return
      }
      working.delete(pin.session)
      pending.set(pin.session, { pin, at: now, stage: 0 })
    },
    read(scope: Scope, signal: AbortSignal) {
      const state = pending.get(scope.session)
      if (signal.aborted || !state || !current(scope, state.pin)) return
      if (!live(state, performance.now())) return
      const { observedAt, pin } = state
      if (observedAt === undefined) return
      const { workspace, session, opening, basis } = pin
      return {
        workspace,
        session,
        opening,
        basis,
        observedAt,
        modelVerified: true,
        storeVerified: true,
      }
    },
    install(work: Work) {
      const { observationScope } = work
      const { session, workspace, turn, basisKey } = observationScope
      const qualified = pending.get(session)
      if (qualified?.observedAt === undefined) return false
      if (!live(qualified, performance.now())) return false
      if (qualified.pin.turn.identity !== turn || qualified.pin.workspace !== workspace)
        return false
      if (JSON.stringify(qualified.pin.basis) !== basisKey) return false
      working.set(session, {
        work,
        embeddings: [],
        vectors: [],
        maxBatch: 64,
        collectionCheck: 'exists',
        indexes: 0,
        dispatched: false,
      })
      return true
    },
    /**
     * Bind only same-turn commands in the originally captured workspace or drop them.
     * @param caller The current native command's Agent and signal.
     * @param turn The currently observed actual DSH model turn.
     * @param workspace The directory derived from the native Agent, not command arguments.
     * @param command The exact direct curl intent decoded before dispatch.
     * @returns The expected result consumer, with no executable side effects.
     */
    async capture(
      caller: MaterialCaller,
      turn: BuildTurn,
      workspace: string,
      command: Command,
    ): Promise<Capture | undefined> {
      const { session } = caller.agent
      const state = pending.get(session)
      if (!state || state.pin.turn.identity !== turn.identity || state.pin.workspace !== workspace)
        return
      const build = working.get(session)
      if (build)
        return buildCommand(build, state, {
          command,
          caller,
          current: () => turn.live() && working.get(session) === build,
        })
      if (command.bodyFile) return
      if (!live(state, performance.now())) return
      const { stage } = state
      const probe = `dsh_learn_probe__${state.pin.previewId}`
      const accept =
        modelStep(state, command) ??
        storeAdmission(state, command, probe) ??
        storeProbe(state, command, probe)
      if (!accept) return
      return {
        workspace,
        accept(reply, signal) {
          if (signal.aborted || !turn.live() || pending.get(session) !== state) return
          if (state.stage !== stage || !accept(reply)) return
          state.stage++
          if (stage === 8) state.observedAt = performance.now()
        },
      }
    },
  }
}
