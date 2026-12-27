# Курс, план и содержание

Запись курса, версии плана, составы, содержание шагов и то, что видят панель и агент при чтении курса. Задачи 05–13, 16.

Как читать определения — в [указателе](../entities.md#как-читать). Идентификаторы и простые форматы — в [общих значениях](common.md#простые-значения).

Типы из других файлов:

- [changes.md](changes.md): [OperationSummary](changes.md#operationsummary), [ProposalView](changes.md#proposalview), [QueueView](changes.md#queueview), [StepDraftView](changes.md#stepdraftview)
- [common.md](common.md): [CompositionReason](common.md#compositionreason), [ContentOrigin](common.md#contentorigin), [ConversationRole](common.md#conversationrole), [CourseDescription](common.md#coursedescription), [CourseFileRole](common.md#coursefilerole), [CourseMetrics](common.md#coursemetrics), [CourseRules](common.md#courserules), [CourseState](common.md#coursestate), [DraftNeed](common.md#draftneed), [ExerciseType](common.md#exercisetype), [FileAudience](common.md#fileaudience), [FileLink](common.md#filelink), [FormatLimits](common.md#formatlimits), [LessonRef](common.md#lessonref), [LibrarySection](common.md#librarysection), [MaterialVersionRef](common.md#materialversionref), [ModuleCaption](common.md#modulecaption), [ModuleReadiness](common.md#modulereadiness), [PlanVersionState](common.md#planversionstate), [ProposalCloseReason](common.md#proposalclosereason), [SourceRef](common.md#sourceref), [StepKind](common.md#stepkind), [StoredText](common.md#storedtext)
- [materials.md](materials.md): [MaterialView](materials.md#materialview)
- [persistence.md](persistence.md): [RecordProblem](persistence.md#recordproblem)
- [practice.md](practice.md): [AttemptBudget](practice.md#attemptbudget), [EffectiveResult](practice.md#effectiveresult), [ExerciseSpec](practice.md#exercisespec), [ExerciseView](practice.md#exerciseview), [OpenTest](practice.md#opentest), [SubmissionView](practice.md#submissionview), [VariantView](practice.md#variantview)
- [sharing.md](sharing.md): [RecipientOnboardingView](sharing.md#recipientonboardingview), [RecipientQuestion](sharing.md#recipientquestion)

## Содержание шага

### StoredContentBlock

Блок содержания в хранилище. Длинный связный текст лежит в файле Markdown, короткий текст и структура — в записи (вопрос 59).

```ts
type StoredContentBlock =
  | StoredTextBlock
  | ImageBlock
  | SlidesBlock
  | IllustrationBlock
  | DiagramBlock
```

### StoredTextBlock

Текст с формулами и блоками кода. Подмножество Markdown задаёт [STEP-07](../../business-logic/lesson-steps.md#12-правила): заголовки, абзацы, жирный текст и курсив, списки, цитаты, ссылки, таблицы, код в строке и блоки кода. HTML остаётся текстом, STEP-12.

```ts
interface StoredTextBlock {
  kind: 'text' // Вид блока
  blockId: BlockId // Имя блока внутри шага
  text: StoredText // Markdown
  modelSupplement: boolean // Дополнение модели, STEP-28, COURSE-34
  sources: SourceRef[] // Источники блока в порядке появления
}
```

### ImageBlock

Изображение, STEP-18.

```ts
interface ImageBlock {
  kind: 'image' // Вид блока
  blockId: BlockId // Имя блока внутри шага
  fileId: FileId | null // Файл изображения. null — только файл, который автор не передал с пакетом
  altText: string // Альтернативный текст
  caption: string | null // Подпись
  modelSupplement: boolean // Дополнение модели
  sources: SourceRef[] // Источники
}
```

### SlidesBlock

Слайды, MEDIA-03. Один слайд — страница PDF, а в файле HTML — элемент `<section>`, который лежит прямо в `<body>`, MEDIA-11. Слайды идут в порядке файла, номера от 1. Число слайдов панель считает по файлу, в записи его нет. Способ показать один `<section>` в рамке без сценариев решает второй тикет Задачи 50. Поставляет [Задача 50](../../../.scratch/dsh-learn-roadmap/issues/50-slides-illustrations.md).

```ts
interface SlidesBlock {
  kind: 'slides' // Вид блока
  blockId: BlockId // Имя блока внутри шага
  fileId: FileId | null // Файл слайдов. null — только файл, который автор не передал с пакетом
  altMarkdown: StoredText // Текстовая альтернатива, MEDIA-06
  caption: string | null // Подпись
  modelSupplement: boolean // Дополнение модели
  sources: SourceRef[] // Источники
}
```

### IllustrationBlock

Интерактивная иллюстрация, MEDIA-08: один файл HTML, [что в нём можно](../creation-course.md#файлы-слайдов-и-иллюстраций). Поставляет [Задача 50](../../../.scratch/dsh-learn-roadmap/issues/50-slides-illustrations.md).

```ts
interface IllustrationBlock {
  kind: 'illustration' // Вид блока
  blockId: BlockId // Имя блока внутри шага
  fileId: FileId | null // Файл иллюстрации. null — только файл, который автор не передал с пакетом
  altMarkdown: StoredText // Текстовая альтернатива
  caption: string | null // Подпись
  modelSupplement: boolean // Дополнение модели
  sources: SourceRef[] // Источники
}
```

### DiagramBlock

Схема, MERM. Готовое изображение схемы — это `ImageBlock`, MERM-19.

```ts
interface DiagramBlock {
  kind: 'diagram' // Вид блока
  blockId: BlockId // Имя блока внутри шага
  title: string // Название, MERM-06
  diagramType: 'flowchart' | 'sequence' | 'class' | 'state' | 'mindmap' // Тип схемы, вопрос 47
  mermaid: string // Запись схемы
  textAlternative: string // Текстовый вид, MERM-08
  note: string | null // Пояснение под схемой, поле caption во входе
  explanations: DiagramExplanation[] // Пояснения рядом со схемой, до 6. В узкой панели — под ней
  modelSupplement: boolean // Дополнение модели
  sources: SourceRef[] // Источники
}
```

### DiagramExplanation

Пояснение с заголовком рядом со схемой, MERM-24.

```ts
interface DiagramExplanation {
  title: string // Заголовок
  text: string // Текст
}
```

### StepVideo

Видео шага. Есть только у шага вида `video`.

```ts
interface StepVideo {
  fileId: FileId | null // Сохранённая копия, VIDEO-11. null — сохранить нельзя, VIDEO-12, или автор её не передал
  absence: FileAbsence | null // Почему копии нет. null — копия есть
  externalUrl: string | null // Адрес источника. Встроенного плеера для него нет, вопрос 11
  posterFileId: FileId | null // Первый кадр
  subtitlesFileId: FileId | null // Субтитры WebVTT, VIDEO-20, VIDEO-22. null — действия «Субтитры» нет
  subtitlesSource: MaterialVersionRef | null // Материал с файлом субтитров. null — субтитров нет или это дорожка самого видео
  transcriptFileId: FileId | null // Расшифровка: распознанная речь или файл субтитров, VIDEO-17
  source: SourceRef // Источник и версия: материал целиком, даже если речь не распознана
}
```

### FileAbsence

Почему у блока нет файла. Место блока, подпись и текстовый вид остаются. У изображения и слайдов причина одна, `not-passed-on`, поэтому отдельного поля у них нет. Шаг, созданный здесь, без файла не записывается. Предложение.

```ts
type FileAbsence =
  | 'not-passed-on' // Источник нельзя передавать, и файл не вошёл в пакет, EXP-50
  | 'no-copy' // Копию сохранить нельзя, VIDEO-12
  | 'not-isolated' // Изоляция иллюстрации не доказана, MEDIA-10. Только в ответе, не в записи
```

### ContentOriginNote

Происхождение содержания или задания, COURSE-33, MOD-17.

```ts
interface ContentOriginNote {
  origin: ContentOrigin // Перенесено, адаптировано или создано
  source: SourceRef | null // Откуда взято
  changes: string | null // Что изменено и чем своя проверка отличается от исходной, MOD-17
  checkIsOwn: boolean // Проверка собственная, а не исходная, MAT-24
  licence: string | null // Лицензия источника дословно: название, правообладатель, полный текст
}
```

`licence` нужна у задания, взятого по лицензии, которая требует сохранять её текст, например MIT у треков Exercism. Она показана рядом с происхождением и уходит в пакет вместе с заданием, даже если сам источник передавать нельзя. Правка задания её не убирает, пока оно `transferred` или `adapted`. Предел — 2 000 знаков: текст MIT помещается. Задание под лицензией, которая требует приложить более длинный текст, не переносят. Предложение.

## Запись курса и беседы

### CourseRecord

Определяет, что в курсе действует сейчас, COURSE-88, COURSE-89.

```ts
interface CourseRecord {
  courseId: CourseId
  title: string
  shortDescription: string | null
  description: CourseDescription | null
  iconFileId: FileId | null
  origin: CourseOrigin
  state: CourseState
  currentPlanVersion: number | null
  currentCompositions: CompositionPointer[]
  preferences: CoursePreferences | null
  mainSessionId: SessionId | null
  lastPackageVersion: number
  rules: CourseRules | null
  changeNumber: ChangeNumber
  createdAt: Timestamp
  creationKey: string
  deletion: CourseDeletion | null
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | панель, агент | Постоянный идентификатор, COURSE-11 |
| `title` | `string` | да | хранится | меняется | панель, агент | Название |
| `shortDescription` | `string \| null` | да или `null` | хранится | меняется | панель, агент | Краткое описание, COURSE-35 |
| `description` | `CourseDescription \| null` | да или `null` | хранится | меняется | панель, агент | Описание, ABOUT-13 |
| `iconFileId` | `FileId \| null` | да или `null` | хранится | меняется | панель, агент | Значок, иначе общий |
| `origin` | `CourseOrigin` | да | хранится | неизменно | агент | Происхождение, IMP-29 |
| `state` | `CourseState` | да | хранится | меняется | панель, агент | Состояние курса |
| `currentPlanVersion` | `number \| null` | да или `null` | хранится | меняется | агент | Действующая версия плана. `null` у черновика |
| `currentCompositions` | `CompositionPointer[]` | да | хранится | меняется | агент | Действующие составы подготовленных модулей |
| `preferences` | `CoursePreferences \| null` | да или `null` | хранится | меняется | агент | Предпочтения, закреплённые за курсом, ONB-17. `null` у черновика: там действуют [свои значения из профиля курса](learner.md#ownpreferences), а без них общие, ONB-61. Заполняет та же запись, которая утверждает план или заканчивает установку |
| `mainSessionId` | `SessionId \| null` | да или `null` | хранится | меняется | агент | Основная беседа, TEACH-40. `null` — основной нет, TEACH-69. Смена не меняет `changeNumber` |
| `lastPackageVersion` | `number` | да | хранится | меняется | только сервер | Номер последнего готового пакета, 0 — пакетов не было. Остаётся и после удаления пакета, EXP-37. Не меняет `changeNumber` |
| `rules` | `CourseRules \| null` | да или `null` | хранится | меняется | панель, агент | Правила курса. `null` у черновика |
| `changeNumber` | `ChangeNumber` | да | хранится | меняется | панель, агент | Номер изменения, только растёт |
| `createdAt` | `Timestamp` | да | хранится | неизменно | панель, агент | Время создания или установки |
| `creationKey` | `string` | да | хранится | неизменно | только сервер | Ключ запроса, по которому повтор находит тот же курс |
| `deletion` | `CourseDeletion \| null` | да или `null` | хранится | меняется | агент | Ход удаления. Есть только у состояния `deleting` |

Время утверждения вычисляется из первого изменения в силе, у которого есть `planVersion`. Время последнего занятия — `openedAt` [последнего места](#lastplacerecord).

### CoursePreferences

Предпочтения утверждённого или установленного курса. Общие значения на него больше не влияют.

```ts
interface CoursePreferences {
  language: LanguageTag // Язык объяснений, ONB-34
  detail: string | null // Пожелание о подробности словами ученика. null — не названо, ONB-22
  readingLanguages: LanguageTag[] // Языки, на которых ученик читает. Пусто — не названы
  exampleContext: string | null // Откуда брать примеры. null — не названо
  formatLimits: FormatLimits | null // Ограничения форматов. null — не названы
}
```

### CourseOrigin

Происхождение курса.

```ts
type CourseOrigin =
  | { kind: 'created' }
  | { kind: 'package'; package: PackageIdentity; packageTitle: string }
```

### PackageIdentity

По этим полям узнаётся тот же пакет, EXP-38.

```ts
interface PackageIdentity {
  packageId: PackageId // Идентификатор пакета
  sourceCourseId: CourseId // Идентификатор исходного курса
  packageVersion: number // Версия пакета
  checksum: Checksum // Контрольная сумма
}
```

### CompositionPointer

Указатель на состав модуля.

```ts
interface CompositionPointer {
  moduleId: ModuleId // Модуль
  compositionNumber: number // Номер состава
}
```

### CourseDeletion

Ход удаления курса, COURSE-95, COURSE-96.

```ts
interface CourseDeletion {
  confirmedAt: Timestamp // Время подтверждения
  sessionIds: SessionId[] // Выбранные беседы, COURSE-70
  lastFailure: string | null // Причина последнего сбоя очистки
}
```

### ConversationLinkRecord

Связь курса с беседой DSH. Копии переписки нет.

```ts
interface ConversationLinkRecord {
  courseId: CourseId
  sessionId: SessionId
  linkedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `sessionId` | `SessionId` | да | хранится | неизменно | агент | Беседа |
| `linkedAt` | `Timestamp` | да | хранится | неизменно | агент | Когда связана |

Роль вычисляется: беседа основная, если она названа в `CourseRecord.mainSessionId`, иначе дополнительная. Поэтому двух основных бесед у курса быть не может. Доступность сервер спрашивает у DSH при чтении, TEACH-50.

### LastPlaceRecord

Последнее место в курсе.

```ts
interface LastPlaceRecord {
  courseId: CourseId
  stepId: StepId
  openedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | панель, агент | Курс, он же ключ |
| `stepId` | `StepId` | да | хранится | меняется | панель, агент | Последний открытый шаг, POS-01 |
| `openedAt` | `Timestamp` | да | хранится | меняется | панель, агент | Когда шаг успешно загружен, POS-24 |

### StudiedMarkRecord

Отметка «Изучено». Новая версия шага запись не меняет, STUDY-10.

```ts
interface StudiedMarkRecord {
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  studiedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | панель, агент | Курс |
| `stepId` | `StepId` | да | хранится | неизменно | панель, агент | Шаг |
| `stepVersion` | `number` | да | хранится | неизменно | панель, агент | Версия, которую видел ученик |
| `studiedAt` | `Timestamp` | да | хранится | неизменно | панель, агент | Время первой отметки, STUDY-07 |

### PanelPreferencesRecord

Настройки панели, одни на профиль DSH.

```ts
interface PanelPreferencesRecord {
  lastCourseId: CourseId | null
  outlineVisible: boolean
  updatedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `lastCourseId` | `CourseId \| null` | да или `null` | хранится | меняется | панель | Последний выбранный курс, POS-13. При удалении курса очищается |
| `outlineVisible` | `boolean` | да | хранится | меняется | панель | Видимость оглавления, NAV-26 |
| `updatedAt` | `Timestamp` | да | хранится | меняется | только сервер | Последнее изменение |

## План и составы

### PlanVersionRecord

Версия плана. Показанная версия не правится, PLAN-36.

```ts
interface PlanVersionRecord {
  courseId: CourseId
  planVersion: number
  modules: PlannedModule[]
  materials: MaterialVersionRef[]
  rules: CourseRules
  courseTexts: CourseTexts | null
  summary: LearnerSummary | null
  limitations: string[]
  coverage: TopicCoverage[]
  withoutFullBase: boolean
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `planVersion` | `number` | да | хранится | неизменно | агент | Номер, целое от 1 |
| `modules` | `PlannedModule[]` | да | хранится | неизменно | панель, агент | Модули в рекомендованном порядке, не меньше одного |
| `materials` | `MaterialVersionRef[]` | да | хранится | неизменно | агент | Набор версий материалов, MAT-08 |
| `rules` | `CourseRules` | да | хранится | неизменно | агент | Предложенные правила курса, PLAN-13, PLAN-40 |
| `courseTexts` | `CourseTexts \| null` | да или `null` | хранится | неизменно | агент | Название и описания, которые вступят в силу с планом, COURSE-35 |
| `summary` | `LearnerSummary \| null` | да или `null` | хранится | неизменно | агент | Резюме профиля и диагностики. `null` у установленного курса |
| `limitations` | `string[]` | да | хранится | неизменно | агент | Нехватка времени, форматов, проверенных сведений. У установленного курса — ограничения из пакета |
| `coverage` | `TopicCoverage[]` | да | хранится | неизменно | агент | Какие темы материалов взяты, какие нет и почему, PLAN-06. Пусто у установленного курса |
| `withoutFullBase` | `boolean` | да | хранится | неизменно | только сервер | Первый план составлен, не дожидаясь базы знаний, PLAN-50. По этому полю база действующего курса потом строится сама, [правило](#база-знаний-после-утверждения). У остальных версий `false` |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Когда составлена |

Состояние версии [вычисляется](common.md#planversionstate). Время утверждения — `createdAt` изменения в силе, которое назвало версию.

#### База знаний после утверждения

Ученик попросил не ждать базу и утвердил план. Просьба хранится в `withoutFullBase` первой утверждённой версии плана, KB-01, KB-02. Когда среда готова, сервер строит базу этого курса сам, без нового вопроса, хотя курс уже действует. Условия:

- модель поиска локальная и бесплатная. Облачной модели ничего не уходит без согласия;
- построение базы у этого курса ещё ни разу не начиналось. Остановленное, закончившееся ошибкой и прерванное перезапуском сервер сам не продолжает: его продолжают по просьбе, KB-10.

Построение видно среди операций курса, агент говорит о нём при следующем обращении к курсу. Готовая база плана и модулей не меняет: по ней работают поиск, помощь преподавателя и следующие подготовки. Так же сервер строит базу курса, установленного из пакета, KB-19: сразу после установки или когда среда готова. Базы остальных действующих курсов строятся только по просьбе, MENV-09. Предложение.

### PlannedModule

Модуль в плане, PLAN-08.

```ts
interface PlannedModule {
  moduleId: ModuleId // Постоянный идентификатор модуля
  title: string // Название
  learnerActions: string[] // Действия ученика
  topics: string[] // Темы
  prerequisites: string[] // Предпосылки
  sources: SourceRef[] // Источники модуля
  fromModelKnowledge: boolean // Пометка «из знаний модели», PLAN-16
  expectedPractice: string // Виды практики
  workload: WorkloadRange // Трудоёмкость, PLAN-41
  weightPercent: number // Вес, целое от 1, вместе 100, PLAN-10
  maxPoints: Points // Балльный максимум
  execution: ExecutionNeed // Нужна ли среда выполнения
}
```

### TopicCoverage

Тема материала и решение о ней.

```ts
interface TopicCoverage {
  materialId: MaterialId // Материал
  topic: string // Тема
  included: boolean // Взята в план
  reason: string // Почему взята или нет
}
```

### WorkloadRange

Трудоёмкость диапазоном.

```ts
interface WorkloadRange {
  minHours: number // Нижняя граница
  maxHours: number // Верхняя граница
}
```

### ExecutionNeed

Потребность модуля в среде.

```ts
interface ExecutionNeed {
  required: boolean // Есть исполняемая практика
  languages: string[] // На каких языках
}
```

### CourseTexts

Тексты курса.

```ts
interface CourseTexts {
  title: string // Название
  shortDescription: string | null // Краткое описание
  description: CourseDescription | null // Описание
}
```

### LearnerSummary

Резюме профиля и диагностики, ONB-47. Пять частей показаны раздельно.

```ts
interface LearnerSummary {
  learnerWords: string // Слова ученика
  observations: string // Наблюдения
  assumptions: string // Предположения агента
  unverified: string // Непроверенные предпосылки и опора для них
  planImpact: string // Влияние на программу
}
```

### ModuleCompositionRecord

Состав модуля. Публикуется целиком, COURSE-22, COURSE-23.

```ts
interface ModuleCompositionRecord {
  courseId: CourseId
  moduleId: ModuleId
  compositionNumber: number
  planVersion: number
  lessons: ComposedLesson[]
  reason: CompositionReason
  operationId: OperationId | null
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `moduleId` | `ModuleId` | да | хранится | неизменно | панель, агент | Модуль |
| `compositionNumber` | `number` | да | хранится | неизменно | агент | Номер, целое от 1 |
| `planVersion` | `number` | да | хранится | неизменно | агент | По какому плану собран |
| `lessons` | `ComposedLesson[]` | да | хранится | неизменно | панель, агент | Уроки и шаги по порядку |
| `reason` | `CompositionReason` | да | хранится | неизменно | агент | Почему появился |
| `operationId` | `OperationId \| null` | да или `null` | хранится | неизменно | только сервер | Операция, которая собрала состав, подготовка, чьи черновики взяла правка, [собранная замена](changes.md#собранная-замена), или перепроверка попыток. По ней после сбоя узнаётся уже сделанная работа. `null` у правки без черновиков подготовки |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Когда собран |

Состояние состава [вычисляется](common.md#compositionstate).

### ComposedLesson

Урок в составе.

```ts
interface ComposedLesson {
  lessonId: LessonId // Постоянный идентификатор урока
  title: string // Название
  steps: ComposedStep[] // Шаги по порядку, не меньше одного
}
```

### ComposedStep

Шаг в составе, COURSE-81.

```ts
interface ComposedStep {
  stepId: StepId // Постоянный идентификатор шага
  stepVersion: number // Версия шага
  presentationRevision: number // Правка оформления
  checkVersion: number | null // Версия проверки. null у теории
  learnerActions: number[] // Каким действиям ученика из PlannedModule.learnerActions он служит, номера от 0
}
```

### StepContentRecord

Содержание шага. На месте не правится, COURSE-25.

```ts
interface StepContentRecord {
  courseId: CourseId
  stepId: StepId
  kind: StepKind
  stepVersion: number
  presentationRevision: number
  blocks: StoredContentBlock[]
  video: StepVideo | null
  exercise: ExerciseSpec | null
  origin: ContentOriginNote
  checksum: Checksum
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | панель, агент | Курс |
| `stepId` | `StepId` | да | хранится | неизменно | панель, агент | Шаг |
| `kind` | `StepKind` | да | хранится | неизменно | панель, агент | Вид шага |
| `stepVersion` | `number` | да | хранится | неизменно | панель, агент | Версия шага, для задания — версия задания |
| `presentationRevision` | `number` | да | хранится | неизменно | панель, агент | Правка оформления, целое от 0 |
| `blocks` | `StoredContentBlock[]` | да | хранится | неизменно | панель, агент | Материал шага или условие задания |
| `video` | `StepVideo \| null` | да или `null` | хранится | неизменно | панель, агент | Видео. Только у вида `video` |
| `exercise` | `ExerciseSpec \| null` | да или `null` | хранится | неизменно | панель, агент | Открытая часть задания. Только у вида `exercise` |
| `origin` | `ContentOriginNote` | да | хранится | неизменно | панель, агент | Происхождение |
| `checksum` | `Checksum` | да | хранится | неизменно | только сервер | Позволяет заметить потерю или подмену файла, COURSE-45 |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Когда записано |

### CourseFileRecord

Файл в каталоге курса, COURSE-38.

```ts
interface CourseFileRecord {
  fileId: FileId
  courseId: CourseId
  role: CourseFileRole
  audience: FileAudience
  relativePath: string
  fileName: string
  mediaType: string
  byteSize: number
  checksum: Checksum
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `fileId` | `FileId` | да | хранится | неизменно | панель, агент | Идентификатор |
| `courseId` | `CourseId` | да | хранится | неизменно | панель, агент | Владелец. Файл другого курса не отдаётся, COURSE-46 |
| `role` | `CourseFileRole` | да | хранится | неизменно | только сервер | Назначение |
| `audience` | `FileAudience` | да | хранится | неизменно | только сервер | Можно ли отдать файл в браузер |
| `relativePath` | `string` | да | хранится | неизменно | только сервер | Путь внутри каталога курса |
| `fileName` | `string` | да | хранится | неизменно | панель, агент | Имя для показа и скачивания |
| `mediaType` | `string` | да | хранится | неизменно | панель, агент | Тип содержимого |
| `byteSize` | `number` | да | хранится | неизменно | панель, агент | Размер |
| `checksum` | `Checksum` | да | хранится | неизменно | только сервер | Контрольная сумма |
| `createdAt` | `Timestamp` | да | хранится | неизменно | только сервер | Когда сохранён |

## Панель: библиотека, «О курсе», программа

### CourseListItem

Строка и карточка курса, [данные строки](../../business-logic/library-and-navigation.md#14-данные-строки-курса).

```ts
interface CourseListItem {
  courseId: CourseId // Курс
  title: string // Название
  shortDescription: string | null // Краткое описание. В строке не показывается: с ним страница «О курсе» открывается сразу
  icon: FileLink | null // Значок, иначе общий
  section: LibrarySection // = Раздел библиотеки
  metrics: CourseMetrics // = Прогресс, баллы, порог и отметка прохождения
  counts: CourseCounts // = Числа «В курс входят». В строке не показываются: сводка остаётся, если страница «О курсе» не загрузилась
  canContinue: boolean // = Есть ли «Продолжить», LIB-18, LIB-19, LIB-53. false, пока курс ждёт диагностики
  awaitingDiagnostic: boolean // = «Ждёт диагностики»: установленный курс до её окончания, LIB-55
  currentLesson: CurrentLesson | null // = Для карточки, POS-14. null, если шагов не открывали
  lastActivityAt: Timestamp | null // = Время последнего занятия, не показывается
  createdAt: Timestamp // Время создания, не показывается
}
```

### CurrentLesson

Текущий урок карточки.

```ts
interface CurrentLesson {
  lesson: LessonRef // = Урок последнего открытого шага. Если шаг убран — урок, куда ведёт «Продолжить», POS-18
  completedSteps: number // = Пройдено шагов
  totalSteps: number // = Всего шагов
  nextLessonTitle: string | null // = Следующий урок, если текущий пройден
}
```

### CourseListPage

Страница библиотеки.

```ts
interface CourseListPage {
  items: CourseListItem[] // = Курсы страницы
  total: number // = Все найденные курсы, LIB-40
  offset: number // = Начало страницы после поправки по LIB-44
  limit: number // = Размер страницы
  hasMore: boolean // = Есть ли следующая страница
  unreadable: UnreadableCourse[] // = Курсы, запись которых не читается. В total и отбор не входят, приходят на каждой странице
}
```

### UnreadableCourse

Курс, запись которого [не читается](persistence.md#что-видно-если-запись-не-читается).

```ts
interface UnreadableCourse {
  courseId: CourseId // Курс
  title: string | null // = Название, если его удалось прочитать
  problem: RecordProblem // = Повреждена или записана более новой версией DSH Learn
}
```

### CourseView

Страница «О курсе» и шапка курса.

```ts
interface CourseView {
  courseId: CourseId // Курс
  title: string // Название
  shortDescription: string | null // Краткое описание
  description: CourseDescription | null // Описание. null — «Описание пока не добавлено», ABOUT-14
  icon: FileLink | null // Значок
  section: LibrarySection // = Раздел библиотеки
  metrics: CourseMetrics // = Показатели
  rules: CourseRules // Правила курса, только для чтения
  counts: CourseCounts // = «В курс входят»
  topics: CourseTopic[] // = Темы курса в порядке плана
  canContinue: boolean // = Есть ли «Продолжить»
  awaitingDiagnostic: boolean // = Уроки закрыты до окончания диагностики, показано пояснение LIB-56
  changeNumber: ChangeNumber // По нему панель узнаёт, что курс изменился
}
```

### CourseCounts

Числа страницы «О курсе», COURSE-36.

```ts
interface CourseCounts {
  modules: number // = Модулей в плане
  preparedModules: number // = Подготовлено модулей
  preparedLessons: number // = Подготовлено уроков
  preparedSteps: number // = Подготовлено шагов
}
```

### CourseTopic

Тема курса.

```ts
interface CourseTopic {
  moduleId: ModuleId // Модуль
  title: string // Название
  readiness: ModuleReadiness // = Готовность
  caption: ModuleCaption // = Подпись, ABOUT-12
}
```

### ProgramView

Программа и оглавление курса.

```ts
interface ProgramView {
  courseId: CourseId // Курс
  title: string // Название
  metrics: CourseMetrics // = Показатели курса
  modules: ModuleView[] // = Модули в порядке плана
  awaitingDiagnostic: boolean // = Уроки закрыты, названия видны, NAV-47
  changeNumber: ChangeNumber // Номер изменения
}
```

### ModuleView

Модуль программы.

```ts
interface ModuleView {
  moduleId: ModuleId // Модуль
  number: string // = Номер, например «2»
  title: string // Название
  readiness: ModuleReadiness // = Готовность
  caption: ModuleCaption // = Подпись о подготовке, вопрос 39
  weightPercent: number // Вес, NAV-11
  maxPoints: Points // Балльный максимум
  progressPercent: Percent // = Прогресс модуля, PROG-01
  score: Points // = Учтённые баллы
  completed: boolean // = Модуль пройден, PROG-08
  lessons: LessonView[] // = Уроки. Пусто у неподготовленного
}
```

### LessonView

Урок программы и шапка урока, NAV-12, NAV-18.

```ts
interface LessonView {
  lessonId: LessonId // Урок
  number: string // = Номер, например «2.1»
  title: string // Название
  completedSteps: number // = Пройдено шагов
  totalSteps: number // = Всего шагов
  score: Points // = Учтённые баллы
  maxPoints: Points // = Сумма максимумов заданий
  completed: boolean // = Урок пройден
  steps: StepMarker[] // = Маркеры шагов по порядку
}
```

### StepMarker

Маркер шага, NAV-15, NAV-38.

```ts
interface StepMarker {
  stepId: StepId // Шаг
  position: number // = Место в уроке, от 1
  kind: StepKind // Вид
  exerciseType: ExerciseType | null // Тип задания
  completed: boolean // = Пройден
}
```

### ResumeTarget

Куда ведёт «Продолжить», POS-01–POS-04, POS-18.

```ts
type ResumeTarget =
  | { kind: 'step'; stepId: StepId; reason: 'last-place' | 'first-step' | 'step-removed' | 'lesson-removed' }
  | { kind: 'program'; reason: 'nothing-prepared' | 'module-removed' | 'awaiting-diagnostic' }
```

### LastPlaceView

Сохранённое место.

```ts
interface LastPlaceView {
  courseId: CourseId // Курс
  stepId: StepId // Шаг
  openedAt: Timestamp // Время открытия
}
```

### PanelPreferencesView

Настройки панели.

```ts
interface PanelPreferencesView {
  lastCourseId: CourseId | null // Последний выбранный курс
  outlineVisible: boolean // Видимость оглавления. Без записи — true
}
```

### StudiedResult

Ответ на «Изучено».

```ts
interface StudiedResult {
  studied: StudiedView // Сохранённая отметка
  lesson: LessonView // = Урок с новым счётом
  metrics: CourseMetrics // = Показатели курса
}
```

## Панель: шаг

### StepView

Шаг со всем, что нужно для показа. Чтение ничего не меняет, кроме одного случая: при первом чтении версии задания с экземплярами условия, панелью или агентом, сервер создаёт экземпляр, CHOICE-15.

```ts
interface StepView {
  courseId: CourseId // Курс
  courseTitle: string // Название курса, нужно для цитаты
  stepId: StepId // Шаг
  lesson: LessonRef | null // = Урок. null — шаг убран из курса, открыта его версия из истории, COURSE-31
  position: number | null // = Место в уроке. null вместе с lesson
  kind: StepKind // Вид
  stepVersion: number // Показанная версия шага
  presentationRevision: number // Показанная правка оформления
  isCurrentVersion: boolean // = false — открыта прежняя версия из истории
  blocks: ContentBlock[] // Материал или условие
  video: StepVideoView | null // Видео
  completed: boolean // = Шаг завершён. Теория и видео — есть отметка для любой версии, COURSE-28. Задание — успех действующей версии
  studied: StudiedView | null // Отметка «Изучено». У задания всегда null
  exercise: ExerciseView | null // Задание
  next: NextTarget // = Куда ведёт «Следующий шаг», NAV-21–NAV-24. У убранного шага — программа
}
```

### StudiedView

Отметка для показа.

```ts
interface StudiedView {
  stepVersion: number // Версия, которую видел ученик
  studiedAt: Timestamp // Время
}
```

### NextTarget

Следующий шаг.

```ts
type NextTarget =
  | { kind: 'step'; stepId: StepId; skippedModuleTitles: string[] }
  | { kind: 'program' }
```

### ContentBlock

Блок материала для показа.

```ts
type ContentBlock =
  | TextBlockView
  | ImageBlockView
  | SlidesBlockView
  | IllustrationBlockView
  | DiagramBlockView
```

### TextBlockView

Текст. Недоверенный Markdown, исполняемого содержания в нём нет.

```ts
interface TextBlockView {
  kind: 'text' // Вид блока
  blockId: BlockId // Имя блока
  markdown: string // Текст с формулами и кодом
  modelSupplement: boolean // Дополнение модели
  sources: SourceChip[] // Источники
}
```

### ImageBlockView

Изображение.

```ts
interface ImageBlockView {
  kind: 'image' // Вид блока
  blockId: BlockId // Имя блока
  file: FileLink | null // Без fileUnavailable значение null означает «Материал не передан вместе с курсом»
  fileUnavailable?: true // При file: null право выдать ссылку не подтверждено
  altText: string // Альтернативный текст
  caption: string | null // Подпись
  modelSupplement: boolean // Дополнение модели
  sources: SourceChip[] // Источники
}
```

См. [файлы шагов в пакете](sharing.md#файлы-шагов-в-пакете) и [отказы чтения шага](../reading.md#getstep).

### SlidesBlockView

Слайды.

```ts
interface SlidesBlockView {
  kind: 'slides' // Вид блока
  blockId: BlockId // Имя блока
  file: FileLink | null // Файл. null — «Материал не передан вместе с курсом», [правило](sharing.md#файлы-шагов-в-пакете)
  altMarkdown: string // Текстовая альтернатива
  caption: string | null // Подпись
  modelSupplement: boolean // Дополнение модели
  sources: SourceChip[] // Источники
}
```

### IllustrationBlockView

Интерактивная иллюстрация.

```ts
interface IllustrationBlockView {
  kind: 'illustration' // Вид блока
  blockId: BlockId // Имя блока
  file: FileLink | null // Файл. null — причина в absence
  absence: FileAbsence | null // = Почему файла нет. null — файл есть
  altMarkdown: string // Текстовая альтернатива
  caption: string | null // Подпись
  modelSupplement: boolean // Дополнение модели
  sources: SourceChip[] // Источники
}
```

### DiagramBlockView

Схема. Изображение строит панель.

```ts
interface DiagramBlockView {
  kind: 'diagram' // Вид блока
  blockId: BlockId // Имя блока
  title: string // Название
  mermaid: string // Запись схемы
  textAlternative: string // Текстовый вид
  note: string | null // Пояснение
  explanations: DiagramExplanation[] // Пояснения рядом со схемой. В узкой панели — под ней
  modelSupplement: boolean // Дополнение модели
  sources: SourceChip[] // Источники
}
```

### StepVideoView

Видео для показа.

```ts
interface StepVideoView {
  file: FileLink | null // Сохранённая копия. null — показаны ограничение и ссылка, VIDEO-12
  absence: FileAbsence | null // = Почему копии нет. null — копия есть
  externalUrl: string | null // Ссылка на источник
  poster: FileLink | null // Первый кадр
  subtitles: FileLink | null // Субтитры
  transcript: FileLink | null // Расшифровка. null — «Расшифровки нет»
  source: SourceChip // Источник
}
```

### SourceChip

Пометка источника, MAT-91, MAT-92.

```ts
interface SourceChip {
  ref: SourceRef // Ссылка. С ней открывается источник
  title: string // Название материала
  olderVersion: boolean // = «Более ранняя версия»
  available: boolean // = Можно ли открыть копию или оригинал
}
```

### SourceView

Открытый источник, MAT-126, MAT-127.

```ts
interface SourceView {
  title: string // Название материала
  ref: SourceRef // Версия и место
  availability: 'copy' | 'original-only' | 'unavailable' // = Что можно открыть
  files: FileLink[] // Сохранённая копия по порядку: у одного источника может быть несколько файлов. Потерянные файлы не входят. Пусто — копии нет
  excerpt: string | null // Прочитанный текст этого места, если он есть
  originalUrl: string | null // Адрес оригинала с пометкой, что он мог измениться
  readAt: Timestamp // Когда прочитана версия
  noCopyReason: string | null // Почему копии нет или она неполная, в том числе какие файлы потеряны
  olderVersion: boolean // = Есть более новая действующая версия
}
```

## Панель: цитата

### QuoteReference

Однозначная ссылка внутри цитаты, QUOTE-20. Собирает панель из StepView, сервер в цитировании не участвует. Каким текстом она стоит в черновике чата — в [описании цитаты](../reading.md#цитата-в-чат).

```ts
interface QuoteReference {
  courseId: CourseId // Курс
  courseTitle: string // Название курса
  stepId: StepId // Шаг
  stepNumber: string | null // Место для человека, например «2.1, шаг 3». null — шаг убран из курса
  lessonTitle: string | null // Название урока. null вместе с stepNumber
  stepVersion: number // Версия шага
  source: SourceChip | null // Источник фрагмента, QUOTE-09
  text: string // Выделенный фрагмент
}
```

## Агент: курс и план

### AgentCourseListItem

Курс в списке агента, [список курсов](../../business-logic/course-structure.md#список-курсов-для-агента).

```ts
interface AgentCourseListItem {
  courseId: CourseId // Курс
  title: string // Название
  state: CourseState // draft или active. Удаляемые не показываются
  metrics: CourseMetrics | null // = Показатели. null у черновика
  preparedModules: number // = Подготовлено модулей
  totalModules: number // = Модулей в плане
  activeOperation: OperationSummary | null // = Идущая операция
  lastActivityAt: Timestamp | null // = Время последнего занятия
  createdAt: Timestamp // Время создания
}
```

### AgentCoursePage

Порция курсов.

```ts
interface AgentCoursePage {
  items: AgentCourseListItem[] // = Курсы
  total: number // = Всего найдено
  offset: number // = Начало порции
  limit: number // = Размер порции
  hasMore: boolean // = Есть ещё. Пока true, агент не говорит, что курса нет
  unreadable: UnreadableCourse[] // = Курсы, запись которых не читается. В total и отбор не входят
  unreadableProfileRecords: UnreadableItem[] // = Нечитаемые общие сведения, выборы и среды: агент спрашивает их снова. Здесь же записи, владелец которых неизвестен
}
```

### UnreadableItem

Нечитаемая запись для агента. Содержимого здесь нет.

```ts
interface UnreadableItem {
  table: string // Таблица
  key: string // Ключ в таблице
  problem: RecordProblem // = Причина
}
```

### AgentCourseView

Курс для агента.

```ts
interface AgentCourseView {
  courseId: CourseId // Курс
  texts: CourseTexts // Название и описания
  state: CourseState // Состояние
  origin: CourseOrigin // Происхождение
  preferences: CoursePreferences | null // Предпочтения курса. null у черновика: действующие значения — в LearnerView
  rules: CourseRules | null // Правила курса
  metrics: CourseMetrics | null // = Показатели
  modules: AgentModuleItem[] // = Модули действующего плана по порядку, без уроков. Пусто у черновика
  module: ModuleView | null // = Уроки и шаги одного модуля, если запрос его назвал
  missingForPlan: DraftNeed[] // = Чего не хватает черновику для плана
  currentPlanVersion: number | null // Действующая версия плана
  proposals: ProposalView[] // = Предложения без решения, в том числе устаревшие, состав которых можно показать снова
  operations: OperationSummary[] // = Незавершённые операции и собранные замены, которые ещё можно использовать
  queue: QueueView // = Очередь подготовки
  moduleDrafts: StepDraftView[] // = Черновики небольшой правки у модуля из запроса. Черновики подготовки даёт её операция
  conversations: ConversationView[] // = Порция до 10 бесед: сначала основная, затем дополнительные, новые выше
  totalConversations: number // = Всего бесед. Остальные даёт conversationsOffset
  needsOwnConversation: boolean // = Основной беседы нет: текущая уже основная у другого курса. Агент предлагает новый чат, TEACH-69
  recipientOnboarding: RecipientOnboardingView | null // = Только у установленного курса
  recipientQuestions: RecipientQuestion[] // Вопросы будущему получателю, EXP-19. Их читают перед каждой правкой списка. Пусто — вопросов нет
  unreadable: UnreadableItem[] // = Нечитаемые записи этого курса, кроме попыток: их число даёт чтение попыток
  chatModelProvider: string | null // = Поставщик модели этой беседы: он увидит текст материалов, MAT-102. null — определить нельзя
  changeNumber: ChangeNumber // Номер изменения
}
```

### AgentModuleItem

Модуль в обзоре курса.

```ts
interface AgentModuleItem {
  moduleId: ModuleId // Модуль
  number: string // = Номер, например «2»
  title: string // Название
  readiness: ModuleReadiness // = Готовность
  caption: ModuleCaption // = Подпись
  weightPercent: number // Вес
  maxPoints: Points // Максимум
  progressPercent: Percent // = Прогресс
  score: Points // = Баллы
  completed: boolean // = Завершён
}
```

### ConversationView

Беседа курса, TEACH-53.

```ts
interface ConversationView {
  sessionId: SessionId // Беседа
  title: string | null // = Название из DSH
  role: ConversationRole // Роль
  available: boolean // = Доступна ли
  linkedAt: Timestamp // Когда связана
  otherCourseTitles: string[] // = Другие курсы этой беседы, COURSE-71
}
```

### PlanView

Версия плана для агента.

```ts
interface PlanView {
  courseId: CourseId // Курс
  planVersion: number // Номер
  state: PlanVersionState // = Состояние
  closeReason: ProposalCloseReason | null // Почему закрыта
  modules: PlannedModule[] // Модули
  materials: MaterialView[] // = Источники: сначала от ученика, затем от агента
  rules: CourseRules // Предложенные правила
  maxScore: Points // = Максимум курса по этому плану
  courseTexts: CourseTexts | null // Название и описания
  summary: LearnerSummary | null // Резюме
  limitations: string[] // Ограничения
  coverage: TopicCoverage[] // Какие темы материалов взяты, какие нет и почему
  approvedAt: Timestamp | null // = Когда утверждена
  versions: PlanVersionSummary[] // = Все версии, новые сверху
}
```

### PlanVersionSummary

Строка истории плана.

```ts
interface PlanVersionSummary {
  planVersion: number // Номер
  state: PlanVersionState // = Состояние
  reason: string // Почему предложена
  createdAt: Timestamp // Когда составлена
  approvedAt: Timestamp | null // = Когда утверждена
}
```

### AgentStepView

Шаг для преподавателя. Ключа, закрытых тестов и разбора здесь нет, AGENT-18.

```ts
interface AgentStepView {
  courseId: CourseId // Курс
  courseTitle: string // Название курса
  lesson: LessonRef | null // = Урок. null — шаг убран из курса
  stepId: StepId // Шаг
  position: number | null // = Место в уроке. null вместе с lesson
  kind: StepKind // Вид
  stepVersion: number | null // Прочитанная версия. null у черновика
  presentationRevision: number | null // Правка оформления. null у черновика
  isCurrentVersion: boolean // = Действует ли она сейчас. У черновика false
  draft: StepDraftView | null // = Сведения о черновике, если прочитан он
  blocks: ContentBlock[] // Материал или условие
  video: StepVideoView | null // Видео
  exercise: ExerciseSpec | null // Открытая часть задания
  variant: VariantView | null // Экземпляр условия, который видит ученик. null — у задания экземпляров нет
  openTests: OpenTest[] // = Открытые тесты действующей проверки. У остальных заданий пусто
  completed: boolean // = Завершён ли шаг
  effective: EffectiveResult | null // = Учтённый результат
  budget: AttemptBudget | null // = Попытки
  lastSubmission: SubmissionView | null // = Последняя отправка. По её submissionId останавливают проверку
}
```
