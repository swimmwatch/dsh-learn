import { CHANGE, changeDeadlineMs, type RunnerChangeRequest } from './runner/change-contract.ts'
import { decodeChangeReply } from './runner/change-reply.ts'
import { exchangeRunnerJson } from './runner/client-exchange.ts'
import { type RunnerStatus, STATUS } from './runner/status-contract.ts'
import { isRunnerStatus } from './runner/status-validation.ts'

/**
 * Read the runner status over native IPC, within the status deadline.
 * @param socketPath Private socket or pipe address.
 * @param token Bearer value for this server start.
 * @returns The status reported by the authenticated listener.
 */
export async function getStatus(socketPath: string, token: string): Promise<RunnerStatus> {
  try {
    const { body } = await exchangeRunnerJson(socketPath, token, {
      path: STATUS.path,
      signal: AbortSignal.timeout(STATUS.deadlineMs),
      expectedStatus: STATUS.ok,
    })
    if (!isRunnerStatus(body)) throw new Error('Invalid runner status')
    return body
  } catch {
    throw new Error('Runner status request failed')
  }
}

async function changeCall(
  socket: string,
  token: string,
  id: string,
  method: 'PUT' | 'GET' | 'POST',
  data?: string,
  waitMs = 0,
) {
  try {
    const signal = AbortSignal.timeout(changeDeadlineMs(waitMs))
    const suffix =
      method === 'POST' ? '/stop' : method === 'GET' ? `?waitMs=${encodeURIComponent(waitMs)}` : ''
    const path = `${CHANGE.path}/${encodeURIComponent(id)}${suffix}`
    const reply = await exchangeRunnerJson(socket, token, { path, method, signal }, data)
    const decoded = decodeChangeReply(reply, id, method === 'PUT')
    if (!decoded) throw new Error('Invalid runner change reply')
    return decoded
  } catch {
    throw new Error('Runner change request failed')
  }
}

export const putChange = (socket: string, token: string, id: string, body: RunnerChangeRequest) =>
  changeCall(socket, token, id, 'PUT', JSON.stringify(body))
export const getChange = (socketPath: string, token: string, id: string, waitMs = 0) =>
  changeCall(socketPath, token, id, 'GET', undefined, waitMs)
export const stopChange = (socketPath: string, token: string, id: string) =>
  changeCall(socketPath, token, id, 'POST')
