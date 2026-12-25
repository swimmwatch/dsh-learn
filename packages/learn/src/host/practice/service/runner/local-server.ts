import { once } from 'node:events'
import { createServer, type ServerResponse } from 'node:http'
import type { Readable } from 'node:stream'

import { authenticates, readRunnerToken } from './private-handoff.ts'
import { createSocketPath } from './socket-address.ts'
import { type RunnerError, type RunnerStatus, STATUS } from './status-contract.ts'

const UNAUTHORIZED = 401
const BAD_REQUEST = 400
const INTERNAL_ERROR = 500

const HEADERS = { 'content-type': 'application/json; charset=utf-8', connection: 'close' }
const send = (res: ServerResponse, status: number, body: RunnerStatus | RunnerError) =>
  res.writeHead(status, HEADERS).end(JSON.stringify(body))

/**
 * Receive the inherited token before opening the native status listener.
 * @param home Profile directory for the socket.
 * @param handoff Private channel provided by the caller.
 * @param getStatus Server-owned status snapshot provider.
 * @returns The listening server and its IPC address.
 */
export async function startRunnerServer(
  home: string,
  handoff: Readable,
  getStatus: () => RunnerStatus | Promise<RunnerStatus>,
) {
  const token = await readRunnerToken(handoff)
  const socketPath = await createSocketPath(home)
  const server = createServer((request, response) => {
    const reject = (status: number, code: RunnerError['error']['code']) =>
      send(response, status, { error: { code, message: 'Runner request rejected' } })
    if (!authenticates(request.headers.authorization, token)) {
      return reject(UNAUTHORIZED, 'unauthorized')
    }
    if (
      request.method !== 'GET' ||
      request.url !== STATUS.path ||
      Number(request.headers['content-length']) > 0 ||
      request.headers['transfer-encoding'] !== undefined
    ) {
      return reject(BAD_REQUEST, 'invalid-request')
    }
    void Promise.resolve()
      .then(getStatus)
      .then((status) => send(response, STATUS.ok, status))
      .catch(() => reject(INTERNAL_ERROR, 'internal'))
  })
  server.listen({ path: socketPath })
  await once(server, 'listening')
  return { server, socketPath }
}
