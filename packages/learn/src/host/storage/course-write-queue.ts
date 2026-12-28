const PROFILE_DATA_ORDER = 'profile-data'

export class CourseWriteQueue {
  readonly #tails = new Map<string, Promise<void>>()
  readonly #readers = new Set<Promise<void>>()
  readonly #lifetime = new AbortController()

  get signal(): AbortSignal {
    return this.#lifetime.signal
  }

  /**
   * @param work An already active profile read or descriptor close to drain on unload.
   * @returns The original result, with its operation errors intact.
   */
  trackRead<T>(work: Promise<T>): Promise<T> {
    const finished = work.then(
      () => undefined,
      () => undefined,
    )
    this.#readers.add(finished)
    void finished.then(() => this.#readers.delete(finished))
    return work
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

  /**
   * Serialize shared learner records without lending a profile write a course's authority.
   * @param work Admitted profile work with combined request and store cancellation.
   * @param signal Caller cancellation.
   * @returns The result, or undefined if cancelled before admission.
   */
  withinProfile = <T>(work: (signal: AbortSignal) => Promise<T>, signal: AbortSignal) =>
    this.within(PROFILE_DATA_ORDER, work, signal)

  /** Stop new dispatch and drain already dispatched work before closing the store. */
  async dispose(): Promise<void> {
    this.#lifetime.abort()
    await Promise.all([...this.#tails.values(), ...this.#readers])
  }
}
