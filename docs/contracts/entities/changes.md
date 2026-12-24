# Изменения, подтверждения и операции

Предложения, ответы ученика, история курса, долгие операции, очередь и проверки перед публикацией. Задачи 13, 16–19, 30, 47.

Как читать определения — в [указателе](../entities.md#как-читать). Идентификаторы и простые форматы — в [общих значениях](common.md#простые-значения).

Типы из других файлов:

- [common.md](common.md): [CheckKind](common.md#checkkind), [ConfirmationResult](common.md#confirmationresult), [Consequences](common.md#consequences), [CostEstimate](common.md#costestimate), [CourseDescription](common.md#coursedescription), [CourseRules](common.md#courserules), [ExerciseChangeKind](common.md#exercisechangekind), [ExerciseType](common.md#exercisetype), [GapChoice](common.md#gapchoice), [MaterialVersionRef](common.md#materialversionref), [OperationAction](common.md#operationaction), [OperationCloseReason](common.md#operationclosereason), [OperationExecutor](common.md#operationexecutor), [OperationFailureReason](common.md#operationfailurereason), [OperationKind](common.md#operationkind), [OperationState](common.md#operationstate), [OperationStopReason](common.md#operationstopreason), [PreconditionCode](common.md#preconditioncode), [PreparationPurpose](common.md#preparationpurpose), [ProcessingKind](common.md#processingkind), [ProposalCloseReason](common.md#proposalclosereason), [ProposalPartKind](common.md#proposalpartkind), [ProposalState](common.md#proposalstate), [QueueRemovalReason](common.md#queueremovalreason), [StepKind](common.md#stepkind), [StoredText](common.md#storedtext)
- [course.md](course.md): [ComposedStep](course.md#composedstep), [CompositionPointer](course.md#compositionpointer), [ContentOriginNote](course.md#contentoriginnote), [ConversationView](course.md#conversationview), [CoursePreferences](course.md#coursepreferences), [PackageIdentity](course.md#packageidentity), [StepVideo](course.md#stepvideo), [StoredContentBlock](course.md#storedcontentblock), [WorkloadRange](course.md#workloadrange)
- [materials.md](materials.md): [GapRef](materials.md#gapref), [ProcessingEnvironmentChange](materials.md#processingenvironmentchange), [ProcessingEnvironmentView](materials.md#processingenvironmentview), [ProcessingPartView](materials.md#processingpartview), [ProcessorAssignment](materials.md#processorassignment), [SearchModel](materials.md#searchmodel)
- [practice.md](practice.md): [CheckResult](practice.md#checkresult), [EnvironmentChange](practice.md#environmentchange), [ExerciseSpec](practice.md#exercisespec), [PracticeView](practice.md#practiceview), [StoredCheckResult](practice.md#storedcheckresult)
- [server-only.md](server-only.md): [ExerciseCheckContent](server-only.md#exercisecheckcontent)
- [sharing.md](sharing.md): [ExportedPackageView](sharing.md#exportedpackageview)

## Предложения, подтверждения и изменения

### ProposalRecord

Предложение изменения. Содержание неизменно, правка создаёт новое.

```ts
interface ProposalRecord {
  proposalId: ProposalId
  courseId: CourseId
  parts: ProposalPart[]
  reason: string
  comparison: StoredText
  consequences: Consequences | null
  basis: ProposalBasis
  shownAt: Timestamp
  closure: ProposalClosure | null
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `proposalId` | `ProposalId` | да | хранится | неизменно | агент | Идентификатор |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `parts` | `ProposalPart[]` | да | хранится | неизменно | агент | Предметы, не меньше одного и не больше одной части каждого вида. На каждую часть ученик отвечает отдельно, ADAPT-37 |
| `reason` | `string` | да | хранится | неизменно | агент | Почему предложено |
| `comparison` | `StoredText` | да | хранится | неизменно | агент | Что меняется, Markdown |
| `consequences` | `Consequences \| null` | да или `null` | хранится | неизменно | агент | Последствия. `null` у первого плана |
| `basis` | `ProposalBasis` | да | хранится | неизменно | агент | Основание, COURSE-50 |
| `shownAt` | `Timestamp` | да | хранится | неизменно | агент | Когда показано |
| `closure` | `ProposalClosure \| null` | да или `null` | хранится | пишется один раз | агент | Отказ или закрытие. Состояние предложения [вычисляется](common.md#proposalstate) |

### ProposalPart

Предмет предложения. Поле `kind` — [ProposalPartKind](common.md#proposalpartkind), оно же имя части в ответе ученика. У новой версии источника вопрос один: версия плана входит в ту же часть, MAT-123, а у записанного источника её нет, MAT-124.

```ts
type ProposalPart =
  | { kind: 'plan'; planVersion: number }
  | { kind: 'content'; compositions: CompositionPointer[]; removedModuleIds: ModuleId[]; exerciseChanges: ExerciseChange[] }
  | { kind: 'rules'; rules: CourseRules }
  | { kind: 'check'; corrections: CheckCorrection[]; compositions: CompositionPointer[] }
  | { kind: 'regrade'; items: RegradeItem[] }
  | { kind: 'material-version'; version: MaterialVersionRef; planVersion: number | null }
```

### CheckCorrection

Исправленная проверка одного задания, REGR-17.

```ts
interface CheckCorrection {
  stepId: StepId // Шаг
  stepVersion: number // Версия задания, она не меняется
  checkVersion: number // Новая версия проверки
}
```

### ExerciseChange

Вид изменения одного задания, ADAPT-22, ADAPT-23.

```ts
interface ExerciseChange {
  stepId: StepId // Шаг
  changeKind: ExerciseChangeKind // Вид изменения
  description: string // Что изменено
}
```

### RegradeItem

Новый результат одной попытки, REGR-07.

```ts
interface RegradeItem {
  submissionId: SubmissionId // Попытка
  result: StoredCheckResult // Исправленный результат
  reason: string // Причина
}
```

### ProposalBasis

На чём построено предложение, COURSE-50. При подтверждении последствия всегда вычисляются заново и сравниваются с показанными. Сравниваются изменения между «до» и «после», а не сами показатели: новый результат в другом задании вопроса не повторяет, если предложение меняет то же самое. Два последних поля нужны, чтобы назвать причину расхождения.

```ts
interface ProposalBasis {
  changeNumber: ChangeNumber // Номер изменения курса. Вырос — предложение закрывается
  gradedCount: number // Сколько отправок курса имели результат. Растёт в порядке появления результатов, а не приёма
  lastStudiedAt: Timestamp | null // Последняя отметка
}
```

### ProposalClosure

Отказ или закрытие.

```ts
interface ProposalClosure {
  kind: 'declined' | 'closed' // Что произошло
  reason: ProposalCloseReason | null // Причина закрытия
  replacedBy: ProposalId | null // Более новое предложение
  at: Timestamp // Когда
}
```

### ConfirmationRecord

Ответ человека на показанное, [подтверждения](../conventions.md#подтверждения).

```ts
interface ConfirmationRecord {
  confirmationId: ConfirmationId
  courseId: CourseId | null
  subject: ConfirmationSubject
  shown: string
  answers: ConfirmationAnswer[]
  sessionId: SessionId
  callId: string
  answeredAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `confirmationId` | `ConfirmationId` | да | хранится | неизменно | агент | Идентификатор |
| `courseId` | `CourseId \| null` | да или `null` | хранится | неизменно | агент | Курс. `null` у среды, согласий и установки |
| `subject` | `ConfirmationSubject` | да | хранится | неизменно | агент | К чему относится |
| `shown` | `string` | да | хранится | неизменно | агент | Что показано, составил сервер, AGENT-24 |
| `answers` | `ConfirmationAnswer[]` | да | хранится | неизменно | агент | Ответ по каждой части |
| `sessionId` | `SessionId` | да | хранится | неизменно | агент | Беседа |
| `callId` | `string` | да | хранится | неизменно | только сервер | Вызов инструмента, который задал вопрос. По нему ответ применяется один раз |
| `answeredAt` | `Timestamp` | да | хранится | неизменно | агент | Когда получен ответ |

### ConfirmationSubject

Предмет подтверждения. `sessionIds` в `delete-course` — беседы, предложенные на выбор. Выбранные лежат в [ответе](#confirmationanswer). `exampleFindingIds` — находки, которые ученик назвал примерами, а не секретами.

`operationId` выдаётся до вопроса. Операция с ним появляется только после согласия. При отказе идентификатор ни на что не указывает, и запись остаётся ответом ученика без операции. Исключения — `discard-preparation`, `discard-installation` и `repeat-unknown-parts`: там операция уже есть.

```ts
type ConfirmationSubject =
  | { kind: 'proposal'; proposalId: ProposalId }
  | { kind: 'gap-decision'; courseId: CourseId; gaps: GapRef[] }
  | { kind: 'processor-consent'; processingKind: ProcessingKind; processorId: ProcessorId }
  | { kind: 'processing'; operationId: OperationId }
  | { kind: 'knowledge-base'; operationId: OperationId }
  | { kind: 'repeat-unknown-parts'; operationId: OperationId; partIds: string[] }
  | { kind: 'discard-preparation'; operationId: OperationId; restart: boolean }
  | { kind: 'erase-material-version'; version: MaterialVersionRef }
  | { kind: 'delete-course'; changeNumber: ChangeNumber; sessionIds: SessionId[] }
  | { kind: 'course-export'; operationId: OperationId; exampleFindingIds: string[] }
  | { kind: 'delete-package'; packageId: PackageId }
  | { kind: 'package-install'; operationId: OperationId }
  | { kind: 'discard-installation'; operationId: OperationId }
  | { kind: 'environment-change'; change: EnvironmentChange }
  | { kind: 'processing-environment-change'; change: ProcessingEnvironmentChange }
```

### ConfirmationAnswer

Один ответ. Пропуск и свой текст записи не создают, AGENT-25.

```ts
type ConfirmationAnswer =
  | { kind: 'decision'; part: ProposalPartKind | 'main'; approved: boolean } // Да или нет. main — предмет без частей
  | { kind: 'gap-choice'; choice: GapChoice } // Продолжить, заменить или отложить, MAT-59
  | { kind: 'sessions'; sessionIds: SessionId[] } // Беседы, которые ученик выбрал удалить, COURSE-70
```

- На каждую часть предложения — ровно один ответ `decision`, на `gap-decision` — один `gap-choice`, на остальные предметы — один `decision` с `part: 'main'`.
- `sessions` есть только у `delete-course` рядом с `decision`. Выбранные беседы — подмножество предложенных, пустой список значит «оставить все».

### CourseChangeRecord

История курса. Действует, если номер не больше номера в записи курса, COURSE-91.

```ts
interface CourseChangeRecord {
  courseId: CourseId
  changeNumber: ChangeNumber
  planVersion: number | null
  compositions: CompositionPointer[]
  removedModuleIds: ModuleId[]
  rulesBefore: CourseRules | null
  rulesAfter: CourseRules | null
  regradedSubmissionIds: SubmissionId[]
  acceptedMaterials: MaterialVersionRef[]
  infoChanges: CourseInfoChange[]
  basis: ChangeBasis
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `changeNumber` | `ChangeNumber` | да | хранится | неизменно | агент | Номер, целое от 1 |
| `planVersion` | `number \| null` | да или `null` | хранится | неизменно | агент | Новая версия плана |
| `compositions` | `CompositionPointer[]` | да | хранится | неизменно | агент | Новые составы |
| `removedModuleIds` | `ModuleId[]` | да | хранится | неизменно | агент | Убранные модули |
| `rulesBefore` | `CourseRules \| null` | да или `null` | хранится | неизменно | агент | Правила до |
| `rulesAfter` | `CourseRules \| null` | да или `null` | хранится | неизменно | агент | Правила после |
| `regradedSubmissionIds` | `SubmissionId[]` | да | хранится | неизменно | агент | Пересмотренные попытки |
| `acceptedMaterials` | `MaterialVersionRef[]` | да | хранится | неизменно | агент | Версии источников, принятые вне набора плана, MAT-124 |
| `infoChanges` | `CourseInfoChange[]` | да | хранится | неизменно | агент | Новые сведения о курсе, не больше одного на поле |
| `basis` | `ChangeBasis` | да | хранится | неизменно | агент | Основание |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Время |

### CourseInfoChange

Новое значение одного сведения о курсе, COURSE-49.

```ts
type CourseInfoChange =
  | { field: 'title'; value: string }
  | { field: 'short-description'; value: string | null }
  | { field: 'description'; value: CourseDescription | null }
  | { field: 'icon'; value: FileId | null }
  | { field: 'preferences'; value: CoursePreferences }
```

Прежнее значение — в предыдущем изменении этого поля, а до него — в текстах первого утверждённого плана.

### ChangeBasis

Основание изменения.

```ts
type ChangeBasis =
  | { kind: 'confirmation'; confirmationId: ConfirmationId; proposalId: ProposalId }
  | { kind: 'preparation-request'; operationId: OperationId }
  | { kind: 'direct-request'; sessionId: SessionId }
  | { kind: 'package-install'; operationId: OperationId }
```

## Операции и проверки

### OperationRecord

Долгая операция, [правила OP](../../business-logic/plan-and-modules.md#правила-op).

```ts
interface OperationRecord {
  operationId: OperationId
  kind: OperationKind
  courseId: CourseId
  subject: OperationSubject
  starts: OperationRequest[]
  state: OperationState
  stopReason: OperationStopReason | null
  failure: OperationFailure | null
  executorSessionId: SessionId | null
  lessons: LessonPart[]
  processingCounts: PartCounts | null
  repairs: RepairCount[]
  actualCost: CostEstimate
  outcome: OperationOutcome | null
  closure: OperationClosure | null
  createdAt: Timestamp
  updatedAt: Timestamp
  finishedAt: Timestamp | null
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `operationId` | `OperationId` | да | хранится | неизменно | агент | Один на запуск |
| `kind` | `OperationKind` | да | хранится | неизменно | агент | Вид |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс. У установки — будущий курс, выданный до начала, IMP-27 |
| `subject` | `OperationSubject` | да | хранится | неизменно | агент | Предмет и согласованный объём |
| `starts` | `OperationRequest[]` | да | хранится | только дополняется | агент | Просьба и показ каждого запуска по порядку: первый — начало, следующие — продолжения и запуск из очереди, MOD-05. Не меньше одной. `previewId` не повторяется: по нему узнаётся повтор любого запуска, а не только последнего |
| `state` | `OperationState` | да | хранится | меняется | панель, агент | Состояние |
| `stopReason` | `OperationStopReason \| null` | да или `null` | хранится | меняется | агент | Почему остановлена |
| `failure` | `OperationFailure \| null` | да или `null` | хранится | меняется | агент | Почему ошибка |
| `executorSessionId` | `SessionId \| null` | да или `null` | хранится | меняется | только сервер | Беседа, агент которой ведёт подготовку. `null` у остальных видов и когда подготовка не в работе |
| `lessons` | `LessonPart[]` | да | хранится | меняется | агент | Уроки подготовки. У остальных видов пусто |
| `processingCounts` | `PartCounts \| null` | да или `null` | хранится | меняется | агент | Счёт частей обработки или построения базы знаний, у перепроверки — попыток. Сами части — в [ProcessingPartRecord](materials.md#processingpartrecord), при запуске счёт вычисляется по ним заново. `null` у остальных видов |
| `outcome` | `OperationOutcome \| null` | да или `null` | хранится | пишется один раз | агент | Что получилось. Появляется вместе с `done` |
| `repairs` | `RepairCount[]` | да | хранится | меняется | агент | Циклы исправления заданий, MOD-29 |
| `actualCost` | `CostEstimate` | да | хранится | меняется | агент | Фактические затраты или «неизвестны». У обработки и базы знаний — сумма по частям, при запуске вычисляется заново вместе со счётом |
| `closure` | `OperationClosure \| null` | да или `null` | хранится | пишется один раз | агент | Закрыта, OP-29 |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Начало |
| `updatedAt` | `Timestamp` | да | хранится | меняется | агент | Последнее изменение |
| `finishedAt` | `Timestamp \| null` | да или `null` | хранится | пишется один раз | агент | Время перехода в `done`. У остановленной операции и у ошибки `null`: их можно продолжить |

### Собранная замена

Подготовка готового модуля в состоянии `done`, состав которой ещё не вступил в силу, а сама операция не закрыта. У модуля не больше одной, COURSE-85.

- Её видно в `AgentCourseView.operations`, пока она не применена и не закрыта. Она [хранится до решения ученика](persistence.md#что-живёт-до-решения-ученика): перезапуск, изменение курса в другом месте и отказ её не убирают. Уроки и черновики отдаёт `learn_course_read:operations` с `operationId`.
- Снова предложить её можно двумя способами. Предложение с `canShowAgain: true` повторяет `learn_proposal_confirm`. После отказа, новой версии плана или смены действующего состава агент вызывает `learn_content_propose:edit` с её `draftId`. Новый состав называет ту же операцию. Пройденные проверки второй раз не оплачиваются, само исправление стоит как обычная правка.
- Пока она ждёт решения, правка, перенос и исправление проверки этого модуля без её черновиков отклоняются с условием `replacement-awaiting-decision`. Ученик решает: принять её, отказаться, начать заново или внести правку в неё.
- Убирают её `learn_work_start:restart-preparation` и `learn_discard:preparation`, оба спрашивают. Удаление модуля из плана закрывает её вместе с ним, вопрос называет эту потерю.

### OperationSubject

Предмет операции по виду. Известен до начала и не меняется.

```ts
type OperationSubject =
  | { kind: 'material-processing'; materials: MaterialVersionRef[]; processors: ProcessorAssignment[]; scope: string }
  | { kind: 'module-preparation'; moduleId: ModuleId; purpose: PreparationPurpose }
  | { kind: 'knowledge-base'; model: SearchModel; materials: MaterialVersionRef[]; scope: string }
  | { kind: 'attempt-recheck'; stepId: StepId; stepVersion: number; draftId: StepDraftId }
  | { kind: 'course-export'; changeNumber: ChangeNumber; basisChecksum: Checksum }
  | { kind: 'package-install'; package: PackageIdentity; title: string }
```

`basisChecksum` — сумма номера изменения, решений о передаче всех источников и вопросов получателю. Другая сумма значит, что экспорт строится заново, EXP-26.

`attempt-recheck` — прежние попытки с кодом или SQL запущены на исправленной проверке. Выполняет сервер по вызову [`learn_regrade_propose:check`](../exercises.md#learn_regrade_proposecheck). `draftId` — черновик с исправленной проверкой. Показа и просьбы подготовить нет: в `starts` пусты `previewId`, `planVersion` и `shown`, оценка — ноль, работа местная. Название операции — урок и номер шага, счёт частей — попытки. Прямо перед записью предложения сервер снова проверяет условия: действующий шаг прежний, собранная замена модуля не ждёт решения, черновик цел. Условие не выполнено — операция получает `failed` с причиной `conditions-changed`, предложения нет.

### OperationOutcome

Итог готовой операции. Номера и идентификаторы здесь известны только в конце.

```ts
type OperationOutcome =
  | { kind: 'material-processing'; results: ProcessingOutcome[] }
  | { kind: 'module-preparation'; compositionNumber: number }
  | { kind: 'knowledge-base' }
  | { kind: 'attempt-recheck'; proposalId: ProposalId }
  | { kind: 'course-export'; packageId: PackageId; packageVersion: number }
  | { kind: 'package-install' }
```

### ProcessingOutcome

Результат, который опубликовала обработка.

```ts
interface ProcessingOutcome {
  version: MaterialVersionRef // Версия материала
  resultNumber: number // Номер результата
}
```

### OperationRequest

Просьба и показ.

```ts
interface OperationRequest {
  sessionId: SessionId // Беседа
  requestedAt: Timestamp // Когда попросил ученик. У базы знаний, которую сервер начал сам после чтения, — когда прочитан материал, KB-02
  previewId: PreviewId | null // Показ, с которым операция запущена. По нему повтор запуска узнаётся и после перезапуска
  planVersion: number | null // У подготовки — версия плана, по которой она идёт с этого запуска. У остальных видов null
  shown: string // Показанный объём, составил сервер
  estimate: CostEstimate // Показанная оценка
}
```

### OperationFailure

Причина ошибки.

```ts
interface OperationFailure {
  reason: OperationFailureReason // Причина
  detail: string // Что не завершено, OP-13
  stepIds: StepId[] // Задания, которые не прошли проверку
}
```

### OperationClosure

Закрытие операции.

```ts
interface OperationClosure {
  reason: OperationCloseReason // Причина
  at: Timestamp // Когда
}
```

### RepairCount

Автоматические исправления одного задания.

```ts
interface RepairCount {
  stepId: StepId // Шаг
  cycles: number // Сколько циклов сделано, не больше allowed
  allowed: number // Сколько разрешено всего: 2 в начале, MOD-27
}
```

Каждое продолжение по просьбе ученика ставит `allowed = cycles + 2`, MOD-29. Остановка и перезапуск не меняют ни одного поля, «Начать заново» создаёт новую операцию с нулевым счётом. Следующее исправление разрешено, только пока `cycles < allowed`.

### LessonPart

Урок подготовки. Готов, если все шаги прошли проверки, OP-26.

```ts
interface LessonPart {
  kind: 'lesson' // Вид части
  partId: string // Имя части
  lessonId: LessonId // Постоянный идентификатор урока
  title: string // Название
  steps: DraftLessonStep[] // Шаги по порядку
  ready: boolean // Готов
}
```

### DraftLessonStep

Место шага в собираемом уроке. Заполнено ровно одно из двух последних полей. `learnerActions` — [связь с целью](../../business-logic/plan-and-modules.md#проверки-перед-публикацией): у каждого действия плана должен быть хотя бы один шаг. Номера в `kept` — действующие в миг записи: публикация, `edit` и `move` берут нынешние, поэтому более новая правка этого шага не отменяется.

```ts
interface DraftLessonStep {
  stepId: StepId // Постоянный идентификатор шага
  learnerActions: number[] // Каким действиям ученика из плана модуля он служит, номера от 0
  draftId: StepDraftId | null // Новое содержание
  kept: ComposedStep | null // Действующий шаг взят без изменений
}
```

### StepDraftRecord

Содержание шага до публикации. Номеров версий у него нет: их назначает публикация, поэтому брошенная подготовка номеров не занимает. Запись не правится, исправление создаёт новую.

```ts
interface StepDraftRecord {
  courseId: CourseId
  draftId: StepDraftId
  moduleId: ModuleId
  operationId: OperationId | null
  stepId: StepId
  change: ExerciseChangeKind | 'new'
  base: StepBase | null
  kind: StepKind
  blocks: StoredContentBlock[]
  video: StepVideo | null
  exercise: ExerciseSpec | null
  check: ExerciseCheckContent | null
  origin: ContentOriginNote
  checksum: Checksum
  replaces: StepDraftId | null
  editRepair: EditRepair | null
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `draftId` | `StepDraftId` | да | хранится | неизменно | агент | Идентификатор |
| `moduleId` | `ModuleId` | да | хранится | неизменно | агент | Модуль |
| `operationId` | `OperationId \| null` | да или `null` | хранится | неизменно | агент | Подготовка. `null` у правки готового содержания без операции |
| `stepId` | `StepId` | да | хранится | неизменно | агент | Шаг. Новому шагу идентификатор выдан сразу |
| `change` | `ExerciseChangeKind \| 'new'` | да | хранится | неизменно | агент | Какой номер вырастет при публикации. `new` — шага ещё не было |
| `base` | `StepBase \| null` | да или `null` | хранится | неизменно | агент | С какого действующего содержания сделан черновик. `null` у `new` |
| `kind` | `StepKind` | да | хранится | неизменно | агент | Вид шага |
| `blocks` | `StoredContentBlock[]` | да | хранится | неизменно | агент | Материал шага или условие |
| `video` | `StepVideo \| null` | да или `null` | хранится | неизменно | агент | Видео |
| `exercise` | `ExerciseSpec \| null` | да или `null` | хранится | неизменно | агент | Открытая часть задания |
| `check` | `ExerciseCheckContent \| null` | да или `null` | хранится | неизменно | только сервер | Ключ, тесты, указания и разбор. `null` у теории |
| `origin` | `ContentOriginNote` | да | хранится | неизменно | агент | Происхождение |
| `checksum` | `Checksum` | да | хранится | неизменно | только сервер | Сумма содержания. По ней отчёт проверки относится к этому черновику |
| `replaces` | `StepDraftId \| null` | да или `null` | хранится | неизменно | только сервер | Какой черновик исправлен |
| `editRepair` | `EditRepair \| null` | да или `null` | хранится | неизменно | только сервер | Счёт исправлений у правки без операции. `null` у подготовки: её счёт хранит операция |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Когда записан |

### StepBase

Номера действующего шага в миг, когда записан черновик, VER-01–VER-05.

```ts
interface StepBase {
  stepVersion: number // Версия шага
  presentationRevision: number // Правка оформления
  checkVersion: number | null // Версия проверки. null у теории
}
```

Черновик применим, только пока все три номера действуют, COURSE-100. Иначе шаг за это время исправили в другом месте, и новый состав молча отменил бы исправление: публикация, `edit` и `learn_regrade_propose:check` отвечают условием `step-changed`. Агент читает действующий шаг и записывает новый черновик с тем же `stepId`. Прежний до этого цел.

### EditRepair

Счёт автоматических исправлений задания при небольшой правке, MOD-27.

```ts
interface EditRepair {
  cycles: number // Сколько исправлений после непройденной проверки уже сделано, от 0 до 2
  requestMessageId: string // Сообщение владельца, открывшее ход, в котором записан черновик
}
```

Черновик, который исправляет непрошедший проверку, получает `cycles` прежнего плюс 1. Третье исправление в том же ходе не принимается. Новое сообщение ученика — это просьба продолжить, MOD-29: счёт снова 0.

### PreparationQueueRecord

Очередь подготовки курса, OP-27, вопрос 29.

```ts
interface PreparationQueueRecord {
  courseId: CourseId
  items: QueueItem[]
  removed: RemovedQueueItem[]
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс, он же ключ |
| `items` | `QueueItem[]` | да | хранится | меняется | агент | Ждущие модули по порядку |
| `removed` | `RemovedQueueItem[]` | да | хранится | меняется | агент | Модули, снятые в последний раз. Следующая постановка в очередь очищает список |

### QueueItem

Место в очереди.

```ts
interface QueueItem {
  moduleId: ModuleId // Модуль
  action: 'prepare' | 'resume' | 'restart' | 'replace' // Что будет запущено
  operationId: OperationId | null // Продолжаемая операция
  request: OperationRequest // Просьба и показ
}
```

### RemovedQueueItem

Снятое место.

```ts
interface RemovedQueueItem {
  moduleId: ModuleId // Модуль
  reason: QueueRemovalReason // Причина
  at: Timestamp // Когда
}
```

### CheckReportRecord

Отчёт проверки перед публикацией. Это не попытка, MOD-30.

```ts
interface CheckReportRecord {
  checkReportId: CheckReportId
  courseId: CourseId
  operationId: OperationId | null
  moduleId: ModuleId
  stepId: StepId | null
  draftId: StepDraftId | null
  items: CheckItem[]
  versions: CheckedVersions
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `checkReportId` | `CheckReportId` | да | хранится | неизменно | агент | Идентификатор |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `operationId` | `OperationId \| null` | да или `null` | хранится | неизменно | агент | Подготовка. `null` у небольшой правки |
| `moduleId` | `ModuleId` | да | хранится | неизменно | агент | Модуль |
| `stepId` | `StepId \| null` | да или `null` | хранится | неизменно | агент | Шаг. `null` — проверен модуль целиком |
| `draftId` | `StepDraftId \| null` | да или `null` | хранится | неизменно | агент | Проверенный черновик шага. `null` — проверен модуль целиком |
| `items` | `CheckItem[]` | да | хранится | неизменно | агент | Проверки |
| `versions` | `CheckedVersions` | да | хранится | неизменно | агент | Что именно проверено, [когда отчёт годится](#checkedversions) |
| `createdAt` | `Timestamp` | да | хранится | неизменно | агент | Когда |

### CheckItem

Одна проверка.

```ts
interface CheckItem {
  kind: CheckKind // Вид
  passed: boolean // Пройдена
  reason: string | null // Почему не пройдена
}
```

### CheckedVersions

Проверенные версии. Отчёт годится, пока верно всё:

- сумма содержания черновика та же, а у взятого шага те же номера версий;
- версии материалов, которые называет сам шаг, те же;
- профили языков шага те же;
- у проверок модуля `plan-frame` и `goal-coverage` ещё и [рамки модуля](../../business-logic/plan-and-modules.md#подготовка-и-публикация-модуля), MOD-43, те же, что в `planVersion`.

Сам номер версии плана не сравнивается. Новое название, вес, место модуля и изменение другого модуля номер увеличивают, но проверенного содержания не касаются: второй раз за проверку не платят. OP-24, предложение.

```ts
interface CheckedVersions {
  planVersion: number // Версия плана в миг проверки. По ней находятся рамки модуля
  steps: DraftLessonStep[] // Шаги: черновики и взятые без изменений
  materials: MaterialVersionRef[] // Материалы
  languageProfileIds: LanguageProfileId[] // Профили языков
}
```

## Агент: предложения и подтверждения

### ProposalView

Предложение с последствиями.

```ts
interface ProposalView {
  proposalId: ProposalId // Идентификатор
  courseId: CourseId // Курс
  state: ProposalState // = Состояние
  parts: ProposalPartView[] // Предметы
  reason: string // Почему предложено
  comparison: string // Что меняется, полный текст
  consequences: Consequences | null // = Последствия, пересчитанные при чтении
  failedChecks: FailedCheck[] // = Что сейчас мешает применить
  shownAt: Timestamp // Когда показано
  closeReason: ProposalCloseReason | null // Почему закрыто
  replacedBy: ProposalId | null // Более новое предложение
  canShowAgain: boolean // = Предложение устарело, но собранный состав ещё годится, правило ниже
}
```

**Собранный состав переживает другие изменения**, COURSE-84, COURSE-85. Предложение с частью `content` или `check` закрывается, как только вырос номер изменения курса, но состав, на который потрачены время и деньги, не пропадает. `canShowAgain` равно `true`, если верно всё:

- предложение закрыто только с причиной `outdated`, ученик от него не отказывался, более нового предложения о том же нет. После отказа состав предлагают через `edit`, [собранная замена](#собранная-замена);
- после его основания не менялись ни действующий состав этих модулей, ни их рамки в плане, MOD-43, ни проверки исправленных заданий;
- другие части предложения ещё можно применить: версия плана, от которой построена часть `plan`, та же.

Такое предложение остаётся в `AgentCourseView.proposals`. `learn_proposal_confirm` вопроса о нём не задаёт: сервер пишет новое предложение с теми же частями, новым основанием и последствиями и возвращает его в `proposal` с итогом `course-changed`. Агент показывает его и подтверждает уже новое. Содержание заново не готовится. Имя и способ — предложение.

### ProposalPartView

Предмет предложения для агента. Отличается от [ProposalPart](#proposalpart) только пересмотром: результаты показаны представлением.

```ts
type ProposalPartView =
  | { kind: 'plan'; planVersion: number }
  | { kind: 'content'; compositions: CompositionPointer[]; removedModuleIds: ModuleId[]; exerciseChanges: ExerciseChange[] }
  | { kind: 'rules'; rules: CourseRules }
  | { kind: 'check'; corrections: CheckCorrection[]; compositions: CompositionPointer[] }
  | { kind: 'regrade'; items: RegradeItemView[] }
  | { kind: 'material-version'; version: MaterialVersionRef; planVersion: number | null }
```

### RegradeItemView

Попытка до и после пересмотра, REGR-07.

```ts
interface RegradeItemView {
  submissionId: SubmissionId // Попытка
  before: CheckResult // = Действующий результат
  after: CheckResult // Исправленный результат
  reason: string // Причина
}
```

### ConfirmationOutcome

Чем закончился вопрос ученику. Отказ и пропуск — не ошибка.

```ts
interface ConfirmationOutcome {
  result: ConfirmationResult // = Итог
  confirmationId: ConfirmationId | null // Сохранённый ответ. null, если вопрос не понадобился или ответа нет
  changeNumber: ChangeNumber | null // Новый номер изменения, если оно применено
  approvedParts: (ProposalPartKind | 'main')[] // Подтверждённые части, REGR-17
  proposal: ProposalView | null // = Предложение после ответа
  operation: OperationView | null // = Запущенная операция, а если новой нет — закрытая. Исполнитель запущенной подготовки — эта беседа
  queue: QueueView | null // = Очередь, если ответ её изменил
  practice: PracticeView | null // = Состояние практики после изменения среды выполнения
  processingEnvironment: ProcessingEnvironmentView | null // = Состояние среды обработки после её изменения
  gapChoice: GapChoice | null // Что ученик выбрал о непрочитанных частях
  learnerText: string | null // Свой текст ученика вместо варианта. Это данные, а не согласие
  failedSessions: FailedSession[] // = Выбранные беседы, которые не удалось убрать при удалении курса, COURSE-97
}
```

### FailedSession

Беседа, которая осталась после удаления курса, COURSE-97.

```ts
interface FailedSession {
  sessionId: SessionId // Беседа
  title: string // Её название
  reason: string // = Почему осталась, словами
}
```

### FailedCheck

Невыполненное условие. Сервер возвращает все сразу.

```ts
interface FailedCheck {
  code: PreconditionCode // = Условие
  detail: string // = Пояснение на английском для агента
  moduleIds: ModuleId[] // = К каким модулям относится
  stepIds: StepId[] // = К каким шагам относится
}
```

## Агент: операции и подготовка

### OperationSummary

Операция в списках: без частей и предмета.

```ts
interface OperationSummary {
  operationId: OperationId // Идентификатор
  kind: OperationKind // Вид
  courseId: CourseId // Курс
  title: string // = Название модуля, материалов или пакета
  state: OperationState // Состояние
  stopReason: OperationStopReason | null // Почему остановлена
  failureReason: OperationFailureReason | null // Почему ошибка
  closeReason: OperationCloseReason | null // Почему закрыта
  partCounts: PartCounts // = Факт вида «готово 2 из 4», OP-07
  executor: OperationExecutor // = Кто выполняет
  allowedActions: OperationAction[] // = Что можно сделать сейчас
  updatedAt: Timestamp // Последнее изменение
}
```

### OperationView

Одна названная операция целиком.

```ts
interface OperationView {
  operationId: OperationId // Идентификатор
  kind: OperationKind // Вид
  courseId: CourseId // Курс
  subject: OperationSubject // Предмет и объём
  title: string // = Название модуля, материалов или пакета
  state: OperationState // Состояние
  stopReason: OperationStopReason | null // Почему остановлена
  failure: OperationFailure | null // Почему ошибка
  closeReason: OperationCloseReason | null // Почему закрыта
  partCounts: PartCounts // = Факт вида «готово 2 из 4», OP-07
  parts: OperationPart[] // = Уроки и черновики подготовки или незаконченные части обработки и базы знаний
  executor: OperationExecutor // = Кто выполняет
  actualCost: CostEstimate // Фактические затраты
  outcome: OperationOutcome | null // Что получилось
  exportedPackage: ExportedPackageView | null // = Готовый пакет, если это законченный экспорт и файл не удалён
  allowedActions: OperationAction[] // = Что можно сделать сейчас
  createdAt: Timestamp // Начало
  updatedAt: Timestamp // Последнее изменение
}
```

### OperationPart

Часть операции для агента. Прочитанные части обработки не перечисляются, их число — в `partCounts`.

```ts
type OperationPart =
  | LessonPart
  | DraftPart
  | ProcessingPartView
```

### DraftPart

Последний черновик одного шага подготовки, стоит он в уроке или ещё нет. По этим частям подготовку продолжают после перезапуска и в другой беседе. В счёт `partCounts` они не входят.

```ts
interface DraftPart {
  kind: 'draft' // Вид части
  partId: string // Имя части
  draft: StepDraftView // = Черновик и его отчёты
}
```

### PartCounts

Счёт частей. Процент не показывается, OP-06. У подготовки вычисляется по урокам, у обработки, базы знаний и перепроверки попыток хранится в операции. У экспорта и установки частей нет: везде нули и `total: null`, ход виден по состоянию.

```ts
interface PartCounts {
  ready: number // Готово
  unfinished: number // Не закончено
  outcomeUnknown: number // Исход неизвестен
  total: number | null // Всего. null — ещё неизвестно
}
```

### OperationPage

Порция операций курса. Сначала незавершённые и [собранные замены](#собранная-замена), затем новые.

```ts
interface OperationPage {
  items: OperationSummary[] // = Операции
  total: number // = Всего
  offset: number // = Начало порции
  limit: number // = Размер порции
  hasMore: boolean // = Есть ещё
  details: OperationView | null // = Одна операция целиком, если запрос её назвал
}
```

### QueueView

Очередь подготовки для агента.

```ts
interface QueueView {
  items: QueueItemView[] // = Ждущие модули по порядку
  removed: RemovedQueueItem[] // Снятые модули, которые не были запущены
}
```

### QueueItemView

Ждущий модуль.

```ts
interface QueueItemView {
  moduleId: ModuleId // Модуль
  title: string // Название
  position: number // = Место, от 1
  action: 'prepare' | 'resume' | 'restart' | 'replace' // Что будет запущено
}
```

### PreparationStartResult

Итог просьбы подготовить один или несколько модулей.

```ts
interface PreparationStartResult {
  operation: OperationView | null // = Начатая или уже идущая операция
  queue: QueueView // = Очередь после просьбы
  changedSources: MaterialVersionRef[] // = Новые версии источников этого модуля, которые нашла проверка перед началом, MAT-76. Решения о них ещё нет
}
```

### OperationEndResult

Итог остановки или сообщения об ошибке.

```ts
interface OperationEndResult {
  operation: OperationView // = Операция после действия
  queue: QueueView | null // = Очередь. null у операций без очереди
}
```

### ModuleDraftView

Собранная часть модуля до публикации.

```ts
interface ModuleDraftView {
  courseId: CourseId // Курс
  moduleId: ModuleId // Модуль
  operationId: OperationId | null // Подготовка. null — правка готового содержания без операции
  lessons: LessonPart[] // Уроки
  stepDrafts: StepDraftView[] // = Черновики шагов, последние по каждому шагу
  reports: CheckReportView[] // Отчёты проверок модуля целиком
  pointsUsed: Points // = Сумма максимумов заданий
  pointsLimit: Points // Максимум модуля
  canPublish: boolean // = Все условия публикации выполнены
  failedChecks: FailedCheck[] // = Что мешает
}
```

### StepDraftView

Черновик шага для агента. Ключа и разбора здесь нет.

```ts
interface StepDraftView {
  draftId: StepDraftId // Идентификатор
  courseId: CourseId // Курс
  moduleId: ModuleId // Модуль
  operationId: OperationId | null // Подготовка
  stepId: StepId // Шаг. Новому шагу идентификатор выдан сразу
  change: ExerciseChangeKind | 'new' // Вид изменения
  stepKind: StepKind // Вид шага
  exerciseType: ExerciseType | null // Тип задания
  maxPoints: Points | null // Балл задания
  checked: boolean // = Последний отчёт по этому черновику пройден полностью
  reports: CheckReportView[] // = Отчёты по этому черновику
  createdAt: Timestamp // Когда записан
}
```

### CheckReportView

Отчёт проверки для агента.

```ts
interface CheckReportView {
  stepId: StepId | null // Шаг. null — проверен модуль целиком
  draftId: StepDraftId | null // Проверенный черновик шага
  items: CheckItem[] // Проверки
  repairCycles: number // Сколько автоматических исправлений сделано, MOD-27
  createdAt: Timestamp // Когда
}
```

### PublishResult

Итог публикации. Замена готового содержания ждёт решения ученика.

```ts
interface PublishResult {
  operation: OperationView // Операция в состоянии done
  published: boolean // = true — модуль подготовлен, false — состав ждёт решения
  proposal: ProposalView | null // = Предложение замены
  nextOperation: OperationView | null // = Подготовка следующего модуля очереди, если она началась
  queue: QueueView // = Очередь после публикации
  changedSources: MaterialVersionRef[] // = То же для источников следующего модуля. Пусто, если он не начался
}
```

## Показы до действия

### PreparationPreview

Показ до подготовки, продолжения, повтора или замены, MOD-05, OP-30.

```ts
interface PreparationPreview {
  previewId: PreviewId // С ним запускается подготовка
  courseId: CourseId // Курс
  items: PreparationPreviewItem[] // = Модули по порядку
  estimate: CostEstimate // = Оценка затрат
  shown: string // = Текст для ученика
  failedChecks: FailedCheck[] // = Почему запуск невозможен
}
```

### PreparationPreviewItem

Один модуль показа.

```ts
interface PreparationPreviewItem {
  moduleId: ModuleId // Модуль
  title: string // Название
  action: 'prepare' | 'resume' | 'restart' | 'replace' | 'edit' // = Что будет сделано. edit — небольшая правка готового содержания, запускать её не нужно
  topics: string[] // Темы
  expectedPractice: string // Предполагаемая практика
  workload: WorkloadRange // Трудоёмкость
  unfinished: string | null // = Незавершённая часть
  queuePosition: number | null // = Место в очереди. null — начнётся сразу
}
```

### DeletionPreview

Последствия удаления курса, COURSE-60. Сервер показывает их в самом вопросе об удалении.

```ts
interface DeletionPreview {
  courseId: CourseId // Курс
  title: string // Название
  changeNumber: ChangeNumber // Основание
  removed: string[] // = Что исчезнет
  kept: string[] // = Что останется
  conversations: ConversationView[] // = Беседы на выбор, без текущей
  conversationRemoval: 'delete' | 'archive' | 'unsupported' // = Что DSH позволяет плагину, COURSE-72, вопрос 36
  operations: OperationSummary[] // = Активные операции, COURSE-69
  shown: string // = Текст для ученика
}
```
