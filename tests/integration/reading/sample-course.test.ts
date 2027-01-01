import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import * as host from '../../../packages/learn/src/host/index.ts'
import { parseCourseFileRecord } from '../../../packages/learn/src/host/reading/storage/course-file-record.ts'
import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { ROOT_NAME } from '../../../packages/learn/src/host/storage/course-file-names.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { STORE_OPEN } from '../../../packages/learn/src/host/storage/profile-store-lock.ts'
import { envelopeSchema } from '../../../packages/learn/src/host/storage/record-envelope.ts'
import { initializeStoreState } from '../../../packages/learn/src/host/storage/store-state.ts'
import type { ChoiceAnswer, SubmitAnswerRequest } from '../../../packages/learn/src/host/types.ts'
import type { Learn } from '../../fixtures/sample-course/publication.ts'
import { initializeReadingFixture } from '../../fixtures/sample-course/reading-fixture.ts'
import { russianReadingVisualByCourseId } from '../../fixtures/sample-course/russian-reading-visual.ts'
import { type Context, withNativeStore } from '../fixtures/native-store.ts'

type FixtureRead = Pick<
  DshLearnService,
  | 'listCourses'
  | 'getCourse'
  | 'getProgram'
  | 'getStep'
  | 'getSource'
  | 'submitAnswer'
  | 'resolveSubmission'
  | 'saveDraft'
>
type Resource = (
  request: Request,
  peer: { principal: { kind: 'owner' }; signal: AbortSignal },
) => Promise<Response>
const OK = 200
const courseId = 'f5b0d12e-bc67-4a81-b800-000000000100'
const pythonId = 'f5b0d12e-bc67-4a81-b800-000000100000'
const singleChoice = { courseId: pythonId, stepId: 'f5b0d12e-bc67-4a81-b800-000000100213' }
const multipleChoice = { courseId: pythonId, stepId: 'f5b0d12e-bc67-4a81-b800-000000100214' }
const zeroChoice = { courseId: pythonId, stepId: 'f5b0d12e-bc67-4a81-b800-000000100216' }

/**
 * Follow the historical pin from a published block to the served PDF; invoke the registered
 * resource with the ordinary owner principal without running an HTTP server.
 * @param learn - Published reads from the mounted fixture.
 * @param resource - Registered file resource from that same mount.
 * @returns The first published step for further fixture assertions.
 */
async function expectReadingCourse(learn: FixtureRead, resource: Resource) {
  const [first, second, anotherLesson, final] = [
    'f5b0d12e-bc67-4a81-b800-000000000107',
    'f5b0d12e-bc67-4a81-b800-000000000108',
    'f5b0d12e-bc67-4a81-b800-000000000109',
    'f5b0d12e-bc67-4a81-b800-000000000110',
  ] as const
  const step = (stepId: string) => learn.getStep({ courseId, stepId })
  const intro = await step(first)
  expect(intro.next).toEqual({ kind: 'step', stepId: second, skippedModuleTitles: [] })
  expect(intro.lesson?.title).toBe('Чтение схемы')
  const [text, saved, omitted, supplement] = intro.blocks
  assert(text?.kind === 'text')
  expect(text.markdown).toContain('## Start here: Север и масштаб')
  expect(text.markdown).toContain('```js\nconst scale = 100')
  expect(text.markdown).toContain('```\nLibrary → bridge → park')
  expect(saved).toMatchObject({
    kind: 'image',
    file: { fileName: 'route.svg' },
    caption: 'От библиотеки к парку',
  })
  expect(omitted).toMatchObject({
    kind: 'image',
    file: null,
    altText: 'Недоступная схема квартала',
  })
  expect(supplement).toMatchObject({ kind: 'text', modelSupplement: true })
  const long = await step(second)
  expect(long.next).toEqual({ kind: 'step', stepId: anotherLesson, skippedModuleTitles: [] })
  const full = long.blocks[0]
  assert(full?.kind === 'text')
  expect(Array.from(full.markdown).length).toBeGreaterThan(2000)
  expect(full.markdown).toMatch(
    /\*\*Финиш проверки:\*\* назовите один ориентир после последнего поворота\.$/u,
  )
  expect((await step(anotherLesson)).next).toEqual({
    kind: 'step',
    stepId: final,
    skippedModuleTitles: ['Условные обозначения'],
  })
  expect((await step(final)).next).toEqual({ kind: 'program' })

  const sources = await Promise.all(
    text.sources.map(({ ref }) => learn.getSource({ courseId, stepId: first, ref })),
  )
  expect(sources.map(({ availability }) => availability)).toEqual([
    'copy',
    'original-only',
    'unavailable',
  ])
  const [pinned, original, erased] = sources
  expect(pinned).toMatchObject({
    ref: { materialVersion: 1, resultNumber: 1, locator: { kind: 'page', start: 1, end: 1 } },
    olderVersion: true,
    excerpt: 'Start at the library and face north before taking the first turn.',
  })
  expect(original).toMatchObject({
    originalUrl: 'https://course-fixture.invalid/landmarks',
    files: [],
  })
  expect(erased).toMatchObject({ originalUrl: null, excerpt: null, files: [] })
  const pdf = pinned?.files[0]
  assert(pdf)
  expect(pdf).toMatchObject({ fileName: 'field-notes.pdf', downloadable: true })
  const reply = await resource(new Request(`http://local.invalid${pdf.url}?download=1`), {
    principal: { kind: 'owner' },
    signal: new AbortController().signal,
  })
  expect(reply.status).toBe(OK)
  expect(reply.headers.get('Content-Disposition')).toMatch(/^attachment;/u)
  const bytes = await reply.text()
  expect(bytes).toMatch(/^%PDF-1\.4\n[\s\S]+\n%%EOF\n$/u)
  expect(bytes).toContain('(Start at the library and face north before taking the first turn.) Tj')
  return intro
}

type FixtureOpening = {
  context: Context
  dir: string
  home: string
  get: (key: string) => unknown
  learn: FixtureRead & Learn
  resource: Promise<Resource>
  store: NonNullable<ReturnType<Context['storageDomain']['get']>>
}

/**
 * The native adapter opens SQLite before Host can establish freshness, so prepare only its
 * owned stamp. Capture the registered resource without listening and dispose before home cleanup.
 * @param exercise - Assertions against one opening's native reads, rows and file resource.
 * @param reopen - Optional assertions after a fresh Host and native domain over the same files.
 */
async function withReadingFixture(
  exercise: (opening: FixtureOpening) => Promise<void>,
  reopen?: (opening: FixtureOpening) => Promise<void>,
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-fixture-')))
  const dir = join(home, 'profiles', 'fixture')
  try {
    await mkdir(join(dir, 'dsh-learn'), { recursive: true })
    await openReadingFixture(home, dir, exercise, true)
    if (reopen) await openReadingFixture(home, dir, reopen, false)
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

/**
 * @param home - The witness's verified temporary home.
 * @param dir - Its profile, preserved between openings.
 * @param exercise - Native actions and observations scoped to this opening.
 * @param fresh - Prove creation only on the first opening; recovery must see its persisted rows.
 */
async function openReadingFixture(
  home: string,
  dir: string,
  exercise: (opening: FixtureOpening) => Promise<void>,
  fresh: boolean,
) {
  await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
    if (fresh) {
      const opening = await facility.open(nativeDomain)
      try {
        const stamp = { pluginVersion: '1.0.0', updatedAt: '2026-01-03T00:00:00.000Z' }
        await initializeStoreState(opening.table('store_state'), stamp, true)
      } finally {
        await opening.close()
      }
    }
    ctx.provide('profileContext', { home, name: 'fixture', dir })
    const captured = Promise.withResolvers<Resource>()
    ctx.provide('webServer', {
      register: ({ resource }: { resource: Resource }) => {
        captured.resolve(resource)
        return () => {}
      },
    })
    const mount = ctx.plugin(host)
    try {
      await mount
      const store = await vi.waitFor(() => {
        const opened = facility.get(nativeDomain.name)
        assert(opened)
        return opened
      })
      await exercise({
        context: ctx,
        dir,
        home,
        get: (key) => ctx.get(key) as unknown,
        learn: ctx.get('dshLearn') as FixtureRead & Learn,
        resource: captured.promise,
        store,
      })
    } finally {
      await mount.dispose()
    }
  })
}

test('one owned native opening exposes the complete synthetic reading course and reuses it without rewriting', async () => {
  await withReadingFixture(async ({ dir, home, get, learn, resource }) => {
    const signal = new AbortController().signal
    await expect(initializeReadingFixture(get, home, signal)).rejects.toThrow(
      'does not own the native profile opening',
    )
    await expect(initializeReadingFixture(get, dir, AbortSignal.abort())).rejects.toMatchObject({
      name: 'AbortError',
    })
    await initializeReadingFixture(get, dir, signal)
    const intro = await expectReadingCourse(learn, await resource)
    await initializeReadingFixture(get, dir, signal)
    await expect(learn.getStep({ courseId, stepId: intro.stepId })).resolves.toStrictEqual(intro)
  })
})

// Failure changes the fixture's published condition, private key or composed step placement.
test('the Russian sample publishes and grades the single-choice board without exposing its key', async () => {
  await withReadingFixture(async ({ dir, get, learn }) => {
    await initializeReadingFixture(get, dir, new AbortController().signal, learn)
    const step = await learn.getStep(singleChoice)
    expect(step).toMatchObject({
      kind: 'exercise',
      position: 3,
      lesson: { number: '2.1', title: 'Введение в асинхронность' },
      exercise: {
        spec: { form: { kind: 'single-choice' }, maxPoints: 2, grading: { kind: 'exact' } },
      },
    })
    expect(JSON.stringify(step)).not.toMatch(
      /correctIds|mistakeNotes|correctComment|incorrectComment/,
    )
    const request: SubmitAnswerRequest = {
      ...singleChoice,
      submissionId: '5affa319-f388-4b79-97f6-350478e861f1',
      stepVersion: 1,
      presentationRevision: 0,
      variantId: null,
      answer: { kind: 'single-choice', optionIds: ['http'] },
    }
    const submission = await learn.submitAnswer(request)
    expect(submission).toMatchObject({ status: 'accepted', attempt: null })
    expect(JSON.stringify(submission)).not.toMatch(
      /Цикл событий работает, пока клиент ждёт ответ|correctIds/,
    )
    await expect
      .poll(() => learn.resolveSubmission(request))
      .toMatchObject({
        status: 'graded',
        attempt: {
          attemptNumber: 1,
          verdict: 'correct',
          result: {
            points: 2,
            success: true,
            assessedBy: 'formal',
            correctParts: null,
            comment: 'Цикл событий работает, пока клиент ждёт ответ.',
          },
        },
      })
  })
}, 20_000)

// Failure changes the owned Russian sample records or published reading text, not the native adapter.
// The timeout covers opening and seeding 13 courses in native storage, not learner-facing latency.
test('reads the Russian design sample through the owned list, About, program and Next', async () => {
  await withReadingFixture(async ({ dir, get, learn }) => {
    await initializeReadingFixture(get, dir, new AbortController().signal, learn)
    const first = await learn.listCourses({})
    const second = await learn.listCourses({ offset: 5 })
    const last = await learn.listCourses({ offset: 10 })
    expect(first).toMatchObject({ total: 13, offset: 0, limit: 5, hasMore: true, unreadable: [] })
    expect(second).toMatchObject({ total: 13, offset: 5, limit: 5, hasMore: true, unreadable: [] })
    expect(last).toMatchObject({ total: 13, offset: 10, limit: 5, hasMore: false, unreadable: [] })
    expect(first.items.map(({ title }) => title)).toEqual([
      'Python: от основ к практике',
      'SQL: выборка и анализ данных',
      'Основы композиции текста: от замысла до ясного изложения',
      'Kubernetes и Helm: развёртывание и сопровождение приложений',
      'Алгоритмы и структуры данных: решение практических задач',
    ])
    expect(second.items.map(({ title }) => title)).toEqual([
      'Git: командная работа, ветвление и разбор конфликтов',
      'Английский для IT: документация и профессиональное общение',
      'Основы статистики: анализ данных и проверка гипотез',
      'Проектирование API: REST, контракты и обработка ошибок',
      'Linux: командная строка и автоматизация повседневных задач',
    ])
    const lastTitles = [
      'Введение в Python: первые программы',
      'Основы командной строки',
      'Чтение карты',
    ]
    expect(last.items.map(({ title }) => title)).toEqual(lastTitles)

    const [python] = first.items
    assert(python)
    // Native reads have only text markers and no persisted scores, study marks or list activity.
    expect(python).toMatchObject({
      section: 'in-progress',
      metrics: { score: 0, progressPercent: 0, passThreshold: 60, maxScore: 100 },
      lastActivityAt: null,
      currentLesson: null,
    })
    // The two board-only Completed rows must still appear in the native in-progress list.
    const inProgress = await learn.listCourses({ section: 'in-progress', offset: 10 })
    expect(inProgress).toMatchObject({
      total: 13,
      offset: 10,
      limit: 5,
      hasMore: false,
      unreadable: [],
      items: lastTitles.map((title) => ({ title, section: 'in-progress' })),
    })
    const recent = await learn.listCourses({
      section: 'in-progress',
      hasActivity: true,
      sort: '-lastActivityAt',
      limit: 2,
    })
    const completed = await learn.listCourses({ section: 'completed' })
    expect(recent).toMatchObject({ total: 0, items: [] })
    expect(completed).toMatchObject({ total: 0, items: [] })
    const designRows = [...first.items, ...second.items, ...last.items.slice(0, 2)]
    // The later browser override is scoped by these exact IDs, not by titles or by response position.
    expect(new Set(russianReadingVisualByCourseId.keys())).toEqual(
      new Set(designRows.map(({ courseId }) => courseId)),
    )
    const visualFor = (title: string) => {
      const row = designRows.find((course) => course.title === title)
      assert(row)
      return russianReadingVisualByCourseId.get(row.courseId)
    }
    expect(visualFor('Python: от основ к практике')).toMatchObject({
      section: 'in-progress',
      progressPercent: 16,
      score: 18,
      maxScore: 100,
      lastActivityAt: '2026-02-20T12:00:00.000Z',
      currentLesson: {
        lesson: {
          moduleId: 'f5b0d12e-bc67-4a81-b800-000000100200',
          lessonId: 'f5b0d12e-bc67-4a81-b800-000000100210',
          number: '2.1',
          title: 'Введение в асинхронность',
        },
        completedSteps: 2,
        totalSteps: 6,
        nextLessonTitle: null,
      },
    })
    expect(visualFor('SQL: выборка и анализ данных')).toMatchObject({
      section: 'in-progress',
      progressPercent: 60,
      score: 24,
      maxScore: 40,
      lastActivityAt: '2026-02-20T11:00:00.000Z',
      currentLesson: {
        lesson: {
          moduleId: 'f5b0d12e-bc67-4a81-b800-000000101100',
          lessonId: 'f5b0d12e-bc67-4a81-b800-000000101110',
          number: '',
          title: 'Группировка данных и агрегатные функции',
        },
        nextLessonTitle: 'объединение таблиц',
      },
    })
    expect(visualFor('Введение в Python: первые программы')).toMatchObject({
      section: 'completed',
      progressPercent: 100,
      score: 20,
    })
    expect(visualFor('Основы командной строки')).toMatchObject({
      section: 'completed',
      progressPercent: 100,
      score: 18,
    })

    const address = { courseId: python.courseId }
    const about = await learn.getCourse(address)
    const program = await learn.getProgram(address)
    expect(about).toMatchObject({
      title: 'Python: от основ к практике',
      shortDescription: 'Практический курс Python: от небольших программ к асинхронным операциям.',
      counts: { modules: 6, preparedModules: 4, preparedLessons: 18, preparedSteps: 108 },
      rules: { passThreshold: 60 },
      metrics: {
        score: 0,
        progressPercent: 0,
        passThreshold: 60,
        maxScore: 100,
        preparedMaxScore: 80,
      },
    })
    expect(about.description).toEqual({
      about:
        'Курс помогает уверенно работать с Python и понимать, как программы выполняют **несколько операций** без последовательного ожидания каждого результата.\n\nОт коротких примеров мы переходим к работе с **корутинами, задачами и результатами**. Объяснения дополняются видео, вопросами и практикой программирования.',
      outcomes:
        '- Читать и изменять небольшие программы на Python.\n- Отличать операции ввода-вывода от вычислений и выбирать подходящий способ выполнения.\n- Создавать корутины и собирать результаты через asyncio.gather.\n- Обрабатывать входные данные и выводить результаты в нужном порядке.',
      audience:
        '**Для начинающих разработчиков** и тех, кто уже пишет простые программы на Python, но хочет разобраться в асинхронности и перейти к самостоятельной практике.',
      prerequisites:
        'Достаточно базового знакомства с переменными, условиями, циклами и функциями. Для программных заданий используется **Python 3.12**.',
      learningFlow:
        'Материалы разбиты на модули, уроки и шаги: текст, видео, вопросы и программирование. Изученные материалы и полученные баллы учитываются отдельно.\n\nКурс дополняется постепенно: сейчас подготовлены 4 из 6 модулей, 18 уроков и 108 шагов. Два последних модуля пока не содержат подготовленных уроков.',
    })
    expect(about.topics.map(({ title, caption }) => [title, caption])).toEqual([
      ['Начало', 'none'],
      ['Основы асинхронного программирования', 'none'],
      ['Awaitable объекты', 'none'],
      ['Основы работы с asyncio', 'none'],
      ['Практические проекты', 'not-prepared'],
      ['Итоговый модуль', 'not-prepared'],
    ])
    expect(program.title).toBe('Python: от основ к практике')
    expect(program.metrics).toMatchObject({
      score: 0,
      progressPercent: 0,
      passThreshold: 60,
      maxScore: 100,
      preparedMaxScore: 80,
    })
    expect(
      program.modules.map(({ readiness, weightPercent, maxPoints, lessons }) => [
        readiness,
        weightPercent,
        maxPoints,
        lessons.length,
      ]),
    ).toEqual([
      ['prepared', 10, 10, 1],
      ['prepared', 25, 25, 6],
      ['prepared', 25, 25, 7],
      ['prepared', 20, 20, 4],
      ['not-prepared', 10, 10, 0],
      ['not-prepared', 10, 10, 0],
    ])
    expect(program.modules.map(({ lessons }) => lessons.map(({ title }) => title))).toEqual([
      ['Введение'],
      [
        'Введение в асинхронность',
        'Основные преимущества asyncio',
        'IO bound и CPU bound',
        'Когда полезна асинхронность',
        'Когда асинхронность не помогает',
        'GIL и конкурентное выполнение',
      ],
      [
        'Основные элементы asyncio',
        'Coroutines / Корутины',
        'Task / Задачи',
        'Future / Футуры',
        'Awaitable объекты',
        'Ключевое слово await',
        'Цикл событий / Event loop',
      ],
      [
        'Запуск корутин',
        'Одновременные операции',
        'Ограничение параллелизма',
        'Отмена и завершение',
      ],
      [],
      [],
    ])
    const lesson = program.modules[1]?.lessons[0]
    assert(lesson)
    expect(lesson).toMatchObject({
      number: '2.1',
      title: 'Введение в асинхронность',
      totalSteps: 6,
    })
    expect(lesson.steps.map(({ position }) => position)).toEqual([1, 2, 3, 4, 5, 6])
    expect(new Set(lesson.steps.map(({ stepId }) => stepId)).size).toBe(6)
    const [entry, following] = lesson.steps
    assert(entry && following)
    const step = await learn.getStep({ ...address, stepId: entry.stepId })
    expect(step).toMatchObject({
      courseTitle: 'Python: от основ к практике',
      lesson: { number: '2.1', title: 'Введение в асинхронность' },
      position: 1,
      next: { kind: 'step', stepId: following.stepId, skippedModuleTitles: [] },
    })
    const [text, image] = step.blocks
    assert(text?.kind === 'text')
    expect(text.markdown).toContain(
      '# Зачем нужна асинхронность\n\n## Пока одна операция ждёт, другая может работать',
    )
    expect(text.markdown).toContain('```python\nimport time\n\ndef fetch(name):')
    expect(text.markdown).toContain('# Total waiting time: about 3 seconds\n```')
    expect(text.markdown).toContain('```python\nimport asyncio\n\nasync def fetch(name):')
    expect(text.markdown).toContain(
      'asyncio.run(main())\n# Total waiting time: about 1 second\n```',
    )
    expect(text.markdown).toContain('CPU-bound задача устроена иначе:')
    expect(text.markdown).toMatch(/Поможет ли asyncio ускорить долгий расчёт без ввода-вывода\?$/u)
    expect(image).toMatchObject({
      kind: 'image',
      altText: 'Три ожидания последовательно и одновременно',
      file: { fileName: 'waiting.svg', mediaType: 'image/svg+xml' },
    })
    assert(step.next.kind === 'step')
    const next = await learn.getStep({ ...address, stepId: step.next.stepId })
    expect(next.position).toBe(2)
    const [nextText] = next.blocks
    assert(nextText?.kind === 'text')
    expect(nextText.markdown).toContain('# Три независимых ожидания')
  })
}, 20_000)

// Failure changes the fixture's choice options/key/placement, not the formal grader's rules.
test('the Russian sample supplies partial, correct and extra-choice outcomes in the same lesson', async () => {
  await withReadingFixture(async ({ dir, get, learn, store }) => {
    await initializeReadingFixture(get, dir, new AbortController().signal, learn)
    const step = await learn.getStep(multipleChoice)
    assert(step.kind === 'exercise')
    const next = {
      kind: 'step',
      stepId: 'f5b0d12e-bc67-4a81-b800-000000100215',
      skippedModuleTitles: [],
    }
    expect(step.next).toStrictEqual(next)
    expect(step.exercise.spec).toMatchObject({
      form: {
        kind: 'multiple-choice',
        options: ['async-sleep', 'async-http', 'sync-query', 'blocking', 'squares'].map(
          (itemId) => ({ itemId }),
        ),
      },
      grading: { kind: 'per-part', pointsPerPart: 1 },
      maxPoints: 2,
    })
    const request = (optionIds: string[]): SubmitAnswerRequest => ({
      ...multipleChoice,
      submissionId: randomUUID(),
      stepVersion: 1,
      presentationRevision: 0,
      variantId: null,
      answer: { kind: 'multiple-choice', optionIds },
    })
    const before = await learn.getProgram({ courseId: pythonId })
    const empty = request([])
    await expect(learn.submitAnswer(empty)).resolves.toMatchObject({
      status: 'rejected',
      rejection: { reason: 'answer-empty' },
      attempt: null,
    })
    await expect(learn.getProgram({ courseId: pythonId })).resolves.toStrictEqual(before)
    await expect(learn.getStep(multipleChoice)).resolves.toStrictEqual(step)

    const cases = [
      {
        optionIds: ['async-sleep'],
        attemptNumber: 1,
        verdict: 'partial',
        result: {
          points: 1,
          success: false,
          correctParts: { correct: 1, total: 2 },
          message: 'верно 1 из 2',
        },
        best: 1,
      },
      {
        optionIds: ['async-http', 'async-sleep'],
        attemptNumber: 2,
        verdict: 'correct',
        result: {
          points: 2,
          success: true,
          correctParts: { correct: 2, total: 2 },
          message: 'верно 2 из 2',
        },
        best: 2,
      },
      {
        optionIds: ['async-sleep', 'blocking'],
        attemptNumber: 3,
        verdict: 'incorrect',
        result: {
          points: 0,
          success: false,
          correctParts: { correct: 1, total: 2 },
          message: 'верно 1 из 2, есть лишний вариант',
          comment:
            'Блокирующая пауза задерживает весь цикл событий.\n\nПроверьте, где ожидание действительно отдаёт управление.',
        },
        best: 2,
      },
    ] as const
    for (const { optionIds, attemptNumber, verdict, result, best } of cases) {
      const submitted = request([...optionIds])
      await expect(learn.submitAnswer(submitted)).resolves.toMatchObject({
        status: 'accepted',
        attempt: null,
      })
      await expect
        .poll(() => learn.resolveSubmission(submitted))
        .toMatchObject({
          status: 'graded',
          attempt: { attemptNumber, verdict, result: { ...result, assessedBy: 'formal' } },
          effective: { points: best, completed: attemptNumber > 1 },
          budget: { used: attemptNumber, reserved: 0 },
        })
      await expect(learn.getStep(multipleChoice)).resolves.toMatchObject({ next })
    }
    await expect(learn.getProgram({ courseId: pythonId })).resolves.toMatchObject({
      metrics: { score: 2, passThreshold: 60 },
    })

    // Let native storage confirm acceptance, then remove only this fixture's pinned check.
    // No browser response or grader result is synthesized.
    const checks = store.table('exercise_checks')
    const key = `${pythonId}/${multipleChoice.stepId}/1/1`
    const original = checks.get(key)
    assert(original)
    const rows = store.table('submissions')
    const put = rows.put.bind(rows)
    const refused = vi.spyOn(rows, 'put').mockImplementationOnce(async (recordKey, value) => {
      await put(recordKey, value)
      await checks.delete(key)
    })
    const failed = request(['blocking', 'async-sleep'])
    const confirmed = await learn.getProgram({ courseId: pythonId })
    try {
      await expect(learn.submitAnswer(failed)).resolves.toMatchObject({ status: 'accepted' })
      await expect
        .poll(() => learn.resolveSubmission(failed))
        .toMatchObject({
          status: 'failed',
          failureReason: 'host-restarted',
          canRetryCheck: false,
          attempt: null,
          answer: { answer: failed.answer },
          budget: { used: 3, reserved: 0 },
          effective: { points: 2, completed: true, bestAttemptNumber: 2 },
        })
    } finally {
      refused.mockRestore()
      await checks.put(key, original)
    }
    await expect(learn.getProgram({ courseId: pythonId })).resolves.toStrictEqual(confirmed)
    await expect(learn.getStep(multipleChoice)).resolves.toMatchObject({ next, completed: true })
  })
}, 20_000)

// Failure changes the fixture's zero-point form, trusted variant identity or restart inputs.
test('the Russian sample recovers a lost zero-point response on the same saved choice and order', async () => {
  const answer: ChoiceAnswer = { kind: 'single-choice', optionIds: ['yield'] }
  const request: SubmitAnswerRequest = {
    ...zeroChoice,
    submissionId: randomUUID(),
    stepVersion: 1,
    presentationRevision: 0,
    variantId: null,
    answer,
  }
  let order: string[] = []
  await withReadingFixture(
    async ({ dir, get, learn, store }) => {
      await initializeReadingFixture(get, dir, new AbortController().signal, learn)
      const initial = await learn.getStep(zeroChoice)
      assert(initial.kind === 'exercise' && initial.exercise.variant)
      expect(initial.exercise.spec).toMatchObject({
        maxPoints: 0,
        form: { kind: 'single-choice', shuffled: true },
      })
      order = initial.exercise.variant.orders[0].itemIds
      expect([...order].sort()).toEqual(['block', 'yield'])
      request.variantId = initial.exercise.variant.variantId
      await expect(
        learn.saveDraft({
          ...zeroChoice,
          stepVersion: 1,
          revision: 0,
          variantId: request.variantId,
          answer,
        }),
      ).resolves.toMatchObject({
        revision: 1,
        variantId: request.variantId,
        answer: request.answer,
      })
      const rows = store.table('submissions')
      const put = rows.put.bind(rows)
      let gradedWriteWithheld = false
      vi.spyOn(rows, 'put').mockImplementation(async (id, value) => {
        const { data } = envelopeSchema.parse(value)
        assert(typeof data === 'object' && data !== null && 'state' in data)
        if (id === request.submissionId && data.state === 'graded') {
          gradedWriteWithheld = true
          throw Object.assign(new Error('Synthetic native result write not confirmed'), {
            code: 'unknown-state',
          })
        }
        await put(id, value)
      })
      // Drop the submit acknowledgement at the caller; the recorded ID is the only recovery key.
      await learn.submitAnswer(request)
      // A checking receipt can arrive before grading reaches this write boundary.
      await expect.poll(() => gradedWriteWithheld).toBe(true)
      await expect
        .poll(() => learn.resolveSubmission(request))
        .toMatchObject({
          status: 'checking',
          attempt: null,
          budget: { used: 0, reserved: 1 },
        })
    },
    async ({ learn }) => {
      await expect
        .poll(() => learn.resolveSubmission(request))
        .toMatchObject({
          status: 'graded',
          attempt: { attemptNumber: 1, verdict: 'correct', result: { points: 0, success: true } },
          effective: { points: 0, completed: true },
          budget: { used: 1, reserved: 0 },
          metrics: { score: 0, passThreshold: 60 },
        })
      const recovered = await learn.resolveSubmission(request)
      await expect(learn.submitAnswer(request)).resolves.toStrictEqual(recovered)
      const program = await learn.getProgram({ courseId: pythonId })
      expect(program.modules[1]?.lessons[0]).toMatchObject({
        completedSteps: 1,
        totalSteps: 6,
        score: 0,
      })
      await expect(learn.getStep(zeroChoice)).resolves.toMatchObject({
        completed: true,
        exercise: {
          variant: { variantId: request.variantId, orders: [{ itemIds: order }] },
          draft: {
            state: 'loaded',
            draft: { revision: 1, variantId: request.variantId, answer: request.answer },
          },
        },
      })
    },
  )
}, 20_000)

// Failure changes reading-fixture.ts's ownership check; the occupied rows must be preserved.
test.each([
  ['last_places', courseId],
  ['diagnostics', courseId],
  ['set_aside_records', 'f5b0d12e-bc67-4a81-b800-000000000999'],
] as const)('rejects a synthetic course identity already occupied in %s', async (table, key) => {
  await withReadingFixture(async ({ dir, get, store }) => {
    const occupied = { v: 99, owner: courseId, data: { marker: 'Keep this row' } }
    await store.table(table).put(key, occupied)
    const attempt = initializeReadingFixture(get, dir, new AbortController().signal)
    await expect(attempt).rejects.toThrow('already has unconfirmed records')
    expect(store.table(table).get(key)).toStrictEqual(occupied)
    expect(store.table('courses').get(courseId)).toBeUndefined()
    expect([...store.table('course_files').keys()]).toEqual([])
  })
})

// Failure changes reading-fixture.ts's repeat readback, not the product readers.
test('repeat rejects changed dependent records and same-size changed bytes without repair', async () => {
  await withReadingFixture(async ({ dir, get, store }) => {
    const seed = () => initializeReadingFixture(get, dir, new AbortController().signal)
    await seed()
    const authority = store.table('courses').get(courseId)
    const changes = store.table('course_changes')
    const changeKey = `${courseId}/1`
    const originalChange = changes.get(changeKey)
    const changed = { v: 1, owner: courseId, data: { marker: 'Keep changed row' } }
    await changes.put(changeKey, changed)
    await expect(seed()).rejects.toThrow('Reading fixture course_changes differs')
    expect(changes.get(changeKey)).toStrictEqual(changed)
    assert(originalChange)
    await changes.put(changeKey, originalChange)

    const files = store.table('course_files')
    const pdf = [...files.entries()]
      .map(([key, raw]) => {
        const { data } = envelopeSchema.parse(raw)
        return parseCourseFileRecord(key, data)
      })
      .find((file) => file?.fileName === 'field-notes.pdf')
    assert(pdf)
    const path = join(dir, 'dsh-learn', ROOT_NAME, courseId, pdf.relativePath)
    const bytes = await readFile(path)
    bytes[0] = 0
    await writeFile(path, bytes)
    await expect(seed()).rejects.toMatchObject({
      outcome: { kind: 'content-unavailable', entity: 'file', reason: 'altered' },
    })
    expect(await readFile(path)).toStrictEqual(bytes)
    expect(store.table('courses').get(courseId)).toStrictEqual(authority)
    expect([...files.keys()]).toHaveLength(4)
  })
})

// Failure changes reading-fixture.ts's post-dispatch fence, not native acknowledgement.
test('loss of the ready binding during final dispatch prevents reporting fixture readiness', async () => {
  await withReadingFixture(async ({ context, dir, get, store }) => {
    let withdrawn = false
    const unsubscribe = context.on('domain/changed', ({ table, key }) => {
      if (table === 'courses' && key === courseId) withdrawn = true
    })
    const lookup = (key: string) => (withdrawn && key === STORE_OPEN ? undefined : get(key))
    try {
      const attempt = initializeReadingFixture(lookup, dir, new AbortController().signal)
      await expect(attempt).rejects.toThrow('lost the native profile opening')
      // The final put already committed; do not roll it back or re-seed.
      expect(store.table('courses').get(courseId)).toMatchObject({ owner: courseId })
    } finally {
      unsubscribe()
    }
  })
})
