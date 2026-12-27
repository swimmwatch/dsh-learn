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

// Failure changes about-page.tsx, panel.tsx or the copy visibility owner in library/window.ts.
test('shares one initial skeleton while retaining the course header in every visible copy', async () => {
  const read = Promise.withResolvers<CourseReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: listReply,
    readCourse: () => read.promise,
  })
  const Copy = mounted.tab.component
  const first = render(<Copy visible />)
  const peer = render(<Copy visible />)
  try {
    await ready(mounted)
    fireEvent.click(within(first.container).getByRole('button', { name: row.title }))
    const pages = screen.getAllByRole('region', { name: 'About the Course' })
    expect(pages).toHaveLength(2)
    for (const page of pages) {
      const about = within(page)
      expect(about.getByRole('heading', { name: 'Concurrency in Python' })).toBeDefined()
      expect(about.getByText('Threads and tasks')).toBeDefined()
      expect(about.getByText('Description')).toBeDefined()
      expect(about.queryByText('The course includes')).toBeNull()
    }
    expect(within(first.container).getByRole('status').textContent).toContain('Loading description')
    expect(within(peer.container).queryByRole('status')).toBeNull()
    first.rerender(<Copy visible={false} />)
    expect(within(first.container).queryByRole('status')).toBeNull()
    expect(within(peer.container).getByRole('status')).toBeDefined()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
    expect(mounted.rawRequests).toEqual([{ after: null }])
  } finally {
    await mounted.dispose()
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
    expect(about.queryByText('В курс входят')).toBeNull()
    expect(await about.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('Описание не загрузилось'),
    )
    expect(about.getByText('1 модуль')).toBeDefined()
    expect(about.getByRole('heading', { name: 'В курс входят' })).toBeDefined()
    expect(about.queryByText('Описание пока не добавлено')).toBeNull()
    expect(about.queryByRole('heading', { name: 'Темы курса' })).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
    const retry = about.getByRole('button', { name: 'Повторить загрузку' })
    expect(retry.getAttribute('aria-disabled')).toBe('false')
    retry.focus()
    fireEvent.click(retry)
    expect(about.getByRole('button', { name: 'Повторить загрузку' })).toBe(retry)
    expect(retry.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(retry)
    expect(about.getByRole('alert').textContent).toContain('Описание не загрузилось')
    expect(about.getByText('1 модуль')).toBeDefined()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
    await act(async () => {
      fireEvent.click(retry)
      await Promise.resolve()
    })
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
    expect(document.activeElement).toBe(retry)
    await act(async () => {
      retried.resolve({ ok: true, value: confirmed })
      await retried.promise
    })
    expect(await about.findByRole('heading', { name: 'Confirmed view' })).toBeDefined()
    expect(about.getByText('3 модуля')).toBeDefined()
    expect(about.queryByRole('alert')).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
    expect(mounted.calls).toEqual(calls)
  } finally {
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
    const about = within(screen.getByRole('region', { name: 'About the Course' }))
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
