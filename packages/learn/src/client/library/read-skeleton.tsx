import { useEffect, useRef } from 'react'

const lines = ['100%', '84%', '60%']
const liveRegionStyle = {
  position: 'absolute',
  inlineSize: 1,
  blockSize: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const

const skeletonStyles = `
.dsh-learn-skeleton-label { margin: 0; color: var(--dsw-alias-label-secondary); }
.dsh-learn-skeleton-bars { display: grid; gap: 48px; padding: 24px 16px; }
.dsh-learn-skeleton-bars > div { display: grid; gap: 8px; }
.dsh-learn-skeleton-bars span { block-size: 14px; background: var(--dsw-alias-bg-layer-2); }
[data-dsh-learn-skeleton] span {
  background-color: var(--dsw-alias-bg-skeleton);
  background-image: linear-gradient(100deg, transparent 30%,
    color-mix(in srgb, var(--dsw-alias-bg-base) 35%, transparent) 50%, transparent 70%);
  background-size: 250% 100%;
  animation: dsh-learn-skeleton-shimmer 1.8s linear infinite;
}
[data-dsh-learn-skeleton='about'] { gap: 40px; }
[data-dsh-learn-skeleton='about'] > div:not(:first-child) span:first-child { max-inline-size: 72%; }
[data-dsh-learn-skeleton='program'] span:not(:first-child) { margin-inline-start: 12px; }
[data-dsh-learn-skeleton='material'] > div:nth-child(even) span:last-child { max-inline-size: 56%; }
@keyframes dsh-learn-skeleton-shimmer {
  from { background-position: 100% 0; }
  to { background-position: -65% 0; }
}
@media (prefers-reduced-motion: reduce) {
  [data-dsh-learn-skeleton] span { background-image: none; animation: none; }
}
`

/**
 * One visual wait message with inert decoration shaped to the affected region.
 * @param props - The localized read message and the contextual shape.
 * @param props.message - Copy supplied by the owning region.
 * @param props.shape - Omitted by the legacy Program and Material callers until their migration.
 * @param props.visualOnly - The panel has a separate live channel for this read.
 * @returns The wait label with decorative bars, never an additional progress indicator.
 */
export function ReadSkeleton({
  message,
  shape,
  visualOnly = false,
}: {
  message: string
  shape?: 'list' | 'about' | 'program' | 'material'
  visualOnly?: boolean
}) {
  return (
    <>
      <style>{skeletonStyles}</style>
      <div role={visualOnly ? undefined : 'status'} aria-hidden={visualOnly || undefined}>
        <p className="dsh-learn-skeleton-label">{message}</p>
        <div aria-hidden="true" className="dsh-learn-skeleton-bars" data-dsh-learn-skeleton={shape}>
          {[1, 2, 3].map((row) => (
            <div key={row}>
              {lines.map((inlineSize) => (
                <span key={inlineSize} style={{ inlineSize }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/**
 * Commit an empty live region before adding a message. The window attempt grants exactly one
 * insertion even if the visual wait moves between copies or the localized label changes.
 * @param props - Current eligible announcement, if the copy owns the visual wait.
 * @param props.take - Shared one-use claim for the current attempt.
 * @param props.message - Text matching the visual wait label.
 * @returns An initially empty, AT-only live channel.
 */
export function ReadStatus({
  take,
  message,
}: {
  take?: (() => boolean) | undefined
  message: string
}) {
  const channel = useRef<HTMLDivElement>(null)
  const previous = useRef<typeof take>(undefined)
  useEffect(() => {
    // Re-rendering (including changing locale) must not rewrite this attempt's live text.
    if (previous.current === take) return
    previous.current = take
    channel.current?.replaceChildren(...(take?.() ? [message] : []))
  }, [message, take])
  return <div ref={channel} role="status" aria-atomic="true" style={liveRegionStyle} />
}
