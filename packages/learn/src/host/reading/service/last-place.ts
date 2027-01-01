import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { SaveLastPlaceRequest } from '../../types.ts'
import type { CourseWriteScope } from './course-write-scope.ts'
import { publishedStepAddressIssues, type StepRead } from './step.ts'

export interface LastPlace {
  courseId: string
  stepId: string
  openedAt: string
}

export type LastPlaceRead =
  | { kind: 'readable'; value: LastPlace }
  | { kind: 'missing' }
  | { kind: 'record-damaged' }
  | { kind: 'record-newer'; version: number; message: string }
  | { kind: 'unavailable'; reason: 'not-open' }

export interface LastPlaceRepository {
  read(courseId: string): LastPlaceRead
}

interface LastPlaceWriteIntent {
  value: LastPlace
  preserveAt: string | undefined
}

type LastPlaceWrite = { kind: 'confirmed' } | { kind: 'cancelled' }

export interface TransactionManager {
  within(prepare: () => LastPlaceWriteIntent, signal?: AbortSignal): Promise<LastPlaceWrite>
}

export type SaveLastPlacePorts = {
  subject: (
    request: SaveLastPlaceRequest,
    signal: AbortSignal,
  ) => Promise<
    | Exclude<StepRead, { kind: 'snapshot' }>
    | { kind: 'current'; diagnostic: () => boolean | RecordReadReason }
  >
  requireChange: (courseId: string) => void
  now: () => string
}

const notOpen = { kind: 'storage-unavailable', reason: 'not-open' } as const
const unreadable = (id: string, reason: RecordReadReason) =>
  ({ kind: 'content-unavailable', entity: 'course', id, reason }) as const

function nextOpening(now: string, previous: LastPlaceRead): string {
  if (previous.kind !== 'readable' || now > previous.value.openedAt) return now
  return new Date(Date.parse(previous.value.openedAt) + 1).toISOString()
}

export class LastPlaceService {
  readonly read: LastPlaceRepository['read']
  readonly replace

  constructor(repository: LastPlaceRepository, transactions: TransactionManager) {
    this.read = (courseId) => repository.read(courseId)
    this.replace = (value: LastPlace, preserveAt?: string, signal?: AbortSignal) =>
      transactions.within(() => ({ value, preserveAt }), signal)
  }

  /**
   * @param queue The existing course authority and lifetime used by publication and deletion.
   * @param ports Same-opening admission and the server clock.
   * @returns One deciding write for an explicitly shown step, only successful on acknowledgement.
   */
  bindSave(queue: CourseWriteScope, ports: SaveLastPlacePorts) {
    // Composition also exposes a separately scoped replacement. Do not reacquire that queue here.
    const replace = this.replace
    return async (request: SaveLastPlaceRequest, signal?: AbortSignal) => {
      const issues = publishedStepAddressIssues(request)
      if (issues.length) return { kind: 'invalid-input', issues } as const
      const { courseId, stepId } = request
      const result = await queue.within(
        courseId,
        async (active) => {
          const subject = await ports.subject({ courseId, stepId }, active)
          if (subject.kind !== 'current') return subject
          const diagnostic = subject.diagnostic()
          if (typeof diagnostic !== 'boolean') return unreadable(courseId, diagnostic)
          if (diagnostic) return { kind: 'diagnostic-required', courseId } as const
          active.throwIfAborted()
          const prior = this.read(courseId)
          if (prior.kind === 'record-newer') return unreadable(courseId, 'record-newer')
          if (prior.kind === 'unavailable') return notOpen
          ports.requireChange(courseId)
          const now = ports.now()
          const value = { courseId, stepId, openedAt: nextOpening(now, prior) }
          const saved = await replace(
            value,
            prior.kind === 'record-damaged' ? now : undefined,
            active,
          )
          return saved.kind === 'confirmed' ? ({ kind: 'saved', value } as const) : notOpen
        },
        signal,
      )
      if (result) return result
      signal?.throwIfAborted()
      return notOpen
    }
  }
}
