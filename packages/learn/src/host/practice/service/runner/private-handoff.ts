import { timingSafeEqual } from 'node:crypto'
import type { Readable } from 'node:stream'

const TOKEN_LENGTH = 43

/**
 * Consume and close the inherited token channel before opening the listener.
 * @param pipe Inherited readable stream.
 * @returns Bearer value received on the stream.
 */
export async function readRunnerToken(pipe: Readable): Promise<string> {
  let token = ''
  try {
    for await (const chunk of pipe.setEncoding('utf8') as AsyncIterable<string>) {
      token += chunk
      if (token.length > TOKEN_LENGTH) break
    }
  } finally {
    pipe.destroy()
  }
  if (!/^[\w-]{43}$/u.test(token)) throw new Error('Invalid runner token handoff')
  return token
}

/**
 * Compare equal-length bearer values without a prefix-dependent comparison.
 * @param header Received authorization header.
 * @param token Bearer value for this server start.
 * @returns Whether the header authenticates the request.
 */
export function authenticates(header: string | undefined, token: string): boolean {
  const expected = Buffer.from(`Bearer ${token}`)
  const received = Buffer.from(header ?? '')
  return received.length === expected.length && timingSafeEqual(received, expected)
}
