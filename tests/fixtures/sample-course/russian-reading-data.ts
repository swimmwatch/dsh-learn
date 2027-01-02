// Stable allocations shared by publication and appearance data, independent of list order.
export const readingCourseKeys = {
  python: 0,
  sql: 1,
  composition: 2,
  kubernetes: 3,
  algorithms: 4,
  git: 5,
  english: 6,
  statistics: 7,
  rest: 8,
  linux: 9,
  pythonIntro: 10,
  commandLine: 11,
} as const

export const readingCourseSlot = (key: number) => key * 1000
export const readingModuleSlot = (courseSlot: number, position: number) =>
  courseSlot + position * 100
export const readingLessonSlot = (moduleSlot: number, position: number) =>
  moduleSlot + position * 10
export const readingRecordId = (slot: number) =>
  `f5b0d12e-bc67-4a81-b800-0000001${String(slot).padStart(5, '0')}`

export const pythonTitle = 'Python: от основ к практике'
export const pythonAsyncLessonTitle = 'Введение в асинхронность'
export const sqlGroupingLessonTitle = 'Группировка данных и агрегатные функции'
export const pythonShortDescription =
  'Практический курс Python: от небольших программ к асинхронным операциям.'
export const pythonDescription = {
  about: `Курс помогает уверенно работать с Python и понимать, как программы выполняют **несколько операций** без последовательного ожидания каждого результата.

От коротких примеров мы переходим к работе с **корутинами, задачами и результатами**. Объяснения дополняются видео, вопросами и практикой программирования.`,
  outcomes: `- Читать и изменять небольшие программы на Python.
- Отличать операции ввода-вывода от вычислений и выбирать подходящий способ выполнения.
- Создавать корутины и собирать результаты через asyncio.gather.
- Обрабатывать входные данные и выводить результаты в нужном порядке.`,
  audience:
    '**Для начинающих разработчиков** и тех, кто уже пишет простые программы на Python, но хочет разобраться в асинхронности и перейти к самостоятельной практике.',
  prerequisites:
    'Достаточно базового знакомства с переменными, условиями, циклами и функциями. Для программных заданий используется **Python 3.12**.',
  learningFlow: `Материалы разбиты на модули, уроки и шаги: текст, видео, вопросы и программирование. Изученные материалы и полученные баллы учитываются отдельно.

Курс дополняется постепенно: сейчас подготовлены 4 из 6 модулей, 18 уроков и 108 шагов. Два последних модуля пока не содержат подготовленных уроков.`,
}

export const pythonModules = [
  { title: 'Начало', weight: 10, maxPoints: 10, lessons: ['Введение'] },
  {
    title: 'Основы асинхронного программирования',
    weight: 25,
    maxPoints: 25,
    lessons: [
      pythonAsyncLessonTitle,
      'Основные преимущества asyncio',
      'IO bound и CPU bound',
      'Когда полезна асинхронность',
      'Когда асинхронность не помогает',
      'GIL и конкурентное выполнение',
    ],
  },
  {
    title: 'Awaitable объекты',
    weight: 25,
    maxPoints: 25,
    lessons: [
      'Основные элементы asyncio',
      'Coroutines / Корутины',
      'Task / Задачи',
      'Future / Футуры',
      'Awaitable объекты',
      'Ключевое слово await',
      'Цикл событий / Event loop',
    ],
  },
  {
    title: 'Основы работы с asyncio',
    weight: 20,
    maxPoints: 20,
    lessons: [
      'Запуск корутин',
      'Одновременные операции',
      'Ограничение параллелизма',
      'Отмена и завершение',
    ],
  },
  { title: 'Практические проекты', weight: 10, maxPoints: 10, lessons: [] },
  { title: 'Итоговый модуль', weight: 10, maxPoints: 10, lessons: [] },
]

const asyncTheory = [
  `# Зачем нужна асинхронность

## Пока одна операция ждёт, другая может работать

Представьте сервис, который получает погоду из трёх независимых источников. На каждый ответ уходит около секунды, но Python почти всё это время ничего не вычисляет: он **ждёт сеть**. Если отправлять запросы по очереди, пользователь получит результат примерно через три секунды. Асинхронный подход позволяет использовать эти паузы для других запросов, не создавая отдельный поток для каждого ожидания.

Сначала — последовательное ожидание. sleep здесь лишь имитирует задержку ответа: *реальных сетевых запросов* в примерах нет.

\`\`\`python
import time

def fetch(name):
    time.sleep(1)  # Simulate a blocking network call
    return f"{name}: ready"

for source in ("weather", "rates", "news"):
    print(fetch(source))
# Total waiting time: about 3 seconds
\`\`\`

time.sleep(1) блокирует текущий поток. Пока он спит, этот поток не может обработать следующую задачу. Так же ведёт себя обычный синхронный запрос к сети: выполнение продолжится только после ответа или ошибки. Ключевое слово async само по себе не делает такой вызов неблокирующим.

В asyncio корутины выполняются под управлением цикла событий — event loop. Когда корутина встречает await и операция ещё не готова, она приостанавливается и отдаёт управление циклу. Цикл может запустить другую готовую задачу, а к первой вернётся, когда ожидание завершится. Это конкурентное выполнение: задачи продвигаются по очереди, а не обязательно вычисляются одновременно.

Заменим блокирующее ожидание на await asyncio.sleep(1) и запустим три независимые операции через gather. Здесь sleep имитирует неблокирующий ввод-вывод. В рабочем приложении на его месте был бы вызов асинхронного HTTP-клиента или драйвера базы данных.

\`\`\`python
import asyncio

async def fetch(name):
    await asyncio.sleep(1)  # Yield while waiting
    return f"{name}: ready"

async def main():
    results = await asyncio.gather(
        fetch("weather"), fetch("rates"), fetch("news")
    )
    print(results)

asyncio.run(main())
# Total waiting time: about 1 second
\`\`\`

Около одной секунды — оценка для нашей модели: три ожидания перекрываются, а не исчезают. У реальной сети есть лимиты, ошибки и накладные расходы. Если второй запрос зависит от результата первого, запускать их вместе нельзя. Даже в async def три последовательных await fetch(...) будут ждать по очереди; конкурентный запуск в примере обеспечивает gather.

Типичный IO-bound сценарий — чат-бот, который ждёт ответ внешнего API. Пока один пользователь ждёт прогноз, бот может принять сообщение другого. Асинхронность полезна и веб-серверу, который обслуживает много соединений. Она улучшает отзывчивость и пропускную способность при ожидании ввода-вывода, но не гарантирует более быстрый ответ одного внешнего сервиса.

CPU-bound задача устроена иначе: например, большой Python-цикл непрерывно считает хеши или перебирает числа. Процессор занят полезной работой, свободных пауз почти нет. Запись async def не ускоряет эти вычисления. Пока длинный расчёт не отдаёт управление, он задерживает весь event loop; для такой работы обычно выбирают оптимизацию алгоритма или отдельные процессы.

Нельзя просто поставить await перед любой функцией: ждать можно только awaitable-объект. Синхронную библиотеку заменяют асинхронной либо выносят её блокирующий ввод-вывод, например через asyncio.to_thread. Отдельно задают тайм-ауты и ограничивают число одновременных запросов: конкурентность не отменяет ограничений сервера.

## Проверьте понимание

- Где в первом примере поток простаивает, но не отдаёт управление?
- Почему gather перекрывает три ожидания, а три await подряд — нет?
- Поможет ли asyncio ускорить долгий расчёт без ввода-вывода?`,
  '# Три независимых ожидания\n\nПроследите, когда каждая корутина приостанавливается и когда цикл событий возвращает ей управление. Сравните с последовательным примером.',
]

export const waitingDiagram = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="160" viewBox="0 0 480 160">
<rect width="480" height="160" fill="#eef2ff"/>
<path d="M40 40h120m16 0h120m16 0h120M40 80h120m-120 22h120m-120 22h120" fill="none" stroke="#3450a1" stroke-width="12"/>
</svg>`

export const asyncTextExercise = {
  index: 4,
  spec: {
    form: { kind: 'text' },
    grading: { kind: 'exact' },
    hasVariants: false,
    maxPoints: 1,
    scoringText: 'Один балл за точный ответ.',
    successText: 'Назовите случай, в котором цикл событий продолжит работу.',
  },
  check: {
    key: {
      kind: 'text',
      pattern: null,
      accepted: ['ввод-вывод'],
      parts: null,
      caseSensitive: false,
    },
    mistakeNotes: [],
    correctComment: null,
    incorrectComment: null,
    variantRule: null,
    solution: { kind: 'inline', text: 'Во время ожидания ввода-вывода.' },
    samples: [],
  },
} as const

export type AsyncChoiceExercise = {
  markdown: string
  spec: Omit<ChoiceSpec, 'origin'>
  correctIds: string[]
  mistakeNotes: { itemId: string; message: string }[]
  correctComment: string
  incorrectComment: string | null
  solution: string
}

export const asyncSingleChoiceHeading =
  'В каком случае asyncio поможет сократить общее время работы программы, если сравнить ожидание ввода-вывода и вычисления на процессоре?'

const asyncSingleChoice = {
  markdown: `# ${asyncSingleChoiceHeading}`,
  spec: {
    form: {
      kind: 'single-choice',
      shuffled: false,
      shownCount: null,
      options: [
        {
          itemId: 'http',
          markdown:
            'Одновременно получить **ответы** от нескольких HTTP API через асинхронный клиент: пока один сервер отвечает, цикл событий может обрабатывать другие запросы.',
        },
        {
          itemId: 'hashes',
          markdown:
            'Быстрее **вычислить хеши** миллионов строк в обычном цикле Python, просто добавив `async` перед объявлением функции.',
        },
        {
          itemId: 'archive',
          markdown:
            'Сжать большой **архив** на одном ядре без пауз на ввод-вывод, заменив обычную функцию на корутину.',
        },
        {
          itemId: 'requests',
          markdown:
            'Ускорить последовательные **HTTP-запросы** через `requests.get()`, вызвав их внутри `async def` без асинхронного клиента.',
        },
        {
          itemId: 'images',
          markdown:
            'Обработать тяжёлые **изображения** параллельно на всех ядрах, запустив обычные вычисления через `asyncio.gather()`.',
        },
        {
          itemId: 'blocking',
          markdown:
            'Не блокировать **цикл событий** во время `time.sleep(2)`, если вызвать эту функцию из корутины.',
        },
      ],
    },
    maxPoints: 2,
    grading: { kind: 'exact' },
    hasVariants: false,
    scoringText: '2 балла за точный ответ.',
    successText: 'Выберите один случай, в котором ожидания могут перекрываться.',
  },
  correctIds: ['http'],
  mistakeNotes: [{ itemId: 'hashes', message: 'Само объявление async не ускоряет вычисления.' }],
  correctComment: 'Цикл событий работает, пока клиент ждёт ответ.',
  incorrectComment: 'Различайте ожидание ввода-вывода и занятость процессора.',
  solution: 'Первый вариант: независимые ожидания ответов от HTTP API могут перекрываться.',
} satisfies AsyncChoiceExercise

const asyncMultipleChoice = {
  markdown:
    'Какие операции позволяют циклу событий выполнять другие задачи во время ожидания?\n\nСчитайте, что асинхронные функции вызываются с `await`, а библиотеки настроены правильно.',
  spec: {
    form: {
      kind: 'multiple-choice',
      shuffled: false,
      shownCount: null,
      options: [
        {
          itemId: 'async-sleep',
          markdown:
            '`await asyncio.sleep(2)`: приостановить текущую корутину на две секунды, не останавливая выполнение остальных задач.',
        },
        {
          itemId: 'async-http',
          markdown:
            '`await session.get(url)` в aiohttp: дождаться **ответа сервера** через асинхронный HTTP-клиент.',
        },
        {
          itemId: 'sync-query',
          markdown:
            'Вызвать `connection.fetch(query)` в синхронном драйвере **базы данных** прямо в корутине: ждать результата запроса в потоке цикла событий.',
        },
        {
          itemId: 'blocking',
          markdown:
            '`time.sleep(2)` внутри `async def`: сделать паузу перед следующим `await`, оставив цикл событий свободным для других корутин.',
        },
        {
          itemId: 'squares',
          markdown:
            'Вычислять **сумму квадратов** в длинном обычном цикле Python внутри `async def`: объявление `async` автоматически распределит вычисления между задачами.',
        },
      ],
    },
    maxPoints: 2,
    grading: { kind: 'per-part', pointsPerPart: 1 },
    hasVariants: false,
    scoringText: '1 балл за каждый верный вариант. Если выбран лишний вариант — 0 баллов.',
    successText:
      'Выберите все операции, которые отдают управление циклу событий, и ни одной лишней.',
  },
  correctIds: ['async-sleep', 'async-http'],
  mistakeNotes: [
    { itemId: 'blocking', message: 'Блокирующая пауза задерживает весь цикл событий.' },
  ],
  correctComment: 'Верно: корутина приостанавливается, а цикл событий продолжает работу.',
  incorrectComment: 'Проверьте, где ожидание действительно отдаёт управление.',
  solution: 'Асинхронная пауза и ожидание асинхронного HTTP-клиента освобождают цикл событий.',
} satisfies AsyncChoiceExercise

const asyncZeroChoice = {
  markdown:
    '# Самопроверка\n\nЧем заменить блокирующее ожидание внутри корутины, чтобы цикл событий продолжал работать?',
  spec: {
    form: {
      kind: 'single-choice',
      shuffled: true,
      shownCount: null,
      options: [
        { itemId: 'block', markdown: 'Вызвать `time.sleep(1)` внутри `async def`.' },
        { itemId: 'yield', markdown: 'Вызвать `await asyncio.sleep(1)`.' },
      ],
    },
    maxPoints: 0,
    grading: { kind: 'exact' },
    hasVariants: true,
    scoringText: 'Это задание не начисляет баллы.',
    successText: 'Выберите ожидание, которое не блокирует цикл событий.',
  },
  correctIds: ['yield'],
  mistakeNotes: [],
  correctComment: 'Верно: корутина уступает управление циклу событий.',
  incorrectComment: null,
  solution: 'await asyncio.sleep(1) приостанавливает только текущую корутину.',
} satisfies AsyncChoiceExercise

export const asyncLesson: readonly (string | AsyncChoiceExercise)[] = [
  ...asyncTheory,
  asyncSingleChoice,
  asyncMultipleChoice,
  '# Ввод-вывод или вычисление?\n\nСравните чтение ответа по сети и перебор большого диапазона чисел. В каком случае цикл событий сможет заняться другой работой во время ожидания?',
  asyncZeroChoice,
]

export const nativeReadingChats = {
  linked: { workspace: 'workspace', title: 'DSL-12 synthetic course chat' },
  retained: { workspace: 'dsl-12-reading', title: 'DSL-12 synthetic retained chat' },
} as const

// Plan maxima and thresholds are independent of progress: the current read model has no learning results.
export const companionCourses = [
  [
    readingCourseKeys.sql,
    'SQL: выборка и анализ данных',
    40,
    30,
    sqlGroupingLessonTitle,
    'Сгруппируйте продажи по месяцу и найдите сумму в каждой группе.',
  ],
  [
    readingCourseKeys.composition,
    'Основы композиции текста: от замысла до ясного изложения',
    10,
    8,
    'Абзац и его главная мысль',
    'Отделите тезис от примеров и поставьте его в начало абзаца.',
  ],
  [
    readingCourseKeys.kubernetes,
    'Kubernetes и Helm: развёртывание и сопровождение приложений',
    44,
    30,
    'Параметры Helm',
    'Найдите, какой параметр values.yaml задаёт число реплик.',
  ],
  [
    readingCourseKeys.algorithms,
    'Алгоритмы и структуры данных: решение практических задач',
    50,
    35,
    'Множества и словари',
    'Уберите повторяющиеся значения, сохранив порядок первого появления.',
  ],
  [
    readingCourseKeys.git,
    'Git: командная работа, ветвление и разбор конфликтов',
    40,
    32,
    'Разбор конфликта',
    'Сопоставьте изменения обеих веток и восстановите общий замысел.',
  ],
  [
    readingCourseKeys.english,
    'Английский для IT: документация и профессиональное общение',
    40,
    30,
    'Инструкция для коллеги',
    'Напишите краткую последовательность действий для воспроизведения ошибки.',
  ],
  [
    readingCourseKeys.statistics,
    'Основы статистики: анализ данных и проверка гипотез',
    40,
    30,
    'Среднее и медиана',
    'Сравните среднее и медиану одного набора до и после добавления выброса.',
  ],
  [
    readingCourseKeys.rest,
    'Проектирование API: REST, контракты и обработка ошибок',
    30,
    20,
    'Ответ на неверный запрос',
    'Сравните ошибки входных данных и отсутствие запрошенного ресурса.',
  ],
  [
    readingCourseKeys.linux,
    'Linux: командная строка и автоматизация повседневных задач',
    40,
    32,
    'Потоки и конвейеры',
    'Передайте стандартный вывод одной команды на вход другой.',
  ],
  [
    readingCourseKeys.pythonIntro,
    'Введение в Python: первые программы',
    20,
    12,
    'Условия',
    'Выведите разное сообщение для положительного числа и нуля.',
  ],
  [
    readingCourseKeys.commandLine,
    'Основы командной строки',
    20,
    12,
    'Текущий каталог',
    'Найдите свой текущий каталог и перечислите файлы внутри него.',
  ],
] as const
import type { ChoiceSpec } from '../../../packages/learn/src/host/types.ts'
