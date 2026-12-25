import type { IncomingMessage } from 'node:http'

const MAX_BODY_BYTES = 16 * 1024 * 1024
const MAX_WAIT_MS = 30_000
const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const CHANGE_PATH =
  /^\/v1\/changes\/([\dA-Fa-f]{8}-(?:[\dA-Fa-f]{4}-){3}[\dA-Fa-f]{12})(\/stop|\?waitMs=(\d+))?$/u
const INVALID = 'invalid-request'
export const hasRequestBody = (request: IncomingMessage) =>
  Number(request.headers['content-length']) > 0 ||
  request.headers['transfer-encoding'] !== undefined

function changeBody(value: unknown) {
  if (typeof value !== 'object' || value === null || !('kind' in value)) return
  const { kind } = value
  const keys = Object.keys(value).length
  if (keys === 1) return kind === 'verify' || kind === 'remove-all' ? { kind } : undefined
  if (keys === 2 && 'languageProfileId' in value) return profileBody(kind, value.languageProfileId)
}
function profileBody(kind: unknown, id: unknown) {
  if ((kind === 'install-profile' || kind === 'remove-profile') && typeof id === 'string' && id)
    return { kind, languageProfileId: id }
}

async function readBody(request: IncomingMessage) {
  if (Number(request.headers['content-length']) > MAX_BODY_BYTES) return 'too-large' as const
  let bytes = Buffer.alloc(0)
  let length = 0
  try {
    // Raw HTTP chunks are buffers. Do not destroy the socket before replying to overflow.
    const chunks: AsyncIterable<Buffer> = request.iterator({ destroyOnReturn: false })
    for await (const chunk of chunks) {
      const next = length + chunk.length
      if (next > MAX_BODY_BYTES) return 'too-large' as const
      if (next > bytes.length) {
        const grown = Buffer.allocUnsafe(Math.max(next, Math.min(bytes.length * 2, MAX_BODY_BYTES)))
        bytes.copy(grown, 0, 0, length)
        bytes = grown
      }
      chunk.copy(bytes, length)
      length = next
    }
    return changeBody(JSON.parse(UTF8.decode(bytes.subarray(0, length)))) ?? INVALID
  } catch {
    return INVALID
  }
}
/**
 * Decode the operation and validate its input before invoking the change handler.
 * @param request Authenticated incoming HTTP request.
 * @returns A validated change or a wire error code.
 */
export const readChangeRequest = async (request: IncomingMessage) => {
  const [, changeId, suffix = '', wait = '0'] = CHANGE_PATH.exec(String(request.url)) ?? []
  if (!changeId) return INVALID
  if (request.method === 'PUT' && !suffix) {
    const body = await readBody(request)
    return typeof body === 'string' ? body : { operation: 'putChange' as const, changeId, body }
  }
  return hasRequestBody(request)
    ? INVALID
    : readBodyless(changeId, suffix, Number(wait), request.method)
}
function readBodyless(changeId: string, suffix: string, waitMs: number, method?: string) {
  if (method === 'POST' && suffix === '/stop') return { operation: 'stopChange' as const, changeId }
  if (method === 'GET' && suffix !== '/stop' && waitMs <= MAX_WAIT_MS)
    return { operation: 'getChange' as const, changeId, waitMs }
  return INVALID
}
