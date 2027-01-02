import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Translate } from '../../../packages/learn/src/client/host-types.ts'
import { aboutDictionaries } from '../../../packages/learn/src/client/library/about-content-copy.ts'
import { CourseItems } from '../../../packages/learn/src/client/library/course-items.tsx'
import { courseItemsDictionaries } from '../../../packages/learn/src/client/library/course-items-copy.ts'
import type { CourseListPage } from '../../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from '../axe.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

const t = (language: 'en' | 'ru'): Translate => {
  const dictionary: Readonly<Record<string, string>> = {
    ...courseItemsDictionaries[language],
    ...aboutDictionaries[language],
  }
  return (key) => dictionary[key] ?? key
}

type Item = CourseListPage['items'][number]
const onOpenAbout = vi.fn()

const course: Item = {
  courseId: 'syntax',
  title: 'Синтаксис',
  shortDescription: 'Не показывается в библиотеке',
  icon: null,
  section: 'in-progress',
  metrics: {
    score: 18,
    maxScore: 30,
    preparedMaxScore: 25,
    passThreshold: 24,
    progressPercent: 100,
    passed: false,
    thresholdReachable: true,
  },
  counts: { modules: 1, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
  canContinue: true,
  awaitingDiagnostic: false,
  currentLesson: null,
  lastActivityAt: null,
  createdAt: '2026-01-02T00:00:00Z',
}

// course-items.tsx, course-items-style.ts and copy own the visible facts and action guard.
test('section and formal passing are visible independently of materials and points', () => {
  const passed: Item = {
    ...course,
    section: 'completed',
    metrics: { ...course.metrics, progressPercent: 40, passThreshold: 18, passed: true },
  }
  const { rerender } = render(
    <CourseItems items={[passed]} unreadable={[]} t={t('ru')} onOpenAbout={onOpenAbout} />,
  )
  const row = () => within(screen.getByRole('listitem'))
  expect(row().getByText('Синтаксис')).toBeDefined()
  const materials = row().getByText('Материалы: 40%')
  expect(row().getByText('Баллы: 18 из 30')).toBeDefined()
  expect(row().getByText('Завершён')).toBeDefined()
  expect(row().queryByText('Прохожу')).toBeNull()
  expect(row().getByText('Формально пройден')).toBeDefined()
  const facts = materials.parentElement
  if (!facts) throw new Error('Missing course facts')
  expect(getComputedStyle(facts).display).toBe('grid')
  expect(screen.getByRole('listitem').querySelector('svg[aria-hidden=true]')).not.toBeNull()
  const scale = screen.getByRole('listitem').querySelector('.dsh-learn-course-progress')
  expect(scale?.getAttribute('aria-hidden')).toBe('true')
  expect(scale?.querySelector('span')?.style.inlineSize).toBe('40%')
  expect(row().queryByText('Не показывается в библиотеке')).toBeNull()
  expect(row().queryByRole('link')).toBeNull()
  const title = within(row().getByRole('heading', { name: 'Синтаксис' })).getByRole('button')
  const about = row().getByRole('button', { name: 'О курсе: Синтаксис' })
  expect(row().getAllByRole('button')).toEqual([title, about])
  fireEvent.click(title)
  expect(onOpenAbout).toHaveBeenLastCalledWith(passed, title, '["syntax",false,true]')
  fireEvent.click(about)
  expect(onOpenAbout).toHaveBeenLastCalledWith(passed, about, '["syntax",false,false]')

  rerender(<CourseItems items={[course]} unreadable={[]} t={t('ru')} onOpenAbout={onOpenAbout} />)
  expect(row().getByText('Материалы: 100%')).toBeDefined()
  expect(row().getByText('Баллы: 18 из 30')).toBeDefined()
  expect(row().getByText('Прохожу')).toBeDefined()
  expect(row().queryByText('Завершён')).toBeNull()
  expect(row().getByText('Порог пока не достигнут')).toBeDefined()
  expect(row().getByText('Порог в баллах: 24')).toBeDefined()
  expect(row().queryByText('Формально пройден')).toBeNull()
  expect(scale?.querySelector('span')?.style.inlineSize).toBe('100%')
})

// course-items.tsx and course-items-copy.ts own the read-only diagnostic guidance.
test('a course waiting for diagnosis names the exact chat instruction without a diagnostic action', () => {
  const waiting: Item = {
    ...course,
    title: 'Вычисления $&',
    metrics: { ...course.metrics, progressPercent: 0, score: 0 },
    awaitingDiagnostic: true,
    canContinue: false,
  }
  const { rerender } = render(
    <CourseItems items={[waiting]} unreadable={[]} t={t('ru')} onOpenAbout={onOpenAbout} />,
  )
  expect(screen.getByText('Ждёт диагностики')).toBeDefined()
  expect(screen.getByText('Материалы: 0%')).toBeDefined()
  expect(screen.getByText('Баллы: 0 из 30')).toBeDefined()
  const courseRow = screen.getByRole('listitem')
  expect(
    courseRow.querySelector<HTMLElement>('.dsh-learn-course-progress > span')?.style.inlineSize,
  ).toBe('0%')
  expect(
    screen.getByText(
      'Чтобы открыть уроки, ответьте на короткие вопросы в чате DSH. „Не знаю“ — тоже ответ. Напишите агенту: „Продолжи диагностику курса Вычисления $&“',
    ),
  ).toBeDefined()
  expect(screen.getAllByRole('button')).toEqual([
    screen.getByRole('button', { name: 'Вычисления $&' }),
    screen.getByRole('button', { name: 'О курсе: Вычисления $&' }),
  ])
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.queryByRole('textbox')).toBeNull()

  rerender(<CourseItems items={[waiting]} unreadable={[]} t={t('en')} onOpenAbout={onOpenAbout} />)
  expect(screen.getByText('Waiting for diagnosis')).toBeDefined()
  expect(screen.getByText('Materials: 0%')).toBeDefined()
  expect(screen.queryByText('Threshold not yet reached')).toBeNull()
})

// course-items.tsx and course-items-copy.ts own the separation and wording of unreadable entries.
test('damaged and newer courses remain separately readable without matching healthy courses', () => {
  const unreadable: CourseListPage['unreadable'] = [
    { courseId: 'damaged-record', problem: 'damaged', title: 'Известное название' },
    { courseId: 'newer-record', problem: 'newer-version', title: null },
  ]
  const { rerender } = render(
    <CourseItems items={[course]} unreadable={unreadable} t={t('ru')} onOpenAbout={onOpenAbout} />,
  )
  const unavailable = () => within(screen.getByRole('list', { name: 'Недоступные курсы' }))
  expect(screen.getAllByRole('list').map((list) => list.getAttribute('aria-label'))).toEqual([
    'Курсы',
    'Недоступные курсы',
  ])
  expect(within(screen.getByRole('list', { name: 'Курсы' })).getAllByRole('listitem')).toHaveLength(
    1,
  )
  expect(unavailable().getByText('Курс не читается').closest('li')?.textContent).toContain(
    'Известное название',
  )
  expect(unavailable().getByText('Обновите DSH Learn').closest('li')?.textContent).toBe(
    'Обновите DSH Learn',
  )
  expect(unavailable().queryByRole('button')).toBeNull()
  expect(unavailable().queryByRole('link')).toBeNull()
  expect(screen.queryByText('newer-record')).toBeNull()

  rerender(<CourseItems items={[]} unreadable={unreadable} t={t('ru')} onOpenAbout={onOpenAbout} />)
  expect(screen.queryByRole('list', { name: 'Курсы' })).toBeNull()
  expect(unavailable().getAllByRole('listitem')).toHaveLength(2)
})

// course-items.tsx and course-items-copy.ts own the recent card facts and retained rows.
test('supplied recent courses keep their ordered rows and show only supplied lesson hints', async () => {
  const recent = {
    ...course,
    courseId: 'syntax-recent',
    title: 'Порядок вычислений',
    metrics: { ...course.metrics, progressPercent: 36 },
    counts: { modules: 3, preparedModules: 2, preparedLessons: 2, preparedSteps: 12 },
    icon: {
      fileId: 'cover',
      url: '/dsh-learn/files/syntax-recent/cover',
      fileName: 'cover.svg',
      mediaType: 'image/svg+xml',
      byteSize: 91,
      downloadable: false,
    },
    lastActivityAt: '2026-03-01T10:00:00Z',
    currentLesson: {
      lesson: { moduleId: 'syntax', lessonId: 'order', number: '1.2', title: 'Скобки' },
      completedSteps: 2,
      totalSteps: 6,
      nextLessonTitle: null,
    },
  } satisfies Item
  const recentWithoutLesson: Item = {
    ...course,
    courseId: 'sets',
    title: 'Множества',
    lastActivityAt: '2026-02-01T11:00:00Z',
  }
  const items = [course, recentWithoutLesson, recent]
  const { container, rerender } = render(
    <CourseItems
      items={items}
      unreadable={[]}
      recentItems={[recent, recentWithoutLesson]}
      t={t('ru')}
      onOpenAbout={onOpenAbout}
    />,
  )
  const cards = () => within(screen.getByRole('list', { name: 'Недавние курсы' }))
  const rows = () => within(screen.getByRole('list', { name: 'Прохожу сейчас' }))
  expect(
    cards()
      .getAllByRole('heading')
      .map((heading) => heading.textContent),
  ).toEqual(['Порядок вычислений', 'Множества'])
  expect(
    rows()
      .getAllByRole('heading')
      .map((heading) => heading.textContent),
  ).toEqual(['Синтаксис', 'Множества', 'Порядок вычислений'])
  expect(cards().getByText('1.2 Скобки')).toBeDefined()
  expect(cards().getByText('Пройдено 2 из 6 шагов урока')).toBeDefined()
  const cardWithoutLesson = cards().getByText('Множества').closest('li')
  expect(cardWithoutLesson?.textContent).not.toMatch(/урок|2026-/)
  expect(cards().getByText('Материалы: 36%')).toBeDefined()
  expect(cards().getAllByText('Баллы: 18 из 30')).toHaveLength(2)
  expect(
    cards()
      .getAllByRole('listitem')
      .map((card) => card.querySelector('img')?.getAttribute('src')),
  ).toEqual(['/dsh-learn/files/syntax-recent/cover', undefined])
  expect(rows().queryByText('1.2 Скобки')).toBeNull()
  expect(cards().queryByText(/2026-0[23]-01/)).toBeNull()
  expect(cards().getAllByRole('button')).toHaveLength(4)
  expect(rows().getAllByRole('button')).toHaveLength(6)
  const recentTitle = cards().getByRole('button', { name: 'Порядок вычислений' })
  fireEvent.click(recentTitle)
  expect(onOpenAbout).toHaveBeenLastCalledWith(recent, recentTitle, expect.any(String))
  expect(screen.queryByRole('link')).toBeNull()
  expect(await accessibilityViolations(container)).toEqual([])

  const updated: Item = {
    ...recent,
    metrics: { ...recent.metrics, progressPercent: 45 },
    currentLesson: { ...recent.currentLesson, completedSteps: 3 },
  }
  recentTitle.focus()
  rerender(
    <CourseItems
      items={[course, recentWithoutLesson, updated]}
      unreadable={[]}
      recentItems={[updated, recentWithoutLesson]}
      t={t('ru')}
      onOpenAbout={onOpenAbout}
    />,
  )
  const recentCard = recentTitle.closest('li')
  if (!recentCard) throw new Error('Expected the course title inside its recent card')
  const card = within(recentCard)
  expect(card.getByText('Пройдено 3 из 6 шагов урока')).toBeDefined()
  expect(card.getByText('Материалы: 45%')).toBeDefined()
  expect(card.getByText('Баллы: 18 из 30')).toBeDefined()
  expect(card.getByRole('button', { name: 'Порядок вычислений' })).toBe(recentTitle)
  expect(document.activeElement).toBe(recentTitle)
  expect(rows().getByText('Материалы: 45%')).toBeDefined()
  expect(rows().getAllByText('Баллы: 18 из 30')).toHaveLength(3)
  expect(container.querySelector('.dsh-learn-course-progress')).toBeNull()
  expect(screen.queryByRole('meter')).toBeNull()
  expect(screen.queryByRole('progressbar')).toBeNull()

  const next: Item = {
    ...recent,
    currentLesson: {
      lesson: { moduleId: 'syntax', lessonId: 'order', number: '1.2', title: 'Скобки' },
      completedSteps: 6,
      totalSteps: 6,
      nextLessonTitle: 'Сложение $&',
    },
  }
  rerender(
    <CourseItems
      items={items}
      unreadable={[]}
      recentItems={[next]}
      t={t('ru')}
      onOpenAbout={onOpenAbout}
    />,
  )
  expect(cards().getAllByRole('listitem')).toHaveLength(1)
  expect(cards().getByText('Следующий урок: Сложение $&')).toBeDefined()
  expect(cards().queryByText('Пройдено 6 из 6 шагов урока')).toBeNull()

  rerender(
    <CourseItems
      items={items}
      unreadable={[]}
      recentItems={[]}
      t={t('ru')}
      onOpenAbout={onOpenAbout}
    />,
  )
  expect(screen.queryByRole('list', { name: 'Недавние курсы' })).toBeNull()
  expect(rows().getAllByRole('listitem')).toHaveLength(3)
})

// The compact label owns its arrow in the same visible run; the action still names the course.
test('compact Continue keeps its label and arrow together without changing its name or action', () => {
  const onContinue = vi.fn()
  render(
    <CourseItems
      items={[course]}
      unreadable={[]}
      recentItems={[course]}
      t={t('ru')}
      onOpenAbout={onOpenAbout}
      onContinue={onContinue}
    />,
  )
  const rows = within(screen.getByRole('list', { name: 'Прохожу сейчас' }))
  const cards = within(screen.getByRole('list', { name: 'Недавние курсы' }))
  const name = 'Продолжить курс Синтаксис'
  const action = rows.getByRole('button', { name })
  expect(action.textContent).toBe('Продолжить →')
  expect(action.childNodes).toHaveLength(1)
  expect(action.firstChild?.nodeType).toBe(Node.TEXT_NODE)
  expect(cards.getByRole('button', { name }).textContent).toBe('Продолжить')
  fireEvent.click(action)
  expect(onContinue).toHaveBeenCalledExactlyOnceWith(course)
})
