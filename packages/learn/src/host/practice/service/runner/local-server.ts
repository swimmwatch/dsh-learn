import { createServer, type ServerResponse } from 'node:http'
import type { Readable } from 'node:stream'

import { type EngineStatusOptions, readEngineStatus } from './engine-status.ts'
import { bindRunnerListener } from './listener-lifecycle.ts'
import { authenticates, readRunnerToken } from './private-handoff.ts'
import { hasRequestBody, readChangeRequest } from './request-body.ts'
import { MAX_BODY_BYTES } from './runner-json.ts'
import { type RunnerError, type RunnerStatus, STATUS } from './status-contract.ts'

type ChangeRequest = Exclude<Awaited<ReturnType<typeof readChangeRequest>>, string>
type ChangeReply = { status: 200 | 202 | 404 | 409 | 503 | 507; body: object }
type ChangeHandler = (change: ChangeRequest) => ChangeReply | Promise<ChangeReply>

const UNAUTHORIZED = 401
const BAD_REQUEST = 400
const TOO_LARGE = 413
const INTERNAL_ERROR = 500

const HEADERS = { 'content-type': 'application/json; charset=utf-8', connection: 'close' }
const rejected = (code: RunnerError['error']['code']): RunnerError => ({
  error: { code, message: 'Runner request rejected' },
})
function send(res: ServerResponse, status: number, body: object) {
  const json = JSON.stringify(body)
  if (Buffer.byteLength(json) > MAX_BODY_BYTES) {
    return res.writeHead(TOO_LARGE, HEADERS).end(JSON.stringify(rejected('too-large')))
  }
  return res.writeHead(status, HEADERS).end(json)
}

/**
 * Open the native listener only after receiving the inherited token.
 * @param home Profile directory for the socket.
 * @param handoff Private channel provided by the caller.
 * @param status Engine status settings or a server-owned status provider.
 * @param handleChange Server-owned handler for valid change requests.
 * @returns The listening server (async disposal stops it) and its IPC address.
 */
export async function startRunnerServer(
  home: string,
  handoff: Readable,
  status: EngineStatusOptions | (() => RunnerStatus | Promise<RunnerStatus>),
  handleChange?: ChangeHandler,
) {
  const token = await readRunnerToken(handoff)
  const getStatus = typeof status === 'function' ? status : () => readEngineStatus(status)
  const server = createServer((request, response) => {
    const reject = (status: number, code: RunnerError['error']['code']) =>
      send(response, status, rejected(code))
    const serve = async () => {
      if (!authenticates(request.headers.authorization, token)) {
        return reject(UNAUTHORIZED, 'unauthorized')
      }
      if (request.method === 'GET' && request.url === STATUS.path) {
        if (hasRequestBody(request)) return reject(BAD_REQUEST, 'invalid-request')
        return send(response, STATUS.ok, await getStatus())
      }
      if (!handleChange) return reject(BAD_REQUEST, 'invalid-request')
      const change = await readChangeRequest(request)
      if (change === 'too-large') return reject(TOO_LARGE, change)
      if (change === 'invalid-request') return reject(BAD_REQUEST, change)
      const reply = await handleChange(change)
      return send(response, reply.status, reply.body)
    }
    void serve().catch(() => reject(INTERNAL_ERROR, 'internal'))
  })
  return bindRunnerListener(server, home)
}
