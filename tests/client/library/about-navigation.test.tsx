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
const row = {
  ...course,
  title: 'Параллельные вычисления',
  shortDescription: 'Задачи и данные',
  counts: { modules: 6, preparedModules: 4, preparedLessons: 18, preparedSteps: 108 },
  metrics: { ...course.metrics, passThreshold: 63, maxScore: 125, preparedMaxScore: 80 },
  canContinue: true,
}
const recent = {
  ...course,
  courseId: 'math',
  title: 'Геометрия',
  counts: { modules: 1, preparedModules: 1, preparedLessons: 2, preparedSteps: 3 },
  metrics: { ...course.metrics, passThreshold: 19, maxScore: 31, preparedMaxScore: 31 },
  lastActivityAt: '2026-02-01T10:00:00.000Z',
  icon: {
    fileId: 'cover',
    url: '/dsh-learn/files/math/cover',
    fileName: 'cover.png',
    mediaType: 'image/png',
    byteSize: 91,
    downloadable: false,
  },
}

async function ready(mounted: Awaited<ReturnType<typeof mountPlugin>>) {
  await act(async () => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    await Promise.resolve()
  })
}

// Failures change course-items.tsx (entry), about-content.tsx (facts), or panel.tsx (focus).
test.each([
  { list: 'Прохожу сейчас', name: 'Параллельные вычисления', item: row },
  { list: 'Прохожу сейчас', name: 'О курсе: Параллельные вычисления', item: row },
  { list: 'Недавние курсы', name: 'Геометрия', item: recent },
  { list: 'Недавние курсы', name: 'О курсе: Геометрия', item: recent },
])('opens $name from «$list» and returns without another read', async ({ list, name, item }) => {
  const mounted = await mountPlugin(apply, 'ru', (request) => ({
    ok: true,
    value: request.hasActivity
      ? { ...normalPage, items: [recent], limit: 2 }
      : { ...normalPage, items: [row] },
  }))
  const Copy = mounted.tab.component
  const { container, unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    const source = within(screen.getByRole('list', { name: list })).getByRole('button', { name })
    const calls = [...mounted.calls]
    fireEvent.click(source)
    const page = screen.getByRole('region', { name: 'О курсе' })
    const about = within(page)
    expect(about.getByRole('heading', { name: item.title })).toBeDefined()
    expect(about.queryByText('Описание пока не добавлено')).toBeNull()
    if (item === row) {
      expect(page.querySelector('svg[aria-hidden=true]')).not.toBeNull()
      for (const text of [
        'Задачи и данные',
        '6 модулей',
        '18 подготовленных уроков',
        '108 подготовленных шагов',
        'Подготовлено 4 из 6 модулей',
        'Порог зачёта: 63 / 125 баллов',
      ]) {
        expect(about.getByText(text)).toBeDefined()
      }
    } else {
      expect(page.querySelector('img')?.getAttribute('src')).toBe('/dsh-learn/files/math/cover')
      expect(about.queryByText('Задачи и данные')).toBeNull()
      for (const text of [
        '1 модуль',
        '2 подготовленных урока',
        '3 подготовленных шага',
        'Подготовлено 1 из 1 модулей',
        'Порог зачёта: 19 / 31 баллов',
      ]) {
        expect(about.getByText(text)).toBeDefined()
      }
    }
    const back = about.getByRole('button', { name: 'К курсам' })
    expect(about.getAllByRole('button')).toEqual([back])
    expect(document.activeElement).toBe(back)
    expect(screen.queryByRole('heading', { name: 'Моё обучение' })).toBeNull()
    expect(await accessibilityViolations(container)).toEqual([])
    fireEvent.click(back)
    expect(document.activeElement).toBe(source)
    expect(mounted.calls).toEqual(calls)
  } finally {
    unmount()
    await mounted.dispose()
  }
})

// Failures change window.ts (selection shared within, not across windows) or panel.tsx (copy focus).
test('preserves the filtered page and restores focus only in the initiating copy', async () => {
  let firstItem = row
  const first = await mountPlugin(apply, 'en', (request) =>
    request.hasActivity
      ? noRecentItems
      : {
          ok: true,
          value: { ...normalPage, items: [firstItem], total: 7, offset: request.offset ?? 0 },
        },
  )
  const second = await mountPlugin(apply, 'en', (request) =>
    request.hasActivity ? noRecentItems : { ok: true, value: { ...normalPage, items: [recent] } },
  )
  const Copy = first.tab.component
  const OtherWindow = second.tab.component
  const main = render(
    <>
      <button>Chat</button>
      <Copy visible />
    </>,
  )
  const peer = render(<Copy visible />)
  const other = render(<OtherWindow visible />)
  const panel = within(main.container)
  const peerPanel = within(peer.container)
  const otherPanel = within(other.container)
  const navigate = (action: () => void) =>
    act(async () => {
      action()
      await Promise.resolve()
    })
  try {
    await ready(first)
    await ready(second)
    await navigate(() => fireEvent.click(panel.getByRole('button', { name: 'All Courses' })))
    const search = panel.getByRole('textbox', { name: 'Search by course title' })
    fireEvent.change(search, { target: { value: 'computing' } })
    await navigate(() => fireEvent.click(panel.getByRole('button', { name: 'Search' })))
    await navigate(() => fireEvent.click(panel.getByRole('button', { name: 'Page 2' })))
    expect(first.requests.at(-1)).toEqual({ offset: 5, search: 'computing' })
    const calls = [...first.calls]
    const source = panel.getByRole('button', { name: 'About the Course: Параллельные вычисления' })
    fireEvent.click(source)
    const otherList = within(otherPanel.getByRole('list', { name: 'Learning now' }))
    fireEvent.click(otherList.getByRole('button', { name: 'Геометрия' }))
    expect(peerPanel.getByRole('heading', { name: 'Параллельные вычисления' })).toBeDefined()
    expect(otherPanel.getByRole('heading', { name: 'Геометрия' })).toBeDefined()
    main.rerender(
      <>
        <button>Chat</button>
        <Copy visible={false} />
      </>,
    )
    const chat = panel.getByRole('button', { name: 'Chat' })
    chat.focus()
    main.rerender(
      <>
        <button>Chat</button>
        <Copy visible />
      </>,
    )
    expect(document.activeElement).toBe(chat)
    fireEvent.click(peerPanel.getByRole('button', { name: 'Back to Courses' }))
    expect(document.activeElement).toBe(source)
    expect(panel.getByRole('heading', { name: 'All Courses' })).toBeDefined()
    expect(panel.getByDisplayValue('computing')).toBe(search)
    expect(panel.getByRole('button', { name: 'Page 2', current: 'page' })).toBeDefined()
    expect(otherPanel.getByRole('button', { name: 'Back to Courses' })).toBeDefined()
    expect(first.calls).toEqual(calls)

    fireEvent.click(source)
    firstItem = { ...row, courseId: 'replacement', title: 'Advanced computing' }
    await navigate(() => {
      first.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: row.courseId })
    })
    expect(panel.getByRole('heading', { name: 'Параллельные вычисления' })).toBeDefined()
    fireEvent.click(panel.getByRole('button', { name: 'Back to Courses' }))
    expect(panel.getByRole('button', { name: 'Advanced computing' })).toBeDefined()
    expect(source.isConnected).toBe(false)
    expect(document.activeElement).not.toBe(source)
  } finally {
    main.unmount()
    peer.unmount()
    other.unmount()
    await first.dispose()
    await second.dispose()
  }
})

// Failure changes window.ts (confirmed removal) or panel.tsx (copy focus).
test('confirmed removal cannot restore focus or reopen a stale row during refresh', async () => {
  const held = Promise.withResolvers<ListReply>()
  let refreshing = false
  let clickStaleEntry: (() => void) | undefined
  const mounted = await mountPlugin(apply, 'en', (request) => {
    if (request.hasActivity) return noRecentItems
    if (refreshing) {
      clickStaleEntry?.()
      return held.promise
    }
    return { ok: true, value: { ...normalPage, items: [row, recent], total: 2 } }
  })
  const Copy = mounted.tab.component
  const { unmount } = render(
    <>
      <button>Chat</button>
      <Copy visible />
    </>,
  )
  try {
    await ready(mounted)
    const rows = () => within(screen.getByRole('list', { name: 'Learning now' }))
    const source = rows().getByRole('button', { name: row.title })
    fireEvent.click(source)
    // The refresh begins before React has committed the removal to the old row.
    clickStaleEntry = () => {
      fireEvent.click(source)
    }
    const chat = screen.getByRole('button', { name: 'Chat' })
    chat.focus()
    const requestsBeforeRemoval = mounted.requests.length

    refreshing = true
    await act(async () => {
      mounted.open({
        topic: 'course-removed',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: row.courseId,
      })
      await Promise.resolve()
    })
    expect(screen.queryByRole('region', { name: 'About the Course' })).toBeNull()
    expect(document.activeElement).toBe(chat)
    expect(rows().queryByRole('button', { name: row.title })).toBeNull()
    expect(rows().queryByRole('button', { name: `About the Course: ${row.title}` })).toBeNull()
    fireEvent.click(source)
    expect(screen.queryByRole('region', { name: 'About the Course' })).toBeNull()
    expect(mounted.requests.slice(requestsBeforeRemoval)).toEqual([
      { section: 'in-progress', offset: 0 },
    ])

    const otherRow = rows().getByRole('button', { name: recent.title })
    fireEvent.click(otherRow)
    expect(screen.getByRole('heading', { name: recent.title })).toBeDefined()
    await act(async () => {
      held.resolve({ ok: true, value: { ...normalPage, items: [recent] } })
      await Promise.resolve()
    })
    expect(screen.getByRole('heading', { name: recent.title })).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Back to Courses' }))
    expect(document.activeElement).toBe(otherRow)
    expect(rows().queryByRole('button', { name: row.title })).toBeNull()
  } finally {
    unmount()
    await mounted.dispose()
  }
})

// Failure changes the shared icon stylesheet mounted by panel.tsx, not the browser layout engine.
test('keeps the About icon layout when a background list read fails', async () => {
  let refreshing = false
  const mounted = await mountPlugin(apply, 'en', (request) => {
    if (refreshing) return { ok: false, error: { code: 'dsh-learn/storage-unavailable' } }
    if (request.hasActivity) return noRecentItems
    return { ok: true, value: { ...normalPage, items: [recent] } }
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    fireEvent.click(screen.getByRole('button', { name: recent.title }))
    const about = screen.getByRole('region', { name: 'About the Course' })
    const panel = screen.getByRole('region', { name: 'Courses' })
    refreshing = true
    await act(async () => {
      mounted.open({
        topic: 'course',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: recent.courseId,
      })
      await Promise.resolve()
    })
    expect(panel.querySelector('[data-dsh-learn-list="failed"]')).not.toBeNull()
    expect(about.querySelector('.dsh-learn-course-icon img')?.getAttribute('src')).toBe(
      '/dsh-learn/files/math/cover',
    )
    const iconLayout = [...panel.querySelectorAll('style')].find((style) =>
      style.textContent.includes('.dsh-learn-course-icon {\n  display: grid;'),
    )
    expect(iconLayout).toBeDefined()
    expect(iconLayout?.textContent).toContain('.dsh-learn-course-icon :is(svg, img)')
  } finally {
    unmount()
    await mounted.dispose()
  }
})
