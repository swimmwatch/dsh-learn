import { z } from 'zod'

import type { CourseRecordScope } from './generation-fence.ts'
import { dependentRecordError } from './record-read-errors.ts'
import { StoreError } from './store-error.ts'

// SQLite's primary result code for a full database (SQLITE_FULL).
const SQLITE_FULL = 13
const nativeError = z.object({ code: z.string(), errcode: z.number().optional() })

const READ_FAILURE = { kind: 'storage-unavailable', reason: 'read-failed' } as const
const UNAVAILABLE_MESSAGE = 'Хранилище недоступно.'

// The same failure outcome can follow a read error or a write with unknown durability.
class UnknownWriteError extends StoreError {
  constructor() {
    super(READ_FAILURE, UNAVAILABLE_MESSAGE)
  }
}
export const isUnknownWriteFailure = (error: unknown) => error instanceof UnknownWriteError

function classifyNativeCause(error: unknown) {
  try {
    const native = nativeError.safeParse(error).data
    if (native?.code === 'unknown-state') return 'native-unknown-state'
    if (native?.code === 'ERR_SQLITE_ERROR')
      return native.errcode === SQLITE_FULL ? 'sqlite-full' : 'sqlite-error'
  } catch {
    // Error metadata may itself be unreadable. Keep the public failure sanitized.
  }
  return 'unclassified'
}

/**
 * @param read A read of native table state.
 * @returns Its result or a sanitized read failure.
 */
export function readConfirmed<T>(read: () => T): T {
  try {
    return read()
  } catch (error) {
    throw new StoreError(READ_FAILURE, UNAVAILABLE_MESSAGE, classifyNativeCause(error))
  }
}

/**
 * @param write A single native write.
 * @returns Its result after the native acknowledgement.
 */
export async function writeConfirmed<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write()
  } catch (error) {
    const cause = classifyNativeCause(error)
    if (cause === 'native-unknown-state') throw new UnknownWriteError()
    throw new StoreError(
      { kind: 'write-failed', reason: cause === 'sqlite-full' ? 'disk-full' : 'backend-error' },
      'Запись не сохранена.',
      cause,
    )
  }
}

export const putConfirmed = writeConfirmed<void>

/**
 * @param courseId The owning course of the attempted write.
 * @param scope Its known record inventory, if available.
 * @param requiredVersion The plugin release from a validated newer generation stamp.
 */
export function refuseNewerCourseWrite(
  courseId: string,
  scope: CourseRecordScope | undefined,
  requiredVersion: string | undefined,
): void {
  const newer = scope
    ?.flatMap(({ records }) => records)
    .find(([, row]) => row.kind === 'unreadable' && row.problem === 'newer-version')?.[1]
  if (newer?.kind === 'unreadable')
    throw dependentRecordError('course', courseId, newer, () => requiredVersion)
}
