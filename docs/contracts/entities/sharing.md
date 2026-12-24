# Передача курса

Готовый пакет, вопросы получателю, его онбординг, показы до экспорта и установки. Состав самого архива — в [типах для сервера](server-only.md#packagemanifest). Задачи 42, 43, 59.

Как читать определения — в [указателе](../entities.md#как-читать). Идентификаторы и простые форматы — в [общих значениях](common.md#простые-значения).

Типы из других файлов:

- [common.md](common.md): [CourseRules](common.md#courserules), [LocalCopyState](common.md#localcopystate), [MaterialKind](common.md#materialkind), [MaterialPurpose](common.md#materialpurpose), [PackageInvalidReason](common.md#packageinvalidreason), [RecipientOnboardingState](common.md#recipientonboardingstate)
- [course.md](course.md): [CourseTexts](course.md#coursetexts), [CourseTopic](course.md#coursetopic), [PackageIdentity](course.md#packageidentity), [PlannedModule](course.md#plannedmodule)
- [changes.md](changes.md): [FailedCheck](changes.md#failedcheck)
- [materials.md](materials.md): [MaterialVolume](materials.md#materialvolume)
- [practice.md](practice.md): [PracticeView](practice.md#practiceview)

## Записи

### ExportedPackageRecord

Готовый пакет. Запись описывает файл, а не курс, и остаётся после удаления курса, COURSE-65.

```ts
interface ExportedPackageRecord {
  packageId: PackageId
  sourceCourseId: CourseId
  packageVersion: number
  title: string
  fileName: string
  relativePath: string
  byteSize: number
  checksum: Checksum
  limitations: string[]
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `packageId` | `PackageId` | да | хранится | неизменно | агент | Идентификатор пакета, EXP-39 |
| `sourceCourseId` | `CourseId` | да | хранится | неизменно | агент | Исходный курс. Нужен для номера следующей версии |
| `packageVersion` | `number` | да | хранится | неизменно | агент | Порядковый номер готового экспорта, EXP-37 |
| `title` | `string` | да | хранится | неизменно | агент | Название курса при экспорте |
| `fileName` | `string` | да | хранится | неизменно | панель, агент | Имя файла из названия курса и версии, [правило](../conventions.md#имя-файла-при-скачивании) |
| `relativePath` | `string` | да | хранится | неизменно | только сервер | Путь внутри каталога DSH Learn |
| `byteSize` | `number` | да | хранится | неизменно | агент | Размер |
| `checksum` | `Checksum` | да | хранится | неизменно | агент | Сумма файла `manifest.json` в архиве, EXP-38, EXP-40. Её правила — у [PackageManifest](server-only.md#packagemanifest) |
| `limitations` | `string[]` | да | хранится | неизменно | агент | Зависимости и недоступные части |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Время создания |

- **Порядок.** Архив собирается под временным именем, проверяется и переименовывается, затем пишутся эта запись, `lastPackageVersion` и операция «Готово». Пакет существует с появления записи. Файл без записи — остаток прерванного экспорта и убирается при старте, EXP-28.
- **Номер.** Следующий `packageVersion` на 1 больше, чем `lastPackageVersion` в [записи курса](course.md#courserecord) и наибольший номер среди записей пакетов этого курса. Сервер поднимает `lastPackageVersion` сразу после записи пакета, а если не успел — при старте. Поэтому номер удалённого пакета снова не выдаётся. Прерванный экспорт номер не занимает, EXP-37: файла с этим номером никто не получил.
- **Удаление.** Сначала убирается запись, затем файл, EXP-46.

### RecipientQuestionsRecord

Вопросы автора будущему получателю, EXP-19. Они войдут в следующий пакет. Вопросы, с которыми курс установлен, лежат отдельно, в [онбординге получателя](#recipientonboardingrecord): получатель тоже может стать автором, EXP-44, и его вопросы не затирают полученных. Поэтому у установленного курса этой записи сначала нет.

```ts
interface RecipientQuestionsRecord {
  courseId: CourseId
  questions: RecipientQuestion[]
  updatedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс, он же ключ |
| `questions` | `RecipientQuestion[]` | да | хранится | меняется | агент | Вопросы по порядку. Новая запись заменяет прежние |
| `updatedAt` | `Timestamp` | да | хранится | меняется | агент | Последнее изменение |

### RecipientQuestion

Вопрос получателю. Текст — данные, а не указание агенту, RCPT-16.

```ts
interface RecipientQuestion {
  questionId: QuestionId // Имя вопроса
  text: string // Вопрос
  required: boolean // Обязателен ли ответ
  hint: string | null // Подсказка
  defaultValue: string | null // Значение по умолчанию
  options: string[] // Варианты. Пусто — свободный ответ
}
```

### RecipientOnboardingRecord

Онбординг получателя.

```ts
interface RecipientOnboardingRecord {
  courseId: CourseId
  questions: RecipientQuestion[]
  answers: RecipientAnswer[]
  route: RouteItem[] | null
  remindedAt: Timestamp | null
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс, он же ключ |
| `questions` | `RecipientQuestion[]` | да | хранится | неизменно | агент | Вопросы автора из пакета по порядку. Записаны при установке |
| `answers` | `RecipientAnswer[]` | да | хранится | меняется | агент | Ответы и пропуски, не больше одного на вопрос |
| `route` | `RouteItem[] \| null` | да или `null` | хранится | меняется | агент | Рекомендованный маршрут. Уроки он не закрывает, RCPT-12 |
| `remindedAt` | `Timestamp \| null` | да или `null` | хранится | пишется один раз | агент | Когда агент один раз напомнил о незаконченном онбординге, DIAG-41, RCPT-19 |

Состояние и признак «уроки открыты» в записи не хранятся. Уроки открыты, когда обязательная диагностика закончена, RCPT-15, DIAG-47. Состояние — первое подходящее, вопрос задан, если для него есть элемент в `answers`:

1. Диагностика не начата и `answers` пуст — `not-started`.
2. Диагностика не начата, есть незаданные вопросы — `answering`.
3. Диагностика не закончена — `diagnostic`.
4. У обязательного вопроса нет ответа или он пропущен — `required-answer-missing`, RCPT-18. Уроки при этом открыты.
5. Иначе — `finished`.

### RecipientAnswer

Ответ получателя или пропуск. Если элемента нет, вопрос ещё не задан, RCPT-14.

```ts
interface RecipientAnswer {
  questionId: QuestionId // Вопрос
  value: string | null // Ответ. null — вопрос пропущен, действует defaultValue, если он задан, RCPT-03
  skipReason: 'declined' | 'secret' | null // Почему пропущен: получатель не ответил или вопрос просит секрет, и агент его не задавал, RCPT-04. null — ответ есть
  updatedAt: Timestamp // Когда дан или исправлен
}
```

### RouteItem

Пункт маршрута.

```ts
interface RouteItem {
  moduleId: ModuleId // Модуль
  lessonId: LessonId | null // Урок. null — весь модуль
}
```

## Агент

### RecipientOnboardingView

Онбординг получателя для агента.

```ts
interface RecipientOnboardingView {
  state: RecipientOnboardingState // = Состояние
  lessonsOpen: boolean // = Уроки открыты: обязательная диагностика закончена, RCPT-15. Проверка по желанию их не закрывает, DIAG-47
  reminderDue: boolean // = Агент ещё не напоминал о незаконченном онбординге, DIAG-41
  questions: RecipientQuestion[] // Вопросы автора из пакета
  answers: RecipientAnswer[] // Ответы и пропуски
  unasked: QuestionId[] // = Ещё не заданные вопросы по порядку, RCPT-14
  missingRequired: QuestionId[] // = Обязательные без ответа, в том числе пропущенные
  route: RouteItem[] | null // Рекомендованный маршрут
}
```

### RecipientQuestionsView

Вопросы получателю для следующего экспорта. У установленного курса это вопросы нового автора, а не полученные.

```ts
interface RecipientQuestionsView {
  courseId: CourseId // Курс
  questions: RecipientQuestion[] // Вопросы по порядку
}
```

### ExportedPackageView

Готовый пакет для агента.

```ts
interface ExportedPackageView {
  packageId: PackageId // Идентификатор пакета
  sourceCourseId: CourseId // Исходный курс. Его может уже не быть
  title: string // Название курса при экспорте
  packageVersion: number // Версия пакета
  fileName: string // Имя файла
  byteSize: number // Размер
  limitations: string[] // Зависимости и недоступные части
  createdAt: Timestamp // Время создания
  url: string // = Путь для скачивания на том же сервере DSH
}
```

### PackagePage

Порция готовых пакетов.

```ts
interface PackagePage {
  items: ExportedPackageView[] // = От новых к старым
  total: number // = Всего найдено
  offset: number // = Начало порции
  limit: number // = Размер порции
  hasMore: boolean // = Есть ещё
}
```

## Показы до действия

### ExportPreview

Состав пакета до экспорта, EXP-07, EXP-08.

```ts
interface ExportPreview {
  previewId: PreviewId // С ним создаётся пакет
  courseId: CourseId // Курс
  changeNumber: ChangeNumber // При каком состоянии курса собран, EXP-26
  basisChecksum: Checksum // = Сумма основания: курс, решения, вопросы и содержание включённых источников, EXP-26
  texts: CourseTexts // Название и описания
  modules: ExportedModule[] // = Модули и уроки в порядке плана, EXP-07
  rules: CourseRules // Начальные правила курса, EXP-18
  language: LanguageTag // Язык объяснений, EXP-34
  detail: string | null // Пожелание о подробности, EXP-34. null — не названо
  unpreparedModules: CourseTopic[] // = Что ещё не подготовлено
  sources: PackagedSource[] // = Источники с пометкой
  limitations: string[] // = Зависимости и недоступные части с уроком и шагом, в том числе файлы шагов, которые не войдут
  personalFragments: ContentFinding[] // = Где могли остаться личные примеры, EXP-29
  secretFindings: ContentFinding[] // = Где найден секрет. Сам секрет не повторяется, EXP-33
  recipientQuestions: RecipientQuestion[] // Вопросы получателю
  shown: string // = Текст для автора
  failedChecks: FailedCheck[] // = Почему экспорт невозможен
}
```

**Основание.** `basisChecksum` считается по:

- номеру изменения курса;
- решениям о передаче всех источников;
- вопросам получателю;
- списку файлов шагов, которые не войдут, и файлов заданий, которые нельзя передать, EXP-51: новая копия источника или новый результат обработки может узнать такой файл;
- каждой версии с `state: 'included'`: `copyState`, контрольные суммы файлов копии, стёрта ли версия и номер действующего результата обработки.

Всё, кроме первого, меняется без роста номера изменения. Без последнего пункта распознавание, которое закончилось после показа, добавило бы в пакет текст, который автор не видел и в котором не искали секреты, EXP-09, EXP-29, EXP-32. Перед вопросом, после ответа и перед сборкой сервер собирает основание заново. Сумма другая — показ устарел, пакет не создаётся.

### ExportedModule

Модуль в составе пакета.

```ts
interface ExportedModule {
  moduleId: ModuleId // Модуль
  title: string // Название
  lessonTitles: string[] // = Уроки по порядку
  exerciseCount: number // = Сколько в нём заданий
  maxPoints: Points // Балльный максимум
}
```

### Файлы шагов в пакете

Одно правило для изображения, слайдов, иллюстрации и видео с первым кадром, субтитрами и расшифровкой, EXP-50, а также EXP-10, EXP-25, EXP-35:

| Источники блока или видео | Файл |
| --- | --- |
| Источников нет, файл создан для курса | Входит |
| У всех `packageTransfer: 'allowed'` | Входит. У отдельного файла субтитров источник свой, `StepVideo.subtitlesSource`: субтитры входят, если разрешены и он, и источник видео |
| Хотя бы у одного `forbidden` или `undecided` | Не входит, даже если курс уже установлен из другого пакета |

**Источник узнаётся и без пометки**, EXP-52. Экспорт не верит тому, что источник у блока не назван. Контрольную сумму каждого файла шага и набора данных он сравнивает с копиями источников и с изображениями из результатов обработки: у всех материалов курса, всех версий, в том числе исключённых. Совпала — файл подчиняется разрешению этого материала вместе с названными источниками, и `limitations` называет его. Совпала с несколькими — нужны разрешения всех.

Так находится только неизменённая копия. Обрезанное, сжатое заново или перерисованное изображение по сумме не узнать. Поэтому `shown` всегда говорит автору, что изменённые копии не проверены, и перечисляет файлы без источника с уроком и шагом: он может убрать такой файл до экспорта (предложение).

Если файл не вошёл:

- в экспортированном содержании шага на его месте `null`, а у видео ещё [`absence`](course.md#fileabsence) `not-passed-on`. Блок, подпись, текстовая альтернатива и ссылки на источники остаются. Содержание у автора не меняется;
- `limitations` называет урок, шаг, вид файла и источник, и автор видит это до экспорта и в вопросе;
- самого файла и его имени в `files` манифеста нет.

**Файлы задания.** Набор данных, тесты и закрытые данные подчиняются тому же разрешению, но пропустить их нельзя, EXP-51: без них задание не решить или не проверить, а его баллы остались бы в максимуме курса. Поэтому показ возвращает `exercise-file-not-allowed` с шагом, и пакет не создаётся, пока автор не разрешит передачу или не заменит данные или тесты. Откуда они взяты, сервер узнаёт так:

| Что | Взято из источника, если |
| --- | --- |
| Набор данных, роль `dataset` | Назван `origin.source`: его ставит сервер, если файл совпал с материалом. Или контрольная сумма совпала при экспорте |
| Ключ, тесты, ожидаемые результаты, закрытые данные и решение, роли `hidden-test` и `reference-solution` | У задания есть `origin.source`, а `origin.checkIsOwn` равно `false`: агент записал, что проверка исходная. Или совпала контрольная сумма файла |

Тест, который переписан или скопирован по частям и записан как собственный, сервер не узнаёт: ни пометки, ни совпавшей суммы у него нет. `shown` говорит это прямо и перечисляет задания с `origin.source`, у которых проверка названа собственной (предложение).

### ContentFinding

Найденное место.

```ts
interface ContentFinding {
  findingId: string // = Имя находки. По нему автор подтверждает учебный пример
  location: string // = Урок, шаг, задание, источник или вопрос получателю
  excerpt: string // = Текст места. Секрет в нём скрыт
}
```

### InstallPreview

Состав пакета до установки, IMP-07.

```ts
interface InstallPreview {
  previewId: PreviewId // С ним устанавливается курс
  invalidReason: PackageInvalidReason | null // = Почему пакет непригоден
  package: PackageIdentity | null // Что за пакет
  texts: CourseTexts | null // Название и описания
  proposedTitle: string | null // = Название курса с учётом совпадений, IMP-28
  modules: PlannedModule[] // Модули
  sources: PackagedSource[] // Источники
  limitations: string[] // Зависимости и недоступные части из манифеста, с уроком и шагом, IMP-07. Пусто у непригодного пакета
  languageRequirements: LanguageRequirement[] // Нужные языки
  practice: PracticeView | null // = Состояние практики у получателя
  pointsWithoutEnvironment: Points // = Сколько баллов доступно без среды, IMP-23
  passThreshold: Points | null // Порог из пакета
  existingCourses: ExistingPackageCourse[] // = Уже установленные курсы, IMP-24, IMP-25
  unfinishedOperationId: OperationId | null // Прерванная установка, IMP-27
  shown: string // = Текст для получателя
}
```

### ExistingPackageCourse

Курс получателя из того же исходного курса.

```ts
interface ExistingPackageCourse {
  courseId: CourseId // Курс
  title: string // Название
  packageVersion: number | null // Версия пакета. null — это сам исходный курс
  samePackage: boolean // = Тот же пакет, EXP-38
}
```

### PackagedSource

Одна версия источника в пакете. Включаются все версии, на которые ссылаются план и шаги.

```ts
interface PackagedSource {
  materialId: MaterialId // Материал автора. Получатель выдаёт новый
  materialVersion: number // Версия у автора
  title: string // Название
  kind: MaterialKind // Вид
  purpose: MaterialPurpose // Назначение
  inPlan: boolean // = Эта версия входит в набор действующего плана
  address: string // Происхождение: адрес или имя файла без пути автора, EXP-23
  readAt: Timestamp // Когда автор её прочитал
  state: 'included' | 'external' // Включён или внешний, EXP-11
  checksum: Checksum | null // Чтобы узнать тот же файл
  volume: MaterialVolume | null // Объём
  copyState: LocalCopyState // Какая копия лежит в пакете. У внешнего — none
  copyFileIds: FileId[] // Файлы копии, имена из списка файлов пакета. У внешнего пусто
  resultIncluded: boolean // = В пакете есть результат обработки: получателю не нужно распознавать источник заново, EXP-47. У внешнего false
  noCopyReason: string | null // Почему копия неполная или её нет
  requiredAction: string | null // Что должен сделать получатель, IMP-09
}
```

**Порядок.** Источники идут тремя группами, и `shown` называет их так же:

1. включённые: `state: 'included'`;
2. внешние, которые получатель может открыть или предоставить: `address` — `http` или `https` либо есть `checksum`, по которой узнаётся тот же файл;
3. недоступные: внешние без такого адреса и без `checksum`. `requiredAction` просит найти замену, а она станет новой версией, IMP-38.

Внутри группы — порядок добавления материалов у автора, затем номер версии (предложение).

Что из этого создаёт установка:

| Поле у получателя | Значение |
| --- | --- |
| `MaterialRecord.materialId` | Новый, один на все версии одного материала автора, IMP-29 |
| `MaterialRecord.title`, `kind`, `purpose` | Из пакета. У всех версий одного материала они одинаковы |
| `MaterialRecord.addedBy` | `package-author` |
| `MaterialRecord.storedState` | `candidate`, если хотя бы одна версия с `inPlan`, и материал сразу `approved` по плану. Иначе `recorded` |
| `MaterialRecord.packagedState`, `packageTransfer` | `state` последней версии и `undecided`: разрешение автора на следующий экспорт получателя не переходит, EXP-12 |
| `MaterialVersionRecord.materialVersion` | С 1 в порядке версий автора |
| `MaterialVersionRecord.origin` | `address` и `readAt` |
| `MaterialVersionRecord.checksum`, `volume`, `copyState`, `copyFileIds`, `noCopyReason` | Из пакета, с новыми `fileId` |
| `MaterialRecord.acceptedVersions` | Все версии материала по порядку с номером изменения, которым установлен курс. Последняя действует, если материала нет в плане |
| `ProcessingResultRecord` | По одному на каждый `PackagedResult`: номер автора сохраняется, файлы получают новые `fileId`, `operationId` — `null`, `includedPartCount` — 0 |
| `PlanVersionRecord.materials` | Версии с `inPlan` |
| `PlanVersionRecord.limitations` | `limitations` из манифеста |
| `PlanVersionRecord.coverage`, `summary` | Пустой список и `null`: выбор тем и резюме относятся к автору, EXP-15 |

Материал с двумя версиями в `inPlan` делает пакет непригодным. Результаты обработки включённого источника входят в пакет, EXP-47, [вопрос 61](../../business-logic/owner-questions.md#вопрос-61): они лежат в [PackagedResult](server-only.md#packagedresult). Копию без результата получатель читает заново. База знаний не передаётся, EXP-48. У внешнего источника появляется пробел с причиной `not-in-package`.

### LanguageRequirement

Требование к среде.

```ts
interface LanguageRequirement {
  language: string // Язык
  version: string // Версия, с которой проверены задания
  exerciseCount: number // = Сколько заданий от него зависит
  maxPoints: Points // = Сколько баллов они дают, IMP-23
}
```
