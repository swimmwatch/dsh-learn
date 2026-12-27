import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { apply } from '../../../packages/learn/src/client/index.ts'
import type { CourseView } from '../../../packages/learn/src/host/types.ts'
import { mountPlugin, normalPage, type ProgramRead } from '../mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

const row = normalPage.items[0]
if (!row) throw new Error('Missing course fixture')
const view: CourseView = {
  ...row,
  description: null,
  rules: { passThreshold: 0, attemptLimit: null, countingRule: 'best' },
  topics: [],
  changeNumber: 1,
  canContinue: true,
}

const readProgram: ProgramRead = () => ({ ok: true, value: { ...view, modules: [] } })

async function openAbout(mounted: Awaited<ReturnType<typeof mountPlugin>>) {
  const Panel = mounted.tab.component
  render(<Panel visible />)
  await act(async () => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    await Promise.resolve()
  })
  fireEvent.click(screen.getByRole('button', { name: view.title }))
  return within(screen.getByRole('region', { name: 'О курсе' }))
}

// Failure changes library/about-page.tsx, library/about-content.tsx or panel.tsx.
test.each(['Содержание', 'Содержание курса', 'Подробная программа'])(
  '%s takes the About reader to the real program of the same course',
  async (label) => {
    const mounted = await mountPlugin(apply, {
      language: 'ru',
      readCourse: () => Promise.resolve({ ok: true, value: view }),
      program: readProgram,
    })
    try {
      const about = await openAbout(mounted)
      await about.findByText('Описание пока не добавлено')
      expect(mounted.courseRequests).toEqual([{ courseId: row.courseId }])
      expect(mounted.programRequests).toEqual([])
      expect(about.queryByRole('button', { name: 'Продолжить' })).toBeNull()
      fireEvent.click(about.getByRole('button', { name: label }))
      const heading = await screen.findByRole('heading', { name: 'Программа курса' })
      expect(document.activeElement).toBe(heading)
      expect(await screen.findByRole('heading', { name: 'Пока нет уроков' })).toBeDefined()
      expect(mounted.programRequests).toEqual([{ courseId: row.courseId }])
    } finally {
      await mounted.dispose()
    }
  },
)

// Failure changes library/about-page.tsx or panel.tsx: the error must not suggest a missing target.
test.each([
  {
    program: readProgram,
    actions: ['К курсам', 'Содержание', 'Содержание курса', 'Повторить загрузку'],
  },
  { program: null, actions: ['К курсам', 'Повторить загрузку'] },
])(
  'uses only available destinations on a retryable error ($actions)',
  async ({ program, actions }) => {
    const mounted = await mountPlugin(apply, { language: 'ru', program })
    try {
      const about = await openAbout(mounted)
      const alert = await about.findByRole('alert')
      expect(about.getAllByRole('button').map((button) => button.textContent)).toEqual(actions)
      expect(alert.textContent.includes('открыть содержание курса')).toBe(program !== null)
      if (program) {
        fireEvent.click(about.getByRole('button', { name: 'Содержание курса' }))
        expect(await screen.findByRole('heading', { name: 'Программа курса' })).toBeDefined()
        expect(mounted.programRequests).toEqual([{ courseId: row.courseId }])
      }
    } finally {
      await mounted.dispose()
    }
  },
)

test('a confirmed course offers neither Program nor Continue when the destinations do not exist', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    readCourse: () => Promise.resolve({ ok: true, value: view }),
    program: null,
  })
  try {
    const about = await openAbout(mounted)
    await about.findByRole('heading', { name: 'Темы курса' })
    expect(about.getAllByRole('button').map((button) => button.textContent)).toEqual(['К курсам'])
    expect(mounted.programRequests).toEqual([])
  } finally {
    await mounted.dispose()
  }
})

// Failure changes panel.tsx: responsive layout cannot replace the mounted route or reset its scroll.
test('resizing keeps the mounted course, focus, scroll and existing read', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    readCourse: () => Promise.resolve({ ok: true, value: view }),
    program: readProgram,
  })
  try {
    const about = await openAbout(mounted)
    const action = await about.findByRole('button', { name: 'Подробная программа' })
    const pane = screen.getByRole('region', { name: 'Курсы' })
    const title = about.getByRole('heading', { name: view.title })
    action.focus()
    pane.scrollTop = 216
    for (const width of [300, 480, 640, 1440]) {
      pane.style.inlineSize = `${String(width)}px`
      fireEvent(window, new Event('resize'))
      expect(about.getByRole('heading', { name: view.title })).toBe(title)
      expect(document.activeElement).toBe(action)
      expect(pane.scrollTop).toBe(216)
    }
    expect(mounted.courseRequests).toEqual([{ courseId: row.courseId }])
    expect(mounted.programRequests).toEqual([])
  } finally {
    await mounted.dispose()
  }
})
