import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type {
  CourseReply,
  LibraryRemote,
  ListReply,
  ProgramRemote,
  ResumeRemote,
} from '../../../packages/learn/src/client/host-types.ts'
import { apply } from '../../../packages/learn/src/client/index.ts'
import { AboutPage } from '../../../packages/learn/src/client/library/about-page.tsx'
import { LibraryWindow } from '../../../packages/learn/src/client/library/window.ts'
import { dictionaries } from '../../../packages/learn/src/client/locale.ts'
import { createPanel } from '../../../packages/learn/src/client/panel.tsx'
import type { CourseView } from '../../../packages/learn/src/host/types.ts'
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

const confirmed: CourseView = {
  courseId: row.courseId,
  title: 'Подтверждённое название',
  shortDescription: null,
  description: null,
  icon: null,
  section: 'in-progress',
  counts: { modules: 3, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
  metrics: {
    score: 0,
    maxScore: 90,
    preparedMaxScore: 0,
    passThreshold: 40,
    progressPercent: 0,
    passed: false,
    thresholdReachable: false,
  },
  rules: { passThreshold: 40, attemptLimit: null, countingRule: 'best' },
  topics: [],
  canContinue: false,
  awaitingDiagnostic: true,
  changeNumber: 8,
}

// Failure changes actual recent, list or About slots, or the shared Continue intent they forward.
test('recent and About Continue use supplied eligibility and keep the three program actions', async () => {
  const passed = {
    ...recent,
    canContinue: true,
    metrics: { ...recent.metrics, passed: true, progressPercent: 70 },
  }
  const completed = {
    ...row,
    courseId: 'finished',
    title: 'Завершён',
    canContinue: false,
    metrics: { ...row.metrics, passed: true, progressPercent: 100 },
  }
  const waiting = {
    ...row,
    courseId: 'waiting',
    title: 'Диагностика',
    canContinue: false,
    awaitingDiagnostic: true,
  }
  const resume = vi
    .fn<ResumeRemote['getResumeTarget']>()
    .mockResolvedValueOnce({ ok: true, value: { kind: 'program', reason: 'nothing-prepared' } })
    .mockResolvedValueOnce({ ok: true, value: { kind: 'program', reason: 'awaiting-diagnostic' } })
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    resume,
    step: vi.fn(),
    list: (request) => ({
      ok: true,
      value: {
        ...normalPage,
        items: request.hasActivity ? [passed] : [row, completed, waiting],
        total: request.hasActivity ? 1 : 3,
      },
    }),
    readCourse: () =>
      Promise.resolve({
        ok: true,
        value: { ...confirmed, canContinue: true, awaitingDiagnostic: false },
      }),
    program: ({ courseId }) => ({
      ok: true,
      value: {
        courseId,
        title: passed.title,
        metrics: passed.metrics,
        changeNumber: 1,
        modules: [],
        awaitingDiagnostic: courseId === row.courseId,
      },
    }),
  })
  try {
    const Tab = mounted.tab.component
    const pane = within(render(<Tab visible />).container)
    await ready(mounted)
    expect(pane.queryByRole('button', { name: 'Продолжить курс Завершён' })).toBeNull()
    expect(pane.queryByRole('button', { name: 'Продолжить курс Диагностика' })).toBeNull()
    const cards = within(pane.getByRole('list', { name: 'Недавние курсы' }))
    fireEvent.click(cards.getByRole('button', { name: 'Продолжить курс Геометрия' }))
    expect(await pane.findByRole('heading', { name: 'Программа курса' })).toBeDefined()
    fireEvent.click(pane.getByRole('button', { name: 'Моё обучение' }))
    fireEvent.click(pane.getByRole('button', { name: row.title }))
    await pane.findByRole('heading', { name: confirmed.title })
    const about = within(pane.getByRole('region', { name: 'О курсе' }))
    const summary = within(about.getByRole('region', { name: 'В курс входят' }))
    const action = summary.getByRole('button', { name: 'Продолжить' })
    expect(action.nextElementSibling).toBe(
      summary.getByRole('button', { name: 'Содержание курса' }),
    )
    expect(about.getByRole('button', { name: 'Содержание' })).toBeDefined()
    expect(about.getByRole('button', { name: 'Подробная программа' })).toBeDefined()
    expect(await accessibilityViolations(pane.getByRole('region', { name: 'О курсе' }))).toEqual([])
    fireEvent.click(action)
    expect(await pane.findByText(/Чтобы открыть уроки/u)).toBeDefined()
    expect(resume.mock.calls.map(([request]) => request)).toEqual([
      { courseId: 'math' },
      { courseId: 'course-a' },
    ])
    expect(mounted.stepRequests).toEqual([])
    expect(mounted.programRequests).toEqual([{ courseId: 'math' }, { courseId: 'course-a' }])
  } finally {
    await mounted.dispose()
  }
})

// Failure changes library/window.ts (read identity), about-page.tsx or about-content.tsx (summary binding).
test('one addressed read replaces the row facts in every copy without changing return focus', async () => {
  const held = Promise.withResolvers<{ ok: true; value: CourseView }>()
  const listed = { ...row, metrics: { ...row.metrics, progressPercent: 36, score: 4 } }
  const details = {
    ...confirmed,
    counts: { modules: 3, preparedModules: 2, preparedLessons: 3, preparedSteps: 12 },
    metrics: {
      ...confirmed.metrics,
      progressPercent: 45,
      score: 4,
      maxScore: 125,
      preparedMaxScore: 30,
    },
    awaitingDiagnostic: false,
  }
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) =>
      request.hasActivity ? noRecentItems : { ok: true, value: { ...normalPage, items: [listed] } },
    readCourse: () => held.promise,
  })
  const Copy = mounted.tab.component
  const main = render(<Copy visible />)
  // This mounted read must also work without a native motion-preference query.
  vi.stubGlobal('matchMedia', undefined)
  try {
    await ready(mounted)
    const first = within(main.container)
    const source = first.getByRole('button', { name: row.title })
    const priorCalls = [...mounted.calls]
    fireEvent.click(source)
    expect(first.getByRole('heading', { name: row.title })).toBeDefined()
    const body = main.container.querySelector('.dsh-learn-about-body[data-dsh-learn-arrival]')
    expect(body).not.toBeNull()
    const about = within(first.getByRole('region', { name: 'О курсе' }))
    const summaryHeading = about.getByRole('heading', { name: 'В курс входят' })
    expect(about.getByText('Материалы: 36%')).toBeDefined()
    const points = about.getByText('Баллы: 4 из 125')
    const back = about.getByRole('button', { name: 'К курсам' })
    back.focus()
    const oldCopy = render(<Copy visible />)
    oldCopy.unmount()
    const peer = render(<Copy visible />)
    const second = within(peer.container)
    expect(mounted.courseRequests).toStrictEqual([{ courseId: row.courseId }])
    await act(async () => {
      held.resolve({ ok: true, value: details })
      await held.promise
    })
    for (const panel of [first, second]) {
      expect(panel.getByRole('heading', { name: 'Подтверждённое название' })).toBeDefined()
      expect(panel.queryByText('Задачи и данные')).toBeNull()
      expect(panel.getByText('3 модуля')).toBeDefined()
      expect(panel.getByText('3 подготовленных урока')).toBeDefined()
      expect(panel.getByText('12 подготовленных шагов')).toBeDefined()
      expect(panel.getByText('Подготовлено 2 из 3 модулей')).toBeDefined()
      expect(panel.getByText('Порог зачёта: 40 / 125 баллов')).toBeDefined()
      expect(panel.getByText('Материалы: 45%')).toBeDefined()
      expect(
        panel.getByText(
          'Прохождение пока недостижимо: в подготовленных модулях 30 баллов, порог 40',
        ),
      ).toBeDefined()
      expect(panel.queryByRole('meter')).toBeNull()
      expect(panel.queryByRole('progressbar')).toBeNull()
    }
    expect(about.getByRole('heading', { name: 'В курс входят' })).toBe(summaryHeading)
    expect(about.getByText('Баллы: 4 из 125')).toBe(points)
    expect(document.activeElement).toBe(back)
    expect(main.container.querySelector('.dsh-learn-about-body')).toBe(body)
    expect(main.container.querySelector('[data-dsh-learn-arrival]')).toBeNull()
    const peerPane = second.getByRole('region', { name: 'Курсы' })
    const peerHeading = second.getByText('Моё обучение', { selector: 'h2' })
    vi.spyOn(peerPane, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 80, height: 300 }),
    )
    vi.spyOn(peerHeading, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 110, height: 24 }),
    )
    const peerBack = second.getByRole('button', { name: 'К курсам' })
    peerBack.focus()
    fireEvent.click(peerBack, { detail: 0 })
    expect(document.activeElement).toBe(peerHeading)
    expect(mounted.courseRequests).toStrictEqual([{ courseId: row.courseId }])
    expect(mounted.calls).toStrictEqual(priorCalls)
  } finally {
    vi.unstubAllGlobals()
    await mounted.dispose()
  }
})

// Failure changes library/panel-motion.ts: preference and animation signals own paint only.
test('retires arrival paint on reduced motion and animation cancellation without replay or navigation', async () => {
  const held = Promise.withResolvers<CourseReply>()
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) =>
      request.hasActivity ? noRecentItems : { ok: true, value: { ...normalPage, items: [row] } },
    readCourse: () => held.promise,
  })
  const preference = Object.assign(new EventTarget(), { matches: false })
  const setReducedMotion = (matches: boolean) => {
    preference.matches = matches
    preference.dispatchEvent(new Event('change'))
  }
  const arrival = Promise.withResolvers<undefined>()
  const other = Promise.withResolvers<undefined>()
  class ObservedAnimation {
    readonly animationName: string
    readonly finished: Promise<undefined>

    constructor(name: string, finished: Promise<undefined>) {
      this.animationName = name
      this.finished = finished
    }
  }
  vi.stubGlobal('matchMedia', () => preference)
  vi.stubGlobal('CSSAnimation', ObservedAnimation)
  const Copy = mounted.tab.component
  const { container, unmount } = render(<Copy visible />)
  const panel = within(container)
  const painted = () => container.querySelector('[data-dsh-learn-arrival]')
  try {
    await ready(mounted)
    const source = panel.getByRole('button', { name: row.title })
    const list = source.closest('[data-dsh-learn-list]')
    if (!list) throw new Error('Missing course list region')
    Object.defineProperty(list, 'getAnimations', {
      value: () => [
        new ObservedAnimation('native-control-effect', other.promise),
        new ObservedAnimation('dsh-learn-region-arrival', arrival.promise),
      ],
    })
    const pane = panel.getByRole('region', { name: 'Courses' })
    pane.scrollTop = 137
    fireEvent.click(source, { detail: 0 })
    const back = panel.getByRole('button', { name: 'Back to Courses' })
    expect(painted()).toBe(container.querySelector('.dsh-learn-about-body'))
    expect(painted()).not.toBeNull()
    expect(document.activeElement).toBe(back)

    setReducedMotion(true)
    expect(painted()).toBeNull()
    setReducedMotion(false)
    expect(painted()).toBeNull()
    expect(document.activeElement).toBe(back)
    setReducedMotion(true)
    fireEvent.click(back, { detail: 0 })
    expect(painted()).toBeNull()
    expect(document.activeElement).toBe(source)
    expect(pane.scrollTop).toBe(137)

    setReducedMotion(false)
    fireEvent.click(source, { detail: 0 })
    fireEvent.click(panel.getByRole('button', { name: 'Back to Courses' }), { detail: 0 })
    expect(painted()).toBe(list)
    await act(async () => {
      other.resolve(undefined)
      await other.promise
    })
    expect(painted()).toBe(list)
    await act(async () => {
      arrival.reject(new DOMException('Canceled', 'AbortError'))
      await Promise.resolve()
    })
    expect(painted()).toBeNull()
    expect(document.activeElement).toBe(source)
    expect(pane.scrollTop).toBe(137)
  } finally {
    unmount()
    vi.unstubAllGlobals()
    await mounted.dispose()
  }
})

// Failure changes library/window.ts: the previous navigation cannot publish its reply.
test.each([
  { ok: true, value: confirmed },
  { ok: false, error: { code: 'dsh-learn/course-deleting' } },
] satisfies CourseReply[])(
  'a late read (ok: $ok) cannot replace or close a different About selection',
  async (reply) => {
    const held = Promise.withResolvers<CourseReply>()
    const second = { ...confirmed, courseId: recent.courseId, title: 'New selection' }
    const read = vi.fn<LibraryRemote['getCourse']>((request) =>
      request.courseId === row.courseId
        ? held.promise
        : Promise.resolve({ ok: true as const, value: second }),
    )
    const mounted = await mountPlugin(apply, {
      language: 'en',
      list: (request) =>
        request.hasActivity
          ? noRecentItems
          : { ok: true, value: { ...normalPage, items: [row, recent], total: 2 } },
      readCourse: read,
    })
    const Copy = mounted.tab.component
    render(<Copy visible />)
    try {
      await ready(mounted)
      fireEvent.click(screen.getByRole('button', { name: row.title }))
      fireEvent.click(screen.getByRole('button', { name: 'Back to Courses' }))
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: recent.title }))
        await Promise.resolve()
      })
      expect(screen.getByRole('heading', { name: 'New selection' })).toBeDefined()
      expect(read.mock.calls[0]?.[1].aborted).toBe(true)
      await act(async () => {
        held.resolve(reply)
        await held.promise
      })
      expect(screen.getByRole('heading', { name: 'New selection' })).toBeDefined()
      expect(screen.queryByRole('heading', { name: confirmed.title })).toBeNull()
      expect(screen.queryByText('The course is being removed')).toBeNull()
      expect(mounted.courseRequests).toStrictEqual([
        { courseId: row.courseId },
        { courseId: recent.courseId },
      ])
    } finally {
      await mounted.dispose()
    }
  },
)

// Failure changes about-page.tsx: the existing header-only entry has no invented summary.
test('renders a known header without inventing counts or a threshold', () => {
  const english: Record<string, string> = dictionaries.en
  const t = (key: string) => english[key] ?? key
  render(
    <AboutPage
      header={{ courseId: row.courseId, title: 'Known course', shortDescription: null, icon: null }}
      summary={null}
      t={t}
      back={null}
      onBack={vi.fn()}
    />,
  )
  expect(screen.getByRole('heading', { name: 'Known course' })).toBeDefined()
  expect(screen.getByRole('button', { name: 'Back to Courses' })).toBeDefined()
  expect(screen.getAllByRole('heading')).toHaveLength(1)
})

// Failure changes panel.tsx: the handoff must use this course, not an unrelated row.
test('a header-only entry opens the actual Content route without inventing metrics', () => {
  const pending = Promise.withResolvers<CourseReply>()
  const getCourse = vi.fn<LibraryRemote['getCourse']>(() => pending.promise)
  const getProgram = vi.fn<ProgramRemote['getProgram']>(() => new Promise(() => {}))
  const library = new LibraryWindow({ listCourses: vi.fn(), getCourse, getProgram }, document)
  const english: Record<string, string> = dictionaries.en
  const t = (key: string) => english[key] ?? key
  const locale = {
    register: () => () => undefined,
    bind: () => t,
    getSnapshot: () => 'en',
    subscribe: () => () => undefined,
  }
  const Panel = createPanel(locale, t, library)
  library.openCourseAbout({
    courseId: row.courseId,
    title: 'Known course',
    shortDescription: null,
    icon: null,
  })
  const view = render(<Panel visible />)
  try {
    expect(screen.getByRole('heading', { name: 'Known course' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Course Content' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Content' }))
    expect(screen.getByRole('heading', { name: 'Course program' })).toBeDefined()
    expect(screen.getByText('Known course')).toBeDefined()
    expect(screen.queryByText(/0%/)).toBeNull()
    expect(getProgram.mock.calls[0]?.[0]).toEqual({ courseId: row.courseId })
    expect(getCourse.mock.calls[0]?.[1].aborted).toBe(true)
  } finally {
    view.unmount()
    library.dispose()
  }
})

// Failure changes library/window.ts: opening an absent destination cannot cancel the current route.
test('a late program intent without an installed destination leaves the current About read alone', () => {
  const pending = Promise.withResolvers<CourseReply>()
  const getCourse = vi.fn<LibraryRemote['getCourse']>(() => pending.promise)
  const library = new LibraryWindow({ listCourses: vi.fn(), getCourse }, document)
  const detach = library.attachCopy({})
  try {
    library.openCourseAbout(row)
    library.openProgram(row)
    expect(getCourse.mock.calls[0]?.[1].aborted).toBe(false)
    expect(library.getSnapshot().selection.about?.header.courseId).toBe(row.courseId)
    expect(library.getSnapshot().program).toBeNull()
  } finally {
    detach()
    library.dispose()
  }
})

// Failures change course-items.tsx (entry), about-content.tsx (facts), or panel.tsx (focus).
test.each([
  { list: 'Прохожу сейчас', name: 'Параллельные вычисления', item: row },
  { list: 'Прохожу сейчас', name: 'О курсе: Параллельные вычисления', item: row },
  { list: 'Недавние курсы', name: 'Геометрия', item: recent },
  { list: 'Недавние курсы', name: 'О курсе: Геометрия', item: recent },
])('opens $name from «$list» and returns without another read', async ({ list, name, item }) => {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    list: (request) => ({
      ok: true,
      value: request.hasActivity
        ? { ...normalPage, items: [recent], limit: 2 }
        : { ...normalPage, items: [row] },
    }),
  })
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
    expect(await about.findByRole('button', { name: 'Повторить загрузку' })).toBeDefined()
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
    expect(about.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'К курсам',
      'Содержание',
      'Содержание курса',
      'Повторить загрузку',
    ])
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

// Failure changes window.ts (superseded selection) or panel.tsx (scroll keyed to the visible page).
test.each([
  { originPage: 'Page 1', watchInvalidated: false },
  { originPage: 'Page 2', watchInvalidated: true },
])(
  'Back returns to the retained query and $originPage after a superseded list reply',
  async ({ originPage, watchInvalidated }) => {
    const pending = Promise.withResolvers<ListReply>()
    const mounted = await mountPlugin(apply, {
      language: 'en',
      list: (request) => {
        if (request.hasActivity) return noRecentItems
        if (request.search === 'geometry') return pending.promise
        const offset = request.offset ?? 0
        return {
          ok: true,
          value: {
            ...normalPage,
            items: [row],
            total: offset === 0 ? 12 : 7,
            offset: Math.min(offset, 5),
          },
        }
      },
    })
    const Copy = mounted.tab.component
    const main = render(<Copy visible />)
    const peer = render(<Copy visible />)
    const panel = within(main.container)
    const peerPane = within(peer.container).getByRole('region', { name: 'Courses' })
    try {
      await ready(mounted)
      fireEvent.click(panel.getByRole('button', { name: 'All Courses' }))
      const search = panel.getByRole('textbox', { name: 'Search by course title' })
      fireEvent.change(search, { target: { value: '  Computing  ' } })
      await act(async () => {
        fireEvent.click(panel.getByRole('button', { name: 'Search' }))
        await Promise.resolve()
      })
      if (originPage === 'Page 2') {
        await act(async () => {
          fireEvent.click(panel.getByRole('button', { name: 'Page 3' }))
          await Promise.resolve()
        })
        expect(mounted.requests.at(-1)).toEqual({ offset: 10, search: '  Computing  ' })
        expect(panel.getByRole('button', { name: 'Page 2', current: 'page' })).toBeDefined()
      }
      const opener = panel.getByRole('button', { name: row.title })
      vi.useFakeTimers()
      fireEvent.change(search, { target: { value: 'geometry' } })
      await act(() => vi.advanceTimersByTimeAsync(500))
      expect(mounted.requests.at(-1)).toEqual({ offset: 0, search: 'geometry' })
      expect(panel.getByRole('button', { name: originPage, current: 'page' })).toBeDefined()
      expect(panel.getByRole('button', { name: row.title })).toBe(opener)
      const reads = mounted.requests.length
      if (watchInvalidated) {
        await act(async () => {
          mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'math' })
          await Promise.resolve()
        })
      }
      const pane = panel.getByRole('region', { name: 'Courses' })
      pane.scrollTop = 137
      peerPane.scrollTop = 68
      fireEvent.scroll(peerPane)
      fireEvent.change(search, { target: { value: 'unsent' } })
      fireEvent.click(opener)
      expect(pane.scrollTop).toBe(0)
      expect(peerPane.scrollTop).toBe(0)
      fireEvent.click(panel.getByRole('button', { name: 'Back to Courses' }))
      await act(() => vi.advanceTimersByTimeAsync(500))
      await act(async () => {
        pending.resolve({ ok: true, value: { ...normalPage, items: [recent] } })
        await pending.promise
      })
      expect(panel.getByRole('heading', { name: 'All Courses' })).toBeDefined()
      expect(search).toHaveProperty('value', '  Computing  ')
      expect(panel.getByRole('button', { name: originPage, current: 'page' })).toBeDefined()
      expect(panel.getByRole('button', { name: row.title })).toBe(opener)
      expect(panel.queryByRole('button', { name: recent.title })).toBeNull()
      expect(document.activeElement).toBe(opener)
      expect(pane.scrollTop).toBe(137)
      expect(peerPane.scrollTop).toBe(68)
      expect(mounted.requests.slice(reads)).toEqual(
        watchInvalidated ? [{ offset: 5, search: '  Computing  ' }] : [],
      )
    } finally {
      main.unmount()
      peer.unmount()
      vi.useRealTimers()
      await mounted.dispose()
    }
  },
)

// Failures change window.ts (selection shared within, not across windows) or panel.tsx (copy anchors).
test('preserves the filtered page and copy-local scroll, restoring focus only in the initiating copy', async () => {
  let firstItem = row
  const first = await mountPlugin(apply, {
    language: 'en',
    list: (request) =>
      request.hasActivity
        ? noRecentItems
        : {
            ok: true,
            value: { ...normalPage, items: [firstItem], total: 7, offset: request.offset ?? 0 },
          },
  })
  const second = await mountPlugin(apply, {
    language: 'en',
    list: (request) =>
      request.hasActivity ? noRecentItems : { ok: true, value: { ...normalPage, items: [recent] } },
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
    const scrollPane = panel.getByRole('region', { name: 'Courses' })
    const peerScrollPane = peerPanel.getByRole('region', { name: 'Courses' })
    const arriving = '[data-dsh-learn-arrival]'
    expect(scrollPane.querySelector(arriving)).toBeNull()
    scrollPane.scrollTop = 137
    peerScrollPane.scrollTop = 68
    fireEvent.scroll(peerScrollPane)
    fireEvent.change(search, { target: { value: '  Computing  ' } })
    await navigate(() => fireEvent.click(panel.getByRole('button', { name: 'Search' })))
    fireEvent.click(source)
    expect(scrollPane.scrollTop).toBe(0)
    expect(peerScrollPane.scrollTop).toBe(0)
    const about = panel.getByRole('region', { name: 'About the Course' })
    const description = about.querySelector('.dsh-learn-about-body')
    expect(description).not.toBeNull()
    expect([...scrollPane.querySelectorAll(arriving)]).toEqual([description])
    scrollPane.scrollTop = 245
    fireEvent.scroll(scrollPane)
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
    expect(scrollPane.querySelector(arriving)).toBeNull()
    fireEvent.click(peerPanel.getByRole('button', { name: 'Back to Courses' }), { detail: 1 })
    expect(document.activeElement).toBe(chat)
    expect([...scrollPane.querySelectorAll(arriving)]).toEqual([
      source.closest('[data-dsh-learn-list]'),
    ])
    expect(about.querySelector(arriving)).toBeNull()
    expect(scrollPane.scrollTop).toBe(137)
    expect(peerScrollPane.scrollTop).toBe(68)
    expect(panel.getByRole('heading', { name: 'All Courses' })).toBeDefined()
    expect(panel.getByRole('textbox', { name: 'Search by course title' })).toBe(search)
    expect(search).toHaveProperty('value', '  Computing  ')
    expect(panel.getByRole('button', { name: 'Page 2', current: 'page' })).toBeDefined()
    expect(otherPanel.getByRole('button', { name: 'Back to Courses' })).toBeDefined()
    expect(first.calls).toEqual(calls)

    const peerHeading = peerPanel.getByRole('heading', { name: 'All Courses' })
    vi.spyOn(peerScrollPane, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 80, height: 300 }),
    )
    vi.spyOn(peerHeading, 'getBoundingClientRect').mockImplementation(() =>
      DOMRect.fromRect({ y: 110 - peerScrollPane.scrollTop, height: 24 }),
    )
    const focusPeerPane = vi.spyOn(peerScrollPane, 'focus')
    peerScrollPane.scrollTop = 510
    fireEvent.scroll(peerScrollPane)
    fireEvent.click(source)
    const peerBack = peerPanel.getByRole('button', { name: 'Back to Courses' })
    peerBack.focus()
    fireEvent.click(peerBack, { detail: 0 })
    expect(peerScrollPane.scrollTop).toBe(510)
    expect(document.activeElement).toBe(peerScrollPane)
    expect(focusPeerPane).toHaveBeenLastCalledWith({ preventScroll: true })
    expect(scrollPane.scrollTop).toBe(137)

    fireEvent.click(source)
    firstItem = { ...row, courseId: 'replacement', title: 'Advanced computing' }
    await navigate(() => {
      first.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: row.courseId })
    })
    expect(panel.getByRole('heading', { name: 'Параллельные вычисления' })).toBeDefined()
    fireEvent.click(panel.getByRole('button', { name: 'Back to Courses' }))
    expect(panel.getByRole('button', { name: 'Advanced computing' })).toBeDefined()
    expect(source.isConnected).toBe(false)
    expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'All Courses' }))
    expect(scrollPane.scrollTop).toBe(0)
    search.focus()
    fireEvent.change(search, { target: { value: 'another course' } })
    expect(scrollPane.querySelector(arriving)).toBeNull()
    expect(document.activeElement).toBe(search)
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
  const removedCourse = Promise.withResolvers<CourseReply>()
  let refreshing = false
  let clickStaleEntry: (() => void) | undefined
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (request.hasActivity) return noRecentItems
      if (refreshing) {
        clickStaleEntry?.()
        return held.promise
      }
      return { ok: true, value: { ...normalPage, items: [row, recent], total: 2 } }
    },
    readCourse: (request) =>
      request.courseId === row.courseId
        ? removedCourse.promise
        : Promise.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } }),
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
    expect(screen.getByText('The course was not found or has already been removed')).toBeDefined()
    expect(document.activeElement).toBe(chat)
    expect(rows().queryByRole('button', { name: row.title })).toBeNull()
    expect(rows().queryByRole('button', { name: `About the Course: ${row.title}` })).toBeNull()
    fireEvent.click(source)
    await act(async () => {
      removedCourse.resolve({ ok: true, value: confirmed })
      await removedCourse.promise
    })
    expect(screen.queryByRole('region', { name: 'About the Course' })).toBeNull()
    expect(mounted.courseRequests).toEqual([{ courseId: row.courseId }])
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

// Failure changes about-page.tsx (reading order) or panel.tsx (recovered opener offset).
test('keeps the About icon layout on list failure and restores the recovered opener', async () => {
  const described = { ...recent, shortDescription: 'Фигуры и доказательства' }
  let refreshing = false
  let items: typeof normalPage.items = [described]
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list: (request) => {
      if (refreshing) return { ok: false, error: { code: 'dsh-learn/storage-unavailable' } }
      return {
        ok: true,
        value: { ...normalPage, items: request.hasActivity ? [described] : items },
      }
    },
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await ready(mounted)
    const panel = screen.getByRole('region', { name: 'Courses' })
    const openerName = `About the Course: ${recent.title}`
    const openerListName = 'Learning now'
    const opener = within(screen.getByRole('list', { name: openerListName })).getByRole('button', {
      name: openerName,
    })
    panel.scrollTop = 120
    vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ y: 30 }))
    vi.spyOn(opener, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ y: 54 }))
    fireEvent.click(opener)
    const about = screen.getByRole('region', { name: 'About the Course' })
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
    const rail = about.querySelector('.dsh-learn-about-rail')
    if (!(rail instanceof HTMLElement)) throw new Error('Expected the About course rail')
    expect(rail.querySelector('.dsh-learn-course-icon img')?.getAttribute('src')).toBe(
      '/dsh-learn/files/math/cover',
    )
    const view = within(about)
    const back = view.getByRole('button', { name: 'Back to Courses' })
    const title = view.getByRole('heading', { name: 'Геометрия', level: 2 })
    const description = view.getByText('Фигуры и доказательства')
    const navigation = view.getByRole('navigation', { name: 'About the Course' })
    const follows = (before: Element, after: Element) =>
      before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING
    expect(follows(back, title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(follows(title, description)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(follows(description, navigation)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(about.querySelector('.dsh-learn-about-header img')).toBeNull()
    const iconLayout = [...panel.querySelectorAll('style')].find((style) =>
      style.textContent.includes('.dsh-learn-course-icon {\n  display: grid;'),
    )
    expect(iconLayout).toBeDefined()
    expect(iconLayout?.textContent).toContain('.dsh-learn-course-icon :is(svg, img)')
    expect(opener.isConnected).toBe(false)

    refreshing = false
    items = [row, recent]
    await act(async () => {
      mounted.open({
        topic: 'course',
        cursor: { epoch: 'one', sequence: 2 },
        courseId: row.courseId,
      })
      await Promise.resolve()
    })
    const replacement = within(
      screen.getByRole('list', { name: openerListName, hidden: true }),
    ).getByRole('button', { name: openerName, hidden: true })
    expect(replacement).not.toBe(opener)
    vi.spyOn(replacement, 'getBoundingClientRect').mockImplementation(() =>
      DOMRect.fromRect({ y: 240 - panel.scrollTop }),
    )
    fireEvent.click(within(about).getByRole('button', { name: 'Back to Courses' }))
    expect(document.activeElement).toBe(replacement)
    expect(panel.scrollTop).toBe(186)
  } finally {
    unmount()
    await mounted.dispose()
  }
})
