import type { GetProgramRequest, GetSourceRequest, ProgramView, SourceRef } from 'dsh-learn/types'

import {
  COURSE_READ_ERROR,
  readRecordReason,
  type RecordReadReason,
} from '../../shared/course-read-errors.ts'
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

/**
 * @param ref - Exact material, processing result and locator pin from the wire.
 * @returns A stable identity independent of property order in a decoded object.
 */
function sourcePin(ref: SourceRef) {
  const { materialId, materialVersion, resultNumber, locator, fragmentKind } = ref
  return JSON.stringify([
    materialId,
    materialVersion,
    resultNumber,
    locator.kind,
    locator.label,
    locator.start,
    locator.end,
    fragmentKind,
  ])
}

/**
 * @param remote - Scoped generated source call.
 * @param request - Shown step address and selected complete pin.
 * @param signal - Selection lifetime.
 * @returns Only an exact source response, never diagnostics or a substitute pin.
 */
export async function loadSource(
  remote: SourceRemote['getSource'],
  request: GetSourceRequest,
  signal: AbortSignal,
) {
  try {
    const reply = await remote(request, signal)
    if (!reply.ok) return null
    return sourcePin(reply.value.ref) === sourcePin(request.ref) ? reply.value : null
  } catch {
    return null
  }
}
