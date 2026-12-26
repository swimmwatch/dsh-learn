import type { ListCoursesRequest } from 'dsh-learn/types'

import { courseSearch } from '../../shared/course-search.ts'
import { exceedsRequestByteLimit } from '../../shared/input-limits.ts'
import type { LibraryRemote } from '../host-types.ts'
import type { ChangeNotice } from '../watch-changes.ts'
import type { LoadResult } from './api.ts'
import { loadCourseList } from './api.ts'

const INITIAL_VIEW = 'my-learning'
type View = typeof INITIAL_VIEW | 'in-progress' | 'completed' | 'all'

interface Selection {
  readonly view: View
  readonly search: string
  readonly offset: number
  readonly courseId: string | null
}

type Snapshot = {
  readonly selection: Selection
  readonly result: LoadResult | { readonly kind: 'loading' }
  readonly loadingCopy: object | undefined
}

function listRequest({ view, search, offset }: Selection): ListCoursesRequest {
  return {
    offset,
    ...(view === 'all' ? {} : { section: view === 'my-learning' ? 'in-progress' : view }),
    ...(view === 'my-learning' || search === '' ? {} : { search }),
  }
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
}

/** Window-local selection and read lifetime, shared by every mounted copy. */
export class LibraryWindow {
  readonly #listeners = new Set<() => void>()
  readonly #visibleCopies = new Set<object>()
  #snapshot: Snapshot = {
    selection: { view: INITIAL_VIEW, search: '', offset: 0, courseId: null },
    result: { kind: 'loading' },
    loadingCopy: undefined,
  }
  #opened = false
  #pageVisible: boolean
  #dirty = true
  #revision = 0
  #pending: PendingRead | undefined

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
  setView(view: View): void {
    if (view !== this.#snapshot.selection.view) this.#select({ view, offset: 0 })
  }

  /** @param search - Submitted title query. */
  setSearch(search: string): void {
    if (search !== this.#snapshot.selection.search) this.#select({ search }, true)
  }

  /** @param offset - Requested page offset. */
  setOffset(offset: number): void {
    this.#select({ offset })
  }

  /** @param courseId - Selected course, independently of the active conversation. */
  setCourse(courseId: string | null): void {
    this.#publish({ selection: { ...this.#snapshot.selection, courseId } })
  }

  retry(): void {
    this.#invalidate()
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
        this.#publish({ result: { kind: 'failed', reason: 'unavailable' } })
        break
      case 'opened':
        this.#opened = true
        if (notice.resumed) this.#readIfVisible()
        else {
          this.#cancelRead()
          this.#invalidate()
        }
        break
      case 'invalidated':
        if (notice.removed !== undefined && notice.removed === this.#snapshot.selection.courseId) {
          this.setCourse(null)
        }
        this.#invalidate()
    }
  }

  dispose(): void {
    this.#opened = false
    this.#cancelRead()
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

  #select(patch: Partial<Selection>, resetOffsetOnChange = false): void {
    const current = this.#snapshot.selection
    const selection = { ...current, ...patch }
    if (
      this.#snapshot.result.kind === 'fatal' ||
      equalRequests(listRequest(current), listRequest(selection))
    ) {
      this.#publish({ selection })
      return
    }
    this.#cancelRead()
    this.#publish({
      selection: resetOffsetOnChange ? { ...selection, offset: 0 } : selection,
      result: { kind: 'loading' },
    })
    this.#invalidate()
  }

  #invalidate(): void {
    this.#dirty = true
    this.#revision++
    this.#readIfVisible()
  }

  #cancelRead(): void {
    this.#pending?.abort.abort()
    this.#pending = undefined
  }

  #readIfVisible(): void {
    if (
      !this.#opened ||
      this.#snapshot.loadingCopy === undefined ||
      !this.#dirty ||
      this.#pending ||
      this.#snapshot.result.kind === 'fatal'
    )
      return
    const pending = { abort: new AbortController(), revision: this.#revision }
    this.#pending = pending
    this.#dirty = false
    if (this.#snapshot.result.kind === 'failed') this.#publish({ result: { kind: 'loading' } })
    void this.#performRead(listRequest(this.#snapshot.selection), pending)
  }

  async #performRead(request: ListCoursesRequest, pending: PendingRead): Promise<void> {
    this.#finish(pending, await loadCourseList(this.#read, request, pending.abort.signal))
  }

  #finish(pending: PendingRead, result: LoadResult): void {
    if (this.#pending !== pending) return
    this.#pending = undefined
    if (result.kind === 'fatal' || pending.revision === this.#revision) {
      const selection = this.#snapshot.selection
      this.#publish({
        selection:
          result.kind === 'ready' ? { ...selection, offset: result.page.offset } : selection,
        result,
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
