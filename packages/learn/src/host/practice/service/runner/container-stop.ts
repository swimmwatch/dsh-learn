const TIMEOUT = { kind: 'limit', limit: 'time' } as const
const STOPPED = { kind: 'stopped' } as const
export type Interruption = typeof TIMEOUT | typeof STOPPED

/** Orders stop and the wall deadline; the runner reconciles the exact container. */
export class ContainerStop {
  private interruption: Interruption | undefined
  private deadline = Infinity
  private closed = false
  private exited = false
  private deadlineTriggered = false
  private notify: ((reason: Interruption) => void) | undefined

  private interrupt(reason: Interruption, deadlineTriggered = false) {
    if (!this.interruption) {
      this.interruption = reason
      this.deadlineTriggered = deadlineTriggered
    }
    this.notify?.(this.interruption)
  }

  request(): boolean {
    if (this.closed || this.interruption) return false
    this.interrupt(performance.now() >= this.deadline ? TIMEOUT : STOPPED)
    return true
  }

  deadlinePending(): boolean {
    return this.deadlineTriggered && !this.exited
  }

  async within<T>(
    start: (onStarted: () => void, onExited: () => void) => Promise<T>,
    timeMs: number,
  ): Promise<T | Interruption> {
    if (this.interruption) return this.interruption
    const interrupted = new Promise<Interruption>((resolve) => {
      this.notify = resolve
    })
    let timer: ReturnType<typeof setTimeout> | undefined
    const onStarted = () => {
      if (this.interruption) return
      this.deadline = performance.now() + timeMs
      timer = setTimeout(this.interrupt.bind(this), timeMs, TIMEOUT, true)
    }
    const onExited = () => {
      this.exited = true
      clearTimeout(timer)
      this.finish(undefined)
    }
    try {
      return await Promise.race([interrupted, start(onStarted, onExited)])
    } finally {
      clearTimeout(timer)
    }
  }

  finish<T>(outcome: T): T | Interruption {
    this.closed = true
    // At confirmed exit a late deadline can affect the outcome, but not abort collection.
    this.notify = undefined
    if (performance.now() >= this.deadline) this.interrupt(TIMEOUT)
    this.deadline = Infinity
    return this.interruption ?? outcome
  }
}
