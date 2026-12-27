import type { GetProgramRequest, ProgramView } from 'dsh-learn/types'

import {
  COURSE_READ_ERROR,
  RECORD_READ_REASON,
  type RecordReadReason,
} from '../../shared/course-read-errors.ts'
import { GATEWAY_INTERNAL, type PossibleCarrierFailure, type ProgramRemote } from '../host-types.ts'

export type ProgramLoadResult =
  | { readonly kind: 'ready'; readonly program: ProgramView }
  | { readonly kind: 'unreadable'; readonly reason: RecordReadReason | null }
  | { readonly kind: 'retryable' | 'missing' | 'deleting' | 'failed' }

function unreadableReason(details: unknown): RecordReadReason | null {
  if (typeof details !== 'object' || details === null || !('reason' in details)) return null
  const { reason } = details
  return reason === RECORD_READ_REASON.damaged || reason === RECORD_READ_REASON.newer
    ? reason
    : null
}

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
        return { kind: 'unreadable', reason: unreadableReason(reply.error.details) }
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
