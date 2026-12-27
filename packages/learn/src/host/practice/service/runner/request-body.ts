import type { IncomingMessage } from 'node:http'

import { CHANGE, isChangeWait, type RunnerChangeRequest } from './change-contract.ts'
import { readRunnerJson } from './runner-json.ts'

const CHANGE_PATH = new RegExp(
  String.raw`^/([\dA-Fa-f]{8}-(?:[\dA-Fa-f]{4}-){3}[\dA-Fa-f]{12})(${CHANGE.stopSuffix}|\?${CHANGE.waitQueryKey}=(\d+))?$`,
  'u',
)
const matchChangePath = (url = '') =>
  url.startsWith(CHANGE.path) ? CHANGE_PATH.exec(url.slice(CHANGE.path.length)) : null
const INVALID = 'invalid-request'
export const hasRequestBody = (request: IncomingMessage) =>
  Number(request.headers['content-length']) > 0 ||
  request.headers['transfer-encoding'] !== undefined

function changeBody(value: unknown): RunnerChangeRequest | undefined {
  if (typeof value !== 'object' || value === null || !('kind' in value)) return
  const { kind } = value
  const keys = Object.keys(value).length
  if (keys === 1) return kind === 'remove-all' ? { kind } : undefined
  if (keys === 2 && 'languageProfileId' in value) return profileBody(kind, value.languageProfileId)
}
function profileBody(kind: unknown, id: unknown): RunnerChangeRequest | undefined {
  if ((kind === 'install-profile' || kind === 'remove-profile') && typeof id === 'string' && id)
    return { kind, languageProfileId: id }
}

async function readBody(request: IncomingMessage) {
  const parsed = await readRunnerJson(request)
  return typeof parsed === 'string' ? parsed : (changeBody(parsed.body) ?? INVALID)
}
/**
 * Decode the operation and validate its input before invoking the change handler.
 * @param request Authenticated incoming HTTP request.
 * @returns A validated change or a wire error code.
 */
export const readChangeRequest = async (request: IncomingMessage) => {
  const [, changeId, suffix = '', wait = '0'] = matchChangePath(request.url) ?? []
  if (!changeId) return INVALID
  if (request.method === 'PUT' && !suffix) {
    const body = await readBody(request)
    return typeof body === 'string' ? body : { operation: 'putChange' as const, changeId, body }
  }
  return hasRequestBody(request)
    ? INVALID
    : readBodyless(changeId, suffix, Number(wait), request.method)
}
function readBodyless(changeId: string, suffix: string, waitMs: number, method?: string) {
  if (method === 'POST' && suffix === CHANGE.stopSuffix)
    return { operation: 'stopChange' as const, changeId }
  if (method === 'GET' && suffix !== CHANGE.stopSuffix && isChangeWait(waitMs))
    return { operation: 'getChange' as const, changeId, waitMs }
  return INVALID
}
