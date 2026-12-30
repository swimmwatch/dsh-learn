import { isDeepStrictEqual } from 'node:util'

import type { ToolExecution, ToolExecutionResult, ToolsService } from '@deepseek-ai/dsh-tools'
import { z } from 'zod'

import type { BuildTurn } from '../service/stop-knowledge-base.ts'
import type { LocalSearchObservationSource } from './knowledge-base-requests.ts'
import type { bindBuildPortions } from './local-search-results.ts'
import {
  EMBEDDING_DIMENSIONS as DIMS,
  localSearchCommand,
  localSearchResponse,
  readEmbeddingReply,
} from './native-local-search-command.ts'
import type { MaterialCaller } from './prepare-material-source.ts'
import {
  EMPTY_LOCAL_SEARCH_BODY_BYTES,
  extendLocalSearchBody,
  readLocalSearchBody,
} from './scoped-material-file.ts'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Scope = Parameters<LocalSearchObservationSource['read']>[0]
type Pin = Scope & { previewId: string; turn: BuildTurn; authorized(): boolean }
type Command = NonNullable<ReturnType<typeof localSearchCommand>>
type Response = NonNullable<ReturnType<typeof localSearchResponse>>
type Capture = {
  workspace: string
  current: () => boolean
  original?: () => boolean
  before?: ((signal: AbortSignal) => Promise<boolean>) | undefined
  dispatched?(): void
  claim?(): boolean
  release?(): void
  refused?(): void
  noLaunch?(): void | Promise<void>
  cancelled?(): void | Promise<void>
  accept?:
    ((response: Response | undefined, signal: AbortSignal) => void | Promise<void>) | undefined
}
type Hooks = (call: ToolExecution, command: Command) => Promise<Capture | undefined>
type Work = Extract<Awaited<ReturnType<ReturnType<typeof bindBuildPortions>>>, { kind: 'prepared' }>
const OK = 200
const BAD_REQUEST = 400
const UNAUTHORIZED = 401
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

type SettledCommand = {
  scope: Capture
  accept: NonNullable<Capture['accept']>
  timeoutMs: number
  dispatched?: ToolExecutionResult
}
const cancelled = ({ signal }: ToolExecution) => signal.aborted
const denied = (): ToolExecutionResult => {
  const message = 'Не подтверждён допуск этой порции к локальной обработке.'
  return { isError: true, error: { message }, content: [{ type: 'text', text: message }] }
}

const stillAllowed = (scope: Capture, call: ToolExecution) => scope.current() && !cancelled(call)

async function abandon(scope: Capture) {
  try {
    await scope.cancelled?.()
  } catch {
    // The existing writer fences an unacknowledged restoration. It cannot deny ordinary Bash.
  } finally {
    scope.release?.()
  }
}

async function authorizeDispatch(scope: Capture, call: ToolExecution) {
  if (scope.claim?.() === false) return false
  const allowed = await scope.before?.(call.signal)
  if (allowed !== false && stillAllowed(scope, call)) return true
  await abandon(scope)
  return false
}

async function captureDispatch(capture: Hooks, call: ToolExecution) {
  const request = localSearchCommand(call.arguments)
  if (!request) return
  const scope = await capture(call, request).catch(() => undefined)
  if (scope) return { scope, timeoutMs: request.timeoutMs }
}

const errorCode = (outcome: ToolExecutionResult) =>
  outcome.isError ? outcome.error.info?.code : undefined

async function passThrough(scope: Capture, next: () => Promise<ToolExecutionResult>) {
  const result = await next()
  if (errorCode(result) === 'ABORTED_BEFORE_DISPATCH') {
    void Promise.resolve(scope.noLaunch?.()).catch(() => {})
  }
  return result
}

function observeSettled(active: SettledCommand, call: ToolExecution, result: ToolExecutionResult) {
  const { scope, dispatched, timeoutMs, accept } = active
  if (!dispatched || !scope.current()) return
  if (!isDeepStrictEqual(dispatched.value, result.value)) return
  const response = result.isError
    ? undefined
    : localSearchResponse(result.value, scope.workspace, timeoutMs)
  return accept(response, call.signal)
}

/**
 * Deliver only the frozen result of this dispatch and release its reservation on every outcome.
 * @param active The run result and its exact scoped protocol consumer.
 * @param call The original native invocation, frozen by the registry.
 * @param result The frozen final result after the native result policy.
 */
async function settleDispatch(
  active: SettledCommand,
  call: ToolExecution,
  result: ToolExecutionResult,
) {
  const { scope, dispatched } = active
  try {
    const code = errorCode(dispatched ?? result)
    if (code === 'ABORTED_BEFORE_DISPATCH') {
      await scope.noLaunch?.()
      return
    }
    if (code === 'ABORTED' || cancelled(call)) {
      await scope.cancelled?.()
      return
    }
    await observeSettled(active, call, result)
  } finally {
    scope.release?.()
  }
}

/**
 * Record only the registry's own direct native call and require the final result to preserve its
 * normalized command value. This is ordinary native functional evidence, not OS attestation.
 * @param ctx The Learn Host activation scope owning the native registrations.
 * @param capture The admissions of the currently ready storage opening.
 */
export function registerLocalSearchCommands(ctx: Context, capture: Hooks) {
  const pending = new WeakMap<ToolExecution, SettledCommand>()
  ctx.on('tools/execute', async (call, next) => {
    if (!directBash(call)) return next()
    const captured = await captureDispatch(capture, call)
    if (!captured) return next()
    const { scope, timeoutMs } = captured
    const reject = () => {
      scope.refused?.()
      return denied()
    }
    const refuse = () => {
      const original = scope.original ?? scope.current
      return cancelled(call) || !original() ? passThrough(scope, next) : Promise.resolve(reject())
    }
    if (!stillAllowed(scope, call)) return refuse()
    const { accept } = scope
    if (!accept) return reject()
    if (!(await authorizeDispatch(scope, call))) return refuse()
    // The authorization helper suspended even for a read-only step. Recheck at native entry.
    if (!stillAllowed(scope, call)) {
      await abandon(scope)
      return refuse()
    }
    const active: SettledCommand = { scope, timeoutMs, accept }
    pending.set(call, active)
    scope.dispatched?.()
    active.dispatched = await next()
    return active.dispatched
  })
  ctx.on('tools/result', (call, result) => {
    const active = pending.get(call)
    if (!active) return undefined
    pending.delete(call)
    void settleDispatch(active, call, result).catch(() => {})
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
  invalidated?: boolean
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
      const item = readEmbeddingReply(reply.body, model, 1)?.data[0]
      if (!item) return false
      state.vector = item.embedding
      return true
    }
}

const resultOf = (reply: Response | undefined) =>
  reply?.kind === 'response' && reply.status === OK ? reply.body : undefined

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

function live(state: Probes) {
  if (state.invalidated) return false
  const { pin } = state
  if (pin.opening.aborted || !pin.turn.live() || !pin.authorized()) {
    state.invalidated = true
    return false
  }
  return true
}

const fresh = (state: Probes, now: number) => now - state.at <= MAX_AGE && live(state)

type Embedding = {
  request: { method: 'POST'; path: '/v1/embeddings'; body: z.infer<typeof buildInput> }
  statusCode: number
  model: string
  data: NonNullable<ReturnType<typeof readEmbeddingReply>>['data']
}
type Build = {
  work: Work
  qualified: Probes
  embeddings: Embedding[]
  bodyBytes: number
  maxBatch: number
  collectionCheck: 'exists' | 'create' | 'inspect' | 'indexes' | 'ready'
  indexes: number
  upserts: Set<symbol>
  closed?: boolean
  restored?: boolean
  settlingFailure?: boolean
  started?: boolean
  busy?: boolean
  confirmed?: boolean
  points: Array<Work['handoff']['points'][number] & { vector: number[] }>
}

function appendPoints(build: Build, data: Embedding['data']) {
  for (const { embedding } of data) {
    const prepared = build.work.handoff.points[build.points.length]
    if (!prepared) return false
    const point = { ...prepared, vector: embedding }
    const next = extendLocalSearchBody(build.bodyBytes, point)
    if (next === undefined) return false
    build.bodyBytes = next
    build.points.push(point)
  }
  return true
}

const completePoints = (build: Build) => build.points.length === build.work.handoff.points.length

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
    return (reply: Response | undefined) => {
      const present = exists.safeParse(resultOf(reply)).data
      if (!present) return false
      build.collectionCheck = present.result.exists ? 'inspect' : 'create'
      return true
    }
  if (collectionCheck === 'inspect' && addressed(command, store, 'GET', path))
    return (reply: Response | undefined) => {
      if (!collectionInfo.safeParse(resultOf(reply)).success) return false
      build.collectionCheck = 'indexes'
      return true
    }
  if (collectionCheck === 'create' && addressed(command, store, 'PUT', path, collectionConfig))
    return (reply: Response | undefined) => {
      if (!changed.safeParse(resultOf(reply)).success) return false
      build.collectionCheck = 'indexes'
      return true
    }
  const index = pointIndexes[build.indexes]
  const params = { field_name: index, field_schema: 'keyword' }
  if (
    collectionCheck === 'indexes' &&
    index &&
    addressed(command, store, 'PUT', `${path}/index?wait=true`, params)
  )
    return (reply: Response | undefined) => {
      if (!completed.safeParse(resultOf(reply)).success) return false
      if (++build.indexes === pointIndexes.length) build.collectionCheck = 'ready'
      return true
    }
}

/**
 * Match only the next contiguous passages, reassembling the response by the model's index.
 * @param build The one admitted portion and earlier accepted calls.
 * @param model The qualified local embedding endpoint.
 * @param command The immutable native call to check before trusting its response.
 * @param current Whether the originally qualified work is still authorized.
 * @returns The matched response consumer; a known timeout only reduces this attempt's next call.
 */
function captureEmbeddings(
  build: Build,
  model: Endpoint,
  command: Command,
  current: () => boolean,
) {
  const body = buildInput.safeParse(command.body).data
  if (!body || body.model !== build.work.handoff.model) return
  const { input } = body
  const first = build.points.length
  if (input.length > build.maxBatch) return
  const expected = build.work.handoff.inputs.slice(first, first + input.length)
  if (!isDeepStrictEqual(input, expected)) return
  if (!addressed(command, model, 'POST', '/v1/embeddings', body)) return
  const request = { method: 'POST', path: '/v1/embeddings', body } as const
  return async (reply: Response | undefined, signal: AbortSignal) => {
    if (build.points.length !== first) return
    if (reply?.kind === 'timeout' && input.length > 1) {
      build.maxBatch = Math.floor(input.length / 2)
      return
    }
    const response = readEmbeddingReply(resultOf(reply), body.model, input.length)
    if (!response) {
      await failBuild(build, embeddingFailure(reply), signal, current)
      return
    }
    if (!appendPoints(build, response.data)) {
      await failBuild(
        build,
        'Порция не помещается в одну допустимую запись Qdrant.',
        signal,
        current,
      )
      return
    }
    build.embeddings.push({ request, statusCode: OK, ...response })
  }
}

function embeddingFailure(reply: Response | undefined) {
  if (reply?.kind === 'timeout') return 'Локальная модель не успела обработать даже один фрагмент.'
  if (reply?.status === UNAUTHORIZED) return 'Локальная модель отклонила авторизацию.'
  if (reply?.status === BAD_REQUEST)
    return 'Локальная модель отклонила запрос векторизации (HTTP 400).'
  return 'Локальная модель не вернула полный корректный ответ векторизации.'
}

async function failBuild(
  build: Build,
  detail: string,
  signal: AbortSignal,
  current: () => boolean,
) {
  build.closed = true
  build.settlingFailure = true
  try {
    await build.work.fail(detail, signal, () => build.upserts.size === 0 && current())
  } finally {
    build.settlingFailure = false
  }
}

async function closeUnwritten(build: Build) {
  build.closed = true
  if (await build.work.noLaunch(() => build.upserts.size === 0)) build.restored = true
}

/**
 * Match the complete admitted write before dispatch and preserve uncertainty if it loses its ACK.
 * @param build The portion and all its observed embeddings.
 * @param store The verified store endpoint, independent of the current request.
 * @param command The direct upsert with already verified inline or scoped file data.
 * @param current Whether the originally qualified work is still authorized.
 * @returns The deciding consumer for this one write, never a retry command.
 */
function captureUpsert(build: Build, store: Endpoint, command: Command, current: () => boolean) {
  const { work, points, embeddings } = build
  const { collection } = work.handoff
  if (
    !addressed(command, store, 'PUT', `/collections/${collection}/points?wait=true`, {
      points,
    })
  )
    return
  return async (reply: Response | undefined, signal: AbortSignal) => {
    if (!completed.safeParse(resultOf(reply)).success) return
    const outcome = await work.consume(
      {
        scope: work.observationScope,
        embeddings,
        upsert: {
          method: 'PUT',
          collection,
          wait: true,
          statusCode: OK,
          status: 'completed',
          points,
        },
      },
      signal,
      current,
    )
    if (outcome?.kind === 'committed') {
      build.confirmed = outcome.value.kind === 'confirmed' || outcome.value.kind === 'published'
    }
  }
}

/**
 * The native Bash argv cannot carry a large batch. Use the ordinary scoped FS only for the exact
 * admitted upsert filename, and compare the same verified file before and after the command.
 * @param work The build held by this command's captured native turn.
 * @param store The verified Qdrant endpoint.
 * @param command The direct native command whose body refers to this workspace file.
 * @param caller The original native invocation, never an address supplied by the learner.
 * @param cwd The workspace bound to the exact admission.
 * @param current Whether the original scope still authorizes work on this file.
 * @returns The matched upsert candidate, or no proof for file presence or contents alone.
 */
async function captureFileUpsert(
  work: Build,
  store: Endpoint,
  command: Command,
  caller: MaterialCaller,
  cwd: string,
  current: () => boolean,
) {
  const {
    work: { handoff, observationScope },
  } = work
  const path = `/collections/${handoff.collection}/points?wait=true`
  if (!addressed(command, store, 'PUT', path)) return
  const location = `./dsh-learn-points-${observationScope.address.operationId}.json`
  if (command.bodyFile !== location) return
  const before = await readLocalSearchBody(
    location,
    caller.agent,
    { cwd, signal: caller.signal },
    current,
  )
  if (!before || !current()) return
  const body: unknown = JSON.parse(before.text)
  const accept = captureUpsert(work, store, { ...command, body }, current)
  if (!accept) return
  return async (reply: Response | undefined, signal: AbortSignal) => {
    const acknowledged = completed.safeParse(resultOf(reply)).success
    if (!acknowledged || !current()) return
    const after = await readLocalSearchBody(location, caller.agent, { cwd, signal }, current)
    if (isDeepStrictEqual(before, after)) await accept(reply, signal)
  }
}

/**
 * Match only this exact upsert; an unresolved earlier dispatch has no retry command.
 * @param build The one admitted portion and accepted vectors.
 * @param store Its originally qualified Qdrant endpoint.
 * @param command The immutable direct upsert request.
 * @param caller The original command caller for the optional workspace body.
 * @param lifecycle The active build's dispatch reservation.
 * @returns A dispatch candidate, a live refusal, or no stale authority.
 */
async function scopedUpsert(
  build: Build,
  store: Endpoint,
  command: Command,
  caller: MaterialCaller,
  lifecycle: Pick<Capture, 'workspace' | 'current' | 'original' | 'claim' | 'release'>,
): Promise<Capture | undefined> {
  const { workspace, current } = lifecycle
  const mayAccept = build.upserts.size === 0 && completePoints(build)
  const candidate = Symbol()
  // During a scoped file read the caller may lose its admission and continue as ordinary Bash.
  // Until the native route refuses it or proves no launch, that request could write its points.
  build.upserts.add(candidate)
  const accept = !mayAccept
    ? undefined
    : command.bodyFile
      ? await captureFileUpsert(build, store, command, caller, workspace, current).catch(
          () => undefined,
        )
      : captureUpsert(build, store, command, current)
  return {
    ...lifecycle,
    accept,
    refused() {
      build.upserts.delete(candidate)
      if (!current()) void closeUnwritten(build).catch(() => {})
    },
    noLaunch() {
      build.upserts.delete(candidate)
      return closeUnwritten(build)
    },
  }
}

const matchesUpsertAddress = (command: Command, store: Endpoint, collection: string) =>
  addressed(command, store, 'PUT', `/collections/${collection}/points?wait=true`, command.body)

function settlingFailure(
  build: Build,
  model: Endpoint,
  command: Command,
  workspace: string,
  current: () => boolean,
  ownsUpsert: boolean,
) {
  // Close the captured recipe synchronously, before waiting for its failure ACK. Ordinary
  // commands and stale work are not subject to this temporary reservation.
  if (!build.settlingFailure) return
  const ours = ownsUpsert || captureEmbeddings(build, model, command, current)
  if (ours) return { workspace, current: () => build.settlingFailure === true && current() }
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
  const pair = readyPair(state)
  if (!pair) return
  const { model, store } = pair
  const { command, caller, current } = input
  const { collection } = build.work.handoff
  const workspace = state.pin.workspace
  const active = () => !build.closed && !build.confirmed && current()
  const ownsUpsert = matchesUpsertAddress(command, store, collection)
  if (build.closed) return settlingFailure(build, model, command, workspace, current, ownsUpsert)
  if (!active()) return
  const lifecycle = {
    workspace,
    current: active,
    original: current,
    claim() {
      if (build.busy) return false
      build.busy = true
      return true
    },
    release() {
      build.busy = false
    },
  }
  if (ownsUpsert) return scopedUpsert(build, store, command, caller, lifecycle)
  if (command.bodyFile) return
  if (build.collectionCheck !== 'ready') {
    const check = prepareCollection(build, store, command)
    if (!check) return
    return {
      ...lifecycle,
      async accept(reply: Response | undefined, signal: AbortSignal) {
        if (!check(reply))
          await failBuild(build, 'Qdrant не подтвердил подготовку коллекции базы.', signal, current)
      },
    }
  }
  const embed = captureEmbeddings(build, model, command, current)
  if (!embed) return
  const first = !build.started
  return {
    ...lifecycle,
    before: first
      ? async (signal: AbortSignal) => {
          try {
            return await build.work.begin(signal, active, () => {
              void closeUnwritten(build).catch(() => {})
            })
          } catch {
            // A rejected or unknown mark cannot authorize another command on this handoff.
            build.closed = true
            return false
          }
        }
      : undefined,
    dispatched() {
      build.started = true
    },
    noLaunch: () => closeUnwritten(build),
    cancelled: () => closeUnwritten(build),
    accept: embed,
  }
}

const readyPair = ({ model, store }: Probes) => (model && store ? { model, store } : undefined)

/**
 * Correlate ordered local probe results to the exact preview of this opening. The agent runs all
 * commands and their ordinary approvals; the producer does not acquire credentials or launch tools.
 * @returns The opening-local preview producer and the existing observation reader.
 */
export function localSearchPreviews() {
  const pending = new WeakMap<object, Probes>()
  const working = new WeakMap<object, Build>()
  const currentBuild = (build: Build) => live(build.qualified) && build.work.current()
  function corroborated(work: Work, qualified: Probes) {
    const { session, workspace, turn, basisKey, opening } = work.observationScope
    const { pin } = qualified
    return (
      qualified.observedAt !== undefined &&
      pin.session === session &&
      opening === pin.opening &&
      pin.turn.identity === turn &&
      pin.workspace === workspace &&
      JSON.stringify(pin.basis) === basisKey
    )
  }
  function handoff(build: Build) {
    const { work } = build
    if (build.closed || build.upserts.size > 0 || !currentBuild(build)) return
    const { collection, model, inputs, points } = work.handoff
    const offset = build.points.length
    if (offset >= inputs.length) return
    return {
      current: () => !build.closed && build.upserts.size === 0 && currentBuild(build),
      page(limit: number) {
        return {
          collection,
          model,
          partId: work.observationScope.partId,
          offset,
          total: inputs.length,
          inputs: inputs.slice(offset, offset + limit),
          points: points.slice(offset, offset + limit),
        }
      },
    }
  }
  /**
   * Bind an unfinished readiness probe, independently of any retained admitted build.
   * @param session The live native session.
   * @param turn The currently observed model turn.
   * @param workspace Its current local working directory.
   * @param command The immutable direct command.
   * @param authorized Recheck the caller before accepting its observation.
   * @returns Only the expected next probe in the fresh preview scope.
   */
  function probeCapture(
    session: object,
    turn: BuildTurn,
    workspace: string,
    command: Command,
    authorized: () => boolean,
  ): Capture | undefined {
    const state = pending.get(session)
    if (!state || state.pin.turn.identity !== turn.identity) return
    const inScope = () => {
      const now = performance.now()
      return fresh(state, now) && authorized() && pending.get(session) === state
    }
    if (!inScope() || state.pin.workspace !== workspace || command.bodyFile) return
    const { stage } = state
    const probe = `dsh_learn_probe__${state.pin.previewId}`
    const accept =
      modelStep(state, command) ??
      storeAdmission(state, command, probe) ??
      storeProbe(state, command, probe)
    if (!accept) return
    return {
      workspace,
      current: () => inScope() && state.stage === stage,
      accept(reply) {
        if (!reply || !accept(reply)) return
        state.stage++
        if (stage === 8) state.observedAt = performance.now()
      },
    }
  }
  return {
    canPrepare(session: object, turn: BuildTurn) {
      const build = working.get(session)
      const state = build && currentBuild(build) ? build.qualified : pending.get(session)
      return (
        state?.observedAt !== undefined && state.pin.turn.identity === turn.identity && live(state)
      )
    },
    prepare(pin: Pin) {
      const prior = pending.get(pin.session)
      const now = performance.now()
      if (prior?.observedAt !== undefined && prior.pin.turn.identity === pin.turn.identity) {
        const same = current(pin, prior.pin)
        if (same && fresh(prior, now)) return
      }
      pending.set(pin.session, { pin, at: now, stage: 0 })
    },
    read(scope: Scope, signal: AbortSignal) {
      const state = pending.get(scope.session)
      if (signal.aborted || !state || !current(scope, state.pin)) return
      if (!fresh(state, performance.now())) return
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
    continuation(session: object, address: Work['observationScope']['address'], turn: BuildTurn) {
      const build = working.get(session)
      if (!build) return
      if (build.confirmed) return
      const scope = build.work.observationScope
      const ours = scope.turn === turn.identity && isDeepStrictEqual(address, scope.address)
      if (ours) {
        // Keep old captures closed. Only explicit replay can prepare a new handoff from the ACK.
        if (build.restored && currentBuild(build)) return
        return { next: handoff(build) }
      }
      if (!build.closed && currentBuild(build)) return { next: undefined }
    },
    /**
     * Bind the original qualified pair once. Successive portions of the same admission reuse it.
     * @param work The same-opening portion prepared under the existing deciding scope.
     * @returns Only an authorized model-facing handoff.
     */
    install(work: Work) {
      const { session, admission } = work.observationScope
      const prior = working.get(session)
      const qualified =
        prior?.work.observationScope.admission === admission
          ? prior.qualified
          : pending.get(session)
      if (!qualified || !corroborated(work, qualified)) return
      const build: Build = {
        work,
        qualified,
        embeddings: [],
        bodyBytes: EMPTY_LOCAL_SEARCH_BODY_BYTES,
        points: [],
        maxBatch: 64,
        collectionCheck: 'exists',
        indexes: 0,
        upserts: new Set(),
      }
      const next = handoff(build)
      if (!next) return
      working.set(session, build)
      return next
    },
    /**
     * Bind only same-turn commands in the originally captured workspace or drop them.
     * @param caller The current native command's Agent and signal.
     * @param turn The currently observed actual DSH model turn.
     * @param workspace The directory derived from the native Agent, not command arguments.
     * @param command The exact direct curl intent decoded before dispatch.
     * @param authorized Whether this native caller and workspace remain available.
     * @returns The expected result consumer, with no executable side effects.
     */
    async capture(
      caller: MaterialCaller,
      turn: BuildTurn,
      workspace: string,
      command: Command,
      authorized: () => boolean,
    ): Promise<Capture | undefined> {
      const { session } = caller.agent
      const build = working.get(session)
      if (build) {
        const scope = build.work.observationScope
        const original = () => currentBuild(build) && authorized() && working.get(session) === build
        if (original() && scope.turn === turn.identity && scope.workspace === workspace) {
          const capture = await buildCommand(build, build.qualified, {
            command,
            caller,
            current: original,
          })
          if (capture) return capture
        }
      }
      return probeCapture(session, turn, workspace, command, authorized)
    },
  }
}
