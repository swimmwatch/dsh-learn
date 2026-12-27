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
import { programNoticeCopy } from './reading/lesson-copy.ts'
import { LessonFrame } from './reading/lesson-frame.tsx'
import { ProgramPage } from './reading/program-page.tsx'

const panelStyle = {
  padding: '16px',
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-base)',
  height: '100%',
  overflow: 'auto',
  boxSizing: 'border-box',
} as const
const readingPanelStyle = { ...panelStyle, padding: 0 }
const pendingStyle = {
  margin: '8px 16px',
  fontSize: '14px',
  color: 'var(--dsw-alias-label-secondary)',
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
      programNotice,
      primaryCopy,
      outline,
    } = state
    const notice = programNotice ? <p role="alert">{t(programNoticeCopy[programNotice])}</p> : null
    const style = program?.target ? readingPanelStyle : panelStyle
    const { view, search } = selection
    const pane = useRef<HTMLElement>(null)
    const focusRoute = useRef<string>(undefined)
    const route = headingRoute(state)
    useEffect(() => {
      const requested = focusRoute.current
      focusRoute.current = undefined
      if (visible && requested === route) pane.current?.querySelector('h2')?.focus()
    }, [route, visible])
    function returnToLearning(): void {
      focusRoute.current = 'library'
      library.returnToLearning()
    }
    function chooseLesson(moduleId: string, lessonId: string, onDiagnostic?: () => void): void {
      library.selectLesson(moduleId, lessonId, (outcome) => {
        if (outcome === 'diagnostic-required') onDiagnostic?.()
        else {
          const next = `lesson:${lessonId}`
          if (headingRoute(library.getSnapshot()) !== next) focusRoute.current = next
        }
      })
    }
    function coursePane() {
      if (!program) return null
      const { target, result: read, outlineRead, pending } = program
      const loadingMessage = t(target ? 'outlineLoading' : 'programLoading')
      const showPending = primaryCopy && pending
      const loading = !showPending ? null : read.kind === 'loading' ? (
        <LibraryListSkeleton message={loadingMessage} />
      ) : (
        <p role="status" style={pendingStyle}>
          {loadingMessage}
        </p>
      )
      if (target && read.kind === 'ready') {
        return (
          <LessonFrame
            t={t}
            program={read.program}
            target={target}
            outline={outline}
            outlineRead={outlineRead}
            loading={loading}
            pending={pending}
            notice={notice}
            onOutline={(layout, open) => {
              library.setOutlineOpen(layout, open)
            }}
            onLesson={chooseLesson}
            onStep={(stepId) => {
              library.selectStep(stepId)
            }}
            onReturn={returnToLearning}
            onRetry={() => {
              library.retryProgram()
            }}
          />
        )
      }
      return (
        <>
          {notice}
          <ProgramPage
            t={t}
            route={program}
            bookIcon={<LibraryBookIcon />}
            loading={loading}
            onReturn={returnToLearning}
            onLesson={chooseLesson}
            onRetry={() => {
              pane.current?.querySelector('h2')?.focus()
              library.retryProgram()
            }}
          />
        </>
      )
    }
    return (
      <section
        ref={pane}
        className="dsh-learn-library"
        style={style}
        aria-label={t('libraryTitle')}
        tabIndex={0}
        data-dsh-learn-panel=""
      >
        <style>{libraryViewStyles}</style>
        {coursePane() ?? (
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
              {notice}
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
                          focusRoute.current = `course:${course.courseId}`
                          library.openProgram(course)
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
