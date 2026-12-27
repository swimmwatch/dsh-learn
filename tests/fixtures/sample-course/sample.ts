import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'

const id = (number: string) => `f5b0d12e-bc67-4a81-b800-0000000000${number}`
const title = 'Чтение карты'
const notesTitle = 'Ведение полевых заметок'
export const plannedModule = (moduleId: string, title: string, weightPercent: number) => ({
  moduleId,
  title,
  learnerActions: [],
  topics: [],
  prerequisites: [],
  sources: [],
  fromModelKnowledge: true,
  expectedPractice: '',
  workload: { minHours: 0, maxHours: 0 },
  weightPercent,
  maxPoints: 1,
  execution: { required: false, languages: [] },
})

const shortText = 'Север на карте помогает сопоставить направление улицы с направлением движения.'
export const longText = `🧭 Представьте прогулку от библиотеки до парка в незнакомом районе. Прежде чем выбирать дорогу, посмотрите на карту целиком. Отметьте начало и конец пути, а затем найдите между ними две или три точки, которые легко узнать на месте.

Начните с направления на север. На бумажной карте оно указано стрелкой в легенде; на телефоне карта может быть повёрнута. Поверните карту так, чтобы линия улицы совпала с улицей перед вами. Теперь поворот направо на карте будет поворотом направо на местности.

Не выбирайте дорогу по одной прямой линии между началом и концом. На карте видны река, железная дорога и другие препятствия. Найдите разрешённые переходы и отметьте их отдельно. Сравните два пути: один может быть короче, но содержать больше трудных для проверки поворотов.

Проверьте масштаб. Если деление линейки на карте означает сто метров, отрезок длиной в три таких деления соответствует примерно трёмстам метрам. На изгибе попробуйте разбить линию на короткие прямые участки, измерить каждый отдельно и сложить результаты.

Удобный ориентир отличается от соседних объектов и виден с нужной стороны. Небольшой магазин легко пропустить, если вывеска смотрит во двор. Площадь, мост или сквер обычно заметнее. Запишите ориентир, который встретится перед поворотом, и другой, который подтвердит его после.

Теперь пройдите маршрут мысленно. Возле библиотеки назовите улицу, по которой нужно идти первой. У моста проверьте, где начинается тротуар. После моста назовите место, в котором нужно свернуть. В каждой точке сначала посмотрите на карту и только потом проверьте свой ответ.

Если во время прогулки ориентир не появился там, где вы его ждали, остановитесь в безопасном месте. Найдите ближайший перекрёсток и прочитайте таблички на двух улицах. Их пересечение покажет, где вы находитесь, даже если на этой карте нет названия дома рядом с вами.

Наконец, объясните дорогу другому человеку без карты. Упомяните начало пути, порядок поворотов, переход и два отличимых ориентира. Попросите собеседника нарисовать схему по вашим словам. Уточните только те места, где схемы расходятся. Это и будет ваш проверенный маршрут.`

type Publication = Parameters<DshLearnService['publishCourseContent']>[0]

const textCoursePlan = {
  rules: { passThreshold: 1, attemptLimit: null, countingRule: 'best' },
  materials: [],
  summary: null,
  limitations: [],
  coverage: [],
  withoutFullBase: false,
} satisfies Omit<Publication['plan'], 'modules' | 'courseTexts'>
const preferences = {
  language: 'ru',
  detail: null,
  readingLanguages: [],
  exampleContext: null,
  formatLimits: null,
} satisfies NonNullable<Publication['preferences']>

export const sampleCourse = {
  courseId: id('01'),
  expectedBasis: 0,
  draft: { creationKey: 'disposable-map-reading-sample', title },
  createdAt: '2026-01-01T00:00:00.000Z',
  plan: {
    ...textCoursePlan,
    modules: [
      plannedModule(id('02'), 'Ориентирование карты', 30),
      plannedModule(id('03'), 'Обозначения на карте', 30),
      plannedModule(id('04'), 'Выбор маршрута', 40),
    ],
    courseTexts: { title, shortDescription: 'Ориентиры и маршруты', description: null },
  },
  preparedModules: [
    { moduleId: id('02'), lessonId: id('05'), stepId: id('06'), text: shortText },
    { moduleId: id('04'), lessonId: id('07'), stepId: id('08'), text: longText },
  ],
  preferences,
  basis: { kind: 'confirmation', confirmationId: id('09'), proposalId: id('10') },
} satisfies Publication

const observationModuleId = id('22')

export const notesCourse = {
  courseId: id('21'),
  expectedBasis: 0,
  draft: { creationKey: 'disposable-field-notes-sample', title: notesTitle },
  createdAt: '2026-01-02T00:00:00.000Z',
  plan: {
    ...textCoursePlan,
    modules: [plannedModule(observationModuleId, 'Наблюдение и вывод', 100)],
    courseTexts: {
      title: notesTitle,
      shortDescription: 'Как записывать и проверять наблюдения',
      description: null,
    },
  },
  preparedModules: [
    {
      moduleId: observationModuleId,
      lessonId: id('23'),
      stepId: id('24'),
      text: 'Запишите место, время и одно проверяемое наблюдение, прежде чем делать вывод.',
    },
  ],
  preferences,
  basis: { kind: 'confirmation', confirmationId: id('25'), proposalId: id('26') },
} satisfies Publication
