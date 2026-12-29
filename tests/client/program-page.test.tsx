import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ProgramRemote, ProgramReply } from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import { LibraryWindow } from '../../packages/learn/src/client/library/window.ts'
import type { ProgramView } from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { mountPlugin, type ProgramRead } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const disposals: (() => Promise<void>)[] = []

afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  for (const dispose of disposals.splice(0)) await dispose()
})

const emptyProgram: ProgramView = {
  courseId: 'course-a',
  title: 'Concurrency in Python',
  metrics: {
    score: 0,
    maxScore: 0,
    preparedMaxScore: 0,
    passThreshold: 0,
    progressPercent: 0,
    passed: false,
    thresholdReachable: true,
  },
  modules: [],
  awaitingDiagnostic: false,
  changeNumber: 1,
}

const firstModule: ProgramView['modules'][number] = {
  moduleId: 'earlier-module',
  number: '1',
  title: 'Первые вычисления',
  readiness: 'prepared',
  caption: 'none',
  weightPercent: 20,
  maxPoints: 20,
  progressPercent: 0,
  score: 0,
  completed: false,
  lessons: [
    {
      lessonId: 'earlier-lesson',
      number: '1.1',
      title: 'Основы',
      completedSteps: 0,
      totalSteps: 1,
      score: 0,
      maxPoints: 0,
      completed: false,
      steps: [
        { stepId: 'earlier-step', position: 1, kind: 'text', exerciseType: null, completed: false },
      ],
    },
  ],
}

const laterModule: ProgramView['modules'][number] = {
  ...firstModule,
  moduleId: 'later-module',
  number: '2',
  title: 'Асинхронность и обработка нескольких задач',
  weightPercent: 50,
  maxPoints: 50,
  progressPercent: 50,
  score: 3,
  lessons: [
    {
      lessonId: 'later-lesson',
      number: '2.1',
      title: 'Несколько задач',
      completedSteps: 1,
      totalSteps: 2,
      score: 3,
      maxPoints: 6,
      completed: false,
      steps: [
        { stepId: 'later-first', position: 1, kind: 'text', exerciseType: null, completed: true },
        {
          stepId: 'later-second',
          position: 2,
          kind: 'video',
          exerciseType: null,
          completed: false,
        },
      ],
    },
  ],
}

const unprepared: ProgramView['modules'][number] = {
  ...firstModule,
  moduleId: 'unfinished-module',
  number: '3',
  title: 'Проект',
  readiness: 'not-prepared',
  caption: 'not-prepared',
  lessons: [],
  weightPercent: 30,
  maxPoints: 30,
}

const publishedProgram: ProgramView = {
  ...emptyProgram,
  metrics: { ...emptyProgram.metrics, progressPercent: 25, score: 3, maxScore: 100 },
  modules: [firstModule, laterModule, unprepared],
}

async function openLibrary(program: ProgramRead) {
  const mounted = await mountPlugin(apply, { language: 'ru', program })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const view = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  return { ...mounted, view }
}

async function openCourse() {
  fireEvent.click(screen.getByRole('button', { name: 'Concurrency in Python' }))
  await act(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Содержание' }))
    return Promise.resolve()
  })
}

// Failure changes library/course-items.tsx, library/about-page.tsx or panel.tsx: title → About → program.
test('About Content opens one pending program with the known summary and returns to My Learning', async () => {
  const pending = Promise.withResolvers<ProgramReply>()
  const mounted = await openLibrary(() => pending.promise)
  const pane = screen.getByRole('region', { name: 'Курсы' })
  pane.scrollTop = 123
  fireEvent.scroll(pane)
  fireEvent.click(screen.getByRole('button', { name: 'Concurrency in Python' }))
  expect(screen.getByRole('region', { name: 'О курсе' })).toBeDefined()
  expect(mounted.courseRequests).toEqual([{ courseId: 'course-a' }])
  expect(mounted.programRequests).toEqual([])
  pane.scrollTop = 241
  fireEvent.scroll(pane)
  vi.useFakeTimers()
  fireEvent.click(screen.getByRole('button', { name: 'Содержание' }))

  const programEntryScroll = pane.scrollTop
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
  expect(screen.getByText('Concurrency in Python')).toBeDefined()
  expect(screen.getByText('Материал 0% · Баллы 0 / 0')).toBeDefined()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Программа курса' }))
  await act(() => vi.advanceTimersByTimeAsync(179))
  expect(screen.queryByText('Загрузка программы…')).toBeNull()
  expect(pane.querySelector('[data-dsh-learn-skeleton="program"]')).toBeNull()

  await act(() => {
    pending.resolve({ ok: true, value: emptyProgram })
    return Promise.resolve()
  })
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(screen.getByRole('heading', { name: 'Пока нет уроков' })).toBeDefined()
  expect(screen.queryByRole('status')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Моё обучение' }))
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Моё обучение' }))
  expect({ programEntryScroll, learningReturnScroll: pane.scrollTop }).toEqual({
    programEntryScroll: 0,
    learningReturnScroll: 123,
  })
})

// Failure changes panel.tsx: the initiating copy receives focus without taking over loading.
test('keyboard navigation focuses only the initiating copy', async () => {
  const pending = Promise.withResolvers<ProgramReply>()
  const mounted = await openLibrary(() => pending.promise)
  const Copy = mounted.tab.component
  const first = within(mounted.view.container)
  const second = within(render(<Copy visible />).container)
  const activate = (button: HTMLElement) => {
    button.focus()
    fireEvent.click(button, { detail: 0 })
  }

  await act(() => {
    activate(second.getByRole('button', { name: 'Все курсы' }))
    return Promise.resolve()
  })
  expect(second.getByRole('heading', { name: 'Все курсы' })).toBeDefined()
  activate(second.getByRole('button', { name: 'Concurrency in Python' }))
  expect(document.activeElement).toBe(second.getByRole('button', { name: 'К курсам' }))
  activate(second.getByRole('button', { name: 'Содержание' }))
  expect(document.activeElement).toBe(second.getByRole('heading', { name: 'Программа курса' }))
  await act(() => {
    pending.resolve({ ok: true, value: publishedProgram })
    return Promise.resolve()
  })

  activate(second.getByRole('button', { name: /^2\.1 Несколько задач(?: |$)/u }))
  expect(first.getByRole('heading', { name: 'Несколько задач' })).toBeDefined()
  expect(document.activeElement).toBe(second.getByRole('heading', { name: 'Несколько задач' }))

  activate(second.getByRole('button', { name: 'Моё обучение' }))
  expect(first.getByRole('heading', { name: 'Моё обучение' })).toBeDefined()
  expect(document.activeElement).toBe(second.getByRole('heading', { name: 'Моё обучение' }))
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
})

// Failure changes reading/program-page.tsx: refreshed figures cannot displace the prepared lesson action.
test('same-change-number progress updates confirmed program figures while a later prepared lesson remains usable', async () => {
  let latest = publishedProgram
  const mounted = await openLibrary(() => ({ ok: true, value: latest }))
  await openCourse()
  expect(screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual([
    '1. Первые вычисления',
    '2. Асинхронность и обработка нескольких задач',
    '3. Проект',
  ])
  const planWeight = screen.getByText('30% · максимум 30 баллов')
  const preparation = screen.getByText('Не подготовлен')
  expect(screen.getByText('Подготовку уроков запускают в чате DSH.').closest('li')).toBe(
    screen.getByRole('heading', { name: '3. Проект' }).closest('li'),
  )
  expect(screen.queryByRole('button', { name: /Проект/u })).toBeNull()
  expect(screen.getByText('Материал 25% · Баллы 3 / 100')).toBeDefined()
  const later = screen.getByRole('button', {
    name: '2.1 Несколько задач 1 / 2 шагов · 3 / 6 баллов',
    description: '',
  })
  expect(later.textContent).toBe('2.1 Несколько задач 1 / 2 шагов · 3 / 6 баллов')
  const earlier = screen.getByRole('button', { name: /^1\.1 Основы(?: |$)/u })
  expect(within(earlier).getByText('0 / 1 шагов · 0 / 0 баллов')).toBeDefined()
  expect(await accessibilityViolations(mounted.view.container)).toEqual([])

  const current = laterModule.lessons[0]
  if (!current) throw new Error('Expected the later prepared lesson')
  const refreshed = {
    ...current,
    completedSteps: 2,
    completed: true,
    steps: current.steps.map((step) => ({ ...step, completed: true })),
  }
  latest = {
    ...publishedProgram,
    metrics: { ...publishedProgram.metrics, progressPercent: 50 },
    modules: [
      firstModule,
      { ...laterModule, progressPercent: 100, completed: true, lessons: [refreshed] },
      unprepared,
    ],
  }
  later.focus()
  await act(() => {
    mounted.open({
      topic: 'progress',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: 'course-a',
      stepId: 'later-second',
    })
    return Promise.resolve()
  })
  expect(screen.getByText('Материал 50% · Баллы 3 / 100')).toBeDefined()
  expect(screen.getByText('30% · максимум 30 баллов')).toBe(planWeight)
  expect(screen.getByText('Не подготовлен')).toBe(preparation)
  expect(
    screen.getByRole('button', { name: '2.1 Несколько задач 2 / 2 шагов · 3 / 6 баллов' }),
  ).toBe(later)
  expect(screen.queryByRole('meter')).toBeNull()
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(document.activeElement).toBe(later)

  const calls = [...mounted.calls]
  fireEvent.click(within(later).getByText('2 / 2 шагов · 3 / 6 баллов'))
  const lesson = screen.getByRole('heading', { name: 'Несколько задач' })
  expect(document.activeElement).toBe(lesson)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  expect(mounted.calls).toEqual(calls)
})

// Failure changes reading/program-page.tsx or program-copy.ts: planned modules remain visible in an empty program.
test('all-unprepared modules keep their planned maximum and explain chat-only preparation', async () => {
  await openLibrary(() => ({ ok: true, value: { ...emptyProgram, modules: [unprepared] } }))
  await openCourse()
  expect(screen.getByRole('heading', { name: 'Пока нет уроков' })).toBeDefined()
  expect(screen.getByText('Подготовку уроков запускают в чате DSH.')).toBeDefined()
  expect(screen.getByRole('heading', { name: '3. Проект' })).toBeDefined()
  expect(screen.getByText('30% · максимум 30 баллов')).toBeDefined()
  expect(screen.getByText('Не подготовлен')).toBeDefined()
  expect(screen.getAllByRole('button')).toEqual([
    screen.getByRole('button', { name: 'Моё обучение' }),
  ])
})

// Failure changes library/window.ts or reading/program-page.tsx: the named lesson cannot bypass diagnosis.
test('a waiting course keeps lesson names and supplies guidance only when a lesson is chosen', async () => {
  const mounted = await openLibrary(() => ({
    ok: true,
    value: { ...publishedProgram, awaitingDiagnostic: true },
  }))
  await openCourse()
  const Copy = mounted.tab.component
  const other = within(render(<Copy visible />).container)
  const panel = within(mounted.view.container)
  const lesson = other.getByRole('button', { name: /^2\.1 Несколько задач(?: |$)/u })
  expect(other.queryByText(/Чтобы открыть уроки/u)).toBeNull()
  lesson.focus()
  fireEvent.click(lesson, { detail: 0 })

  const notice = other.getByText(
    'Чтобы открыть уроки, ответьте на короткие вопросы в чате DSH. „Не знаю“ — тоже ответ. Напишите агенту: „Продолжи диагностику курса Concurrency in Python“',
  )
  expect(notice.closest('li')).toBe(lesson.closest('li'))
  expect(document.activeElement).toBe(notice)
  expect(panel.queryByText(/Чтобы открыть уроки/u)).toBeNull()
  expect(other.getByRole('heading', { name: 'Программа курса' })).toBeDefined()
  expect(other.getAllByRole('button')).toHaveLength(3)
  expect(mounted.calls).toEqual(['accept', 'list', 'list', 'program'])
})

// Failure changes reading/api.ts or library/window.ts: retry reads exactly the selected course again.
test('transient failure retains the known summary and retries the same course', async () => {
  const pending = Promise.withResolvers<ProgramReply>()
  const read = vi
    .fn<ProgramRead>()
    .mockReturnValueOnce({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
    .mockReturnValueOnce(pending.promise)
  const mounted = await openLibrary(read)
  await openCourse()

  expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить программу')
  expect(screen.getByRole('alert').textContent).toContain('Это не означает, что программа пуста.')
  expect(screen.getByText('Материал 0% · Баллы 0 / 0')).toBeDefined()
  expect(screen.queryByText('Пока нет уроков')).toBeNull()
  vi.useFakeTimers()
  fireEvent.click(screen.getByRole('button', { name: 'Повторить загрузку' }))
  expect(screen.queryByText('Загрузка программы…')).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Программа курса' }))
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])

  await act(() => {
    pending.resolve({ ok: true, value: publishedProgram })
    return Promise.resolve()
  })
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('button', { name: /^2\.1 Несколько задач(?: |$)/u })).toBeDefined()
})

// Failure changes reading/api.ts, program-page.tsx or program-copy.ts: only known reasons guide recovery.
test.each([
  ['record-damaged', 'Откройте программу снова после восстановления данных.'],
  ['record-newer', 'Обновите DSH Learn, затем откройте программу снова.'],
  ['unexpected backend reason', 'Не удалось прочитать программу.'],
  [undefined, 'Не удалось прочитать программу.'],
])(
  'an unreadable program (%s) gives safe guidance without Retry or empty data',
  async (reason, guidance) => {
    const error = {
      code: 'dsh-learn/content-unavailable',
      message: 'Operator read failure',
      details: reason === undefined ? undefined : { entity: 'course', id: 'course-a', reason },
    }
    await openLibrary(() => ({ ok: false, error }))
    await openCourse()
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('Программа курса недоступна')
    expect(within(alert).getByText(guidance)).toBeDefined()
    expect(alert.textContent).not.toContain(error.message)
    if (reason !== undefined) expect(alert.textContent).not.toContain(reason)
    expect(screen.queryByText('Пока нет уроков')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Повторить загрузку' })).toBeNull()
  },
)

// Failure changes reading/api.ts: only a typed transient failure is actionable.
test.each([
  ['gateway/internal', 'Не удалось загрузить программу'],
  [null, 'Не удалось загрузить программу'],
])('a non-retryable program failure (%s) cannot look like empty data', async (code, message) => {
  await openLibrary(() => {
    if (code === null) return Promise.reject(new Error('Local binding failure'))
    return { ok: false, error: { code } }
  })
  await openCourse()
  expect(screen.getByRole('alert').textContent).toContain(message)
  expect(screen.queryByText('Пока нет уроков')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Повторить загрузку' })).toBeNull()
})

// Failure changes use-course-list.ts, library/window.ts or panel.tsx: the single read and indicator belong to the window.
test('one visible copy presents the pending structure and returning abandons that read', async () => {
  const pending = Promise.withResolvers<ProgramReply>()
  const read = vi.fn<ProgramRead>(() => pending.promise)
  const mounted = await openLibrary(read)
  vi.useFakeTimers()
  await openCourse()
  const Copy = mounted.tab.component
  const other = render(<Copy visible />)
  const firstStatus = within(mounted.view.container).getByRole('status')
  const otherStatus = within(other.container).getByRole('status')
  const skeleton = '[data-dsh-learn-skeleton="program"]'
  expect(firstStatus.textContent).toBe('')
  expect(mounted.view.container.querySelector(skeleton)).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(within(mounted.view.container).getByRole('status')).toBe(firstStatus)
  expect(firstStatus.textContent).toBe('Загрузка программы…')
  expect(mounted.view.container.querySelector(skeleton)).not.toBeNull()
  expect(otherStatus.textContent).toBe('')
  expect(other.container.querySelector(skeleton)).toBeNull()
  mounted.view.unmount()
  expect(otherStatus.textContent).toBe('')
  expect(other.container.querySelector(skeleton)).not.toBeNull()
  fireEvent.click(within(other.container).getByRole('button', { name: 'Моё обучение' }))
  expect(read.mock.calls[0]?.[1].aborted).toBe(true)
  const libraryMenuItem = screen.getByRole('button', { name: 'Моё обучение', current: 'page' })
  libraryMenuItem.focus()
  await act(() => {
    pending.resolve({ ok: true, value: publishedProgram })
    return Promise.resolve()
  })
  expect(screen.queryByRole('heading', { name: 'Программа курса' })).toBeNull()
  expect(screen.getByRole('heading', { name: 'Моё обучение' })).toBeDefined()
  expect(document.activeElement).toBe(libraryMenuItem)
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
})

// Failure changes library/window.ts: the selected course and active program cannot diverge.
test('changing the selected course abandons the previous program read', async () => {
  const pending = Promise.withResolvers<ProgramReply>()
  const getProgram = vi.fn<ProgramRemote['getProgram']>(() => pending.promise)
  const library = new LibraryWindow(
    {
      listCourses: vi.fn(),
      getCourse: vi.fn(),
      getProgram,
    },
    document,
  )
  disposals.push(() => {
    library.dispose()
    return Promise.resolve()
  })

  library.openProgram(emptyProgram)
  library.setCourse('course-a')
  expect(library.getSnapshot().program?.result.kind).toBe('loading')
  library.setCourse('course-b')
  expect(getProgram.mock.calls[0]?.[1].aborted).toBe(true)
  await act(() => {
    pending.resolve({ ok: true, value: publishedProgram })
    return Promise.resolve()
  })
  expect(library.getSnapshot()).toMatchObject({
    selection: { courseId: 'course-b' },
    program: null,
  })
  library.onChange({ kind: 'invalidated', removed: 'course-b' })
  expect(library.getSnapshot()).toMatchObject({ selection: { courseId: null }, program: null })
  expect(library.getSnapshot().programNotice).toBeUndefined()
  expect(getProgram).toHaveBeenCalledTimes(1)
})

// Failure changes library/window.ts: opening a lesson selects its exact first ID in memory only.
test('the window hands off the first step of the explicitly chosen lesson', async () => {
  const emptyLessonModule = {
    ...firstModule,
    lessons: firstModule.lessons.map((lesson) => ({ ...lesson, steps: [], totalSteps: 0 })),
  }
  const view = { ...publishedProgram, modules: [emptyLessonModule, laterModule, unprepared] }
  const getProgram = vi.fn(() => Promise.resolve({ ok: true, value: view } as const))
  const library = new LibraryWindow(
    {
      listCourses: vi.fn(),
      getCourse: vi.fn(),
      getProgram,
    },
    document,
  )
  disposals.push(() => {
    library.dispose()
    return Promise.resolve()
  })
  library.selectLesson('later-module', 'later-lesson')
  library.selectStep('later-second')
  library.retryProgram()
  expect(library.getSnapshot().program).toBeNull()
  expect(library.getSnapshot().outline).toEqual({ beside: true, overlay: false })
  library.openProgram(emptyProgram)
  await vi.waitFor(() => {
    expect(library.getSnapshot().program?.result.kind).toBe('ready')
  })
  expect(library.getSnapshot().program?.target).toBeNull()
  library.setOutlineOpen('beside', false)
  library.setOutlineOpen('overlay', true)
  expect(library.getSnapshot().outline).toEqual({ beside: false, overlay: true })
  library.selectLesson('later-module', 'later-lesson')
  expect(library.getSnapshot().program?.target?.stepId).toBe('later-first')
  expect(library.getSnapshot().outline).toEqual({ beside: false, overlay: false })
  library.selectStep('later-second')
  expect(library.getSnapshot().program?.target?.stepId).toBe('later-second')
  expect(getProgram).toHaveBeenCalledTimes(1)
})
