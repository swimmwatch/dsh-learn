import type { CourseListPage, CourseView, ListCoursesRequest } from 'dsh-learn/types'

import { courseSearch } from '../../shared/course-search.ts'
import { exceedsRequestByteLimit } from '../../shared/input-limits.ts'
import type { CourseHeader, LibraryRemote } from '../host-types.ts'
import type { ChangeNotice } from '../watch-changes.ts'
import {
  type AboutError,
  type CourseGoneReason,
  loadCourse,
  loadCourseList,
  type LoadResult,
  type ReadOutcome,
} from './api.ts'
import { coursePageNumber } from './course-paging.ts'
import { learningView, type LibraryView, viewDefinitions } from './view-definitions.ts'

export type { AboutError } from './api.ts'

const RECENT_REQUEST = {
  section: viewDefinitions[learningView].section,
  hasActivity: true,
  sort: '-lastActivityAt',
  limit: 2,
} as const satisfies ListCoursesRequest

type CourseItem = CourseListPage['items'][number]

interface AboutEntry {
  readonly header: CourseHeader
  readonly row: CourseItem | null
}

interface Selection {
  readonly view: LibraryView
  readonly search: string
  readonly offset: number
  readonly about: AboutEntry | null
}

type ReadIntent = { readonly kind: 'initial' } | { readonly kind: 'page'; readonly page: number }
type ListResult = LoadResult | { readonly kind: 'loading' }

type Snapshot = {
  readonly selection: Selection
  readonly result: ListResult | { readonly kind: 'watch-failed'; readonly previous: ListResult }
  readonly effectiveQuery: string
  readonly readIntent: ReadIntent
  readonly loadingCopy: object | undefined
  readonly libraryEmpty: boolean
  readonly rowItems: readonly CourseListPage['items'][number][]
  readonly recentItems: readonly CourseListPage['items'][number][] | undefined
  readonly returnedAbout: CourseItem | null
  readonly courseView: CourseView | null
  readonly aboutPending: boolean
  readonly aboutError: AboutError | null
  readonly goneNotice: CourseGoneReason | null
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

interface InterruptibleRead {
  abort: AbortController
  interrupted: boolean
}

interface PendingRead extends InterruptibleRead {
  revision: number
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
    selection: { view: learningView, search: '', offset: 0, about: null },
    result: { kind: 'loading' },
    effectiveQuery: '',
    readIntent: { kind: 'initial' },
    loadingCopy: undefined,
    libraryEmpty: false,
    rowItems: [],
    recentItems: undefined,
    returnedAbout: null,
    courseView: null,
    aboutPending: false,
    aboutError: null,
    goneNotice: null,
  }
  #opened = false
  #pageVisible: boolean
  #dirty = true
  #revision = 0
  #pending: PendingRead | undefined
  #possibleCarrierFailure = false
  #recentDirty = true
  #recentRead: AbortController | undefined
  #aboutDirty = false
  #aboutRead: InterruptibleRead | undefined
  #aboutCarrier: 'possible' | 'interrupted' | null = null

  constructor(
    { listCourses, getCourse }: Pick<LibraryRemote, 'listCourses' | 'getCourse'>,
    page: Document,
  ) {
    this.#read = listCourses
    this.#readCourse = getCourse
    this.#document = page
    this.#pageVisible = !page.hidden
    page.addEventListener('visibilitychange', this.#updatePageVisibility)
  }

  readonly #read: LibraryRemote['listCourses']
  readonly #readCourse: LibraryRemote['getCourse']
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

  /**
   * @param item - The course represented by the entry control.
   * @returns Whether the entry still belongs to the available rows or cards.
   */
  openAbout(item: CourseItem): boolean {
    const { rowItems, recentItems } = this.#snapshot
    if (!rowItems.includes(item) && !recentItems?.includes(item)) return false
    this.#selectAbout({ header: item, row: item })
    return true
  }

  /** @param header - A known course header when there is no originating row or card. */
  openCourseAbout(header: CourseHeader): void {
    this.#selectAbout({ header, row: null })
  }

  #selectAbout(about: AboutEntry): void {
    const { selection } = this.#snapshot
    const { courseId } = about.header
    if (selection.about?.header.courseId === courseId) {
      this.#publish({ selection: { ...selection, about }, returnedAbout: null })
      return
    }
    this.#cancelAbout()
    this.#publish({
      selection: { ...selection, about },
      returnedAbout: null,
      courseView: null,
      aboutPending: true,
      aboutError: null,
      goneNotice: null,
    })
    this.#invalidateAbout()
  }

  #invalidateAbout(): void {
    this.#aboutDirty = true
    this.#readAboutIfVisible()
  }

  #readAboutIfVisible(): void {
    const { loadingCopy, selection, aboutPending } = this.#snapshot
    if (!selection.about || loadingCopy === undefined || !this.#aboutDirty || this.#aboutRead)
      return
    if (this.#aboutCarrier === 'interrupted' && !this.#opened) return
    const { courseId } = selection.about.header
    const pending = { abort: new AbortController(), interrupted: false }
    this.#aboutRead = pending
    this.#aboutDirty = false
    this.#aboutCarrier = null
    if (!aboutPending) this.#publish({ aboutPending: true })
    void this.#loadAbout(courseId, pending)
  }

  async #loadAbout(courseId: string, pending: InterruptibleRead): Promise<void> {
    const result = await loadCourse(this.#readCourse, { courseId }, pending.abort.signal)
    if (this.#aboutRead !== pending) return
    this.#aboutRead = undefined
    // Withdrawal of the still-selected course is authoritative even after an invalidation.
    if (result.kind === 'gone') {
      this.#forgetRemovedCourse(courseId, result.reason)
      this.#invalidateContents()
      return
    }
    if (result.kind === 'carrier-possible' && pending.interrupted) {
      this.#interruptAbout()
      this.#readAboutIfVisible()
      return
    }
    // A confirmed change arrived after dispatch and may not be in this response.
    if (this.#aboutDirty) {
      this.#readAboutIfVisible()
      return
    }
    if (result.kind === 'carrier-possible') {
      this.#aboutCarrier = 'possible'
      this.#publish({ aboutPending: false, aboutError: 'unavailable' })
    } else if (result.kind === 'ready') {
      this.#acceptAboutView(courseId, result.course)
    } else this.#publish({ aboutPending: false, aboutError: result.reason })
  }

  #acceptAboutView(courseId: string, course: CourseView): void {
    const { courseView } = this.#snapshot
    if (course.courseId !== courseId) {
      this.#publish({ aboutPending: false, aboutError: 'unavailable' })
    } else if (courseView && course.changeNumber < courseView.changeNumber) {
      this.#publish({ aboutPending: false })
    } else this.#publish({ aboutPending: false, aboutError: null, courseView: course })
  }

  #cancelAbout(): void {
    this.#aboutRead?.abort.abort()
    this.#aboutRead = undefined
    this.#aboutDirty = false
    this.#aboutCarrier = null
  }

  returnToLibrary(): void {
    const { selection } = this.#snapshot
    if (!selection.about) return
    this.#cancelAbout()
    this.#publish({
      selection: { ...selection, about: null },
      returnedAbout: selection.about.row,
      courseView: null,
      aboutPending: false,
      aboutError: null,
    })
  }

  retryAbout(): void {
    const { selection, aboutError } = this.#snapshot
    if (!selection.about || aboutError !== 'retryable' || this.#aboutRead) return
    this.#invalidateAbout()
  }

  retry(): void {
    if (this.#snapshot.result.kind === 'failed') this.#invalidate()
  }

  #observeAbout(notice: Extract<ChangeNotice, { kind: 'invalidated' | 'preparation' }>): void {
    if (notice.kind === 'invalidated' && notice.removed !== undefined) {
      this.#forgetRemovedCourse(notice.removed)
      return
    }
    const courseId = this.#snapshot.selection.about?.header.courseId
    if (courseId !== undefined && notice.courseId === courseId) this.#invalidateAbout()
  }

  /** @param notice - Result of handling a change frame or a stream lifecycle transition. */
  readonly onChange = (notice: ChangeNotice): void => {
    switch (notice.kind) {
      case 'waiting':
        this.#waitForOpening()
        break
      case 'failed': {
        this.#opened = false
        const { result } = this.#snapshot
        if (result.kind === 'fatal') return
        if (this.#pending) this.#dirty = true
        this.#cancelRead()
        this.#cancelRecent()
        this.#publish({ result: { kind: 'watch-failed', previous: listResult(result) } })
        break
      }
      case 'opened':
        this.#acceptOpening(notice.resumed)
        break
      case 'invalidated':
        this.#observeAbout(notice)
        if (this.#snapshot.result.kind !== 'fatal') this.#invalidateContents()
        break
      case 'preparation':
        this.#observeAbout(notice)
    }
  }

  #acceptOpening(resumed: boolean): void {
    this.#opened = true
    if (resumed) this.#readAboutIfVisible()
    else if (this.#snapshot.selection.about) this.#invalidateAbout()
    const { result } = this.#snapshot
    if (result.kind === 'fatal') return
    if (result.kind === 'watch-failed') this.#publish({ result: result.previous })
    if (resumed) this.#readIfVisible()
    else {
      this.#cancelRead()
      this.#invalidateContents()
    }
  }

  dispose(): void {
    this.#opened = false
    this.#cancelRead()
    this.#cancelRecent()
    this.#cancelAbout()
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
    // The unary reply and waiting notice can arrive in either order.
    if (this.#aboutRead) this.#aboutRead.interrupted = true
    if (this.#aboutCarrier === 'possible') this.#interruptAbout()
  }

  #interruptAbout(): void {
    this.#aboutCarrier = 'interrupted'
    this.#aboutDirty = true
    this.#publish({ aboutPending: false, aboutError: 'retryable' })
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
      this.#publish({ selection, effectiveQuery, readIntent, goneNotice: null })
      this.#readIfVisible()
      return
    }
    this.#cancelRead()
    const loading = { kind: 'loading' } as const
    this.#publish({
      selection: intent === 'search' ? { ...selection, offset: 0 } : selection,
      effectiveQuery,
      goneNotice: null,
      readIntent: describeRead(
        intent === 'page' ? 'page' : 'initial',
        selection.offset,
        kind === 'ready' ? result.page.limit : undefined,
      ),
      result: displayed.kind === 'watch-failed' ? { ...displayed, previous: loading } : loading,
      rowItems: [],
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

  #forgetRemovedCourse(courseId: string, reason: CourseGoneReason = 'not-found'): void {
    const { selection, rowItems, recentItems, returnedAbout } = this.#snapshot
    const keep = (item: CourseItem) => item.courseId !== courseId
    const rows = rowItems.filter(keep)
    const cards = recentItems?.filter(keep)
    // Hide confirmed removals from the cached entries, leaving the server page and pager intact.
    if (selection.about?.header.courseId === courseId) {
      this.#cancelAbout()
      this.#publish({
        selection: { ...selection, about: null },
        courseView: null,
        aboutPending: false,
        aboutError: null,
        goneNotice: reason,
        returnedAbout: null,
        rowItems: rows,
        recentItems: cards,
      })
    } else {
      this.#publish({
        returnedAbout: returnedAbout?.courseId === courseId ? null : returnedAbout,
        rowItems: rows,
        recentItems: cards,
      })
    }
  }

  #cancelRead(): void {
    this.#pending?.abort.abort()
    this.#pending = undefined
  }

  #cancelRecent(): void {
    this.#recentRead?.abort()
    this.#recentRead = undefined
  }

  #readIfVisible(): void {
    this.#readAboutIfVisible()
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
      if (result.kind === 'ready') {
        const { selection, readIntent } = this.#snapshot
        const { offset, limit, items } = result.page
        this.#publish({
          selection: { ...selection, offset },
          readIntent: describeRead(readIntent.kind, offset, limit),
          result,
          libraryEmpty,
          rowItems: items,
        })
      } else this.#publish({ result, libraryEmpty, rowItems: [] })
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
