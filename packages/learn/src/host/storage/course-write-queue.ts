export class CourseWriteQueue {
  readonly #tails = new Map<string, Promise<void>>()
  readonly #lifetime = new AbortController()

  get signal(): AbortSignal {
    return this.#lifetime.signal
  }

  /**
   * @param courseId The course exclusively owned during the operation.
   * @param operation The admitted work, with request and disposal cancellation combined.
   * @param signal The caller's cancellation signal.
   * @returns The result, or undefined if cancelled before admission.
   */
  async within<T>(
    courseId: string,
    operation: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T | undefined> {
    const lifetime = this.#lifetime.signal
    const active = signal ? AbortSignal.any([lifetime, signal]) : lifetime
    if (active.aborted) return
    const previous = this.#tails.get(courseId) ?? Promise.resolve()
    const result = previous.then(() => (active.aborted ? undefined : operation(active)))
    const tail = result.then(
      () => undefined,
      () => undefined,
    )
    this.#tails.set(courseId, tail)
    try {
      return await result
    } finally {
      if (this.#tails.get(courseId) === tail) this.#tails.delete(courseId)
    }
  }

  /** Stop new dispatch and drain already dispatched work before closing the store. */
  async dispose(): Promise<void> {
    this.#lifetime.abort()
    await Promise.all(this.#tails.values())
  }
}
