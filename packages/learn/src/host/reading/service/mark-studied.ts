import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { MarkStudiedRequest, StepKind, StudiedResult, StudiedView } from '../../types.ts'
import type { createProgramService } from './program.ts'
import type { StepRead } from './step.ts'

type StudiedSubject =
  | Exclude<StepRead, { kind: 'snapshot' }>
  | {
      kind: 'current'
      moduleId: string
      lessonId: string
      stepKind: StepKind
      stepVersion: number
      diagnostic: () => boolean | RecordReadReason
    }

export type MarkStudiedQueue = {
  within<T>(
    courseId: string,
    operation: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T | undefined>
}

export type MarkStudiedPorts = {
  subject: (request: MarkStudiedRequest, signal: AbortSignal) => Promise<StudiedSubject>
  readMark: (courseId: string, stepId: string) => StudiedView | null
  put: (mark: MarkStudiedRequest & StudiedView, signal: AbortSignal) => Promise<boolean>
  program: ReturnType<typeof createProgramService>['getProgram']
  publish: (courseId: string, stepId: string) => void | Promise<void>
  now: () => string
}

const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' } as const
const unreadable = (id: string, reason: RecordReadReason) =>
  ({ kind: 'content-unavailable', entity: 'course', id, reason }) as const

function firstMarkRefusal(
  { courseId, stepId, stepVersion }: MarkStudiedRequest,
  subject: Extract<StudiedSubject, { kind: 'current' }>,
) {
  const diagnostic = subject.diagnostic()
  if (typeof diagnostic !== 'boolean') return unreadable(courseId, diagnostic)
  if (diagnostic) return { kind: 'diagnostic-required', courseId } as const
  if (subject.stepVersion !== stepVersion) {
    return {
      kind: 'step-version-outdated',
      stepId,
      requestedVersion: stepVersion,
      currentVersion: subject.stepVersion,
    } as const
  }
  if (subject.stepKind === 'exercise')
    return { kind: 'wrong-step-kind', stepId, stepKind: subject.stepKind } as const
}

/**
 * @param queue The already mounted course ordering and lifetime.
 * @param ports Same-opening facts, deciding write, canonical projection and post-ack observer.
 * @returns The explicit mark operation, after transport and address validation.
 */
export function createMarkStudied(queue: MarkStudiedQueue, ports: MarkStudiedPorts) {
  return async (request: MarkStudiedRequest, signal?: AbortSignal) => {
    const { courseId, stepId, stepVersion } = request
    // Keep acknowledgement independent of the readback and of the caller's lifetime.
    const dispatch = { acknowledged: false }
    try {
      const outcome = await queue.within(
        courseId,
        async (active) => {
          const subject = await ports.subject(request, active)
          if (subject.kind !== 'current') return subject
          active.throwIfAborted()
          let studied = ports.readMark(courseId, stepId)
          // A readable first mark bypasses new diagnostic and version gates, but not current placement.
          if (!studied) {
            const refusal = firstMarkRefusal(request, subject)
            if (refusal) return refusal
            studied = { stepVersion, studiedAt: ports.now() }
            dispatch.acknowledged = await ports.put({ courseId, stepId, ...studied }, active)
            if (!dispatch.acknowledged) {
              active.throwIfAborted()
              return unavailable
            }
          }
          // Finish the confirmed read in this scope without reacquiring its queue or undoing the put.
          const projected = await ports.program({ courseId })
          if (projected.kind !== 'program') {
            // A failed projection cannot report a refusal of the already acknowledged write.
            if (dispatch.acknowledged) return unavailable
            if (projected.kind === 'content-unavailable')
              return unreadable(courseId, projected.reason)
            return projected
          }
          const { modules, metrics } = projected.program
          const module = modules.find(({ moduleId }) => moduleId === subject.moduleId)
          const lesson = module?.lessons.find(({ lessonId }) => lessonId === subject.lessonId)
          if (!lesson) return unavailable
          const value: StudiedResult = { studied, lesson, metrics }
          return { kind: 'studied', value } as const
        },
        signal,
      )
      if (outcome) return outcome
      signal?.throwIfAborted()
      return { kind: 'storage-unavailable', reason: 'not-open' } as const
    } catch (error) {
      // Do not let the adapter classify a post-ack exception as a known refusal of the write.
      if (dispatch.acknowledged) return unavailable
      throw error
    } finally {
      if (dispatch.acknowledged) {
        try {
          await ports.publish(courseId, stepId)
        } catch {
          // Observer failures do not change the durable result.
        }
      }
    }
  }
}
