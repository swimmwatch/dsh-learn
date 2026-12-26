import { createServer, type ServerResponse } from 'node:http'
import type { Readable } from 'node:stream'

import type { RunnerChangeReply } from './change-contract.ts'
import { bindRunnerListener } from './listener-lifecycle.ts'
import { authenticates, readRunnerToken } from './private-handoff.ts'
import { hasRequestBody, readChangeRequest } from './request-body.ts'
import { MAX_BODY_BYTES } from './runner-json.ts'
import { RUNNER_ERRORS, runnerError, type RunnerStatus, STATUS } from './status-contract.ts'

type ChangeRequest = Exclude<Awaited<ReturnType<typeof readChangeRequest>>, string>
type ChangeReply = { status: RunnerChangeReply['status']; body: object }
type ChangeHandler = (change: ChangeRequest) => ChangeReply | Promise<ChangeReply>

const HEADERS = { 'content-type': 'application/json; charset=utf-8', connection: 'close' }
function send(res: ServerResponse, status: number, body: object) {
  const json = JSON.stringify(body)
  if (Buffer.byteLength(json) > MAX_BODY_BYTES) {
    return res
      .writeHead(RUNNER_ERRORS['too-large'], HEADERS)
      .end(JSON.stringify(runnerError('too-large')))
  }
  return res.writeHead(status, HEADERS).end(json)
}

/**
 * Open the native listener only after receiving the inherited token.
 * @param home Profile directory for the socket.
 * @param handoff Private channel provided by the caller.
 * @param getStatus Server-owned status provider.
 * @param handleChange Server-owned handler for valid change requests.
 * @returns The listening server (async disposal stops it) and its IPC address.
 */
export async function startRunnerServer(
  home: string,
  handoff: Readable,
  getStatus: () => RunnerStatus | Promise<RunnerStatus>,
  handleChange?: ChangeHandler,
) {
  const token = await readRunnerToken(handoff)
  const server = createServer((request, response) => {
    const reject = (code: keyof typeof RUNNER_ERRORS) =>
      send(response, RUNNER_ERRORS[code], runnerError(code))
    const serve = async () => {
      if (!authenticates(request.headers.authorization, token)) {
        return reject('unauthorized')
      }
      if (request.method === 'GET' && request.url === STATUS.path) {
        if (hasRequestBody(request)) return reject('invalid-request')
        return send(response, STATUS.ok, await getStatus())
      }
      if (!handleChange) return reject('invalid-request')
      const change = await readChangeRequest(request)
      if (typeof change === 'string') return reject(change)
      const reply = await handleChange(change)
      return send(response, reply.status, reply.body)
    }
    void serve().catch(() => reject('internal'))
  })
  return bindRunnerListener(server, home)
}
