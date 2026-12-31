import assert from 'node:assert/strict'
import { Agent, type IncomingMessage, request } from 'node:http'

type DirectTransport = (
  url: string,
  options: {
    method?: 'GET' | 'POST'
    redirect: 'error'
    headers?: Record<string, string>
    signal: AbortSignal
    body?: string
  },
) => Promise<Response>
const routes = ['/api/version', '/api/tags', '/api/ps', '/api/embed'] as const
type Route = (typeof routes)[number]
export type OllamaTransport = (
  route: Route,
  options: Parameters<DirectTransport>[1],
) => Promise<Response>

const maximumJsonBytes = 256_000

async function boundedResponse(response: IncomingMessage) {
  const status = response.statusCode
  assert(status && (status < 300 || status >= 400), 'Ollama transport refused a redirect')
  const chunks: Buffer[] = []
  let bytes = 0
  for await (const chunk of response as AsyncIterable<Buffer>) {
    bytes += chunk.length
    assert(bytes <= maximumJsonBytes, 'Ollama transport response exceeds the QA budget')
    chunks.push(chunk)
  }
  return new Response(chunks.length ? Buffer.concat(chunks) : null, { status })
}

// Node's default transport can be replaced by --use-env-proxy even for 127.0.0.1.
// An owned Agent without proxyEnv uses a direct socket; redirects are never followed.
/**
 * @param url Literal URL constructed by the approved origin binding or an isolated test.
 * @param options Scoped method, JSON body and cancellation deadline.
 * @returns The bounded result from the exact direct HTTP socket.
 */
const requestDirect: DirectTransport = (url, options) => {
  const endpoint = new URL(url)
  const agent = new Agent({ keepAlive: false })
  return new Promise<Response>((resolve, reject) => {
    const outgoing = request(
      endpoint,
      {
        agent,
        method: options.method ?? 'GET',
        signal: options.signal,
        headers: {
          ...options.headers,
          ...(options.body !== undefined && { 'content-length': Buffer.byteLength(options.body) }),
        },
      },
      (response) => {
        void boundedResponse(response).then(resolve, reject)
      },
    )
    outgoing.once('error', reject)
    outgoing.end(options.body)
  }).finally(() => {
    agent.destroy()
  })
}

/**
 * @param url Isolated disposable upstream on loopback; not the configured Ollama path.
 * @param options Scoped fixture request.
 * @returns Response from the same direct HTTP socket implementation used by the Worker runner.
 */
export const directLoopback: DirectTransport = (url, options) => {
  const endpoint = new URL(url)
  assert(endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1')
  assert(!endpoint.username && !endpoint.password && !endpoint.search && !endpoint.hash)
  return requestDirect(url, options)
}

function approvedOrigin(value: unknown) {
  const message = 'LEARN_T4_OLLAMA_ORIGIN must be one bare HTTP RFC1918 IPv4 origin on port 11434'
  assert(typeof value === 'string', message)
  const match = /^http:\/\/((?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}):11434$/u.exec(value)
  assert(match?.[0] === value && match[1], message)
  const octets = match[1].split('.').map(Number)
  const [a, b] = octets
  const privateAddress =
    a === 10 || (a === 172 && b !== undefined && b >= 16 && b <= 31) || (a === 192 && b === 168)
  assert(privateAddress && octets.every((octet) => octet <= 255), message)
  return value
}

/**
 * @param origin The sole Worker-to-Ollama address from the ignored QA profile.
 * @param direct Exact direct transport, replaceable only at the offline test seam.
 * @returns A connector confined to that numeric origin and the four allowed QA requests.
 */
export function bindOllamaTransport(
  origin: unknown,
  direct: DirectTransport = requestDirect,
): OllamaTransport {
  const approved = approvedOrigin(origin)
  return (route, options) => {
    assert(routes.includes(route), 'Unapproved Ollama QA operation')
    assert((options.method ?? 'GET') === (route === '/api/embed' ? 'POST' : 'GET'))
    return direct(`${approved}${route}`, options)
  }
}
