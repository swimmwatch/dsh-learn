import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ListReply } from '../../../packages/learn/src/client/host-types.ts'
import { apply } from '../../../packages/learn/src/client/index.ts'
import { accessibilityViolations } from '../axe.ts'
import { mountPlugin, noRecentItems, normalPage } from '../mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

const course = normalPage.items[0]
if (!course) throw new Error('Missing course fixture')
const recent = { ...course, title: 'Геометрия', lastActivityAt: '2026-03-01T10:00:00Z' }
const other = { ...course, courseId: 'maps', title: 'Карты' }
const third = { ...course, courseId: 'plants', title: 'Растения' }

function ready(mounted: Awaited<ReturnType<typeof mountPlugin>>) {
  return act(async () => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    await Promise.resolve()
  })
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }))
    await Promise.resolve()
  })
}

// Failure changes the window request or panel composition, not the native primitive.
test('My Learning uses canonical recent results without replacing its list or adding search', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) => ({
      ok: true,
      value: request.hasActivity
        ? { ...normalPage, items: [recent], limit: 2 }
        : { ...normalPage, items: [other, recent], total: 2 },
    }),
  })
  const { component: Copy } = mounted.tab
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    expect(mounted.requests).toEqual([
      { section: 'in-progress', offset: 0 },
      { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
    ])
    expect(screen.getByRole('heading', { name: 'Моё обучение' })).toBeDefined()
    const cards = within(screen.getByRole('list', { name: 'Недавние курсы' }))
    expect(cards.getAllByRole('listitem')).toHaveLength(1)
    expect(cards.getByText('Геометрия')).toBeDefined()
    const list = within(screen.getByRole('list', { name: 'Прохожу сейчас' }))
    expect(list.getByText('Геометрия')).toBeDefined()
    expect(list.getByText('Карты')).toBeDefined()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Страницы курсов' })).toBeNull()
  } finally {
    unmount()
    await mounted.dispose()
  }
})

// Failure changes the window's optional read lifetime, never the existing list renderer.
test('a late recent reply cannot replace the cards after leaving and returning to My Learning', async () => {
  const first = Promise.withResolvers<ListReply>()
  const unreadable = { ok: false, error: { code: 'dsh-learn/storage-unavailable' } } as const
  let attempts = 0
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (!request.hasActivity) return { ok: true, value: normalPage }
      attempts++
      return attempts === 1 ? first.promise : unreadable
    },
  })
  const { component: Copy } = mounted.tab
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    expect(screen.getByText('Concurrency in Python')).toBeDefined()
    const second = render(<Copy visible />)
    expect(attempts).toBe(1)
    second.unmount()
    await click('In Progress')
    await click('My Learning')
    expect(mounted.requests.filter((request) => !request.hasActivity)).toEqual([
      { section: 'in-progress', offset: 0 },
    ])
    expect(attempts).toBe(2)
    await act(async () => {
      first.resolve({ ok: true, value: { ...normalPage, items: [recent] } })
      await Promise.resolve()
    })
    expect(screen.queryByRole('list', { name: 'Recent courses' })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Concurrency in Python')).toBeDefined()
  } finally {
    unmount()
    await mounted.dispose()
  }
})

// Failure changes window.ts: refreshing the list must not clear its displayed recent cards.
test('My Learning holds its recent cards until the refreshed activity result arrives', async () => {
  const refreshedList = Promise.withResolvers<ListReply>()
  const refreshedCards = Promise.withResolvers<ListReply>()
  const reply = (items: typeof normalPage.items): ListReply => ({
    ok: true,
    value: { ...normalPage, items },
  })
  let refreshing = false
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (!refreshing) return reply(request.hasActivity ? [recent] : [other])
      return request.hasActivity ? refreshedCards.promise : refreshedList.promise
    },
  })
  const { component: Copy } = mounted.tab
  const { unmount } = render(<Copy visible />)
  const cards = () => within(screen.getByRole('list', { name: 'Recent courses' }))
  try {
    await ready(mounted)
    expect(cards().getByText('Геометрия')).toBeDefined()
    refreshing = true
    await act(async () => {
      mounted.open({ topic: 'library', cursor: { epoch: 'one', sequence: 1 } })
      await Promise.resolve()
    })
    expect(cards().getByText('Геометрия')).toBeDefined()
    expect(mounted.requests.filter((request) => request.hasActivity)).toHaveLength(1)

    await act(async () => {
      refreshedList.resolve(reply([third]))
      await Promise.resolve()
    })
    expect(
      within(screen.getByRole('list', { name: 'Learning now' })).getByText('Растения'),
    ).toBeDefined()
    expect(cards().getByText('Геометрия')).toBeDefined()
    expect(mounted.requests.filter((request) => request.hasActivity)).toHaveLength(2)

    await act(async () => {
      refreshedCards.resolve(reply([third]))
      await Promise.resolve()
    })
    expect(cards().queryByText('Геометрия')).toBeNull()
    expect(cards().getByText('Растения')).toBeDefined()
  } finally {
    unmount()
    await mounted.dispose()
  }
})

// Failure changes window.ts: confirmed removal updates just that card before the ordinary refresh.
test('My Learning immediately drops only the removed recent card', async () => {
  const refreshedList = Promise.withResolvers<ListReply>()
  const refreshedCards = Promise.withResolvers<ListReply>()
  let refreshing = false
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (refreshing) return request.hasActivity ? refreshedCards.promise : refreshedList.promise
      return {
        ok: true,
        value: { ...normalPage, items: request.hasActivity ? [recent, other] : [third] },
      }
    },
  })
  const { component: Copy } = mounted.tab
  const { unmount } = render(<Copy visible />)
  const cards = () => within(screen.getByRole('list', { name: 'Recent courses' }))
  try {
    await ready(mounted)
    expect(cards().getByText('Геометрия')).toBeDefined()
    expect(cards().getByText('Карты')).toBeDefined()
    refreshing = true
    await act(async () => {
      mounted.open({
        topic: 'course-removed',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: 'maps',
      })
      await Promise.resolve()
    })
    expect(cards().queryByText('Карты')).toBeNull()
    expect(cards().getByText('Геометрия')).toBeDefined()
    expect(mounted.requests.filter((request) => request.hasActivity)).toHaveLength(1)
    expect(mounted.requests.filter((request) => !request.hasActivity)).toHaveLength(2)

    await act(async () => {
      refreshedList.resolve({ ok: true, value: { ...normalPage, items: [third] } })
      await Promise.resolve()
    })
    expect(cards().getByText('Геометрия')).toBeDefined()
    expect(mounted.requests.filter((request) => request.hasActivity)).toHaveLength(2)
    await act(async () => {
      refreshedCards.resolve({ ok: true, value: { ...normalPage, items: [third] } })
      await Promise.resolve()
    })
    expect(cards().queryByText('Геометрия')).toBeNull()
    expect(cards().getByText('Растения')).toBeDefined()
  } finally {
    unmount()
    await mounted.dispose()
  }
})

// Failure changes pager intent, returned page projection, or the shared window.
test('paging uses the returned limit and corrected offset, never calling current or disabled controls', async () => {
  const pending = Promise.withResolvers<ListReply>()
  const first = { ...normalPage, items: [course, other, third], total: 7, limit: 3, hasMore: true }
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity)
        return { ok: true, value: { ...first, items: [], total: 0, limit: 2 } }
      if (request.offset === 6) return pending.promise
      if (request.offset === 3) return { ok: true, value: { ...first, offset: 3 } }
      return { ok: true, value: first }
    },
  })
  const { component: Copy } = mounted.tab
  const { container, rerender, unmount } = render(<Copy visible />)
  const pager = () => within(screen.getByRole('navigation', { name: 'Course pages' }))
  try {
    await ready(mounted)
    await click('All Courses')
    expect(pager().getByText('1–3 of 7 · Page 1 of 3')).toBeDefined()
    const previous = pager().getByRole('button', { name: 'Previous page' })
    const current = pager().getByRole('button', { name: 'Page 1' })
    expect(previous).toHaveProperty('disabled', true)
    expect(current).toHaveProperty('disabled', true)
    expect(current.getAttribute('aria-current')).toBe('page')
    const before = mounted.requests.length
    fireEvent.click(current)
    fireEvent.click(previous)
    expect(mounted.requests).toHaveLength(before)
    const target = pager().getByRole('button', { name: 'Page 3' })
    target.focus()
    container.style.width = '300px'
    rerender(<Copy visible />)
    fireEvent(window, new Event('resize'))
    expect(document.activeElement).toBe(target)
    expect(screen.getByRole('heading', { name: 'All Courses' })).toBeDefined()

    await click('Page 3')
    expect(mounted.requests.at(-1)).toEqual({ offset: 6 })
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByText('Courses: 7')).toBeDefined()
    expect(pager().getByText('1–3 of 7 · Page 1 of 3')).toBeDefined()
    await act(async () => {
      pending.resolve({
        ok: true,
        value: { ...first, items: [other, third], total: 5, offset: 3, hasMore: false },
      })
      await Promise.resolve()
    })
    expect(pager().getByText('4–5 of 5 · Page 2 of 2')).toBeDefined()
    expect(pager().getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe(
      'page',
    )
    const next = pager().getByRole('button', { name: 'Next page' })
    expect(next).toHaveProperty('disabled', true)
    fireEvent.click(next)
    expect(mounted.requests).toHaveLength(before + 1)
    expect(await accessibilityViolations(container)).toEqual([])

    await click('Previous page')
    expect(mounted.requests.at(-1)).toEqual({ offset: 0 })
    await click('Next page')
    expect(mounted.requests.at(-1)).toEqual({ offset: 3 })
    expect(pager().getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe(
      'page',
    )
    const search = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(search, { target: { value: 'plants' } })
    await click('Search')
    expect(mounted.requests.at(-1)).toEqual({ search: 'plants', offset: 0 })
  } finally {
    unmount()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: the visible pager belongs to the confirmed query.
test.each([
  { timing: 'before the search debounce', pause: 100 },
  { timing: 'while the dispatched search is pending', pause: 250 },
])('pages the confirmed search $timing', async ({ pause }) => {
  const obsolete = Promise.withResolvers<ListReply>()
  const page = { ...normalPage, items: [course], total: 2, limit: 1, hasMore: true }
  const next = { ...other, title: 'Python exercises' }
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: ({ search, offset, hasActivity }) => {
      if (hasActivity) return noRecentItems
      if (search === 'plants') return obsolete.promise
      const value = offset === 1 ? { ...page, items: [next], offset: 1, hasMore: false } : page
      return { ok: true, value }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('Completed')
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: '  PyThOn  ' } })
    await click('Search')
    expect(screen.getByText('1–1 of 2 · Page 1 of 2')).toBeDefined()
    const reads = mounted.requests.length

    vi.useFakeTimers()
    fireEvent.change(field, { target: { value: 'plants' } })
    await act(() => vi.advanceTimersByTimeAsync(pause))
    const searchReads = pause === 250 ? [{ section: 'completed', search: 'plants', offset: 0 }] : []
    expect(mounted.requests.slice(reads)).toEqual(searchReads)
    expect(screen.getByText('1–1 of 2 · Page 1 of 2')).toBeDefined()

    await click('Page 2')
    const expected = [...searchReads, { section: 'completed', search: '  PyThOn  ', offset: 1 }]
    expect(mounted.requests.slice(reads)).toEqual(expected)
    expect(field).toHaveProperty('value', '  PyThOn  ')
    expect(screen.getByRole('button', { name: 'Python exercises' })).toBeDefined()

    await act(async () => {
      obsolete.resolve({ ok: true, value: { ...normalPage, items: [third] } })
      await vi.advanceTimersByTimeAsync(500)
    })
    expect(mounted.requests.slice(reads)).toEqual(expected)
    expect(field).toHaveProperty('value', '  PyThOn  ')
    expect(screen.getByText('2–2 of 2 · Page 2 of 2')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Python exercises' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Растения' })).toBeNull()
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts or the mounted list's page and error presentation.
test.each([
  { context: 'without a draft', draft: null },
  { context: 'while a newer title draft is queued', draft: 'plants' },
])('retries the failed page 2 with the same filter $context', async ({ draft }) => {
  const pending = Promise.withResolvers<ListReply>()
  const second = { ...other, title: 'Python exercises' }
  const page = { ...normalPage, items: [course], total: 2, limit: 1, hasMore: true }
  const nextPage = vi
    .fn<() => ListReply | Promise<ListReply>>()
    .mockReturnValueOnce(pending.promise)
    .mockReturnValue({ ok: true, value: { ...page, items: [second], offset: 1, hasMore: false } })
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity) return { ok: true, value: { ...normalPage, items: [], total: 0 } }
      return request.offset === 1 ? nextPage() : { ok: true, value: page }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('Completed')
    const search = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(search, { target: { value: 'Python' } })
    await click('Search')
    const before = mounted.requests.length
    await click('Page 2')
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Course pages' })).toBeDefined()
    search.focus()

    await act(async () => {
      pending.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
      await pending.promise
    })
    const failure = within(screen.getByRole('alert'))
    expect(failure.getByRole('heading', { name: 'Could not load courses.' })).toBeDefined()
    expect(
      failure.getByText('Requested page 2. Your search and filter have been kept.'),
    ).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Concurrency in Python' })).toBeNull()
    expect(document.activeElement).toBe(search)
    if (draft !== null) {
      vi.useFakeTimers()
      fireEvent.change(search, { target: { value: draft } })
      await act(() => vi.advanceTimersByTimeAsync(100))
      expect(mounted.requests.slice(before)).toEqual([
        { section: 'completed', search: 'Python', offset: 1 },
      ])
    }
    await click('Retry loading')

    expect(mounted.requests.slice(before)).toEqual([
      { section: 'completed', search: 'Python', offset: 1 },
      { section: 'completed', search: 'Python', offset: 1 },
    ])
    expect(search).toHaveProperty('value', 'Python')
    expect(screen.getByRole('heading', { name: 'Completed' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('button', { name: 'Python exercises' })).toBeDefined()
    expect(screen.queryByRole('alert')).toBeNull()
    if (draft !== null) {
      await act(() => vi.advanceTimersByTimeAsync(500))
      expect(mounted.requests.slice(before)).toHaveLength(2)
    }
  } finally {
    unmount()
    if (draft !== null) vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library view/search controls, panel composition, or the shared window.
test('section views use their own requests and native title submission preserves the query on view changes', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) => ({
      ok: true,
      value: request.hasActivity
        ? { ...normalPage, items: [], total: 0, limit: 2 }
        : { ...normalPage, items: [other], total: request.section === 'completed' ? 1 : 2 },
    }),
  })
  const { component: Copy } = mounted.tab
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    const navigation = screen.getByRole('navigation', { name: 'Виды библиотеки' })
    const home = within(navigation).getByRole('button', { name: 'Моё обучение' })
    expect([...navigation.querySelectorAll('[aria-current="page"]')]).toEqual([home])
    expect(screen.queryByRole('list', { name: 'Недавние курсы' })).toBeNull()
    await click('Прохожу')
    const section = screen.getByRole('heading', { name: 'Прохожу' })
    const header = section.closest('header')
    if (!header) throw new Error('Expected the course view header')
    expect(within(header).getByText('Курсы')).toBeDefined()
    expect(within(header).getByText('Курсов: 2').parentElement).toBe(section.parentElement)
    expect(mounted.requests).toHaveLength(2) // Same unfiltered page as My Learning.

    vi.useFakeTimers()
    const search = screen.getByRole('textbox', { name: 'Поиск по названию курса' })
    fireEvent.change(search, { target: { value: 'Ёлка %' } })
    expect(mounted.requests).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Искать' })).toHaveProperty('type', 'submit')
    await click('Искать')
    expect(mounted.requests.at(-1)).toEqual({ section: 'in-progress', search: 'Ёлка %', offset: 0 })
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(mounted.requests.slice(2)).toEqual([
      { section: 'in-progress', search: 'Ёлка %', offset: 0 },
    ])

    await click('Завершены')
    expect(screen.getByRole('heading', { name: 'Завершены' })).toBeDefined()
    expect(screen.getByText('Курсов: 1')).toBeDefined()
    expect(mounted.requests.at(-1)).toEqual({ section: 'completed', search: 'Ёлка %', offset: 0 })
    await click('Все курсы')
    expect(screen.getByRole('heading', { name: 'Все курсы' })).toBeDefined()
    const allCourses = within(navigation).getByRole('button', { name: 'Все курсы' })
    expect([...navigation.querySelectorAll('[aria-current="page"]')]).toEqual([allCourses])
    expect(mounted.requests.at(-1)).toEqual({ search: 'Ёлка %', offset: 0 })
    expect(search).toHaveProperty('value', 'Ёлка %')

    const reads = mounted.requests.length
    fireEvent.change(search, { target: { value: 'Карты' } })
    // Implicit Enter submission itself is exercised by the browser scenario (jsdom has no default key action).
    await act(async () => {
      search.closest('form')?.requestSubmit()
      await Promise.resolve()
    })
    expect(mounted.requests.at(-1)).toEqual({ search: 'Карты', offset: 0 })
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(mounted.requests.slice(reads)).toEqual([{ search: 'Карты', offset: 0 }])
    await click('Моё обучение')
    expect(mounted.requests.at(-1)).toEqual({ section: 'in-progress', offset: 0 })
    expect(screen.queryByRole('textbox')).toBeNull()
    await click('Все курсы')
    expect(screen.getByRole('textbox', { name: 'Поиск по названию курса' })).toHaveProperty(
      'value',
      'Карты',
    )
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/views.tsx or library/window.ts: typing dispatches one current query.
test('searches from the first page after the learner pauses typing without moving focus', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) => ({
      ok: true,
      value: request.hasActivity
        ? { ...normalPage, items: [], total: 0, limit: 2 }
        : { ...normalPage, total: 7, offset: request.offset ?? 0 },
    }),
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('Прохожу')
    await click('Страница 2')
    expect(mounted.requests.at(-1)).toEqual({ section: 'in-progress', offset: 5 })
    vi.useFakeTimers()
    const search = screen.getByRole('textbox', { name: 'Поиск по названию курса' })
    search.focus()
    const reads = mounted.requests.length
    fireEvent.change(search, { target: { value: 'Ёл' } })
    await act(() => vi.advanceTimersByTimeAsync(100))
    fireEvent.change(search, { target: { value: 'Ёлка %' } })
    await act(() => vi.advanceTimersByTimeAsync(100))
    expect(mounted.requests.slice(reads)).toEqual([])

    await act(() => vi.advanceTimersByTimeAsync(400))
    expect(mounted.requests.slice(reads)).toEqual([
      { section: 'in-progress', search: 'Ёлка %', offset: 0 },
    ])
    expect(document.activeElement).toBe(search)
    expect(search).toHaveProperty('value', 'Ёлка %')
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: only the current view owns the pending typing intent.
test('switches with the submitted query, not an unsent edit', async () => {
  const completed = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      if (request.section === 'completed') return completed.promise
      return { ok: true, value: normalPage }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('In Progress')
    vi.useFakeTimers()
    const search = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(search, { target: { value: 'computing' } })
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(screen.getByRole('button', { name: 'Concurrency in Python' })).toBeDefined()

    const reads = mounted.requests.length
    fireEvent.change(search, { target: { value: 'unsent' } })
    await click('Completed')
    expect(search).toHaveProperty('value', 'computing')
    expect(screen.getByRole('heading', { name: 'Completed' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Concurrency in Python' })).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(mounted.requests.slice(reads)).toEqual([
      { section: 'completed', search: 'computing', offset: 0 },
    ])
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts or list-state.tsx: the confirmed page has its own search scope.
test('a superseding search keeps the prior no-match query until the newest reply settles', async () => {
  const refresh = Promise.withResolvers<ListReply>()
  const obsolete = Promise.withResolvers<ListReply>()
  const latest = Promise.withResolvers<ListReply>()
  let refreshed = false
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      if (request.search === 'unmatched') {
        if (refreshed) return refresh.promise
        refreshed = true
        return { ok: true, value: { ...normalPage, items: [], total: 0 } }
      }
      if (request.search === 'second') return obsolete.promise
      if (request.search === 'third') return latest.promise
      return { ok: true, value: normalPage }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('All Courses')
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: 'unmatched' } })
    await click('Search')
    await act(async () => {
      mounted.open({ topic: 'library', cursor: { epoch: 'one', sequence: 1 } })
      await Promise.resolve()
    })
    vi.useFakeTimers()
    for (const value of ['second', 'third']) {
      fireEvent.change(field, { target: { value } })
      await act(() => vi.advanceTimersByTimeAsync(500))
    }
    expect(field).toHaveProperty('value', 'third')
    const previous = screen.getByText('Search: “unmatched”')
    expect(screen.queryByText('Search: “third”')).toBeNull()
    await act(async () => {
      obsolete.resolve({ ok: true, value: normalPage })
      await obsolete.promise
    })
    expect(screen.getByText('Search: “unmatched”')).toBe(previous)
    expect(screen.queryByRole('button', { name: 'Concurrency in Python' })).toBeNull()
    await act(async () => {
      latest.resolve({ ok: true, value: { ...normalPage, items: [other] } })
      await latest.promise
    })
    await act(async () => {
      refresh.resolve({ ok: true, value: normalPage })
      await refresh.promise
    })
    expect(screen.getByRole('button', { name: 'Карты' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Concurrency in Python' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'No results found' })).toBeNull()
    expect(mounted.requests.filter((request) => request.search)).toEqual([
      { search: 'unmatched', offset: 0 },
      { search: 'unmatched', offset: 0 },
      { search: 'second', offset: 0 },
      { search: 'third', offset: 0 },
    ])
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: a newer edit fences the old read before it is sent.
test('a rejected search cannot block a newer query during the typing pause', async () => {
  const obsolete = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: ({ search, hasActivity }) => {
      if (hasActivity) return noRecentItems
      if (search === 'old search') return obsolete.promise
      return {
        ok: true,
        value: search === 'plants' ? { ...normalPage, items: [third] } : normalPage,
      }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('All Courses')
    vi.useFakeTimers()
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: 'old search' } })
    const reads = mounted.requests.length
    await click('Search')
    fireEvent.change(field, { target: { value: 'plants' } })
    await act(async () => {
      obsolete.reject(new Error('Superseded list invocation rejected'))
      await vi.advanceTimersByTimeAsync(249)
    })
    expect(mounted.requests.slice(reads)).toEqual([{ search: 'old search', offset: 0 }])
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: 'Concurrency in Python' })).toBeDefined()

    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(mounted.requests.slice(reads)).toEqual([
      { search: 'old search', offset: 0 },
      { search: 'plants', offset: 0 },
    ])
    expect(screen.getByRole('button', { name: 'Растения' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Concurrency in Python' })).toBeNull()
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: a superseded refresh cannot replace rows or correct the offset.
test('a refresh cannot replace the confirmed page during a newer typing pause', async () => {
  const refresh = Promise.withResolvers<ListReply>()
  let refreshing = false
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: ({ search, offset, hasActivity }) => {
      if (hasActivity) return noRecentItems
      if (search === 'plants') return { ok: true, value: { ...normalPage, items: [third] } }
      if (refreshing) return refresh.promise
      return { ok: true, value: { ...normalPage, total: 7, offset: offset ?? 0 } }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('All Courses')
    await click('Page 2')
    const reads = mounted.requests.length
    refreshing = true
    await act(async () => {
      mounted.open({ topic: 'library', cursor: { epoch: 'one', sequence: 1 } })
      await Promise.resolve()
    })
    vi.useFakeTimers()
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: 'plants' } })
    await act(async () => {
      refresh.resolve({ ok: true, value: { ...normalPage, items: [other], total: 2, offset: 0 } })
      await vi.advanceTimersByTimeAsync(249)
    })
    expect(mounted.requests.slice(reads)).toEqual([{ offset: 5 }])
    expect(screen.getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('button', { name: 'Concurrency in Python' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Карты' })).toBeNull()

    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(mounted.requests.slice(reads)).toEqual([{ offset: 5 }, { search: 'plants', offset: 0 }])
    expect(screen.getByRole('button', { name: 'Растения' })).toBeDefined()
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: an equivalent draft resumes queued watch work only once.
test('reverting to an equivalent query releases a refresh queued during the typing pause', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: ({ offset, hasActivity }) => {
      if (hasActivity) return noRecentItems
      return { ok: true, value: { ...normalPage, total: 7, offset: offset ?? 0 } }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('All Courses')
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: 'Computing' } })
    await click('Search')
    await click('Page 2')
    const reads = mounted.requests.length
    vi.useFakeTimers()
    fireEvent.change(field, { target: { value: 'unsent' } })
    await act(async () => {
      mounted.open({ topic: 'library', cursor: { epoch: 'one', sequence: 1 } })
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(mounted.requests.slice(reads)).toEqual([])

    fireEvent.change(field, { target: { value: ' computing ' } })
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(mounted.requests.slice(reads)).toEqual([{ search: 'Computing', offset: 5 }])
    expect(screen.getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe('page')
    expect(field).toHaveProperty('value', ' computing ')
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: clearing the filter must also retire an unsent edit.
test('clearing a no-match search does not dispatch the pending edit', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: ({ search, hasActivity }) => {
      if (hasActivity) return noRecentItems
      return { ok: true, value: search ? { ...normalPage, items: [], total: 0 } : normalPage }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('All Courses')
    vi.useFakeTimers()
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: 'no matches' } })
    await act(() => vi.advanceTimersByTimeAsync(500))
    const reads = mounted.requests.length

    fireEvent.change(field, { target: { value: 'unsent' } })
    await click('Clear search')
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(mounted.requests.slice(reads)).toEqual([{ offset: 0 }])
    expect(field).toHaveProperty('value', '')
    expect(screen.getByRole('button', { name: 'Concurrency in Python' })).toBeDefined()
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: clearing to the submitted query must resume its canceled read.
test('clearing a newer draft resumes the unfinished clearing of the confirmed filter', async () => {
  const clearing = Promise.withResolvers<ListReply>()
  let holdClear = false
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: ({ search, hasActivity }) => {
      if (hasActivity) return noRecentItems
      if (search) return { ok: true, value: { ...normalPage, items: [], total: 0 } }
      if (holdClear) {
        holdClear = false
        return clearing.promise
      }
      return { ok: true, value: normalPage }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('All Courses')
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: 'no matches' } })
    await click('Search')
    vi.useFakeTimers()
    const reads = mounted.requests.length
    holdClear = true
    await click('Clear search')
    fireEvent.change(field, { target: { value: 'unsent' } })
    await click('Clear search')

    expect(mounted.requests.slice(reads)).toEqual([{ offset: 0 }, { offset: 0 }])
    expect(field).toHaveProperty('value', '')
    expect(screen.getByRole('button', { name: 'Concurrency in Python' })).toBeDefined()
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(mounted.requests.slice(reads)).toEqual([{ offset: 0 }, { offset: 0 }])
  } finally {
    unmount()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: search remains available after a failed read in the same view.
test('a submitted query replaces a failed search without retrying its old parameters', async () => {
  const recovered = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: ({ search, hasActivity }) => {
      if (hasActivity) return noRecentItems
      if (search === 'failed')
        return { ok: false, error: { code: 'dsh-learn/storage-unavailable' } }
      if (search === 'plants') return recovered.promise
      return { ok: true, value: normalPage }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    await click('All Courses')
    const field = screen.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(field, { target: { value: 'failed' } })
    await click('Search')
    expect(screen.getByRole('alert').textContent).toContain('Could not load courses.')
    expect(screen.queryByText('Courses: 1')).toBeNull()
    fireEvent.change(field, { target: { value: 'plants' } })
    await click('Search')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Concurrency in Python' })).toBeNull()
    await act(async () => {
      recovered.resolve({ ok: true, value: { ...normalPage, items: [third] } })
      await recovered.promise
    })
    expect(screen.getByRole('button', { name: 'Растения' })).toBeDefined()
    expect(mounted.requests.filter((request) => request.search)).toEqual([
      { search: 'failed', offset: 0 },
      { search: 'plants', offset: 0 },
    ])
  } finally {
    unmount()
    await mounted.dispose()
  }
})
