import {
  checkSearchModelIdentity,
  checkSearchModelVectors,
  isSearchModelLoading,
  MODEL_ALIAS,
  SEARCH_MODEL_LOADING_STATUS,
  searchModelControlTexts,
  type SearchModelSpeed,
  searchModelSpeed,
} from '../model/search-model-readiness.ts'

const LOOPBACK = '127.0.0.1'
const MAX_PORT = 65_535
const MODELS_PATH = '/v1/models'
const EMBEDDINGS_PATH = '/v1/embeddings'
const OK = 200
const UNAUTHORIZED = 401
const FORBIDDEN = 403
const OWNERSHIP_LOST = new Error('Unowned search model process')
// Owned launch settings, not compatibility requirements or measured limits.
const MODEL_THREADS = 4
const MODEL_CONTEXT_TOKENS = 4_096
const MODEL_SLEEP_SECONDS = 600

type SearchModelCheck = {
  readonly target: {
    readonly host: string
    readonly port: number
    readonly isOwned: () => Promise<boolean>
  }
  readonly key: string
  readonly signal: AbortSignal
}

type SearchModelCheckPorts = {
  // The runner/composition supplies direct loopback HTTP (no proxy) and the operation signal.
  readonly request: (
    url: string,
    init: RequestInit,
  ) => Promise<
    Pick<Response, 'status' | 'body'> & {
      json(): Promise<unknown>
    }
  >
  readonly nowMs: () => number
}

type FailureReason =
  | 'unowned-process'
  | 'authentication-failed'
  | 'model-mismatch'
  | 'invalid-response'
  | 'request-failed'
  | 'cancelled'

type SearchModelReadiness =
  | { readonly state: 'ready'; readonly speed: SearchModelSpeed | null }
  | { readonly state: 'loading' }
  | { readonly state: 'unavailable'; readonly reason: FailureReason }

type Request = SearchModelCheckPorts['request']
type AuthHeaders = { readonly authorization: string }

/**
 * Describes a launch without reading a secret or acquiring any process resources.
 * @param input The owner's verified installation and private runtime paths.
 * @param input.executable Exact staged llama-server executable.
 * @param input.weightsFile Exact staged Qwen weight verified against the installer pin.
 * @param input.keyFile Owner-only key file prepared by the authorized composition.
 * @param input.port Free loopback port selected by the runner.
 * @returns Executable and argument list for the runner's closed environment.
 */
export function describeSearchModelLaunch(input: {
  readonly executable: string
  readonly weightsFile: string
  readonly keyFile: string
  readonly port: number
}): { readonly executable: string; readonly args: readonly string[] } {
  return {
    executable: input.executable,
    args: [
      '--model',
      input.weightsFile,
      '--alias',
      MODEL_ALIAS,
      '--embedding',
      '--pooling',
      'last',
      '--host',
      LOOPBACK,
      '--port',
      String(input.port),
      '--api-key-file',
      input.keyFile,
      '--no-webui',
      '--offline',
      '--device',
      'none',
      '--threads',
      String(MODEL_THREADS),
      '--ctx-size',
      String(MODEL_CONTEXT_TOKENS),
      '--sleep-idle-seconds',
      String(MODEL_SLEEP_SECONDS),
    ],
  }
}

const unavailable = (reason: FailureReason): SearchModelReadiness => ({
  state: 'unavailable',
  reason,
})
const validPort = (port: number): boolean => Number.isInteger(port) && port > 0 && port <= MAX_PORT

async function requireOwned({ target, signal }: SearchModelCheck): Promise<void> {
  signal.throwIfAborted()
  const owned = await target.isOwned()
  signal.throwIfAborted()
  if (!owned) throw OWNERSHIP_LOST
}

async function successBody(reply: Awaited<ReturnType<Request>>): Promise<unknown> {
  if (reply.status === OK) return reply.json().catch(() => null)
  await reply.body?.cancel()
  return null
}

const failedHttpStatus = (status: number): FailureReason =>
  status === UNAUTHORIZED || status === FORBIDDEN ? 'authentication-failed' : 'request-failed'

/**
 * An anonymous loading reply is the only result eligible for another startup probe.
 * @param input The current endpoint, live ownership proof and startup signal.
 * @param request The direct loopback transport.
 * @param modelsUrl The owned model-list URL.
 * @param headers Used only after a real anonymous authentication denial.
 * @returns Loading, a safe failure, or null for a verified identity.
 */
async function probeIdentity(
  input: SearchModelCheck,
  request: Request,
  modelsUrl: string,
  headers: AuthHeaders,
): Promise<FailureReason | 'loading' | null> {
  const options = { method: 'GET', redirect: 'error', signal: input.signal } as const
  await requireOwned(input)
  const denied = await request(modelsUrl, options)
  if (denied.status === SEARCH_MODEL_LOADING_STATUS) {
    // b13683 listens before model load and checks that state before authentication.
    const body = await denied.json().catch(() => null)
    await requireOwned(input)
    return isSearchModelLoading(body) ? 'loading' : 'request-failed'
  }
  await denied.body?.cancel()
  input.signal.throwIfAborted()
  if (denied.status !== UNAUTHORIZED) return 'authentication-failed'

  // Never send the key before proving both live ownership and rejection of anonymous access.
  await requireOwned(input)
  const models = await request(modelsUrl, { ...options, headers })
  const result = await successBody(models)
  return models.status === OK ? checkSearchModelIdentity(result) : failedHttpStatus(models.status)
}

/**
 * A live owned process is necessary, but only both HTTP proofs establish model readiness.
 * @param input The current live candidate, its private key and operation signal.
 * @param ports Direct loopback HTTP and a local monotonic millisecond clock.
 * @returns Readiness with optional local timing, a startup-only loading result, or a safe failure.
 */
export async function checkSearchModelReadiness(
  input: SearchModelCheck,
  ports: SearchModelCheckPorts,
): Promise<SearchModelReadiness> {
  const { target, key, signal } = input
  if (target.host !== LOOPBACK || !validPort(target.port)) return unavailable('unowned-process')
  if (!key.trim()) return unavailable('authentication-failed')

  const origin = `http://${LOOPBACK}:${String(target.port)}`
  const headers = { authorization: `Bearer ${key}` }
  try {
    const identity = await probeIdentity(input, ports.request, `${origin}${MODELS_PATH}`, headers)
    signal.throwIfAborted()
    if (identity === 'loading') return { state: 'loading' }
    if (identity) return unavailable(identity)
    return await checkControlBatch(input, ports, origin, headers)
  } catch (error) {
    if (signal.aborted) return unavailable('cancelled')
    return unavailable(error === OWNERSHIP_LOST ? 'unowned-process' : 'request-failed')
  }
}

/**
 * Times the embedding exchange, not process startup, identity checks or local validation.
 * @param input The previously authenticated model candidate, with a fresh ownership check.
 * @param ports Direct loopback HTTP and a local monotonic millisecond clock.
 * @param origin The numeric loopback URL origin.
 * @param authHeaders Authorization for the same model whose identity was checked.
 * @returns Control-batch readiness and the local timing if valid.
 */
async function checkControlBatch(
  input: SearchModelCheck,
  ports: SearchModelCheckPorts,
  origin: string,
  authHeaders: AuthHeaders,
): Promise<SearchModelReadiness> {
  const { request, nowMs } = ports
  const body = JSON.stringify({
    model: MODEL_ALIAS,
    input: searchModelControlTexts(),
    encoding_format: 'float',
  })
  await requireOwned(input)
  const started = nowMs()
  const reply = await request(`${origin}${EMBEDDINGS_PATH}`, {
    method: 'POST',
    headers: { ...authHeaders, 'content-type': 'application/json' },
    body,
    signal: input.signal,
    redirect: 'error',
  })
  const result = await successBody(reply)
  const ended = nowMs()
  await requireOwned(input)
  if (reply.status !== OK) return unavailable(failedHttpStatus(reply.status))
  const failure = checkSearchModelVectors(result)
  if (failure) return unavailable(failure)
  return { state: 'ready', speed: searchModelSpeed(started, ended) }
}
