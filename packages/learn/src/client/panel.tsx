import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'

import type { LocaleService, SourceRemote, Translate } from './host-types.ts'
import type { CourseSummary } from './library/about-content.tsx'
import { AboutPage } from './library/about-page.tsx'
import { CourseItems, LibraryBookIcon } from './library/course-items.tsx'
import { LibraryListState, LibrarySkeleton } from './library/list-state.tsx'
import { LibraryPager } from './library/pager.tsx'
import { useCourseList } from './library/use-course-list.ts'
import { learningView } from './library/view-definitions.ts'
import { libraryViewStyles } from './library/view-styles.ts'
import { LibraryNavigation, LibraryViewHeader } from './library/views.tsx'
import type { LibraryWindow } from './library/window.ts'
import { programNoticeCopy } from './reading/lesson-copy.ts'
import { LessonFrame } from './reading/lesson-frame.tsx'
import { ProgramPage } from './reading/program-page.tsx'
import { StepMaterial } from './reading/step-material.tsx'

const panelStyle = {
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-base)',
  height: '100%',
  overflow: 'auto',
  boxSizing: 'border-box',
} as const
const pendingStyle = {
  margin: '8px 16px',
  fontSize: '14px',
  color: 'var(--dsw-alias-label-secondary)',
} as const

function headingRoute({
  program,
  selection,
}: Pick<ReturnType<LibraryWindow['getSnapshot']>, 'program' | 'selection'>) {
  if (selection.about) return `about:${selection.about.header.courseId}`
  if (!program || selection.courseId === null) return 'library'
  return program.target
    ? lessonRoute(selection.courseId, program.target.lesson.lessonId)
    : `course:${selection.courseId}`
}

function lessonRoute(courseId: string, lessonId: string) {
  return `lesson:${courseId}/${lessonId}`
}

type ScrollAnchor = { key: string; top: number }

function savedTop(anchor: ScrollAnchor | undefined, key: string) {
  return anchor?.key === key ? anchor.top : 0
}

/**
 * Keep positions on this mounted copy. Record them before a route can shrink the shared
 * scrollport; restoring a position does not move focus or depend on a read completing.
 * @param route - The current heading destination.
 * @param surface - The current surface, including the step identity within a lesson.
 * @param libraryKey - View, search and page identifying the originating library list.
 * @param programKey - The addressed program, also present on its lesson route.
 * @returns The scrollport and a recorder for the current route.
 */
function usePanelScroll(route: string, surface: string, libraryKey: string, programKey?: string) {
  const pane = useRef<HTMLElement>(null)
  const shown = useRef<{ surface: string; programKey: string | undefined }>(undefined)
  const libraryScroll = useRef<ScrollAnchor>(undefined)
  const programScroll = useRef<ScrollAnchor>(undefined)
  useLayoutEffect(() => {
    const previous = shown.current
    shown.current = { surface, programKey }
    const element = pane.current
    if (!element || previous?.surface === surface) return

    if (route === 'library') {
      element.scrollTop = savedTop(libraryScroll.current, libraryKey)
    } else if (route === programKey) {
      const anchor = previous?.programKey === programKey ? programScroll.current : undefined
      const top = savedTop(anchor, programKey)
      element.scrollTop = top
      programScroll.current = { key: programKey, top }
    } else {
      element.scrollTop = 0
    }
  }, [libraryKey, programKey, route, surface])

  function rememberScroll(element: HTMLElement) {
    const { scrollTop: top } = element
    if (route === 'library') libraryScroll.current = { key: libraryKey, top }
    if (route === programKey) programScroll.current = { key: programKey, top }
  }

  return { pane, rememberScroll }
}

function focusArrival(pane: HTMLElement | null, lessonId?: string) {
  if (!pane) return
  if (lessonId !== undefined) {
    const opener = Array.from(
      pane.querySelectorAll<HTMLElement>('[data-dsh-learn-lesson-id]'),
    ).find((row) => row.dataset.dshLearnLessonId === lessonId)
    if (opener) {
      opener.focus({ preventScroll: true })
      return
    }
    pane.scrollTop = 0
  }
  pane.querySelector('h2')?.focus({ preventScroll: true })
}

type PanelState = ReturnType<typeof useCourseList>

function panelLocation(panel: PanelState) {
  const { program, selection } = panel
  const { view, search, offset, courseId } = selection
  const route = headingRoute(panel)
  const programKey = program && courseId !== null ? `course:${courseId}` : undefined
  const stepId = program?.target?.stepId
  const surface = stepId === undefined ? route : `${route}/${stepId}`
  return { route, programKey, surface, libraryKey: JSON.stringify([view, search, offset]) }
}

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
 * @param getSource - Scoped Remote read for a locally opened step reference.
 * @returns the React component Better Sidebar renders.
 */
export function createPanel(
  locale: LocaleService,
  t: Translate,
  library: LibraryWindow,
  getSource?: SourceRemote['getSource'],
) {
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
      program,
      programNotice,
      primaryCopy,
      outline,
      step,
    } = panel
    const { view, search, about } = selection
    const aboutRow = about?.row
    const { route, programKey, surface, libraryKey } = panelLocation(panel)
    const { pane, rememberScroll } = usePanelScroll(route, surface, libraryKey, programKey)
    const source = useRef<{
      button: HTMLButtonElement
      about: NonNullable<typeof aboutRow>
      focusOnOpen: boolean
    }>(null)
    const back = useRef<HTMLButtonElement>(null)
    useLayoutEffect(() => {
      const entry = source.current
      if (!entry) return
      if (aboutRow === entry.about) {
        if (visible && entry.focusOnOpen) back.current?.focus({ preventScroll: true })
        entry.focusOnOpen = false
        return
      }
      source.current = null
      if (returnedAbout === entry.about && visible) {
        if (entry.button.isConnected) entry.button.focus({ preventScroll: true })
        else focusArrival(pane.current)
      }
    }, [aboutRow, pane, returnedAbout, visible])
    const notice = programNotice ? <p role="alert">{t(programNoticeCopy[programNotice])}</p> : null
    const focusRoute = useRef<{ route: string; lessonId?: string }>(undefined)
    const programOpener = useRef<{ route: string; lessonId: string }>(undefined)
    useLayoutEffect(() => {
      const requested = focusRoute.current
      focusRoute.current = undefined
      if (visible && requested?.route === route) focusArrival(pane.current, requested.lessonId)
    }, [pane, route, visible])
    useLayoutEffect(() => {
      if (programOpener.current?.route !== programKey || route === programKey) {
        programOpener.current = undefined
      }
    }, [programKey, route])
    function focusHeading() {
      focusArrival(pane.current)
    }
    function focusProgramOnReturn(courseId: string) {
      const destination = `course:${courseId}`
      const opener = programOpener.current
      focusRoute.current = opener?.route === destination ? opener : { route: destination }
    }
    function returnToLearning(): void {
      focusRoute.current = { route: 'library' }
      library.returnToLearning()
    }
    function chooseLesson(moduleId: string, lessonId: string, onDiagnostic?: () => void): void {
      const { courseId } = selection
      if (courseId === null) return
      const origin = pane.current
      const active = origin?.ownerDocument.activeElement
      library.selectLesson(moduleId, lessonId, (outcome) => {
        if (outcome === 'diagnostic-required') {
          onDiagnostic?.()
          return
        }
        if (origin && pane.current === origin && route === programKey) {
          rememberScroll(origin)
          programOpener.current = { route, lessonId }
        }
        const next = lessonRoute(courseId, lessonId)
        const destinationIsNew = headingRoute(library.getSnapshot()) !== next
        if (origin && origin.ownerDocument.activeElement === active && destinationIsNew) {
          focusRoute.current = { route: next }
        }
      })
    }
    function materialSkeleton() {
      return primaryCopy ? <LibrarySkeleton message={t('lessonMaterialLoading')} /> : null
    }
    function programLoading(route: NonNullable<PanelState['program']>) {
      if (!primaryCopy || !route.pending) return null
      const message = t(route.target ? 'outlineLoading' : 'programLoading')
      return route.result.kind === 'loading' ? (
        <LibrarySkeleton message={message} />
      ) : (
        <p role="status" style={pendingStyle}>
          {message}
        </p>
      )
    }
    /**
     * Keep a ready lesson frame during outline refresh; material has its own pending state.
     * An already-rendered destination can take focus immediately; otherwise hand focus to its render.
     * @returns The selected course surface for this panel copy, if any.
     */
    function coursePane() {
      if (!program) return null
      const { target, result: read, outlineRead, pending } = program
      const loading = programLoading(program)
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
            material={
              <StepMaterial
                t={t}
                step={step}
                getSource={visible ? getSource : undefined}
                sourceRecovery={{
                  returnToLibrary: returnToLearning,
                  rereadStep: () => {
                    library.rereadStep(step)
                  },
                }}
                removedFromProgram={
                  target.removed === true && target.stepId === step?.address.stepId
                }
                courseTitle={read.program.title}
                loading={materialSkeleton()}
                onFocusHeading={visible ? focusHeading : undefined}
                onRetry={() => {
                  focusHeading()
                  library.retryStep()
                }}
                onProgram={() => {
                  focusProgramOnReturn(read.program.courseId)
                  library.returnToProgram()
                }}
                onNext={() => {
                  const origin = pane.current
                  const active = origin?.ownerDocument.activeElement
                  library.nextStep((lessonId) => {
                    if (!origin || origin.ownerDocument.activeElement !== active) return
                    if (lessonId === null) {
                      focusProgramOnReturn(read.program.courseId)
                      return
                    }
                    const destination = lessonRoute(read.program.courseId, lessonId)
                    if (headingRoute(library.getSnapshot()) === destination) focusHeading()
                    else focusRoute.current = { route: destination }
                  })
                }}
                onReplace={() => {
                  focusHeading()
                  library.replaceStep()
                }}
              />
            }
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
              focusHeading()
              library.retryProgram()
            }}
          />
        </>
      )
    }
    /**
     * Reuse the original row's metrics only on the no-error path or through About's vetted
     * summary. Set the destination focus before opening Program so this copy can consume it.
     * @returns The selected About surface, if any.
     */
    function aboutPane() {
      if (!about) return null
      const read = aboutReadDisplay(about, panel)
      const { courseId, title } = read.header
      const metrics =
        read.summary?.metrics ?? (read.error === null ? about.row?.metrics : undefined)
      function openProgram() {
        focusRoute.current = { route: `course:${courseId}` }
        library.openProgram({ courseId, title, metrics })
      }
      return (
        <AboutPage
          {...read}
          t={t}
          back={back}
          onBack={() => {
            library.returnToLibrary()
          }}
          onRetry={() => {
            library.retryAbout()
          }}
          onProgram={library.hasProgram ? openProgram : undefined}
        />
      )
    }
    return (
      <section
        ref={pane}
        className="dsh-learn-library"
        style={panelStyle}
        aria-label={t('libraryTitle')}
        tabIndex={0}
        onScroll={(event) => {
          rememberScroll(event.currentTarget)
        }}
        data-dsh-learn-panel=""
      >
        <style>{libraryViewStyles}</style>
        {coursePane() ?? (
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
              {notice}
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
                          if (pane.current) rememberScroll(pane.current)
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
        )}
        {aboutPane()}
      </section>
    )
  }
}
