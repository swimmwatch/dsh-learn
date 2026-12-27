import type { CourseListPage, ListCoursesRequest, ProgramView } from 'dsh-learn/types'

import { courseSearch } from '../../shared/course-search.ts'
import { exceedsRequestByteLimit } from '../../shared/input-limits.ts'
import type { LibraryRemote, ProgramRemote } from '../host-types.ts'
import {
  type CourseSummary,
  loadProgram,
  type ProgramNotice,
  type ProgramRoute,
} from '../reading/index.ts'
import type { ChangeNotice } from '../watch-changes.ts'
import { loadCourseList, type LoadResult, type ReadOutcome } from './api.ts'
import { coursePageNumber } from './course-paging.ts'
import { learningView, type LibraryView, viewDefinitions } from './view-definitions.ts'

const RECENT_REQUEST = {
  section: viewDefinitions[learningView].section,
  hasActivity: true,
  sort: '-lastActivityAt',
  limit: 2,
} as const satisfies ListCoursesRequest

interface Selection {
  readonly view: LibraryView
  readonly search: string
  readonly offset: number
  readonly courseId: string | null
}

type ReadIntent = { readonly kind: 'initial' } | { readonly kind: 'page'; readonly page: number }
type ListResult = LoadResult | { readonly kind: 'loading' }
type ReadyProgramRoute = ProgramRoute & {
  readonly result: Extract<ProgramRoute['result'], { kind: 'ready' }>
}
type ProgramIntent = (route: ReadyProgramRoute) => void

type Snapshot = {
  readonly selection: Selection
  readonly program: ProgramRoute | null
  readonly programNotice?: ProgramNotice | undefined
  readonly outline: { readonly beside: boolean; readonly overlay: boolean }
  readonly result: ListResult | { readonly kind: 'watch-failed'; readonly previous: ListResult }
  readonly effectiveQuery: string
  readonly readIntent: ReadIntent
  readonly loadingCopy: object | undefined
  readonly libraryEmpty: boolean
  readonly recentItems: readonly CourseListPage['items'][number][] | undefined
}

function listRequest({ view, search, offset }: Selection): ListCoursesRequest {
  const { section, searchable } = viewDefinitions[view]
  return {
    offset,
    ...(section === undefined ? {} : { section }),
    ...(searchable && search !== '' ? { search } : {}),
  }
}

function displayQuery(request: ListCoursesRequest): string {
  return request.search?.trim() ?? ''
}

function describeRead(kind: ReadIntent['kind'], offset: number, limit?: number): ReadIntent {
  return kind === 'initial' ? { kind } : { kind, page: coursePageNumber(offset, limit) }
}

function equalRequests(left: ListCoursesRequest, right: ListCoursesRequest): boolean {
  if (left.offset !== right.offset || left.section !== right.section) return false
  if (left.search === right.search) return true
  const current = courseSearch(left.search)
  const next = courseSearch(right.search)
  return (
    current.kind === 'query' &&
    next.kind === 'query' &&
    current.value === next.value &&
    !exceedsRequestByteLimit(left) &&
    !exceedsRequestByteLimit(right)
  )
}

interface CarrierRead {
  abort: AbortController
  interrupted: boolean
}

interface PendingRead extends CarrierRead {
  revision: number
  emptySection?: CourseListPage
}

type CarrierRecovery = 'possible' | 'retry' | undefined

function correlateCarrierFailure(kind: string, read: CarrierRead): CarrierRecovery {
  // The unary reply and the native waiting notice can arrive in either order.
  if (kind === 'carrier-possible') return read.interrupted ? 'retry' : 'possible'
}

function isEmpty(page: CourseListPage): boolean {
  return page.total === 0 && page.unreadable.length === 0
}

function listResult(result: Snapshot['result']): ListResult {
  return result.kind === 'watch-failed' ? result.previous : result
}

function isReadyProgram(route: ProgramRoute | null): route is ReadyProgramRoute {
  return route?.result.kind === 'ready'
}

function locateStep(program: ProgramView, stepId: string): ProgramRoute['target'] {
  for (const module of program.modules) {
    const lesson = module.lessons.find((entry) =>
      entry.steps.some((step) => step.stepId === stepId),
    )
    if (lesson) return { moduleId: module.moduleId, lesson, stepId }
  }
  return null
}

function locateLessonStart(
  program: ProgramView,
  moduleId: string,
  lessonId: string,
): ProgramRoute['target'] {
  const module = program.modules.find((entry) => entry.moduleId === moduleId)
  if (module?.readiness !== 'prepared') return null
  const lesson = module.lessons.find((entry) => entry.lessonId === lessonId)
  const first = lesson?.steps[0]
  return lesson && first ? { moduleId, lesson, stepId: first.stepId } : null
}

/** Window-local selection and read lifetime, shared by every mounted copy. */
export class LibraryWindow {
  readonly #listeners = new Set<() => void>()
  readonly #visibleCopies = new Set<object>()
  #snapshot: Snapshot = {
    selection: { view: learningView, search: '', offset: 0, courseId: null },
    program: null,
    outline: { beside: true, overlay: false },
    result: { kind: 'loading' },
    effectiveQuery: '',
    readIntent: { kind: 'initial' },
    loadingCopy: undefined,
    libraryEmpty: false,
    recentItems: undefined,
  }
  #watchState: 'closed' | 'waiting' | 'opened' = 'closed'
  #pageVisible: boolean
  #dirty = true
  #revision = 0
  #pending: PendingRead | undefined
  #possibleCarrierFailure = false
  #recentDirty = true
  #recentRead: AbortController | undefined
  #programRead: CarrierRead | undefined
  #programRecovery: CarrierRecovery
  #programIntent: ProgramIntent | undefined

  constructor(
    listCourses: LibraryRemote['listCourses'],
    page: Document,
    getProgram: ProgramRemote['getProgram'],
  ) {
    this.#read = listCourses
    this.#getProgram = getProgram
    this.#document = page
    this.#pageVisible = !page.hidden
    page.addEventListener('visibilitychange', this.#updatePageVisibility)
  }

  readonly #read: LibraryRemote['listCourses']
  readonly #getProgram: ProgramRemote['getProgram']
  readonly #document: Document

  readonly getSnapshot = (): Snapshot => this.#snapshot

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  /**
   * @param copy - The identity of a currently visible tab copy.
   * @returns A cleanup for this copy only.
   */
  attachCopy(copy: object): () => void {
    this.#visibleCopies.add(copy)
    this.#updateLoadingCopy()
    this.#readIfVisible()
    return () => {
      this.#visibleCopies.delete(copy)
      this.#updateLoadingCopy()
    }
  }

  /** @param view - Library view intent. */
  setView(view: LibraryView): void {
    if (view !== this.#snapshot.selection.view) this.#select({ view, offset: 0 }, 'view')
  }

  /** @param search - Submitted title query. */
  setSearch(search: string): void {
    if (search !== this.#snapshot.selection.search) this.#select({ search }, 'search')
  }

  /** @param offset - Requested page offset. */
  setOffset(offset: number): void {
    this.#select({ offset }, 'page')
  }

  /** @param courseId - Selected course, independently of the active conversation. */
  setCourse(courseId: string | null): void {
    if (this.#snapshot.selection.courseId === courseId) return
    this.#cancelProgramRead()
    this.#publish({
      program: null,
      programNotice: undefined,
      outline: { ...this.#snapshot.outline, overlay: false },
      selection: { ...this.#snapshot.selection, courseId },
    })
  }

  /** @param course - Known summary of the selected library course. */
  openProgram(course: CourseSummary): void {
    const { courseId, title, metrics } = course
    this.#programIntent = undefined
    this.#startProgram(courseId, {
      selection: { ...this.#snapshot.selection, courseId },
      outline: { ...this.#snapshot.outline, overlay: false },
      program: {
        course: { title, metrics },
        result: { kind: 'loading' },
        target: null,
        pending: true,
      },
      programNotice: undefined,
    })
  }

  returnToLearning(): void {
    this.setCourse(null)
    this.setView(learningView)
  }

  retryProgram(): void {
    const { program, selection } = this.#snapshot
    if (!program || program.pending) return
    if (program.result.kind === 'retryable' || program.outlineRead === 'retryable') {
      this.#refreshProgram(selection.courseId)
    }
  }

  /**
   * @param moduleId - Stable module identity.
   * @param lessonId - Stable lesson identity; never a displayed ordinal.
   * @param onOutcome - Only the initiating copy handles focus or a diagnostic refusal.
   */
  selectLesson(
    moduleId: string,
    lessonId: string,
    onOutcome?: (outcome: 'selected' | 'diagnostic-required') => void,
  ): void {
    const route = this.#snapshot.program
    if (!isReadyProgram(route)) return
    let verify = false
    if (route.outlineRead !== undefined) {
      const desired = locateLessonStart(route.result.program, moduleId, lessonId)
      verify = desired?.stepId !== route.target?.stepId
    }
    this.#navigateProgram(route, verify, (current) => {
      const { program } = current.result
      const target = locateLessonStart(program, moduleId, lessonId)
      if (!target) {
        this.#reportUnavailableTarget(!verify)
        return
      }
      if (program.awaitingDiagnostic) {
        onOutcome?.('diagnostic-required')
        return
      }
      onOutcome?.('selected')
      this.#publish({
        program: { ...current, target },
        outline: { ...this.#snapshot.outline, overlay: false },
        programNotice: undefined,
      })
    })
  }

  /** @param stepId - A marker of the lesson held in the current reading frame. */
  selectStep(stepId: string): void {
    const route = this.#snapshot.program
    if (!isReadyProgram(route) || route.target === null) return
    const verify = route.outlineRead !== undefined && stepId !== route.target.stepId
    this.#navigateProgram(route, verify, (current) => {
      const target = locateStep(current.result.program, stepId)
      if (target?.lesson.lessonId !== current.target?.lesson.lessonId) {
        this.#reportUnavailableTarget(!verify)
        return
      }
      this.#publish({ program: { ...current, target }, programNotice: undefined })
    })
  }

  /**
   * @param layout - Beside-step preference or transient overlay, never persisted.
   * @param open - Whether to show this form of the outline.
   */
  setOutlineOpen(layout: 'beside' | 'overlay', open: boolean): void {
    this.#publish({ outline: { ...this.#snapshot.outline, [layout]: open } })
  }

  retry(): void {
    if (this.#snapshot.result.kind === 'failed') this.#invalidate()
  }

  /** @param notice - Result of handling a change frame or a stream lifecycle transition. */
  readonly onChange = (notice: ChangeNotice): void => {
    switch (notice.kind) {
      case 'invalidated':
        this.#onInvalidated(notice)
        break
      case 'program-invalidated':
        this.#refreshProgram(notice.courseId)
        break
      default:
        this.#onWatchLifecycle(notice)
    }
  }

  #onWatchLifecycle(
    notice: Extract<ChangeNotice, { kind: 'waiting' | 'failed' | 'opened' }>,
  ): void {
    const { result } = this.#snapshot
    if (notice.kind === 'opened') {
      this.#watchState = 'opened'
      if (result.kind !== 'fatal') {
        if (result.kind === 'watch-failed') this.#publish({ result: result.previous })
        if (notice.resumed) this.#readIfVisible()
        else {
          this.#cancelRead()
          this.#invalidateContents()
        }
      }
      if (notice.resumed) this.#recoverProgram()
      else this.#refreshProgram(this.#snapshot.selection.courseId)
      return
    }
    if (notice.kind === 'waiting') {
      this.#waitForOpening()
      return
    }
    this.#watchState = 'closed'
    if (result.kind === 'fatal') return
    if (this.#pending) this.#dirty = true
    this.#cancelRead()
    this.#cancelRecent()
    this.#publish({ result: { kind: 'watch-failed', previous: listResult(result) } })
  }

  dispose(): void {
    this.#watchState = 'closed'
    this.#cancelRead()
    this.#cancelRecent()
    this.#cancelProgramRead()
    this.#document.removeEventListener('visibilitychange', this.#updatePageVisibility)
    this.#listeners.clear()
    this.#visibleCopies.clear()
  }

  #waitForOpening(): void {
    this.#watchState = 'waiting'
    if (this.#pending) this.#pending.interrupted = true
    if (this.#programRead) this.#programRead.interrupted = true
    if (this.#programRecovery === 'possible') this.#programRecovery = 'retry'
    if (this.#possibleCarrierFailure) {
      this.#dirty = true
      this.#possibleCarrierFailure = false
    }
  }

  readonly #updatePageVisibility = (): void => {
    this.#pageVisible = !this.#document.hidden
    this.#updateLoadingCopy()
    this.#readIfVisible()
  }

  #updateLoadingCopy(): void {
    const loadingCopy = this.#pageVisible ? this.#visibleCopies.values().next().value : undefined
    if (this.#snapshot.loadingCopy !== loadingCopy) this.#publish({ loadingCopy })
  }

  #select(patch: Partial<Selection>, intent: 'view' | 'search' | 'page'): void {
    const current = this.#snapshot.selection
    const selection = { ...current, ...patch }
    const request = listRequest(selection)
    const effectiveQuery = displayQuery(request)
    const displayed = this.#snapshot.result
    const result = listResult(displayed)
    const { kind } = result
    if (selection.view !== learningView) this.#cancelRecent()
    let keepRead = kind === 'fatal'
    if (!keepRead) {
      const previousRequest = listRequest(current)
      keepRead = equalRequests(previousRequest, request)
    }
    if (keepRead) {
      const readIntent =
        intent === 'view' ? ({ kind: 'initial' } as const) : this.#snapshot.readIntent
      this.#publish({ selection, effectiveQuery, readIntent })
      this.#readIfVisible()
      return
    }
    this.#cancelRead()
    const loading = { kind: 'loading' } as const
    this.#publish({
      selection: intent === 'search' ? { ...selection, offset: 0 } : selection,
      effectiveQuery,
      readIntent: describeRead(
        intent === 'page' ? 'page' : 'initial',
        selection.offset,
        kind === 'ready' ? result.page.limit : undefined,
      ),
      result: displayed.kind === 'watch-failed' ? { ...displayed, previous: loading } : loading,
    })
    this.#invalidate()
  }

  #invalidate(): void {
    this.#dirty = true
    this.#revision++
    this.#readIfVisible()
  }

  #invalidateContents(): void {
    this.#cancelRecent()
    this.#recentDirty = true
    this.#invalidate()
  }

  #onInvalidated(notice: Extract<ChangeNotice, { kind: 'invalidated' }>): void {
    if (notice.removed !== undefined) this.#forgetRemovedCourse(notice.removed, 'missing')
    if (notice.programCourseId !== undefined) this.#refreshProgram(notice.programCourseId)
    if (this.#snapshot.result.kind !== 'fatal') this.#invalidateContents()
  }

  #forgetRemovedCourse(courseId: string, notice: 'missing' | 'deleting'): void {
    const { program, selection, recentItems } = this.#snapshot
    const remaining = recentItems?.filter((item) => item.courseId !== courseId)
    if (selection.courseId === courseId) {
      this.#cancelProgramRead()
      this.#publish({
        selection: { ...selection, courseId: null },
        program: null,
        outline: { ...this.#snapshot.outline, overlay: false },
        programNotice: program === null ? this.#snapshot.programNotice : notice,
        recentItems: remaining,
      })
    } else if (remaining?.length !== recentItems?.length) this.#publish({ recentItems: remaining })
  }

  #cancelRead(): void {
    this.#pending?.abort.abort()
    this.#pending = undefined
  }

  #cancelRecent(): void {
    this.#recentRead?.abort()
    this.#recentRead = undefined
  }

  #cancelProgramRead(): void {
    this.#programRead?.abort.abort()
    this.#programRead = undefined
    this.#programRecovery = undefined
    this.#programIntent = undefined
  }

  #navigateProgram(route: ReadyProgramRoute, verify: boolean, run: ProgramIntent): void {
    const reading = this.#programRead !== undefined
    if (!reading && !verify) {
      run(route)
      return
    }
    // Validate the latest click against the next accepted tree, not the one still on screen.
    this.#programIntent = run
    if (!reading) this.#refreshProgram(this.#snapshot.selection.courseId)
  }

  #reportUnavailableTarget(refresh: boolean): void {
    this.#publish({ programNotice: 'target-unavailable' })
    if (refresh) this.#refreshProgram(this.#snapshot.selection.courseId)
  }

  #refreshProgram(courseId: string | null): void {
    const { program, selection } = this.#snapshot
    if (program === null || courseId === null || selection.courseId !== courseId) return
    this.#startProgram(courseId, { program: { ...program, pending: true } })
  }

  #recoverProgram(): void {
    if (this.#watchState === 'opened' && this.#programRecovery === 'retry') {
      this.#refreshProgram(this.#snapshot.selection.courseId)
    }
  }

  #startProgram(courseId: string, patch: Partial<Snapshot>): void {
    this.#programRead?.abort.abort()
    const read = { abort: new AbortController(), interrupted: this.#watchState === 'waiting' }
    this.#programRead = read
    this.#programRecovery = undefined
    this.#publish(patch)
    void this.#loadProgram(courseId, read)
  }

  async #loadProgram(courseId: string, read: CarrierRead): Promise<void> {
    const outcome = await loadProgram(this.#getProgram, { courseId }, read.abort.signal)
    const { program } = this.#snapshot
    if (this.#programRead !== read || program === null) return
    this.#programRead = undefined
    const intent = this.#programIntent
    this.#programIntent = undefined
    this.#programRecovery = correlateCarrierFailure(outcome.kind, read)
    const result = outcome.kind === 'carrier-possible' ? ({ kind: 'failed' } as const) : outcome
    if (result.kind === 'ready') {
      this.#acceptProgram(program, result.program, intent)
      return
    }
    const { result: previous, target } = program
    const { kind } = result
    if (kind === 'missing' || kind === 'deleting') {
      this.#forgetRemovedCourse(courseId, kind)
      this.#invalidateContents()
      return
    }
    if (previous.kind === 'ready' && target !== null) {
      this.#publish({ program: { ...program, pending: false, outlineRead: kind } })
    } else this.#publish({ program: { ...program, pending: false, result } })
    this.#recoverProgram()
  }

  #acceptProgram(
    route: ProgramRoute,
    program: ProgramView,
    intent: ProgramIntent | undefined,
  ): void {
    const { acceptedChangeNumber, target } = route
    if (acceptedChangeNumber !== undefined && program.changeNumber < acceptedChangeNumber) {
      this.#publish({ program: { ...route, pending: false } })
      return
    }
    const { title, metrics } = program
    const current = target === null ? null : locateStep(program, target.stepId)
    const accepted: ReadyProgramRoute = {
      course: { title, metrics },
      result: { kind: 'ready', program },
      pending: false,
      acceptedChangeNumber: program.changeNumber,
      target: current ?? target,
    }
    if (current === null && target !== null) {
      this.#publish({ program: accepted, programNotice: 'target-unavailable' })
    } else this.#publish({ program: accepted })
    // Consume before running: an unavailable click can trigger one confirming read, not a loop.
    intent?.(accepted)
  }

  #readIfVisible(): void {
    if (
      this.#watchState !== 'opened' ||
      this.#snapshot.loadingCopy === undefined ||
      this.#snapshot.result.kind === 'fatal'
    )
      return
    const pending = this.#pending
    if (pending?.emptySection !== undefined) {
      if (pending.revision === this.#revision) {
        const page = pending.emptySection
        delete pending.emptySection
        pending.interrupted = false
        void this.#classifySection(pending, page)
        return
      }
      this.#cancelRead()
    }
    if (this.#pending) return
    if (this.#dirty) this.#startRead()
    else this.#readRecentIfNeeded()
  }

  #readRecentIfNeeded(): void {
    if (
      this.#snapshot.selection.view === learningView &&
      this.#snapshot.result.kind === 'ready' &&
      this.#recentDirty &&
      this.#recentRead === undefined
    ) {
      void this.#loadRecent()
    }
  }

  async #loadRecent(): Promise<void> {
    const abort = new AbortController()
    this.#recentRead = abort
    const result = await loadCourseList(this.#read, RECENT_REQUEST, abort.signal)
    if (this.#recentRead !== abort) return
    this.#recentRead = undefined
    this.#recentDirty = false
    // The optional cards must not mask a successful main list.
    this.#publish({
      recentItems: result.kind === 'ready' ? result.page.items.slice(0, RECENT_REQUEST.limit) : [],
    })
  }

  #startRead(): void {
    const pending = { abort: new AbortController(), revision: this.#revision, interrupted: false }
    this.#pending = pending
    this.#dirty = false
    this.#possibleCarrierFailure = false
    if (this.#snapshot.result.kind === 'failed') this.#publish({ result: { kind: 'loading' } })
    void this.#performRead(listRequest(this.#snapshot.selection), pending)
  }

  async #performRead(request: ListCoursesRequest, pending: PendingRead): Promise<void> {
    const result = await loadCourseList(this.#read, request, pending.abort.signal)
    if (result.kind !== 'ready') {
      this.#finish(pending, result)
      return
    }
    const emptyWithoutSearch = isEmpty(result.page) && displayQuery(request) === ''
    if (emptyWithoutSearch && request.section !== undefined) {
      if (this.#pending !== pending || pending.revision !== this.#revision) {
        this.#finish(pending, result)
        return
      }
      pending.emptySection = result.page
      this.#readIfVisible()
      return
    }
    this.#finish(pending, result, emptyWithoutSearch)
  }

  async #classifySection(pending: PendingRead, page: CourseListPage): Promise<void> {
    const probe = await loadCourseList(this.#read, { limit: 1 }, pending.abort.signal)
    if (probe.kind === 'ready') {
      const sectionPage = { ...page, unreadable: probe.page.unreadable }
      this.#finish(pending, { kind: 'ready', page: sectionPage }, isEmpty(probe.page))
    } else this.#finish(pending, probe)
  }

  #finish(pending: PendingRead, outcome: ReadOutcome, libraryEmpty = false): void {
    if (this.#pending !== pending) return
    this.#pending = undefined
    if (pending.revision === this.#revision) {
      const recovery = correlateCarrierFailure(outcome.kind, pending)
      if (recovery === 'retry') this.#dirty = true
      this.#possibleCarrierFailure = recovery === 'possible'
      const result =
        outcome.kind === 'carrier-possible'
          ? ({ kind: 'failed', reason: 'unavailable' } as const)
          : outcome
      const { selection, readIntent } = this.#snapshot
      const offset = result.kind === 'ready' ? result.page.offset : selection.offset
      this.#publish({
        selection: { ...selection, offset },
        readIntent:
          result.kind === 'ready'
            ? describeRead(readIntent.kind, offset, result.page.limit)
            : readIntent,
        result,
        libraryEmpty,
      })
    }
    this.#readIfVisible()
  }

  #publish(patch: Partial<Snapshot>): void {
    this.#snapshot = { ...this.#snapshot, ...patch }
    this.#listeners.forEach((listener) => {
      listener()
    })
  }
}
