import type { CourseListPage, ListCoursesRequest } from 'dsh-learn/types'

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

type Snapshot = {
  readonly selection: Selection
  readonly program: ProgramRoute | null
  readonly programNotice?: ProgramNotice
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

interface PendingRead {
  abort: AbortController
  revision: number
  interrupted: boolean
  emptySection?: CourseListPage
}

function isEmpty(page: CourseListPage): boolean {
  return page.total === 0 && page.unreadable.length === 0
}

function listResult(result: Snapshot['result']): ListResult {
  return result.kind === 'watch-failed' ? result.previous : result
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
  #opened = false
  #pageVisible: boolean
  #dirty = true
  #revision = 0
  #pending: PendingRead | undefined
  #possibleCarrierFailure = false
  #recentDirty = true
  #recentRead: AbortController | undefined
  #programRead: AbortController | undefined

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
      outline: { ...this.#snapshot.outline, overlay: false },
      selection: { ...this.#snapshot.selection, courseId },
    })
  }

  /** @param course - Known summary of the selected library course. */
  openProgram(course: CourseSummary): void {
    const { courseId, title, metrics } = course
    this.#startProgram(courseId, { title, metrics })
  }

  returnToLearning(): void {
    this.setCourse(null)
    this.setView(learningView)
  }

  retryProgram(): void {
    const { program, selection } = this.#snapshot
    if (program?.result.kind === 'retryable' && selection.courseId !== null) {
      this.#startProgram(selection.courseId, program.course)
    }
  }

  /**
   * @param moduleId - Stable module identity.
   * @param lessonId - Stable lesson identity; never a displayed ordinal.
   * @returns A diagnostic refusal for the initiating copy to explain.
   */
  selectLesson(moduleId: string, lessonId: string): 'diagnostic-required' | undefined {
    const { program: route, outline } = this.#snapshot
    if (route?.result.kind !== 'ready') return undefined
    const module = route.result.program.modules.find((entry) => entry.moduleId === moduleId)
    if (module?.readiness !== 'prepared') return undefined
    const lesson = module.lessons.find((entry) => entry.lessonId === lessonId)
    if (!lesson) return undefined
    if (route.result.program.awaitingDiagnostic) return 'diagnostic-required'
    const first = lesson.steps[0]
    if (!first) return undefined
    this.#publish({
      program: {
        ...route,
        target: { moduleId, lesson, stepId: first.stepId },
      },
      outline: { ...outline, overlay: false },
    })
    return undefined
  }

  /** @param stepId - A marker of the lesson held in the current reading frame. */
  selectStep(stepId: string): void {
    const route = this.#snapshot.program
    if (!route?.target) return
    const { target } = route
    if (!target.lesson.steps.some((step) => step.stepId === stepId)) return
    this.#publish({ program: { ...route, target: { ...target, stepId } } })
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
    const { result } = this.#snapshot
    if (result.kind === 'fatal') return
    switch (notice.kind) {
      case 'waiting':
        this.#waitForOpening()
        break
      case 'failed':
        this.#opened = false
        if (this.#pending) this.#dirty = true
        this.#cancelRead()
        this.#cancelRecent()
        this.#publish({ result: { kind: 'watch-failed', previous: listResult(result) } })
        break
      case 'opened':
        this.#opened = true
        if (result.kind === 'watch-failed') this.#publish({ result: result.previous })
        if (notice.resumed) this.#readIfVisible()
        else {
          this.#cancelRead()
          this.#invalidateContents()
        }
        break
      case 'invalidated':
        if (notice.removed !== undefined) this.#forgetRemovedCourse(notice.removed)
        this.#invalidateContents()
    }
  }

  dispose(): void {
    this.#opened = false
    this.#cancelRead()
    this.#cancelRecent()
    this.#cancelProgramRead()
    this.#document.removeEventListener('visibilitychange', this.#updatePageVisibility)
    this.#listeners.clear()
    this.#visibleCopies.clear()
  }

  #waitForOpening(): void {
    this.#opened = false
    if (this.#pending) this.#pending.interrupted = true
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

  #forgetRemovedCourse(courseId: string): void {
    const { program, selection, recentItems } = this.#snapshot
    const remaining = recentItems?.filter((item) => item.courseId !== courseId)
    // The existing library cleanup does not yet close or refresh an open program.
    const forgetSelection = program === null && selection.courseId === courseId
    if (!forgetSelection && remaining?.length === recentItems?.length) return
    this.#publish({
      selection: forgetSelection ? { ...selection, courseId: null } : selection,
      recentItems: remaining,
    })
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
    this.#programRead?.abort()
    this.#programRead = undefined
  }

  #startProgram(courseId: string, course: ProgramRoute['course']): void {
    this.#cancelProgramRead()
    const abort = new AbortController()
    this.#programRead = abort
    this.#publish({
      selection: { ...this.#snapshot.selection, courseId },
      program: { course, result: { kind: 'loading' }, target: null },
    })
    void this.#loadProgram(courseId, abort)
  }

  async #loadProgram(courseId: string, abort: AbortController): Promise<void> {
    const result = await loadProgram(this.#getProgram, { courseId }, abort.signal)
    const { program } = this.#snapshot
    if (this.#programRead !== abort || program === null) return
    this.#programRead = undefined
    this.#publish({ program: { ...program, result } })
  }

  #readIfVisible(): void {
    if (
      !this.#opened ||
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
      const carrierPossible = outcome.kind === 'carrier-possible'
      // The unary reply and the native waiting notice can arrive in either order.
      if (carrierPossible && pending.interrupted) this.#dirty = true
      this.#possibleCarrierFailure = carrierPossible && !pending.interrupted
      const result = carrierPossible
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
