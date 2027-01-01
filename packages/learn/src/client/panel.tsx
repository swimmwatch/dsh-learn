import type { CourseListPage } from 'dsh-learn/types'
import {
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { courseSearch } from '../shared/course-search.ts'
import type { LocaleService, SourceRemote, Translate } from './host-types.ts'
import { AboutPage } from './library/about-page.tsx'
import { CourseItems, LibraryBookIcon } from './library/course-items.tsx'
import { courseDiagnosticInstruction } from './library/course-items-copy.ts'
import { coursePaging } from './library/course-paging.ts'
import { LibraryListState, listWaitMessage } from './library/list-state.tsx'
import { LibraryPager } from './library/pager.tsx'
import { acknowledgeRegion, panelMotionStyles } from './library/panel-motion.ts'
import { ReadSkeleton, ReadStatus } from './library/read-skeleton.tsx'
import { useCourseList } from './library/use-course-list.ts'
import { learningView } from './library/view-definitions.ts'
import { libraryViewStyles } from './library/view-styles.ts'
import { LibraryNavigation, LibraryViewHeader } from './library/views.tsx'
import type { LibraryWindow } from './library/window.ts'
import { retainedStep } from './reading/index.ts'
import { programNoticeCopy } from './reading/lesson-copy.ts'
import { LessonFrame } from './reading/lesson-frame.tsx'
import { lessonStyles } from './reading/lesson-styles.ts'
import { ProgramPage } from './reading/program-page.tsx'
import { StepMaterial } from './reading/step-material.tsx'

const panelStyle = {
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-base)',
  height: '100%',
  overflow: 'auto',
  boxSizing: 'border-box',
} as const

// Select only mounted Learn content. The retained library loses its layout class under About.
const stepMaterialRegion = '.dsh-learn-step-material'
const arrivalRegions = [
  '.dsh-learn-layout [data-dsh-learn-list]',
  '.dsh-learn-about-body',
  '.dsh-learn-program-structure',
  stepMaterialRegion,
].join(', ')

function headingRoute({
  program,
  step,
  selection,
}: Pick<ReturnType<LibraryWindow['getSnapshot']>, 'program' | 'selection' | 'step'>) {
  if (selection.about) return `about:${selection.about.header.courseId}`
  if (!program || selection.courseId === null) return 'library'
  const lesson = program.target?.lesson ?? retainedStep(step)?.view.lesson
  return lesson ? lessonRoute(selection.courseId, lesson.lessonId) : `course:${selection.courseId}`
}

function lessonRoute(courseId: string | null, lessonId: string) {
  return `lesson:${String(courseId)}/${lessonId}`
}

type ScrollAnchor = { key: string; top: number }
type RowAnchor = { id: string; offset: number }

function findRow(pane: HTMLElement, id: string) {
  return Array.from(pane.querySelectorAll<HTMLElement>('[data-dsh-learn-return-row]')).find(
    (row) => row.dataset.dshLearnReturnRow === id,
  )
}

function rowOffset(pane: HTMLElement, row: HTMLElement) {
  return row.getBoundingClientRect().top - pane.getBoundingClientRect().top
}

function restoreRow(pane: HTMLElement, { id, offset }: RowAnchor) {
  const row = findRow(pane, id)
  pane.scrollTop = row ? pane.scrollTop + rowOffset(pane, row) - offset : 0
}

function savedTop(anchor: ScrollAnchor | undefined, key: string) {
  return anchor?.key === key ? anchor.top : 0
}

/**
 * Keep positions on this mounted copy. Record them before a route can shrink the shared
 * scrollport; restoring a position does not move focus or depend on a read completing.
 * @param route - The current heading destination.
 * @param surface - The current surface, keyed by course and step rather than the lesson grouping.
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

  function rememberScroll(element: HTMLElement | null) {
    if (route === 'library' && element) {
      libraryScroll.current = { key: libraryKey, top: element.scrollTop }
    }
    if (route === programKey && element) {
      programScroll.current = { key: programKey, top: element.scrollTop }
    }
  }

  return { pane, rememberScroll }
}

function arrivalHeading(pane: HTMLElement, requireVisibleHeading: boolean) {
  const heading = pane.querySelector('h2')
  if (!requireVisibleHeading || !heading) return heading
  const viewport = pane.getBoundingClientRect()
  const bounds = heading.getBoundingClientRect()
  const outside = bounds.bottom <= viewport.top || bounds.top >= viewport.bottom
  // An About return without an opener keeps the restored scroll even if it hides the heading.
  return viewport.height > 0 && outside ? pane : heading
}

function focusArrival(pane: HTMLElement | null, rowId?: string, requireVisibleHeading = false) {
  const opener = pane && rowId !== undefined ? findRow(pane, rowId) : undefined
  const destination = opener ?? (pane && arrivalHeading(pane, requireVisibleHeading))
  destination?.focus({ preventScroll: true })
  return destination
}

type PanelState = ReturnType<typeof useCourseList>

function libraryScrollKey({ selection, result, listPage, effectiveQuery }: PanelState) {
  const displayedQuery = result.kind === 'loading' ? result.previous?.effectiveQuery : undefined
  const query = courseSearch(displayedQuery ?? effectiveQuery)
  return JSON.stringify([selection.view, query, listPage?.offset ?? selection.offset])
}

function panelLocation(panel: PanelState) {
  const { program, selection } = panel
  const { courseId } = selection
  const route = headingRoute(panel)
  const programKey = program && courseId !== null ? `course:${courseId}` : undefined
  const stepId = program?.target?.stepId ?? panel.step?.address.stepId
  const surface = stepId === undefined ? route : `step:${JSON.stringify([courseId, stepId])}`
  return {
    route,
    programKey,
    surface,
    libraryKey: libraryScrollKey(panel),
  }
}

interface ReadPaintState {
  phase:
    PanelState['result']['kind'] | NonNullable<PanelState['step']>['kind'] | 'failed' | undefined
  delayed: boolean
  retainedFailure?: string | undefined
  retainedPending?: boolean
}

function programPaintState(
  program: NonNullable<PanelState['program']>,
  delayed: boolean,
): ReadPaintState {
  const { kind } = program.result
  if (kind !== 'ready') {
    const phase = program.pending || kind === 'loading' ? 'loading' : 'failed'
    return { phase, delayed }
  }
  // The structure stays ready; compare the local error copy, not the read attempt or object identity.
  const failure = program.refreshFailure
  const retainedFailure =
    failure?.kind === 'unreadable' ? `unreadable:${String(failure.reason)}` : failure?.kind
  return { phase: kind, delayed, retainedFailure, retainedPending: program.pending }
}

function aboutPaintState(panel: PanelState): ReadPaintState {
  const { courseView, aboutError, aboutPending, showAboutLoading } = panel
  if (!courseView) {
    // The selected description is either still missing or has a local refusal.
    return { phase: aboutPending ? 'loading' : 'failed', delayed: showAboutLoading }
  }
  // Retained content never waits; dropping pending alone does not settle a new region.
  return {
    phase: 'ready',
    delayed: false,
    retainedFailure: aboutError ?? undefined,
    retainedPending: aboutPending,
  }
}

function readPaintState(panel: PanelState): ReadPaintState {
  const { selection, program, step, result } = panel
  if (selection.about) return aboutPaintState(panel)
  if (step || program?.target) {
    return {
      phase: step?.kind,
      delayed: panel.primaryMaterialCopy && panel.stepAnnouncement !== undefined,
    }
  }
  if (program) {
    return programPaintState(program, panel.primaryCopy && panel.programAnnouncement !== undefined)
  }
  // A retained list page suppresses the skeleton even after the read delay expires.
  return { phase: result.kind, delayed: panel.showLoading && panel.listPage === undefined }
}

interface ReadPaintFrame {
  route: string
  surface: string
  listView: PanelState['selection']['view'] | undefined
  phase: ReadPaintState['phase']
  delayed: boolean
  retainedFailure: string | undefined
}

type CommittedReadPaint = ReadPaintFrame & { localRead: boolean }

function pendingLocalRead(previous: CommittedReadPaint | null, current: ReadPaintFrame) {
  if (current.phase !== 'loading' || previous?.route !== current.route) return false
  if (previous.listView !== current.listView) return false
  // Keep a same-lesson selection or Retry eligible even through a quiet pending commit.
  return previous.surface !== current.surface || previous.localRead || previous.phase === 'failed'
}

function shouldAcknowledge(previous: CommittedReadPaint, current: ReadPaintFrame) {
  if (previous.route !== current.route) return true
  if (previous.surface !== current.surface || previous.listView !== current.listView) return false
  if (previous.retainedFailure !== current.retainedFailure) return true
  // A fast first arrival already had route paint; only a delayed or explicitly local read adds it.
  if (previous.phase !== 'loading' || !(previous.delayed || previous.localRead)) return false
  return current.phase === 'ready' || current.phase === 'failed'
}

function activeReadIdentity({
  selection,
  courseView,
  aboutError,
  program,
  result,
  step,
}: PanelState) {
  if (selection.about) return courseView ?? aboutError
  if (step || program?.target) return step
  return program?.result ?? result
}

/**
 * Keep region arrival paint independent of the visible step acknowledgement.
 * @param copy - The rendered copy, its read snapshot and the window admitting the opening.
 * @param copy.pane - Learn's scrollport, which positions the painted region.
 * @param copy.location - Existing route for arrivals and surface for same-lesson step changes.
 * @param copy.panel - The read owner's snapshot used by this render.
 * @param copy.visible - Whether this copy may acknowledge a change.
 * @param copy.library - The window owner that admits only the current foreground opening.
 */
function usePanelArrival({
  pane,
  location,
  panel,
  visible,
  library,
}: {
  pane: RefObject<HTMLElement | null>
  location: Pick<ReturnType<typeof panelLocation>, 'route' | 'surface'>
  panel: PanelState
  visible: boolean
  library: LibraryWindow
}) {
  const { route, surface } = location
  const shown = useRef<CommittedReadPaint | null>(null)
  const { selection, program, step, rowItems, recentItems, activeCopy, primaryMaterialCopy } = panel
  const placeCopy = primaryMaterialCopy ? activeCopy : null
  const { about } = selection
  const shownRead = activeReadIdentity(panel)
  const materialRemoved = program?.target?.removed
  // Competing input still retires list paint, but hidden list selection cannot retire About paint.
  const listSelection = !about && !program ? selection : undefined
  const listView = listSelection?.view
  const shownRows = listSelection ? rowItems : undefined
  const shownRecent = listView === learningView ? recentItems : undefined
  const { phase, delayed, retainedFailure, retainedPending } = readPaintState(panel)
  useLayoutEffect(() => {
    const previous = shown.current
    shown.current = null
    const scrollport = pane.current
    if (!visible || !scrollport) return
    const region = scrollport.querySelector<HTMLElement>(arrivalRegions)
    const exposed = region !== null && !region.closest('[hidden]')
    const current: ReadPaintFrame = {
      route,
      surface,
      listView,
      phase: exposed ? phase : undefined,
      delayed: exposed && delayed,
      retainedFailure,
    }
    shown.current = { ...current, localRead: pendingLocalRead(previous, current) }
    if (exposed && previous && shouldAcknowledge(previous, current)) {
      return acknowledgeRegion(region, scrollport)
    }
  }, [
    about,
    delayed,
    listSelection,
    listView,
    materialRemoved,
    pane,
    phase,
    retainedFailure,
    retainedPending,
    route,
    shownRead,
    shownRecent,
    shownRows,
    surface,
    visible,
  ])

  // A copy can become eligible while the loading region is still animating.
  useLayoutEffect(() => {
    if (!placeCopy || step?.kind !== 'ready') return
    const region = pane.current?.querySelector<HTMLElement>(stepMaterialRegion)
    if (!region || region.closest('[hidden]')) return
    library.acknowledgeStepDisplay(placeCopy, step)
  }, [library, pane, placeCopy, step])
}

function aboutReadDisplay(about: NonNullable<PanelState['selection']['about']>, state: PanelState) {
  const { courseView, aboutError, aboutPending, aboutWaiting, showAboutLoading } = state
  const recordUnreadable = aboutError === 'record-damaged' || aboutError === 'record-newer'
  return {
    header: courseView ?? about.header,
    summary: recordUnreadable ? null : (courseView ?? about.row),
    error: aboutError,
    waiting: aboutWaiting,
    showLoading: showAboutLoading,
    retrying: aboutPending,
  }
}

function readStatus(t: Translate, panel: PanelState) {
  if (panel.program) return null
  const { result, listPending, aboutPending, showAboutLoading, showLoading } = panel
  const initialListPending = listPending && result.kind === 'loading' && !result.previous
  if (!initialListPending && !aboutPending) return null
  if (showAboutLoading) {
    return <ReadStatus take={panel.aboutAnnouncement} message={t('libraryAboutLoading')} />
  }
  if (initialListPending && showLoading) {
    return (
      <ReadStatus take={panel.listAnnouncement} message={listWaitMessage(t, panel.readIntent)} />
    )
  }
  return <ReadStatus message="" />
}

function regionalRead(shape: 'program' | 'material', message: string, take?: () => boolean) {
  return (
    <>
      <ReadStatus take={take} message={message} />
      {take !== undefined && <ReadSkeleton message={message} shape={shape} />}
    </>
  )
}

function CourseGoneNotice({ notice, t }: { notice: PanelState['goneNotice']; t: Translate }) {
  if (notice === null) return null
  return (
    <p role="status">
      {t(notice === 'deleting' ? 'libraryCourseDeleting' : 'libraryCourseNotFound')}
    </p>
  )
}

function renderProgramNotice(t: Translate, { program, programNotice }: PanelState) {
  if (!programNotice) return null
  const message =
    programNotice === 'awaiting-diagnostic' && program
      ? courseDiagnosticInstruction(t, program.course.title)
      : t(programNoticeCopy[programNotice])
  return <p role="alert">{message}</p>
}

function outlineFailure({ result, refreshFailure }: NonNullable<PanelState['program']>) {
  switch (result.kind) {
    case 'failed':
    case 'retryable':
    case 'unreadable':
      return result.kind
    default:
      return refreshFailure?.kind
  }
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
  function pagerFor(page: CourseListPage, hasRows: boolean) {
    // With no rows, the slot alone determines whether to keep the My Learning heading.
    if (!hasRows && !coursePaging(page)) return null
    return (
      <LibraryPager
        t={t}
        page={page}
        onPage={(offset) => {
          library.setOffset(offset)
        }}
      />
    )
  }
  return function Panel({ visible }: { visible: boolean }) {
    // Re-render when the active language changes.
    useSyncExternalStore(subscribe, snapshot)
    const wasVisible = useRef(visible)
    useLayoutEffect(() => {
      if (wasVisible.current && !visible) library.flushDraft()
      wasVisible.current = visible
    }, [visible])
    const panel = useCourseList(library, visible)
    const {
      selection,
      result,
      readIntent,
      effectiveQuery,
      showLoading,
      listPage,
      libraryEmpty,
      rowItems,
      recentItems,
      returnedAbout,
      goneNotice,
      program,
      outline,
      step,
      study,
      studyBusy,
      stepRetrying,
      primaryCopy,
      primaryMaterialCopy,
      programAnnouncement,
      stepAnnouncement,
      setMaterialVisible,
    } = panel
    const { view, search, searchDraft, about } = selection
    const aboutRow = about?.row
    const location = panelLocation(panel)
    const { route, programKey, surface, libraryKey } = location
    const { pane, rememberScroll } = usePanelScroll(route, surface, libraryKey, programKey)
    const [studyPane, setStudyPane] = useState<HTMLElement | null>(null)
    const attachPane = useCallback(
      (element: HTMLElement | null) => {
        pane.current = element
        setStudyPane(element)
      },
      [pane],
    )
    const source = useRef<{
      row: RowAnchor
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
      // The window confirms a return, but only the copy handling Back can request focus.
      const element = pane.current
      if (returnedAbout === entry.about && element) restoreRow(element, entry.row)
    }, [aboutRow, pane, returnedAbout, visible])
    const notice = renderProgramNotice(t, panel)
    const focusRoute = useRef<{
      route: string
      rowId?: string | undefined
      requireVisibleHeading?: true
    }>(undefined)
    const programOpener = useRef<{ route: string; row: RowAnchor }>(undefined)
    useLayoutEffect(() => {
      const opener = programOpener.current
      if (!opener) return
      const element = pane.current
      if (route === opener.route && element) restoreRow(element, opener.row)
      if (opener.route !== programKey || route === programKey) programOpener.current = undefined
    }, [pane, programKey, route])
    useLayoutEffect(() => {
      const requested = focusRoute.current
      focusRoute.current = undefined
      if (visible && requested?.route === route) {
        focusArrival(pane.current, requested.rowId, requested.requireVisibleHeading)
      }
    }, [pane, route, surface, visible])
    usePanelArrival({ pane, location, panel, visible, library })
    function focusHeading() {
      return focusArrival(pane.current)
    }
    function retryMaterial(): void {
      const focusedHeading = focusHeading()
      library.retryStep((settled) => {
        if (pane.current?.ownerDocument.activeElement === focusedHeading) {
          focusRoute.current = { route: headingRoute({ program, selection, step: settled }) }
        }
      })
    }
    function continueFrom(item: Parameters<LibraryWindow['continueCourse']>[0]): void {
      const origin = pane.current
      rememberScroll(origin)
      library.continueCourse(item, (destination) => {
        if (destination === 'program') {
          focusRoute.current = { route: `course:${item.courseId}` }
          return
        }
        // Do not steal focus if the learner left the pending heading or changed panel copy.
        if (!origin || pane.current !== origin) return
        if (origin.ownerDocument.activeElement === origin.querySelector('h2')) {
          focusRoute.current =
            destination === 'library'
              ? { route: 'library', requireVisibleHeading: true }
              : { route: lessonRoute(item.courseId, destination.lessonId) }
        }
      })
    }
    function focusProgramOnReturn(courseId: string) {
      const destination = `course:${courseId}`
      const opener = programOpener.current
      const rowId = opener?.route === destination ? opener.row.id : undefined
      focusRoute.current = { route: destination, rowId }
    }
    function returnToLearning(): void {
      focusRoute.current = { route: 'library' }
      library.returnToLearning()
    }
    function rememberProgramOrigin(origin: HTMLElement | null, lessonId: string) {
      const row = origin && route === programKey && findRow(origin, lessonId)
      if (origin && pane.current === origin && row) {
        rememberScroll(origin)
        programOpener.current = { route, row: { id: lessonId, offset: rowOffset(origin, row) } }
      }
    }
    /**
     * Capture the row at accepted departure; a delayed refusal does not inherit stale focus.
     * @param moduleId - Module to use when resolving the lesson.
     * @param lessonId - Stable identity of the selected lesson row.
     * @param onDiagnostic - Show refusal copy and use the supplied focus check on commit.
     */
    function chooseLesson(
      moduleId: string,
      lessonId: string,
      onDiagnostic?: (canFocus: () => boolean) => void,
    ): void {
      const origin = pane.current
      const active = origin?.ownerDocument.activeElement
      library.selectLesson(moduleId, lessonId, (outcome) => {
        if (outcome === 'diagnostic-required') {
          onDiagnostic?.(
            () =>
              origin?.ownerDocument.activeElement === active &&
              origin?.contains(origin.ownerDocument.activeElement) === true,
          )
          return
        }
        rememberProgramOrigin(origin, lessonId)
        const next = lessonRoute(selection.courseId, lessonId)
        const destinationIsNew = headingRoute(library.getSnapshot()) !== next
        if (origin && origin.ownerDocument.activeElement === active && destinationIsNew) {
          focusRoute.current = { route: next }
        }
      })
    }
    function returnFromAbout() {
      const entry = source.current
      const rowId = entry && entry.about === aboutRow ? entry.row.id : undefined
      if (rowId !== undefined || back.current === pane.current?.ownerDocument.activeElement) {
        focusRoute.current = { route: 'library', rowId, requireVisibleHeading: true }
      }
      library.returnToLibrary()
    }
    function studyControls() {
      if (study === undefined || studyPane === null) return
      return {
        panel: studyPane,
        state: study,
        primary: primaryMaterialCopy,
        mark: (origin: HTMLButtonElement) => {
          void library.markStep(step, origin)
        },
        dismissFailure: () => {
          library.dismissStudyFailure()
        },
        dismissStatus: () => library.dismissStudyStatus(),
        recheck: () => {
          library.recheckStudy()
        },
      }
    }
    /**
     * Keep a ready lesson frame during outline refresh; material has its own pending state.
     * An already-rendered destination can take focus immediately; otherwise hand focus to its render.
     * @param program - The selected course route, even when its outline is not readable.
     * @param step - The addressed material state, independent of outline readiness.
     * @param heading - The confirmed lesson heading from outline or material.
     * @returns The selected course surface for this panel copy, if any.
     */
    function readingPane(
      program: NonNullable<PanelState['program']>,
      step: PanelState['step'],
      heading: Parameters<typeof LessonFrame>[0]['heading'],
    ) {
      const { target, result: read, pending } = program
      const outlineProgram = read.kind === 'ready' ? read.program : undefined
      const courseTitle = outlineProgram?.title ?? program.course.title
      return (
        <LessonFrame
          t={t}
          program={outlineProgram}
          courseTitle={courseTitle}
          heading={heading}
          stepId={step?.address.stepId ?? target?.stepId}
          target={target}
          outline={outline}
          outlineRead={outlineFailure(program)}
          onOutlinePaint={visible ? acknowledgeRegion : undefined}
          pending={pending}
          notice={notice}
          onMaterialVisibility={setMaterialVisible}
          material={(materialVisible) =>
            step && renderMaterial(step, courseTitle, target, materialVisible)
          }
          onOutline={(layout, open) => {
            const current = library.getSnapshot()
            if (visible && current.program === program && current.step === step)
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
    /**
     * @param step - The addressed material state from which controls get their course identity.
     * @param courseTitle - Known title for existing material refusal copy.
     * @param target - The outline's current or removed step, if it has located one.
     * @param materialVisible - Whether this copy may announce a loading transition.
     * @returns The same addressed material and controls in either inherited frame.
     */
    function renderMaterial(
      step: NonNullable<PanelState['step']>,
      courseTitle: string,
      target: NonNullable<PanelState['program']>['target'],
      materialVisible: boolean,
    ) {
      const { courseId } = step.address
      return (
        <StepMaterial
          t={t}
          step={step}
          draft={panel.draft}
          choiceDraft={panel.choiceDraft}
          choiceSubmission={panel.choiceSubmission}
          choiceStatusPanel={primaryMaterialCopy ? studyPane : null}
          draftVisible={visible && materialVisible}
          readPreviousCondition={library.readPreviousCondition}
          study={studyControls()}
          studyBusy={studyBusy}
          getSource={visible ? getSource : undefined}
          sourceRecovery={{
            returnToLibrary: returnToLearning,
            rereadStep: () => {
              library.rereadStep(step)
            },
          }}
          removedFromProgram={target?.removed === true && target.stepId === step.address.stepId}
          courseTitle={courseTitle}
          loading={
            step.kind === 'loading' && materialVisible
              ? regionalRead(
                  'material',
                  t('lessonMaterialLoading'),
                  primaryMaterialCopy ? stepAnnouncement : undefined,
                )
              : null
          }
          retrying={stepRetrying}
          onFocusHeading={visible ? focusHeading : undefined}
          onRetry={retryMaterial}
          onProgram={() => {
            focusProgramOnReturn(courseId)
            library.returnToProgram()
          }}
          onNext={() => {
            const origin = pane.current
            const active = origin?.ownerDocument.activeElement
            library.nextStep((lessonId) => {
              if (!origin || origin.ownerDocument.activeElement !== active) return
              if (lessonId === null) {
                focusProgramOnReturn(courseId)
                return
              }
              focusRoute.current = { route: lessonRoute(courseId, lessonId) }
            })
          }}
          onReplace={() => {
            focusHeading()
            library.replaceStep()
          }}
        />
      )
    }
    /** @returns The existing standalone program or addressed reading frame for the selection. */
    function coursePane() {
      if (!program) return null
      const { pending, result: read } = program
      // An addressed material failure without a confirmed lesson stays in the existing course shell.
      const heading = program.target?.lesson ?? retainedStep(step)?.view.lesson
      if (heading) return readingPane(program, step, heading)
      return (
        <>
          {notice}
          <ProgramPage
            t={t}
            route={program}
            material={
              step ? (
                <>
                  <style>{lessonStyles}</style>
                  {renderMaterial(step, program.course.title, null, visible)}
                </>
              ) : undefined
            }
            bookIcon={<LibraryBookIcon />}
            loading={
              pending && read.kind !== 'ready'
                ? regionalRead(
                    'program',
                    t('programLoading'),
                    primaryCopy ? programAnnouncement : undefined,
                  )
                : null
            }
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
     * Forward only vetted metrics and set destination focus before opening the program.
     * @returns The selected About surface, if any.
     */
    function aboutPane() {
      if (!about) return null
      const read = aboutReadDisplay(about, panel)
      const { courseId, title } = read.header
      const metrics = read.summary?.metrics
      const item = panel.courseView ?? about.row
      function openProgram() {
        focusRoute.current = { route: `course:${courseId}` }
        library.openProgram({ courseId, title, metrics })
      }
      return (
        <AboutPage
          {...read}
          t={t}
          back={back}
          onBack={returnFromAbout}
          onRetry={() => {
            library.retryAbout()
          }}
          onProgram={library.hasProgram ? openProgram : undefined}
          onContinue={
            library.hasContinue && item && read.summary
              ? () => {
                  continueFrom(item)
                }
              : undefined
          }
        />
      )
    }
    const preferenceStatus = () => {
      if (primaryCopy && panel.preferenceSaveFailed)
        return <p role="status">{t('libraryPreferenceSaveFailed')}</p>
    }
    return (
      <section
        ref={attachPane}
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
        <style>{panelMotionStyles}</style>
        {readStatus(t, panel)}
        {preferenceStatus()}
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
                total={listPage?.total}
                search={searchDraft ?? search}
                onSearchChange={(query) => {
                  library.queueSearch(query)
                }}
                onSearch={(query) => {
                  library.setSearch(query)
                }}
              />
              {notice}
              <CourseGoneNotice notice={goneNotice} t={t} />
              <div
                data-dsh-learn-list={result.kind}
                data-dsh-learn-list-unsettled={listPage === undefined}
              >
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
                  {listPage && (
                    <CourseItems
                      t={t}
                      items={rowItems}
                      unreadable={listPage.unreadable}
                      onContinue={library.hasContinue ? continueFrom : undefined}
                      onOpenAbout={(item, button, rowId) => {
                        const element = pane.current
                        rememberScroll(element)
                        const entry = element && {
                          row: { id: rowId, offset: rowOffset(element, button) },
                          about: item,
                          focusOnOpen: true,
                        }
                        if (entry && library.openAbout(item)) source.current = entry
                      }}
                      {...(view === learningView ? { recentItems: recentItems ?? [] } : {})}
                      beforeRows={pagerFor(listPage, rowItems.length > 0)}
                    />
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
