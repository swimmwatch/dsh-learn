const arrivalAttribute = 'data-dsh-learn-arrival'
const arrivalAnimation = 'dsh-learn-region-arrival'
const reducedMotion = '(prefers-reduced-motion: reduce)'
const activeArrivals = new WeakMap<HTMLElement, () => void>()

export const panelMotionStyles = `
@media (prefers-reduced-motion: no-preference) {
  .dsh-learn-library [${arrivalAttribute}] {
    animation: ${arrivalAnimation} var(--ds-transition-duration) var(--ds-ease-in-out);
  }
  .dsh-learn-library .dsh-learn-outline-pane [${arrivalAttribute}] {
    /* A whole-surface tint can reduce the contrast of the outline's progress tracks. */
    --dsh-learn-arrival-tint: transparent;
    --dsh-learn-arrival-edge: color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, transparent);
  }
  @keyframes ${arrivalAnimation} {
    from {
      background-color: var(--dsh-learn-arrival-tint, color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent));
      box-shadow: inset 0 2px 0 var(--dsh-learn-arrival-edge, transparent);
    }
  }
}

/* Interpolate only the projected extent on an existing fill, never its track or value text. */
@media (prefers-reduced-motion: no-preference) {
  .dsh-learn-library .dsh-learn-course-progress > span,
  .dsh-learn-library .dsh-learn-outline-progress > span > span {
    transition: inline-size var(--ds-transition-duration) var(--ds-ease-in-out);
  }
  .dsh-learn-library .dsh-learn-module-progress > span {
    transition: block-size var(--ds-transition-duration) var(--ds-ease-in-out);
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-learn-library .dsh-learn-course-progress > span,
  .dsh-learn-library .dsh-learn-outline-progress > span > span,
  .dsh-learn-library .dsh-learn-module-progress > span {
    /* A zero default duration still matches an in-flight transition through transition-property: all. */
    transition-property: none;
  }
}
`

function beginPaint(region: HTMLElement) {
  const canObservePaint = typeof region.getAnimations === 'function'
  // Flush the previously removed animation styling before reusing this region (e.g. cross-lesson Next).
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

function watchArrivalWidth(region: HTMLElement, scrollport: HTMLElement, onChange: () => void) {
  if (typeof ResizeObserver === 'undefined') return
  const regionWidth = region.clientWidth
  const paneWidth = scrollport.clientWidth
  const observer = new ResizeObserver(() => {
    if (region.clientWidth !== regionWidth || scrollport.clientWidth !== paneWidth) onChange()
  })
  observer.observe(region)
  // Capped material can move with the pane even when its own width is unchanged.
  observer.observe(scrollport)
  return observer
}

/**
 * Acknowledge the committed region without changing layout, hit testing, or text opacity.
 * @param region - The current Learn content region, not its shared rails or controls.
 * @param scrollport - The Learn pane whose width also positions this region.
 * @returns Cleanup for this particular arrival, if motion is enabled.
 */
export function acknowledgeRegion(region: HTMLElement, scrollport: HTMLElement) {
  activeArrivals.get(region)?.()
  const preference = motionPreference(region)
  if (preference?.matches) return

  const animation = beginPaint(region)
  let stopped = false
  const observer = watchArrivalWidth(region, scrollport, stop)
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
