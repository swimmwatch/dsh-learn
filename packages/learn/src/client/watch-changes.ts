import type { ChangeCursor, ChangeEvent } from 'dsh-learn/types'

import {
  CHANGE_CURSOR_FIELDS,
  changeSequenceProblem,
  validChangeEpoch,
} from '../shared/change-cursor.ts'
import { LEARN_INVALID_INPUT_CODE } from '../shared/input-limits.ts'
import {
  type ClientContext,
  GATEWAY_INTERNAL,
  type LibraryRemote,
  type RemoteStream,
} from './host-types.ts'

export type ChangeNotice =
  | { kind: 'waiting' | 'failed' }
  | { kind: 'opened'; resumed: boolean }
  | {
      kind: 'invalidated'
      removed?: string
      courseId?: string
      step?: 'selected' | { readonly stepId: string }
    }
  | { kind: 'preparation'; courseId: string }
  | { kind: 'draft'; courseId: string; stepId: string }
  | { kind: 'submission'; courseId: string; stepId: string; submissionId: string }
  | { kind: 'preferences' }

const topics = {
  opened: 'opened',
  library: 'library',
  preparation: 'preparation',
  courseRemoved: 'course-removed',
  course: 'course',
  lessonsOpened: 'lessons-opened',
  progress: 'progress',
  draft: 'draft',
  submission: 'submission',
  preferences: 'preferences',
} as const satisfies Record<string, ChangeEvent['topic']>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value)
}

function isCursor(value: unknown): value is ChangeCursor {
  return (
    isRecord(value) &&
    typeof value.epoch === 'string' &&
    validChangeEpoch(value.epoch) &&
    typeof value.sequence === 'number' &&
    changeSequenceProblem(value.sequence) === undefined
  )
}

function sameCursor(left: ChangeCursor, right: ChangeCursor | null): boolean {
  return right !== null && left.epoch === right.epoch && left.sequence === right.sequence
}

function isInvalidCursor(error: unknown): boolean {
  if (!isRecord(error) || error.code !== LEARN_INVALID_INPUT_CODE) return false
  const { details } = error
  return (
    isRecord(details) &&
    isArray(details.issues) &&
    details.issues.some(
      (issue) =>
        isRecord(issue) &&
        (issue.path === CHANGE_CURSOR_FIELDS.epoch || issue.path === CHANGE_CURSOR_FIELDS.sequence),
    )
  )
}

function readFrame(value: unknown) {
  if (!isRecord(value) || typeof value.topic !== 'string' || !isCursor(value.cursor)) {
    throw new Error('Invalid library change frame')
  }
  return {
    topic: value.topic,
    cursor: value.cursor,
    resumed: value.resumed,
    courseId: value.courseId,
    stepId: value.stepId,
    revision: value.revision,
    submissionId: value.submissionId,
  }
}

function opening(frame: ReturnType<typeof readFrame>, requested: ChangeCursor | null): boolean {
  if (
    frame.topic !== topics.opened ||
    typeof frame.resumed !== 'boolean' ||
    (frame.resumed && !sameCursor(frame.cursor, requested))
  ) {
    throw new Error('Invalid library change opening')
  }
  return frame.resumed
}

/**
 * Topic recognition is separate from replay: an unknown topic still consumes its sequence.
 * @param frame - An ordered frame after opening, already checked for a usable cursor.
 * @param frame.topic - Host topic, possibly from a newer Host than this client.
 * @param frame.courseId - Scope for targeted refresh; an absent scope must not target a course.
 * @param frame.stepId - Optional identity for progress scoped to one step.
 * @returns A window notice only when this client can act on the frame.
 */
function noticeFor({
  topic,
  courseId,
  stepId,
}: ReturnType<typeof readFrame>): ChangeNotice | undefined {
  switch (topic) {
    case topics.library:
      return { kind: 'invalidated' }
    case topics.preparation:
      if (typeof courseId === 'string') return { kind: 'preparation', courseId }
      break
    case topics.courseRemoved:
      return typeof courseId === 'string'
        ? { kind: 'invalidated', removed: courseId }
        : { kind: 'invalidated' }
    case topics.course:
    case topics.lessonsOpened:
      return typeof courseId === 'string'
        ? { kind: 'invalidated', courseId, step: 'selected' }
        : { kind: 'invalidated' }
    case topics.progress:
      return progressNotice(courseId, stepId)
  }
}

function draftNotice(
  courseId: unknown,
  stepId: unknown,
  revision: unknown,
): ChangeNotice | undefined {
  if (typeof courseId !== 'string' || typeof stepId !== 'string') return
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) return
  return { kind: 'draft', courseId, stepId }
}

function progressNotice(courseId: unknown, stepId: unknown): ChangeNotice {
  if (typeof courseId !== 'string') return { kind: 'invalidated' }
  if (typeof stepId !== 'string') return { kind: 'invalidated', courseId }
  return { kind: 'invalidated', courseId, step: { stepId } }
}

function dispatchNotice(frame: ReturnType<typeof readFrame>): ChangeNotice | undefined {
  if (frame.topic === topics.preferences) return { kind: 'preferences' }
  if (frame.topic === topics.draft) return draftNotice(frame.courseId, frame.stepId, frame.revision)
  if (frame.topic === topics.submission) {
    const { courseId, stepId, submissionId } = frame
    if (
      typeof courseId === 'string' &&
      typeof stepId === 'string' &&
      typeof submissionId === 'string'
    ) {
      return { kind: 'submission', courseId, stepId, submissionId }
    }
    return
  }
  return noticeFor(frame)
}

/**
 * Subscribe once per window. Gateway owns generation pacing; the window owns its handled cursor.
 * @param remote - Native Client Remote service.
 * @param library - Mounted, scoped library namespace.
 * @param notify - Window's library invalidation and readiness observer.
 * @returns disposer for the logical subscription.
 */
export function startWatchChanges(
  remote: ClientContext['remote'],
  library: LibraryRemote,
  notify: (notice: ChangeNotice) => void,
): () => Promise<void> {
  let cursor: ChangeCursor | null = null
  let requested: ChangeCursor | null = null
  let lastRecovery: ChangeCursor | null = null
  let accepted = false
  let disposed = false
  let active: RemoteStream | undefined

  function waiting(): void {
    accepted = false
    notify({ kind: 'waiting' })
  }

  /**
   * Capture the resume request inside each carrier opening, not when the logical stream is made.
   * @returns The logical stream that can restart after the Host rejects a non-null cursor.
   */
  function createStream(): RemoteStream {
    const stream = remote.$stream({
      name: 'dsh-learn/watchChanges',
      async *open(signal) {
        const after = cursor
        requested = after
        waiting()
        try {
          yield* library.watchChanges({ after }, signal)
        } catch (error) {
          if (after === null || !isInvalidCursor(error)) throw error
          // Reset this semantic error before it can terminate the logical stream.
          cursor = null
          stream.restart()
        }
      },
      ended: (opened) =>
        opened
          ? Object.assign(new Error('Library change stream ended'), {
              code: 'gateway/carrier-lost',
            })
          : new Error('Library change stream ended before opening'),
      carrierFailed: waiting,
    })
    return stream
  }

  /**
   * Validate and accept each carrier's opening before exposing readiness to the window.
   * Advance the cursor before dispatch, even if a valid frame has no local notice.
   * @param stream - Deliveries tagged with their carrier generation and cancellation signal.
   */
  async function consume(stream: RemoteStream): Promise<void> {
    let generation: number | undefined
    for await (const item of stream) {
      if (item.signal.aborted) continue
      const frame = readFrame(item.value)
      if (item.generation !== generation || cursor === null) {
        const resumed = opening(frame, requested)
        item.accept()
        generation = item.generation
        cursor = frame.cursor
        accepted = true
        notify({ kind: 'opened', resumed })
        continue
      }
      if (
        frame.topic === topics.opened ||
        frame.cursor.epoch !== cursor.epoch ||
        frame.cursor.sequence !== cursor.sequence + 1
      )
        throw new Error('Unexpected library change cursor')
      cursor = frame.cursor
      const notice = dispatchNotice(frame)
      if (notice) notify(notice)
    }
  }

  /**
   * Recover from a possible history overrun by replacing the logical stream. Dispose the old
   * stream first so it cannot deliver alongside the replacement at the handled cursor.
   */
  async function run(): Promise<void> {
    while (!disposed) {
      const stream = createStream()
      active = stream
      try {
        await consume(stream)
        return
      } catch (error) {
        // Host history overrun is an unclassified terminal error. Try the cursor once,
        // without interpreting diagnostic text or retrying again at the same cursor.
        if (
          !accepted ||
          cursor === null ||
          sameCursor(cursor, lastRecovery) ||
          !isRecord(error) ||
          error.code !== GATEWAY_INTERNAL
        )
          return
        lastRecovery = cursor
        waiting()
        await stream.dispose()
      }
    }
  }

  function failed(): void {
    if (!disposed) notify({ kind: 'failed' })
  }
  void run().then(failed, failed)
  return async () => {
    disposed = true
    await active?.dispose()
  }
}
