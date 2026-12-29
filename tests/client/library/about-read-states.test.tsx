import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { CourseReply, LibraryRemote } from '../../../packages/learn/src/client/host-types.ts'
import { apply } from '../../../packages/learn/src/client/index.ts'
import type { ChangeEvent, CourseView } from '../../../packages/learn/src/host/types.ts'
import { mountPlugin, noRecentItems, normalPage } from '../mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

const opened = { topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false } as const
const fixtureRow = normalPage.items[0]
if (!fixtureRow) throw new Error('Missing course fixture')
const row = { ...fixtureRow, shortDescription: 'Threads and tasks' }
const confirmed: CourseView = {
  courseId: row.courseId,
  title: 'Confirmed view',
  shortDescription: null,
  icon: null,
  description: null,
  section: 'in-progress',
  metrics: row.metrics,
  counts: { modules: 3, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
  rules: { passThreshold: 0, attemptLimit: null, countingRule: 'best' },
  topics: [],
  canContinue: false,
  awaitingDiagnostic: false,
  changeNumber: 8,
}

const listReply: NonNullable<Parameters<typeof mountPlugin>[1]['list']> = (request) =>
  request.hasActivity ? noRecentItems : { ok: true, value: { ...normalPage, items: [row] } }

async function ready(mounted: Awaited<ReturnType<typeof mountPlugin>>) {
  await act(async () => {
    mounted.open(opened)
    await Promise.resolve()
  })
}

// Failure changes the About presenter or presentation lifetime in library/window.ts.
test('announces a delayed About read once and transfers only its visual wait', async () => {
  const read = Promise.withResolvers<CourseReply>()
  const retry = Promise.withResolvers<CourseReply>()
  const readCourse = vi.fn<LibraryRemote['getCourse']>()
  readCourse.mockReturnValueOnce(read.promise).mockReturnValueOnce(retry.promise)
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const listed = {
    ...row,
    counts: { modules: 4, preparedModules: 2, preparedLessons: 7, preparedSteps: 23 },
    metrics: { ...row.metrics, progressPercent: 16, score: 18, maxScore: 100, passThreshold: 60 },
  }
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) =>
      request.hasActivity ? noRecentItems : { ok: true, value: { ...normalPage, items: [listed] } },
    readCourse,
  })
  const Copy = mounted.tab.component
  const first = render(<Copy visible />)
  const peer = render(<Copy visible />)
  try {
    await ready(mounted)
    vi.useFakeTimers()
    fireEvent.click(within(first.container).getByRole('button', { name: row.title }))
    const pages = screen.getAllByRole('region', { name: 'About the Course' })
    expect(pages).toHaveLength(2)
    for (const page of pages) {
      const about = within(page)
      expect(about.getByRole('heading', { name: 'Concurrency in Python' })).toBeDefined()
      expect(about.getByText('Threads and tasks')).toBeDefined()
      expect(about.getByText('Description')).toBeDefined()
      expect(about.getByRole('heading', { name: 'The course includes' })).toBeDefined()
      expect(about.getByText('Prepared 2 of 4 modules')).toBeDefined()
      expect(about.getByText('7 prepared lessons')).toBeDefined()
      expect(about.getByText('23 prepared steps')).toBeDefined()
      expect(about.getByText('Passing threshold: 60 / 100 points')).toBeDefined()
      expect(about.getByText('Points: 18 of 100')).toBeDefined()
      expect(about.getByText('Materials: 16%')).toBeDefined()
      expect(about.queryByText('No description has been added yet')).toBeNull()
    }
    const firstStatus = within(first.container).getByRole('status')
    const peerStatus = within(peer.container).getByRole('status')
    expect(firstStatus.textContent).toBe('')
    expect(peerStatus.textContent).toBe('')
    await act(() => vi.advanceTimersByTimeAsync(179))
    expect(firstStatus.textContent).toBe('')
    hidden.mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(firstStatus.textContent).toBe('')
    expect(peerStatus.textContent).toBe('')
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    const firstAbout = within(first.container).getByRole('region', { name: 'About the Course' })
    expect(within(first.container).getByRole('status')).toBe(firstStatus)
    expect(firstStatus.textContent).toBe('Loading description')
    expect(peerStatus.textContent).toBe('')
    expect(
      within(firstAbout).getByText('Loading description').closest('[aria-hidden=true]'),
    ).not.toBeNull()
    first.rerender(<Copy visible={false} />)
    const peerAbout = within(peer.container).getByRole('region', { name: 'About the Course' })
    expect(within(peer.container).getByRole('status')).toBe(peerStatus)
    expect(firstStatus.textContent).toBe('')
    expect(peerStatus.textContent).toBe('')
    expect(within(firstAbout).queryByText('Loading description')).toBeNull()
    expect(
      within(peerAbout).getByText('Loading description').closest('[aria-hidden=true]'),
    ).not.toBeNull()

    await act(async () => {
      read.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
      await read.promise
    })
    expect(screen.queryByRole('status')).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
    fireEvent.click(within(peerAbout).getByRole('button', { name: 'Retry loading' }))
    const retryStatus = within(peer.container).getByRole('status')
    expect(retryStatus.textContent).toBe('')
    await act(() => vi.advanceTimersByTimeAsync(180))
    expect(within(peer.container).getByRole('status')).toBe(retryStatus)
    expect(retryStatus.textContent).toBe('Loading description')
    expect(within(peerAbout).queryByRole('alert')).toBeNull()
    await act(async () => {
      retry.resolve({ ok: true, value: confirmed })
      await retry.promise
    })
    expect(within(peerAbout).getByRole('heading', { name: 'Confirmed view' })).toBeDefined()
    expect(screen.queryByRole('status')).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
    expect(mounted.rawRequests).toEqual([{ after: null }])
  } finally {
    hidden.mockRestore()
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: Back and disposal end the abandoned presentation lifetime.
test('Back and a different About target cannot inherit an old deadline or a late reply', async () => {
  const first = Promise.withResolvers<CourseReply>()
  const next = Promise.withResolvers<CourseReply>()
  const second = {
    ...row,
    courseId: 'course-b',
    title: 'Numerical methods',
    shortDescription: null,
  }
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) =>
      request.hasActivity
        ? noRecentItems
        : { ok: true, value: { ...normalPage, total: 2, items: [row, second] } },
    readCourse: ({ courseId }) => (courseId === 'course-a' ? first.promise : next.promise),
  })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  let disposed = false
  try {
    await ready(mounted)
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Concurrency in Python' }))
    await act(() => vi.advanceTimersByTimeAsync(100))
    fireEvent.click(screen.getByRole('button', { name: 'Back to Courses' }))
    expect(screen.queryByRole('region', { name: 'About the Course' })).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Numerical methods' }))
    await act(async () => {
      first.resolve({ ok: true, value: confirmed })
      await vi.advanceTimersByTimeAsync(179)
    })
    const about = within(screen.getByRole('region', { name: 'About the Course' }))
    expect(about.getByRole('heading', { name: 'Numerical methods' })).toBeDefined()
    expect(about.queryByRole('heading', { name: 'Confirmed view' })).toBeNull()
    expect(about.queryByText('Threads and tasks')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('')
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-b' }])

    await act(() => mounted.dispose())
    disposed = true
    await act(async () => {
      next.resolve({
        ok: true,
        value: { ...confirmed, courseId: 'course-b', title: 'Late course' },
      })
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(screen.getByRole('status').textContent).toBe('')
    expect(screen.queryByRole('heading', { name: 'Late course' })).toBeNull()
  } finally {
    vi.useRealTimers()
    if (!disposed) await mounted.dispose()
  }
})

// Failure changes library/api.ts (typed outcome), window.ts (read identity), or about-page.tsx
// and about-state-copy.ts (fallback and retry affordance).
test.each([
  { listed: row, label: 'with a short description' },
  { listed: { ...row, shortDescription: null }, label: 'without a short description' },
])('retains the row and retries unavailable storage ($label)', async ({ listed }) => {
  const retried = Promise.withResolvers<CourseReply>()
  const read = vi.fn<LibraryRemote['getCourse']>()
  read.mockResolvedValueOnce({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  read.mockReturnValueOnce(retried.promise)
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) =>
      request.hasActivity ? noRecentItems : { ok: true, value: { ...normalPage, items: [listed] } },
    readCourse: read,
  })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  try {
    await ready(mounted)
    const calls = [...mounted.calls]
    fireEvent.click(screen.getByRole('button', { name: row.title }))
    const about = within(screen.getByRole('region', { name: 'О курсе' }))
    const alert = await about.findByRole('alert')
    const failed = within(alert).getByRole('heading', { name: 'Описание не загрузилось' })
    expect(about.getByText('1 модуль')).toBeDefined()
    expect(about.getByRole('heading', { name: 'В курс входят' })).toBeDefined()
    expect(about.queryByText('Описание пока не добавлено')).toBeNull()
    expect(about.queryByRole('heading', { name: 'Темы курса' })).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
    const retry = about.getByRole('button', { name: 'Повторить загрузку' })
    expect(retry.getAttribute('aria-disabled')).toBe('false')
    vi.useFakeTimers()
    retry.focus()
    fireEvent.click(retry)
    expect(about.getByRole('button', { name: 'Повторить загрузку' })).toBe(retry)
    expect(retry.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(retry)
    expect(about.getByRole('alert').textContent).toContain('Описание не загрузилось')
    expect(about.getByText('1 модуль')).toBeDefined()
    const status = screen.getByRole('status')
    expect(status.textContent).toBe('')
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
    await act(async () => {
      fireEvent.click(retry)
      await Promise.resolve()
    })
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
    expect(document.activeElement).toBe(retry)
    await act(() => vi.advanceTimersByTimeAsync(180))
    expect(screen.getByRole('status')).toBe(status)
    expect(status.textContent).toBe('Загрузка описания')
    expect(about.queryByRole('alert')).toBeNull()
    // Keep the previous message available to size the retry slot, but no longer announce it.
    expect(about.getByText('Описание не загрузилось')).toBe(failed)
    expect(about.queryByRole('heading', { name: 'Описание не загрузилось' })).toBeNull()
    expect(about.getAllByText('Загрузка описания')).toHaveLength(1)
    expect(about.getByRole('button', { name: 'Повторить загрузку' })).toBe(retry)
    expect(retry.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(retry)
    expect(about.getByText('1 модуль')).toBeDefined()
    await act(async () => {
      retried.resolve({ ok: true, value: confirmed })
      await retried.promise
    })
    expect(about.getByRole('heading', { name: 'Confirmed view' })).toBeDefined()
    expect(about.getByText('3 модуля')).toBeDefined()
    expect(about.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
    expect(mounted.calls).toEqual(calls)
  } finally {
    vi.useRealTimers()
    await mounted.dispose()
  }
})

// Failure changes library/api.ts or window.ts: an internal reply alone is not an outage.
test('does not offer Retry or dispatch another read for an internal error while the stream is healthy', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: listReply,
    readCourse: () => Promise.resolve({ ok: false, error: { code: 'gateway/internal' } }),
  })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  try {
    await ready(mounted)
    fireEvent.click(screen.getByRole('button', { name: row.title }))
    const about = within(screen.getByRole('region', { name: 'About the Course' }))
    const alert = await about.findByRole('alert')
    expect(
      within(alert).getByRole('heading', { name: 'The description did not load' }),
    ).toBeDefined()
    expect(about.getByText('1 module')).toBeDefined()
    expect(about.queryByRole('button', { name: 'Retry loading' })).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
  } finally {
    await mounted.dispose()
  }
})

const cursor = (sequence: number) => ({ epoch: 'one', sequence })

// Failure changes watch-changes.ts (matching topics) or library/window.ts (queued refreshes and
// accepted revision), not the Remote service or watching carrier.
test('preserves confirmed facts across failures, ignores older responses, and follows a mid-read invalidation', async () => {
  const firstRefresh = Promise.withResolvers<CourseReply>()
  const finalRefresh = Promise.withResolvers<CourseReply>()
  const read = vi.fn<LibraryRemote['getCourse']>()
  read.mockResolvedValueOnce({ ok: true, value: confirmed })
  read.mockResolvedValueOnce({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  read.mockResolvedValueOnce({
    ok: true,
    value: { ...confirmed, title: 'Older result', changeNumber: 7 },
  })
  read.mockReturnValueOnce(firstRefresh.promise)
  read.mockReturnValueOnce(finalRefresh.promise)
  const mounted = await mountPlugin(apply, { language: 'en', list: listReply, readCourse: read })
  const Copy = mounted.tab.component
  render(<Copy visible />)
  const send = async (frame: ChangeEvent) => {
    await act(async () => {
      mounted.open(frame)
      await Promise.resolve()
    })
  }
  try {
    await ready(mounted)
    fireEvent.click(screen.getByRole('button', { name: row.title }))
    const region = screen.getByRole('region', { name: 'About the Course' })
    const about = within(region)
    const retained = await about.findByRole('heading', { name: 'Confirmed view' })
    const summary = about.getByText('The course includes')
    await send({ topic: 'course', cursor: cursor(1), courseId: 'other', changeNumber: 14 })
    await send({
      topic: 'preparation',
      cursor: cursor(2),
      courseId: 'other',
      moduleId: 'm',
      caption: 'preparing',
    })
    expect(mounted.courseRequests).toHaveLength(1)

    await send({
      topic: 'preparation',
      cursor: cursor(3),
      courseId: 'course-a',
      moduleId: 'm',
      caption: 'preparing',
    })
    expect(about.getByRole('alert').textContent).toContain('The description did not load')
    expect(about.getByText('3 modules')).toBeDefined()
    expect(about.getByText('The course includes')).toBe(summary)
    fireEvent.click(about.getByRole('button', { name: 'Retry loading' }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(about.getByRole('heading', { name: 'Confirmed view' })).toBe(retained)
    expect(about.queryByRole('heading', { name: 'Older result' })).toBeNull()
    expect(about.getByRole('alert').textContent).toContain('The description did not load')
    expect(region.querySelector('[data-dsh-learn-arrival]')).toBeNull()

    await send({ topic: 'progress', cursor: cursor(4), courseId: 'course-a', stepId: 'step' })
    await send({ topic: 'lessons-opened', cursor: cursor(5), courseId: 'course-a' })
    await send({ topic: 'course', cursor: cursor(6), courseId: 'course-a', changeNumber: 8 })
    expect(mounted.courseRequests).toHaveLength(4)
    await act(async () => {
      firstRefresh.resolve({ ok: true, value: { ...confirmed, title: 'Superseded result' } })
      await firstRefresh.promise
    })
    expect(about.getByRole('heading', { name: 'Confirmed view' })).toBe(retained)
    expect(mounted.courseRequests).toEqual(
      Array.from({ length: 5 }, () => ({ courseId: 'course-a' })),
    )
    await act(async () => {
      finalRefresh.resolve({
        ok: true,
        value: { ...confirmed, title: 'Current equal-number result' },
      })
      await finalRefresh.promise
    })
    expect(about.getByRole('heading', { name: 'Current equal-number result' })).toBeDefined()
    expect(about.queryByRole('alert')).toBeNull()
    expect(region.querySelector('[data-dsh-learn-arrival]')?.matches('.dsh-learn-about-body')).toBe(
      true,
    )
    expect(mounted.rawRequests).toEqual([{ after: null }])
  } finally {
    await mounted.dispose()
  }
})

// Failure changes library/api.ts or window.ts (lost selection and last valid page), or panel.tsx
// and about-state-copy.ts (notice and focus on return).
test.each([
  ['dsh-learn/course-not-found', 'Курс не найден или уже удалён'],
  ['dsh-learn/course-deleting', 'Курс удаляется'],
])(
  'returns to the refreshed saved view when an invalidated read returns %s',
  async (code, notice) => {
    const held = Promise.withResolvers<CourseReply>()
    const survivor = { ...row, courseId: 'survivor', title: 'Concurrency essentials' }
    let removed = false
    const mounted = await mountPlugin(apply, {
      language: 'ru',
      list: (request) => {
        if (request.hasActivity) return noRecentItems
        const value = removed
          ? { ...normalPage, items: [survivor] }
          : { ...normalPage, items: [row], total: 6, offset: request.offset ?? 0 }
        return { ok: true, value }
      },
      readCourse: () => held.promise,
    })
    const Copy = mounted.tab.component
    render(<Copy visible />)
    try {
      await ready(mounted)
      fireEvent.click(screen.getByRole('button', { name: 'Все курсы' }))
      const query = screen.getByRole('textbox')
      fireEvent.change(query, { target: { value: 'Concurrency' } })
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Искать' }))
        await Promise.resolve()
      })
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Страница 2' }))
        await Promise.resolve()
      })
      const source = screen.getByRole('button', { name: row.title })
      fireEvent.click(source)
      await act(async () => {
        const event: ChangeEvent = {
          topic: 'preparation',
          cursor: cursor(1),
          courseId: 'course-a',
          moduleId: 'm',
          caption: 'preparing',
        }
        mounted.open(event)
        await Promise.resolve()
      })
      expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
      removed = true
      const reads = mounted.requests.length
      const error = { code, details: { courseId: 'course-a' } }
      await act(async () => {
        held.resolve({ ok: false, error })
        await held.promise
      })
      expect(screen.queryByRole('region', { name: 'О курсе' })).toBeNull()
      expect(screen.getByText(notice)).toBeDefined()
      expect(mounted.requests.slice(reads)).toEqual([{ offset: 5, search: 'Concurrency' }])
      expect(screen.getByRole('heading', { name: 'Все курсы' })).toBeDefined()
      expect(screen.getByDisplayValue('Concurrency')).toBe(query)
      expect(screen.queryByRole('button', { name: 'Страница 2' })).toBeNull()
      expect(screen.getByRole('button', { name: 'Concurrency essentials' })).toBeDefined()
      expect(source.isConnected).toBe(false)
      expect(document.activeElement).not.toBe(source)
      expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
    } finally {
      await mounted.dispose()
    }
  },
)

// Failure changes library/api.ts or about-page.tsx and about-state-copy.ts (record guidance),
// or library/window.ts if a failed refresh exposes the old content as still readable.
test.each([
  ['record-damaged', 'Запись курса повреждена.'],
  ['record-newer', 'Обновите плагин DSH Learn, чтобы прочитать этот курс.'],
])(
  'does not present a required %s record as retryable or a successful absence',
  async (reason, detail) => {
    const error = {
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'course', id: 'course-a', reason },
    }
    const read = vi.fn<LibraryRemote['getCourse']>()
    read.mockResolvedValueOnce({ ok: true, value: confirmed })
    read.mockResolvedValueOnce({ ok: false, error })
    const mounted = await mountPlugin(apply, { language: 'ru', list: listReply, readCourse: read })
    const Copy = mounted.tab.component
    render(<Copy visible />)
    try {
      await ready(mounted)
      fireEvent.click(screen.getByRole('button', { name: row.title }))
      const about = within(screen.getByRole('region', { name: 'О курсе' }))
      await about.findByRole('heading', { name: 'Confirmed view' })
      await act(async () => {
        const event: ChangeEvent = {
          topic: 'course',
          cursor: cursor(1),
          courseId: 'course-a',
          changeNumber: 9,
        }
        mounted.open(event)
        await Promise.resolve()
      })
      const alert = within(about.getByRole('alert'))
      expect(alert.getByRole('heading', { name: 'Курс не удалось прочитать' })).toBeDefined()
      expect(alert.getByText(detail)).toBeDefined()
      expect(about.queryByRole('button', { name: 'Повторить загрузку' })).toBeNull()
      expect(about.queryByText('В курс входят')).toBeNull()
      expect(about.queryByText('Описание пока не добавлено')).toBeNull()
    } finally {
      await mounted.dispose()
    }
  },
)

const unrecognizedContentError = {
  code: 'dsh-learn/content-unavailable',
  details: { entity: 'course', id: 'course-a', reason: 'future-reason' },
}

// Failure changes library/window.ts or panel.tsx: unconfirmed replies cannot hide confirmed content.
test.each([
  {
    name: 'wrong course',
    reply: { ok: true, value: { ...confirmed, courseId: 'other', title: 'Unrelated course' } },
  },
  {
    name: 'unrecognized content reason',
    reply: { ok: false, error: unrecognizedContentError },
  },
  { name: 'unexpected invocation rejection', reply: new Error('Rejected course read') },
] satisfies { name: string; reply: CourseReply | Error }[])(
  'keeps the previous page after $name until a matching read replaces it',
  async ({ reply }) => {
    const read = vi.fn<LibraryRemote['getCourse']>()
    read.mockResolvedValueOnce({
      ok: true,
      value: {
        ...confirmed,
        description: {
          about: 'Confirmed description',
          outcomes: '',
          audience: '',
          prerequisites: '',
          learningFlow: '',
        },
      },
    })
    if (reply instanceof Error) read.mockRejectedValueOnce(reply)
    else read.mockResolvedValueOnce(reply)
    read.mockResolvedValueOnce({
      ok: true,
      value: { ...confirmed, title: 'Updated course', changeNumber: 9 },
    })
    const mounted = await mountPlugin(apply, { language: 'en', list: listReply, readCourse: read })
    const Copy = mounted.tab.component
    render(<Copy visible />)
    const change = async (sequence: number) => {
      await act(async () => {
        const event: ChangeEvent = {
          topic: 'course',
          cursor: cursor(sequence),
          courseId: 'course-a',
          changeNumber: 9,
        }
        mounted.open(event)
        await Promise.resolve()
      })
    }
    try {
      await ready(mounted)
      fireEvent.click(screen.getByRole('button', { name: row.title }))
      const about = within(screen.getByRole('region', { name: 'About the Course' }))
      const heading = await about.findByRole('heading', { name: 'Confirmed view' })
      await change(1)
      const alert = within(about.getByRole('alert'))
      expect(alert.getByRole('heading', { name: 'The description did not load' })).toBeDefined()
      expect(about.getByRole('heading', { name: 'Confirmed view' })).toBe(heading)
      expect(about.getByText('The course includes')).toBeDefined()
      expect(about.getByText('Confirmed description')).toBeDefined()
      expect(about.queryByRole('heading', { name: 'Unrelated course' })).toBeNull()
      expect(about.queryByRole('button', { name: 'Retry loading' })).toBeNull()
      await change(2)
      expect(about.getByRole('heading', { name: 'Updated course' })).toBeDefined()
      expect(about.queryByRole('alert')).toBeNull()
      expect(about.queryByText('Confirmed description')).toBeNull()
    } finally {
      await mounted.dispose()
    }
  },
)

// Failure changes library/window.ts (visibility/shared reads) or watch-changes.ts (cursor/topics).
test('one visible copy keeps About current, and a hidden window collapses only relevant stale reads', async () => {
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: listReply,
    readCourse: () => Promise.resolve({ ok: true, value: confirmed }),
  })
  const Copy = mounted.tab.component
  const first = render(<Copy visible />)
  const peer = render(<Copy visible />)
  const frame = async (value: unknown) => {
    await act(async () => {
      mounted.open(value)
      await Promise.resolve()
    })
  }
  const progress = (sequence: number): ChangeEvent => ({
    topic: 'progress',
    cursor: cursor(sequence),
    courseId: 'course-a',
    stepId: 'step',
  })
  try {
    await ready(mounted)
    fireEvent.click(within(first.container).getByRole('button', { name: row.title }))
    await within(first.container).findByRole('heading', { name: 'Confirmed view' })
    first.rerender(<Copy visible={false} />)
    await frame(progress(1))
    expect(mounted.courseRequests).toHaveLength(2)
    peer.rerender(<Copy visible={false} />)
    await frame(progress(2))
    await frame(progress(3))
    expect(mounted.courseRequests).toHaveLength(2)
    hidden.mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    first.rerender(<Copy visible />)
    await frame({ topic: 'future-topic', cursor: cursor(4), courseId: 'course-a' })
    expect(mounted.courseRequests).toHaveLength(2)
    hidden.mockReturnValue(false)
    await act(async () => {
      fireEvent(document, new Event('visibilitychange'))
      await Promise.resolve()
    })
    expect(mounted.courseRequests).toHaveLength(3)
    await frame({ topic: 'future-topic', cursor: cursor(5), courseId: 'course-a' })
    await frame({ topic: 'preparation', cursor: cursor(6) })
    expect(mounted.courseRequests).toHaveLength(3)
    await frame(progress(7))
    expect(mounted.courseRequests).toHaveLength(4)
    expect(mounted.rawRequests).toEqual([{ after: null }])
  } finally {
    hidden.mockRestore()
    await mounted.dispose()
  }
})
