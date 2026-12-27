import {
  act,
  cleanup,
  fireEvent,
  type queries,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { CourseReply } from '../../../packages/learn/src/client/host-types.ts'
import { apply } from '../../../packages/learn/src/client/index.ts'
import type { CourseView } from '../../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from '../axe.ts'
import { mountPlugin, normalPage } from '../mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

afterEach(cleanup)

const row = normalPage.items[0]
if (!row) throw new Error('Missing course fixture')
const rowTitle = row.title

const confirmed: CourseView = {
  ...row,
  title: 'Параллельные вычисления',
  counts: { modules: 2, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
  metrics: {
    score: 0,
    maxScore: 90,
    preparedMaxScore: 0,
    passThreshold: 40,
    progressPercent: 0,
    passed: false,
    thresholdReachable: false,
  },
  description: null,
  rules: { passThreshold: 40, attemptLimit: null, countingRule: 'best' },
  topics: [
    { moduleId: '4', title: 'Потоки', readiness: 'not-prepared', caption: 'not-prepared' },
    { moduleId: '1', title: 'Очереди', readiness: 'not-prepared', caption: 'preparing' },
  ],
  changeNumber: 8,
}

const description = {
  about: '#### Обзор\n\nНачните с **потоков**.',
  outcomes: '- Создавать *очереди*',
  audience: 'Для инженеров.',
  prerequisites: 'Основы Python.',
  learningFlow: 'Упражнения и примеры.',
}

async function openAbout(
  reply: CourseReply,
  verify: (about: ReturnType<typeof within<typeof queries>>) => void | Promise<void>,
) {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    readCourse: () => Promise.resolve(reply),
  })
  const Copy = mounted.tab.component
  const { unmount } = render(<Copy visible />)
  try {
    await act(async () => {
      mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
      await Promise.resolve()
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: rowTitle }))
      await Promise.resolve()
    })
    await verify(within(screen.getByRole('region', { name: 'О курсе' })))
  } finally {
    unmount()
    await mounted.dispose()
  }
}

function showCourse(value: CourseView, verify: Parameters<typeof openAbout>[1]) {
  return openAbout({ ok: true, value }, verify)
}

// Failure changes about-content.tsx: the confirmed ready path keeps the plan independently of prose.
test('a confirmed missing description keeps zero prepared counts and ordered topics', async () => {
  await showCourse(confirmed, (about) => {
    expect(about.getByText('Описание пока не добавлено')).toBeDefined()
    expect(about.getByText('2 модуля')).toBeDefined()
    expect(about.getByText('0 подготовленных уроков')).toBeDefined()
    expect(about.getByText('0 подготовленных шагов')).toBeDefined()
    expect(about.getByText('Подготовлено 0 из 2 модулей')).toBeDefined()
    expect(about.getByRole('heading', { name: 'Темы курса' })).toBeDefined()
    expect(about.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Потоки — Не подготовлен',
      'Очереди — Подготовка',
    ])
    expect(about.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'К курсам',
      'Содержание',
      'Содержание курса',
      'Подробная программа',
    ])
  })
})

// Failure changes about-content.tsx: a row is not a confirmed absent description.
test('a failed read with a library row never claims the description is missing', async () => {
  await openAbout({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } }, (about) => {
    expect(about.getByRole('heading', { name: 'В курс входят' })).toBeDefined()
    expect(about.queryByText('Описание пока не добавлено')).toBeNull()
    expect(about.queryByRole('heading', { name: 'Темы курса' })).toBeNull()
  })
})

// Failure changes about-content.tsx (stored sections and topics) or reading/safe-markdown.tsx.
test('renders five ordered sections as Markdown and all five canonical caption variants', async () => {
  await showCourse(
    {
      ...confirmed,
      description,
      counts: { modules: 5, preparedModules: 1, preparedLessons: 2, preparedSteps: 14 },
      metrics: { ...confirmed.metrics, preparedMaxScore: 35 },
      topics: [
        { moduleId: '4', title: 'Потоки', readiness: 'not-prepared', caption: 'not-prepared' },
        { moduleId: '1', title: 'Очереди', readiness: 'not-prepared', caption: 'preparing' },
        { moduleId: '5', title: 'Семафоры', readiness: 'prepared', caption: 'none' },
        {
          moduleId: '2',
          title: 'Мьютексы',
          readiness: 'not-prepared',
          caption: 'preparation-stopped',
        },
        {
          moduleId: '3',
          title: 'Каналы',
          readiness: 'not-prepared',
          caption: 'preparation-failed',
        },
      ],
    },
    (about) => {
      expect(about.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual([
        'В курс входят',
        'О курсе',
        'Чему вы научитесь',
        'Для кого этот курс',
        'Начальные требования',
        'Как устроено обучение',
        'Темы курса',
      ])
      expect(about.getByRole('heading', { name: 'Обзор' })).toBeDefined()
      expect(about.getByText('потоков', { selector: 'strong' })).toBeDefined()
      expect(about.getByText('очереди', { selector: 'em' })).toBeDefined()
      expect(about.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
        'Создавать очереди',
        'Потоки — Не подготовлен',
        'Очереди — Подготовка',
        'Семафоры',
        'Мьютексы — Подготовка остановлена',
        'Каналы — Ошибка подготовки',
      ])
      expect(about.getByText('14 подготовленных шагов')).toBeDefined()
      expect(about.getByText('Подготовлено 1 из 5 модулей')).toBeDefined()
    },
  )
})

// Failure changes about-content.tsx: empty fields are omitted, not reinterpreted as null.
test('omits empty and whitespace-only sections without switching to no description', async () => {
  await showCourse(
    { ...confirmed, description: { ...description, outcomes: '', prerequisites: ' \n ' } },
    (about) => {
      expect(about.queryByRole('heading', { name: 'Чему вы научитесь' })).toBeNull()
      expect(about.queryByRole('heading', { name: 'Начальные требования' })).toBeNull()
      expect(about.getByRole('heading', { name: 'Для кого этот курс' })).toBeDefined()
      expect(about.queryByText('Описание пока не добавлено')).toBeNull()
    },
  )
})

// Failure changes reading/safe-markdown.tsx: user content gets neither active media nor file actions.
test('keeps only HTTP and HTTPS links actionable and shows raw source as text', async () => {
  const rawTag = '<img src="https://example.invalid/raw.png" alt="Сырой тег">'
  const rawScript = '<script>void 0</script>'
  const about = [
    '[Чтение](http://example.invalid/read) и [Справка][guide]',
    '[Почта](mailto:learner@example.invalid)',
    '[Файл](/notes.md)',
    '[Данные](data:text/plain,example)',
    '[Передача][transfer]',
    '![Картинка](https://example.invalid/image.png) и ![Схема][guide]',
    rawTag,
    rawScript,
    '[guide]: https://example.invalid/guide',
    '[transfer]: ftp://example.invalid/book',
  ].join('\n\n')
  await showCourse({ ...confirmed, description: { ...description, about } }, async (page) => {
    const links = page.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'http://example.invalid/read',
      'https://example.invalid/guide',
      'https://example.invalid/image.png',
      'https://example.invalid/guide',
    ])
    const reading = page.getByRole('link', { name: 'Чтение' })
    expect(reading.tabIndex).toBe(0)
    reading.focus()
    expect(document.activeElement).toBe(reading)
    for (const text of ['Почта', 'Файл', 'Данные', 'Передача']) {
      expect(page.getByText(text)).toBeDefined()
    }
    const region = screen.getByRole('region', { name: 'О курсе' })
    expect(region.textContent).toContain(rawTag)
    expect(region.textContent).toContain(rawScript)
    expect(region.querySelector('img, script')).toBeNull()
    expect(await accessibilityViolations(region)).toEqual([])
  })
})

const reachable = { ...confirmed.metrics, preparedMaxScore: 90, thresholdReachable: true }
const preparedTopic = {
  moduleId: '4',
  title: 'Потоки',
  readiness: 'prepared',
  caption: 'none',
} as const
const fullyPrepared: CourseView = {
  ...confirmed,
  topics: [preparedTopic],
  counts: { modules: 1, preparedModules: 1, preparedLessons: 2, preparedSteps: 14 },
}
const partlyPrepared: CourseView = {
  ...fullyPrepared,
  topics: [preparedTopic, ...confirmed.topics.slice(1)],
  counts: { ...fullyPrepared.counts, modules: 2 },
}

// Failure changes about-content.tsx: the three measures and PASS-13 use the confirmed facts.
test.each([
  {
    position: 'at the threshold',
    metrics: { ...reachable, score: 40, passed: true, progressPercent: 43 },
    points: 'Баллы: 40 из 90',
    progress: 'Материалы: 43%',
    result: 'Формально пройден',
  },
  {
    position: 'above the threshold',
    metrics: { ...reachable, score: 72, passed: true, progressPercent: 65 },
    points: 'Баллы: 72 из 90',
    progress: 'Материалы: 65%',
    result: 'Формально пройден',
  },
  {
    position: 'below a reachable threshold',
    metrics: { ...reachable, score: 39, progressPercent: 100 },
    points: 'Баллы: 39 из 90',
    progress: 'Материалы: 100%',
    result: 'Порог пока не достигнут',
  },
  {
    position: 'below an unreachable threshold',
    metrics: { ...confirmed.metrics, score: 22, preparedMaxScore: 35, progressPercent: 25 },
    points: 'Баллы: 22 из 90',
    progress: 'Материалы: 25%',
    result: 'Прохождение пока недостижимо: в подготовленных модулях 35 баллов, порог 40',
  },
])(
  'keeps points, material progress and result independent $position',
  async ({ metrics, points, progress, result }) => {
    const course = metrics.thresholdReachable ? fullyPrepared : partlyPrepared
    await showCourse(
      { ...course, metrics, section: metrics.passed ? 'completed' : 'in-progress' },
      (about) => {
        if (metrics.thresholdReachable) {
          expect(about.getByText('Подготовлено 1 из 1 модулей')).toBeDefined()
        }
        expect(about.getByText('Порог зачёта: 40 / 90 баллов')).toBeDefined()
        expect(about.getByText(points)).toBeDefined()
        expect(about.getByText(progress)).toBeDefined()
        expect(about.getByText(result)).toBeDefined()
        for (const other of [
          'Формально пройден',
          'Порог пока не достигнут',
          'Прохождение пока недостижимо: в подготовленных модулях 35 баллов, порог 40',
        ]) {
          if (other !== result) expect(about.queryByText(other)).toBeNull()
        }
      },
    )
  },
)

// Failure changes about-content.tsx: the instruction is read-only and names the confirmed course.
test('diagnostic wait preserves About and explains what to write without starting any action', async () => {
  await showCourse({ ...confirmed, awaitingDiagnostic: true }, (about) => {
    expect(about.getByText('Ждёт диагностики')).toBeDefined()
    expect(
      about.getByText(
        'Чтобы открыть уроки, ответьте на короткие вопросы в чате DSH. „Не знаю“ — тоже ответ. Напишите агенту: „Продолжи диагностику курса Параллельные вычисления“',
      ),
    ).toBeDefined()
    expect(about.getByRole('heading', { name: 'Темы курса' })).toBeDefined()
    expect(about.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'К курсам',
      'Содержание',
      'Содержание курса',
      'Подробная программа',
    ])
    expect(about.queryByRole('link')).toBeNull()
  })
})
