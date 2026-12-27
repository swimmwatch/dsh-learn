import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { apply } from '../../../packages/learn/src/client/index.ts'
import { accessibilityViolations } from '../axe.ts'
import { mountPlugin, normalPage } from '../mounted-panel.ts'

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
      expect(about.getByText('1 модуль')).toBeDefined()
      expect(about.getByText('2 подготовленных урока')).toBeDefined()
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
  const first = await mountPlugin(apply, 'en', (request) => ({
    ok: true,
    value: { ...normalPage, items: [firstItem], total: 7, offset: request.offset ?? 0 },
  }))
  const second = await mountPlugin(apply, 'en', {
    ok: true,
    value: { ...normalPage, items: [recent] },
  })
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
