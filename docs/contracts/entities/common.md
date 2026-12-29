# Общие значения и перечисления

Идентификаторы, форматы, все перечисления и значения, которые нужны нескольким областям.

Как читать определения — в [указателе](../entities.md#как-читать). Новое значение перечисления — изменение контракта по [правилам совместимости](../conventions.md#совместимость-и-версии).

## Простые значения

```ts
type CourseId = string
type ModuleId = string
type LessonId = string
type StepId = string
type StepDraftId = string
type SetAsideId = string
type BlockId = string
type FileId = string
type MaterialId = string
type DiagnosticId = string
type PremiseId = string
type QuestionId = string
type GapId = string
type GapDecisionId = string
type ProposalId = string
type ConfirmationId = string
type OperationId = string
type PreviewId = string
type CheckReportId = string
type SubmissionId = string
type TrialRunId = string
type AttachmentId = string
type VariantId = string
type ConsentId = string
type PackageId = string
type LanguageProfileId = string
type ProcessorId = string
type FormItemId = string
type SessionId = string
type Timestamp = string
type LanguageTag = string
type Checksum = string
type Points = number
type Percent = number
type ChangeNumber = number
```

| Тип | Формат | Кто создаёт |
| --- | --- | --- |
| Идентификаторы `…Id` | Случайный UUID в нижнем регистре, 36 знаков. Для других частей системы непрозрачен | сервер. `SubmissionId`, `TrialRunId`, `AttachmentId` создаёт панель до передачи |
| `FormItemId`, `BlockId`, `GapId` | Строка 1–64 знака, единственная внутри своей записи. `FormItemId` и `BlockId` случайны: по ним нельзя узнать ни верный ответ, ни исходный порядок | сервер |
| `LanguageProfileId` | Постоянное имя версии профиля языка, например `python-3.13-r1`. Одинаково на всех компьютерах, иначе установленное задание не найдёт свой профиль | плагин |
| `PremiseId`, `QuestionId` | Строка 1–64 знака, единственная внутри диагностики или списка вопросов | агент |
| `ProcessorId` | Постоянное имя обработчика, например `mineru`. Список открыт: по умолчанию локальные, а по просьбе ученика — MinerU Cloud, Deepgram и OpenAI Embeddings (решение владельца, 2026-12-24) | плагин |
| `SessionId` | Идентификатор беседы DSH, непрозрачен | DSH |
| `Timestamp` | ISO 8601 в UTC с миллисекундами: `2026-12-24T10:15:30.000Z` | сервер |
| `LanguageTag` | Код языка BCP 47, например `ru` | агент |
| `Checksum` | `sha256:` и 64 шестнадцатеричных знака | сервер |
| `Points` | Целое от 0, SCORE-02 | сервер, агент в плане |
| `Percent` | Целое 0–100, округлено вниз, PROG-13 | сервер |
| `ChangeNumber` | Целое от 0, только растёт | сервер |

Номера версий — целые: `planVersion`, `compositionNumber`, `stepVersion`, `checkVersion`, `materialVersion`, `resultNumber`, `attemptNumber` и `packageVersion` начинаются с 1, `presentationRevision` — с 0.

## Курс, план и содержание

### CourseState

Состояние курса, [таблица состояний](../../business-logic/course-structure.md#состояния-курса). «Нет курса» — отсутствие записи.

```ts
type CourseState =
  | 'draft' // Черновик: план не утверждён
  | 'active' // Действующий: план утверждён
  | 'deleting' // Удаляется: удаление подтверждено, очистка не закончена
```

### LibrarySection

Раздел библиотеки. Вычисляется, LIB-15, PASS-12.

```ts
type LibrarySection =
  | 'in-progress' // «Прохожу»: курс формально не пройден
  | 'completed' // «Завершены»: баллы достигли порога, при любом прогрессе
```

### PlanVersionState

Состояние версии плана. Вычисляется, [состояния плана](../../business-logic/plan-and-modules.md#состояния-плана).

```ts
type PlanVersionState =
  | 'proposed' // Предложена, решения нет
  | 'closed' // Закрыта до решения: исправлена, устарела или есть более новая
  | 'declined' // Отклонена учеником
  | 'approved' // Утверждена и действует
  | 'superseded' // Заменена более новой
```

Вычисляется сверху вниз, действует первая подходящая строка. «Изменение в силе» — запись [CourseChangeRecord](changes.md#coursechangerecord), номер которой не больше `CourseRecord.changeNumber`.

| Условие | Состояние |
| --- | --- |
| Номер равен `CourseRecord.currentPlanVersion`. Сюда входит и план установленного курса, у которого предложения нет | `approved` |
| Номер назван изменением в силе | `superseded` |
| Последнее предложение, которое называет эту версию, отклонено | `declined` |
| Последнее предложение, которое называет эту версию, показано | `proposed` |
| Последнее предложение, которое называет эту версию, закрыто | `closed` |
| Версию не называет ничто | Состояния нет: это [остаток](persistence.md#остатки-после-сбоя), он не показывается |

### CompositionState

Состояние состава модуля. Вычисляется.

```ts
type CompositionState =
  | 'awaiting-decision' // Ждёт решения: замена собрана и проверена
  | 'current' // Действующий
  | 'superseded' // Заменён
  | 'declined' // Отклонён
  | 'closed' // Закрыт: устарел до решения, COURSE-85
```

Вычисляется сверху вниз, действует первая подходящая строка.

| Условие | Состояние |
| --- | --- |
| Состав назван в `CourseRecord.currentCompositions` | `current` |
| Состав назван изменением в силе | `superseded` |
| Состав не назван ни изменением в силе, ни предложением | Состояния нет: это [остаток](persistence.md#остатки-после-сбоя), он не показывается |
| Последнее предложение, которое называет состав, отклонено | `declined` |
| Модуля нет в действующем плане; или операция, которая собрала состав, закрыта; или есть состав этого модуля с большим номером, названный предложением или изменением в силе; или рамки модуля ([MOD-43](../../business-logic/plan-and-modules.md#подготовка-и-публикация-модуля)) в действующем плане отличаются от рамок в `planVersion` состава | `closed` |
| Остальное. Предложение может быть закрыто с причиной `outdated`, потому что изменилась другая часть курса: состав ждёт нового предложения | `awaiting-decision` |

### CompositionReason

Почему появился состав.

```ts
type CompositionReason =
  | 'first-preparation' // Первая подготовка модуля
  | 'proposed-change' // Предложенное изменение готового содержания
  | 'package' // Установка пакета
```

### ModuleReadiness

Готовность модуля. Вычисляется, COURSE-24.

```ts
type ModuleReadiness =
  | 'prepared' // Подготовлен: есть действующий состав
  | 'not-prepared' // Не подготовлен
```

### ModuleCaption

Подпись модуля в панели, [таблица подписей](../../business-logic/plan-and-modules.md#готовность-и-подпись-модуля). Место и тексты — вопрос 39.

```ts
type ModuleCaption =
  | 'not-prepared' // «Не подготовлен»: операции нет, она закрыта или модуль ждёт в очереди
  | 'preparing' // «Подготовка»
  | 'preparation-stopped' // «Подготовка остановлена»
  | 'preparation-failed' // «Ошибка подготовки»
  | 'none' // Подписи нет: модуль подготовлен
```

### StepKind

Вид шага. Неизменен.

```ts
type StepKind =
  | 'text' // Текст
  | 'video' // Видео
  | 'exercise' // Задание
```

### ExerciseType

Тип задания, [сводка типов](../../business-logic/exercises.md#типы-заданий-сводка).

```ts
type ExerciseType =
  | 'single-choice' // Один вариант, CHOICE
  | 'multiple-choice' // Несколько вариантов, CHOICE
  | 'numeric' // Число, NUM
  | 'matching' // Сопоставление, MATCH
  | 'sorting' // Сортировка, SORT
  | 'table' // Таблица, TABLE
  | 'gaps' // Пропуски, GAP
  | 'formula' // Формула, MATH
  | 'text' // Текстовая задача, TEXT
  | 'parsons' // Задача Парсона, PARS
  | 'open-work' // Открытая работа, OPEN
  | 'code' // Программирование, CODE
  | 'sql' // Запрос SQL, SQL
  | 'data' // Задача на данные, DATA
  | 'web' // HTML и CSS, WEB. Среда не нужна, WEB-05
```

### ExerciseChangeKind

Вид изменения задания, ADAPT-22.

```ts
type ExerciseChangeKind =
  | 'presentation' // Исправление оформления. Растёт presentationRevision
  | 'check-correction' // Исправление ошибочной проверки. Растёт checkVersion
  | 'new-condition' // Новое условие или критерий. Растёт stepVersion
```

### ContentOrigin

Происхождение содержания и задания, COURSE-33.

```ts
type ContentOrigin =
  | 'transferred' // Перенесено из источника
  | 'adapted' // Адаптировано
  | 'created' // Создано заново
```

### CountingRule

Правило учёта, SCORE-05.

```ts
type CountingRule =
  | 'best' // Лучший результат
  | 'last' // Последний результат
```

### ProposalState

Состояние предложения. Вычисляется.

```ts
type ProposalState =
  | 'shown' // Показано, решения нет
  | 'applied' // Применено
  | 'declined' // Отклонено, в составном — хотя бы одна часть
  | 'closed' // Закрыто: курс изменился или есть более новое
```

Вычисляется сверху вниз, действует первая подходящая строка.

| Условие | Состояние |
| --- | --- |
| Изменение в силе ссылается на предложение | `applied` |
| `closure.kind` — `declined` | `declined` |
| `closure.kind` — `closed` | `closed` с причиной из записи |
| Есть более новое предложение того же предмета: оба называют версию плана, или состав одного модуля, или правила, или одно задание в `corrections`, или одну отправку в `items` | `closed`, причина `newer-exists` |
| `basis.changeNumber` меньше `CourseRecord.changeNumber` | `closed`, причина `outdated` |
| Остальное | `shown` |

### ProposalPartKind

Вид части предложения. В одном предложении не больше одной части каждого вида.

```ts
type ProposalPartKind =
  | 'plan' // Версия плана
  | 'content' // Составы модулей
  | 'rules' // Правила курса
  | 'check' // Исправления проверок
  | 'regrade' // Пересмотр результатов, REGR-17
  | 'material-version' // Новые версии источников
```

### ProposalCloseReason

Почему предложение закрыто до решения.

```ts
type ProposalCloseReason =
  | 'revised' // Исправлено по просьбе ученика
  | 'newer-exists' // Есть более новое предложение
  | 'outdated' // Курс, материалы или профиль изменились
```

### ConversationRole

Роль беседы курса, TEACH-40, TEACH-48.

```ts
type ConversationRole =
  | 'main' // Основная
  | 'additional' // Дополнительная
```

### DraftNeed

Чего не хватает, чтобы предложить план, [черновик до плана](../../business-logic/onboarding-and-diagnostic.md#черновик-курса-до-плана).

```ts
type DraftNeed =
  | 'goal' // Цель или охват не уточнены, ONB-37
  | 'explanation-language' // Язык объяснений неизвестен, ONB-34
  | 'materials' // Нет материала ученика
  | 'reading' // Материалы ещё читаются
  | 'gap-decision' // Нет решения о непрочитанных частях
  | 'knowledge-base' // База знаний ещё не построена: строится, пополняется или ставится её среда, PLAN-49, KB-02. Нет её или построение не удалось — не препятствие, KB-09
  | 'diagnostic' // Диагностика не закончена
```

### CourseFileRole

Назначение файла.

```ts
type CourseFileRole =
  | 'icon' // Значок курса
  | 'step-text' // Длинный текст блока шага из StoredText
  | 'step-media' // Изображение, слайды, иллюстрация, видео, субтитры, расшифровка
  | 'dataset' // Открытый набор данных: файл задачи на данные или пример SQL
  | 'material-original' // Копия исходника
  | 'material-result' // Результат обработки
  | 'answer' // Файл, который ученик приложил к ответу
  | 'record-text' // Длинный ответ, вывод программы, отзыв или другой текст записи из StoredText
  | 'hidden-test' // Закрытая часть проверки: файл теста, закрытые данные SQL, ожидаемый результат
  | 'reference-solution' // Эталонное решение или другое решение для проверки тестов
```

### FileAudience

Кому можно отдать файл по [маршруту файлов](../conventions.md#http-маршруты). Роли `step-text`, `record-text`, `hidden-test` и `reference-solution` всегда `server`: текст шага и ответа приходит в представлениях, а не отдельным файлом. Пример SQL с ролью `dataset` тоже `server`: панель получает его таблицами.

```ts
type FileAudience =
  | 'browser' // Панель владельца
  | 'server' // Только сервер плагина
```

### PreconditionCode

Условия [утверждения плана](../../business-logic/plan-and-modules.md#что-проверяет-серверная-часть-при-утверждении), запуска, публикации и изменения готового содержания.

```ts
type PreconditionCode =
  | 'proposal-not-latest' // Версия или предложение не последнее, PLAN-42
  | 'goal-missing' // Цель или охват не уточнены
  | 'diagnostic-missing' // Диагностика не закончена
  | 'learner-material-missing' // Нет прочитанного материала ученика, PLAN-03
  | 'gaps-undecided' // Нет решения о непрочитанном, MAT-60. У материала, который назван в плане, препятствие снимает только решение «продолжить»
  | 'knowledge-base-building' // База знаний ещё не построена: строится, не начата или ставится её среда, PLAN-50
  | 'explanation-language-missing' // Язык объяснений неизвестен ни в курсе, ни в общих сведениях, ONB-34
  | 'source-invalid' // Источником названа непрочитанная часть или неизвестная версия
  | 'module-without-source' // Нет ни источника, ни пометки «из знаний модели»
  | 'module-field-missing' // Нет модулей или не заполнено поле PLAN-08
  | 'weights-invalid' // Веса не целые, меньше 1 или вместе не 100
  | 'max-points-invalid' // Максимум не целый или меньше 0
  | 'no-graded-practice' // Сумма максимумов равна 0, PLAN-11
  | 'threshold-invalid' // Порог вне 1…максимума курса, PASS-07
  | 'rules-invalid' // Лимит или правило учёта недопустимы
  | 'practice-not-enabled' // Нужна среда, а выбор не «включено»
  | 'language-unsupported' // Язык не поддержан
  | 'summary-missing' // Нет резюме, названия или описания
  | 'prepared-module-changed' // Меняются рамки готового модуля без составного предложения
  | 'plan-not-approved' // Утверждённого плана нет
  | 'module-not-in-plan' // Модуля нет в плане
  | 'module-already-prepared' // Модуль уже подготовлен, нужна замена содержания
  | 'unfinished-preparation' // Есть остановленная подготовка: её продолжают, начинают заново или убирают
  | 'environment-not-ready' // Среда или язык не готовы
  | 'language-not-installed' // Среда установлена, а названного языка нет или он в error: нужен learn_environment_change:add-language
  | 'module-frame-changed' // Рамки модуля изменились во время подготовки
  | 'publication-check-failed' // Не пройдена проверка перед публикацией
  | 'points-do-not-fit' // Баллы не помещаются в максимум модуля, SCORE-16, SCORE-17
  | 'module-would-be-empty' // Урок или модуль останется без шагов
  | 'replacement-awaiting-decision' // Собранная замена этого модуля ждёт решения ученика, другая правка её бы закрыла
  | 'step-changed' // Действующий шаг исправлен после записи черновика
  | 'last-module' // Нельзя убрать последний модуль, ADAPT-39
  | 'modules-not-prepared' // Экспорт: подготовлены не все модули, EXP-04
  | 'secret-found' // Экспорт: найден секрет, EXP-32
  | 'exercise-file-not-allowed' // Экспорт: набор данных, тесты или закрытые данные задания из источника, который не разрешено передать, EXP-51
  | 'processor-not-selected' // Обработчик не выбран
  | 'main-conversation-taken' // Эта беседа основная у другого курса, TEACH-68
  | 'processor-not-ready' // Обработчик не установлен или не отвечает
  | 'nothing-to-process' // Обрабатывать или строить нечего
  | 'material-in-plan' // Источник входит в действующий план: его меняет только изменение плана
  | 'not-from-package' // Курс или материал получен не из пакета
  | 'required-answer-missing' // Нет ответа на обязательный вопрос автора, RCPT-18
  | 'package-invalid' // Пакет непригоден, IMP-11, или не помещается в пределы архива
```

### ConfirmationResult

Итог подтверждения.

```ts
type ConfirmationResult =
  | 'applied' // Согласие получено, если оно было нужно, и действие выполнено. Долгая работа и изменение среды в этот миг только начаты: их ход виден отдельно
  | 'already-applied' // Это подтверждение уже применено, возвращён прежний результат, COURSE-51
  | 'declined' // Ученик отказался
  | 'no-answer' // Вопрос пропущен, закрыт или вместо варианта дан свой текст, AGENT-25
  | 'consequences-changed' // Последствия изменились, показать предложение заново, COURSE-50
  | 'course-changed' // Курс изменился, предложение закрыто. Если собранный состав ещё годится, в proposal — новое предложение с ним
```

## Операции

### OperationKind

Вид долгой операции.

```ts
type OperationKind =
  | 'material-processing' // Обработка материалов
  | 'module-preparation' // Подготовка модуля
  | 'knowledge-base' // Построение базы знаний курса, KB-02, KB-10
  | 'course-export' // Экспорт пакета
  | 'package-install' // Установка пакета
  | 'attempt-recheck' // Запуск прежних попыток с кодом на исправленной проверке, REGR-11
```

### OperationState

Состояние операции, OP-04.

```ts
type OperationState =
  | 'running' // «В работе»
  | 'stopped' // «Остановлено»
  | 'failed' // «Ошибка»
  | 'done' // «Готово»
```

### OperationStopReason

Причина состояния `stopped`.

```ts
type OperationStopReason =
  | 'learner' // Остановил ученик
  | 'host-restarted' // DSH перезапущен, OP-11
  | 'plugin-disabled' // Плагин отключён
  | 'executor-lost' // Выполнять операцию больше некому
  | 'plan-changed' // Изменены рамки модуля или версия его источника
  | 'environment-removed' // Среда обработки удалена, MENV-17, или среда выполнения удалена, ENV-31
```

### OperationFailureReason

Причина состояния `failed`.

```ts
type OperationFailureReason =
  | 'model-error' // Сбой модели или самого хода агента, таблица «Конец хода исполнителя»
  | 'network-error' // Сбой сети
  | 'storage-error' // Результат нельзя записать
  | 'environment-error' // Сбой среды выполнения
  | 'checks-exhausted' // Задание не прошло проверку после двух исправлений, MOD-27
  | 'result-not-checkable' // Нельзя проверить центральный результат, MOD-23
  | 'out-of-plan-frame' // Состав не помещается в рамки модуля
  | 'practice-changed' // Выбор практики или среда больше не подходят
  | 'conditions-changed' // Пока шли запуски, изменились шаг, черновик или собранная замена модуля. Только у attempt-recheck
  | 'processor-unavailable' // Обработчик или его среда недоступны
  | 'package-invalid' // Файл пакета повреждён или изменился
  | 'source-file-missing' // Нужный файл недоступен
```

### OperationCloseReason

Почему операцию больше нельзя продолжить, OP-29.

```ts
type OperationCloseReason =
  | 'restarted' // Начата заново. У базы знаний — новое построение другой моделью, KB-07
  | 'discarded' // Незавершённая подготовка или установка убрана, OP-23, IMP-36
  | 'module-removed' // Модуль убран из плана
```

### PreparationPurpose

Назначение подготовки.

```ts
type PreparationPurpose =
  | 'first' // Первая подготовка модуля
  | 'replacement' // Замена готового содержания, ADAPT-26
```

### QueueRemovalReason

Почему модуль снят с очереди, [таблица очереди](../../business-logic/plan-and-modules.md#очередь-подготовки).

```ts
type QueueRemovalReason =
  | 'conditions-changed' // Условия запуска больше не выполнены
  | 'previous-not-finished' // Предыдущая операция остановлена или с ошибкой
  | 'host-restarted' // DSH перезапущен или плагин отключён
  | 'learner' // Ученик убрал модуль из очереди
  | 'plan-changed' // Изменены рамки модуля или он убран из плана
```

### CheckKind

Проверка перед публикацией, [таблица проверок](../../business-logic/plan-and-modules.md#проверки-перед-публикацией).

```ts
type CheckKind =
  | 'completeness' // Полнота
  | 'goal-coverage' // Связь с целью
  | 'sources' // Источники
  | 'condition' // Условие
  | 'answers' // Ответы
  | 'open-work' // Открытая работа
  | 'code' // Код
  | 'plan-frame' // Рамки плана
  | 'origin' // Происхождение
  | 'diagrams' // Схема строится и имеет текстовый вид, MERM-15, MERM-17
```

### OperationAction

Доступное действие с операцией.

```ts
type OperationAction =
  | 'stop' // Остановить
  | 'resume' // Продолжить или повторить незавершённую часть
  | 'restart' // Начать заново
  | 'discard' // Убрать незавершённую подготовку, OP-23, или начатую установку, IMP-36
  | 'finish-without-rest' // Закончить обработку без остатка, MAT-114
  | 'check-unknown' // Проверить неизвестный исход
  | 'repeat-unknown' // Разрешить повтор при неизвестном исходе, MAT-111
```

### OperationExecutor

Кто сейчас выполняет операцию.

```ts
type OperationExecutor =
  | 'this-conversation' // Агент вызывающей беседы
  | 'other-conversation' // Агент другой беседы курса
  | 'server' // Сервер плагина: обработка, база знаний, экспорт, установка, повторная проверка попыток
  | 'none' // Никто: операция не в работе
```

## Материалы

### MaterialKind

Вид материала.

```ts
type MaterialKind =
  | 'file' // Файл
  | 'link' // Ссылка
  | 'chat-text' // Текст из чата
  | 'source-course' // Исходный курс
```

### MaterialAddedBy

Кто добавил материал.

```ts
type MaterialAddedBy =
  | 'learner' // Ученик
  | 'agent' // Агент
  | 'package-author' // Автор пакета
```

### MaterialPurpose

Назначение материала.

```ts
type MaterialPurpose =
  | 'basis' // Основа курса
  | 'fact-check' // Проверка фактов
```

### MaterialState

Состояние материала в курсе, [переходы](../../business-logic/materials.md#состояния-материала). `approved` вычисляется по действующей версии плана.

```ts
type MaterialState =
  | 'candidate' // Кандидат
  | 'approved' // Утверждён
  | 'recorded' // Записан при проверке фактов, MAT-135
  | 'excluded' // Исключён
```

### PackageTransfer

Решение автора о передаче источника, EXP-10, EXP-12.

```ts
type PackageTransfer =
  | 'allowed' // Передавать
  | 'forbidden' // Не передавать
  | 'undecided' // Не решено, считается запретом
```

### PackagedSourceState

Состояние источника из пакета.

```ts
type PackagedSourceState =
  | 'included' // Включён в пакет
  | 'external' // Внешний
  | 'provided-by-recipient' // Предоставлен получателем
```

### MaterialVersionState

Состояние версии материала, [переходы](../../business-logic/materials.md#состояния-версии). Хранятся `received`, `closed`, `declined` и `erased`, остальные вычисляются, [таблица](materials.md#materialversionrecord).

```ts
type MaterialVersionState =
  | 'received' // Получена
  | 'proposed' // Предложена
  | 'current' // Действующая
  | 'previous' // Прежняя
  | 'closed' // Закрыта: источник изменился ещё раз
  | 'declined' // Отклонена
  | 'erased' // Стёрта, MAT-125
```

### LocalCopyState

Локальная копия версии.

```ts
type LocalCopyState =
  | 'full' // Весь исходник
  | 'partial' // Только использованные части
  | 'none' // Копии нет
```

### Completeness

Полнота чтения. Вычисляется из частей.

```ts
type Completeness =
  | 'full' // Прочитано полностью
  | 'partial' // Прочитано частично
  | 'none' // Не прочитано
```

### UnreadReason

Почему часть не прочитана, [таблица причин](../../business-logic/materials.md#непрочитанные-части).

```ts
type UnreadReason =
  | 'no-recognition' // Нет распознавания
  | 'no-access' // Нет доступа
  | 'format-unsupported' // Формат не поддержан
  | 'file-damaged' // Файл повреждён или защищён паролем
  | 'blank-or-damaged' // Страница пустая или повреждена, по файлу не различить, MAT-172
  | 'image-not-analysed' // Не разобрано изображение
  | 'speech-not-analysed' // Не разобрана речь
  | 'scope-exceeded' // Превышен согласованный объём. Только у облачной и платной обработки, MAT-109
  | 'no-transfer-consent' // Прежняя причина; сохранённое значение читается, новые операции его не ставят
  | 'processor-failed' // Сбой обработчика
  | 'processing-stopped' // Обработка остановлена
  | 'outcome-unknown' // Исход запроса неизвестен
  | 'not-in-package' // Источник не вошёл в пакет
  | 'source-checks-missing' // Недоступна исходная проверка
```

### GapChoice

Решение о непрочитанном, MAT-59.

```ts
type GapChoice =
  | 'continue' // Продолжить с доступной частью
  | 'replace' // Заменить материал
  | 'postpone' // Отложить создание
```

### ProcessingKind

Вид обработки, MAT-27.

```ts
type ProcessingKind =
  | 'documents' // Документы и распознавание
  | 'speech' // Речь
  | 'search-data' // Векторы для базы знаний и запросов к ней, KB-05, MAT-142
  | 'image-description' // Описание изображений
```

### ProcessingPartState

Состояние части обработки, [переходы](../../business-logic/materials.md#часть).

```ts
type ProcessingPartState =
  | 'not-started' // Не начата
  | 'processing' // В обработке
  | 'read' // Прочитана
  | 'unread' // Не прочитана
  | 'outcome-unknown' // Исход неизвестен
```

### SearchMode

Способ поиска по материалам.

```ts
type SearchMode =
  | 'words' // По словам, пока база знаний не готова, MAT-129. Отсутствие находок не значит, что темы нет
  | 'meaning' // По смыслу, в базе знаний, MAT-137
```

### FragmentKind

Вид извлечённого фрагмента, MAT-119.

```ts
type FragmentKind =
  | 'verbatim' // Дословный
  | 'derived' // Производное описание
```

## Ученик, практика и передача курса

### DiagnosticKind

Вид диагностики.

```ts
type DiagnosticKind =
  | 'required' // Обязательная
  | 'optional' // По желанию
```

### DiagnosticState

Состояние диагностики. Пока записи нет, она не начата.

```ts
type DiagnosticState =
  | 'not-started' // Не начата
  | 'in-progress' // Идёт
  | 'finished' // Закончена
```

### PremiseOutcome

Итог предпосылки, DIAG-42.

```ts
type PremiseOutcome =
  | 'observed' // Есть наблюдение
  | 'unverified' // Не проверена
```

### AnswerOutcome

Исход ответа на вопрос диагностики.

```ts
type AnswerOutcome =
  | 'correct' // Верно
  | 'with-error' // С ошибкой
  | 'do-not-know' // «Не знаю»
```

### PracticeChoice

Выбор практики с движком, ENV-04, ENV-05.

```ts
type PracticeChoice =
  | 'unanswered' // Нет ответа
  | 'enabled' // Включено
  | 'disabled' // Отключено
```

### EnvironmentState

Готовность среды выполнения, [переходы](../../business-logic/code-practice.md#выбор-и-готовность--два-разных-состояния).

```ts
type EnvironmentState =
  | 'not-installed' // Не установлена
  | 'installing' // Устанавливается
  | 'verifying' // Идут контрольные запуски профилей при установке или восстановлении
  | 'awaiting-continuation' // Ждёт продолжения после перезагрузки ОС или перезапуска DSH
  | 'halted' // Остановлена: практику отключили во время установки
  | 'error' // Ошибка
  | 'ready' // Готова
  | 'partially-ready' // Готова частично
  | 'unavailable' // Недоступна
  | 'updating' // Обновляется, прежняя версия работает
  | 'removing' // Удаляется
```

### LanguageProfileState

Состояние профиля языка, [переходы](../../business-logic/code-practice.md#языки).

```ts
type LanguageProfileState =
  | 'absent' // Удалён учеником. Запись остаётся, чтобы отличить удалённый язык от того, который не ставили
  | 'installing' // Устанавливается
  | 'ready' // Готов
  | 'updating' // Обновляется, прежний работает
  | 'error' // Ошибка
  | 'removing' // Удаляется
```

### PracticeUnavailableReason

Почему нельзя запустить или отправить код, UNAV-09.

```ts
type PracticeUnavailableReason =
  | 'practice-disabled' // Практика отключена
  | 'practice-unanswered' // Выбор не сделан
  | 'environment-outdated' // Среда установлена прежней версией DSH Learn, у сервера выполнения другая apiVersion
  | 'server-not-responding' // Среда установлена, но сервер выполнения не отвечает
  | 'language-removed' // Язык удалён или удаляется
  | 'language-profile-broken' // Профиль языка сломан
  | 'limits-not-verified' // Закрыт общий запрет выпуска на отправку и пробный запуск, LIMIT-13, LIMIT-18
  | 'environment-not-installed' // Среда не установлена
  | 'language-not-installed' // Язык ещё не ставили, например после установки пакета
```

### RecipientOnboardingState

Онбординг получателя. Вычисляется из ответов и диагностики. «Прервано» отдельно не хранится: сохранённые ответы те же.

```ts
type RecipientOnboardingState =
  | 'not-started' // Не начат
  | 'answering' // Вопросы автора заданы
  | 'required-answer-missing' // Обязательный ответ не дан, RCPT-18
  | 'diagnostic' // Диагностика идёт или отложена. Уроки закрыты, RCPT-15
  | 'finished' // Закончен
```

### ContextTextKey

Сведения, которые хранятся словами ученика, ONB-25.

```ts
type ContextTextKey =
  | 'age' // Возраст или диапазон. Дата рождения не хранится, ONB-23
  | 'education' // Образование
  | 'occupation' // Деятельность
  | 'interests' // Интересы
  | 'familiar-areas' // Знакомые области
  | 'learning-experience' // Опыт обучения: попытки, что помогало, трудности
  | 'explanation-detail' // Подробность объяснений
  | 'example-context' // Контекст примеров
```

### ContextFactKey

Имя любого общего сведения.

```ts
type ContextFactKey =
  | ContextTextKey
  | 'explanation-language'
  | 'reading-languages'
  | 'format-limits'
```

### PackageInvalidReason

Почему пакет непригоден, IMP-11, IMP-18.

```ts
type PackageInvalidReason =
  | 'not-a-package' // Это не пакет курса
  | 'format-unsupported' // Неизвестная версия формата
  | 'checksum-mismatch' // Контрольная сумма не совпала
  | 'incomplete' // Не хватает файлов или частей
  | 'broken-links' // Связи между частями нарушены
  | 'unsafe-path' // Недопустимый путь внутри архива
  | 'too-large' // Больше предела архива, IMP-11
```

## Отправки, попытки и результаты

### SubmissionState

Состояние принятой отправки.

```ts
type SubmissionState =
  | 'accepted' // Принята, ждёт проверки
  | 'checking' // Проверяется
  | 'graded' // Оценена. Отправка стала попыткой
  | 'failed' // Технический сбой, EX-35
  | 'stopped' // Остановлена учеником. Только код, CODE-26
```

### SubmissionStatus

Известный серверу исход идентификатора отправки. «Исход неизвестен» — состояние панели, EX-34, в контракте его нет.

```ts
type SubmissionStatus =
  | 'rejected' // Не принята, EX-33. Записи отправки нет
  | 'accepted' // Принята, ждёт проверки
  | 'checking' // Проверяется
  | 'graded' // Есть результат
  | 'failed' // Технический сбой
  | 'stopped' // Остановлена учеником
```

### SubmissionRejectionReason

Почему отправка не принята. Попытка не расходуется.

```ts
type SubmissionRejectionReason =
  | 'answer-empty' // Ответ не заполнен, EX-10
  | 'answer-format' // Неверный формат, EX-11, EX-12
  | 'answer-unchanged' // Открытая работа совпала с уже оценённой попыткой этой версии, OPEN-30
  | 'attempt-limit' // Попытки исчерпаны, ATT-11
  | 'already-checking' // Другая отправка к этой версии проверяется, ATT-17
  | 'step-version-outdated' // Версия задания изменилась, EX-27
  | 'variant-unknown' // Названного экземпляра условия нет у этой версии задания, GEN-09
  | 'attachment-not-ready' // Файл не готов, FILE-04
  | 'review-consent-required' // Нет согласия на передачу, OPEN-34
  | 'practice-unavailable' // Практика отключена или среда недоступна, UNAV-08
  | 'not-found' // Сервер не нашёл отправку и закрыл идентификатор, EX-33
```

### CheckFailureReason

Причина технического сбоя.

```ts
type CheckFailureReason =
  | 'checker-error' // Ошибка проверяющей программы или тестов
  | 'reviewer-unavailable' // Проверяющая модель недоступна
  | 'reviewer-invalid-result' // Негодный ответ проверяющего, OPEN-15
  | 'result-out-of-range' // Баллы вне пределов
  | 'time-limit-exceeded' // Превышено время проверки, OPEN-29
  | 'host-restarted' // Проверку нельзя продолжить после перезапуска
  | 'environment-unavailable' // Сервер, образ или профиль языка недоступен
  | 'report-invalid' // Отчёт повреждён или не соответствует формату
  | 'interrupted' // Проверка прервалась, причина не установлена, CODE-34
  | 'attachment-unavailable' // Файл ответа недоступен или не читается, FILE-16
  | 'formula-undecided' // Эквивалентность формулы не установлена, MATH-06
```

### Verdict

Итог попытки для показа. Вычисляется из баллов и успеха.

```ts
type Verdict =
  | 'correct' // Критерий успеха выполнен
  | 'partial' // Критерий не выполнен, баллы больше 0
  | 'incorrect' // Критерий не выполнен, баллы 0
```

### CodeOutcome

Вид исхода проверки кода, [исходы отправки](../../business-logic/code-practice.md#исходы-отправки).

```ts
type CodeOutcome =
  | 'tests-passed' // Все тесты пройдены
  | 'tests-failed' // Есть проваленные тесты, и хотя бы у одного неверный ответ
  | 'compile-error' // Ошибка синтаксиса или компиляции, CODE-33
  | 'runtime-error' // Все проваленные тесты прервались ошибкой выполнения, неверных ответов нет
  | 'time-limit' // Превышен предел времени, причина установлена
  | 'memory-limit' // Превышен предел памяти, причина установлена
```

### TestFailureKind

Вид ошибки теста, CODE-20.

```ts
type TestFailureKind =
  | 'wrong-answer' // Неверный ответ
  | 'runtime-error' // Ошибка выполнения
  | 'time-limit' // Предел времени
  | 'memory-limit' // Предел памяти
```

### AttachmentState

Состояние прикреплённого файла, [переходы](../../business-logic/open-work.md#ответ-файлом).

```ts
type AttachmentState =
  | 'uploading' // Прикрепляется
  | 'ready' // Готов к отправке
  | 'error' // Ошибка прикрепления
  | 'unavailable' // Недоступно: копии и исходного файла нет
```

### TrialRunState

Состояние пробного запуска, [состояния запуска](../../business-logic/code-practice.md#состояния-запуска). Предел памяти — CODE-36.

```ts
type TrialRunState =
  | 'running' // Выполняется
  | 'finished' // Программа завершилась
  | 'compile-error' // Ошибка компиляции
  | 'runtime-error' // Ошибка выполнения
  | 'time-limit' // Превышен предел времени
  | 'memory-limit' // Превышен предел памяти, CODE-36
  | 'not-started' // Код не удалось запустить: сервер недоступен
```

## Файлы, правила и источники

### StoredText

Текст в хранимой записи: ответ, вывод программы, текст блока шага, разбор, результат обработки, отзыв модели, импортированный текст. Короткий текст лежит в записи, длинный — в файле курса, чтобы записи в памяти оставались небольшими (предложение, [расчёт](persistence.md#память)).

```ts
type StoredText =
  | { kind: 'inline'; text: string } // До 2 000 кодовых точек включительно
  | { kind: 'file'; fileId: FileId; length: number; checksum: Checksum; excerpt: string } // Длиннее 2 000 кодовых точек
```

- Сервер выбирает носитель по числу кодовых точек Unicode, не по байтам UTF-8 или единицам UTF-16. Это порог размещения, не предел ввода. `length` — число кодовых точек полного текста, `excerpt` — первые не более 200 кодовых точек, `checksum` — сумма файла UTF-8.
- Файл и его [CourseFileRecord](course.md#coursefilerecord) записываются раньше записи, которая на них указывает. Содержимое файла не меняется: другой текст — другой `fileId`.
- Тип не выходит за пределы сервера. Чтение одного предмета отдаёт полный текст полем `string`, список — [TextPreview](#textpreview).
- Если файла нет или сумма не сошлась, сервер возвращает ошибку чтения, а не отрывок вместо полного текста.
- Сравнивать ответы и считать успех по `excerpt` нельзя.

### TextPreview

Начало текста в списках панели и агента.

```ts
interface TextPreview {
  text: string // = Полный текст до 2 000 знаков или первые 200 знаков длинного
  length: number // = Длина полного текста в знаках
  complete: boolean // = В text весь текст
}
```

### FileLink

Ссылка на файл курса, которую можно открыть в браузере. Отдаёт [маршрут файлов](../conventions.md#http-маршруты).

```ts
interface FileLink {
  fileId: FileId // Идентификатор файла
  url: string // = Путь на том же сервере DSH, /dsh-learn/files/{courseId}/{fileId}
  fileName: string // Имя для скачивания, без пути
  mediaType: string // Тип содержимого
  byteSize: number // Размер в байтах
  downloadable: boolean // = Можно ли предложить скачивание, VIDEO-18, DATA-05
}
```

### CourseDescription

Разделы страницы «О курсе», ABOUT-13. «Темы курса» вычисляются из плана и сюда не входят. Каждое поле — разметка Markdown.

```ts
interface CourseDescription {
  about: string // «О курсе»
  outcomes: string // «Чему вы научитесь»
  audience: string // «Для кого этот курс»
  prerequisites: string // «Начальные требования»
  learningFlow: string // «Как устроено обучение»
}
```

### CourseRules

Правила курса, [правила RULE](../../business-logic/attempts-scores-progress.md#изменение-правил-во-время-обучения).

```ts
interface CourseRules {
  passThreshold: Points // Порог, целое от 1 до максимума курса, PASS-07
  attemptLimit: number | null // Лимит попыток, целое от 1. null — без ограничений, ATT-10
  countingRule: CountingRule // Правило учёта, SCORE-05
}
```

### FormatLimits

Ограничения форматов. Невозможное и неудобное хранятся раздельно, ONB-53.

```ts
interface FormatLimits {
  impossible: string[] // Что ученику недоступно
  inconvenient: string[] // Что неудобно, но возможно
}
```

### SourceLocator

Место в материале, MAT-87. Неизвестное место так и названо, MAT-49.

```ts
interface SourceLocator {
  kind: 'page' | 'section' | 'step' | 'time' | 'whole' | 'unknown' // Вид места
  label: string // Как показать место ученику: «Страницы 40–72»
  start: number | null // Начало: страница, порядковый номер раздела или шага, секунда
  end: number | null // Конец в тех же единицах. Одна страница — то же число, что start
}
```

| `kind` | `start` и `end` |
| --- | --- |
| `page` | Первая и последняя страница или слайд, целые от 1, обе входят, `start` ≤ `end` |
| `section`, `step` | Порядковые номера раздела или шага в порядке чтения версии, целые от 1, оба входят. Вложенные разделы считаются подряд |
| `time` | Секунды от начала, `start` < `end`, конец не входит |
| `whole`, `unknown` | `null` |

Объединение соседних пробелов с одной причиной, остаток запуска и пересечение источника с непрочитанной частью (MAT-61) вычисляются по числам, а не по `label`. Место `unknown` ни с чем не объединяется. `label` единственный внутри одного результата обработки: агент возвращает его в поле `place`, и сервер находит по нему место.

### MaterialVersionRef

Точная версия материала.

```ts
interface MaterialVersionRef {
  materialId: MaterialId // Материал курса
  materialVersion: number // Номер версии, целое от 1
}
```

### SourceRef

Ссылка на источник, MAT-86.

```ts
interface SourceRef {
  materialId: MaterialId // Материал курса
  materialVersion: number // Использованная версия, а не текущая
  resultNumber: number | null // Результат обработки, из которого взято место. Заполняет сервер. null — материал не обрабатывался
  locator: SourceLocator // Место в версии
  fragmentKind: FragmentKind // Дословный фрагмент или производное описание, MAT-90
}
```

## Показатели и последствия

### CourseMetrics

Показатели курса. Вычисляются из отметок, попыток и правил, PROG-14.

```ts
interface CourseMetrics {
  progressPercent: Percent // = Прогресс курса, PROG-05
  score: Points // = Баллы курса, SCORE-14
  maxScore: Points // = Максимум курса, SCORE-15
  preparedMaxScore: Points // = Максимум подготовленных модулей
  passThreshold: Points // Порог из правил курса
  passed: boolean // = Формально пройден, PASS-04
  thresholdReachable: boolean // = Порог не выше максимума подготовленных модулей, PASS-08
}
```

### Consequences

Последствия до и после, RULE-07, ADAPT-13. Показывается до подтверждения.

```ts
interface Consequences {
  before: CourseMetrics // = Показатели сейчас
  after: CourseMetrics // = Показатели после применения
  modules: ModuleConsequence[] // = Модули с изменёнными показателями
  steps: StepConsequence[] // = Шаги, у которых меняется завершение или балл
  affectedAttempts: number // = Сколько попыток меняют результат или перестают учитываться
  operationsToStop: OperationId[] // = Какие операции остановит применение
  replacementsToClose: ModuleId[] // = У каких модулей собранная замена больше не подойдёт. Вопрос называет их отдельно
  unchanged: boolean // = Влияния нет, об этом сказано прямо, ADAPT-03
}
```

### ModuleConsequence

Модуль до и после.

```ts
interface ModuleConsequence {
  moduleId: ModuleId // Модуль
  title: string // Название
  progressBefore: Percent // = Прогресс до
  progressAfter: Percent | null // = Прогресс после. null — модуля больше нет
  scoreBefore: Points // = Баллы до
  scoreAfter: Points | null // = Баллы после
}
```

### StepConsequence

Шаг до и после.

```ts
interface StepConsequence {
  stepId: StepId // Шаг
  title: string // = Место и название урока
  completedBefore: boolean // = Завершён до
  completedAfter: boolean | null // = Завершён после. null — шага больше нет
  pointsBefore: Points // = Учтённые баллы до
  pointsAfter: Points | null // = Учтённые баллы после
}
```

### CostEstimate

Цена обработки материалов и базы знаний, MAT-33. Неизвестная цена не выдаётся за ноль, MAT-34. Подготовку модуля ведёт модель чата, её затраты не считаются.

```ts
interface CostEstimate {
  known: boolean // Есть ли надёжная оценка
  amount: string | null // Сумма десятичной строкой
  currency: string | null // Валюта
  note: string // Из чего оценка складывается или почему её нет
}
```

### LessonRef

Место урока.

```ts
interface LessonRef {
  moduleId: ModuleId // Модуль
  lessonId: LessonId // Урок
  number: string // = Номер вида «2.1», COURSE-15
  title: string // Название урока
}
```
