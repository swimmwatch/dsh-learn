import { randomUUID } from 'node:crypto'

const SNAPSHOT_LIFETIME_MS = 60 * 60 * 1_000
export const CURSOR_LENGTH = 36 // A server-generated UUID, never a record or conversation address.

type AnswerPart = {
  readonly fragment: string
  readonly nextCursor: string | null
  readonly list: boolean
}
type SavedPart = AnswerPart & { readonly conversation: string; readonly expiresAt: number }

export class CourseAnswerSnapshots {
  readonly #parts = new Map<string, SavedPart>()
  readonly #timers = new Set<ReturnType<typeof setTimeout>>()
  readonly #now: () => number

  constructor(now: () => number) {
    this.#now = now
  }

  save(conversation: string, fragments: readonly string[], list: boolean): string | null {
    const expiresAt = this.#now() + SNAPSHOT_LIFETIME_MS
    const cursors: string[] = []
    let nextCursor: string | null = null
    for (const fragment of [...fragments].reverse()) {
      let cursor = randomUUID()
      while (this.#parts.has(cursor)) cursor = randomUUID()
      this.#parts.set(cursor, { conversation, expiresAt, fragment, nextCursor, list })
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
