import type { IncomingMessage } from 'node:http'

export const MAX_BODY_BYTES = 16 * 1024 * 1024
const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

/**
 * Read the bounded UTF-8 JSON body of an IPC request or reply.
 * @param message Native HTTP message with raw buffer chunks.
 * @returns Parsed JSON or a safe wire error code.
 */
export async function readRunnerJson(message: IncomingMessage) {
  if (Number(message.headers['content-length']) > MAX_BODY_BYTES) return 'too-large' as const
  let bytes = Buffer.alloc(0)
  let length = 0
  try {
    // Let the server reply to an oversized request before closing its connection.
    const chunks: AsyncIterable<Buffer> = message.iterator({ destroyOnReturn: false })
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
    const body: unknown = JSON.parse(UTF8.decode(bytes.subarray(0, length)))
    return { body }
  } catch {
    return 'invalid-request' as const
  }
}
