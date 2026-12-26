import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'

import type { ValidationIssue } from './types.ts'

const MAX_RPC_REQUEST_BYTES = 4 * 1024 * 1024
const utf8 = new TextEncoder()

interface TextLimit {
  readonly path: string
  readonly value: string
  readonly max: number
  readonly unit?: 'characters' | 'bytes'
}

/**
 * @param value The text whose Unicode code points are counted.
 * @param max The inclusive limit.
 * @returns Whether the value exceeds the limit, without traversing it past that bound.
 */
export function exceedsCharacterLimit(value: string, max: number): boolean {
  const characters = value[Symbol.iterator]()
  for (let count = 0; count <= max; count++) {
    if (characters.next().done) return false
  }
  return true
}

function exceedsByteLimit(value: string, max: number): boolean {
  return value.length > max || utf8.encode(value).byteLength > max
}

/**
 * Check input at the application shape step, after access, without altering it.
 * @param request - the JSON-shaped request, after native wire validation for RPC callers.
 * @param textFields - present fields to check, with dot-separated paths and integer limits.
 */
export function checkInputLimits(request: object, textFields: readonly TextLimit[] = []): void {
  const issues: ValidationIssue[] = []
  if (exceedsByteLimit(JSON.stringify(request), MAX_RPC_REQUEST_BYTES)) {
    issues.push({ path: 'request', reason: 'too-large', limit: MAX_RPC_REQUEST_BYTES })
  }
  for (const { path, value, max, unit } of textFields) {
    if (value.trim().length === 0) issues.push({ path, reason: 'empty', limit: null })
    const tooLong =
      unit === 'bytes' ? exceedsByteLimit(value, max) : exceedsCharacterLimit(value, max)
    if (tooLong) issues.push({ path, reason: 'too-long', limit: max })
  }
  if (issues.length > 0) {
    throw new RemoteError('dsh-learn/invalid-input', 'Request exceeds input limits', { issues })
  }
}
