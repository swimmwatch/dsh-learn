import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { z } from 'zod'

import type { createGenerationFence } from './generation-fence.ts'
import { dependentRecordError } from './record-read-errors.ts'

// SQLite's primary result code for a full database (SQLITE_FULL).
const SQLITE_FULL = 13
const nativeError = z.object({ code: z.string(), errcode: z.number().optional() })

// Distinguish an uncertain write from an ordinary read failure without changing the wire error.
const unknownWriteFailures = new WeakSet<object>()
export const isUnknownWriteFailure = (error: unknown) =>
  typeof error === 'object' && error !== null && unknownWriteFailures.has(error)

const readFailed = () =>
  new RemoteError('dsh-learn/storage-unavailable', 'Хранилище недоступно.', {
    reason: 'read-failed',
  })

/**
 * @param read A read of native table state.
 * @returns Its result or a sanitized read failure.
 */
export function readConfirmed<T>(read: () => T): T {
  try {
    return read()
  } catch {
    throw readFailed()
  }
}

/**
 * @param put A single native put.
 * @returns Completion after the native acknowledgement.
 */
export async function putConfirmed(put: () => Promise<void>): Promise<void> {
  try {
    await put()
  } catch (error) {
    const parsed = nativeError.safeParse(error)
    if (parsed.success && parsed.data.code === 'unknown-state') {
      const failure = readFailed()
      unknownWriteFailures.add(failure)
      throw failure
    }
    const full =
      parsed.success &&
      parsed.data.code === 'ERR_SQLITE_ERROR' &&
      parsed.data.errcode === SQLITE_FULL
    throw new RemoteError('dsh-learn/write-failed', 'Запись не сохранена.', {
      reason: full ? 'disk-full' : 'backend-error',
    })
  }
}

/**
 * @param courseId The owning course of the attempted write.
 * @param scope Its known record inventory, if available.
 */
export function refuseNewerCourseWrite(
  courseId: string,
  scope: Parameters<ReturnType<typeof createGenerationFence>['canMutate']>[2] | undefined,
): void {
  const newer = scope
    ?.flatMap(({ records }) => records)
    .find(([, row]) => row.kind === 'unreadable' && row.problem === 'newer-version')?.[1]
  if (newer?.kind === 'unreadable') throw dependentRecordError('course', courseId, newer)
}
