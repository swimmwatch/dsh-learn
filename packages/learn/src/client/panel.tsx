import { StateDot } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { useSyncExternalStore } from 'react'

import type { LocaleService, Translate } from './host-types.ts'
import { useCourseList } from './library/use-course-list.ts'
import type { LibraryWindow } from './library/window.ts'

const panelStyle = {
  padding: '16px',
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-base)',
  height: '100%',
  overflow: 'auto',
  boxSizing: 'border-box',
} as const

const headingStyle = {
  margin: '0 0 8px',
  fontSize: '14px',
  fontWeight: 600,
  color: 'var(--dsw-alias-label-primary)',
} as const

const bodyStyle = {
  margin: 0,
  fontSize: '13px',
  color: 'var(--dsw-alias-label-secondary)',
} as const

/**
 * Build the tab component bound to the locale and window state.
 * @param locale - Client locale service.
 * @param t - translator of the DSH Learn namespace.
 * @param library - Shared window controller.
 * @returns the React component Better Sidebar renders.
 */
export function createPanel(locale: LocaleService, t: Translate, library: LibraryWindow) {
  const subscribe = (listener: () => void): (() => void) => locale.subscribe(listener)
  const snapshot = (): unknown => locale.getSnapshot()
  return function Panel({ visible }: { visible: boolean }) {
    // Re-render when the active language changes.
    useSyncExternalStore(subscribe, snapshot)
    const { result } = useCourseList(library, visible)
    return (
      <section style={panelStyle} data-dsh-learn-panel="">
        <h2 style={headingStyle}>{t('libraryTitle')}</h2>
        {result.kind === 'loading' && (
          <p role="status" style={bodyStyle}>
            <StateDot state="ongoing" /> {t('libraryLoading')}
          </p>
        )}
        {result.kind === 'failed' && (
          <p role="alert" style={bodyStyle}>
            {t('libraryUnavailable')}
          </p>
        )}
        {result.kind === 'ready' && (
          <ul>
            {result.page.items.map((item) => (
              <li key={item.courseId}>{item.title}</li>
            ))}
          </ul>
        )}
      </section>
    )
  }
}
