import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ListReply } from '../../../packages/learn/src/client/host-types.ts'
import { apply } from '../../../packages/learn/src/client/index.ts'
import { LibraryListState } from '../../../packages/learn/src/client/library/list-state.tsx'
import { libraryListStateDictionaries } from '../../../packages/learn/src/client/library/list-state-locale.ts'
import type { CourseListPage } from '../../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from '../axe.ts'
import { mountPlugin, noRecentItems, normalPage } from '../mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

type StateProps = ComponentProps<typeof LibraryListState>
const dictionaries: Record<string, Record<string, string>> = libraryListStateDictionaries
const emptyPage: CourseListPage = {
  items: [],
  total: 0,
  offset: 0,
  limit: 5,
  hasMore: false,
  unreadable: [],
}

function view(overrides: Partial<StateProps> = {}, language = 'en') {
  const defaults: StateProps = {
    t: (key) => dictionaries[language]?.[key] ?? dictionaries.en?.[key] ?? key,
    effectiveQuery: '',
    result: { kind: 'loading' },
    readIntent: { kind: 'initial' },
    showLoading: true,
    libraryEmpty: false,
    onRetry: vi.fn(),
    onClearSearch: vi.fn(),
    children: <p>Ready list content</p>,
  }
  return (
    <>
      <button type="button">View menu</button>
      <h2>Courses</h2>
      <LibraryListState {...defaults} {...overrides} />
    </>
  )
}

// Failure changes library/list-state.tsx or library/list-state-locale.ts, not the native primitive.
test('only the list has one loading indicator and the page read names the requested page', () => {
  const { rerender } = render(view())
  const menu = screen.getByRole('button', { name: 'View menu' })
  menu.focus()
  const label = screen.getByText('Loading courses…')
  const visual = label.closest('[aria-hidden="true"]')
  expect(visual?.querySelector('[data-dsh-learn-skeleton]')?.childElementCount).toBe(3)
  expect(visual?.querySelector('[data-state=ongoing]')).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()

  rerender(view({ readIntent: { kind: 'page', page: 3 } }))
  expect(screen.getByText('Loading page 3…')).toBeDefined()
  rerender(view({ readIntent: { kind: 'page', page: 1 } }))
  expect(screen.getByText('Loading page 1…')).toBeDefined()
  expect(document.activeElement).toBe(menu)
  expect(screen.getByRole('heading', { name: 'Courses' })).toBeDefined()

  rerender(view({ readIntent: { kind: 'page', page: 3 }, showLoading: false }))
  expect(screen.queryByText('Loading page 3…')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts; retry is a single intent.
test('a read error offers a retry without a modal and reports the retained requested page', async () => {
  const onRetry = vi.fn()
  const failed = { kind: 'failed', reason: 'storage-unavailable' } satisfies StateProps['result']
  const { container, rerender } = render(view({ result: failed, onRetry }))
  const initialError = screen.getByRole('alert')
  expect(
    within(initialError).getByRole('heading', { name: 'Could not load courses.' }),
  ).toBeDefined()
  expect(initialError.textContent).toContain('This does not mean your courses are gone.')
  expect(initialError.textContent).not.toContain('Requested page')
  expect(screen.queryByText('Ready list content')).toBeNull()

  rerender(view({ result: failed, readIntent: { kind: 'page', page: 1 }, onRetry }, 'ru'))
  expect(screen.getByRole('alert').textContent).toContain(
    'Запрошена страница 1. Параметры поиска и фильтр сохранены.',
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  const retry = screen.getByRole('button', { name: 'Повторить загрузку' })
  expect(retry).toHaveProperty('type', 'button')
  expect(retry).toHaveProperty('disabled', false)
  retry.focus()
  expect(document.activeElement).toBe(retry)
  fireEvent.click(retry)
  expect(onRetry).toHaveBeenCalledExactlyOnceWith()
  expect(await accessibilityViolations(container)).toEqual([])
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts: fatal is not retried.
test.each([
  ['ru', 'Не удалось запустить библиотеку.'],
  ['fr', 'Could not start the library.'],
])('a fatal startup error is localized without a retry (%s)', (language, message) => {
  render(view({ result: { kind: 'fatal' }, readIntent: { kind: 'page', page: 3 } }, language))
  expect(screen.getByRole('alert').textContent).toBe(message)
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts: only proof gives LIB-22.
test('distinguishes confirmed empty library, empty view and populated results', () => {
  const result = { kind: 'ready', page: emptyPage } satisfies StateProps['result']
  const { rerender } = render(view({ result, libraryEmpty: true }, 'ru'))
  expect(screen.getByRole('heading', { name: 'Курсов пока нет' })).toBeDefined()
  expect(screen.getByText('Создайте или установите курс в чате DSH.')).toBeDefined()
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()

  rerender(view({ result }, 'ru'))
  expect(screen.getByRole('heading', { name: 'Здесь пока нет курсов' })).toBeDefined()
  expect(screen.getByRole('button', { name: 'View menu' })).toBeDefined()
  expect(screen.queryByText('Создайте или установите курс в чате DSH.')).toBeNull()

  const populatedPage: CourseListPage = {
    ...emptyPage,
    total: 1,
    items: [
      {
        courseId: 'algebra',
        title: 'Algebra',
        shortDescription: null,
        icon: null,
        section: 'in-progress',
        metrics: {
          score: 0,
          maxScore: 0,
          preparedMaxScore: 0,
          passThreshold: 0,
          progressPercent: 0,
          passed: false,
          thresholdReachable: true,
        },
        counts: { modules: 1, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
        canContinue: false,
        awaitingDiagnostic: false,
        currentLesson: null,
        lastActivityAt: null,
        createdAt: '2026-01-01',
      },
    ],
  }
  rerender(view({ result: { kind: 'ready', page: populatedPage } }, 'ru'))
  expect(screen.getByText('Ready list content')).toBeDefined()
  expect(screen.getAllByRole('heading')).toEqual([screen.getByRole('heading', { name: 'Courses' })])
  expect(screen.queryByRole('status')).toBeNull()
})

// Failure changes library/list-state.tsx or library/list-state-locale.ts: preserve the visible query.
test('no search matches quote the effective query as text and forward only the clear intent', () => {
  const onClearSearch = vi.fn()
  const onRetry = vi.fn()
  const { container } = render(
    view(
      {
        result: { kind: 'ready', page: emptyPage },
        effectiveQuery: '$& <b>Теория</b>',
        libraryEmpty: true,
        onClearSearch,
        onRetry,
      },
      'ru',
    ),
  )
  expect(screen.getByRole('heading', { name: 'Ничего не найдено' })).toBeDefined()
  expect(screen.getByText('Запрос: «$& <b>Теория</b>»')).toBeDefined()
  expect(container.querySelector('b')).toBeNull()
  expect(screen.queryByText('Курсов пока нет')).toBeNull()
  expect(screen.queryByText('Ready list content')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Очистить поиск' }))
  expect(onClearSearch).toHaveBeenCalledExactlyOnceWith()
  expect(onRetry).not.toHaveBeenCalled()
})

// Failure changes library/list-state.tsx: the list owns where readable and unreadable content fits.
test('unreadable courses stay visible and are never called a wholly empty library', () => {
  const result = {
    kind: 'ready',
    page: {
      ...emptyPage,
      unreadable: [{ courseId: 'damaged', title: 'Geometry', problem: 'damaged' }],
    },
  } satisfies StateProps['result']
  const { rerender } = render(view({ result, libraryEmpty: true }))
  expect(screen.getByText('Ready list content')).toBeDefined()
  expect(screen.queryByRole('heading', { name: /no courses/i })).toBeNull()

  rerender(view({ result, effectiveQuery: 'algebra' }))
  expect(screen.getByRole('heading', { name: 'No results found' })).toBeDefined()
  expect(screen.getByText('Ready list content')).toBeDefined()
})

const opened = { topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false } as const
const fullPage = {
  ...normalPage,
  total: 6,
  hasMore: true,
  items: normalPage.items.flatMap((item) => [
    item,
    ...['Syntax', 'Functions', 'Objects', 'Types'].map((title) => ({
      ...item,
      courseId: title,
      title,
    })),
  ]),
} satisfies CourseListPage

// Failure changes the list presentation in panel.tsx, library/list-state.tsx or library/window.ts.
test('a late first list failure is not empty and a quick exact retry never shows a status', async () => {
  const first = Promise.withResolvers<ListReply>()
  const retry = Promise.withResolvers<ListReply>()
  const read = vi.fn<() => Promise<ListReply>>()
  read.mockReturnValueOnce(first.promise).mockReturnValueOnce(retry.promise)
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => (request.hasActivity ? noRecentItems : read()),
  })
  const Copy = mounted.tab.component
  try {
    vi.useFakeTimers()
    render(<Copy visible />)
    await act(async () => {
      mounted.open(opened)
      await Promise.resolve()
    })
    const library = within(screen.getByRole('region', { name: 'Courses' }))
    const heading = library.getByRole('heading', { name: 'My Learning' })
    const menu = library.getByRole('navigation', { name: 'Library views' })
    expect(mounted.requests[0]).toEqual({ section: 'in-progress', offset: 0 })
    const status = library.getByRole('status')
    expect(status.textContent).toBe('')
    await act(() => vi.advanceTimersByTimeAsync(179))
    expect(status.textContent).toBe('')
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(library.getByRole('status')).toBe(status)
    expect(status.textContent).toBe('Loading courses…')
    expect(within(menu).queryByRole('status')).toBeNull()

    await act(async () => {
      first.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
      await first.promise
    })
    const alert = within(library.getByRole('alert'))
    expect(alert.getByRole('heading', { name: 'Could not load courses.' })).toBeDefined()
    expect(
      alert.getByText('The list is unavailable. This does not mean your courses are gone.'),
    ).toBeDefined()
    expect(library.queryByRole('heading', { name: /no courses/i })).toBeNull()
    expect(library.queryByRole('status')).toBeNull()

    fireEvent.click(library.getByRole('button', { name: 'Retry loading' }))
    const retryStatus = library.getByRole('status')
    expect(retryStatus.textContent).toBe('')
    await act(() => vi.advanceTimersByTimeAsync(179))
    expect(retryStatus.textContent).toBe('')
    await act(async () => {
      retry.resolve({ ok: true, value: normalPage })
      await retry.promise
    })
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(library.getByRole('button', { name: 'Concurrency in Python' })).toBeDefined()
    expect(library.getByRole('heading', { name: 'My Learning' })).toBe(heading)
    expect(library.getByRole('navigation', { name: 'Library views' })).toBe(menu)
    expect(library.queryByRole('status')).toBeNull()
    expect(library.queryByRole('alert')).toBeNull()
    expect(mounted.requests.filter((request) => !request.hasActivity)).toEqual([
      { section: 'in-progress', offset: 0 },
      { section: 'in-progress', offset: 0 },
    ])
  } finally {
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// panel.tsx and course-items.tsx own the above-row slot across full and short pages.
test('keeps the confirmed list with its original controls for a slow read of another page', async () => {
  const pending = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      return request.offset === 5 ? pending.promise : { ok: true, value: fullPage }
    },
  })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  try {
    await act(async () => {
      mounted.open(opened)
      await Promise.resolve()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'All Courses' }))
      await Promise.resolve()
    })
    const menu = screen.getByRole('navigation', { name: 'Library views' })
    const heading = screen.getByRole('heading', { name: 'All Courses' })
    const search = screen.getByRole('textbox', { name: 'Search by course title' })
    const pager = screen.getByRole('navigation', { name: 'Course pages' })
    const row = screen.getByRole('button', { name: 'Concurrency in Python' })
    const rows = screen.getByRole('list', { name: 'Courses' })
    expect(screen.getByRole('search').compareDocumentPosition(pager)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
    expect(pager.nextElementSibling).toBe(rows)
    expect(within(pager).getByText('1–5 of 6 · Page 1 of 2')).toBeDefined()
    const target = within(pager).getByRole('button', { name: 'Page 2' })
    vi.useFakeTimers()
    target.focus()
    fireEvent.click(target)
    expect(mounted.requests.at(-1)).toEqual({ offset: 5 })
    await act(() => vi.advanceTimersByTimeAsync(180))
    expect(screen.getByRole('button', { name: 'Concurrency in Python' })).toBe(row)
    expect(screen.getByText('Courses: 6')).toBeDefined()
    expect(screen.getByRole('navigation', { name: 'Library views' })).toBe(menu)
    expect(screen.getByRole('heading', { name: 'All Courses' })).toBe(heading)
    expect(screen.getByRole('textbox', { name: 'Search by course title' })).toBe(search)
    expect(screen.getByRole('navigation', { name: 'Course pages' })).toBe(pager)
    expect(within(rows).getAllByRole('listitem')).toHaveLength(5)
    expect(within(pager).getByRole('button', { name: 'Page 1', current: 'page' })).toBeDefined()
    expect(document.activeElement).toBe(target)
    expect(screen.queryByRole('status')).toBeNull()

    const items = normalPage.items.map((item) => ({ ...item, title: 'Numerical methods' }))
    await act(async () => {
      pending.resolve({ ok: true, value: { ...fullPage, offset: 5, hasMore: false, items } })
      await pending.promise
    })
    expect(screen.queryByRole('button', { name: 'Concurrency in Python' })).toBeNull()
    const newRow = screen.getByRole('button', { name: 'Numerical methods' })
    expect(newRow.closest('[data-dsh-learn-arrival]')).toBeNull()
    expect(within(pager).getByRole('button', { name: 'Page 2', current: 'page' })).toBeDefined()
    expect(within(pager).getByText('6–6 of 6 · Page 2 of 2')).toBeDefined()
    expect(pager.nextElementSibling).toBe(rows)
    expect(within(rows).getAllByRole('listitem')).toHaveLength(1)
    expect(mounted.requests.filter((request) => request.offset === 5)).toEqual([{ offset: 5 }])
  } finally {
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// CourseItems must not hide a confirmed pager when a removal filters the only visible row.
test('keeps the last-page controls usable while rereading after removal of its sole row', async () => {
  const reread = Promise.withResolvers<ListReply>()
  const lastPage = {
    ...fullPage,
    offset: 5,
    hasMore: false,
    items: normalPage.items.map((item) => ({
      ...item,
      courseId: 'numerical-methods',
      title: 'Numerical methods',
    })),
  }
  let removed = false
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      if (request.offset === 5) return removed ? reread.promise : { ok: true, value: lastPage }
      const page = removed ? { ...fullPage, total: 5, hasMore: false } : fullPage
      return { ok: true, value: page }
    },
  })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  try {
    await act(async () => {
      mounted.open(opened)
      await Promise.resolve()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Page 2' }))
      await Promise.resolve()
    })
    const heading = screen.getByRole('heading', { name: 'Learning now' })
    const pager = screen.getByRole('navigation', { name: 'Course pages' })
    const range = within(pager).getByText('6–6 of 6 · Page 2 of 2')
    const previous = within(pager).getByRole('button', { name: 'Previous page' })
    expect(screen.getByRole('button', { name: 'Numerical methods' })).toBeDefined()
    previous.focus()

    removed = true
    await act(async () => {
      mounted.open({
        topic: 'course-removed',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: 'numerical-methods',
      })
      await Promise.resolve()
    })
    expect(mounted.requests.filter((request) => request.offset === 5)).toEqual([
      { section: 'in-progress', offset: 5 },
      { section: 'in-progress', offset: 5 },
    ])
    expect(screen.queryByRole('button', { name: 'Numerical methods' })).toBeNull()
    expect(screen.queryByRole('list', { name: 'Learning now' })).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Course pages' })).toBe(pager)
    expect(screen.getByRole('heading', { name: 'Learning now' })).toBe(heading)
    expect(heading.nextElementSibling).toBe(pager)
    expect(within(pager).getByText('6–6 of 6 · Page 2 of 2')).toBe(range)
    expect(within(pager).getByRole('button', { name: 'Page 2', current: 'page' })).toBeDefined()
    expect(document.activeElement).toBe(previous)

    await act(async () => {
      fireEvent.click(previous)
      await Promise.resolve()
    })
    expect(mounted.requests.filter((request) => !request.hasActivity).at(-1)).toEqual({
      section: 'in-progress',
      offset: 0,
    })
    expect(screen.queryByRole('navigation', { name: 'Course pages' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Learning now' })).toBe(heading)
    const restored = screen.getByRole('list', { name: 'Learning now' })
    expect(within(restored).getAllByRole('listitem')).toHaveLength(5)
  } finally {
    await mounted.dispose()
  }
})

// panel.tsx owns the count and pager projection; exact Retry goes through the mounted read seam.
test('a refused filtered page hides the count and exact Retry can return a single page', async () => {
  const refusal = Promise.withResolvers<ListReply>()
  const retry = Promise.withResolvers<ListReply>()
  const loadPageTwo = vi.fn<() => Promise<ListReply>>()
  loadPageTwo.mockReturnValueOnce(refusal.promise).mockReturnValueOnce(retry.promise)
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      if (request.offset === 5) return loadPageTwo()
      return { ok: true, value: request.search === 'missing' ? emptyPage : fullPage }
    },
  })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  try {
    await act(async () => {
      mounted.open(opened)
      await Promise.resolve()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'In Progress' }))
      await Promise.resolve()
    })
    const menu = screen.getByRole('navigation', { name: 'Library views' })
    const form = screen.getByRole('search')
    const search = within(form).getByRole('textbox')
    await act(async () => {
      fireEvent.change(search, { target: { value: 'Python' } })
      fireEvent.submit(form)
      await Promise.resolve()
    })
    const count = screen.getByText('Courses: 6')
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }))
    await act(async () => {
      refusal.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
      await refusal.promise
    })
    expect(screen.getByRole('alert').textContent).toContain(
      'Requested page 2. Your search and filter have been kept.',
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('search')).toBe(form)
    expect(within(form).getByRole('textbox')).toBe(search)
    expect(search).toHaveProperty('value', 'Python')
    expect(count.isConnected).toBe(true)
    expect(count.textContent).toBe('')
    expect(screen.queryByRole('navigation', { name: 'Course pages' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Retry loading' }))
    expect(mounted.requests.filter((request) => request.offset === 5)).toEqual([
      { section: 'in-progress', search: 'Python', offset: 5 },
      { section: 'in-progress', search: 'Python', offset: 5 },
    ])
    await act(async () => {
      retry.resolve({ ok: true, value: normalPage })
      await retry.promise
    })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Courses: 1')).toBe(count)
    expect(screen.queryByRole('navigation', { name: 'Course pages' })).toBeNull()

    await act(async () => {
      fireEvent.change(search, { target: { value: 'missing' } })
      fireEvent.submit(form)
      await Promise.resolve()
    })
    expect(screen.getByText('Courses: 0')).toBe(count)
    expect(screen.getByRole('heading', { name: 'No results found' })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Course pages' })).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Library views' })).toBe(menu)
    expect(within(screen.getByRole('search')).getByRole('textbox')).toBe(search)
  } finally {
    await mounted.dispose()
  }
})

// course-items.tsx and course-items-style.ts own the reserved region, not the recent read.
test('two delayed activity cards fill the reserved area above the same learning controls', async () => {
  const recent = Promise.withResolvers<ListReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => (request.hasActivity ? recent.promise : { ok: true, value: fullPage }),
  })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  try {
    await act(async () => {
      mounted.open(opened)
      await Promise.resolve()
    })
    const menu = screen.getByRole('navigation', { name: 'Library views' })
    const heading = screen.getByRole('heading', { name: 'Learning now' })
    const pager = screen.getByRole('navigation', { name: 'Course pages' })
    const rows = screen.getByRole('list', { name: 'Learning now' })
    const next = within(pager).getByRole('button', { name: 'Next page' })
    expect(screen.queryByRole('list', { name: 'Recent courses' })).toBeNull()
    expect(screen.queryByRole('search')).toBeNull()
    expect(heading.nextElementSibling).toBe(pager)
    expect(pager.nextElementSibling).toBe(rows)
    const region = heading.previousElementSibling
    expect(region?.textContent).toBe('')
    next.focus()

    const items = normalPage.items.flatMap((item) => [
      {
        ...item,
        lastActivityAt: '2026-03-02T10:00:00Z',
        currentLesson: {
          lesson: { moduleId: 'async', lessonId: 'await', number: '2.1', title: 'Await' },
          completedSteps: 2,
          totalSteps: 6,
          nextLessonTitle: null,
        },
        metrics: { ...item.metrics, progressPercent: 16, score: 18, maxScore: 100 },
      },
      {
        ...item,
        courseId: 'Syntax',
        title: 'Syntax',
        lastActivityAt: '2026-03-01T10:00:00Z',
        currentLesson: {
          lesson: { moduleId: 'language', lessonId: 'groups', number: '1.2', title: 'Groups' },
          completedSteps: 3,
          totalSteps: 3,
          nextLessonTitle: 'Grouping alternatives',
        },
      },
    ])
    await act(async () => {
      recent.resolve({ ok: true, value: { ...emptyPage, total: 2, limit: 2, items } })
      await recent.promise
    })
    const cards = screen.getByRole('list', { name: 'Recent courses' })
    expect(cards.parentElement).toBe(region)
    expect(within(cards).getByText('2.1 Await')).toBeDefined()
    expect(within(cards).getByText('Completed 2 of 6 steps in the lesson')).toBeDefined()
    expect(within(cards).getByText('1.2 Groups')).toBeDefined()
    expect(within(cards).getByText('Next lesson: Grouping alternatives')).toBeDefined()
    expect(within(cards).queryByText('Completed 3 of 3 steps in the lesson')).toBeNull()
    expect(within(cards).getByText('Materials: 16%')).toBeDefined()
    expect(within(cards).getByText('Points: 18 of 100')).toBeDefined()
    expect(
      within(cards)
        .getAllByRole('heading')
        .map((item) => item.textContent),
    ).toEqual(['Concurrency in Python', 'Syntax'])
    expect(screen.getByRole('heading', { name: 'Learning now' })).toBe(heading)
    expect(heading.nextElementSibling).toBe(pager)
    expect(pager.nextElementSibling).toBe(rows)
    expect(screen.getByRole('navigation', { name: 'Library views' })).toBe(menu)
    expect(document.activeElement).toBe(next)
    expect(within(rows).getByRole('button', { name: 'Concurrency in Python' })).toBeDefined()
    expect(within(rows).getByRole('button', { name: 'Syntax' })).toBeDefined()
    expect(within(rows).getAllByRole('listitem')).toHaveLength(5)
    expect(mounted.requests).toEqual([
      { section: 'in-progress', offset: 0 },
      { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
    ])
  } finally {
    await mounted.dispose()
  }
})
