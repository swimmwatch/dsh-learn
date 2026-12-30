import { randomUUID } from 'node:crypto'

const SNAPSHOT_LIFETIME_MS = 60 * 60 * 1_000
export const CURSOR_LENGTH = 36 // A server-generated UUID, never a record or conversation address.

export type MaterialAnswerAddress = Readonly<{
  courseId: string
  materialId: string
  materialVersion: number
  resultNumber: number
}>

export type AnswerScope =
  | { readonly kind: 'ordinary'; readonly operationCourseId?: string | undefined }
  | { readonly kind: 'diagnostic' }
  // Only the data address and read hint are retained, never recipient, consent or authority.
  | {
      readonly kind: 'material-text'
      readonly address: MaterialAnswerAddress
      readonly next: string
    }

type AnswerPart = {
  readonly fragment: string
  readonly nextCursor: string | null
  readonly list: boolean
  readonly scope: AnswerScope
}
type SavedPart = AnswerPart & { readonly conversation: string; readonly expiresAt: number }

export class CourseAnswerSnapshots {
  readonly #parts = new Map<string, SavedPart>()
  readonly #timers = new Set<ReturnType<typeof setTimeout>>()
  readonly #now: () => number

  constructor(now: () => number) {
    this.#now = now
  }

  /**
   * Retain one scope and one expiry for all parts of the snapshot.
   * @param conversation The only conversation allowed to address the parts.
   * @param fragments The original answer's serialized fragments, in reading order.
   * @param list Whether the terminal ordinary part should advise using list offsets.
   * @param scope The route and, for material text, the exact stored result and terminal read hint.
   * @returns The first cursor or null for an empty sequence.
   */
  save(
    conversation: string,
    fragments: readonly string[],
    list: boolean,
    scope: AnswerScope = { kind: 'ordinary' },
  ): string | null {
    const expiresAt = this.#now() + SNAPSHOT_LIFETIME_MS
    const cursors: string[] = []
    let nextCursor: string | null = null
    for (const fragment of [...fragments].reverse()) {
      let cursor = randomUUID()
      while (this.#parts.has(cursor)) cursor = randomUUID()
      this.#parts.set(cursor, { conversation, expiresAt, fragment, nextCursor, list, scope })
      cursors.push(cursor)
      nextCursor = cursor
    }
    const timer = setTimeout(() => {
      for (const cursor of cursors) this.#parts.delete(cursor)
      this.#timers.delete(timer)
    }, SNAPSHOT_LIFETIME_MS).unref()
    this.#timers.add(timer)
    return nextCursor
  }

  read(conversation: string, cursor: string): AnswerPart | undefined {
    const part = this.#parts.get(cursor)
    if (part?.conversation === conversation && part.expiresAt > this.#now()) return part
  }

  dispose(): void {
    for (const timer of this.#timers) clearTimeout(timer)
    this.#timers.clear()
    this.#parts.clear()
  }
}
