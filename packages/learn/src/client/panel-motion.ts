const arrivalAttribute = 'data-dsh-learn-arrival'
const arrivalAnimation = 'dsh-learn-region-arrival'
const reducedMotion = '(prefers-reduced-motion: reduce)'
const activeArrivals = new WeakMap<HTMLElement, () => void>()

export const panelMotionStyles = `
@media (prefers-reduced-motion: no-preference) {
  .dsh-learn-library [${arrivalAttribute}] {
    animation: ${arrivalAnimation} var(--ds-transition-duration) var(--ds-ease-in-out);
  }
  @keyframes ${arrivalAnimation} {
    from { background-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); }
  }
}
`

function beginPaint(region: HTMLElement) {
  const canObservePaint = typeof region.getAnimations === 'function'
  // Resolve the prior cleanup before starting again on a reused region (e.g. cross-lesson Next).
  if (canObservePaint) region.getAnimations()
  region.setAttribute(arrivalAttribute, '')
  if (!canObservePaint) return
  return region
    .getAnimations()
    .find((effect) => effect instanceof CSSAnimation && effect.animationName === arrivalAnimation)
}

function motionPreference(region: HTMLElement) {
  const view = region.ownerDocument.defaultView
  if (!view || typeof view.matchMedia !== 'function') return
  return view.matchMedia(reducedMotion)
}

function watchRegionWidth(region: HTMLElement, onChange: () => void) {
  if (typeof ResizeObserver === 'undefined') return
  const width = region.clientWidth
  const observer = new ResizeObserver(() => {
    if (region.clientWidth !== width) onChange()
  })
  observer.observe(region)
  return observer
}

/**
 * Acknowledge the committed region without changing layout, hit testing, or text opacity.
 * @param region - The current Learn content region, not its shared rails or controls.
 * @returns Cleanup for this particular arrival, if motion is enabled.
 */
export function acknowledgeRegion(region: HTMLElement) {
  activeArrivals.get(region)?.()
  const preference = motionPreference(region)
  if (preference?.matches) return

  const animation = beginPaint(region)
  let stopped = false
  const observer = watchRegionWidth(region, stop)
  function stop() {
    // A canceled animation's completion must not clear a newer effect on the same node.
    if (stopped) return
    stopped = true
    activeArrivals.delete(region)
    region.removeAttribute(arrivalAttribute)
    preference?.removeEventListener('change', stop)
    observer?.disconnect()
  }
  activeArrivals.set(region, stop)
  preference?.addEventListener('change', stop)
  // The promise owns only the temporary paint, never navigation, focus, scroll or read state.
  void animation?.finished.then(stop, stop)
  return stop
}
