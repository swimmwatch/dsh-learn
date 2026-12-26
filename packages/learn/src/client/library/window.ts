import type { CourseListPage, ListCoursesRequest } from 'dsh-learn/types'

import { DEFAULT_COURSE_PAGE_SIZE } from '../../shared/course-page.ts'
import { courseSearch } from '../../shared/course-search.ts'
import { exceedsRequestByteLimit } from '../../shared/input-limits.ts'
import type { LibraryRemote } from '../host-types.ts'
import type { ChangeNotice } from '../watch-changes.ts'
import type { LoadResult } from './api.ts'
import { loadCourseList } from './api.ts'

const INITIAL_VIEW = 'my-learning'
export type LibraryView = typeof INITIAL_VIEW | 'in-progress' | 'completed' | 'all'
const RECENT_REQUEST = {
  section: 'in-progress',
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

type Snapshot = {
  readonly selection: Selection
  readonly result: LoadResult | { readonly kind: 'loading' } | { readonly kind: 'watch-failed' }
  readonly effectiveQuery: string
  readonly readIntent: ReadIntent
  readonly loadingCopy: object | undefined
  readonly libraryEmpty: boolean
  readonly recentItems: readonly CourseListPage['items'][number][] | undefined
}

function listRequest({ view, search, offset }: Selection): ListCoursesRequest {
  return {
    offset,
    ...(view === 'all' ? {} : { section: view === 'my-learning' ? 'in-progress' : view }),
    ...(view === 'my-learning' || search === '' ? {} : { search }),
  }
}

function displayQuery(request: ListCoursesRequest): string {
  return request.search?.trim() ?? ''
}

function describeRead(
  kind: ReadIntent['kind'],
  offset: number,
  limit: number = DEFAULT_COURSE_PAGE_SIZE,
): ReadIntent {
  return kind === 'initial' ? { kind } : { kind, page: Math.floor(offset / limit) + 1 }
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
  emptySection?: CourseListPage
}

function isEmpty(page: CourseListPage): boolean {
  return page.total === 0 && page.unreadable.length === 0
}

/** Window-local selection and read lifetime, shared by every mounted copy. */
export class LibraryWindow {
  readonly #listeners = new Set<() => void>()
  readonly #visibleCopies = new Set<object>()
  #snapshot: Snapshot = {
    selection: { view: INITIAL_VIEW, search: '', offset: 0, courseId: null },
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
  #recentRead: AbortController | undefined

  constructor(listCourses: LibraryRemote['listCourses'], page: Document) {
    this.#read = listCourses
    this.#document = page
    this.#pageVisible = !page.hidden
    page.addEventListener('visibilitychange', this.#updatePageVisibility)
  }

  readonly #read: LibraryRemote['listCourses']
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
    this.#publish({ selection: { ...this.#snapshot.selection, courseId } })
  }

  retry(): void {
    if (this.#snapshot.result.kind === 'failed') this.#invalidate()
  }

  /** @param notice - Result of handling a change frame or a stream lifecycle transition. */
  readonly onChange = (notice: ChangeNotice): void => {
    if (this.#snapshot.result.kind === 'fatal') return
    switch (notice.kind) {
      case 'waiting':
        this.#opened = false
        break
      case 'failed':
        this.#opened = false
        this.#cancelRead()
        this.#cancelRecent()
        this.#publish({ result: { kind: 'watch-failed' } })
        break
      case 'opened':
        this.#opened = true
        if (notice.resumed) this.#readIfVisible()
        else {
          this.#cancelRead()
          this.#invalidateContents()
        }
        break
      case 'invalidated':
        if (notice.removed !== undefined && notice.removed === this.#snapshot.selection.courseId) {
          this.setCourse(null)
        }
        this.#invalidateContents()
    }
  }

  dispose(): void {
    this.#opened = false
    this.#cancelRead()
    this.#cancelRecent()
    this.#document.removeEventListener('visibilitychange', this.#updatePageVisibility)
    this.#listeners.clear()
    this.#visibleCopies.clear()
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
    const { result } = this.#snapshot
    const { kind } = result
    if (selection.view !== INITIAL_VIEW) this.#cancelRecent()
    if (
      kind === 'fatal' ||
      kind === 'watch-failed' ||
      equalRequests(listRequest(current), request)
    ) {
      const readIntent =
        intent === 'view' ? ({ kind: 'initial' } as const) : this.#snapshot.readIntent
      this.#publish({ selection, effectiveQuery, readIntent })
      this.#readIfVisible()
      return
    }
    this.#cancelRead()
    this.#publish({
      selection: intent === 'search' ? { ...selection, offset: 0 } : selection,
      effectiveQuery,
      readIntent: describeRead(
        intent === 'page' ? 'page' : 'initial',
        selection.offset,
        kind === 'ready' ? result.page.limit : undefined,
      ),
      result: { kind: 'loading' },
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
    this.#publish({ recentItems: undefined })
    this.#invalidate()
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
      this.#snapshot.selection.view === INITIAL_VIEW &&
      this.#snapshot.result.kind === 'ready' &&
      this.#snapshot.recentItems === undefined &&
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
    // The optional cards must not mask a successful main list.
    this.#publish({
      recentItems: result.kind === 'ready' ? result.page.items.slice(0, RECENT_REQUEST.limit) : [],
    })
  }

  #startRead(): void {
    const pending = { abort: new AbortController(), revision: this.#revision }
    this.#pending = pending
    this.#dirty = false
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
    // The classification belongs to that section snapshot, even if its invocation rejects.
    if (pending.revision !== this.#revision) this.#finish(pending, undefined)
    else if (probe.kind === 'ready') {
      const sectionPage = { ...page, unreadable: probe.page.unreadable }
      this.#finish(pending, { kind: 'ready', page: sectionPage }, isEmpty(probe.page))
    } else this.#finish(pending, probe)
  }

  #finish(pending: PendingRead, result: LoadResult | undefined, libraryEmpty = false): void {
    if (this.#pending !== pending) return
    this.#pending = undefined
    if (result && (result.kind === 'fatal' || pending.revision === this.#revision)) {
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
