export const STORE_READINESS = 'dshLearnStoreReadiness'
const OPEN_WAIT_MS = 4000
const LOCK_RETRY_MS = 5000
type Result = 'ready' | 'not-open' | 'route-missing'
type Unavailable = { kind: 'storage-unavailable'; reason: Exclude<Result, 'ready'> }
const unavailable = (reason: Unavailable['reason']): Unavailable => ({
  kind: 'storage-unavailable',
  reason,
})
export class StoreReadiness {
  #state: Result | 'opening' = 'not-open'
  #waiters = new Set<(result: Result) => void>()
  #readyListeners = new Set<() => void>()
  #retryAt = Infinity
  attempt: (() => void) | undefined
  gateActive: (() => boolean) | undefined

  opened = () => {
    this.report('ready')
    return () => {
      if (this.#state === 'ready') this.report('route-missing')
    }
  }

  contended(attemptedAt: number): void {
    this.#retryAt = attemptedAt + LOCK_RETRY_MS
    this.report('not-open')
  }

  close = (): void => {
    this.attempt = undefined
    this.#readyListeners.clear()
    this.report('not-open')
  }

  onReady = (listener: () => void): (() => void) => {
    this.#readyListeners.add(listener)
    return () => {
      this.#readyListeners.delete(listener)
    }
  }

  report(state: Result | 'opening'): void {
    const enteredReady = state === 'ready' && this.#state !== 'ready'
    this.#state = state
    if (state === 'opening') return
    for (const resolve of this.#waiters) resolve(state)
    if (enteredReady) for (const listener of this.#readyListeners) listener()
  }

  async wait(): Promise<Result> {
    // Cordis hides the gate before asynchronous dependents finish draining.
    if (this.gateActive?.() === false) return 'not-open'
    if (performance.now() >= this.#retryAt) {
      this.#retryAt = Infinity
      this.attempt?.()
    }
    if (this.#state !== 'opening') return this.#state
    return new Promise((resolve) => {
      const finish = (result: Result): void => {
        clearTimeout(timer)
        this.#waiters.delete(finish)
        resolve(result)
      }
      const timer = setTimeout(finish, OPEN_WAIT_MS, 'route-missing')
      this.#waiters.add(finish)
    })
  }

  /**
   * @param getStore Look up the current private binding without retaining it.
   * @param use Dispatch to that binding while readiness and ownership still hold.
   * @returns The delegated result or the readiness reason that prevented dispatch.
   */
  async useReady<Store, T>(
    getStore: () => Store | undefined,
    use: (store: Store) => Promise<T>,
  ): Promise<{ kind: 'ready'; value: T } | Unavailable> {
    const state = await this.wait()
    if (state !== 'ready') return unavailable(state)
    // Readiness and the route may have changed while the caller was suspended.
    if (this.gateActive?.() !== true) return unavailable('not-open')
    if (this.#state !== 'ready')
      return unavailable(this.#state === 'route-missing' ? 'route-missing' : 'not-open')
    const store = getStore()
    if (store === undefined) return unavailable('route-missing')
    return { kind: 'ready', value: await use(store) }
  }
}
