import { type IncomingMessage, request, type RequestOptions } from 'node:http'

import { CHANGE, type RunnerChangeRequest } from './runner/change-contract.ts'
import { decodeChangeReply } from './runner/change-reply.ts'
import { readRunnerJson } from './runner/runner-json.ts'
import { type RunnerStatus, STATUS } from './runner/status-contract.ts'
import { isRunnerStatus } from './runner/status-validation.ts'

async function exchange(socketPath: string, token: string, options: RequestOptions, data?: string) {
  if (!socketPath) throw new Error('Missing socket path')
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    request({ ...options, socketPath, headers: { authorization: `Bearer ${token}` } }, resolve)
      .on('error', reject)
      .end(data)
  })
  const parsed = await readRunnerJson(response)
  if (typeof parsed === 'string') {
    response.destroy()
    throw new Error('Invalid runner response body')
  }
  return { status: response.statusCode, body: parsed.body }
}

/**
 * Read the runner status over native IPC, within the status deadline.
 * @param socketPath Private socket or pipe address.
 * @param token Bearer value for this server start.
 * @returns The status reported by the authenticated listener.
 */
export async function getStatus(socketPath: string, token: string): Promise<RunnerStatus> {
  try {
    const { status, body } = await exchange(socketPath, token, {
      path: STATUS.path,
      signal: AbortSignal.timeout(STATUS.deadlineMs),
    })
    if (status !== STATUS.ok || !isRunnerStatus(body)) throw new Error('Invalid runner status')
    return body
  } catch {
    throw new Error('Runner status request failed')
  }
}

const changePath = (id: string) => `${CHANGE.path}/${encodeURIComponent(id)}`
async function changeCall(
  socket: string,
  token: string,
  id: string,
  method: 'PUT' | 'GET' | 'POST',
  suffix = '',
  data?: string,
) {
  try {
    const signal = AbortSignal.timeout(CHANGE.deadlineMs)
    const path = `${changePath(id)}${suffix}`
    const reply = await exchange(socket, token, { path, method, signal }, data)
    const decoded = decodeChangeReply(reply, id, method === 'PUT')
    if (!decoded) throw new Error('Invalid runner change reply')
    return decoded
  } catch {
    throw new Error('Runner change request failed')
  }
}

export const putChange = (socket: string, token: string, id: string, body: RunnerChangeRequest) =>
  changeCall(socket, token, id, 'PUT', '', JSON.stringify(body))
export const getChange = (socketPath: string, token: string, id: string, waitMs = 0) =>
  changeCall(socketPath, token, id, 'GET', `?waitMs=${encodeURIComponent(waitMs)}`)
export const stopChange = (socketPath: string, token: string, id: string) =>
  changeCall(socketPath, token, id, 'POST', '/stop')
