import { afterEach, expect, test, vi } from 'vitest'

import type { ListReply } from '../../../packages/learn/src/client/host-types.ts'
import { LibraryWindow } from '../../../packages/learn/src/client/library/window.ts'
import type { CourseListPage, ListCoursesRequest } from '../../../packages/learn/src/host/types.ts'

const empty: CourseListPage = {
  items: [],
  total: 0,
  offset: 0,
  limit: 5,
  hasMore: false,
  unreadable: [],
}

function fixture() {
  const requests: {
    request: ListCoursesRequest
    signal: AbortSignal
    reply: (value: ListReply) => void
    reject: (error: Error) => void
  }[] = []
  const page = document.implementation.createHTMLDocument()
  let hidden = false
  Object.defineProperty(page, 'hidden', { get: () => hidden })
  const library = new LibraryWindow((request, signal) => {
    const pending = Promise.withResolvers<ListReply>()
    requests.push({ request, signal, reply: pending.resolve, reject: pending.reject })
    return pending.promise
  }, page)
  disposals.push(() => {
    library.dispose()
  })
  return {
    library,
    requests,
    setPageHidden: (value: boolean) => {
      hidden = value
      page.dispatchEvent(new Event('visibilitychange'))
    },
    opened: (resumed = false) => {
      library.onChange({ kind: 'opened', resumed })
    },
    reply: (index: number, pageResult = empty) => {
      const request = requests[index]
      if (!request) throw new Error('No page requested')
      request.reply({ ok: true, value: pageResult })
    },
  }
}

const disposals: (() => void)[] = []
afterEach(() => {
  disposals.splice(0).forEach((dispose) => {
    dispose()
  })
})

// Failure changes library/window.ts: visible copy/request joining and selection lifetime.
test('copies share a view, query, selected course, canonical offset and one in-flight request after remount', async () => {
  const { library, requests, opened, reply } = fixture()
  const closeFirst = library.attachCopy(true)
  const closeSecond = library.attachCopy(true)
  library.setView('completed')
  library.setSearch('algebra')
  library.setOffset(10)
  library.setCourse('chosen')
  opened()
  closeFirst()
  closeSecond()
  library.attachCopy(true)
  expect(requests.map(({ request }) => request)).toEqual([
    { section: 'completed', search: 'algebra', offset: 10 },
  ])
  const page = { ...empty, total: 7, offset: 5 }
  reply(0, page)
  await vi.waitFor(() => {
    expect(library.getSnapshot()).toEqual({
      selection: { view: 'completed', search: 'algebra', offset: 5, courseId: 'chosen' },
      result: { kind: 'ready', page },
    })
  })
  library.setOffset(5)
  library.setView('completed')
  library.setSearch('algebra')
  expect(requests).toHaveLength(1)
  library.setView('all')
  expect(requests[1]?.request).toEqual({ search: 'algebra', offset: 0 })
})

// Failure changes library/window.ts: stale read rejection, hidden dirty coalescing.
test('one visible copy reads; hiding everything retains the subscription and collapses stale reads on show', async () => {
  const { library, requests, opened, reply, setPageHidden } = fixture()
  const closeFirst = library.attachCopy(true)
  const closeSecond = library.attachCopy(true)
  opened()
  reply(0)
  await vi.waitFor(() => {
    expect(library.getSnapshot().result.kind).toBe('ready')
  })
  closeFirst()
  library.attachCopy(false)
  library.onChange({ kind: 'invalidated' })
  expect(requests).toHaveLength(2)
  setPageHidden(true)
  library.setCourse('chosen')
  library.onChange({ kind: 'invalidated', removed: 'other' })
  expect(library.getSnapshot().selection.courseId).toBe('chosen')
  library.onChange({ kind: 'invalidated', removed: 'chosen' })
  expect(library.getSnapshot().selection.courseId).toBeNull()
  reply(1, { ...empty, total: 8 })
  closeSecond()
  await Promise.resolve()
  expect(library.getSnapshot().result).toEqual({ kind: 'ready', page: empty })
  library.attachCopy(true)
  expect(requests).toHaveLength(2)
  setPageHidden(false)
  await vi.waitFor(() => {
    expect(requests).toHaveLength(3)
  })
  library.onChange({ kind: 'invalidated' })
  reply(2, { ...empty, total: 9 })
  await vi.waitFor(() => {
    expect(requests).toHaveLength(4)
  })
  reply(3, { ...empty, total: 10 })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'ready', page: { ...empty, total: 10 } })
  })
})

// Failure changes library/window.ts: physical readiness gate and in-memory state isolation.
test('windows keep independent selection and only a non-resumed opening refreshes an unchanged view', async () => {
  const left = fixture()
  const right = fixture()
  left.library.attachCopy(true)
  right.library.attachCopy(true)
  left.library.setView('all')
  left.opened()
  right.opened()
  left.reply(0)
  right.reply(0)
  await vi.waitFor(() => {
    expect(left.library.getSnapshot().result.kind).toBe('ready')
  })
  expect(left.requests[0]?.request).toEqual({ offset: 0 })
  expect(right.requests[0]?.request).toEqual({ section: 'in-progress', offset: 0 })
  left.library.onChange({ kind: 'waiting' })
  left.opened(true)
  expect(left.requests).toHaveLength(1)
  left.opened(false)
  expect(left.requests).toHaveLength(2)
  expect(right.requests).toHaveLength(1)
})

// Failure changes library/window.ts or api.ts: cancellation, error categories, retry identity.
test('a late reply cannot overwrite the latest page and a retry preserves its selection', async () => {
  const { library, requests, opened, reply } = fixture()
  library.attachCopy(true)
  opened()
  library.setView('in-progress')
  library.setSearch('new')
  library.setOffset(5)
  expect(requests[0]?.signal.aborted).toBe(true)
  const latest = requests.at(-1)
  if (!latest) throw new Error('No recent page requested')
  latest.reply({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason: 'storage-unavailable' })
  })
  reply(0, { ...empty, total: 999 })
  library.retry()
  expect(latest.request).toEqual({ section: 'in-progress', search: 'new', offset: 5 })
  expect(requests.at(-1)?.request).toEqual(latest.request)
  requests.at(-1)?.reply({ ok: false, error: { code: 'gateway/internal' } })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason: 'unavailable' })
  })
  library.retry()
  requests.at(-1)?.reject(new Error('Assembly error'))
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason: 'unavailable' })
  })
  library.onChange({ kind: 'failed' })
  library.retry()
  expect(requests).toHaveLength(5)
})
