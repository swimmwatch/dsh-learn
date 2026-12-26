import { randomUUID } from 'node:crypto'

import type { CourseId, ModuleId, ValidationIssue } from '../../types.ts'

const REPLAY_LIMIT = 1_000

export const LIBRARY_CHANGES = 'dshLearnLibraryChanges'

export interface ChangeCursor {
  readonly epoch: string
  readonly sequence: number
}

type ModuleCaption =
  'not-prepared' | 'preparing' | 'preparation-stopped' | 'preparation-failed' | 'none'
type SubmissionStatus = 'rejected' | 'accepted' | 'checking' | 'graded' | 'failed' | 'stopped'
type TrialRunState =
  | 'running'
  | 'finished'
  | 'compile-error'
  | 'runtime-error'
  | 'time-limit'
  | 'memory-limit'
  | 'not-started'

export type Invalidation =
  | { topic: 'library' }
  | { topic: 'course'; courseId: CourseId; changeNumber: number }
  | { topic: 'course-removed'; courseId: CourseId }
  | { topic: 'lessons-opened'; courseId: CourseId }
  | { topic: 'preparation'; courseId: CourseId; moduleId: ModuleId; caption: ModuleCaption }
  | { topic: 'progress'; courseId: CourseId; stepId: string }
  | {
      topic: 'submission'
      courseId: CourseId
      stepId: string
      submissionId: string
      status: SubmissionStatus
    }
  | { topic: 'draft'; courseId: CourseId; stepId: string; revision: number }
  | { topic: 'trial-run'; courseId: CourseId; stepId: string; runId: string; state: TrialRunState }
  | { topic: 'preferences' }
  | { topic: 'practice' }
  | { topic: 'sources'; courseId: CourseId }
type ReplayEvent = Readonly<Invalidation & { cursor: ChangeCursor }>
export type ChangeEvent =
  ReplayEvent | Readonly<{ topic: 'opened'; cursor: ChangeCursor; resumed: boolean }>

export class InvalidChangeCursor extends Error {
  readonly issues: ValidationIssue[]

  constructor(issues: ValidationIssue[]) {
    super('Invalid change cursor')
    this.issues = issues
  }
}

function snapshotCursor(after: ChangeCursor | null): ChangeCursor | null {
  if (after === null) return null
  const { epoch, sequence } = after
  const issues: ValidationIssue[] = []
  if (!epoch.trim()) issues.push({ path: 'after.epoch', reason: 'empty', limit: null })
  if (!Number.isInteger(sequence))
    issues.push({ path: 'after.sequence', reason: 'not-integer', limit: null })
  else if (sequence < 0) issues.push({ path: 'after.sequence', reason: 'too-small', limit: 0 })
  if (issues.length) throw new InvalidChangeCursor(issues)
  return { epoch, sequence }
}

export class LibraryChanges {
  readonly #epoch = randomUUID()
  readonly #replay = new Map<number, ReplayEvent>()
  readonly #waiting = new Set<() => void>()
  readonly #lifetime = new AbortController()
  #sequence = 0

  publish(change: Invalidation): void {
    if (this.#lifetime.signal.aborted) return
    const cursor = this.#cursor(++this.#sequence)
    this.#replay.delete(cursor.sequence - REPLAY_LIMIT)
    this.#replay.set(cursor.sequence, Object.freeze({ ...change, cursor }))
    for (const wake of this.#waiting) wake()
  }

  watch(
    after: ChangeCursor | null,
    signal?: AbortSignal,
  ): AsyncIterableIterator<ChangeEvent, undefined> {
    const closed = new AbortController()
    const lifetime = this.#lifetime.signal
    const active = AbortSignal.any(
      signal ? [lifetime, closed.signal, signal] : [lifetime, closed.signal],
    )
    const events = this.#stream(snapshotCursor(after), active)
    return {
      [Symbol.asyncIterator]() {
        return this
      },
      next: () => events.next(),
      return: () => {
        // An async generator's return alone waits behind a pending next.
        closed.abort()
        return events.return(undefined)
      },
    }
  }

  dispose(): void {
    this.#lifetime.abort()
    this.#replay.clear()
  }

  async *#stream(
    after: ChangeCursor | null,
    active: AbortSignal,
  ): AsyncGenerator<ChangeEvent, undefined, void> {
    const isOpen = () => !active.aborted
    if (!isOpen()) return
    const resumed =
      after !== null &&
      after.epoch === this.#epoch &&
      after.sequence >= this.#sequence - REPLAY_LIMIT &&
      after.sequence <= this.#sequence
    let position = resumed ? after.sequence : this.#sequence
    yield { topic: 'opened', cursor: this.#cursor(position), resumed }

    while (isOpen()) {
      if (position === this.#sequence) {
        await this.#waitForChange(active)
        continue
      }
      const event = this.#replay.get(++position)
      if (!event) throw new Error('Change history evicted')
      yield event
    }
  }

  #waitForChange(active: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const wake = () => {
        this.#waiting.delete(wake)
        active.removeEventListener('abort', wake)
        resolve()
      }
      this.#waiting.add(wake)
      active.addEventListener('abort', wake)
    })
  }

  #cursor(sequence: number): ChangeCursor {
    return Object.freeze({ epoch: this.#epoch, sequence })
  }
}
