import { randomUUID } from 'node:crypto'

import {
  CHANGE_CURSOR_FIELDS,
  changeSequenceProblem,
  FIRST_CHANGE_SEQUENCE,
  validChangeEpoch,
} from '../../../shared/change-cursor.ts'
import type { ChangeCursor, ChangeEvent, Invalidation, ValidationIssue } from '../../types.ts'

export type { ChangeCursor, ChangeEvent, Invalidation } from '../../types.ts'

const REPLAY_LIMIT = 1_000

export const LIBRARY_CHANGES = 'dshLearnLibraryChanges'

type ReplayEvent = Exclude<ChangeEvent, { topic: 'opened' }>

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
  if (!validChangeEpoch(epoch)) {
    issues.push({ path: CHANGE_CURSOR_FIELDS.epoch, reason: 'empty', limit: null })
  }
  const reason = changeSequenceProblem(sequence)
  if (reason) {
    issues.push({
      path: CHANGE_CURSOR_FIELDS.sequence,
      reason,
      limit: reason === 'too-small' ? FIRST_CHANGE_SEQUENCE : null,
    })
  }
  if (issues.length) throw new InvalidChangeCursor(issues)
  return { epoch, sequence }
}

export class LibraryChanges {
  readonly #epoch = randomUUID()
  readonly #replay = new Map<number, ReplayEvent>()
  readonly #waiting = new Set<() => void>()
  readonly #lifetime = new AbortController()
  #sequence = FIRST_CHANGE_SEQUENCE

  courseRemoved = (courseId: string): void => {
    this.publish({ topic: 'course-removed', courseId })
    this.publish({ topic: 'library' })
  }

  courseUpdated = (acknowledged: { courseId: string; changeNumber: number }): void => {
    this.publish({ topic: 'course', ...acknowledged })
  }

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

  /**
   * Establish the reader's baseline before delivering events. An already-open reader that loses
   * replay history must reconnect; silently jumping to the head would lose invalidations.
   * @param after Captured cursor, usable only within this mount's retained replay window.
   * @param active Combined mount, request and iterator lifetime.
   * @yields {ChangeEvent} The opening event, then invalidations in sequence order.
   */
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
