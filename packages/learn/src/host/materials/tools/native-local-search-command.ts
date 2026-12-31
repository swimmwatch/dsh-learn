import { z } from 'zod'

import { matchesDisableQuantization } from './qdrant-wire.ts'

const MAX_INLINE = 64_000
const MAX_ARGUMENT = 96_000
const COMMAND_PREFIX = "curl --disable --silent --show-error --noproxy '*' --max-time "
const WRITE_STATUS = " --write-out '\\nLEARN_HTTP:%{http_code}\\n' "
const bodyType = " --header 'Content-Type: application/json' --data-raw "
const bodyFilePattern =
  /^ --header 'Content-Type: application\/json' --data-binary '@(\.\/dsh-learn-points-[a-f0-9-]+\.json)'$/u
const headerPattern = /^ --header '@\.\/([\w.-]+\.headers)'/u
const methodPattern = /^([1-9]\d{0,2}) --request (GET|POST|PUT|DELETE|PATCH)/u
const loopbackPattern = /^'http:\/\/127\.0\.0\.1:([1-9]\d{0,4})(\/[\w./-]+(?:\?wait=true)?)'$/u
const statusPattern = /\nLEARN_HTTP:([1-5]\d\d)\n$/u
const stream = z.strictObject({ text: z.string(), truncated: z.literal(false) })
const foreground = z.strictObject({
  kind: z.literal('foreground'),
  cwd: z.string(),
  exitCode: z.number(),
  signal: z.null(),
  timedOut: z.literal(false),
  aborted: z.literal(false),
  timeoutMs: z.number(),
  stdout: stream,
  stderr: stream,
  sandbox: z
    .object({
      denied: z.literal(false),
      runnerFailed: z.literal(false).optional(),
      remote: z.literal(false).optional(),
    })
    .optional(),
})
const args = z.strictObject({
  description: z.string().optional(),
  command: z.string(),
  timeoutMs: z.number().optional(),
})

const HTTP_TIMEOUT = 28
type NativeResponse =
  | { kind: 'response'; status: number; body: unknown; rawBody?: string }
  | { kind: 'timeout'; status?: never }
export const EMBEDDING_DIMENSIONS = 2_560
const vectorEntry = z.object({
  index: z.number(),
  embedding: z.array(z.number()).length(EMBEDDING_DIMENSIONS),
})
const embeddingReply = z.object({ model: z.string(), data: z.array(vectorEntry) })

/**
 * Read one response for exactly the requested inputs, in the model's declared index order.
 * @param raw The model's JSON result, not a model statement in chat.
 * @param model The admitted alias.
 * @param expected The owned slots corresponding to the exact request.
 * @returns The owned slot paired with each finite vector, or no usable result.
 */
export function readEmbeddingReply<T>(raw: unknown, model: string, expected: readonly T[]) {
  const reply = embeddingReply.safeParse(raw).data
  if (reply?.model !== model || reply.data.length !== expected.length) return
  const data = reply.data.sort((left, right) => left.index - right.index)
  const paired = []
  for (const [index, slot] of expected.entries()) {
    const entry = data[index]
    if (entry?.index !== index) return
    paired.push({ slot, vector: entry.embedding })
  }
  return paired
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

function parseBody(tail: string) {
  if (!tail.startsWith(bodyType)) return
  const raw = tail.slice(bodyType.length)
  if (!/^'[^'\r\n]+'$/u.test(raw)) return
  return parseJson(raw.slice(1, -1))
}

function parsePayload(bodyArg: string): { body?: unknown; bodyFile?: string } | undefined {
  if (bodyArg === '') return {}
  const bodyFile = bodyFilePattern.exec(bodyArg)?.[1]
  if (bodyFile) return { bodyFile }
  const body = parseBody(bodyArg)
  if (body) return { body }
}

function parseTarget(tail: string) {
  const statusAt = tail.lastIndexOf(WRITE_STATUS)
  if (statusAt < 0) return
  const url = loopbackPattern.exec(tail.slice(statusAt + WRITE_STATUS.length))
  if (!url?.[2]) return
  const port = Number(url[1])
  if (port > 65_535) return
  const header = headerPattern.exec(tail)
  const bodyArg = tail.slice(header?.[0].length ?? 0, statusAt)
  const payload = parsePayload(bodyArg)
  if (!payload) return
  return { port, path: url[2], header: header?.[1], body: payload.body, bodyFile: payload.bodyFile }
}

function observedTarget(method: string | undefined, target: ReturnType<typeof parseTarget>) {
  if (!target) return
  // Only this scoped setup mutation is part of the observed native PATCH dialect.
  if (method === 'PATCH' && !matchesDisableQuantization(target.path, target.body)) return
  return target
}

/**
 * Recognize one literal, direct curl invocation, not general shell syntax. The body is a single
 * quoted JSON argument; no shell expansion, wrapper, redirects or additional option is allowed.
 * @param input The native Bash invocation's registry-frozen arguments.
 * @returns The request that this one invocation addresses, without reading any credentials.
 */
export function localSearchCommand(input: unknown) {
  const parsed = args.safeParse(input).data
  if (!parsed) return
  const { command, timeoutMs } = parsed
  if (Buffer.byteLength(command) > MAX_ARGUMENT || !command.startsWith(COMMAND_PREFIX)) return
  const remainder = command.slice(COMMAND_PREFIX.length)
  const method = methodPattern.exec(remainder)
  if (!method) return
  const seconds = Number(method[1])
  if (seconds < 60 || seconds > 290 || timeoutMs !== (seconds + 5) * 1_000) return
  const target = observedTarget(method[2], parseTarget(remainder.slice(method[0].length)))
  if (!target) return
  return { ...target, method: method[2], timeoutMs }
}

/**
 * Accept the exact native settled foreground DTO and decode its bounded HTTP response.
 * @param value The actual native result value, never Session text or a separate stdout claim.
 * @param workspace The current command's captured workspace (no workdir override is admitted).
 * @param timeoutMs The enclosing native wait, deliberately longer than curl's own deadline.
 * @returns A complete HTTP reply, a known direct curl timeout, or no usable result.
 */
export function localSearchResponse(
  value: unknown,
  workspace: string,
  timeoutMs: number,
): NativeResponse | undefined {
  const result = foreground.safeParse(value).data
  if (result?.cwd !== workspace || result.timeoutMs !== timeoutMs) return
  const { stdout, stderr, exitCode } = result
  if (Buffer.byteLength(stdout.text) > MAX_INLINE || Buffer.byteLength(stderr.text) > MAX_INLINE)
    return
  if (exitCode === HTTP_TIMEOUT) return { kind: 'timeout' } as const
  if (exitCode !== 0 || stderr.text !== '') return
  const status = statusPattern.exec(stdout.text)
  if (!status) return
  const rawBody = stdout.text.slice(0, status.index)
  return {
    kind: 'response',
    status: Number(status[1]),
    body: parseJson(rawBody),
    rawBody,
  } as const
}
