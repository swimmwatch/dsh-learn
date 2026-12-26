import { useSyncExternalStore } from 'react'

import { DEFAULT_COURSE_PAGE_SIZE } from '../shared/course-page.ts'
import type { LocaleService, Translate } from './host-types.ts'
import { CourseItems } from './library/course-items.tsx'
import { LibraryListState } from './library/list-state.tsx'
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
    const { result, selection, showLoading, libraryEmpty } = useCourseList(library, visible)
    const requestedPage = Math.floor(selection.offset / DEFAULT_COURSE_PAGE_SIZE) + 1
    return (
      <section style={panelStyle} data-dsh-learn-panel="">
        <h2 style={headingStyle}>{t('libraryTitle')}</h2>
        <div data-dsh-learn-list={result.kind}>
          <LibraryListState
            t={t}
            selection={selection}
            result={result}
            requestedPage={requestedPage}
            showLoading={showLoading}
            libraryEmpty={libraryEmpty}
            onRetry={() => {
              library.retry()
            }}
            onClearSearch={() => {
              library.setSearch('')
            }}
          >
            {result.kind === 'ready' && (
              <CourseItems
                t={t}
                items={result.page.items}
                unreadable={result.page.unreadable}
                {...(selection.view === 'my-learning' ? { recentItems: [] } : {})}
              />
            )}
          </LibraryListState>
        </div>
      </section>
    )
  }
}
