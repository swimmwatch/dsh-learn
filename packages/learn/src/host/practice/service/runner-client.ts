import { get, type IncomingMessage } from 'node:http'

import { readRunnerJson } from './runner/runner-json.ts'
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
    if (!socketPath) throw new Error('Missing socket path')
    const options = {
      socketPath,
      path: STATUS.path,
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(STATUS.deadlineMs),
    }
    const response = await new Promise<IncomingMessage>((resolve, reject) => {
      get(options, resolve).on('error', reject)
    })
    if (response.statusCode !== STATUS.ok) {
      response.destroy()
      throw new Error('Unexpected status code')
    }
    const parsed = await readRunnerJson(response)
    if (typeof parsed === 'string' || !isRunnerStatus(parsed.body)) {
      response.destroy()
      throw new Error('Invalid runner status body')
    }
    return parsed.body
  } catch {
    throw new Error('Runner status request failed')
  }
}
