const SKELETON_DELAY_MS = 180

/** A window read slot owns its delay, not the component that renders it. */
export class ReadDelay {
  #timer: ReturnType<typeof setTimeout> | undefined
  takeAnnouncement: (() => boolean) | undefined

  start(onElapsed: () => void): void {
    this.cancel()
    this.#timer = setTimeout(() => {
      let available = true
      this.takeAnnouncement = () => {
        const first = available
        available = false
        return first
      }
      onElapsed()
    }, SKELETON_DELAY_MS)
  }

  cancel(): void {
    clearTimeout(this.#timer)
    // Retire even a claim captured by a copy before this attempt was cancelled.
    this.takeAnnouncement?.()
    this.takeAnnouncement = undefined
  }
}
