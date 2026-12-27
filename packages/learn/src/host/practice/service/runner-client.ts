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

type ChangeCommand =
  { method: 'PUT'; data: string } | { method: 'GET'; waitMs: number } | { method: 'POST' }
type ChangeCall = { socketPath: string; token: string; changeId: string } & ChangeCommand

async function changeCall(call: ChangeCall) {
  const { socketPath, token, changeId, method } = call
  try {
    const waitMs = method === 'GET' ? call.waitMs : 0
    const signal = AbortSignal.timeout(changeDeadlineMs(waitMs))
    const suffix =
      method === 'POST'
        ? CHANGE.stopSuffix
        : method === 'GET'
          ? `?${CHANGE.waitQueryKey}=${encodeURIComponent(waitMs)}`
          : ''
    const path = `${CHANGE.path}/${encodeURIComponent(changeId)}${suffix}`
    const data = method === 'PUT' ? call.data : undefined
    const reply = await exchangeRunnerJson(socketPath, token, { path, method, signal }, data)
    const decoded = decodeChangeReply(reply, changeId, method === 'PUT')
    if (!decoded) throw new Error('Invalid runner change reply')
    return decoded
  } catch {
    throw new Error('Runner change request failed')
  }
}

export const putChange = (
  socketPath: string,
  token: string,
  changeId: string,
  body: RunnerChangeRequest,
) => changeCall({ socketPath, token, changeId, method: 'PUT', data: JSON.stringify(body) })
export const getChange = (socketPath: string, token: string, changeId: string, waitMs = 0) =>
  changeCall({ socketPath, token, changeId, method: 'GET', waitMs })
export const stopChange = (socketPath: string, token: string, changeId: string) =>
  changeCall({ socketPath, token, changeId, method: 'POST' })
