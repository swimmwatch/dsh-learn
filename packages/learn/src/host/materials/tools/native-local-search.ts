import { isDeepStrictEqual } from 'node:util'

import type { ToolExecution, ToolExecutionResult, ToolsService } from '@deepseek-ai/dsh-tools'
import { z } from 'zod'

import type { SearchModel } from '../model/knowledge-base.ts'
import type { LocalPortionFailure } from '../service/publish-knowledge-base-portion.ts'
import type { BuildTurn } from '../service/stop-knowledge-base.ts'
import type { LocalSearchObservationSource } from './knowledge-base-requests.ts'
import type { bindBuildPortions } from './local-search-results.ts'
import {
  EMBEDDING_DIMENSIONS as DIMS,
  localSearchCommand,
  localSearchResponse,
  readEmbeddingReply,
} from './native-local-search-command.ts'
import {
  completedUpdate,
  completePortionWindow,
  deleteOperations,
  portionEnvelopeBytes,
  portionUpdate,
  type Reused,
  reusedHandoff,
  reusedPassages,
  verifyPortionWindow,
} from './native-reconciled-portion.ts'
import type { MaterialCaller } from './prepare-material-source.ts'
import { extendLocalSearchBody, readLocalSearchBody } from './scoped-material-file.ts'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Scope = Parameters<LocalSearchObservationSource['read']>[0]
type Pin = Scope & {
  basis: Scope['basis'] & { model: SearchModel }
  previewId: string
  turn: BuildTurn
  authorized(): boolean
  boundWorkspace(): boolean
}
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
  rejectBeforeLaunch?(signal: AbortSignal): Promise<void>
  refused?(): void
  noLaunch?(): void | Promise<void>
  cancelled?(): void | Promise<void>
  accept?:
    ((response: Response | undefined, signal: AbortSignal) => void | Promise<void>) | undefined
}
type AgentBash = ToolExecution & { agent: NonNullable<ToolExecution['agent']> }
type Hooks = (call: AgentBash, command: Command | undefined) => Promise<Capture | undefined>
type Work = Extract<Awaited<ReturnType<ReturnType<typeof bindBuildPortions>>>, { kind: 'prepared' }>
const OK = 200
const BAD_REQUEST = 400
const UNAUTHORIZED = 401
const FORBIDDEN = 403
const INSUFFICIENT_STORAGE = 507
const CONTROL = 'DSH Learn local embedding control.'
const controlPoint = { probe: 'learn' } as const
const MAX_AGE = 5 * 60 * 1_000
const models = z.object({ data: z.tuple([z.object({ id: z.string() })]) })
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
const afterIndex = {
  versionKey: 'fragmentKind',
  fragmentKind: 'batchId',
  batchId: 'ready',
} as const
type CollectionStage = 'exists' | 'create' | 'inspect' | keyof typeof afterIndex | 'ready'
const MAX_EMBEDDING_INPUTS = 64
const buildInput = z.strictObject({
  model: z.string(),
  input: z.array(z.string()).min(1).max(MAX_EMBEDDING_INPUTS),
  encoding_format: z.literal('float'),
})

const current = (scope: Scope, pin: Pin) =>
  scope.session === pin.session &&
  scope.opening === pin.opening &&
  scope.workspace === pin.workspace &&
  isDeepStrictEqual(scope.basis, pin.basis)

const directBash = (call: ToolExecution): call is AgentBash =>
  call.name === 'bash' &&
  call.definition !== undefined &&
  call.toolStep !== undefined &&
  call.agent !== undefined &&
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

async function captureDispatch(capture: Hooks, call: AgentBash) {
  const request = localSearchCommand(call.arguments)
  const scope = await capture(call, request).catch(() => undefined)
  if (request && scope) return { scope, timeoutMs: request.timeoutMs }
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

async function settleRefusal(scope: Capture, signal: AbortSignal) {
  if (scope.claim?.() === false) return
  try {
    await scope.rejectBeforeLaunch?.(signal)
  } finally {
    scope.release?.()
  }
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
    if (scope.rejectBeforeLaunch) {
      await settleRefusal(scope, call.signal)
      return reject()
    }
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
type LocalPair = { model: Endpoint; store: Endpoint }
type ProbePoint = LocalPair & { vector: number[] }
type ModelProbe =
  | { kind: 'model-anonymous' }
  | { kind: 'model-authenticated'; port: number }
  | { kind: 'model-vector'; model: Endpoint }
type StoreAdmission =
  | { kind: 'store-anonymous'; model: Endpoint; vector: number[] }
  | { kind: 'store-authenticated'; model: Endpoint; vector: number[]; port: number }
type StoreProbe = { kind: 'create' | 'write' | 'query' | 'remove'; control: ProbePoint }
type ReadyProbe = { kind: 'ready'; pair: LocalPair; observedAt: number }
type ProbeStep = ModelProbe | StoreAdmission | StoreProbe | ReadyProbe
type ProbeReply = (reply: Response) => ProbeStep | undefined
type Probes = {
  pin: Pin
  at: number
  step: ProbeStep
  invalidated?: boolean
}

function matchesTarget(
  command: Command,
  endpoint: Endpoint | undefined,
  method: string,
  path: string,
) {
  return (
    command.method === method &&
    command.path === path &&
    command.port === endpoint?.port &&
    command.header === endpoint.header
  )
}

const addressed = (
  command: Command,
  endpoint: Endpoint | undefined,
  method: string,
  path: string,
  body?: unknown,
) => matchesTarget(command, endpoint, method, path) && isDeepStrictEqual(command.body, body)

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
 * @param step The pending model command with the authority supplied by its previous step.
 * @param model The captured expected alias.
 * @param request The exact direct native invocation before dispatch.
 * @returns A validator for this one expected model response, if addressed.
 */
function modelStep(step: ModelProbe, model: string, request: Command): ProbeReply | undefined {
  if (step.kind === 'model-anonymous') {
    if (!noHeader(request, '/v1/models')) return
    return (reply) =>
      challenge(reply) ? { kind: 'model-authenticated', port: request.port } : undefined
  }
  const { header, port } = request
  if (step.kind === 'model-authenticated') {
    if (!header || !withHeader(request, '/v1/models', step.port)) return
    return (reply) => {
      const listing = models.safeParse(resultOf(reply)).data
      if (listing?.data[0].id === model) return { kind: 'model-vector', model: { port, header } }
    }
  }
  const payload = { model, input: [CONTROL], encoding_format: 'float' }
  if (addressed(request, step.model, 'POST', '/v1/embeddings', payload))
    return (reply) => {
      const control = readEmbeddingReply(resultOf(reply), model, [CONTROL])?.[0]
      if (control) return { kind: 'store-anonymous', model: step.model, vector: control.vector }
    }
}

const resultOf = (reply: Response | undefined) =>
  reply?.kind === 'response' && reply.status === OK ? reply.body : undefined

function storeAdmission(
  step: StoreAdmission,
  request: Command,
  probe: string,
): ProbeReply | undefined {
  const { model, vector } = step
  if (step.kind === 'store-anonymous') {
    if (request.port === model.port || !noHeader(request, '/collections')) return
    return (reply: Response) => {
      if (challenge(reply))
        return { kind: 'store-authenticated', model, vector, port: request.port }
    }
  }
  const { header, port } = request
  if (header && withHeader(request, '/collections', step.port))
    return (reply: Response) => {
      const inventory = collections.safeParse(resultOf(reply)).data
      if (!inventory || inventory.result.collections.some(({ name }) => name === probe)) return
      return { kind: 'create', control: { model, store: { port, header }, vector } }
    }
}

/**
 * Read the already owned store probe and qualify its pair only after cleanup is acknowledged.
 * @param step The owned control vector and exact pending store probe step.
 * @param request The exact direct native invocation.
 * @param probe The isolated collection reserved for this preview.
 * @returns The validator for this stage, if the request belongs to it.
 */
function storeProbe(step: StoreProbe, request: Command, probe: string): ProbeReply | undefined {
  const path = `/collections/${probe}`
  const { model, store, vector } = step.control
  const created = { vectors: { size: DIMS, distance: 'Cosine' } }
  if (step.kind === 'create' && addressed(request, store, 'PUT', path, created))
    return (reply) =>
      changed.safeParse(resultOf(reply)).success ? { ...step, kind: 'write' } : undefined
  const point = { id: 1, vector, payload: controlPoint }
  if (
    step.kind === 'write' &&
    addressed(request, store, 'PUT', `${path}/points?wait=true`, { points: [point] })
  )
    return (reply) =>
      completed.safeParse(resultOf(reply)).success ? { ...step, kind: 'query' } : undefined
  const query = { query: vector, limit: 1, with_payload: true }
  if (step.kind === 'query' && addressed(request, store, 'POST', `${path}/points/query`, query))
    return (reply: Response) => {
      const agreed = found.safeParse(resultOf(reply)).data
      if (isDeepStrictEqual(agreed?.result.points[0].payload, controlPoint))
        return { ...step, kind: 'remove' }
    }
  if (step.kind === 'remove' && addressed(request, store, 'DELETE', path)) {
    return (reply) => {
      if (changed.safeParse(resultOf(reply)).success)
        return { kind: 'ready', pair: { model, store }, observedAt: performance.now() }
    }
  }
}

function probeStep(
  step: Exclude<ProbeStep, { kind: 'ready' }>,
  model: string,
  command: Command,
  probe: string,
) {
  switch (step.kind) {
    case 'model-anonymous':
    case 'model-authenticated':
    case 'model-vector':
      return modelStep(step, model, command)
    case 'store-anonymous':
    case 'store-authenticated':
      return storeAdmission(step, command, probe)
    default:
      return storeProbe(step, command, probe)
  }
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

type Build = {
  work: Work
  qualified: Probes
  pair: LocalPair
  bodyBytes: number
  maxBatch: number
  collectionCheck: CollectionStage
  upserts: Set<symbol>
  closed?: boolean
  restored?: boolean
  settlingFailure?: boolean
  storeRejected?: boolean
  started?: boolean
  busy?: boolean
  confirmed?: boolean
  points: Array<Point & { vector: number[] }>
  remaining: Work['handoff']['passages']
  reused: Reused
  removed: ReturnType<typeof deleteOperations>
  verify: Parameters<typeof verifyPortionWindow>[0]
  verifyOffset?: number | undefined
}
type Point = Work['handoff']['passages'][number]['point']

function buildReadback(work: Work, reused: Reused) {
  const { passages, verify, obsolete } = work.handoff
  if (!verify.length && !reused.length && !obsolete.length) return []
  const expected = new Map(passages.map(({ point }) => [point.id, point]))
  for (const point of verify) if (!expected.has(point.id)) expected.set(point.id, point)
  return [...expected.values(), ...obsolete.map(({ id }) => ({ id, payload: null }))]
}

// Route both the envelope-only check and a vector append through the same bounded size decision.
function withinBodyBudget<T>(
  size: number | undefined,
  accept: (size: number) => T,
  refuse: () => T,
) {
  return size === undefined ? refuse() : accept(size)
}

function appendPoints(
  build: Build,
  data: NonNullable<ReturnType<typeof readEmbeddingReply<Point>>>,
) {
  for (const { slot, vector } of data) {
    const point = { ...slot, vector }
    const next = extendLocalSearchBody(build.bodyBytes, point, build.points.length === 0)
    const accepted = withinBodyBudget(
      next,
      (bytes) => {
        build.bodyBytes = bytes
        build.points.push(point)
        return true
      },
      () => false,
    )
    if (!accepted) return false
  }
  return true
}

const completePoints = (build: Build) => build.points.length === build.remaining.length

/**
 * Check or create only this build's collection and confirm its indexes before indexing passages.
 * @param build The one admitted portion and current collection preparation stage.
 * @param store The previously qualified local store endpoint.
 * @param command The immutable request that the Session agent is about to execute.
 * @param stage The captured collection step, before it has completed.
 * @returns The consumer for this stage's exact collection result.
 */
function prepareCollection(
  build: Build,
  store: Endpoint,
  command: Command,
  stage: Exclude<CollectionStage, 'ready'>,
) {
  const path = `/collections/${build.work.handoff.collection}`
  if (stage === 'exists') {
    if (!addressed(command, store, 'GET', `${path}/exists`)) return
    return (reply: Response | undefined) => {
      const present = exists.safeParse(resultOf(reply)).data
      if (!present) return false
      build.collectionCheck = present.result.exists ? 'inspect' : 'create'
      return true
    }
  }
  if (stage === 'inspect') {
    if (!addressed(command, store, 'GET', path)) return
    return (reply: Response | undefined) => {
      if (!collectionInfo.safeParse(resultOf(reply)).success) return false
      build.collectionCheck = 'versionKey'
      return true
    }
  }
  if (stage === 'create') {
    if (!addressed(command, store, 'PUT', path, collectionConfig)) return
    return (reply: Response | undefined) => {
      if (!changed.safeParse(resultOf(reply)).success) return false
      build.collectionCheck = 'versionKey'
      return true
    }
  }
  const params = { field_name: stage, field_schema: 'keyword' }
  if (addressed(command, store, 'PUT', `${path}/index?wait=true`, params))
    return (reply: Response | undefined) => {
      if (!completed.safeParse(resultOf(reply)).success) return false
      build.collectionCheck = afterIndex[stage]
      return true
    }
}

/**
 * Match only the next contiguous passages, reassembling the response by the model's index.
 * @param build The one admitted portion and earlier accepted calls.
 * @param model The qualified local embedding endpoint.
 * @param command The immutable native call to check before trusting its response.
 * @param current Whether the originally qualified work is still authorized.
 * @returns The matched step and its response consumer; a timeout reduces only this attempt's batch.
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
  const expected = build.remaining.slice(first, first + input.length)
  if (
    !isDeepStrictEqual(
      input,
      expected.map(({ text }) => text),
    )
  )
    return
  if (!matchesTarget(command, model, 'POST', '/v1/embeddings')) return
  return {
    current: () => build.points.length === first && input.length <= build.maxBatch,
    accept: async (reply: Response | undefined, signal: AbortSignal) => {
      if (reply?.kind === 'timeout' && input.length > 1) {
        build.maxBatch = Math.floor(input.length / 2)
        return
      }
      const response = readEmbeddingReply(
        resultOf(reply),
        body.model,
        expected.map(({ point }) => point),
      )
      if (!response) {
        await failBuild(build, embeddingFailure(reply), signal, current)
        return
      }
      if (!appendPoints(build, response)) await rejectOversize(build, signal, current, current)
    },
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
    await build.work.fail(
      { reason: 'processor-unavailable', effect: 'not-dispatched', detail },
      signal,
      () => build.upserts.size === 0 && current(),
    )
  } finally {
    build.settlingFailure = false
  }
}

async function closeUnwritten(build: Build) {
  build.closed = true
  if (await build.work.noLaunch(() => build.upserts.size === 0)) build.restored = true
}

const OVERSIZE_PORTION = 'Порция не помещается в одну допустимую запись Qdrant.'

const matchesUpsertBody = (build: Build, body: unknown) =>
  isDeepStrictEqual(body, portionUpdate(build.points, build.reused, build.removed))

async function confirmUpsert(build: Build, signal: AbortSignal, current: () => boolean) {
  const outcome = await build.work.confirm(signal, current)
  if (outcome?.kind === 'committed') {
    build.confirmed = outcome.value.kind === 'confirmed' || outcome.value.kind === 'published'
  }
}

const qdrantError = z.object({
  result: z.undefined().optional(),
  status: z.strictObject({ error: z.string() }),
  time: z.number().nonnegative(),
})
const middlewareRefusals = new Map([
  [UNAUTHORIZED, 'Invalid API key or JWT'],
  [FORBIDDEN, 'Invalid JWT, stateful validation failed'],
])

function upsertFailure(reply: Response | undefined): LocalPortionFailure | undefined {
  if (reply?.kind !== 'response') return
  const { status, rawBody } = reply
  // Qdrant 1.21 REST middleware sends these authentication failures before calling the handler.
  const refusal = middlewareRefusals.get(status)
  if (refusal !== undefined && rawBody === refusal)
    return {
      reason: 'processor-unavailable',
      effect: 'refused',
      detail: 'Qdrant отклонил авторизацию записи порции.',
    }
  if (status !== INSUFFICIENT_STORAGE) return
  const error = qdrantError.safeParse(reply.body).data?.status.error
  if (!error?.startsWith('Insufficient storage: ')) return
  // The quota error can follow an applied shard or batch member. Preserve the processing mark.
  return {
    reason: 'storage-error',
    effect: 'uncertain',
    detail: 'Qdrant сообщил о нехватке места для записи порции.',
  }
}

function verifiedUpsert(
  build: Build,
  current: () => boolean,
  sameFile?: (signal: AbortSignal) => Promise<boolean>,
) {
  return async (reply: Response | undefined, signal: AbortSignal) => {
    const metadata = build.reused.length + build.removed.length
    const failure = upsertFailure(reply)
    const finished = completedUpdate(resultOf(reply), build.points.length, metadata)
    if (!failure && !finished) return
    if (sameFile && !(await sameFile(signal))) return
    if (failure) {
      build.storeRejected = true
      await build.work.fail(failure, signal, current)
      return
    }
    if (build.verify.length) {
      build.verifyOffset = 0
      return
    }
    await confirmUpsert(build, signal, current)
  }
}

/**
 * A completed conditional metadata update does not guarantee that each target was present.
 * @param build The live portion after its one acknowledged store mutation.
 * @param offset The pending readback window, already matched to this portion.
 * @param command The immutable exact ready-to-read native invocation.
 * @param lifecycle The active build's dispatch reservation.
 * @returns A consumer that verifies every span before the existing deciding write.
 */
function captureUpdatedPoints(
  build: Build,
  offset: number,
  command: Command,
  lifecycle: Pick<Capture, 'workspace' | 'current' | 'original' | 'claim' | 'release'>,
): Capture | undefined {
  const { collection } = build.work.handoff
  const points = build.verify
  const { expected, body } = verifyPortionWindow(points, offset)
  if (!addressed(command, build.pair.store, 'POST', `/collections/${collection}/points`, body))
    return
  const current = () => build.verifyOffset === offset && lifecycle.current()
  const close = () => {
    build.closed = true
  }
  return {
    ...lifecycle,
    current,
    noLaunch: close,
    cancelled: close,
    async accept(reply, signal) {
      if (!completePortionWindow(resultOf(reply), expected)) {
        close()
        return
      }
      const next = offset + expected.length
      if (next === points.length) await confirmUpsert(build, signal, current)
      else build.verifyOffset = next
    },
  }
}

async function markPortion(build: Build, current: () => boolean, signal: AbortSignal) {
  try {
    return await build.work.begin(signal, current, () => {
      void closeUnwritten(build).catch(() => {})
    })
  } catch {
    // A rejected or unknown mark cannot authorize another command on this handoff.
    build.closed = true
    return false
  }
}

// An acknowledged processing mark is required for work and for a prelaunch failure write.
function afterMark<T>(build: Build, current: () => boolean, signal: AbortSignal, accept: () => T) {
  if (build.started) return Promise.resolve(accept())
  return markPortion(build, current, signal).then((marked) => (marked ? accept() : false))
}

async function rejectOversize(
  build: Build,
  signal: AbortSignal,
  current: () => boolean,
  original: () => boolean,
) {
  await afterMark(build, current, signal, () =>
    failBuild(build, OVERSIZE_PORTION, signal, original),
  )
}

/**
 * The native Bash argv cannot carry a large batch. Use the ordinary scoped FS only for the exact
 * admitted upsert filename, and compare the same verified file before and after the command.
 * @param build The build held by this command's captured native turn.
 * @param command The direct native command whose body refers to this workspace file.
 * @param caller The original native invocation, never an address supplied by the learner.
 * @param cwd The workspace bound to the exact admission.
 * @param current Whether the original scope still authorizes work on this file.
 * @param inspect Whether the same native binding still owns diagnostic matching of the body.
 * @returns The matched upsert candidate, or no proof for file presence or contents alone.
 */
async function captureFileUpsert(
  build: Build,
  command: Command,
  caller: MaterialCaller,
  cwd: string,
  current: () => boolean,
  inspect = current,
) {
  const { observationScope } = build.work
  const location = `./dsh-learn-points-${observationScope.address.operationId}.json`
  if (command.bodyFile !== location) return
  const before = await readLocalSearchBody(
    location,
    caller.agent,
    { cwd, signal: caller.signal },
    inspect,
  )
  if (!before || !inspect()) return
  const body: unknown = JSON.parse(before.text)
  if (!matchesUpsertBody(build, body)) return
  return verifiedUpsert(build, current, async (signal) => {
    const after = await readLocalSearchBody(location, caller.agent, { cwd, signal }, current)
    return isDeepStrictEqual(before, after)
  })
}

function captureInlineUpsert(build: Build, body: unknown, current: () => boolean) {
  if (!matchesUpsertBody(build, body)) return
  return verifiedUpsert(build, current)
}

/**
 * Match only this exact upsert; an unresolved earlier dispatch has no retry command.
 * @param build The one admitted portion and accepted vectors.
 * @param command The immutable direct upsert request.
 * @param caller The original command caller for the optional workspace body.
 * @param lifecycle The active build's dispatch reservation.
 * @returns A dispatch candidate, a live refusal, or no stale authority.
 */
function scopedUpsert(
  build: Build,
  command: Command,
  caller: MaterialCaller,
  lifecycle: UpsertLifecycle,
) {
  return withinBodyBudget<Capture | Promise<Capture>>(
    extendLocalSearchBody(build.bodyBytes),
    () => captureUpsert(build, command, caller, lifecycle),
    () => ({
      ...lifecycle,
      rejectBeforeLaunch: (signal) =>
        rejectOversize(build, signal, lifecycle.current, lifecycle.original),
    }),
  )
}

type UpsertLifecycle = Pick<Capture, 'workspace' | 'current' | 'claim' | 'release'> & {
  original: () => boolean
  bound: () => boolean
}

/**
 * Hold the dispatch reservation until the native result or a confirmed no-launch.
 * @param build The one admitted portion and accepted vectors.
 * @param command The immutable direct upsert request.
 * @param caller The original command caller for the optional workspace body.
 * @param lifecycle The active build's dispatch reservation.
 * @returns The scoped consumer, including cleanup for an unlaunched command.
 */
async function captureUpsert(
  build: Build,
  command: Command,
  caller: MaterialCaller,
  lifecycle: UpsertLifecycle,
): Promise<Capture> {
  const { workspace, current } = lifecycle
  const cleanup = build.removed.length > 0
  const inspect = cleanup ? lifecycle.bound : current
  const slotFree = build.upserts.size === 0
  const prepared = build.collectionCheck === 'ready' && completePoints(build)
  // An unresolved dispatch prevents acceptance, not recognition of its exact cleanup body.
  const inspectBody = prepared && (slotFree || cleanup)
  const candidate = Symbol()
  // During a scoped file read the caller may lose its admission and continue as ordinary Bash.
  // Until the native route refuses it or proves no launch, that request could write its points.
  build.upserts.add(candidate)
  const matched = !inspectBody
    ? undefined
    : command.bodyFile
      ? await captureFileUpsert(build, command, caller, workspace, current, inspect).catch(
          () => undefined,
        )
      : captureInlineUpsert(build, command.body, current)
  return {
    ...lifecycle,
    // A recognized conditional delete cannot fall through as ordinary Bash on stale proof.
    original: matched && cleanup ? lifecycle.bound : lifecycle.original,
    accept: slotFree ? matched : undefined,
    before: (signal) => afterMark(build, current, signal, () => true),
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

const matchesUpsertAddress = (
  command: Command,
  store: Endpoint,
  collection: string,
  reused: boolean,
) =>
  reused
    ? matchesTarget(command, store, 'POST', `/collections/${collection}/points/batch?wait=true`)
    : matchesTarget(command, store, 'PUT', `/collections/${collection}/points?wait=true`)

const usesMixedUpdate = ({ reused, removed }: Build) => reused.length + removed.length > 0

/**
 * Refuse an exact previously bound cleanup or rejected write, without claiming ordinary Bash.
 * @param build The previous work in this Session, not a reconstruction from the command.
 * @param command The proposed direct write; address alone does not establish a match.
 * @param caller The original native invocation, used only for scoped body-file matching.
 * @param workspace The workspace of that invocation.
 * @param bound Whether the same native binding still owns the command.
 * @returns A refusal only for an exact match to the captured conditional operation.
 */
async function staleWrite(
  build: Build,
  command: Command,
  caller: MaterialCaller,
  workspace: string,
  bound: () => boolean,
): Promise<Capture | undefined> {
  if (build.confirmed || (!build.storeRejected && build.removed.length === 0)) return
  const { collection } = build.work.handoff
  if (!matchesUpsertAddress(command, build.pair.store, collection, usesMixedUpdate(build))) return
  const exact = command.bodyFile
    ? await captureFileUpsert(build, command, caller, workspace, bound).catch(() => undefined)
    : matchesUpsertBody(build, command.body)
  if (exact) return { workspace, current: bound }
}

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
 * @param input The validated native command and original local caller.
 * @param input.command The immutable parsed direct call.
 * @param input.caller The original native Agent and cancellation scope.
 * @param input.current Whether this captured build is still current in the same live turn.
 * @param input.bound Whether the native binding still owns this invocation after work revocation.
 * @returns The ordered capture and pre-dispatch acknowledgement, or no matched work.
 */
async function buildCommand(
  build: Build,
  input: { command: Command; caller: MaterialCaller; current: () => boolean; bound: () => boolean },
) {
  const { model, store } = build.pair
  const { command, caller, current, bound } = input
  const { collection } = build.work.handoff
  const { workspace } = build.qualified.pin
  const active = () => !build.closed && !build.confirmed && current()
  const ownsUpsert = matchesUpsertAddress(command, store, collection, usesMixedUpdate(build))
  if (build.closed) return settlingFailure(build, model, command, workspace, current, ownsUpsert)
  if (build.confirmed) return
  const lifecycle = {
    workspace,
    current: active,
    original: current,
    bound,
    claim() {
      if (build.busy) return false
      build.busy = true
      return true
    },
    release() {
      build.busy = false
    },
  }
  if (ownsUpsert) return scopedUpsert(build, command, caller, lifecycle)
  if (command.bodyFile) return
  if (build.verifyOffset !== undefined)
    return captureUpdatedPoints(build, build.verifyOffset, command, lifecycle)
  const { collectionCheck } = build
  if (collectionCheck !== 'ready') {
    const check = prepareCollection(build, store, command, collectionCheck)
    if (!check) return
    return {
      ...lifecycle,
      current: () => active() && build.collectionCheck === collectionCheck,
      async accept(reply: Response | undefined, signal: AbortSignal) {
        if (!check(reply))
          await failBuild(build, 'Qdrant не подтвердил подготовку коллекции базы.', signal, current)
      },
    }
  }
  const embed = captureEmbeddings(build, model, command, current)
  if (!embed) return
  // The next offset or batch limit may change between capture and the native reservation.
  const atCapturedStep = () => active() && embed.current()
  return {
    ...lifecycle,
    current: atCapturedStep,
    before: (signal: AbortSignal) => afterMark(build, atCapturedStep, signal, () => true),
    dispatched() {
      build.started = true
    },
    noLaunch: () => closeUnwritten(build),
    cancelled: () => closeUnwritten(build),
    accept: embed.accept,
  }
}

/**
 * Correlate ordered local probe results to the exact preview of this opening. The agent runs all
 * commands and their ordinary approvals; the producer does not acquire credentials or launch tools.
 * @param opening The one storage opening owning both verified previews and prepared work.
 * @returns The opening-local preview producer and the existing observation reader.
 */
export function localSearchPreviews(opening: AbortSignal) {
  const pending = new WeakMap<object, Probes>()
  const answering = new WeakMap<object, Probes>()
  // Anonymous challenges cannot identify a model. Only the last offered recipe consumes them.
  const probing = new WeakMap<object, Probes>()
  const working = new WeakMap<object, Build>()
  // Readiness qualifies the pre-start request. A frozen admission supplies its own source guard.
  const liveBuildTurn = ({ pin }: Probes) =>
    !opening.aborted && pin.turn.live() && pin.boundWorkspace()
  const samePairScope = (scope: Scope, pin: Pin) =>
    scope.session === pin.session &&
    scope.opening === pin.opening &&
    scope.workspace === pin.workspace &&
    scope.basis.courseId === pin.basis.courseId &&
    isDeepStrictEqual(scope.basis.model, pin.basis.model)
  // Content can change independently of the already verified endpoints. It never renews the lease.
  const reusable = (state: Probes, now: number) =>
    !state.invalidated && now - state.at <= MAX_AGE && liveBuildTurn(state)
  function rebindReady(pin: Pin, prior: Probes, now: number) {
    if (!samePairScope(pin, prior.pin) || !reusable(prior, now) || !pin.authorized()) return false
    pending.set(pin.session, { pin, at: prior.at, step: prior.step })
    if (probing.get(pin.session) === prior) probing.delete(pin.session)
    return true
  }
  const currentBuild = (build: Build) => liveBuildTurn(build.qualified) && build.work.current()
  function corroborated(work: Work, qualified: Probes) {
    const { workspace, turn, basisKey } = work.observationScope
    const { pin } = qualified
    const { courseId, model, sources } = pin.basis
    return (
      pin.turn.identity === turn &&
      pin.workspace === workspace &&
      JSON.stringify({ courseId, model, sources }) === basisKey
    )
  }
  /**
   * @param build The one live native portion, including its original authorized scope.
   * @returns Only the next confirmed offset or the next bounded native post-write check.
   */
  function handoff(build: Build) {
    const { work } = build
    if (build.closed || !currentBuild(build)) return
    const { collection, model } = work.handoff
    const { partId } = work.observationScope
    if (build.verifyOffset !== undefined) {
      const { body: coverageBody } = verifyPortionWindow(build.verify, build.verifyOffset)
      return {
        current: () => !build.closed && currentBuild(build),
        page: () => ({ collection, partId, coverageBody }),
      }
    }
    if (build.upserts.size > 0) return
    const { remaining, reused } = build
    const offset = build.points.length
    const obsolete = build.work.handoff.obsolete.map(({ id }) => id)
    if (offset >= remaining.length && !reused.length && !obsolete.length) return
    const changes = reusedHandoff(reused)
    return {
      current: () => !build.closed && build.upserts.size === 0 && currentBuild(build),
      page(limit: number) {
        const page = remaining.slice(offset, offset + limit)
        return {
          collection,
          model,
          partId,
          offset,
          total: remaining.length,
          inputs: page.map(({ text }) => text),
          points: page.map(({ point }) => point),
          ...(changes && { reused: changes }),
          ...(obsolete.length > 0 && { obsolete }),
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
    const state = probing.get(session)
    if (!state || state.pin.turn.identity !== turn.identity) return
    const { step } = state
    if (step.kind === 'ready') return
    const inScope = () => {
      const now = performance.now()
      return fresh(state, now) && authorized() && probing.get(session) === state
    }
    if (!inScope() || state.pin.workspace !== workspace || command.bodyFile) return
    const probe = `dsh_learn_probe__${state.pin.previewId}`
    const accept = probeStep(step, state.pin.basis.model.modelName, command, probe)
    if (!accept) return
    return {
      workspace,
      current: () => inScope() && state.step === step,
      accept(reply) {
        if (!reply) return
        const next = accept(reply)
        if (next) state.step = next
      },
    }
  }
  return {
    /**
     * Lend endpoint matching, not endpoint values. A query or deletion owns its separate course
     * and record checks; the completed control probe proves only this local pair.
     * @param session The original native Session object.
     * @param turn The observed native turn of the command or request.
     * @param workspace The workspace derived from that caller, not an argument.
     * @param authorized Whether the original Agent and workspace still own the invocation.
     * @param historical Whether to use the independently prepared answering pair.
     * @returns A fresh, revocable pair observation, private to this opening.
     */
    qualifiedPair(
      session: object,
      turn: BuildTurn,
      workspace: string,
      authorized: () => boolean,
      historical = false,
    ) {
      const candidates = historical ? answering : pending
      const state = candidates.get(session)
      if (state?.step.kind !== 'ready') return
      const { step } = state
      const { pair, observedAt } = step
      // Rebinding content keeps this receipt; a new probe never inherits its identity.
      const selectedReceipt = () => candidates.get(session)?.step === step
      const same = () => {
        const age = performance.now() - observedAt
        return (
          !opening.aborted &&
          selectedReceipt() &&
          state.pin.turn.identity === turn.identity &&
          state.pin.workspace === workspace &&
          age <= MAX_AGE &&
          turn.live() &&
          authorized() &&
          (!historical || live(state))
        )
      }
      if (!same()) return
      const matches = (endpoint: Endpoint, command: Pick<Command, 'port' | 'header'>) =>
        same() && endpoint.port === command.port && endpoint.header === command.header
      return {
        workspace,
        courseId: state.pin.basis.courseId,
        model: state.pin.basis.model,
        current: same,
        matchesModel: (command: Pick<Command, 'port' | 'header'>) => matches(pair.model, command),
        matchesStore: (command: Pick<Command, 'port' | 'header'>) => matches(pair.store, command),
      }
    },
    canPrepare(session: object, turn: BuildTurn) {
      const build = working.get(session)
      const state = build && currentBuild(build) ? build.qualified : pending.get(session)
      return (
        state?.step.kind === 'ready' &&
        state.pin.turn.identity === turn.identity &&
        liveBuildTurn(state)
      )
    },
    prepare(input: Omit<Pin, 'opening'>) {
      const pin = { ...input, opening }
      const prior = pending.get(pin.session)
      const now = performance.now()
      if (prior?.step.kind === 'ready' && prior.pin.turn.identity === pin.turn.identity) {
        const same = current(pin, prior.pin)
        if (same && fresh(prior, now)) return
        if (!same && rebindReady(pin, prior, now)) return
      }
      const next: Probes = { pin, at: now, step: { kind: 'model-anonymous' } }
      pending.set(pin.session, next)
      probing.set(pin.session, next)
    },
    prepareAnswering(input: Omit<Pin, 'opening'>) {
      const pin = { ...input, opening }
      const prior = answering.get(pin.session)
      const now = performance.now()
      if (
        prior?.pin.turn.identity === pin.turn.identity &&
        current(pin, prior.pin) &&
        fresh(prior, now)
      ) {
        probing.set(pin.session, prior)
        return prior.pin.previewId
      }
      const next: Probes = { pin, at: now, step: { kind: 'model-anonymous' } }
      answering.set(pin.session, next)
      probing.set(pin.session, next)
      return pin.previewId
    },
    /**
     * Only preview and the read-only plan hint may borrow endpoint facts for fresh content.
     * A start requires the exact binding that the refreshed preview establishes.
     * @param scope The current eligible and verified content basis.
     * @param signal The lifetime of the read requesting those facts.
     * @param reuse A live preview turn, or the plan hint's existing Session-local turn.
     * @returns The original observed readiness and a revocable release guard.
     */
    read(scope: Scope, signal: AbortSignal, reuse?: true | BuildTurn) {
      const state = pending.get(scope.session)
      if (state?.step.kind !== 'ready') return
      const { step, pin } = state
      const { workspace, session, opening } = pin
      const stillCurrent = () => {
        if (signal.aborted || pending.get(session) !== state) return false
        if (reuse !== undefined && reuse !== true && reuse.identity !== pin.turn.identity)
          return false
        const now = performance.now()
        if (current(scope, pin)) return reusable(state, now) && pin.authorized()
        return reuse !== undefined && samePairScope(scope, pin) && reusable(state, now)
      }
      if (!stillCurrent()) return
      return {
        facts: {
          workspace,
          session,
          opening,
          basis: scope.basis,
          observedAt: step.observedAt,
          modelVerified: true,
          storeVerified: true,
        },
        current: stillCurrent,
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
      if (qualified?.step.kind !== 'ready' || !corroborated(work, qualified)) return
      const { remaining, reused } = reusedPassages(work.handoff.passages, work.handoff.observed)
      const verify = buildReadback(work, reused)
      const removed = deleteOperations(work.handoff.obsolete)
      const build: Build = {
        work,
        qualified,
        pair: qualified.step.pair,
        bodyBytes: portionEnvelopeBytes(reused, removed, remaining.length > 0),
        points: [],
        remaining,
        reused,
        removed,
        verify,
        maxBatch: MAX_EMBEDDING_INPUTS,
        collectionCheck: 'exists',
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
      let captured: Capture | undefined
      if (build) {
        const scope = build.work.observationScope
        const bound = () =>
          liveBuildTurn(build.qualified) && authorized() && working.get(session) === build
        const original = () => bound() && build.work.current()
        if (scope.turn === turn.identity && scope.workspace === workspace && bound()) {
          captured =
            !build.storeRejected && original()
              ? await buildCommand(build, { command, caller, current: original, bound })
              : await staleWrite(build, command, caller, workspace, bound)
        }
      }
      return captured ?? probeCapture(session, turn, workspace, command, authorized)
    },
  }
}
