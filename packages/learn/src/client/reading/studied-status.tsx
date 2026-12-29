import {
  Button,
  IconWarningOutlineMedium,
  Modal,
  StateDot,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { type RefObject, useLayoutEffect, useState } from 'react'

import type { Translate } from '../host-types.ts'

/**
 * Use native modal behavior without adding a close control or another action to the board.
 * @param props - Status dialog copy, anchored panel and single-flight action.
 * @param props.t - Localized labels and neutral status text.
 * @param props.checking - Whether status is already being read.
 * @param props.onCheck - Check the same operation without marking again.
 * @param props.onClose - Native dismissal without clearing uncertainty.
 * @param props.anchor - Mark control in the visible material copy.
 * @returns One native request-status dialog.
 */
export function StudiedStatus({
  t,
  checking,
  onCheck,
  onClose,
  anchor,
}: {
  t: Translate
  checking: boolean
  onCheck: () => void
  onClose: () => void
  anchor: RefObject<HTMLButtonElement | null>
}) {
  const title = t('lessonStudyStatusTitle')
  const [width, setWidth] = useState<number>()
  useLayoutEffect(() => {
    // The native dialog portals to the viewport, but its card follows this copy's panel width.
    const panel = anchor.current?.closest('[data-dsh-learn-panel]')
    if (!panel) return
    const measure = () => {
      const actual = panel.getBoundingClientRect().width
      if (actual) setWidth(Math.min(440, actual - 32))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    return () => {
      observer.disconnect()
    }
  }, [anchor])
  return (
    <Modal open headless onClose={onClose} title={title} className="dsh-learn-study-status">
      <div className="dsh-learn-study-status-content" style={{ inlineSize: width }}>
        <h2>
          <IconWarningOutlineMedium size={20} aria-hidden="true" />
          {title}
        </h2>
        <p>{t('lessonStudyStatusHint')}</p>
        <Button
          type="button"
          variant="outline"
          data-modal-autofocus
          aria-disabled={checking || undefined}
          onClick={onCheck}
        >
          {checking && <StateDot state="ongoing" />}
          {t('lessonStudyStatusCheck')}
        </Button>
      </div>
    </Modal>
  )
}
