import { randomBytes } from 'node:crypto'
import { mkdtempDisposable, rename, writeFile } from 'node:fs/promises'
import { type IncomingMessage, request } from 'node:http'
import { dirname, join } from 'node:path'

import {
  describeVectorStoreConfig,
  validVectorStoreLaunch,
  validVectorStorePort,
  VECTOR_STORE_LOOPBACK,
  type VectorStoreLaunch,
} from '../model/vector-store-config.ts'

const CREDENTIAL_RECORD = 'dsh-learn/processing-vector-store'
type ApiKeyRecord = { kind: 'api-key'; key: string }
export type VectorStoreCredentials = {
  readRecord(record: typeof CREDENTIAL_RECORD): Promise<unknown>
  modifyRecord(
    record: typeof CREDENTIAL_RECORD,
    mutate: (current: unknown) => Promise<ApiKeyRecord | undefined>,
  ): Promise<unknown>
}

type LaunchPorts = {
  credentials: VectorStoreCredentials
  writePrivateSettings?: typeof writeOwnedSettings
}

const unavailable = <Reason extends string>(reason: Reason) => ({
  state: 'unavailable' as const,
  reason,
})

function apiKey(record: unknown) {
  if (!record || typeof record !== 'object') return
  if (!('kind' in record) || record.kind !== 'api-key' || !('key' in record)) return
  const key = record.key
  // Learn only generates URL-safe ASCII; do not normalize an invalid stored record into a credential.
  if (typeof key === 'string' && /^[\w-]+$/u.test(key)) return key
}

async function loadOwnedKey(load: () => Promise<unknown>) {
  try {
    const key = apiKey(await load())
    if (key) return key
  } catch {
    // Neither credential backend diagnostics nor record values are readiness information.
  }
  throw new TrialFailure('credential-unavailable')
}

async function writeOwnedSettings(path: string, contents: string, signal: AbortSignal) {
  // The process owner qualifies the private parent (including its Windows ACL). On POSIX, the
  // newly created file is owner-only. Atomic replacement never writes through an existing link.
  await using stage = await mkdtempDisposable(join(dirname(path), '.qdrant-settings-'))
  const file = join(stage.path, 'config.json')
  await writeFile(file, contents, { flag: 'wx', mode: 0o600, signal })
  signal.throwIfAborted()
  await rename(file, path)
}

/**
 * Initializes only Learn's Qdrant credential and returns no secret-bearing launch arguments.
 * @param launch The runtime's assigned port and owned directories, separate from installation files.
 * @param ports Launch collaborators.
 * @param ports.credentials The native record seam supplied by composition.
 * @param ports.writePrivateSettings Optional substitute for the owner-only runtime file writer.
 * @param signal Bounds preparation before starting the process.
 * @returns Launch args only after the private settings write, or a safe unavailability reason.
 */
export async function prepareVectorStoreLaunch(
  launch: VectorStoreLaunch,
  { credentials, writePrivateSettings = writeOwnedSettings }: LaunchPorts,
  signal: AbortSignal,
) {
  try {
    signal.throwIfAborted()
    if (!validVectorStoreLaunch(launch)) return unavailable('invalid-config')
    const key = await loadOwnedKey(() =>
      credentials.modifyRecord(CREDENTIAL_RECORD, (current) => {
        if (current !== undefined || signal.aborted) return Promise.resolve(undefined)
        return Promise.resolve({ kind: 'api-key', key: randomBytes(32).toString('base64url') })
      }),
    )
    signal.throwIfAborted()
    const settings = describeVectorStoreConfig(launch, key)
    await writePrivateSettings(settings.path, settings.contents, signal)
    signal.throwIfAborted()
    return { state: 'prepared' as const, args: ['--config-path', settings.path] }
  } catch (error) {
    return failureResult(error, signal, 'storage-error')
  }
}

const OK = 200
const UNAUTHORIZED = 401
const FORBIDDEN = 403
const INTERNAL_SERVER_ERROR = 500
const INSUFFICIENT_STORAGE = 507
const STARTUP_CHECK_MS = 30_000
const MAX_REPLY_BYTES = 1024 * 1024
const COLLECTIONS = '/collections'
// Outside the course namespace (dsh_learn__<course>__<number>); stable so a repeat replaces
// its own synthetic point after an interrupted trial, without accumulating points or collections.
const TRIAL_COLLECTION = 'dsh_learn_trial'
const TRIAL_PATH = `${COLLECTIONS}/${TRIAL_COLLECTION}`
const TRIAL_ID = 1
const TRIAL_VECTOR = [1, 0, 0] as const
const TRIAL_QUERY = { query: TRIAL_VECTOR, limit: 1, filter: { must: [{ has_id: [TRIAL_ID] }] } }

type Target = {
  host: string
  port: number
  /** Re-prove that the owned live child is still serving this exact endpoint. */
  isOwned(): Promise<boolean>
}
type HttpCall = {
  method: 'GET' | 'PUT' | 'POST'
  path: string
  headers: Record<string, string>
  body?: string | undefined
}
type VectorStoreHttp = (
  port: number,
  call: HttpCall,
  signal: AbortSignal,
) => Promise<{ status: number | undefined; body: string }>
type FailureReason =
  | 'credential-unavailable'
  | 'ownership-mismatch'
  | 'authentication-failed'
  | 'invalid-response'
  | 'storage-error'

class TrialFailure extends Error {
  readonly reason: FailureReason
  constructor(reason: FailureReason) {
    super(reason)
    this.reason = reason
  }
}

function failureResult(
  error: unknown,
  signal: AbortSignal,
  fallback: 'processor-unavailable' | 'storage-error',
) {
  if (signal.aborted) return unavailable('cancelled')
  if (error instanceof TrialFailure) return unavailable(error.reason)
  return unavailable(fallback)
}

async function readReply(response: IncomingMessage) {
  // IncomingMessage yields Buffers unless the reader opts into a text encoding.
  const stream: AsyncIterable<Buffer> = response
  const chunks: Buffer[] = []
  let bytes = 0
  for await (const chunk of stream) {
    bytes += chunk.length
    if (bytes > MAX_REPLY_BYTES) throw new TrialFailure('invalid-response')
    chunks.push(chunk)
  }
  return { status: response.statusCode, body: Buffer.concat(chunks).toString('utf8') }
}

// A direct socket to the literal loopback address: no process-global proxy or redirect handling.
const directHttp: VectorStoreHttp = (port, { method, path, headers, body }, signal) =>
  new Promise((resolve, reject) => {
    const options = {
      hostname: VECTOR_STORE_LOOPBACK,
      port,
      method,
      path,
      headers,
      signal,
      agent: false as const,
    }
    const client = request(options, (response) => {
      void readReply(response).then(resolve, reject)
    })
    client.once('error', reject)
    client.end(body)
  })

function checkedResult({ status, body }: Awaited<ReturnType<VectorStoreHttp>>): unknown {
  const noSpace = status === INTERNAL_SERVER_ERROR && body.includes('No space left on device')
  if (status === INSUFFICIENT_STORAGE || noSpace) throw new TrialFailure('storage-error')
  if (status === UNAUTHORIZED || status === FORBIDDEN)
    throw new TrialFailure('authentication-failed')
  if (status !== OK) throw new Error('Qdrant request failed')

  let value: unknown
  try {
    value = JSON.parse(body)
  } catch {
    throw new TrialFailure('invalid-response')
  }
  if (field(value, 'status') !== 'ok') throw new TrialFailure('invalid-response')
  return field(value, 'result')
}

function field(value: unknown, key: string): unknown {
  if (value && typeof value === 'object' && key in value) return Reflect.get(value, key)
}

function collectionNames(result: unknown) {
  const collections = field(result, 'collections')
  if (!Array.isArray(collections)) throw new TrialFailure('invalid-response')
  return collections.map((item: unknown) => {
    const name = field(item, 'name')
    if (typeof name !== 'string') throw new TrialFailure('invalid-response')
    return name
  })
}

function requireCompleted(result: unknown) {
  if (field(result, 'status') !== 'completed') throw new TrialFailure('invalid-response')
}

// The startup proof and every subsequent HTTP effect (even cleanup) require current ownership.
/**
 * Checks the owned authenticated endpoint; it never tries another address or trusts public health.
 * @param target The process owner's selected loopback port and live identity check.
 * @param credentials The native read seam for Learn's owned record only.
 * @param signal Bounds the caller's check, including each trial mutation.
 * @param http The direct HTTP transport, replaceable by controlled reply fixtures.
 * @returns Ready only after exact trial results and absence of the erased trial point.
 */
export async function checkVectorStoreReadiness(
  target: Target,
  credentials: Pick<VectorStoreCredentials, 'readRecord'>,
  signal: AbortSignal,
  http: VectorStoreHttp = directHttp,
) {
  const { host, port } = target
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(STARTUP_CHECK_MS)])
  const owned = async () => {
    deadline.throwIfAborted()
    if (!(await target.isOwned())) throw new TrialFailure('ownership-mismatch')
    deadline.throwIfAborted()
  }
  const guarded = async (call: HttpCall) => {
    await owned()
    return http(port, call, deadline)
  }
  try {
    deadline.throwIfAborted()
    if (host !== VECTOR_STORE_LOOPBACK || !validVectorStorePort(port))
      return unavailable('invalid-config')
    const key = await loadOwnedKey(() => credentials.readRecord(CREDENTIAL_RECORD))
    const deny = await guarded({ method: 'GET', path: COLLECTIONS, headers: {} })
    if (deny.status !== UNAUTHORIZED) throw new TrialFailure('ownership-mismatch')
    const call: AuthenticatedCall = async (method, path, payload) => {
      const headers: Record<string, string> = { 'api-key': key }
      if (payload !== undefined) headers['content-type'] = 'application/json'
      const body = payload === undefined ? undefined : JSON.stringify(payload)
      const reply = await guarded({ method, path, headers, body })
      return checkedResult(reply)
    }
    await runTrial(call)
    await owned()
    return { state: 'ready' as const }
  } catch (error) {
    return failureResult(error, signal, 'processor-unavailable')
  }
}

type AuthenticatedCall = (
  method: HttpCall['method'],
  path: string,
  payload?: object,
) => Promise<unknown>

/**
 * Runs on the dedicated collection only; never accepts a collection or point from the caller.
 * @param call The authenticated, ownership-gated REST call for this run.
 */
async function runTrial(call: AuthenticatedCall) {
  const collections = collectionNames(await call('GET', COLLECTIONS))
  if (!collections.includes(TRIAL_COLLECTION)) {
    const created = await call('PUT', TRIAL_PATH, {
      vectors: { size: TRIAL_VECTOR.length, distance: 'Cosine' },
    })
    if (created !== true) throw new TrialFailure('invalid-response')
  }
  requireCompleted(
    await call('PUT', `${TRIAL_PATH}/points?wait=true`, {
      points: [{ id: TRIAL_ID, vector: TRIAL_VECTOR }],
    }),
  )
  const found = field(await call('POST', `${TRIAL_PATH}/points/query`, TRIAL_QUERY), 'points')
  requireCompleted(
    await call('POST', `${TRIAL_PATH}/points/delete?wait=true`, { points: [TRIAL_ID] }),
  )
  const erased = field(await call('POST', `${TRIAL_PATH}/points/query`, TRIAL_QUERY), 'points')
  if (!foundTrialPoint(found) || !Array.isArray(erased) || erased.length !== 0)
    throw new TrialFailure('invalid-response')
}

function foundTrialPoint(points: unknown) {
  if (!Array.isArray(points) || points.length !== 1) return false
  const point: unknown = points[0]
  const score = field(point, 'score')
  return field(point, 'id') === TRIAL_ID && Number.isFinite(score)
}
