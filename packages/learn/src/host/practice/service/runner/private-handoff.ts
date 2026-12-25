import type { ChildProcess } from 'node:child_process'
import { timingSafeEqual } from 'node:crypto'
import { type Readable, Writable } from 'node:stream'
import { finished } from 'node:stream/promises'

const TOKEN_LENGTH = 43
const TOKEN = /^[\w-]{43}$/u
const INVALID_HANDOFF = 'Invalid runner token handoff'
const RUNNER_TOKEN_FD = 3

/**
 * Send exactly one token through the child's private descriptor 3 and close it.
 * @param child Child spawned with a dedicated pipe at descriptor 3.
 * @param token Fresh bearer value for this server start.
 */
export async function sendRunnerToken(
  child: Pick<ChildProcess, 'stdio'>,
  token: string,
): Promise<void> {
  const pipe = child.stdio[RUNNER_TOKEN_FD]
  if (!(pipe instanceof Writable)) throw new Error(INVALID_HANDOFF)
  try {
    if (!pipe.writable || !TOKEN.test(token)) throw new Error(INVALID_HANDOFF)
    const sent = finished(pipe, { readable: false, cleanup: true })
    pipe.end(token)
    await sent
  } catch {
    throw new Error(INVALID_HANDOFF)
  } finally {
    pipe.destroy()
  }
}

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
  } catch {
    throw new Error(INVALID_HANDOFF)
  } finally {
    pipe.destroy()
  }
  if (!TOKEN.test(token)) throw new Error(INVALID_HANDOFF)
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
