export type OllamaTransport = (
  url: string,
  options: {
    method?: 'GET' | 'POST'
    redirect: 'error'
    headers?: Record<string, string>
    signal: AbortSignal
    body?: string
  },
) => Promise<Response>

const maximumJsonBytes = 256_000

async function boundedResponse(response: IncomingMessage) {
  const status = response.statusCode
  assert(status && (status < 300 || status >= 400), 'Loopback redirect refused')
  const chunks: Buffer[] = []
  let bytes = 0
  for await (const chunk of response as AsyncIterable<Buffer>) {
    bytes += chunk.length
    assert(bytes <= maximumJsonBytes, 'Loopback response exceeds the QA budget')
    chunks.push(chunk)
  }
  return new Response(chunks.length ? Buffer.concat(chunks) : null, { status })
}

// Node's default transport can be replaced by --use-env-proxy even for 127.0.0.1.
// An owned Agent without proxyEnv uses a direct socket; redirects are never followed.
/**
 * @param url Literal disposable or production QA loopback URL, never a provider argument.
 * @param options Scoped method, JSON body and cancellation deadline.
 * @returns The bounded result from the exact direct HTTP socket.
 */
export const directLoopback: OllamaTransport = (url, options) => {
  const endpoint = new URL(url)
  assert(endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1')
  assert(!endpoint.username && !endpoint.password && !endpoint.search && !endpoint.hash)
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
import assert from 'node:assert/strict'
import { Agent, type IncomingMessage, request } from 'node:http'
