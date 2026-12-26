import { useEffect, useRef, useSyncExternalStore } from 'react'

import type { LocaleService, Translate } from './host-types.ts'
import { CourseItems, LibraryBookIcon } from './library/course-items.tsx'
import { LibraryListSkeleton, LibraryListState } from './library/list-state.tsx'
import { LibraryPager } from './library/pager.tsx'
import { useCourseList } from './library/use-course-list.ts'
import { learningView } from './library/view-definitions.ts'
import { libraryViewStyles } from './library/view-styles.ts'
import { LibraryNavigation, LibraryViewHeader } from './library/views.tsx'
import type { LibraryWindow } from './library/window.ts'
import { ProgramPage } from './reading/program-page.tsx'

const panelStyle = {
  padding: '16px',
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-base)',
  height: '100%',
  overflow: 'auto',
  boxSizing: 'border-box',
} as const

function headingRoute({
  program,
  selection,
}: Pick<ReturnType<LibraryWindow['getSnapshot']>, 'program' | 'selection'>) {
  if (!program || selection.courseId === null) return 'library'
  return program.target
    ? `lesson:${program.target.lesson.lessonId}`
    : `course:${selection.courseId}`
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
    const state = useCourseList(library, visible)
    const {
      selection,
      result,
      readIntent,
      effectiveQuery,
      showLoading,
      libraryEmpty,
      recentItems,
      program,
      primaryCopy,
    } = state
    const { view, search } = selection
    const pane = useRef<HTMLElement>(null)
    const focusRoute = useRef<string>(undefined)
    const route = headingRoute(state)
    useEffect(() => {
      const requested = focusRoute.current
      focusRoute.current = undefined
      if (visible && requested === route) pane.current?.querySelector('h2')?.focus()
    }, [route, visible])
    function navigate<T>(action: () => T): T {
      const before = headingRoute(library.getSnapshot())
      const outcome = action()
      const after = headingRoute(library.getSnapshot())
      if (after !== before) focusRoute.current = after
      return outcome
    }
    return (
      <section
        ref={pane}
        className="dsh-learn-library"
        style={panelStyle}
        aria-label={t('libraryTitle')}
        tabIndex={0}
        data-dsh-learn-panel=""
      >
        <style>{libraryViewStyles}</style>
        {program ? (
          <ProgramPage
            t={t}
            route={program}
            bookIcon={<LibraryBookIcon />}
            loading={primaryCopy && <LibraryListSkeleton message={t('programLoading')} />}
            onReturn={() => {
              navigate(() => {
                library.returnToLearning()
              })
            }}
            onLesson={(moduleId, lessonId) =>
              navigate(() => library.selectLesson(moduleId, lessonId))
            }
            onRetry={() => {
              pane.current?.querySelector('h2')?.focus()
              library.retryProgram()
            }}
          />
        ) : (
          <div className="dsh-learn-layout">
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
                        items={result.page.items}
                        unreadable={result.page.unreadable}
                        onOpen={(course) => {
                          navigate(() => {
                            library.openProgram(course)
                          })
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
        )}
      </section>
    )
  }
}
