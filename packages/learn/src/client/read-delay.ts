const SKELETON_DELAY_MS = 180

/** A window read slot owns its delay; mounting, hiding or translating its view does not. */
export class ReadDelay {
  #timer: ReturnType<typeof setTimeout> | undefined
  elapsed = false

  start(onElapsed: () => void): void {
    this.cancel()
    this.#timer = setTimeout(() => {
      this.elapsed = true
      onElapsed()
    }, SKELETON_DELAY_MS)
  }

  cancel(): void {
    clearTimeout(this.#timer)
    this.elapsed = false
  }
}
