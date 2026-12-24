# Каталог операций

Все операции, которых требуют правила двенадцати документов [бизнес-логики](../business-logic/README.md). Здесь только имя, механизм, назначение, владелец и место подробного описания. Подробности пишутся в документе области по [форме из README](README.md#форма-описания-операции).

## Как читать

- **Задача** — единственный владелец операции в [дорожной карте](../../.scratch/dsh-learn-roadmap/map.md). Номера Задач — имена, а не порядок: Задачи 45–60 добавлены позже, порядок работы задаёт [карта](../../.scratch/dsh-learn-roadmap/map.md#order-of-work). Колонка «Ещё нужна» называет Задачи, которые пользуются операцией или добавляют в неё свои случаи.
- **Возвращает** — тип из [указателя](entities.md#указатель-типов). Его имя окончательное.
- **Вход** — у операций панели в разделе [входы операций панели](#входы-операций-панели), у вариантов инструментов в [перечне инструментов](tools.md#входы-вариантов). Имена полей там окончательные, документ области добавляет пределы, ошибки и примеры. Отбор, поиск, порядок и страницы списков — в [соглашениях](conventions.md#списки-продукта).
- **Операция агента** — вариант инструмента, `инструмент:вариант`. Владелец есть у каждого варианта, а не у инструмента: Задача добавляет свой вариант, не трогая чужие.
- **Правила** — главные группы, а не полный перечень. Полный перечень даёт описание операции.
- Набор операций и имена — предложение этого документа. Действия, которые за ними стоят, названы правилами.
- Области: `reading.md` — Задачи 05–12, 41–43, 50 и 59, `creation-course.md` — 13–20, `creation-materials.md` — 38–40, 46–49, 53 и 55, `exercises.md` — 21–37, 51, 52 и 56–58. Исключений шесть: `saveDraft` Задачи 12, `learn_profile_read:practice` и `learn_learner_write:practice` Задачи 14 описаны в `exercises.md` вместе с заданиями и средой, `learn_stop:processor-consent` Задачи 27 — в `creation-materials.md` вместе с остальными согласиями, а `learn_course_read:operations` и `learn_stop:operation` Задачи 47 — в `creation-course.md` вместе с долгими операциями.

| Механизм | Сколько | Кто вызывает |
| --- | --- | --- |
| Метод RPC | 20 | панель |
| Поток | 1 | панель |
| HTTP-маршрут | 3 | браузер по ссылке из ответа |
| Вариант инструмента агента | 82 в 20 инструментах, не считая служебного [`more`](tools.md#размер-ответа-и-продолжение) | агент в чате |
| REST | 0 | потребности не найдено |

## Панель: чтение и навигация

| Операция | Механизм | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `watchChanges` | поток | Узнать, что изменилось, и перечитать | `ChangeEvent` | 05 | 06–12, 18, 21, 27, 57 | COURSE-52, LIB-33, LIB-50, AGENT-15 | `reading.md` |
| `listCourses` | RPC | Показать вид библиотеки, найти курс, получить карточки «Моего обучения» | `CourseListPage` | 05 | 11, 12, 25, 26, 43 | LIB | `reading.md` |
| `getCourse` | RPC | Показать страницу «О курсе» и шапку курса | `CourseView` | 06 | 11, 25 | ABOUT, COURSE-35 | `reading.md` |
| `getProgram` | RPC | Показать программу и оглавление с показателями | `ProgramView` | 07 | 11, 12, 18, 26, 43 | NAV, PROG | `reading.md` |
| `getStep` | RPC | Прочитать шаг, а для задания — форму, черновик и последнюю отправку. По номеру версии — прежнюю версию из истории | `StepView` | 08 | 09–12, 21–24, 27–29, 32, 33, 36, 50–52, 57, 58 | STEP, MERM, VIDEO, EX-02–EX-04, EX-40, EX-41, NAV-48 | `reading.md` |
| `getSource` | RPC | Открыть источник по ссылке из шага | `SourceView` | 08 | 10, 16, 40, 50 | MAT-86, MAT-126, MAT-127 | `reading.md` |
| `markStudied` | RPC | Отметить теорию изученной | `StudiedResult` | 11 | 10 | STUDY, STEP-31 | `reading.md` |
| `getResumeTarget` | RPC | Узнать, куда ведёт «Продолжить» | `ResumeTarget` | 12 | 05 | POS-01–POS-04, POS-18 | `reading.md` |
| `saveLastPlace` | RPC | Запомнить открытый шаг после успешной загрузки | `LastPlaceView` | 12 | 07 | POS-01, POS-21, POS-24 | `reading.md` |
| `getPanelPreferences` | RPC | Прочитать последний курс и видимость оглавления | `PanelPreferencesView` | 12 | 05, 07 | POS-13, NAV-26 | `reading.md` |
| `savePanelPreferences` | RPC | Сохранить последний курс или видимость оглавления | `PanelPreferencesView` | 12 | 05, 07 | POS-13, NAV-26 | `reading.md` |
| `getCourseFile` | HTTP `GET`, `HEAD` `/dsh-learn/files/{courseId}/{fileId}` | Отдать изображение, видео, слайды, набор данных, копию источника или файл ответа | содержимое файла | 08 | 10, 28, 36, 40, 50 | COURSE-38, COURSE-46, VIDEO-11, DATA-05 | `reading.md` |
| `downloadPackage` | HTTP `GET`, `HEAD` `/dsh-learn/packages/{packageId}` | Скачать готовый архив по ссылке из чата | содержимое архива | 42 | — | EXP-02, [состояние «Готово»](../business-logic/course-sharing.md#13-состояния-и-переходы) | `reading.md` |

## Панель: задания и ответы

| Операция | Механизм | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `saveDraft` | RPC | Сохранить черновик, в том числе убрать файл или вернуться к тексту | `DraftView` | 12 | 21–23, 27–29, 32, 36, 51, 52, 57, 58 | EX-14, POS-06, POS-07, POS-22, FILE-07, REV-01 | `exercises.md` |
| `resetDraft` | RPC | «Начать сначала»: вернуть начальный вид, выдать новые числа или порядок вариантов, для кода — начальный код языка | `ExerciseView` | 21 | 22–24, 32, 36, 51, 52, 57, 58 | EX-42, GEN-04, CHOICE-15, CODE-25 | `exercises.md` |
| `submitAnswer` | RPC | Отправить ответ любого типа | `SubmissionView` | 21 | 22–24, 27–29, 32, 33, 36, 51, 52, 58 | EX-10–EX-17, EX-27–EX-33, OPEN, CODE-04 | `exercises.md` |
| `resolveSubmission` | RPC | Узнать исход отправки. Ненайденный идентификатор закрывается | `SubmissionView` | 21 | 27, 32 | EX-30, EX-33, EX-34, CODE-16 | `exercises.md` |
| `retrySubmissionCheck` | RPC | Повторить проверку того же снимка открытой работы после сбоя | `SubmissionView` | 27 | 28, 29 | OPEN-18, OPEN-27, ATT-23, ATT-24 | `exercises.md` |
| `grantReviewConsent` | RPC | Согласиться на передачу открытых работ названному поставщику | `ReviewRecipient` | 27 | 28 | OPEN-33–OPEN-35 | `exercises.md` |
| `listAttempts` | RPC | Прочитать историю попыток | `AttemptPage` | 24 | 23, 26, 29, 30, 36, 58 | HIST | `exercises.md` |
| `getAttachment` | RPC | Узнать состояние прикреплённого файла | `AttachmentView` | 28 | — | FILE-09–FILE-12, FILE-20 | `exercises.md` |
| `startTrialRun` | RPC | Запустить код или запрос SQL на своём вводе без попытки | `TrialRunView` | 57 | 33, 34, 51 | CODE-01–CODE-03, CODE-12, SQL-02 | `exercises.md` |
| `getTrialRun` | RPC | Прочитать состояние и вывод запуска | `TrialRunView` | 57 | 33, 34, 51 | [состояния запуска](../business-logic/code-practice.md#состояния-запуска) | `exercises.md` |
| `uploadAttachment` | HTTP `PUT` `/dsh-learn/attachments/{courseId}/{stepId}/{attachmentId}` | Передать содержимое файла ответа | `AttachmentView` | 28 | — | FILE-01–FILE-08, FILE-15 | `exercises.md` |

## Входы операций панели

Метод принимает один объект `request`. `getPanelPreferences` входа не имеет. Поле со знаком `?` можно не передавать. Общие поля:

- `stepVersion`, `presentationRevision`, `variantId` — то, что панель показала ученику, а не «последнее». Панель берёт их из `StepView` и `ExerciseView`.
- `revision` — номер черновика, который панель прочитала. Если черновика нет, `0`.
- `submissionId`, `runId`, `attachmentId` создаёт панель до запроса, [повтор](conventions.md#операции-панели).

### Чтение и навигация

```ts
interface ListCoursesRequest {
  section?: LibrarySection // Раздел. Без него — «Все курсы»
  hasActivity?: boolean // true — только курсы с занятиями, для карточек
  search?: string // Часть названия без учёта регистра
  sort?: 'library' | '-lastActivityAt' // По умолчанию library
  offset?: number // По умолчанию 0
  limit?: number // По умолчанию 5, предел 50
}
interface GetCourseRequest {
  courseId: CourseId
}
interface GetProgramRequest {
  courseId: CourseId
}
interface GetStepRequest {
  courseId: CourseId
  stepId: StepId
  stepVersion?: number // Прежняя версия из истории. Без неё — действующая
  presentationRevision?: number // Только вместе с stepVersion. Без неё — последняя правка этой версии
}
interface GetSourceRequest {
  courseId: CourseId
  stepId: StepId // Шаг, в котором стоит ссылка. Закрытый шаг закрывает и источник, NAV-48
  ref: SourceRef // Из SourceChip.ref
}
interface MarkStudiedRequest {
  courseId: CourseId
  stepId: StepId
  stepVersion: number
}
interface GetResumeTargetRequest {
  courseId: CourseId
}
interface SaveLastPlaceRequest {
  courseId: CourseId
  stepId: StepId // Шаг, который успешно загружен, POS-24
}
interface SavePanelPreferencesRequest {
  lastCourseId?: CourseId
  outlineVisible?: boolean // Нужно хотя бы одно из двух полей
}
```

Вход потока `watchChanges` — `WatchChangesRequest`, [потоки](conventions.md#потоки).

### Задания и ответы

```ts
interface SaveDraftRequest {
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  variantId: VariantId | null // Экземпляр условия. null, если у задания их нет
  answer: DraftAnswer
  revision: number
}
interface ResetDraftRequest {
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  revision: number
  languageProfileId?: LanguageProfileId // Только у кода: чей начальный код вернуть, CODE-25
}
interface SubmitAnswerRequest {
  courseId: CourseId
  stepId: StepId
  submissionId: SubmissionId
  stepVersion: number
  presentationRevision: number
  variantId: VariantId | null // Сервер оценивает по этому экземпляру, даже если уже выдан новый, GEN-09
  answer: Answer
}
interface ResolveSubmissionRequest {
  courseId: CourseId
  stepId: StepId
  submissionId: SubmissionId
}
interface RetrySubmissionCheckRequest {
  courseId: CourseId
  stepId: StepId
  submissionId: SubmissionId
  checkRound: number // SubmissionView.checkRound: какую по счёту проверку повторяют. Другой номер — ответ с текущим состоянием
}
interface GrantReviewConsentRequest {
  providerId: string // ReviewRecipient.providerId, который панель показала. Если поставщик уже другой — отказ consent-required и новый показ
}
interface ListAttemptsRequest {
  courseId: CourseId
  stepId: StepId
  before?: AttemptCursor // Из nextBefore прежней порции. Без него — самые новые
  limit?: number // По умолчанию 20, предел 50
}
interface GetAttachmentRequest {
  courseId: CourseId
  stepId: StepId
  attachmentId: AttachmentId
}
interface StartTrialRunRequest {
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  runId: TrialRunId
  languageProfileId: LanguageProfileId
  code: string // Код программы или запрос SQL
  input: string // Пример ввода. У SQL — пустая строка
}
interface GetTrialRunRequest {
  courseId: CourseId
  stepId: StepId
  runId: TrialRunId
}
```

- **Отказы повтора и сброса** — `dsh-learn/action-not-allowed`. `retrySubmissionCheck`: попытки кончились, идёт другая проверка, результат уже есть, принята более новая отправка (ATT-23, ATT-24), а при новой версии задания — `step-version-outdated`. `resetDraft`: ответ проверяется или попытки кончились. У кода и SQL исчерпанный лимит сброс не закрывает, ATT-13.
- **Пробный запуск и проверка друг другу не мешают.** `run-in-progress` значит только «в этом шаге уже идёт пробный запуск». Внутри одной панели кнопки закрывает она сама, CODE-12.

### HTTP

| Операция | Параметры пути | Параметры адреса | Заголовки |
| --- | --- | --- | --- |
| `getCourseFile` | `courseId`, `fileId` | `download=1` — скачать, а не показать | `Range`, `If-Range`, `If-None-Match` |
| `uploadAttachment` | `courseId`, `stepId`, `attachmentId` | `stepVersion`, `fileName` в кодировке URL. Оба обязательны | `Content-Length` обязателен, `Content-Type` — подсказка |
| `downloadPackage` | `packageId` | — | `Range`, `If-Range`, `If-None-Match` |

## Агент: операции по инструментам

Операция — вариант инструмента. Классы, свои ошибки, описания и входы — в [перечне инструментов](tools.md).

### learn_course_read

Класс: читает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_course_read:list` | Найти курсы профиля, включая черновики | `AgentCoursePage` | 13 | 14, 20 | [список курсов](../business-logic/course-structure.md#список-курсов-для-агента), AGENT-05–AGENT-07, AGENT-32 | `creation-course.md` |
| `learn_course_read:course` | Прочитать курс: модули, показатели, предложения, операции, беседы, чего не хватает черновику. Уроки и шаги — у названного модуля | `AgentCourseView` | 13 | 14–20, 43, 59 | AGENT-10, AGENT-19, TEACH-53, TEACH-69 | `creation-course.md` |
| `learn_course_read:plan` | Прочитать план с источниками и историей версий | `PlanView` | 16 | 17–19 | PLAN-06, PLAN-08, PLAN-22, COURSE-21 | `creation-course.md` |
| `learn_course_read:diagnostic` | Прочитать диагностики курса и прошлые наблюдения | `DiagnosticHistory` | 15 | 20, 43, 59 | DIAG-19–DIAG-24 | `creation-course.md` |
| `learn_course_read:operations` | Показать операции курса, их причины и затраты, а у названной операции — части. Без курса — незаконченные установки пакетов | `OperationPage` | 47 | 17, 18, 30, 34, 38, 42, 43, 49, 53 | OP-04–OP-07, OP-13, OP-22 | `creation-course.md` |

### learn_profile_read

Класс: читает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_profile_read:learner` | Прочитать общие сведения и профиль ученика в курсе | `LearnerView` | 14 | 16, 20 | ONB-13–ONB-19, ONB-43, ONB-54 | `creation-course.md` |
| `learn_profile_read:practice` | Прочитать выбор практики, готовность среды и языков, затронутые задания | `PracticeView` | 14 | 16, 17, 31, 33–35, 37, 43, 51 | ENV-24–ENV-26, LIMIT-15, GENX-01, UNAV-02 | `exercises.md` |
| `learn_profile_read:processors` | Показать обработчики, выбор, согласия и локальную среду обработки | `ProcessorsView` | 46 | 27, 38, 47, 49, 53, 55 | MAT-26–MAT-30, MAT-131, MENV-05, MENV-07 | `creation-materials.md` |
| `learn_profile_read:packages` | Показать готовые пакеты профиля со ссылками, в том числе пакеты удалённых курсов | `PackagePage` | 42 | — | EXP-02, EXP-46 | `reading.md` |

### learn_step_read

Класс: читает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_step_read:step` | Прочитать шаг, его прежнюю версию или сохранённый черновик без скрытых данных | `AgentStepView` | 13 | 20, 30, 41 | AGENT-18, TEACH-34–TEACH-39 | `creation-course.md` |
| `learn_step_read:attempts` | Прочитать попытки ученика по заданию | `AttemptPage` | 24 | 20, 30 | HIST, [контекст](../business-logic/teacher-help.md#контекст-преподавателя) | `exercises.md` |
| `learn_step_read:draft` | Прочитать неотправленный ответ по просьбе ученика | `DraftSlot` | 20 | — | [контекст преподавателя](../business-logic/teacher-help.md#контекст-преподавателя), вопрос 4 | `creation-course.md` |

### learn_solution_read

Класс: читает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_solution_read:full-solution` | Получить полный разбор по явной просьбе ученика, по действующей версии проверки, без ключа | `SolutionDisclosure` | 30 | 20 | SOL, SOL-11, TEACH-16, TEACH-20 | `exercises.md` |
| `learn_solution_read:dispute` | Получить ключ и закрытые тесты версии проверки оспоренной попытки | `SolutionDisclosure` | 30 | 20 | SOL-09, REGR-16, TEACH-64 | `exercises.md` |

### learn_material_read

Класс: читает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_material_read:list` | Показать материалы, полноту и пробелы | `MaterialPage` | 48 | 16, 38–40, 42, 47, 49, 53, 59 | MAT-58, [список](../business-logic/materials.md#список-материалов) | `creation-materials.md` |
| `learn_material_read:text` | Прочитать текст версии по порциям | `MaterialTextPage` | 48 | 16, 17, 20, 38, 49, 53 | MAT-04, MAT-86, MAT-87 | `creation-materials.md` |
| `learn_material_read:search` | Найти место в базе знаний курса, а пока она не готова — по словам. Хранилище скрыто за [портом](entities/server-only.md#materialsearchport) | `MaterialTextPage` | 47 | 16, 17, 20, 38, 49, 53 | KB-11–KB-15, MAT-93, MAT-94, MAT-129, MAT-137 | `creation-materials.md` |

### learn_preview

Класс: читает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_preview:preparation` | Показать модули, объём и оценку до подготовки, продолжения, повтора, начала заново или замены | `PreparationPreview` | 17 | 18, 19, 34 | MOD-05, MOD-12, MOD-40, OP-30 | `creation-course.md` |
| `learn_preview:processing` | Показать получателей, объём и оценку до обработки или её продолжения | `ProcessingPreview` | 49 | 38, 53, 55 | MAT-33, MAT-34, MAT-107, MAT-133 | `creation-materials.md` |
| `learn_preview:knowledge-base` | Показать модель, получателя, объём и оценку до построения или перестройки базы знаний | `ProcessingPreview` | 47 | 38, 40, 43, 55 | KB-06, KB-07, KB-10, KB-16, KB-19 | `creation-materials.md` |
| `learn_preview:export` | Проверить готовность и показать состав, источники, личные примеры и секреты | `ExportPreview` | 42 | — | EXP-04–EXP-14, EXP-25, EXP-29–EXP-35, EXP-49–EXP-52 | `reading.md` |
| `learn_preview:install` | Проверить пакет и показать состав, зависимости и уже установленные курсы | `InstallPreview` | 43 | — | IMP-07–IMP-11, IMP-18, IMP-23–IMP-28 | `reading.md` |

### learn_course_write

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_course_write:create` | Создать черновик курса и связать беседу | `AgentCourseView` | 14 | 13 | COURSE-54–COURSE-58, TEACH-47, TEACH-69 | `creation-course.md` |
| `learn_course_write:update` | Изменить название, описания, значок, язык и подробность по точной просьбе | `AgentCourseView` | 13 | 59 | COURSE-49 | `creation-course.md` |
| `learn_course_write:link-conversation` | Связать беседу с курсом или сделать её основной | `ConversationView` | 13 | 20, 43 | TEACH-40–TEACH-52, TEACH-67–TEACH-69 | `creation-course.md` |
| `learn_course_write:recipient-questions` | Сохранить вопросы автора получателю | `RecipientQuestionsView` | 42 | 43, 59 | EXP-19, EXP-20 | `reading.md` |
| `learn_course_write:recipient-answers` | Сохранить ответы получателя, рекомендованный маршрут и факт напоминания | `RecipientOnboardingView` | 59 | — | RCPT-01–RCPT-04, RCPT-12–RCPT-21 | `reading.md` |

### learn_learner_write

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_learner_write:facts` | Записать, исправить, исключить в курсе или стереть сведение | `LearnerView` | 14 | 20, 59 | ONB-16–ONB-20, ONB-50, ONB-60 | `creation-course.md` |
| `learn_learner_write:practice` | Записать ответ ученика о практике с движком | `PracticeView` | 14 | 31, 43 | ONB-02–ONB-10, DIAG-36, ENV-02–ENV-07, ENV-14–ENV-17 | `exercises.md` |
| `learn_learner_write:diagnostic-start` | Начать диагностику с выбранными предпосылками и вопросами | `DiagnosticView` | 15 | 43 | DIAG-01–DIAG-03, DIAG-32, DIAG-37–DIAG-41, DIAG-47 | `creation-course.md` |
| `learn_learner_write:diagnostic-update` | Записать ответы и уточнения, добавить или снять вопросы, закончить проверку по желанию | `DiagnosticView` | 15 | 43 | DIAG-12–DIAG-16, DIAG-31, DIAG-34, DIAG-42–DIAG-46, ONB-59 | `creation-course.md` |

### learn_material_write

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_material_write:add` | Добавить файл, ссылку, текст из чата или найденный источник и прочитать доступное | `MaterialView` | 48 | 16, 17, 19, 38 | MAT-01–MAT-18, MAT-105, MAT-135, PLAN-47 | `creation-materials.md` |
| `learn_material_write:update` | Изменить название или назначение, исключить или вернуть материал черновика, записать решение о передаче в пакет | `MaterialView` | 48 | 16, 19, 42 | MAT-07, MAT-09, MAT-14, EXP-10–EXP-12 | `creation-materials.md` |
| `learn_material_write:provide-source` | Передать недостающий источник установленного курса | `MaterialView` | 59 | 40 | IMP-08, IMP-09, [крайний случай материалов](../business-logic/materials.md#крайние-случаи) | `reading.md` |
| `learn_material_write:refresh` | Проверить, изменился ли источник, и сохранить новую версию как предложенную | `MaterialUpdateView` | 40 | 17 | MAT-75–MAT-78, MAT-122, вопрос 10 | `creation-materials.md` |
| `learn_material_write:check-unknown` | Выяснить исход частей, о которых обработчик не ответил | `OperationView` | 55 | 39 | MAT-36, MAT-111 | `creation-materials.md` |

### learn_plan_propose

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_plan_propose:first` | Предложить первый план или правку предложенного, ничего не применяя | `ProposalView` | 16 | 24–26 | PLAN-01–PLAN-31, PLAN-40–PLAN-43, PLAN-45–PLAN-48 | `creation-course.md` |
| `learn_plan_propose:change` | Предложить изменение действующего плана с последствиями | `ProposalView` | 19 | 25, 40 | ADAPT-01–ADAPT-20, ADAPT-30–ADAPT-35, COURSE-48 | `creation-course.md` |

### learn_content_propose

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_content_propose:edit` | Предложить новый состав готового модуля из прежних шагов и черновиков | `ProposalView` | 19 | 30, 40 | ADAPT-21–ADAPT-26, ADAPT-36, ADAPT-37, COURSE-74, VER | `creation-course.md` |
| `learn_content_propose:move` | Предложить перенос урока или шага | `ProposalView` | 19 | — | COURSE-74, вопрос 23 | `creation-course.md` |
| `learn_content_propose:remove-module` | Предложить убрать готовый модуль вместе с изменением плана | `ProposalView` | 19 | 25 | ADAPT-27, ADAPT-37–ADAPT-39, вопрос 25 | `creation-course.md` |

### learn_rules_propose

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_rules_propose` | Предложить другой порог, лимит или правило учёта и показать последствия | `ProposalView` | 24 | 25, 26, 59 | RULE, PASS-06–PASS-09 | `exercises.md` |

### learn_regrade_propose

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_regrade_propose:attempt` | Предложить новый результат одной попытки, если проверка в целом верна | `ProposalView` | 30 | 27 | REGR-01–REGR-09, REGR-15 | `exercises.md` |
| `learn_regrade_propose:check` | Предложить исправление проверки и пересмотр попыток. Если есть попытки с кодом или SQL — сначала запустить их на новой проверке долгой операцией | `CheckCorrectionResult` | 30 | 27, 34 | REGR-10–REGR-21, ADAPT-22, вопрос 20 | `exercises.md` |

### learn_module_write

Класс: пишет.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_module_write:step` | Сохранить черновик шага: содержание, задание, ключ и разбор. Выдаёт `draftId` и `stepId` | `StepDraftView` | 17 | 09, 10, 19, 22, 23, 27, 28, 30, 34, 36, 50–53, 58 | MOD-14–MOD-22, MOD-46, COURSE-75, GENX-03, EX-44, CHOICE-10, CHOICE-16 | `creation-course.md` |
| `learn_module_write:lesson` | Собрать урок подготовки из черновиков шагов | `ModuleDraftView` | 17 | 19, 34 | MOD-09–MOD-11, MOD-37, OP-26 | `creation-course.md` |
| `learn_module_write:check` | Проверить урок, модуль или черновики небольшой правки и сохранить отчёт | `ModuleDraftView` | 17 | 09, 10, 19, 22, 23, 27, 30, 34, 36, 51, 52, 58 | MOD-27–MOD-30, [проверки](../business-logic/plan-and-modules.md#проверки-перед-публикацией), GENX-04–GENX-07 | `creation-course.md` |
| `learn_module_write:publish` | Опубликовать первый состав модуля или показать замену ученику. Называет следующую операцию очереди | `PublishResult` | 17 | 19, 34, 40 | MOD-13, MOD-31–MOD-39, MOD-42–MOD-44, COURSE-84 | `creation-course.md` |
| `learn_module_write:fail` | Закончить подготовку ошибкой, если результат нельзя проверить или уложить в рамки. Называет снятую очередь | `OperationEndResult` | 17 | 18 | MOD-11, MOD-23, MOD-44 | `creation-course.md` |

### learn_stop

Класс: останавливает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_stop:operation` | Остановить операцию любого вида. Называет снятую очередь | `OperationEndResult` | 47 | 18, 30, 34, 38, 42, 43, 49, 53 | OP-08–OP-10, OP-31, OP-32, MOD-41 | `creation-course.md` |
| `learn_stop:queued-module` | Снять модуль с очереди | `QueueView` | 18 | — | [очередь](../business-logic/plan-and-modules.md#очередь-подготовки) | `creation-course.md` |
| `learn_stop:code-check` | Остановить проверку кода по просьбе ученика | `SubmissionView` | 32 | 33 | CODE-22, CODE-26, вопрос 40 | `exercises.md` |
| `learn_stop:processing-rest` | Закончить обработку без остатка, остаток станет непрочитанным | `OperationView` | 38 | 39, 55 | MAT-114 | `creation-materials.md` |
| `learn_stop:processor-consent` | Отозвать согласие на обработчик | `ProcessorsView` | 27 | 55 | MAT-100, MAT-132, вопрос 5 | `creation-materials.md` |
| `learn_stop:processing-environment` | Прекратить установку, восстановление или обновление среды обработки | `ProcessorsView` | 46 | — | MENV-07, MENV-11, [состояния среды](../business-logic/materials.md#состояния-среды-обработки) | `creation-materials.md` |

### learn_proposal_confirm

Класс: спрашивает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_proposal_confirm` | Спросить ученика о сохранённом предложении любого вида и применить его | `ConfirmationOutcome` | 16 | 17, 19, 24–26, 30, 59 | AGENT-23–AGENT-29, PLAN-32–PLAN-37, COURSE-50, COURSE-51, REGR-17 | `creation-course.md` |

### learn_material_decide

Класс: спрашивает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_material_decide:gaps` | Спросить ученика, что делать с непрочитанными частями | `ConfirmationOutcome` | 48 | 16, 38, 39 | MAT-59–MAT-70, MAT-120, MAT-121 | `creation-materials.md` |
| `learn_material_decide:version` | Показать последствия и принять или отклонить новую версию одним ответом | `ConfirmationOutcome` | 40 | 19 | MAT-79–MAT-83, MAT-123, MAT-124, ADAPT-33 | `creation-materials.md` |
| `learn_material_decide:processor` | Спросить о выборе обработчика и сохранить согласие | `ConfirmationOutcome` | 55 | — | MAT-27, MAT-28, MAT-96–MAT-99, MAT-101 | `creation-materials.md` |

### learn_environment_change

Класс: спрашивает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_environment_change:install` | Поставить среду с выбранными языками | `ConfirmationOutcome` | 31 | 37 | ENV-08–ENV-13, ENV-33, LIMIT-14, LIMIT-15 | `exercises.md` |
| `learn_environment_change:restore` | Восстановить среду после сбоя | `ConfirmationOutcome` | 33 | 31, 37 | ENV-26, UNAV-02, UNAV-07 | `exercises.md` |
| `learn_environment_change:update` | Обновить среду | `ConfirmationOutcome` | 35 | 37 | ENV-27, ENV-31 | `exercises.md` |
| `learn_environment_change:remove` | Удалить среду, сохранив курсы и историю | `ConfirmationOutcome` | 31 | 37 | ENV-27–ENV-31 | `exercises.md` |
| `learn_environment_change:add-language` | Добавить язык | `ConfirmationOutcome` | 35 | 51 | LANG-04–LANG-09, CODE-35 | `exercises.md` |
| `learn_environment_change:update-language` | Обновить язык после проверки новой версии | `ConfirmationOutcome` | 35 | — | LANG-10, LANG-17 | `exercises.md` |
| `learn_environment_change:remove-language` | Удалить язык после показа затронутых заданий | `ConfirmationOutcome` | 35 | — | LANG-10–LANG-15 | `exercises.md` |
| `learn_environment_change:install-processing` | Поставить среду обработки материалов или продолжить её установку | `ConfirmationOutcome` | 46 | 38, 47, 49, 53 | MENV-01–MENV-08, MENV-18, MENV-20 | `creation-materials.md` |
| `learn_environment_change:restore-processing` | Починить неготовые части среды обработки | `ConfirmationOutcome` | 46 | 38, 47, 49, 53 | MENV-10, MENV-15, MENV-19 | `creation-materials.md` |
| `learn_environment_change:update-processing` | Обновить среду обработки, сохранив базы | `ConfirmationOutcome` | 46 | 47, 49, 53 | MENV-11, MENV-17 | `creation-materials.md` |
| `learn_environment_change:remove-processing` | Удалить среду обработки, модели и базы в Qdrant | `ConfirmationOutcome` | 46 | 47, 49, 53 | MENV-12, MENV-17 | `creation-materials.md` |

### learn_discard

Класс: спрашивает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_discard:course` | Показать последствия, спросить ученика и удалить курс | `ConfirmationOutcome` | 13 | — | COURSE-59–COURSE-73, COURSE-95–COURSE-98 | `creation-course.md` |
| `learn_discard:preparation` | Убрать незавершённую подготовку или собранную замену после показа потерь | `ConfirmationOutcome` | 18 | 19 | OP-23, OP-29, AGENT-23 | `creation-course.md` |
| `learn_discard:installation` | Отказаться от начатой установки и убрать её файлы и записи | `ConfirmationOutcome` | 43 | — | IMP-36, OP-29 | `reading.md` |
| `learn_discard:material-version` | Стереть содержание версии источника | `ConfirmationOutcome` | 40 | — | MAT-125, вопрос 6 | `creation-materials.md` |
| `learn_discard:package` | Удалить готовый пакет и запись о нём. Курс не меняется | `ConfirmationOutcome` | 42 | — | EXP-46, AGENT-23 | `reading.md` |

### learn_work_start

Класс: запускает.

| Операция | Назначение | Возвращает | Задача | Ещё нужна | Правила | Файл |
| --- | --- | --- | --- | --- | --- | --- |
| `learn_work_start:preparation` | Начать, продолжить или повторить подготовку по просьбе ученика либо поставить модуль в очередь | `PreparationStartResult` | 17 | 18, 19, 40 | MOD-02–MOD-08, MOD-45, OP-16, OP-17, OP-27 | `creation-course.md` |
| `learn_work_start:restart-preparation` | После вопроса о потерях закрыть прерванную подготовку или состав, который ждёт решения, и начать новую | `ConfirmationOutcome` | 18 | 17, 19 | OP-23, OP-29, AGENT-23 | `creation-course.md` |
| `learn_work_start:processing` | Запустить или продолжить обработку. Для внешней и платной — вопрос ученику | `ConfirmationOutcome` | 49 | 18, 38, 53, 55 | MAT-106–MAT-114, OP-18–OP-20 | `creation-materials.md` |
| `learn_work_start:knowledge-base` | Построить, продолжить или перестроить базу знаний. Для облачной и платной модели — вопрос ученику | `ConfirmationOutcome` | 47 | 16, 38, 40, 43, 55 | KB-06–KB-10, KB-16, KB-17, KB-19, MENV-09 | `creation-materials.md` |
| `learn_work_start:unknown-parts` | После предупреждения о второй оплате снова отправить части с неизвестным исходом | `ConfirmationOutcome` | 55 | 39 | MAT-36, MAT-111 | `creation-materials.md` |
| `learn_work_start:export` | После вопроса о составе и о каждом похожем на секрет месте собрать пакет | `ConfirmationOutcome` | 42 | 18 | EXP-09, EXP-26–EXP-28, EXP-36–EXP-45 | `reading.md` |
| `learn_work_start:install` | После вопроса установить пакет или продолжить прерванную установку | `ConfirmationOutcome` | 43 | 18 | IMP-01–IMP-06, IMP-12–IMP-22, IMP-26–IMP-29, TEACH-69 | `reading.md` |

## Путь идентификаторов

Каждый идентификатор во входе либо возвращает более раннее чтение или действие, либо его создаёт сам вызывающий. Проверено проходом по всем многошаговым потокам агента. Начало у всех потоков одно: `learn_course_read:list` даёт `courseId`, новая беседа и перезапуск DSH ничего к этому не добавляют.

| Поток и шаг | Что нужно на входе | Откуда |
| --- | --- | --- |
| **Первая настройка.** `learn_profile_read:practice` → `learn_learner_write:practice` → `learn_environment_change:install` | языки | `PracticeView.availableLanguages` |
| **Онбординг.** `learn_course_write:create` | название | слова ученика. Ответ даёт `courseId` |
| `learn_learner_write:facts`, `learn_course_write:link-conversation` | `courseId`; `sessionId` другой беседы | создание или список; `AgentCourseView.conversations` |
| `learn_material_write:add` | путь, адрес или текст | ученик, находка агента. Ответ даёт `materialId` |
| `learn_learner_write:diagnostic-start`, `learn_learner_write:diagnostic-update` | `premiseId`, `questionId`; `diagnosticId` | задаёт агент, они единственные внутри диагностики; ответ начала или `learn_course_read:diagnostic` |
| **Материалы.** `learn_material_decide:processor` | `processorId` | `ProcessorsView.available` |
| `learn_preview:processing` → `learn_work_start:processing` | `materialIds`, `places` или `operationId`; `previewId` | `learn_material_read:list`, `learn_course_read:course`; показ |
| **Среда обработки и база знаний.** `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing`, `learn_stop:processing-environment` | ничего | состояние — `ProcessorsView.environment` |
| `learn_preview:knowledge-base` → `learn_work_start:knowledge-base` | `courseId`; `previewId` | список курсов; показ |
| `learn_stop:operation`, `learn_stop:processing-rest`, `learn_material_write:check-unknown` | `operationId` | ответ запуска, `AgentCourseView.operations` |
| `learn_work_start:unknown-parts` | `partIds` | `ProcessingPreview.unknownParts`, части операции из `learn_course_read:operations` |
| `learn_material_decide:gaps` | `gaps` или `materialIds` | `MaterialView.gaps`, поле `ref`; `learn_material_read:list` |
| `learn_material_write:refresh` → `learn_material_decide:version` | `materialId`; `version` | список материалов; `MaterialUpdateView.version` |
| `learn_stop:processor-consent` | `consentId` | `ProcessorsView.consents` |
| `learn_discard:material-version` | `version` | `MaterialView.versions` |
| **План.** `learn_plan_propose:first` | `materialId`, `materialVersion`, `place` | `learn_material_read:text`, `learn_material_read:search`: версия и `locator.label` фрагмента |
| `learn_proposal_confirm` | `proposalId` | ответ предложения, `PublishResult.proposal`, `AgentCourseView.proposals` |
| `learn_plan_propose:change` | `moduleId` прежних модулей | `PlanView.modules` |
| **Подготовка модуля.** `learn_preview:preparation` → `learn_work_start:preparation` | `moduleIds`; `previewId` | `AgentCourseView.modules`; показ |
| `learn_module_write:step` | `operationId`; `materialImageId`; `video` | `PreparationStartResult.operation`; `MaterialFragment.imageId`; версия материала из `learn_material_read:list`; `PublishResult.nextOperation` у следующего модуля очереди. Ответ даёт `draftId` и `stepId` |
| `learn_module_write:lesson` | `draftId`; `lessonId` при правке урока | ответы `learn_module_write:step`; `ModuleDraftView.lessons` |
| `learn_module_write:check`, исправление и повторная проверка | `operationId`; `stepId` исправляемого шага | запуск; `CheckReportView.stepId`. Новый черновик того же `stepId` сам заменяет прежний в уроке |
| `learn_module_write:publish`, `learn_module_write:fail` | `operationId` | запуск |
| Продолжить после перезапуска или в другой беседе | `moduleIds`, затем `draftId` | `AgentCourseView.operations`, части операции из `learn_course_read:operations`: уроки и все черновики, в том числе вне уроков. Содержание черновика — `learn_step_read:step` с `draftId` |
| `learn_stop:queued-module`, `learn_discard:preparation` | `moduleId`; `operationId` | `AgentCourseView.queue`; `AgentCourseView.operations` |
| **Правка готового содержания.** `learn_course_read:course` с `moduleId` → `learn_step_read:step` | `lessonId`, `stepId` | `AgentCourseView.module` |
| `learn_preview:preparation` с `edit` → `learn_module_write:step` | `moduleId` | `AgentCourseView.modules`. Ответ даёт `draftId` |
| `learn_module_write:check` | `draftIds` | ответы `learn_module_write:step`, в новой беседе — `AgentCourseView.moduleDrafts` |
| `learn_content_propose:edit`, `learn_content_propose:move`, `learn_content_propose:remove-module` | `lessonId`, `stepId`, `draftId`; `planProposalId` | модуль курса, черновики; ответ `learn_plan_propose:change` |
| **Исправление проверки.** `learn_step_read:attempts`, а после сбоя проверки `learn_step_read:step` → `learn_solution_read:dispute` | `submissionId` | `AttemptView.submissionId`. Отправки со сбоем в истории попыток нет, HIST-09: её идентификатор — в `AgentStepView.lastSubmission` |
| `learn_module_write:step` с `check-correction` → `learn_module_write:check` → `learn_regrade_propose:check` | `moduleId`, `stepId`; `draftId`; `criterionId` | `AgentStepView.lesson`; ответ черновика; критерии из `learn_step_read:step` |
| `learn_regrade_propose:attempt` | `submissionId`, `criterionId` | `AttemptView`, `learn_step_read:step` |
| `learn_stop:code-check` | `submissionId` идущей проверки | `AgentStepView.lastSubmission`: в истории попыток её ещё нет |
| **Экспорт.** `learn_course_write:recipient-questions` | `questionId` | задаёт агент, единственный внутри списка |
| `learn_preview:export` → `learn_material_write:update` | `materialId` | `ExportPreview.sources` |
| `learn_preview:export` повторно → `learn_work_start:export` | `suspectedExampleIds`; `previewId` | `ExportPreview.secretFindings`; последний показ |
| `downloadPackage`, `learn_discard:package` | ссылка; `packageId` | `OperationView.exportedPackage`, `learn_profile_read:packages` |
| **Установка.** `learn_preview:install` → `learn_work_start:install` | путь; `previewId` | ученик; показ. Ответ называет `courseId` будущего курса в `operation` |
| Остановить, найти или убрать прерванную установку в другой беседе, `learn_discard:installation` | `operationId`, `courseId` | `learn_course_read:operations` без `courseId` |
| `learn_course_write:recipient-answers` | `questionId`; `moduleId`, `lessonId` маршрута | `AgentCourseView.recipientOnboarding`; модули курса |
| `learn_material_write:provide-source` | `materialId` | `learn_material_read:list` с источниками пакета |
| **Языки.** `learn_environment_change:add-language` | `language` | `PracticeView.availableLanguages` |
| `learn_environment_change:update-language`, `learn_environment_change:remove-language` | `languageProfileId` | `PracticeView.languages` |
| Язык в задании программирования | `languageProfileId` | `PracticeView.languages` в состоянии `ready` |
| Остальные варианты: `learn_course_write:update`, `learn_rules_propose`, `learn_discard:course`, `learn_environment_change:restore`, `learn_environment_change:update`, `learn_environment_change:remove` | только `courseId` или ничего | `learn_course_read:list` |
| `learn_work_start:restart-preparation` | `previewId` | `learn_preview:preparation` с `restart` |

У панели так же: `courseId` — `CourseListPage`, `stepId` — `ProgramView`, `ResumeTarget` и `StepView.next`, `variantId` и `revision` — `ExerciseView`, `ref` — `SourceChip`, `before` — `AttemptPage.nextBefore`, `fileId` — готовая ссылка `FileLink.url`. `submissionId`, `runId` и `attachmentId` создаёт она сама.

## Действия документов и операции

Таблицы действий двенадцати документов, строка за строкой. Панельные действия без сервера — в [отдельной таблице](#действия-без-операции).

| Документ | Действие → операция |
| --- | --- |
| [Структура курса](../business-logic/course-structure.md#действия) | Создать черновик → `learn_course_write:create`. Перечислить → `listCourses`, `learn_course_read:list`. Прочитать структуру → `getProgram`, `getStep`, `learn_course_read:course`, `learn_step_read:step`. Прочитать прежнюю версию → `getStep`, `learn_step_read:step`, `learn_course_read:plan`. Изменить название, описания, значок, язык, подробность → `learn_course_write:update`. Изменить план, содержание, правила → `learn_plan_propose:change`, `learn_content_propose:edit`, `learn_rules_propose`, затем `learn_proposal_confirm`. Перенести урок или шаг → `learn_content_propose:move`. Показать последствия и удалить → `learn_discard:course` |
| [Онбординг и диагностика](../business-logic/onboarding-and-diagnostic.md#действия) | Ответить о практике → `learn_learner_write:practice`. Показать сведения → `learn_profile_read:learner`. Сообщить, исправить, не использовать, стереть → `learn_learner_write:facts`. Начать или продолжить диагностику → `learn_course_read:diagnostic`, `learn_learner_write:diagnostic-start`. Ответить, остановить → `learn_learner_write:diagnostic-update`. Подтвердить резюме → `learn_proposal_confirm` |
| [Материалы](../business-logic/materials.md#действия) | Добавить → `learn_material_write:add`. Выбрать обработчик → `learn_material_decide:processor`, отозвать согласие → `learn_stop:processor-consent`. Оценить → `learn_preview:processing`. Обработать, продолжить, повторить → `learn_work_start:processing`. Остановить → `learn_stop:operation`. Проверить неизвестный исход → `learn_material_write:check-unknown`. Разрешить повтор → `learn_work_start:unknown-parts`. Закончить без остатка → `learn_stop:processing-rest`. Показать полноту → `learn_material_read:list`. Решить о неполноте → `learn_material_decide:gaps`. Проверить обновление → `learn_material_write:refresh`. Принять или отклонить версию → `learn_material_decide:version`. Исключить → `learn_material_write:update` в черновике, `learn_plan_propose:change` в действующем курсе. Найти → `learn_material_read:search`. Открыть источник → `getSource`, `learn_material_read:text`. Стереть содержание → `learn_discard:material-version`. Построить или перестроить базу знаний → `learn_preview:knowledge-base`, `learn_work_start:knowledge-base`, после чтения её пополняет сам сервер. Поставить, восстановить, обновить, удалить среду обработки → `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing`. Прекратить её установку → `learn_stop:processing-environment` |
| [План и модули, чтение](../business-logic/plan-and-modules.md#чтение) | Показать курсы → `learn_course_read:list`. Программа и показатели → `learn_course_read:course`. План → `learn_course_read:plan`. Шаг → `learn_step_read:step`. Операция → `learn_course_read:operations` |
| [План и модули, изменения](../business-logic/plan-and-modules.md#изменения) | Предложить план → `learn_plan_propose:first`. Утвердить план, применить изменение → `learn_proposal_confirm`. Запустить, продолжить, повторить подготовку → `learn_preview:preparation`, `learn_work_start:preparation`. Собрать и проверить → `learn_module_write:step`, `learn_module_write:lesson`, `learn_module_write:check`. Опубликовать → `learn_module_write:publish`. Остановить → `learn_stop:operation`. Начать заново → `learn_work_start:restart-preparation`, убрать незавершённое → `learn_discard:preparation`. Убрать из очереди → `learn_stop:queued-module`. Предложить изменение плана → `learn_plan_propose:change`. Изменить готовое содержание → `learn_content_propose:edit`. Убрать модуль → `learn_plan_propose:change`, а готовый — вместе с `learn_content_propose:remove-module`. Изменить правила → `learn_rules_propose`. Пересмотреть попытку → `learn_regrade_propose:attempt`, `learn_regrade_propose:check` |
| [Библиотека и навигация](../business-logic/library-and-navigation.md#16-операции) | Показать вид, найти курс → `listCourses`. Продолжить → `getResumeTarget`. «О курсе» → `getCourse`. Программа, оглавление → `getProgram`. Открыть урок или шаг, следующий шаг → `getStep`, `saveLastPlace`. Показать или скрыть оглавление → `savePanelPreferences`. Запомнить место → `saveLastPlace` |
| [Шаги урока](../business-logic/lesson-steps.md#15-операции-и-крайние-случаи) | Прочитать шаг → `getStep`. Открыть источник → `getSource`. Открыть слайды, воспроизвести и скачать видео, повторить загрузку блока → `getCourseFile` |
| [Помощь преподавателя](../business-logic/teacher-help.md#действия) | Вопрос, подсказка → `learn_step_read:step`, `learn_step_read:attempts`. Полное решение → `learn_solution_read:full-solution`. Посмотреть черновик → `learn_step_read:draft`. Новая беседа, основная беседа → `learn_course_write:link-conversation`. Беседы курса → `learn_course_read:course` |
| [Задания](../business-logic/exercises.md#действия) | Открыть → `getStep`. Сохранить черновик → `saveDraft`. Отправить → `submitAnswer`. Узнать состояние → `resolveSubmission`. Начать сначала → `resetDraft`. История → `listAttempts` |
| [Открытые работы](../business-logic/open-work.md#действия) | Черновик, убрать файл, начать доработку → `saveDraft`. Прикрепить → `uploadAttachment`. Проверить прикрепление → `getAttachment`. Отправить → `submitAnswer`, согласие → `grantReviewConsent`. Получить результат → `resolveSubmission`. Повторить проверку → `retrySubmissionCheck`. Разбор и спор → `learn_solution_read:full-solution`, `learn_solution_read:dispute`, `learn_regrade_propose:attempt`, `learn_regrade_propose:check`. Подтвердить пересмотр, только исправление проверки или новую версию → `learn_proposal_confirm` |
| [Попытки, баллы и прогресс](../business-logic/attempts-scores-progress.md#действия) | Отметить изученным → `markStudied`. Читать показатели → `getCourse`, `getProgram`, `learn_course_read:course`. История → `listAttempts`, `learn_step_read:attempts`. Показать последствия правила → `learn_rules_propose`. Применить → `learn_proposal_confirm`. Записать результат — внутреннее действие |
| [Программная практика](../business-logic/code-practice.md#действия) | Выбрать практику → `learn_learner_write:practice`. Проверить готовность → `learn_profile_read:practice`. Установить, восстановить, обновить, удалить среду, добавить, обновить и удалить язык → варианты `learn_environment_change`. Запустить → `startTrialRun`, `getTrialRun`. Отправить → `submitAnswer`. Получить результат → `resolveSubmission`. Остановить проверку → `learn_stop:code-check`. Сбросить код → `resetDraft` |
| [Передача курса](../business-logic/course-sharing.md#16-операции) | Готовность, состав → `learn_preview:export`. Разрешить передачу источника → `learn_material_write:update`. Вопросы получателю → `learn_course_write:recipient-questions`. Создать пакет → `learn_work_start:export`, скачать → `downloadPackage`, найти прежний → `learn_profile_read:packages`, удалить → `learn_discard:package`. Проверить пакет → `learn_preview:install`. Установить → `learn_work_start:install`. Отказаться от начатой установки → `learn_discard:installation`. Предоставить источник → `learn_material_write:provide-source`. Ответить на вопросы → `learn_course_write:recipient-answers`. Изменить настройку → `learn_course_write:update`, `learn_rules_propose` |

## Действия без операции

Правила называют эти действия, но отдельной операции им не нужно.

| Действие | Как выполняется | Правила |
| --- | --- | --- |
| Цитировать в чат (Задача 41) | Панель собирает [QuoteReference](entities/course.md#quotereference) из открытого шага и вставляет её в черновик текущей беседы средствами DSH. Сервер DSH Learn не участвует. Вставка без переключения чата на панели Better Sidebar не проверена | QUOTE |
| Вернуться из истории попыток к заданию и черновику | `getStep` без номера версии | HIST-10 |
| Подсветка кода, ширина строки, одно ожидание на запрос, поведение оглавления, показ прежних баллов при ошибке ввода | Только панель. Язык блока кода стоит в разметке, язык задания — в `CodeLanguage.language` | STEP-32, STEP-33, CODE-35, NAV-44–NAV-46, EX-45 |
| Пояснение «Ждёт диагностики» | Панель, по полю `awaitingDiagnostic`. Запрос закрытого шага даёт `dsh-learn/diagnostic-required` | LIB-55, LIB-56, NAV-47, RCPT-20 |
| Перейти к следующему шагу, открыть урок | `getStep` по `StepView.next` или маркеру из `ProgramView`, затем `saveLastPlace` | NAV-13, NAV-21–NAV-24, CONT |
| Скопировать код, развернуть схему, читать текстовый вид, открыть слайды, смотреть и скачать видео, включить субтитры, открыть расшифровку | Только панель. Файл отдаёт `getCourseFile` | STEP, MERM, MEDIA, VIDEO |
| «Изменить ответ», «Вернуться к ответу», «Новая попытка» | Панель открывает форму с прежним ответом. Новые значения случайного условия после успеха выдаёт `resetDraft` | EX-32, EX-36, GEN-04 |
| «Доработать ответ» | `saveDraft` с текстом последней отправки | REV-01–REV-03 |
| Убрать файл, вернуться к тексту | `saveDraft` без `attachmentId` | FILE-06, FILE-07 |
| Предпросмотр HTML и CSS | Только панель, в изолированном окне | WEB-01, WEB-02 |
| Подсказка и объяснение | Беседа DSH. Агент читает шаг и попытки | TEACH-14–TEACH-24 |
| Показать последствия удаления курса и изменения среды | Входит в вопрос `learn_discard:course` и `learn_environment_change` | COURSE-60, LANG-10 |
| Продолжить или повторить операцию | Подготовка — `learn_preview:preparation` и `learn_work_start:preparation`. Обработка — `learn_preview:processing` и `learn_work_start:processing`. База знаний — `learn_preview:knowledge-base` и `learn_work_start:knowledge-base`. Экспорт и установка — новый предпросмотр и запуск. Повторная проверка попыток — тот же `learn_regrade_propose:check`, с начала | OP-12, OP-30, IMP-27 |

## Внутренние действия сервера

Они не вызываются ни из панели, ни агентом. Их результат виден через операции выше.

| Действие | Владелец | Правила |
| --- | --- | --- |
| Формальная проверка ответа и запись результата вместе с номером попытки | 21 | EX-05, ATT-22, ATT-25 |
| Запуск прежних попыток на исправленной проверке по одной, счёт хода и запись предложения в конце | 34 | REGR-11, REGR-21 |
| Проверка открытой работы моделью DSH по умолчанию вне беседы ученика | 27 | OPEN-01, OPEN-09–OPEN-15, OPEN-24, OPEN-28, OPEN-29 |
| Обмен с сервером выполнения: запуск, отмена, отчёт, [внутренний контракт](exercises.md#сервер-выполнения) | [03](../../.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md) решает, 56 запускает контейнер, 32 и 57 дают ему работу | CODE-08, CODE-23, LIMIT |
| Обмен с рабочим процессом обработки и публикация результата, [внутренний контракт](creation-materials.md#рабочий-процесс-обработки) | [04](../../.scratch/dsh-learn-roadmap/issues/04-material-processing-design.md) решает, 46 запускает процесс, 49 и 53 дают ему работу | MAT-54–MAT-56, MAT-110–MAT-113 |
| Пополнение базы знаний после чтения и обработки материала, если модель поиска локальная и бесплатная, а среда готова. Создаёт операцию вида `knowledge-base` без вопроса | 47 | KB-02, KB-06, KB-16 |
| Замена базы, построенной прежней моделью, и уборка остатков в Qdrant, [хранилище](creation-materials.md#хранилище-базы-знаний) | 47 | KB-07, KB-18, MENV-13 |
| Запуск рабочего процесса и Qdrant по требованию и остановка при простое | 46 | MENV-14 |
| Запуск следующего модуля очереди: сервер создаёт операцию, исполнителем становится беседа, которая закончила предыдущую или подтвердила план без готовившегося модуля. Операцию ей называет `PublishResult.nextOperation` или `ConfirmationOutcome.operation` | 17 | OP-27, OP-28 |
| Остановка подготовки, которую никто не выполняет: ход исполнителя закончился, агент закрыт, беседа удалена. Состояние и причина — [по виду конца хода](creation-course.md#конец-хода-исполнителя), очередь снята одним шагом, [правило](tools.md#кто-выполняет-подготовку). То же при запуске DSH. Ученику это объясняет Задача 18 | 17 | MOD-44, OP-11, OP-28 |
| Источник хода: сервер помнит, чьё сообщение его открыло, [правило](conventions.md#ход-человека) | 01, 17 | MOD-45 |
| Продолжение длинного ответа агенту, служебный вариант `more` | 13 | [размер ответа](tools.md#размер-ответа-и-продолжение) |
| Уборка заменённых и убранных файлов ответа, [правило](conventions.md#приём-файла-ответа) | 28 | FILE-07, FILE-09–FILE-11 |
| Восстановление после перезапуска: операции, проверки, незавершённые изменения | 02, 17, 21, 60 | COURSE-91, COURSE-92, OP-11 |
| Очистка удалённого курса до конца. Готовые пакеты и записи о них остаются, EXP-46 | 13 | COURSE-73, COURSE-95–COURSE-97 |
| Расчёт баллов, прогресса и прохождения | 11, 25, 26 | SCORE, PROG, PASS |

## Операции по Задачам

| Задача | Своя операция | Пользуется или дополняет |
| --- | --- | --- |
| [01](../../.scratch/dsh-learn-roadmap/issues/01-dsh-interfaces.md) | Нет: проверяет платформенные условия | — |
| [02](../../.scratch/dsh-learn-roadmap/issues/02-course-storage-design.md) | Нет: решает хранение | — |
| [03](../../.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md) | Нет: протокол с сервером выполнения внутренний | — |
| [04](../../.scratch/dsh-learn-roadmap/issues/04-material-processing-design.md) | Нет: протокол обработчиков внутренний | — |
| [05](../../.scratch/dsh-learn-roadmap/issues/05-course-library.md) | `watchChanges`, `listCourses` | `getResumeTarget`, `getPanelPreferences`, `savePanelPreferences` |
| [06](../../.scratch/dsh-learn-roadmap/issues/06-course-about.md) | `getCourse` | `watchChanges` |
| [07](../../.scratch/dsh-learn-roadmap/issues/07-course-program.md) | `getProgram` | `watchChanges`, `saveLastPlace`, `getPanelPreferences`, `savePanelPreferences` |
| [08](../../.scratch/dsh-learn-roadmap/issues/08-text-step.md) | `getStep`, `getSource`, `getCourseFile` | `watchChanges` |
| [09](../../.scratch/dsh-learn-roadmap/issues/09-lesson-diagrams.md) | — | `watchChanges`, `getStep`, `learn_module_write:step`, `learn_module_write:check` |
| [10](../../.scratch/dsh-learn-roadmap/issues/10-media-step.md) | — | `watchChanges`, `getStep`, `getSource`, `markStudied`, `getCourseFile`, `learn_module_write:step`, `learn_module_write:check` |
| [11](../../.scratch/dsh-learn-roadmap/issues/11-mark-studied-progress.md) | `markStudied` | `watchChanges`, `listCourses`, `getCourse`, `getProgram`, `getStep` |
| [12](../../.scratch/dsh-learn-roadmap/issues/12-continue-where-left.md) | `getResumeTarget`, `saveLastPlace`, `getPanelPreferences`, `savePanelPreferences`, `saveDraft` | `watchChanges`, `listCourses`, `getProgram`, `getStep` |
| [13](../../.scratch/dsh-learn-roadmap/issues/13-agent-course-tools.md) | `learn_course_read:list`, `learn_course_read:course`, `learn_step_read:step`, `learn_course_write:update`, `learn_course_write:link-conversation`, `learn_discard:course` | `learn_course_write:create` |
| [14](../../.scratch/dsh-learn-roadmap/issues/14-onboarding-profile.md) | `learn_profile_read:learner`, `learn_profile_read:practice`, `learn_course_write:create`, `learn_learner_write:facts`, `learn_learner_write:practice` | `learn_course_read:list`, `learn_course_read:course` |
| [15](../../.scratch/dsh-learn-roadmap/issues/15-start-diagnostic.md) | `learn_course_read:diagnostic`, `learn_learner_write:diagnostic-start`, `learn_learner_write:diagnostic-update` | `learn_course_read:course` |
| [16](../../.scratch/dsh-learn-roadmap/issues/16-plan-from-sources.md) | `learn_course_read:plan`, `learn_plan_propose:first`, `learn_proposal_confirm` | `getSource`, `learn_course_read:course`, `learn_profile_read:learner`, `learn_profile_read:practice`, `learn_material_read:list`, `learn_material_read:text`, `learn_material_read:search`, `learn_material_write:add`, `learn_material_write:update`, `learn_material_decide:gaps`, `learn_work_start:knowledge-base` |
| [17](../../.scratch/dsh-learn-roadmap/issues/17-prepare-module.md) | `learn_preview:preparation`, `learn_module_write:step`, `learn_module_write:lesson`, `learn_module_write:check`, `learn_module_write:publish`, `learn_module_write:fail`, `learn_work_start:preparation` | `learn_course_read:course`, `learn_course_read:plan`, `learn_course_read:operations`, `learn_profile_read:practice`, `learn_material_read:text`, `learn_material_read:search`, `learn_material_write:add`, `learn_material_write:refresh`, `learn_proposal_confirm`, `learn_work_start:restart-preparation` |
| [18](../../.scratch/dsh-learn-roadmap/issues/18-long-preparation.md) | `learn_stop:queued-module`, `learn_discard:preparation`, `learn_work_start:restart-preparation` | `watchChanges`, `getProgram`, `learn_course_read:course`, `learn_course_read:plan`, `learn_course_read:operations`, `learn_preview:preparation`, `learn_module_write:fail`, `learn_stop:operation`, `learn_work_start:preparation`, `learn_work_start:processing`, `learn_work_start:export`, `learn_work_start:install` |
| [19](../../.scratch/dsh-learn-roadmap/issues/19-plan-changes.md) | `learn_plan_propose:change`, `learn_content_propose:edit`, `learn_content_propose:move`, `learn_content_propose:remove-module` | `learn_course_read:course`, `learn_course_read:plan`, `learn_preview:preparation`, `learn_material_write:add`, `learn_material_write:update`, `learn_module_write:step`, `learn_module_write:lesson`, `learn_module_write:check`, `learn_module_write:publish`, `learn_proposal_confirm`, `learn_material_decide:version`, `learn_discard:preparation`, `learn_work_start:preparation`, `learn_work_start:restart-preparation` |
| [20](../../.scratch/dsh-learn-roadmap/issues/20-teacher-help.md) | `learn_step_read:draft` | `learn_course_read:list`, `learn_course_read:course`, `learn_course_read:diagnostic`, `learn_profile_read:learner`, `learn_step_read:step`, `learn_step_read:attempts`, `learn_solution_read:full-solution`, `learn_solution_read:dispute`, `learn_material_read:text`, `learn_material_read:search`, `learn_course_write:link-conversation`, `learn_learner_write:facts` |
| [21](../../.scratch/dsh-learn-roadmap/issues/21-choice-exercises.md) | `resetDraft`, `submitAnswer`, `resolveSubmission` | `watchChanges`, `getStep`, `saveDraft` |
| [22](../../.scratch/dsh-learn-roadmap/issues/22-numeric-matching.md) | — | `getStep`, `saveDraft`, `resetDraft`, `submitAnswer`, `learn_module_write:step`, `learn_module_write:check` |
| [23](../../.scratch/dsh-learn-roadmap/issues/23-other-task-types.md) | — | `getStep`, `saveDraft`, `resetDraft`, `submitAnswer`, `listAttempts`, `learn_module_write:step`, `learn_module_write:check` |
| [24](../../.scratch/dsh-learn-roadmap/issues/24-attempts-limits.md) | `listAttempts`, `learn_step_read:attempts`, `learn_rules_propose` | `getStep`, `resetDraft`, `submitAnswer`, `learn_plan_propose:first`, `learn_proposal_confirm` |
| [25](../../.scratch/dsh-learn-roadmap/issues/25-pass-threshold.md) | — | `listCourses`, `getCourse`, `learn_plan_propose:first`, `learn_plan_propose:change`, `learn_content_propose:remove-module`, `learn_rules_propose`, `learn_proposal_confirm` |
| [26](../../.scratch/dsh-learn-roadmap/issues/26-best-or-last.md) | — | `listCourses`, `getProgram`, `listAttempts`, `learn_plan_propose:first`, `learn_rules_propose`, `learn_proposal_confirm` |
| [27](../../.scratch/dsh-learn-roadmap/issues/27-agent-graded-text.md) | `retrySubmissionCheck`, `grantReviewConsent`, `learn_stop:processor-consent` | `watchChanges`, `getStep`, `saveDraft`, `submitAnswer`, `resolveSubmission`, `learn_profile_read:processors`, `learn_regrade_propose:attempt`, `learn_regrade_propose:check`, `learn_module_write:step`, `learn_module_write:check` |
| [28](../../.scratch/dsh-learn-roadmap/issues/28-file-answers.md) | `getAttachment`, `uploadAttachment` | `getStep`, `getCourseFile`, `saveDraft`, `submitAnswer`, `retrySubmissionCheck`, `grantReviewConsent`, `learn_module_write:step` |
| [29](../../.scratch/dsh-learn-roadmap/issues/29-revisions-best.md) | — | `getStep`, `saveDraft`, `submitAnswer`, `retrySubmissionCheck`, `listAttempts` |
| [30](../../.scratch/dsh-learn-roadmap/issues/30-solutions-and-corrections.md) | `learn_solution_read:full-solution`, `learn_solution_read:dispute`, `learn_regrade_propose:attempt`, `learn_regrade_propose:check` | `listAttempts`, `learn_course_read:operations`, `learn_step_read:step`, `learn_step_read:attempts`, `learn_content_propose:edit`, `learn_module_write:step`, `learn_module_write:check`, `learn_stop:operation`, `learn_proposal_confirm` |
| [31](../../.scratch/dsh-learn-roadmap/issues/31-execution-build-consent.md) | `learn_environment_change:install`, `learn_environment_change:remove` | `learn_profile_read:practice`, `learn_learner_write:practice`, `learn_environment_change:restore` |
| [32](../../.scratch/dsh-learn-roadmap/issues/32-run-submit-code.md) | `learn_stop:code-check` | `getStep`, `saveDraft`, `resetDraft`, `submitAnswer`, `resolveSubmission` |
| [33](../../.scratch/dsh-learn-roadmap/issues/33-runner-unavailable-limits.md) | `learn_environment_change:restore` | `getStep`, `submitAnswer`, `startTrialRun`, `getTrialRun`, `learn_profile_read:practice`, `learn_stop:code-check` |
| [34](../../.scratch/dsh-learn-roadmap/issues/34-executable-generation.md) | — | `startTrialRun`, `getTrialRun`, `learn_course_read:operations`, `learn_profile_read:practice`, `learn_preview:preparation`, `learn_regrade_propose:check`, `learn_module_write:step`, `learn_module_write:lesson`, `learn_module_write:check`, `learn_module_write:publish`, `learn_stop:operation` |
| [35](../../.scratch/dsh-learn-roadmap/issues/35-languages-add-remove.md) | `learn_environment_change:update`, `learn_environment_change:add-language`, `learn_environment_change:update-language`, `learn_environment_change:remove-language` | `learn_profile_read:practice` |
| [36](../../.scratch/dsh-learn-roadmap/issues/36-web-data-exercises.md) | — | `getStep`, `getCourseFile`, `saveDraft`, `resetDraft`, `submitAnswer`, `listAttempts`, `learn_module_write:step`, `learn_module_write:check` |
| [37](../../.scratch/dsh-learn-roadmap/issues/37-platforms-updates.md) | — | `learn_profile_read:practice`, `learn_environment_change:install`, `learn_environment_change:restore`, `learn_environment_change:update`, `learn_environment_change:remove` |
| [38](../../.scratch/dsh-learn-roadmap/issues/38-books-large-files.md) | `learn_stop:processing-rest` | `learn_course_read:operations`, `learn_profile_read:processors`, `learn_material_read:list`, `learn_material_read:text`, `learn_material_read:search`, `learn_preview:processing`, `learn_preview:knowledge-base`, `learn_material_write:add`, `learn_stop:operation`, `learn_material_decide:gaps`, `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_work_start:processing`, `learn_work_start:knowledge-base` |
| [39](../../.scratch/dsh-learn-roadmap/issues/39-unread-parts.md) | — | `learn_material_read:list`, `learn_material_write:check-unknown`, `learn_stop:processing-rest`, `learn_material_decide:gaps`, `learn_work_start:unknown-parts` |
| [40](../../.scratch/dsh-learn-roadmap/issues/40-source-versions.md) | `learn_material_write:refresh`, `learn_material_decide:version`, `learn_discard:material-version` | `getSource`, `getCourseFile`, `learn_material_read:list`, `learn_preview:knowledge-base`, `learn_material_write:provide-source`, `learn_plan_propose:change`, `learn_content_propose:edit`, `learn_module_write:publish`, `learn_work_start:preparation`, `learn_work_start:knowledge-base` |
| [41](../../.scratch/dsh-learn-roadmap/issues/41-quote-step.md) | Нет: действие панели, см. [действия без операции](#действия-без-операции) | `learn_step_read:step` |
| [42](../../.scratch/dsh-learn-roadmap/issues/42-export-course.md) | `downloadPackage`, `learn_profile_read:packages`, `learn_preview:export`, `learn_course_write:recipient-questions`, `learn_discard:package`, `learn_work_start:export` | `learn_course_read:operations`, `learn_material_read:list`, `learn_material_write:update`, `learn_stop:operation` |
| [43](../../.scratch/dsh-learn-roadmap/issues/43-import-course.md) | `learn_preview:install`, `learn_discard:installation`, `learn_work_start:install` | `listCourses`, `getProgram`, `learn_course_read:course`, `learn_course_read:diagnostic`, `learn_course_read:operations`, `learn_profile_read:practice`, `learn_preview:knowledge-base`, `learn_course_write:link-conversation`, `learn_course_write:recipient-questions`, `learn_learner_write:practice`, `learn_learner_write:diagnostic-start`, `learn_learner_write:diagnostic-update`, `learn_stop:operation`, `learn_work_start:knowledge-base` |
| [44](../../.scratch/dsh-learn-roadmap/issues/44-coverage-review.md) | Нет: проверяет покрытие | — |
| [45](../../.scratch/dsh-learn-roadmap/issues/45-package-rpc-storage.md) | Нет: закладывает пакеты и типизированный RPC | — |
| [46](../../.scratch/dsh-learn-roadmap/issues/46-processing-environment.md) | `learn_profile_read:processors`, `learn_stop:processing-environment`, `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing` | — |
| [47](../../.scratch/dsh-learn-roadmap/issues/47-course-knowledge-base.md) | `learn_course_read:operations`, `learn_material_read:search`, `learn_preview:knowledge-base`, `learn_stop:operation`, `learn_work_start:knowledge-base` | `learn_profile_read:processors`, `learn_material_read:list`, `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing` |
| [48](../../.scratch/dsh-learn-roadmap/issues/48-add-materials.md) | `learn_material_read:list`, `learn_material_read:text`, `learn_material_write:add`, `learn_material_write:update`, `learn_material_decide:gaps` | — |
| [49](../../.scratch/dsh-learn-roadmap/issues/49-local-documents.md) | `learn_preview:processing`, `learn_work_start:processing` | `learn_course_read:operations`, `learn_profile_read:processors`, `learn_material_read:list`, `learn_material_read:text`, `learn_material_read:search`, `learn_stop:operation`, `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing` |
| [50](../../.scratch/dsh-learn-roadmap/issues/50-slides-illustrations.md) | — | `getStep`, `getSource`, `getCourseFile`, `learn_module_write:step` |
| [51](../../.scratch/dsh-learn-roadmap/issues/51-sql-exercises.md) | — | `getStep`, `saveDraft`, `resetDraft`, `submitAnswer`, `startTrialRun`, `getTrialRun`, `learn_profile_read:practice`, `learn_module_write:step`, `learn_module_write:check`, `learn_environment_change:add-language` |
| [52](../../.scratch/dsh-learn-roadmap/issues/52-html-css-exercises.md) | — | `getStep`, `saveDraft`, `resetDraft`, `submitAnswer`, `learn_module_write:step`, `learn_module_write:check` |
| [53](../../.scratch/dsh-learn-roadmap/issues/53-local-recordings.md) | — | `learn_course_read:operations`, `learn_profile_read:processors`, `learn_material_read:list`, `learn_material_read:text`, `learn_material_read:search`, `learn_preview:processing`, `learn_module_write:step`, `learn_stop:operation`, `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing`, `learn_work_start:processing` |
| [54](../../.scratch/dsh-learn-roadmap/issues/54-safe-storage.md) | Нет: закладывает своё хранилище и проверку записей | — |
| [55](../../.scratch/dsh-learn-roadmap/issues/55-cloud-processing.md) | `learn_material_write:check-unknown`, `learn_material_decide:processor`, `learn_work_start:unknown-parts` | `learn_profile_read:processors`, `learn_preview:processing`, `learn_preview:knowledge-base`, `learn_stop:processing-rest`, `learn_stop:processor-consent`, `learn_work_start:processing`, `learn_work_start:knowledge-base` |
| [56](../../.scratch/dsh-learn-roadmap/issues/56-closed-container.md) | Нет: вызовы [сервера выполнения](exercises.md#сервер-выполнения) `getStatus`, `putChange`, `getChange`, `stopChange` внутренние | — |
| [57](../../.scratch/dsh-learn-roadmap/issues/57-trial-run.md) | `startTrialRun`, `getTrialRun` | `watchChanges`, `getStep`, `saveDraft`, `resetDraft` |
| [58](../../.scratch/dsh-learn-roadmap/issues/58-formulas-random-values.md) | — | `getStep`, `saveDraft`, `resetDraft`, `submitAnswer`, `listAttempts`, `learn_module_write:step`, `learn_module_write:check` |
| [59](../../.scratch/dsh-learn-roadmap/issues/59-recipient-onboarding.md) | `learn_course_write:recipient-answers`, `learn_material_write:provide-source` | `learn_course_read:course`, `learn_course_read:diagnostic`, `learn_material_read:list`, `learn_course_write:update`, `learn_course_write:recipient-questions`, `learn_learner_write:facts`, `learn_rules_propose`, `learn_proposal_confirm` |
| [60](../../.scratch/dsh-learn-roadmap/issues/60-write-and-recover.md) | Нет: закладывает файлы курса, очередь изменений и восстановление | — |

## Расхождения и пробелы

| Что | Как решено здесь | Кому решать |
| --- | --- | --- |
| Исправление проверки запускает на новой проверке все прежние попытки с кодом, REGR-11, REGR-21. Двадцать попыток на TypeScript — это 3–6 минут | Долгая операция `attempt-recheck` с ходом и остановкой: общая запись Задачи 47, `learn_course_read:operations` и `learn_stop:operation`. Отдельной операции запуска нет, её начинает `learn_regrade_propose:check`. Остановка ничего не меняет | Задача 34 измеряет длительность на трёх языках |
| ТП, §4.1 называет загрузку материалов среди задач HTTP. Правила оставляют материалы агенту в чате, COURSE-47, LIB-06 | Своего маршрута нет: загрузку делает маршрут вложений DSH, большой файл передаётся путём, [файлы и адреса](tools.md#файлы-и-адреса-от-агента) | Проверить в Задаче 01, как инструмент получает вложение беседы |
| ENV-24 разрешает одно изменение среды сразу, а среду и языки ведут разные Задачи | Один инструмент `learn_environment_change`. `install` и `remove` у Задачи 31, `restore` у Задачи 33, `update` и варианты языков у Задачи 35 | — |
| Задача 29 описывает доработку | Своей операции нет, хватает `saveDraft` и `submitAnswer` | — |
| Группировка в двадцать инструментов уменьшает их число, но не размер описаний | Видимость [по стадиям](tools.md#размер-и-видимость): в обычной беседе видно одно чтение. На работающем DSH не испытано | Задача 01 проверяет видимость, Задача 13 измеряет размер в беседе |
| Кто выполняет подготовку модуля: беседа, где ученик попросил, или отдельная | Одна беседа и подчинённые ей агенты, [исполнитель](tools.md#кто-выполняет-подготовку). Начинает та, где попросили | Задачи 01 и 17: запуск модели сервером не проверен |
| Как плагин узнаёт содержание ссылки: сервер читает сам или инструменты DSH | Загружает сам, [порядок](creation-materials.md#страница-по-ссылке): веб-служба DSH обрезает страницу и не отдаёт двоичные данные | Задача 04 назначает пределы загрузки |
| [Программная практика](../business-logic/code-practice.md#действия) отклоняет запуск, пока «идёт запуск или проверка», а в её крайних случаях две панели запускают и отправляют независимо | Проверка пробному запуску не мешает, второй запуск того же шага ждёт первого | Уточнить строку действия в правилах |
| [Передача курса](../business-logic/course-sharing.md#16-операции) обещает на повтор удаления пакета «прежний результат», но запись о пакете уже стёрта, EXP-46 | Ответ — «пакет не найден», как у удалённого курса, COURSE-98 | Уточнить строку действия в правилах |
