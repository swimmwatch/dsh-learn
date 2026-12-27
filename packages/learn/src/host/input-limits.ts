import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'

import {
  exceedsByteLimit,
  exceedsCharacterLimit,
  exceedsRequestByteLimit,
  LEARN_INVALID_INPUT_CODE,
  MAX_RPC_REQUEST_BYTES,
} from '../shared/input-limits.ts'
import type { ValidationIssue } from './types.ts'

interface TextLimit {
  readonly path: string
  readonly value: string
  readonly max: number
  readonly unit?: 'characters' | 'bytes'
}

/**
 * Check input at the application shape step, after access, without altering it.
 * @param request - the JSON-shaped request, after native wire validation for RPC callers.
 * @param textFields - present fields to check, with dot-separated paths and integer limits.
 */
export function checkInputLimits(request: object, textFields: readonly TextLimit[] = []): void {
  const issues: ValidationIssue[] = []
  if (exceedsRequestByteLimit(request)) {
    issues.push({ path: 'request', reason: 'too-large', limit: MAX_RPC_REQUEST_BYTES })
  }
  for (const { path, value, max, unit } of textFields) {
    if (value.trim().length === 0) issues.push({ path, reason: 'empty', limit: null })
    const tooLong =
      unit === 'bytes' ? exceedsByteLimit(value, max) : exceedsCharacterLimit(value, max)
    if (tooLong) issues.push({ path, reason: 'too-long', limit: max })
  }
  if (issues.length > 0) {
    throw new RemoteError(LEARN_INVALID_INPUT_CODE, 'Request exceeds input limits', { issues })
  }
}
