import type { GetProgramRequest, GetSourceRequest, ProgramView, SourceView } from 'dsh-learn/types'

import {
  COURSE_READ_ERROR,
  readRecordReason,
  type RecordReadReason,
} from '../../shared/course-read-errors.ts'
import { sameSource } from '../../shared/source-reference.ts'
import {
  GATEWAY_INTERNAL,
  type PossibleCarrierFailure,
  type ProgramRemote,
  type SourceRemote,
} from '../host-types.ts'

export type ProgramLoadResult =
  | { readonly kind: 'ready'; readonly program: ProgramView }
  | { readonly kind: 'unreadable'; readonly reason: RecordReadReason | null }
  | { readonly kind: 'retryable' | 'missing' | 'deleting' | 'failed' }

/**
 * @param remote - Scoped program read.
 * @param request - The selected course.
 * @param signal - Request lifetime.
 * @returns Program data, an unavailable structure or an ambiguous carrier outcome, without Remote diagnostics.
 */
export async function loadProgram(
  remote: ProgramRemote['getProgram'],
  request: GetProgramRequest,
  signal: AbortSignal,
): Promise<ProgramLoadResult | PossibleCarrierFailure> {
  try {
    const reply = await remote(request, signal)
    if (reply.ok) return { kind: 'ready', program: reply.value }
    switch (reply.error.code) {
      case GATEWAY_INTERNAL:
        return { kind: 'carrier-possible' }
      case COURSE_READ_ERROR.storageUnavailable:
        return { kind: 'retryable' }
      case COURSE_READ_ERROR.unreadable:
        return { kind: 'unreadable', reason: readRecordReason(reply.error.details) }
      case COURSE_READ_ERROR.missing:
        return { kind: 'missing' }
      case COURSE_READ_ERROR.deleting:
        return { kind: 'deleting' }
      default:
        return { kind: 'failed' }
    }
  } catch {
    return { kind: 'failed' }
  }
}

export type SourceLoadResult =
  | { kind: 'ready'; source: SourceView }
  | { kind: 'retryable' | 'missing' | 'deleting' | 'diagnostic-required' | 'entity-not-found' }

const sourceRetry = { kind: 'retryable' } as const

function sourceRefusal(code: string): SourceLoadResult {
  switch (code) {
    case COURSE_READ_ERROR.missing:
      return { kind: 'missing' }
    case COURSE_READ_ERROR.deleting:
      return { kind: 'deleting' }
    case 'dsh-learn/diagnostic-required':
      return { kind: 'diagnostic-required' }
    case 'dsh-learn/entity-not-found':
      return { kind: 'entity-not-found' }
    default:
      return sourceRetry
  }
}

/**
 * @param remote - Scoped generated source call.
 * @param request - Shown step address and selected complete pin.
 * @param signal - Selection lifetime.
 * @returns An exact source response or a typed recovery outcome, never Remote diagnostics.
 */
export async function loadSource(
  remote: SourceRemote['getSource'],
  request: GetSourceRequest,
  signal: AbortSignal,
): Promise<SourceLoadResult> {
  try {
    const reply = await remote(request, signal)
    if (!reply.ok) return sourceRefusal(reply.error.code)
    const source = reply.value
    return sameSource(source.ref, request.ref) ? { kind: 'ready', source } : sourceRetry
  } catch {
    return sourceRetry
  }
}
