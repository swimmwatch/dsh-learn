export const STORE_READINESS = 'dshLearnStoreReadiness'
const OPEN_WAIT_MS = 4000
const LOCK_RETRY_MS = 5000
type Result = 'ready' | 'not-open' | 'route-missing'
export class StoreReadiness {
  #state: Result | 'opening' = 'not-open'
  #waiters = new Set<(result: Result) => void>()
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
    this.report('not-open')
  }

  report(state: Result | 'opening'): void {
    this.#state = state
    if (state === 'opening') return
    for (const resolve of this.#waiters) resolve(state)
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
   * @returns The delegated result, or undefined if the store is unavailable.
   */
  async useReady<Store, T>(
    getStore: () => Store | undefined,
    use: (store: Store) => Promise<T>,
  ): Promise<T | undefined> {
    if ((await this.wait()) !== 'ready') return
    // Readiness and the route may have changed while the caller was suspended.
    if (this.#state !== 'ready' || this.gateActive?.() !== true) return
    const store = getStore()
    if (store !== undefined) return use(store)
  }
}
