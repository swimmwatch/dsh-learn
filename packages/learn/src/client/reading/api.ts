import type { GetProgramRequest, ProgramView } from 'dsh-learn/types'

import type { ProgramRemote } from '../host-types.ts'

type ProgramFailureKind = 'retryable' | 'unreadable' | 'missing' | 'deleting' | 'failed'

export type ProgramLoadResult =
  { readonly kind: 'ready'; readonly program: ProgramView } | { readonly kind: ProgramFailureKind }

const programErrors = new Map<string, ProgramFailureKind>([
  ['dsh-learn/storage-unavailable', 'retryable'],
  ['dsh-learn/content-unavailable', 'unreadable'],
  ['dsh-learn/course-not-found', 'missing'],
  ['dsh-learn/course-deleting', 'deleting'],
])

/**
 * @param remote - Scoped program read.
 * @param request - The selected course.
 * @param signal - Request lifetime.
 * @returns Program data or an unavailable structure, without Remote diagnostics.
 */
export async function loadProgram(
  remote: ProgramRemote['getProgram'],
  request: GetProgramRequest,
  signal: AbortSignal,
): Promise<ProgramLoadResult> {
  try {
    const reply = await remote(request, signal)
    return reply.ok
      ? { kind: 'ready', program: reply.value }
      : { kind: programErrors.get(reply.error.code) ?? 'failed' }
  } catch {
    return { kind: 'failed' }
  }
}
