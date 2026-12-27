import { useEffect, useRef, useSyncExternalStore } from 'react'

import type { LocaleService, Translate } from './host-types.ts'
import type { CourseSummary } from './library/about-content.tsx'
import { AboutPage } from './library/about-page.tsx'
import { CourseItems } from './library/course-items.tsx'
import { LibraryListState } from './library/list-state.tsx'
import { LibraryPager } from './library/pager.tsx'
import { useCourseList } from './library/use-course-list.ts'
import { learningView } from './library/view-definitions.ts'
import { libraryViewStyles } from './library/view-styles.ts'
import { LibraryNavigation, LibraryViewHeader } from './library/views.tsx'
import type { LibraryWindow } from './library/window.ts'

const panelStyle = {
  padding: '16px',
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-base)',
  height: '100%',
  overflow: 'auto',
  boxSizing: 'border-box',
} as const

type PanelState = ReturnType<typeof useCourseList>

function aboutReadDisplay(about: NonNullable<PanelState['selection']['about']>, state: PanelState) {
  const { courseView, aboutError, aboutPending, showAboutLoading, rowItems, recentItems } = state
  const recordUnreadable = aboutError === 'record-damaged' || aboutError === 'record-newer'
  let summary: CourseSummary | null = recordUnreadable ? null : courseView
  if (!recordUnreadable && aboutError !== null && summary === null) {
    const courseId = about.header.courseId
    const matches = (item: (typeof rowItems)[number]) => item.courseId === courseId
    summary = rowItems.find(matches) ?? recentItems?.find(matches) ?? about.row
  }
  return {
    header: courseView ?? about.header,
    summary,
    error: aboutError,
    showLoading: showAboutLoading,
    retrying: aboutPending,
  }
}

function CourseGoneNotice({ notice, t }: { notice: PanelState['goneNotice']; t: Translate }) {
  if (notice === null) return null
  return (
    <p role="status">
      {t(notice === 'deleting' ? 'libraryCourseDeleting' : 'libraryCourseNotFound')}
    </p>
  )
}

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
    const panel = useCourseList(library, visible)
    const {
      selection,
      result,
      readIntent,
      effectiveQuery,
      showLoading,
      libraryEmpty,
      rowItems,
      recentItems,
      returnedAbout,
      goneNotice,
    } = panel
    const { view, search, about } = selection
    const aboutRow = about?.row
    const source = useRef<{
      button: HTMLButtonElement
      about: NonNullable<typeof aboutRow>
      focusOnOpen: boolean
    }>(null)
    const back = useRef<HTMLButtonElement>(null)
    useEffect(() => {
      const entry = source.current
      if (!entry) return
      if (aboutRow === entry.about) {
        if (visible && entry.focusOnOpen) back.current?.focus()
        entry.focusOnOpen = false
        return
      }
      source.current = null
      if (returnedAbout === entry.about && visible && entry.button.isConnected) entry.button.focus()
    }, [aboutRow, returnedAbout, visible])
    return (
      <section
        className="dsh-learn-library"
        style={panelStyle}
        aria-label={t('libraryTitle')}
        tabIndex={0}
        data-dsh-learn-panel=""
      >
        <style>{libraryViewStyles}</style>
        <div className={about ? undefined : 'dsh-learn-layout'} hidden={about !== null}>
          <LibraryNavigation
            t={t}
            view={view}
            onSelect={(next) => {
              library.setView(next)
            }}
          />
          <div className="dsh-learn-view-content">
            <LibraryViewHeader
              t={t}
              view={view}
              total={result.kind === 'ready' ? result.page.total : undefined}
              search={search}
              onSearch={(query) => {
                library.setSearch(query)
              }}
            />
            <CourseGoneNotice notice={goneNotice} t={t} />
            <div data-dsh-learn-list={result.kind}>
              <LibraryListState
                t={t}
                effectiveQuery={effectiveQuery}
                result={result}
                readIntent={readIntent}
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
                  <>
                    <CourseItems
                      t={t}
                      items={rowItems}
                      unreadable={result.page.unreadable}
                      onOpenAbout={(item, button) => {
                        if (library.openAbout(item)) {
                          source.current = { button, about: item, focusOnOpen: true }
                        }
                      }}
                      {...(view === learningView ? { recentItems: recentItems ?? [] } : {})}
                    />
                    <LibraryPager
                      t={t}
                      page={result.page}
                      onPage={(offset) => {
                        library.setOffset(offset)
                      }}
                    />
                  </>
                )}
              </LibraryListState>
            </div>
          </div>
        </div>
        {about && (
          <AboutPage
            {...aboutReadDisplay(about, panel)}
            t={t}
            back={back}
            onBack={() => {
              library.returnToLibrary()
            }}
            onRetry={() => {
              library.retryAbout()
            }}
          />
        )}
      </section>
    )
  }
}
