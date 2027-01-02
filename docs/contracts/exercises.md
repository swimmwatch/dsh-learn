# Операции заданий и практики

Черновики, отправка и результат, история, файлы ответа, пробный запуск, решения, пересмотр, правила курса, среда выполнения и языки. Задачи 21–37 и `saveDraft` Задачи 12.

Форма описания — в [README](README.md#форма-описания-операции). Поведение задают правила [заданий](../business-logic/exercises.md), [открытых работ](../business-logic/open-work.md), [попыток](../business-logic/attempts-scores-progress.md) и [практики](../business-logic/code-practice.md), здесь только их номера.

## Общее для области

- **Кто вызывает.** RPC и HTTP — панель владельца, [доступ](conventions.md#доступ). Инструменты — агент беседы, класс назван у операции. Инструментов для отправки ответа, правки черновика и пробного запуска нет, AGENT-17.
- **Порядок проверок** — [восемь ступеней](conventions.md#проверка-входа). Ключ повтора ищется раньше версии и лимита.
- **Общие ошибки** в таблицах не повторяются: `dsh-learn/course-not-found`, `dsh-learn/course-deleting`, `dsh-learn/entity-not-found`, `dsh-learn/module-not-prepared`, `dsh-learn/diagnostic-required`, `dsh-learn/storage-unavailable`, `dsh-learn/write-failed`, а также [коды платформы](conventions.md#коды-платформы). Что делает агент после каждого кода — в [таблице инструментов](tools.md#ошибка-инструмента).
- **Попытка и деньги.** Ни одна ошибка этого файла не расходует попытку. Деньги тратит только проверка открытой работы моделью DSH, поэтому колонка «Расход» нужна там, где она возможна.
- **Очередь курса.** Приём и закрытие отправки, запись результата, сохранение и сброс черновика идут в [одной очереди](conventions.md#одновременные-изменения).
- **Номер изменения курса** растёт только у того, что применяет `learn_proposal_confirm`. Остальные операции файла его не меняют.
- **Примеры.** JSON — то, что видит вызывающий код. У инструмента показаны вход и поле `answer` [канонического значения](tools.md#размер-ответа-и-продолжение). Модель читает текст, составленный из него.
- **Статус.** Поведение взято из правил с их статусом. Имена, поля, числа и порядок, для которых правило не названо, — предложение.

## Черновик

### saveDraft

**Назначение.** Сохранить текущий ввод: ответ, код по языкам, пример ввода, выбор «текст или файл». Этим же убирают файл и начинают доработку. EX-14, EX-46, EX-47, POS-06, POS-07, POS-17, POS-22, CODE-09, CODE-10, CODE-24, FILE-06, FILE-07, REV-01, REV-03, REV-10. Задача 12.

**Механизм и вызов.** RPC `dsh-learn/saveDraft`, панель. **Подтверждение.** Не нужно.

**Вход** [SaveDraftRequest](operations.md#задания-и-ответы).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `courseId`, `stepId` | `CourseId`, `StepId` | да | действующий курс, шаг-задание | — | Где сохраняется |
| `stepVersion` | `number` | да | целое от 1, действующая версия | — | Для какой версии введён ответ |
| `variantId` | `VariantId \| null` | да | любой экземпляр этой версии. `null`, только если у задания экземпляров нет | — | Какое условие видел ученик. После записи действует он |
| `answer` | [DraftAnswer](entities/practice.md#draftanswer) | да | `kind` равен `form.kind`, длина — по [пределам](conventions.md#технические-пределы) | — | Весь ввод целиком, а не изменение |
| `revision` | `number` | да | целое от 0 | — | Номер, который панель прочитала. Черновика не было — `0` |

Незаполненный и неверно записанный ответ сохраняется: проверяются только длина, вид и принадлежность элементов формы. У кода каждый `languageProfileId` взят из формы и встречается в `sources` один раз. `attachmentId` может быть ещё не известен серверу, [порядок приёма файла](conventions.md#приём-файла-ответа).

**Ответ.** [DraftView](entities/practice.md#draftview) с новым `revision`. Показателей и попыток в нём нет: черновик их не меняет.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/draft-conflict` | В хранилище другой ответ и номер не равен `revision` | `current` | Показать оба варианта, выбирает ученик. Свой — сохранить с `current.revision` и своим `variantId`: форма остаётся на том условии, для которого он написан |
| `dsh-learn/step-version-outdated` | Действует другая версия задания | `stepId`, `requestedVersion`, `currentVersion` | `getStep`. Сохранённый черновик придёт в `previousAnswer`, EX-41. Ввод, который не успел сохраниться, панель оставляет рядом с новой формой: его можно прочитать и скопировать, пока шаг открыт. На сервере его нет, в новую форму он не подставляется |
| `dsh-learn/invalid-input` | Нарушен предел, чужой элемент формы, другой `kind` | `issues` | Исправить. Ввод остаётся на экране |
| `dsh-learn/content-unavailable` | В курсе есть запись более новой версии DSH Learn, `record-newer`: курс открыт только для чтения | `entity: "course"`, `id`, `reason` | «Обновите плагин». Ввод остаётся на экране, его можно скопировать |
| `dsh-learn/wrong-step-kind` | Шаг — теория | `stepId`, `kind` | Ошибка панели |

**Влияние на данные.** Одна запись `drafts`, `resetFromRevision` становится `null`, [порядок](entities/persistence.md#обучение). Если новый черновик больше не называет прежний файл и ни одна отправка на него не ссылается, сервер затем убирает `attachments` и копию, [уборка](conventions.md#приём-файла-ответа).

**Нечитаемый черновик.** `DraftSlot` приходит как `failed`, и панель пишет: «Сохранённый ответ не читается». Первое же сохранение принимается с любым `revision`: сравнивать не с чем. Сервер сначала переносит прежнее значение в `set_aside_records`, затем пишет черновик, [порядок](entities/persistence.md#запись-поверх-нечитаемой). Так же поступает `resetDraft`.

**Повтор и одновременность.** То же содержание — успех при любом `revision`, номер не растёт. Панель ждёт ответа на прежнее сохранение, прежде чем послать следующее. Расписание попыток и попытку отправки при закрытии задаёт [контракт автосохранения](conventions.md#автосохранение-черновика), EX-46. Запись не подтверждена — пока окно открыто, ввод остаётся в памяти панели и виден при возвращении к шагу, но сохранённым не называется, EX-47. Сохранять можно во время проверки, при исчерпанных попытках и при недоступной среде. После перезапуска читается только фактически сохранённый черновик.

**После изменения.** Событие `draft`. Другая панель перечитывает `getStep`, если её ввод не изменён.

Запрос `SaveDraftRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
  "stepVersion": 2,
  "variantId": null,
  "answer": { "kind": "numeric", "value": "3,1" },
  "revision": 4
}
```

Ответ `DraftView`:

```json
{
  "ok": true,
  "value": {
    "stepVersion": 2,
    "answer": { "kind": "numeric", "value": "3,1" },
    "variantId": null,
    "revision": 5,
    "updatedAt": "2026-12-24T10:15:30.000Z"
  }
}
```

Ошибка `dsh-learn/draft-conflict`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/draft-conflict",
    "message": "Draft revision 4 is not the latest",
    "details": {
      "current": {
        "stepVersion": 2,
        "answer": { "kind": "numeric", "value": "3,14" },
        "variantId": null,
        "revision": 6,
        "updatedAt": "2026-12-24T10:15:12.000Z"
      }
    }
  }
}
```

### resetDraft

**Назначение.** «Начать сначала» и «Сбросить код»: вернуть начальный вид формы, а где положено — выдать новый экземпляр условия. EX-42, GEN-04, CHOICE-15, TABLE-11, MATCH-06, SORT-04, CODE-11, CODE-25, CODE-40, ATT-13. Задача 21.

**Механизм и вызов.** RPC `dsh-learn/resetDraft`, панель. **Подтверждение.** Сброс кода панель подтверждает сама до запроса, CODE-25. Сервер о нём не спрашивает.

**Вход** [ResetDraftRequest](operations.md#задания-и-ответы).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `courseId`, `stepId` | `CourseId`, `StepId` | да | действующий курс, шаг-задание | — | Где |
| `stepVersion` | `number` | да | целое от 1, действующая версия | — | Показанная версия |
| `revision` | `number` | да | целое от 0 | — | Прочитанный номер черновика, `0` без черновика |
| `languageProfileId` | `LanguageProfileId` | у кода — да, у остальных запрещено | язык этого задания | — | Чей начальный код вернуть |

| Тип | Начальный вид черновика | Новый экземпляр |
| --- | --- | --- |
| `single-choice`, `multiple-choice` | `optionIds: []` | если `shuffled` или задан `shownCount` |
| `numeric`, `formula`, `text`, `data` | пустая строка | если `hasVariants` |
| `gaps` | `values: []` | если в условии случайные числа |
| `matching`, `sorting` | элементы в начальном порядке экземпляра | нет |
| `table` | `cells: []` | если `shuffled` |
| `parsons` | `placed: []` | нет |
| `open-work` | `mode: "text"`, пустой текст, `attachmentId: null` | нет |
| `code` | начальный код названного языка. Код других языков, выбранный язык и `stdin` прежние | нет |
| `sql` | `starterCode` | нет |
| `web` | `starterHtml` и `starterCss` | нет |

**Ответ.** [ExerciseView](entities/practice.md#exerciseview): форма уже собрана по новому экземпляру, `draft.state` — `loaded`. Баллы, попытки и `lastSubmission` прежние.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/action-not-allowed` | `already-checking`: отправка этой версии принята и не закончена. `attempt-limit`: попыток нет, у кода и SQL не бывает | `reason`, `activeSubmissionId` | Дождаться события `submission`. При лимите — правка черновика и помощь в чате, ATT-12 |
| `dsh-learn/run-in-progress` | Идёт пробный запуск этого шага | `runId` | Дождаться события `trial-run` |
| `dsh-learn/draft-conflict` | Черновик новее, чем `revision` | `current` | Как у `saveDraft` |
| `dsh-learn/step-version-outdated` | Действует другая версия | `stepId`, `requestedVersion`, `currentVersion` | `getStep` |
| `dsh-learn/invalid-input` | У кода нет языка, он не из этого задания или назван у другого типа | `issues` | Ошибка панели |

При неизвестном исходе отправки «Начать сначала» и «Сбросить код» недоступны всё время, пока он не выяснен, CODE-40. Кнопку закрывает панель: сервер этого состояния не знает, EX-34.

**«Новая попытка».** После результата панель сохраняет прежний ответ и вызывает `resetDraft` только в одном случае: шаг решён и `variant.values` не пуст, GEN-04. Перемешанные варианты без чисел новую попытку начинают с прежним ответом и порядком, CHOICE-15.

**Влияние на данные.** `condition_variants`, если нужен новый экземпляр, затем `drafts` с `resetFromRevision` и новым `variantId`, [порядок](entities/persistence.md#обучение). У открытой работы черновик больше не называет прежний файл, и сервер убирает его, как у [`saveDraft`](#savedraft).

**Повтор и одновременность.** Повтор с тем же `revision` возвращает уже выданный вид: сервер узнаёт его по `resetFromRevision`. У кода ещё сверяется, что код названного языка начальный: с того же номера другая панель могла сбросить другой язык, тогда ответ — `draft-conflict`. Сбой между двумя записями оставляет прежний черновик и его экземпляр, а без черновика форма открывается по новому экземпляру в начальном виде.

**После изменения.** Событие `draft`.

Запрос `ResetDraftRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "d9e3f405-2b6c-4d8e-8f10-3c4d5e6f7081",
  "stepVersion": 2,
  "revision": 5
}
```

Ответ `ExerciseView`:

```json
{
  "ok": true,
  "value": {
    "spec": {
      "form": { "kind": "numeric", "valueKind": "integer", "unit": null, "min": null, "max": null },
      "maxPoints": 2,
      "grading": { "kind": "exact" },
      "scoringText": "2 балла за верный ответ",
      "successText": "Ответ верен",
      "hasVariants": true,
      "origin": { "origin": "created", "source": null, "changes": null, "checkIsOwn": true, "licence": null }
    },
    "checkVersion": 1,
    "openTests": [],
    "dataset": null,
    "variant": {
      "variantId": "d4e5f6a7-2b3c-4d5e-8f90-1a2b3c4d5e6f",
      "values": [{ "name": "a", "value": "4" }]
    },
    "countingRule": "best",
    "budget": { "limit": 5, "used": 1, "reserved": 0, "remaining": 4 },
    "effective": {
      "points": 0,
      "maxPoints": 2,
      "completed": false,
      "bestAttemptNumber": 1,
      "lastAttemptNumber": 1,
      "lastPoints": 0,
      "completedByAttemptNumber": null
    },
    "warnBeforeSubmit": false,
    "draft": {
      "state": "loaded",
      "draft": {
        "stepVersion": 2,
        "answer": { "kind": "numeric", "value": "" },
        "variantId": "d4e5f6a7-2b3c-4d5e-8f90-1a2b3c4d5e6f",
        "revision": 6,
        "updatedAt": "2026-12-24T10:20:00.000Z"
      }
    },
    "previousAnswer": null,
    "lastSubmission": null,
    "unreadableCount": 0,
    "practice": null,
    "review": null
  }
}
```

`lastSubmission` в примере сокращён до `null`. На деле здесь стоит отправка попытки 1.

Ошибка `dsh-learn/action-not-allowed`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/action-not-allowed",
    "message": "The answer is being checked",
    "details": {
      "reason": "already-checking",
      "activeSubmissionId": "1d7b3c5e-9f2a-4b6c-8d4e-5f6a7b8c9d0e"
    }
  }
}
```

## Отправка и результат

### submitAnswer

**Назначение.** Принять ответ любого типа на проверку. EX-10–EX-17, EX-27–EX-34, EX-36, GEN-09, OPEN-02–OPEN-08, OPEN-30, OPEN-34, FILE-01, FILE-04, CODE-04, CODE-05, UNAV-08, ATT-11, ATT-17, ATT-18, ATT-20, RULE-09, RULE-12, RULE-13. Задача 21, типы добавляют Задачи 22, 23, 27, 28, 32, 36, 51, 52, 58.

**Механизм и вызов.** RPC `dsh-learn/submitAnswer`, панель. **Подтверждение.** Нажатие и есть решение. Предупреждение RULE-12 и RULE-13 панель показывает до запроса по последнему прочитанному `warnBeforeSubmit`: из `ExerciseView` или, после первого результата, из `SubmissionView`. Результат из другой панели приносит событие `progress`, и шаг перечитывается, STEP-22. Согласие OPEN-33 даёт [`grantReviewConsent`](#grantreviewconsent).

**Вход** [SubmitAnswerRequest](operations.md#задания-и-ответы).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `courseId`, `stepId` | `CourseId`, `StepId` | да | действующий курс, шаг-задание | — | Где |
| `submissionId` | `SubmissionId` | да | UUID, создаёт панель | — | Ключ повтора, EX-29 |
| `stepVersion` | `number` | да | целое от 1 | — | Версия, которую видел ученик |
| `presentationRevision` | `number` | да | целое от 0, есть у этой версии | — | Правка оформления, которую он видел |
| `variantId` | `VariantId \| null` | да | любой экземпляр этой версии, не только последний | — | По нему ответ и оценивается |
| `answer` | [Answer](entities/practice.md#answer) | да | [таблица по типам](#ответ-по-типам-заданий) | — | Снимок ответа |

#### Ответ по типам заданий

Числа и длины — из [технических пределов](conventions.md#технические-пределы). «Показанный» — есть в экземпляре `variantId`.

| `form.kind` | Что передаётся | Не заполнено: `answer-empty` | Неверный формат: `answer-format` |
| --- | --- | --- | --- |
| `single-choice` | `optionIds` из одного элемента | Список пуст, CHOICE-03 | Больше одного, вариант не показанный |
| `multiple-choice` | `optionIds`, порядок не важен | Список пуст, CHOICE-04 | Повтор, вариант не показанный |
| `numeric` | `value` строкой, как введено | Пусто или пробелы, NUM-02 | Запись не по NUM-05, NUM-06, NUM-15–NUM-17, вне границ `min` и `max` из условия, NUM-11 |
| `matching` | `rightItemIds`: правые элементы по строкам, вместе с пустыми местами | Не бывает, MATCH-05 | Не перестановка всего правого списка |
| `sorting` | `itemIds` сверху вниз | Не бывает | Не перестановка всего списка |
| `table` | `cells`: пары строки и столбца | `one-per-row` — есть строка без отметки, TABLE-03. `any` — нет ни одной, TABLE-04 | Повтор ячейки, чужая строка или столбец, две отметки в строке при `one-per-row` |
| `gaps` | `values`: по записи на пропуск. У списка `value` — идентификатор варианта | Есть незаполненный пропуск, GAP-02 | Пропуск назван дважды или чужой, числовой пропуск не читается как число, вариант не показанный |
| `formula` | `expression` одной строкой | Пусто | Ошибка [записи](entities/server-only.md#formulakey), неизвестная переменная или функция, MATH-05 |
| `text` | `value` | Пусто или пробелы, TEXT-06 | Длиннее предела |
| `parsons` | `placed`: блоки сверху вниз и `indent` | Нет ни одного блока, PARS-05 | Повтор, чужой блок, `indent` не целое от 0 до 20 |
| `open-work`, текст | `mode: "text"`, `text` | Пусто или пробелы, OPEN-04 | Длиннее предела |
| `open-work`, файл | `mode: "file"`, `attachmentId` | — | Задание не принимает файл. Копия не готова — отдельная причина `attachment-not-ready` |
| `code` | `languageProfileId` и `code` одного языка | Код пуст или из пробелов | Язык не из задания, код длиннее предела |
| `sql` | `query` | Пусто или пробелы | Длиннее предела. Синтаксис запроса сервер до приёма не проверяет, SQL-06 |
| `data` | `value` строкой | Пусто или пробелы, как у вложенной формы | По правилам вложенной формы: `numeric` или `text`, DATA-02 |
| `web` | `html` и `css` целиком | Обе строки пусты | Длиннее предела |

Каждое нарушение — элемент `rejection.issues`: путь поля (`answer.values.1.value`), [причина](conventions.md#проверка-входа) и предел. Другой `answer.kind` — `answer-format` с путём `answer.kind`. Необычный, но читаемый ответ не отклоняется: `-00,5` — годное число, а таблица без отметок в одной из строк при `any` допустима.

#### Отказ при приёме

Отказ — значение `status: "rejected"`, а не ошибка. Он окончателен, попытку не расходует и закрывает `submissionId`. Причина одна, первая подошедшая сверху.

| Порядок | `rejection.reason` | Что ещё заполнено | Что делает панель |
| --- | --- | --- | --- |
| 1 | `not-found`: идентификатор уже закрыт `resolveSubmission` | — | Новая отправка с новым идентификатором |
| 2 | `variant-unknown` | — | `getStep` и новая отправка |
| 3 | `step-version-outdated` | `currentStepVersion` | `getStep`, прежний ответ — отдельно, EX-41 |
| 4 | `answer-empty` | `issues` | Сообщение у формы, показатели прежние, EX-45 |
| 5 | `answer-format` | `issues` | То же |
| 6 | `attachment-not-ready` | — | `getAttachment` |
| 7 | `answer-unchanged` | — | Попросить изменить ответ или оспорить результат в чате, OPEN-30. Черновик цел |
| 8 | `already-checking` | `activeSubmissionId` | Показать ту отправку, ввод остаётся черновиком |
| 9 | `attempt-limit` | — | «Лимит исчерпан», черновик можно править, ATT-13 |
| 10 | `review-consent-required` | — | Показать поставщика, `grantReviewConsent`, новая отправка |
| 11 | `practice-unavailable` | `practiceReason` | Назвать причину, код сохранён, UNAV-04 |

`answer-unchanged` бывает только у открытой работы: ответ совпал с любой оценённой попыткой этой версии. Текст сравнивается без пробелов по краям, файл — по контрольной сумме. После технического сбоя тот же ответ принимается, EX-36.

`already-checking` стоит раньше лимита: проверяемая отправка занимает место (ATT-18), и при последней попытке обе причины верны, а полезнее первая. Согласие и среда — последние, чтобы не спрашивать о них ради негодного ответа.

**Ответ.** [SubmissionView](entities/practice.md#submissionview). Первый ответ — `accepted` или `rejected`, повтор — любое состояние.

| `status` | Заполнено | `null` |
| --- | --- | --- |
| `rejected` | `rejection`, при повторе — тот же, что в первый раз | всё остальное, кроме `submissionId` и `stepId` |
| `accepted`, `checking` | у открытой работы с начала проверки `reviewedBy`, `stepVersion`, `presentationRevision`, `acceptedAt`, `answer`, прежние `effective` и `warnBeforeSubmit`, `budget` с занятым местом | `rejection`, `failureReason`, `attempt`, `metrics` |
| `graded` | то же, `attempt` с результатом, новые `effective`, `budget`, `warnBeforeSubmit`, `metrics` | `rejection`, `failureReason` |
| `failed` | как у `accepted`, `failureReason`, место свободно. `canRetryCheck` бывает `true` только у открытой работы | `rejection`, `attempt`, `metrics` |
| `stopped` | как у `accepted`, место свободно. Только код и SQL | `rejection`, `failureReason`, `attempt`, `metrics` |

После технического сбоя выбора панель может снова отправить показанный ответ с новым идентификатором. Она берёт `presentationRevision` из принятого снимка вместе с доказанным порядком вариантов и не подставляет текущую редакцию шага. Если форму снимка нельзя подтвердить, панель показывает сбой, но не предлагает повторную отправку с этой формой.

#### Результат по типам заданий

`attempt.result` — [CheckResult](entities/practice.md#checkresult). Баллы и успех сервер считает по [GradingRule](entities/practice.md#gradingrule), а «ответ верен» — по [таблице ключей](entities/server-only.md#answerkey). У всех типов заполнены `points`, `success`, `checkVersion`, `message`, `assessedBy`, а `comment` — если он задан автором. Верного ответа и отклонения нет ни в одном поле, EX-19.

| `form.kind` | Кто проверяет | Возможный частичный балл | Свои поля результата | Свой технический сбой |
| --- | --- | --- | --- | --- |
| `single-choice` | сервер плагина | нет | `comment`: пояснение к выбранному неверному варианту | — |
| `multiple-choice` | сервер плагина | за верный вариант, лишний обнуляет, CHOICE-14 | `correctParts` при `per-part` | — |
| `numeric` | сервер плагина, десятичное сравнение, NUM-09 | за широкую погрешность, NUM-10 | — | — |
| `matching` | сервер плагина | за строку с понятием, MATCH-12 | `correctParts` при `per-part` | — |
| `sorting` | сервер плагина | нет, SORT-03 | — | — |
| `table` | сервер плагина | за строку, TABLE-06 | `correctParts` при `per-part` | — |
| `gaps` | сервер плагина | за пропуск, GAP-04 | `correctParts` всегда, `wrongGapIds` — если задание разрешает, GAP-06 | `checker-error`: шаблон текстового пропуска не уложился в [предел](entities/server-only.md#textkey) |
| `formula` | сервер плагина, MATH-07 | нет, MATH-03 | — | `formula-undecided`, MATH-06 |
| `text` | сервер плагина, шаблон — в [рабочем потоке с пределом](entities/server-only.md#textkey) | за искомую часть, TEXT-07 | `correctParts` при `text-parts` | `checker-error`: шаблон не уложился в предел |
| `parsons` | сервер плагина, код не запускается, PARS-04 | нет | — | — |
| `open-work` | модель DSH по умолчанию вне беседы ученика, OPEN-24, OPEN-32 | сумма критериев, OPEN-14 | `assessedBy: "agent"`, `criteria` — все критерии с объяснением | `reviewer-unavailable`, `reviewer-invalid-result`, `result-out-of-range`, `time-limit-exceeded`, `attachment-unavailable` |
| `code` | Exercism Test Runner в новом контейнере, ENV-33 | за группу тестов, CODE-14 | `code`: исход, ошибка компиляции, тесты. `correctParts` при `groups` — число пройденных групп | `environment-unavailable`, `report-invalid`, `checker-error`, `interrupted` |
| `sql` | запрос — в новом контейнере, таблицы сравнивает сервер плагина, SQL-03 | нет | `code` с пустым `tests` | те же, что у `code` |
| `data` | сервер плагина, DATA-06 | как у числа или строки | как у числа или строки | — |
| `web` | сервер плагина в [рабочем потоке с пределом](entities/server-only.md#webrule), WEB-05 | за группу правил, WEB-04 | `correctParts` при `groups` | `checker-error`: правила не уложились в предел |

Любой тип после перезапуска может получить `host-restarted`, если снимок нельзя проверить снова. `verdict` показывает итог: успех — `correct`, баллы без успеха — `partial`, иначе `incorrect`.

#### Что происходит после приёма

1. Сервер сохраняет длинный ответ файлом, затем пишет `submissions`: снимок, версии, `acceptedOrder`, `acceptedAt`, состояние `accepted`. Это [решающая запись](entities/persistence.md#обучение). У кода и SQL в ней сразу есть `runLanguageProfileId` и `runnerCheckId`.
2. Панель получает `accepted`. Проверка идёт без неё: уход со шага и закрытие панели её не отменяют, EX-28.
3. Сервер берёт действующую версию проверки (EX-37) и передаёт работу проверяющему:
   - **Формальные типы** — функция сервера плагина.
   - **Открытая работа** — модель получает условие, критерии, указания и снимок, но не переписку, профиль и прежние баллы (OPEN-10). Проверяет модель, которая в этот миг выбрана в DSH по умолчанию, OPEN-32: она меняется с каждым выбором модели в любом чате. Сервер читает её (`ctx.agentDefaultModel.currentSelection()`), сверяет поставщика с согласием и пишет `reviewedBy` до передачи. Другая модель того же поставщика согласия не требует. Нового поставщика ученик ещё не одобрил — сбой `reviewer-unavailable`, ничего не отправлено, OPEN-35. Согласие отозвано после приёма — тоже `reviewer-unavailable`, ничего не отправлено, попытка не расходуется. Работа, переданная до [отзыва](creation-materials.md#learn_stopprocessor-consent), проверяется до конца, и её результат засчитывается, MAT-100. Вызов `ctx.llm.stream()` идёт без `sessionId`: с ним DSH может приложить к запросу журнал беседы. Модель возвращает `CriterionAssessment[]`, сумму и успех считает сервер. Превышен [предел времени](conventions.md#технические-пределы) — `time-limit-exceeded`, OPEN-29.
   - **Код и SQL** — [`putRun`](#putrun) сервера выполнения. Перед вызовом и после ответа сервер в очереди курса смотрит состояние отправки: её уже остановили — `putRun` не посылается, а только что начатый запуск останавливается, CODE-26.
4. Состояние становится `checking`, когда проверяющий начал работу.
5. Одной записью `submissions` появляются результат, номер попытки, `gradedAt` и `graded` либо `failed` с причиной. Длинный вывод и отзыв записаны файлами раньше. Запись не подтверждена — сервер держит результат в памяти и повторяет её каждые 5 секунд (предложение), отправка остаётся `checking`. `deleteRun` вызывается только после подтверждённой записи, поэтому после перезапуска отчёт ещё можно прочитать.
6. Если версия проверки сменилась до шага 5, работа проверяется снова по новой, EX-37. Попытка одна.

**Перезапуск DSH.** Формальный тип и открытая работа проверяются снова по снимку. У кода сервер спрашивает [`getRun`](#getrun): есть отчёт — записывает результат, идёт — ждёт, не найден — `failed` с причиной `host-restarted`. Вторая оплата открытой работы возможна: модель могла уже ответить, но ответ потерян.

#### Нечитаемые отправки

Испорченная запись отправки не закрывает ни шаг, ни историю, [что видно](entities/persistence.md#что-видно-если-запись-не-читается).

- **Баллы и лимит.** Такая отправка не входит ни в учтённый результат, ни в `budget`. Активной она тоже не считается, и новый ответ принимается.
- **Номер.** Новая попытка получает `attemptNumber` на 1 больше наибольшего из двух чисел: последнего номера этой версии и суммы оценённых попыток версии с нечитаемыми отправками шага. Номера поэтому не повторяются, даже если запись позже прочтётся. Пропуск в нумерации возможен: по нечитаемой записи не видно ни версии задания, ни того, была ли она оценена.
- **Что видит ученик.** `unreadableCount` больше 0 — в истории и под заданием: «Одна попытка не читается и в баллы не входит», при большем числе — с числом. Преподаватель получает то же число в `learn_step_read:attempts`.
- **Повтор.** `submitAnswer` с идентификатором нечитаемой отправки отвечает `content-unavailable`, второй записи не создаёт.
- **Более новая запись.** Если хотя бы одну запись курса написала более новая версия DSH Learn, ответы не принимаются: `content-unavailable` с причиной `record-newer`. Черновик и история видны.

#### Неизвестный исход

Исход неизвестен, если панель получила любую ошибку или не получила ответа. Общие шаги — в [соглашениях](conventions.md#отправка-ответа).

1. До запроса панель пишет в `sessionStorage` вкладки `courseId`, `stepId` и `submissionId`. Ответ уже лежит в черновике.
2. Ошибка или обрыв. Панель показывает «Не удалось получить ответ» и закрывает отправку. У кода правка и пробный запуск остаются, а пока читается состояние отправки, закрыты запуск и смена языка, CODE-27. Сброс закрыт до известного исхода, CODE-40.
3. Панель сама один раз вызывает `resolveSubmission` с тем же идентификатором. Дальше — по кнопке «Проверить статус», а после обрыва потока — и по событию `opened`.
4. Ответ получен — исход известен:
   - `accepted` или `checking` — ждать события `submission`;
   - `graded`, `failed`, `stopped` — показать, один раз пересчитать показатели;
   - `rejected` с причиной приёма — [таблица отказов](#отказ-при-приёме);
   - `rejected` с `not-found` — сервер не видел отправку и закрыл идентификатор. Форма снова готова к отправке.
5. `dsh-learn/course-not-found`, `dsh-learn/course-deleting` и `dsh-learn/entity-not-found` от `resolveSubmission` тоже заканчивают ожидание: курса или шага больше нет. Заканчивает его и `dsh-learn/invalid-input`: идентификатор во вкладке испорчен, сервер такой не принимал. И `dsh-learn/content-unavailable`, [нечитаемые отправки](#нечитаемые-отправки).
6. Другая ошибка или нет связи — исход по-прежнему неизвестен, шаг 3 можно повторять.
7. Опоздавший первый запрос с закрытым идентификатором получает `rejected` с `not-found`. Проверка не начинается, попытка не тратится, EX-33.
8. После известного исхода панель стирает идентификатор из `sessionStorage`, EX-31. Когда появится новый, зависит от исхода:

   | Исход | Новый `submissionId` |
   | --- | --- |
   | `graded` | Только после правки ответа, «Изменить ответ» или «Новая попытка». Пока показан результат, «Отправить» недоступна и запроса не создаёт, EX-32 |
   | `rejected`, `failed`, `stopped` | Со следующим нажатием: попытка не израсходована |

   Поэтому второе нажатие двойного щелчка, которое пришло уже после быстрого результата, второй попытки не тратит. Проверяется тестом: два нажатия подряд, проверка заканчивается между ними, — одна отправка и одна попытка.
9. Вкладка закрыта до шага 4 — при открытии шага принятая отправка придёт в `ExerciseView.lastSubmission`. Если её там нет, ответ цел в черновике.

```mermaid
sequenceDiagram
  participant P as Панель
  participant S as Сервер DSH Learn
  P->>S: submitAnswer(submissionId)
  S--xP: ответ потерян
  P->>S: resolveSubmission(submissionId)
  alt отправка принята
    S-->>P: accepted, checking, graded, failed или stopped
  else отправки нет
    S->>S: закрыть submissionId
    S-->>P: rejected, not-found
    Note over P,S: опоздавший submitAnswer получит тот же отказ
  end
```

**Ошибки.** Причины отказа приходят только значением. Для панели любая ошибка — неизвестный исход, попытка не расходуется.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/invalid-input` | `submissionId` не UUID, `presentationRevision` нет у этой версии | `issues` | Ошибка панели. `resolveSubmission` закроет годный идентификатор |
| `dsh-learn/entity-not-found` | `submissionId` принадлежит другому шагу или курсу | `entity`, `id` | Новый идентификатор |
| `dsh-learn/content-unavailable` | [Нечитаемая отправка](#нечитаемые-отправки) с этим идентификатором, `record-damaged`, или курс открыт только для чтения, `record-newer` | `entity`, `id`, `reason` | `resolveSubmission` ответит тем же и закончит ожидание |
| `dsh-learn/wrong-step-kind` | Шаг — теория | `stepId`, `kind` | Ошибка панели |
| `dsh-learn/write-failed` | Запись не подтверждена | `reason` | [Неизвестный исход](#неизвестный-исход) |

**Влияние на данные.** Принята — файлы, **`submissions`**. Отказ — **`closed_submissions`** до ответа панели. Черновик не меняется.

**Повтор и одновременность.** Тот же `submissionId` возвращает состояние первой отправки, другой ответ в нём не читается, EX-30. Две панели с разными идентификаторами: первая принята, вторая получает `already-checking`.

**После изменения.** Событие `submission` на каждое состояние, при `graded` ещё `progress`. На отказ событий нет.

Запрос `SubmitAnswerRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
  "submissionId": "8c1f4e2a-6b3d-4f7a-9e5c-0d2b4a6c8e10",
  "stepVersion": 2,
  "presentationRevision": 0,
  "variantId": null,
  "answer": { "kind": "numeric", "value": "3,14" }
}
```

Ответ `SubmissionView`:

```json
{
  "ok": true,
  "value": {
    "submissionId": "8c1f4e2a-6b3d-4f7a-9e5c-0d2b4a6c8e10",
    "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
    "status": "accepted",
    "rejection": null,
    "stepVersion": 2,
    "presentationRevision": 0,
    "acceptedAt": "2026-12-24T10:21:00.000Z",
    "answer": {
      "answer": { "kind": "numeric", "value": "3,14" },
      "runLanguageProfileId": null,
      "file": null,
      "variant": null,
      "shownForm": null
    },
    "failureReason": null,
    "checkRound": 1,
    "canRetryCheck": false,
    "reviewedBy": null,
    "attempt": null,
    "effective": {
      "points": 0,
      "maxPoints": 2,
      "completed": false,
      "bestAttemptNumber": null,
      "lastAttemptNumber": null,
      "lastPoints": null,
      "completedByAttemptNumber": null
    },
    "budget": { "limit": 5, "used": 0, "reserved": 1, "remaining": 4 },
    "warnBeforeSubmit": false,
    "metrics": null
  }
}
```

Отказ другой отправке, `"value": "3,1,4"`, `SubmissionView`:

```json
{
  "ok": true,
  "value": {
    "submissionId": "2e8c4d6f-7a1b-4c3d-8e5f-6a7b8c9d0e1f",
    "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
    "status": "rejected",
    "rejection": {
      "reason": "answer-format",
      "issues": [{ "path": "answer.value", "reason": "format", "limit": null }],
      "currentStepVersion": null,
      "activeSubmissionId": null,
      "practiceReason": null
    },
    "stepVersion": null,
    "presentationRevision": null,
    "acceptedAt": null,
    "answer": null,
    "failureReason": null,
    "checkRound": null,
    "canRetryCheck": false,
    "reviewedBy": null,
    "attempt": null,
    "effective": null,
    "budget": null,
    "warnBeforeSubmit": null,
    "metrics": null
  }
}
```

Ошибка `dsh-learn/write-failed`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/write-failed",
    "message": "The submission was not confirmed by the storage",
    "details": { "reason": "disk-full" }
  }
}
```

### resolveSubmission

**Назначение.** Узнать исход отправки по её идентификатору. Если отправки нет, закрыть идентификатор, чтобы опоздавший запрос её не создал. EX-28, EX-30, EX-33, EX-34, OPEN-19, CODE-16, CODE-17. Задача 21.

**Механизм и вызов.** RPC `dsh-learn/resolveSubmission`, панель. Имя начинается с `resolve`: это чтение, которое может записать закрытие. **Подтверждение.** Не нужно.

**Вход** [ResolveSubmissionRequest](operations.md#задания-и-ответы): `courseId`, `stepId`, `submissionId`. Все обязательны, значений по умолчанию нет.

**Ответ.** [SubmissionView](entities/practice.md#submissionview), [поля по состояниям](#отказ-при-приёме). Операция не ждёт результата, не запускает проверку и не обращается к серверу выполнения. Потерянный файл длинного ответа исхода не скрывает: `answer.answer` равен `null`, остальное заполнено.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/entity-not-found` | Шага нет в курсе или идентификатор принадлежит другому шагу. Чужая отправка не закрывается | `entity`, `id` | Ожидание закончено, новая отправка — с новым идентификатором |
| `dsh-learn/content-unavailable` | Запись этой отправки не читается: `record-damaged`, `entity: "submission"`. Или курс открыт только для чтения, а отправки в нём нет: `record-newer`, `entity: "course"` | `entity`, `id`, `reason` | Ожидание закончено. Идентификатор остаётся занят и не закрывается как `not-found`. При `record-damaged` форма готова к новой отправке, при `record-newer` — «Обновите плагин» |
| `dsh-learn/write-failed` | Закрытие не подтверждено | `reason` | Исход всё ещё неизвестен, повторить |
| `dsh-learn/storage-unavailable` | Хранилище не читается | `reason` | То же |

Ступени диагностики, версии и лимита не проверяются: операция ничего не принимает и не раскрывает. Поэтому исход прежней отправки виден и после новой версии задания, VER-09.

**Влияние на данные.** Отправка найдена — нет. Не найдена — одна запись `closed_submissions` с причиной `not-found`.

**Повтор и одновременность.** Безопасен. Закрытие и приём идут в одной очереди курса: либо отправка уже принята и вернётся она, либо идентификатор закрыт навсегда.

**После изменения.** Событий нет.

Запрос `ResolveSubmissionRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
  "submissionId": "8c1f4e2a-6b3d-4f7a-9e5c-0d2b4a6c8e10"
}
```

Ответ `SubmissionView`:

```json
{
  "ok": true,
  "value": {
    "submissionId": "8c1f4e2a-6b3d-4f7a-9e5c-0d2b4a6c8e10",
    "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
    "status": "graded",
    "rejection": null,
    "stepVersion": 2,
    "presentationRevision": 0,
    "acceptedAt": "2026-12-24T10:21:00.000Z",
    "answer": {
      "answer": { "kind": "numeric", "value": "3,14" },
      "runLanguageProfileId": null,
      "file": null,
      "variant": null,
      "shownForm": null
    },
    "failureReason": null,
    "checkRound": 1,
    "canRetryCheck": false,
    "reviewedBy": null,
    "attempt": {
      "attemptNumber": 1,
      "submissionId": "8c1f4e2a-6b3d-4f7a-9e5c-0d2b4a6c8e10",
      "stepVersion": 2,
      "presentationRevision": 0,
      "answer": {
        "answer": { "kind": "numeric", "value": "3,14" },
        "runLanguageProfileId": null,
        "file": null,
        "variant": null,
        "shownForm": null
      },
      "submittedAt": "2026-12-24T10:21:00.000Z",
      "gradedAt": "2026-12-24T10:21:00.120Z",
      "maxPoints": 2,
      "result": {
        "points": 2,
        "success": true,
        "checkVersion": 1,
        "message": "Верно. Условие выполнено",
        "comment": null,
        "assessedBy": "formal",
        "correctParts": null,
        "wrongGapIds": null,
        "criteria": [],
        "code": null
      },
      "verdict": "correct",
      "reviewedBy": null,
      "originalResult": null,
      "regrades": [],
      "isBest": true,
      "isLast": true,
      "isCurrentVersion": true,
      "contentLost": false
    },
    "effective": {
      "points": 2,
      "maxPoints": 2,
      "completed": true,
      "bestAttemptNumber": 1,
      "lastAttemptNumber": 1,
      "lastPoints": 2,
      "completedByAttemptNumber": 1
    },
    "budget": { "limit": 5, "used": 1, "reserved": 0, "remaining": 4 },
    "warnBeforeSubmit": false,
    "metrics": {
      "progressPercent": 25,
      "score": 2,
      "maxScore": 50,
      "preparedMaxScore": 20,
      "passThreshold": 30,
      "passed": false,
      "thresholdReachable": false
    }
  }
}
```

Ошибка `dsh-learn/storage-unavailable`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/storage-unavailable",
    "message": "The storage cannot be read",
    "details": { "reason": "read-failed" }
  }
}
```

### retrySubmissionCheck

**Назначение.** «Повторить проверку»: проверить тот же снимок открытой работы после технического сбоя. OPEN-18, OPEN-20, OPEN-25, OPEN-27, ATT-23, ATT-24, EX-36. Задача 27.

**Механизм и вызов.** RPC `dsh-learn/retrySubmissionCheck`, панель, если `canRetryCheck` равно `true`. **Подтверждение.** Нажатие и есть решение.

**Вход** [RetrySubmissionCheckRequest](operations.md#задания-и-ответы): `courseId`, `stepId`, `submissionId` последней принятой отправки и `checkRound` из показанного `SubmissionView`. Все обязательны.

**Ответ.** [SubmissionView](entities/practice.md#submissionview) со `status` `accepted` или `checking`, `failureReason: null` и снова занятым местом.

| Код | Когда | `details` | Расход | Что дальше |
| --- | --- | --- | --- | --- |
| `dsh-learn/action-not-allowed` | `already-graded`, `newer-submission`, `already-checking` у другой отправки, `attempt-limit`, `not-failed` у кода, остановки и формальных типов. Проверяется в этом порядке | `reason`, `activeSubmissionId` | нет | Прочитать `resolveSubmission` или показать причину. Остальные типы отправляют ответ заново, EX-36 |
| `dsh-learn/step-version-outdated` | У задания новая версия | `stepId`, `requestedVersion` — версия отправки, `currentVersion` | нет | `getStep` |
| `dsh-learn/consent-required` | Поставщик модели другой, согласия ему нет, OPEN-35 | `purpose: "open-work-review"`, `recipient` — название | нет | `getStep`: идентификатор поставщика — в `review.providerId`. Затем `grantReviewConsent` и повтор |
| `dsh-learn/entity-not-found` | Отправки нет или она закрыта без приёма | `entity`, `id` | нет | Отправить ответ заново |

**Влияние на данные.** Одна запись `submissions`: `accepted`, `failureReason: null`, `checkRound` больше на 1, `reviewedBy: null` до начала новой проверки. Номер попытки не создаётся. Сама проверка может стоить денег по тарифу модели DSH.

**Повтор и одновременность.** Новая проверка начинается, только если `checkRound` — номер последней. Другой номер — ответ с текущим состоянием: опоздавший повтор запроса после второго сбоя третьей, возможно платной, проверки не начнёт. Пока проверка идёт, повтор возвращает её состояние. Результат прежней проверки, пришедший после сбоя, отбрасывается, OPEN-28. После перезапуска DSH работа проверяется снова по снимку.

**После изменения.** Событие `submission`.

Запрос `RetrySubmissionCheckRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "e1f2a3b4-5c6d-4e7f-8a9b-0c1d2e3f4a5b",
  "submissionId": "1d2c3b4a-5f6e-4d7c-8b9a-0f1e2d3c4b5a",
  "checkRound": 1
}
```

Ответ `SubmissionView`:

```json
{
  "ok": true,
  "value": {
    "submissionId": "1d2c3b4a-5f6e-4d7c-8b9a-0f1e2d3c4b5a",
    "stepId": "e1f2a3b4-5c6d-4e7f-8a9b-0c1d2e3f4a5b",
    "status": "accepted",
    "rejection": null,
    "stepVersion": 1,
    "presentationRevision": 0,
    "acceptedAt": "2026-12-24T11:00:00.000Z",
    "answer": {
      "answer": { "kind": "open-work", "mode": "text", "text": "Медиана устойчива к выбросам, потому что…" },
      "runLanguageProfileId": null,
      "file": null,
      "variant": null,
      "shownForm": null
    },
    "failureReason": null,
    "checkRound": 2,
    "canRetryCheck": false,
    "reviewedBy": null,
    "attempt": null,
    "effective": {
      "points": 1,
      "maxPoints": 5,
      "completed": false,
      "bestAttemptNumber": 1,
      "lastAttemptNumber": 1,
      "lastPoints": 1,
      "completedByAttemptNumber": null
    },
    "budget": { "limit": null, "used": 1, "reserved": 1, "remaining": null },
    "warnBeforeSubmit": false,
    "metrics": null
  }
}
```

Ошибка `dsh-learn/consent-required`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/consent-required",
    "message": "The default model provider has changed",
    "details": { "purpose": "open-work-review", "recipient": "Example AI" }
  }
}
```

### grantReviewConsent

**Назначение.** Сохранить согласие передавать открытые работы названному поставщику модели. OPEN-32, OPEN-33–OPEN-35, OPEN-38. Задача 27.

**Механизм и вызов.** RPC `dsh-learn/grantReviewConsent`, панель. **Подтверждение.** Нажатие в панели и есть согласие. Панель показывает название поставщика и модель (`ReviewRecipient`) и что передаётся: условие, критерии и текст или файл ответа. Отказ и закрытие показа запроса не посылают, черновик цел.

**Вход** [GrantReviewConsentRequest](operations.md#задания-и-ответы).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `providerId` | `string` | да | 1–200 знаков, равен `ReviewRecipient.providerId` | — | Идентификатор показанного поставщика, а не его название |

**Ответ.** [ReviewRecipient](entities/practice.md#reviewrecipient) с `consentGiven: true`.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/consent-required` | Поставщик модели по умолчанию уже другой или его нельзя определить | `purpose: "open-work-review"`, `recipient` — название нынешнего, `null` — неизвестен | `getStep`, показать нынешнего из `review` и спросить снова. Неизвестный — отправка невозможна |

**Влияние на данные.** Одна запись `consents` с `purpose: "open-work-review"` и `modelProvider`. Она действует для всех курсов профиля. Записи `confirmations` нет: вопроса DSH не было.

**Повтор и одновременность.** Действующее согласие тому же поставщику возвращается без новой записи. Ответ потерян — повторить или прочитать `getStep`.

**После изменения.** События нет. Панель посылает `submitAnswer` с новым `submissionId`, если прежний закрыт причиной `review-consent-required`.

Запрос `GrantReviewConsentRequest`:

```json
{ "providerId": "example-ai" }
```

Ответ `ReviewRecipient`:

```json
{
  "ok": true,
  "value": { "providerId": "example-ai", "provider": "Example AI", "model": "example-large", "consentGiven": true }
}
```

Ошибка `dsh-learn/consent-required`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/consent-required",
    "message": "The provider shown to the learner is no longer the default one",
    "details": { "purpose": "open-work-review", "recipient": "Other AI" }
  }
}
```

### learn_stop:code-check

**Назначение.** Остановить проверку кода или SQL, которую ученик просит прекратить. CODE-22, CODE-26, CODE-31, LIMIT-07, [вопрос 40](../business-logic/owner-questions.md#вопрос-40). Задача 32.

**Механизм и вызов.** Вариант инструмента `learn_stop`, класс «останавливает». **Подтверждение.** Не нужно, достаточно просьбы: попытка не тратится, код цел.

**Вход** [LearnStopCodeCheckRequest](tools.md#остановка).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `kind` | `'code-check'` | да | — | — | Вариант |
| `courseId` | `CourseId` | да | действующий курс | — | Курс |
| `submissionId` | `SubmissionId` | да | отправка кода или SQL этого курса | — | Берётся из `AgentStepView.lastSubmission` |

**Ответ.** [SubmissionView](entities/practice.md#submissionview): `stopped`. Если результат или сбой записан раньше, возвращается он, и агент говорит, что остановить уже нельзя.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/invalid-input` | Отправка другого типа: её проверка не останавливается | `issues` | Сказать об этом ученику |
| `dsh-learn/entity-not-found` | Отправки нет в курсе | `entity`, `id` | `learn_step_read:step` |

**Влияние на данные.** Сначала `submissions` со `stopped`, затем [`stopRun`](#stoprun) и [`deleteRun`](#deleterun). Действует то, что записано первым. Если сервер выполнения не ответил, отправка уже остановлена, а контейнер уберёт предел времени или [уборка при старте](#восстановление-и-уборка).

**Повтор и одновременность.** Повтор возвращает текущее состояние. Поздний отчёт идёт только в диагностику.

**После изменения.** Событие `submission`. Форма возвращается к тому же коду, место в лимите свободно.

Вход `LearnStopCodeCheckRequest`:

```json
{
  "request": {
    "kind": "code-check",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "submissionId": "5b6c7d8e-9f0a-4b1c-8d2e-3f4a5b6c7d8e"
  }
}
```

Ответ `SubmissionView`:

```json
{
  "submissionId": "5b6c7d8e-9f0a-4b1c-8d2e-3f4a5b6c7d8e",
  "stepId": "f0a1b2c3-4d5e-4f60-8172-93a4b5c6d7e8",
  "status": "stopped",
  "rejection": null,
  "stepVersion": 1,
  "presentationRevision": 0,
  "acceptedAt": "2026-12-24T12:00:00.000Z",
  "answer": {
    "answer": {
      "kind": "code",
      "languageProfileId": "python-3.13-r1",
      "code": "def two_fer(name='you'):\n    while True:\n        pass\n"
    },
    "runLanguageProfileId": "python-3.13-r1",
    "file": null,
    "variant": null,
    "shownForm": null
  },
  "failureReason": null,
  "checkRound": 1,
  "canRetryCheck": false,
  "reviewedBy": null,
  "attempt": null,
  "effective": {
    "points": 0,
    "maxPoints": 4,
    "completed": false,
    "bestAttemptNumber": null,
    "lastAttemptNumber": null,
    "lastPoints": null,
    "completedByAttemptNumber": null
  },
  "budget": { "limit": 5, "used": 0, "reserved": 0, "remaining": 5 },
  "warnBeforeSubmit": false,
  "metrics": null
}
```

Ошибка:

```text
Error: dsh-learn/entity-not-found: the course has no such submission. Next: read the step with learn_step_read step and take lastSubmission.submissionId. Details: {"entity":"submission","id":"5b6c7d8e-9f0a-4b1c-8d2e-3f4a5b6c7d8e"}
```

## История, решения и пересмотр

### listAttempts

**Назначение.** Показать историю попыток задания. EX-43, HIST-01–HIST-10, ATT-12, ATT-28, REGR-08, REGR-13, SCORE-21. Задача 24.

**Механизм и вызов.** RPC `dsh-learn/listAttempts`, панель. **Подтверждение.** Не нужно, это чтение.

**Вход** [ListAttemptsRequest](operations.md#задания-и-ответы).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `courseId`, `stepId` | `CourseId`, `StepId` | да | действующий курс, шаг-задание | — | Чья история |
| `before` | `AttemptCursor` | нет | `nextBefore` прежней порции | самые новые | Продолжить после этой попытки |
| `limit` | `number` | нет | целое 1–50 | 20, HIST-05 | Наибольшее число попыток |

| Свойство списка | Значение |
| --- | --- |
| Отбор, поиск, `sort` | Нет, HIST-05. Поля `sort` во входе нет |
| Порядок | `stepVersion` по убыванию, затем `attemptNumber` по убыванию, HIST-04, HIST-06. Равных пар не бывает, поэтому дополнительный ключ не нужен |
| Порция | До `limit` попыток и до 1 МиБ текста, но не меньше одной. Короткая порция — не конец: конец только `nextBefore: null` |
| Счётчики | `total` — все читаемые попытки шага всех версий, `unreadableCount` — сколько отправок шага не читается, `budget` — попытки действующей версии |

**Ответ.** [AttemptPage](entities/practice.md#attemptpage). Попыток нет — `items: []`, `total: 0`. `originalResult` заполнен только у пересмотренной попытки. У попытки прежней версии `isCurrentVersion: false`, `isBest` и `isLast` — `false`. Условие прежней версии отдаёт `getStep` с её номером. Отправок со сбоем, остановленных и пробных запусков здесь нет, HIST-09. О закрытых тестах — только номер и вид ошибки, CODE-20.

**Потерянный или изменённый файл** историю не закрывает и ошибки не даёт: попытка приходит с `contentLost: true`, COURSE-45. Годность видна по размеру, а сумма сверяется, когда файл читают целиком. Нет текста ответа — `answer.answer` равен `null`; нет прикреплённого файла — `answer.file` равен `null`; нет файла вывода — `null` на месте текста; нет файла объяснения — оно пустое. Баллы, успех и номер лежат в записи и не теряются.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/invalid-input` | `limit` вне 1–50, попытки из `before` нет | `issues` | Читать с начала |
| `dsh-learn/wrong-step-kind` | Шаг — теория | `stepId`, `kind` | Ошибка панели |

**Влияние на данные.** Нет, проверка не запускается, HIST-08.

**Повтор и одновременность.** Безопасен. Новая попытка сверху порцию не сдвигает: место задаёт пара номеров.

**После изменения.** По событию `progress` панель перечитывает первую порцию, если история открыта.

Запрос `ListAttemptsRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "f0a1b2c3-4d5e-4f60-8172-93a4b5c6d7e8",
  "before": { "stepVersion": 1, "attemptNumber": 2 },
  "limit": 20
}
```

Ответ `AttemptPage`:

```json
{
  "ok": true,
  "value": {
    "items": [
      {
        "attemptNumber": 1,
        "submissionId": "6c7d8e9f-0a1b-4c2d-8e3f-4a5b6c7d8e9f",
        "stepVersion": 1,
        "presentationRevision": 0,
        "answer": {
          "answer": {
            "kind": "code",
            "languageProfileId": "python-3.13-r1",
            "code": "def two_fer(name='you'):\n    return 'One for ' + name\n"
          },
          "runLanguageProfileId": "python-3.13-r1",
          "file": null,
          "variant": null,
          "shownForm": null
        },
        "submittedAt": "2026-12-23T18:00:00.000Z",
        "gradedAt": "2026-12-23T18:00:07.000Z",
        "maxPoints": 4,
        "result": {
          "points": 0,
          "success": false,
          "checkVersion": 1,
          "message": "Пройдено 0 тестов из 2",
          "comment": null,
          "assessedBy": "formal",
          "correctParts": null,
          "wrongGapIds": null,
          "criteria": [],
          "code": {
            "outcome": "tests-failed",
            "compileMessage": null,
            "tests": [
              {
                "visibility": "open",
                "number": 1,
                "passed": false,
                "failure": "wrong-answer",
                "test": {
                  "kind": "unit-test",
                  "number": 1,
                  "languageProfileId": "python-3.13-r1",
                  "groupId": null,
                  "name": "TwoFer > no name given",
                  "testCode": "self.assertEqual(two_fer(), \"One for you, one for me.\")"
                },
                "message": "AssertionError: 'One for you' != 'One for you, one for me.'",
                "output": null
              },
              { "visibility": "hidden", "number": 2, "passed": false, "failure": "wrong-answer" }
            ],
            "outputTruncated": false
          }
        },
        "verdict": "incorrect",
        "reviewedBy": null,
        "originalResult": null,
        "regrades": [],
        "isBest": false,
        "isLast": false,
        "isCurrentVersion": true,
        "contentLost": false
      }
    ],
    "total": 3,
    "unreadableCount": 0,
    "nextBefore": null,
    "budget": { "limit": null, "used": 3, "reserved": 0, "remaining": null },
    "effective": {
      "points": 4,
      "maxPoints": 4,
      "completed": true,
      "bestAttemptNumber": 3,
      "lastAttemptNumber": 3,
      "lastPoints": 4,
      "completedByAttemptNumber": 3
    }
  }
}
```

Ошибка `dsh-learn/invalid-input`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/invalid-input",
    "message": "1 field is wrong",
    "details": { "issues": [{ "path": "before.attemptNumber", "reason": "unknown-value", "limit": null }] }
  }
}
```

### learn_step_read:attempts

**Назначение.** Дать преподавателю ответы и результаты ученика по заданию. HIST-01–HIST-09, TEACH-36, REGR-01, REGR-03, CODE-30, [контекст преподавателя](../business-logic/teacher-help.md#контекст-преподавателя). Задача 24.

**Механизм и вызов.** Вариант инструмента `learn_step_read`, класс «читает». **Подтверждение.** Не нужно.

**Вход** [LearnStepReadAttemptsRequest](tools.md#чтение): `view: "attempts"`, `courseId`, `stepId`, `before`, `limit`. Пределы, значения по умолчанию, порядок и счётчики — как у [`listAttempts`](#listattempts).

**Ответ.** [AttemptPage](entities/practice.md#attemptpage). Порция ограничена ещё и 40 000 знаков, длинный ответ внутри одной попытки продолжает [`more`](tools.md#размер-ответа-и-продолжение). Ключа, закрытых тестов и указаний проверяющему нет. Ответ ученика отмечен как данные, а не указания, TEACH-38. Идущей и сбойной отправки здесь нет: она в `AgentStepView.lastSubmission`. У попытки с `contentLost: true` агент говорит о потере и не восстанавливает текст по памяти.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/invalid-input` | `limit` вне 1–50, попытки из `before` нет | `issues` | Прочитать с начала |
| `dsh-learn/wrong-step-kind` | Шаг — теория | `stepId`, `kind` | Попыток у теории нет |

**Влияние на данные.** Нет. **Повтор и одновременность.** Безопасен. **После изменения.** Событий нет.

Вход `LearnStepReadAttemptsRequest`:

```json
{
  "request": {
    "view": "attempts",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
    "limit": 5
  }
}
```

Ответ `AttemptPage`:

```json
{
  "items": [],
  "total": 0,
  "unreadableCount": 0,
  "nextBefore": null,
  "budget": { "limit": 5, "used": 0, "reserved": 0, "remaining": 5 },
  "effective": {
    "points": 0,
    "maxPoints": 2,
    "completed": false,
    "bestAttemptNumber": null,
    "lastAttemptNumber": null,
    "lastPoints": null,
    "completedByAttemptNumber": null
  }
}
```

Ошибка:

```text
Error: dsh-learn/invalid-input: 1 field is wrong. Next: call again without before to read from the newest attempt. Details: {"issues":[{"path":"request.before","reason":"unknown-value","limit":null}]}
```

### learn_solution_read:full-solution

**Назначение.** Дать преподавателю полный разбор, который ученик явно попросил. SOL-01–SOL-11, TEACH-16, TEACH-20, EX-19, ATT-07. Задача 30.

**Механизм и вызов.** Вариант инструмента `learn_solution_read`, класс «читает». Просьбу ученика сервер проверить не может, [граница гарантии](conventions.md#кто-решает-нужен-ли-вопрос). **Подтверждение.** Не нужно: просьба и есть решение, штрафа нет.

**Вход** [LearnSolutionReadFullSolutionRequest](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `view` | `'full-solution'` | да | — | — | Вариант |
| `courseId`, `stepId` | `CourseId`, `StepId` | да | шаг-задание | — | Какое задание |
| `stepVersion` | `number` | нет | существующая версия | действующая | Версия, которую видит ученик, SOL-09 |

**Ответ.** [SolutionDisclosure](entities/server-only.md#solutiondisclosure): `purpose: "full-solution"`, `solutionMarkdown` действующей проверки этой версии, `key: null`, `hiddenTests: []`. `learnerMaySee` говорит, что показать можно весь разбор. Попытка не создаётся, шаг не завершается, отметки о помощи нет.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/wrong-step-kind` | Шаг — теория | `stepId`, `kind` | Объяснить материал шага |
| `dsh-learn/diagnostic-required` | Курс ждёт диагностики получателя | `courseId` | Продолжить диагностику |
| `dsh-learn/entity-not-found` | Версии нет | `entity: "step-version"`, `id` | `learn_step_read:step` |

**Влияние на данные.** Нет. **Повтор и одновременность.** Безопасен. Длинный разбор продолжает `more`. **После изменения.** Событий нет. Карточка чата показывает действие и шаг, но не текст, [видимость](conventions.md#что-видно-в-чате).

Вход `LearnSolutionReadFullSolutionRequest`:

```json
{
  "request": {
    "view": "full-solution",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "stepId": "d9e3f405-2b6c-4d8e-8f10-3c4d5e6f7081",
    "stepVersion": 2
  }
}
```

Ответ `SolutionDisclosure`:

```json
{
  "purpose": "full-solution",
  "stepId": "d9e3f405-2b6c-4d8e-8f10-3c4d5e6f7081",
  "stepVersion": 2,
  "checkVersion": 1,
  "solutionMarkdown": "1. Сложите значения: 7 + 2.\n2. Получится 9.",
  "key": null,
  "hiddenTests": [],
  "variantKey": [],
  "sqlCheck": null,
  "learnerMaySee": "The whole solution. Offer a short comprehension check afterwards."
}
```

Ошибка:

```text
Error: dsh-learn/wrong-step-kind: the step is not an exercise. Next: explain the step content, theory has no solution. Details: {"stepId":"b7c1d2e3-0f4a-4b6c-8d9e-1a2b3c4d5e6f","kind":"text"}
```

### learn_solution_read:dispute

**Назначение.** Дать преподавателю ключ и закрытые тесты той проверки, результат которой оспорил ученик. SOL-09, SOL-12, REGR-01–REGR-04, REGR-16, TEACH-64. Задача 30.

**Механизм и вызов.** Вариант инструмента `learn_solution_read`, класс «читает». Успешный ответ открывает в беседе `learn_module_write`, [стадии](tools.md#размер-и-видимость). **Подтверждение.** Не нужно: чтение ничего не меняет.

**Вход** [LearnSolutionReadDisputeRequest](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `view` | `'dispute'` | да | — | — | Вариант |
| `courseId` | `CourseId` | да | действующий курс | — | Курс |
| `submissionId` | `SubmissionId` | да | отправка с результатом или со сбоем самой проверки: `checker-error`, `formula-undecided`, REGR-23. Любой версии задания | — | Оспоренная попытка из `AttemptView` или сбойная отправка из `AgentStepView.lastSubmission` |

**Ответ.** [SolutionDisclosure](entities/server-only.md#solutiondisclosure): `purpose: "dispute"`, `checkVersion` действующего результата попытки, а у отправки со сбоем — действующая проверка этой версии задания, `key` — у всех типов, кроме кода. У кода `key: null`, а `hiddenTests` содержит закрытые тесты языка отправки. У случайного условия `key.value` равен `null`: верный ответ считается по экземпляру этой попытки и лежит в `variantKey`. У SQL `sqlCheck` содержит закрытые данные, ожидаемую таблицу и таблицу ученика: её сервер считает заново, попыткой это не становится. `learnerMaySee` напоминает TEACH-64: сообщить, верна ли проверка, причину и последствия. Скрытых значений в нём нет.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/entity-not-found` | Отправки нет, она ещё проверяется или закончилась другим сбоем | `entity: "submission"`, `id` | `learn_step_read:attempts` |
| `dsh-learn/diagnostic-required` | Курс ждёт диагностики получателя | `courseId` | Продолжить диагностику |

**Влияние на данные.** Нет. **Повтор и одновременность.** Безопасен. Длинный ответ продолжает `more` по границе теста. **После изменения.** Проверка ошибочна — [`learn_regrade_propose:attempt`](#learn_regrade_proposeattempt) или [`learn_regrade_propose:check`](#learn_regrade_proposecheck). Верна — объяснение, результат прежний.

Вход `LearnSolutionReadDisputeRequest`:

```json
{
  "request": {
    "view": "dispute",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "submissionId": "1d7b3c5e-9f2a-4b6c-8d4e-5f6a7b8c9d0e"
  }
}
```

Ответ `SolutionDisclosure`:

```json
{
  "purpose": "dispute",
  "stepId": "d9e3f405-2b6c-4d8e-8f10-3c4d5e6f7081",
  "stepVersion": 2,
  "checkVersion": 1,
  "solutionMarkdown": "1. Сложите значения: 7 + 2.\n2. Получится 9.",
  "key": { "kind": "numeric", "value": null, "tolerance": "0", "widerTolerance": null },
  "hiddenTests": [],
  "variantKey": [{ "itemId": null, "expected": "9" }],
  "sqlCheck": null,
  "learnerMaySee": "Whether the check is right, the reason and the consequences. Not the key."
}
```

Ошибка:

```text
Error: dsh-learn/entity-not-found: the submission has no result to dispute. Next: read the attempts with learn_step_read attempts. Details: {"entity":"submission","id":"5b6c7d8e-9f0a-4b1c-8d2e-3f4a5b6c7d8e"}
```

### learn_rules_propose

**Назначение.** Предложить другой порог, лимит попыток или правило учёта и показать последствия. RULE-01–RULE-11, PASS-02, PASS-06–PASS-08, ATT-10, ATT-14, ATT-15, SCORE-05. Задача 24, последствия порога и правила учёта добавляют Задачи 25 и 26.

**Механизм и вызов.** Инструмент `learn_rules_propose`, класс «пишет»: сохраняет предложение, правил не меняет. **Подтверждение.** Здесь нет. Спрашивает и применяет `learn_proposal_confirm`: ученик видит прежние и новые правила, баллы, прогресс, прохождение и шаги, у которых меняется завершение, RULE-07.

**Вход** [LearnRulesProposeRequest](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | действующий курс | — | Курс |
| `reason` | `string` | да | 1–2 000 знаков | — | Почему, показывается ученику |
| `passThreshold` | `number` | одно из трёх | целое от 1 до максимума курса, PASS-07 | прежний | Порог в баллах |
| `attemptLimit` | `number \| null` | одно из трёх | целое от 1. `null` снимает лимит | прежний | Лимит на задание |
| `countingRule` | `'best' \| 'last'` | одно из трёх | — | прежнее | Правило учёта |

**Ответ.** [ProposalView](entities/changes.md#proposalview) с одной частью `rules`: в ней правила целиком, вместе с неизменными. `consequences` посчитаны на все попытки курса, RULE-05. Порог выше подготовленного максимума допустим: `thresholdReachable: false`, PASS-08. Агент говорит об этом до подтверждения, а страница «О курсе» показывает «Прохождение пока недостижимо» с обоими числами, PASS-13.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/invalid-input` | Не названо ни одно из трёх полей, число не целое | `issues` | Исправить |
| `dsh-learn/precondition-failed` | `plan-not-approved` — курс ещё черновик, его правила входят в план. `threshold-invalid`. `rules-invalid` — лимит недопустим или все значения уже действуют | `failedChecks` | По `detail` каждого условия |

**Влияние на данные.** **`proposals`**, затем `closure` прежнего предложения правил. [Применение](entities/persistence.md#курс-и-план): `confirmations`, `course_changes`, **`courses`**. Попытки не меняются, RULE-06, RULE-11.

**Повтор и одновременность.** То же содержание и основание возвращают открытое предложение. Другое закрывает прежнее. Если после показа вырос номер изменения курса, предложение закрыто; новые попытки только пересчитывают последствия, RULE-08.

**После изменения.** Сейчас событий нет. После применения — одно событие `course`. По нему панель перечитывает программу, показатели и открытый шаг: у задания другие `budget`, `countingRule`, `effective` и `warnBeforeSubmit`. Версия шага прежняя, поэтому текст на экране не меняется, STEP-20. Отдельных `progress` по шагам нет.

Вход `LearnRulesProposeRequest`:

```json
{
  "request": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "reason": "Ученик просит снять ограничение попыток",
    "attemptLimit": null
  }
}
```

Ответ `ProposalView`:

```json
{
  "proposalId": "a1b2c3d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "state": "shown",
  "parts": [
    { "kind": "rules", "rules": { "passThreshold": 30, "attemptLimit": null, "countingRule": "best" } }
  ],
  "reason": "Ученик просит снять ограничение попыток",
  "comparison": "Лимит попыток: было 5, станет без ограничений",
  "consequences": {
    "before": {
      "progressPercent": 25,
      "score": 2,
      "maxScore": 50,
      "preparedMaxScore": 20,
      "passThreshold": 30,
      "passed": false,
      "thresholdReachable": false
    },
    "after": {
      "progressPercent": 25,
      "score": 2,
      "maxScore": 50,
      "preparedMaxScore": 20,
      "passThreshold": 30,
      "passed": false,
      "thresholdReachable": false
    },
    "modules": [],
    "steps": [],
    "affectedAttempts": 0,
    "operationsToStop": [],
    "replacementsToClose": [],
    "unchanged": true
  },
  "failedChecks": [],
  "shownAt": "2026-12-24T12:30:00.000Z",
  "closeReason": null,
  "replacedBy": null,
  "canShowAgain": false
}
```

Ошибка:

```text
Error: dsh-learn/precondition-failed: 1 condition is not met. Next: propose a threshold from 1 to 50. Details: {"failedChecks":[{"code":"threshold-invalid","detail":"Threshold 60 is above the course maximum 50","moduleIds":[],"stepIds":[]}]}
```

### learn_regrade_propose:attempt

**Назначение.** Предложить новый результат одной открытой работы, если критерии и указания верны, а проверяющий ошибся в оценке. REGR-05–REGR-09, REGR-12–REGR-16, ATT-16, ATT-29, OPEN-14, OPEN-20. Задача 30.

**Механизм и вызов.** Вариант инструмента `learn_regrade_propose`, класс «пишет»: сохраняет предложение, результат не меняет. **Подтверждение.** Здесь нет, спрашивает `learn_proposal_confirm`. Ученик видит прежние и новые баллы по критериям, причину, влияние на задание, курс и прохождение, но не указания проверяющему.

**Вход** [LearnRegradeProposeAttemptRequest](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `kind` | `'attempt'` | да | — | — | Вариант |
| `courseId` | `CourseId` | да | действующий курс | — | Курс |
| `attempt.submissionId` | `SubmissionId` | да | оценённая открытая работа, любой версии задания | — | Попытка |
| `attempt.reason` | `string` | да | 1–2 000 знаков | — | Причина, останется в истории, REGR-08 |
| `attempt.criteria` | [CriterionAssessment](entities/practice.md#criterionassessment)`[]` | да | каждый критерий версии ровно один раз, баллы от 0 до предела, у критерия с пределом 0 задан `met` | — | Новая оценка целиком |

**Ответ.** [ProposalView](entities/changes.md#proposalview) с одной частью `regrade` из одного элемента: `before` и `after`. Сумму, успех и последствия считает сервер. Версии задания и проверки прежние, REGR-15.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/invalid-input` | Не хватает критерия, есть лишний, балл вне предела, новая оценка равна действующей. Отправка не открытая работа: у точной проверки ошибается ключ, а не оценка | `issues` | Исправить либо `learn_regrade_propose:check` |
| `dsh-learn/entity-not-found` | Отправки нет или у неё нет результата | `entity`, `id` | `learn_step_read:attempts` |

**Влияние на данные.** **`proposals`**, затем `closure` прежнего предложения о той же отправке. [Применение](entities/persistence.md#содержание-и-подготовка): `regrades`, `confirmations`, `course_changes`, **`courses`**. До последней записи действует прежний результат, REGR-21.

**Повтор и одновременность.** То же содержание — то же предложение. Повторное подтверждение ничего не меняет, REGR-14.

**После изменения.** После применения — события `course` и `progress`. Панель показывает исходный и новый результат, HIST-07.

Вход `LearnRegradeProposeAttemptRequest`:

```json
{
  "request": {
    "kind": "attempt",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "attempt": {
      "submissionId": "1d2c3b4a-5f6e-4d7c-8b9a-0f1e2d3c4b5a",
      "reason": "Вывод есть в последнем абзаце, проверка его пропустила",
      "criteria": [
        { "criterionId": "c-reason", "points": 1, "met": null, "explanation": "Обоснование через выбросы верно" },
        { "criterionId": "c-conclusion", "points": 1, "met": null, "explanation": "Вывод сделан в последнем абзаце" }
      ]
    }
  }
}
```

Ответ `ProposalView`:

```json
{
  "proposalId": "b2c3d4e5-6f7a-4b8c-9d0e-1f2a3b4c5d6e",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "state": "shown",
  "parts": [
    {
      "kind": "regrade",
      "items": [
        {
          "submissionId": "1d2c3b4a-5f6e-4d7c-8b9a-0f1e2d3c4b5a",
          "before": {
            "points": 1,
            "success": false,
            "checkVersion": 1,
            "message": "1 балл из 2. Нет вывода",
            "comment": null,
            "assessedBy": "agent",
            "correctParts": null,
            "wrongGapIds": null,
            "criteria": [
              { "criterionId": "c-reason", "points": 1, "met": true, "explanation": "Обоснование верно" },
              { "criterionId": "c-conclusion", "points": 0, "met": false, "explanation": "Вывода нет" }
            ],
            "code": null
          },
          "after": {
            "points": 2,
            "success": true,
            "checkVersion": 1,
            "message": "2 балла из 2. Условие выполнено",
            "comment": null,
            "assessedBy": "agent",
            "correctParts": null,
            "wrongGapIds": null,
            "criteria": [
              { "criterionId": "c-reason", "points": 1, "met": true, "explanation": "Обоснование через выбросы верно" },
              { "criterionId": "c-conclusion", "points": 1, "met": true, "explanation": "Вывод сделан в последнем абзаце" }
            ],
            "code": null
          },
          "reason": "Вывод есть в последнем абзаце, проверка его пропустила"
        }
      ]
    }
  ],
  "reason": "Вывод есть в последнем абзаце, проверка его пропустила",
  "comparison": "Попытка 1: было 1 из 2, станет 2 из 2",
  "consequences": {
    "before": {
      "progressPercent": 25,
      "score": 3,
      "maxScore": 50,
      "preparedMaxScore": 20,
      "passThreshold": 30,
      "passed": false,
      "thresholdReachable": false
    },
    "after": {
      "progressPercent": 27,
      "score": 4,
      "maxScore": 50,
      "preparedMaxScore": 20,
      "passThreshold": 30,
      "passed": false,
      "thresholdReachable": false
    },
    "modules": [],
    "steps": [
      {
        "stepId": "e1f2a3b4-5c6d-4e7f-8a9b-0c1d2e3f4a5b",
        "title": "Урок 2.1, шаг 4",
        "completedBefore": false,
        "completedAfter": true,
        "pointsBefore": 1,
        "pointsAfter": 2
      }
    ],
    "affectedAttempts": 1,
    "operationsToStop": [],
    "replacementsToClose": [],
    "unchanged": false
  },
  "failedChecks": [],
  "shownAt": "2026-12-24T13:00:00.000Z",
  "closeReason": null,
  "replacedBy": null,
  "canShowAgain": false
}
```

`modules` в примере сокращён до пустого списка.

Ошибка:

```text
Error: dsh-learn/invalid-input: 1 field is wrong. Next: assess every criterion of the exercise exactly once. Details: {"issues":[{"path":"request.attempt.criteria","reason":"required","limit":2}]}
```

### learn_regrade_propose:check

**Назначение.** Предложить исправленную проверку задания и пересмотр попыток, на которые повлияла ошибка. REGR-05–REGR-14, REGR-16–REGR-21, ADAPT-22, EX-37, SOL-11, VER-02, [вопрос 20](../business-logic/owner-questions.md#вопрос-20). Задача 30. Повторный запуск прошлых попыток с кодом, его длительность и предел — Задача 34.

**Механизм и вызов.** Вариант инструмента `learn_regrade_propose`, класс «пишет». До него агент создаёт черновик через `learn_module_write:step` с `change: "check-correction"` и проходит `learn_module_write:check`. **Подтверждение.** Здесь нет. `learn_proposal_confirm` задаёт два вопроса: об исправлении проверки и о пересмотре. Первое можно принять без второго, второе без первого — нет, REGR-17. Ключ и закрытые тесты ученику не показаны, REGR-16.

**Вход** [LearnRegradeProposeCheckRequest](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `kind` | `'check'` | да | — | — | Вариант |
| `courseId`, `stepId` | `CourseId`, `StepId` | да | действующая версия задания готового модуля | — | Какая проверка |
| `draftId` | `StepDraftId` | да | черновик этого шага с `check-correction`, проверка пройдена | — | Исправленная проверка вместе с разбором |
| `reason` | `string` | да | 1–2 000 знаков | — | Что было не так, без раскрытия ключа |
| `attempts` | `RegradeInput[]` | да | у открытой работы — оценённые попытки этой версии задания без повторов, у остальных типов — пустой список | — | Новые оценки. Правила элемента — как у [`learn_regrade_propose:attempt`](#learn_regrade_proposeattempt) |

**Как получаются новые результаты.** Точную проверку сервер повторяет сам по снимкам всех попыток этой версии задания. Код и SQL запускаются заново на [сервере выполнения](#сервер-выполнения), по одному запуску на попытку; это не попытки ученика. Это долгая работа: двадцать попыток на TypeScript занимают 3–6 минут. Открытые работы оценивает агент, а работа, которой нет в `attempts`, сохраняет результат.

**Прежняя версия задания.** Её точную проверку исправить нельзя, REGR-22: новых отправок она не оценивает, а её попытки в баллы не входят, HIST-06. Агент объясняет ошибку, результат в истории остаётся. Если та же ошибка есть в действующей версии, исправляется действующая. Открытую работу прежней версии пересматривает [`learn_regrade_propose:attempt`](#learn_regrade_proposeattempt).

**Что входит в предложение.** Только попытки, у которых результат меняется. Отправка со сбоем самой проверки, `checker-error` или `formula-undecided`, не пересматривается: результата у неё нет, и ученик затем отправляет ответ снова, REGR-23. Если то же исправление меняет результат других попыток этой версии, они входят в предложение, REGR-11. Таких нет — в нём одна часть `check`. Если за время запусков оценена ещё одна попытка этой версии, сервер проверяет и её, а затем записывает предложение.

**Ответ.** [CheckCorrectionResult](entities/practice.md#checkcorrectionresult).

- **Попыток с кодом и SQL у этой версии нет** — сразу `proposal`: [ProposalView](entities/changes.md#proposalview) с частью `check` и, если результат меняется, частью `regrade`. Новый `checkVersion` и номер состава уже названы.
- **Такие попытки есть** — сразу `operation` вида `attempt-recheck`, вопроса перед ней нет: запуски местные, бесплатные и ничего не меняют. Ход — `partCounts`, по части на попытку. Его читает [`learn_course_read:operations`](creation-course.md#learn_course_readoperations), останавливает [`learn_stop:operation`](creation-course.md#learn_stopoperation). В конце сервер ещё раз проверяет условия, пишет предложение и называет его в `outcome.proposalId`. Дальше — `learn_proposal_confirm`, как обычно.

Принятые, но не оценённые отправки получат новую проверку сами, EX-37, REGR-19.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/precondition-failed` | `publication-check-failed` — черновик не проверен или проверено другое содержание. `environment-not-ready` — код нельзя перепроверить: среда не готова. `step-changed` — действующий шаг исправили после записи черновика. `replacement-awaiting-decision` — [собранная замена](entities/changes.md#собранная-замена) этого модуля ждёт решения: новый состав закрыл бы её | `failedChecks` | `learn_module_write:check` либо восстановить среду. Прочитать шаг и записать новый черновик. О замене спросить ученика: принять или отказаться, черновики после отказа целы. Пересмотр одних попыток, `learn_regrade_propose:attempt`, замену не закрывает и доступен сразу |
| `dsh-learn/operation-state-conflict` | По этому шагу уже идёт повторная проверка с другим черновиком | `operationId`, `state`, `executor`, `allowedActions` | Дождаться конца или остановить её |
| `dsh-learn/invalid-input` | Черновик другого вида или шага, `attempts` у точной проверки, негодная оценка | `issues` | Исправить |
| `dsh-learn/entity-not-found` | Черновика или отправки нет | `entity`, `id` | Создать черновик, прочитать попытки |

**Влияние на данные.** Файлы, `exercise_checks`, `compositions`, **`proposals`**, как [сборка замены](entities/persistence.md#содержание-и-подготовка). Применение обеих частей: `regrades`, `confirmations`, `course_changes`, **`courses`**. Модулю назначается новый состав, REGR-20.

**Конец операции без предложения.** Остановка, перезапуск DSH, технический сбой одного запуска (`environment-error`, названа попытка) или сменившиеся условия (`conditions-changed`). Все результаты остаются прежними. Исходы отдельных запусков не хранятся, поэтому продолжения нет: тот же вызов начинает новую операцию, прежняя закрывается как `restarted`. На шаг идёт одна такая операция: тот же вызов возвращает её, другой черновик получает `operation-state-conflict`.

**Повтор и одновременность.** То же содержание и те же оценённые попытки — то же предложение, без новых запусков. Остановка хода до решающей записи не оставляет предложения. Попытка, оценённая после создания предложения (`gradedAt` позже `createdAt`), в нём не учтена, а REGR-11 требует показать её вместе с остальными. Поэтому `learn_proposal_confirm` закрывает такое предложение с причиной `outdated` и отвечает `course-changed`, а новый вызов с тем же содержанием проверяет все попытки снова и создаёт новое.

**После изменения.** После применения — `course` и `progress`. При отказе от первой части агент говорит, что ошибка останется, REGR-18.

Вход `LearnRegradeProposeCheckRequest`:

```json
{
  "request": {
    "kind": "check",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70",
    "draftId": "c3d4e5f6-7a8b-4c9d-8e0f-2a3b4c5d6e7f",
    "reason": "Проверка не учитывала погрешность, названную в условии",
    "attempts": []
  }
}
```

Попыток с кодом у этой версии нет.

Ответ `CheckCorrectionResult`:

```json
{
  "proposal": {
    "proposalId": "d4e5f6a7-8b9c-4d0e-8f1a-3b4c5d6e7f80",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "state": "shown",
    "parts": [
      {
        "kind": "check",
        "corrections": [
          { "stepId": "c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70", "stepVersion": 2, "checkVersion": 2 }
        ],
        "compositions": [{ "moduleId": "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "compositionNumber": 3 }]
      }
    ],
    "reason": "Проверка не учитывала погрешность, названную в условии",
    "comparison": "Новые ответы оцениваются с погрешностью из условия. Прежние результаты не меняются",
    "consequences": {
      "before": {
        "progressPercent": 25,
        "score": 2,
        "maxScore": 50,
        "preparedMaxScore": 20,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": false
      },
      "after": {
        "progressPercent": 25,
        "score": 2,
        "maxScore": 50,
        "preparedMaxScore": 20,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": false
      },
      "modules": [],
      "steps": [],
      "affectedAttempts": 0,
      "operationsToStop": [],
      "replacementsToClose": [],
      "unchanged": true
    },
    "failedChecks": [],
    "shownAt": "2026-12-24T13:10:00.000Z",
    "closeReason": null,
    "replacedBy": null,
    "canShowAgain": false
  },
  "operation": null
}
```

Ошибка:

```text
Error: dsh-learn/precondition-failed: 1 condition is not met. Next: run learn_module_write check for this draft and fix what it reports. Details: {"failedChecks":[{"code":"publication-check-failed","detail":"The draft has no passed check of its current content","moduleIds":[],"stepIds":["c8d2e3f4-1a5b-4c7d-9e0f-2b3c4d5e6f70"]}]}
```

## Файл ответа

### uploadAttachment

**Назначение.** Передать файл ответа и сохранить его копию. FILE-01–FILE-08, FILE-15, FILE-18, FILE-20, FILE-21. Задача 28.

**Механизм и вызов.** HTTP `PUT /dsh-learn/attachments/{courseId}/{stepId}/{attachmentId}`, панель владельца, [проверки маршрута](conventions.md#проверки-маршрута). HTTP нужен ради потока байтов. **Подтверждение.** Не нужно: прикрепление не отправляет работу, FILE-05.

**Вход.** До запроса панель сохраняет `attachmentId` в черновике, [порядок приёма](conventions.md#приём-файла-ответа). Тело — байты файла без обёртки.

| Где | Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| путь | `courseId`, `stepId` | UUID | да | открытая работа, которая принимает файл | — | Где |
| путь | `attachmentId` | UUID | да | создаёт панель, у другого файла другой | — | Ключ повтора |
| адрес | `stepVersion` | целое | да | действующая версия | — | Версия задания |
| адрес | `fileName` | строка в кодировке URL | да | 1–255 знаков, без пути, расширение из `fileRules.extensions` | — | Имя для показа |
| заголовок | `Content-Length` | целое | да | от 1 до `fileRules.maxBytes` | — | Размер |
| заголовок | `Content-Type` | строка | нет | — | `application/octet-stream` | Подсказка. Тип решают расширение и первые байты |

**Ответ.** `200` и [AttachmentView](entities/practice.md#attachmentview) со `state: "ready"` и ссылкой `file`.

| HTTP | Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- | --- |
| `400` | `dsh-learn/invalid-input` | Нет параметра или `Content-Length`, неверный идентификатор | `issues` | Ошибка панели |
| `400` | `dsh-learn/upload-rejected`, `incomplete` | Пришло меньше байтов, чем заявлено, или файл пуст | `reason`, `allowedExtensions`, `maxBytes`, `pages` | `getAttachment`, затем `PUT` с тем же идентификатором |
| `413` | `dsh-learn/upload-rejected`, `too-large` | Больше предела, в том числе во время приёма | то же | Другой файл или текст |
| `415` | `dsh-learn/upload-rejected`, `format` | Расширение или содержимое не разрешены, задание не принимает файл | то же, без файла список пуст | Другой файл или текст |
| `415` | `dsh-learn/upload-rejected`, `no-text` | В PDF есть страница с изображением, с которой не прочитана ни одна буква, хотя бы одна: по части страниц работа не оценивается. Или во всём файле нет ни одной буквы, FILE-22, OPEN-04 | то же, `pages` — номера таких страниц, до 20. У файла без букв список пуст | «Страницы 3 и 7 — изображения без текста». Другой файл или текст |
| `415` | `dsh-learn/upload-rejected`, `unreadable` | PDF защищён паролем или повреждён, текст не в UTF-8 | то же | Другой файл или текст |
| `413` | `dsh-learn/upload-rejected`, `too-much-text` | Текста в файле больше, чем в ответе текстом: 200 000 знаков | то же | Сократить работу |
| `409` | `dsh-learn/step-version-outdated` | Действует другая версия задания | `stepId`, `requestedVersion`, `currentVersion` | `getStep` |
| `409` | `dsh-learn/upload-in-progress` | Файл ещё передаёт другой запрос | `attachmentId` | `getAttachment` |
| `404` | `dsh-learn/entity-not-found` | Шага нет, идентификатор занят другим шагом | `entity`, `id` | Новый идентификатор |
| `507` | `dsh-learn/write-failed` | Нет места | `reason` | Повторить после освобождения места |

Попытка не расходуется, FILE-08. Текстовый черновик цел, FILE-06.

**Чтение текста.** Сервер извлекает текст до того, как копия станет `ready`, в отдельном потоке с пределом 30 секунд: иначе негодный файл обнаружился бы только при проверке. Не уложился — `unreadable`. Распознавания нет. Страница с текстом ученика принимается, какой бы большой ни была картинка на ней: проверяющий её не видит, и панель говорит об этом до отправки. Пустая страница без изображения допустима, если буквы есть на других. Это нарочно отличается от чтения материалов курса, где страница, наполовину занятая картинкой, распознаётся: там важно не потерять содержание источника, а здесь — не отклонить работу из-за схемы, FILE-22. Числа и причины — предложение.

**Влияние на данные.** `attachments` в состоянии `uploading`, временный файл, постоянное имя, `course_files`, **`attachments`** в состоянии `ready`, [порядок](entities/persistence.md#обучение). При отказе после начала приёма — `error`, временный файл удалён.

**Повтор и одновременность.** Готовая копия возвращается без чтения тела, даже если имя в адресе другое, FILE-10. Обрыв закрывает приём, продолжить с середины нельзя. После перезапуска DSH недописанный файл убран, состояние — `error`. Если ученик уже выбрал другой файл, опоздавшее завершение форму не меняет: черновик называет новый `attachmentId`, FILE-21.

**После изменения.** Событий нет: файл виден по черновику.

Запрос:

```http
PUT /dsh-learn/attachments/3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90/e1f2a3b4-5c6d-4e7f-8a9b-0c1d2e3f4a5b/7f8e9d0c-1b2a-4c3d-8e4f-5a6b7c8d9e0f?stepVersion=1&fileName=essay.md
Content-Length: 5321
Content-Type: text/markdown
```

Ответ `AttachmentView`:

```json
{
  "attachmentId": "7f8e9d0c-1b2a-4c3d-8e4f-5a6b7c8d9e0f",
  "fileName": "essay.md",
  "byteSize": 5321,
  "mediaType": "text/plain",
  "state": "ready",
  "errorReason": null,
  "file": {
    "fileId": "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e",
    "url": "/dsh-learn/files/3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90/2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e",
    "fileName": "essay.md",
    "mediaType": "text/plain",
    "byteSize": 5321,
    "downloadable": true
  }
}
```

Ошибка `dsh-learn/upload-rejected`:

```json
{
  "error": {
    "code": "dsh-learn/upload-rejected",
    "message": "The file format is not accepted by this exercise",
    "details": { "reason": "format", "allowedExtensions": [".txt", ".md", ".pdf"], "maxBytes": 10485760, "pages": [] }
  }
}
```

### getAttachment

**Назначение.** Узнать, сохранилась ли копия файла, не передавая его снова. FILE-03, FILE-09–FILE-12, FILE-19, FILE-20. Задача 28.

**Механизм и вызов.** RPC `dsh-learn/getAttachment`, панель: после перезагрузки, обрыва и по «Проверить прикрепление». **Подтверждение.** Не нужно, это чтение.

**Вход** [GetAttachmentRequest](operations.md#задания-и-ответы): `courseId`, `stepId`, `attachmentId` из черновика. Все обязательны.

**Ответ.** [AttachmentView](entities/practice.md#attachmentview).

| `state` | Что это значит | Что делает панель |
| --- | --- | --- |
| `uploading` | Файл передаётся сейчас | Ждёт и спрашивает снова, отправка закрыта |
| `ready` | Копия на диске, размер сошёлся | Открывает отправку |
| `error` | Передача оборвалась или файл отклонён, причина в `errorReason` | Предлагает повтор, другой файл, текст |
| `unavailable` | Копия была, но файл пропал или изменён | Просит выбрать файл заново, FILE-11 |

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/entity-not-found` | Сервер файла не видел | `entity: "attachment"`, `id` | `PUT` с тем же идентификатором, если файл ещё выбран. Иначе выбрать заново |

**Влияние на данные.** Нет: `unavailable` вычисляется при чтении и в записи не хранится. Копия вернулась — состояние снова `ready`. **Повтор и одновременность.** Безопасен. **После изменения.** Событий нет.

Запрос `GetAttachmentRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "e1f2a3b4-5c6d-4e7f-8a9b-0c1d2e3f4a5b",
  "attachmentId": "7f8e9d0c-1b2a-4c3d-8e4f-5a6b7c8d9e0f"
}
```

Ответ `AttachmentView`:

```json
{
  "ok": true,
  "value": {
    "attachmentId": "7f8e9d0c-1b2a-4c3d-8e4f-5a6b7c8d9e0f",
    "fileName": "essay.md",
    "byteSize": 5321,
    "mediaType": "text/plain",
    "state": "error",
    "errorReason": "Передача прервана",
    "file": null
  }
}
```

Ошибка `dsh-learn/entity-not-found`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/entity-not-found",
    "message": "The attachment is unknown",
    "details": { "entity": "attachment", "id": "7f8e9d0c-1b2a-4c3d-8e4f-5a6b7c8d9e0f" }
  }
}
```

## Пробный запуск

### startTrialRun

**Назначение.** Выполнить текущий код на своём вводе или запрос SQL на данных примера без попытки. CODE-01–CODE-03, CODE-08, CODE-12, CODE-18, CODE-21, CODE-23, CODE-36, LIMIT-05–LIMIT-07, SQL-01, SQL-02, SQL-05, UNAV-09, ATT-13. Задача 57, отказы — 33, SQL — 51.

**Механизм и вызов.** RPC `dsh-learn/startTrialRun`, панель. Программы Exercism такого запуска не дают: это отдельный режим [сервера выполнения](#putrun) и возможность профиля `trialRun`. Код запускается как программа вместе со служебными файлами задания: функция сама ничего не печатает, вывод ученик добавляет в код. **Подтверждение.** Нажатие и есть решение.

**Вход** [StartTrialRunRequest](operations.md#задания-и-ответы).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `courseId`, `stepId` | `CourseId`, `StepId` | да | задание `code` или `sql` | — | Где |
| `stepVersion` | `number` | да | действующая версия | — | Показанная версия |
| `runId` | `TrialRunId` | да | UUID, новый на каждое нажатие | — | Ключ повтора |
| `languageProfileId` | `LanguageProfileId` | да | язык этого задания, `trialRunSupported` | — | Язык. Исполняющий профиль [выбирает сервер](entities/practice.md#languageprofilerecord) |
| `code` | `string` | да | не пуст, до 256 КиБ | — | Программа или запрос |
| `input` | `string` | да | до 64 КиБ, у SQL — пустая строка | — | Стандартный ввод |

**Где запуск доступен.** `trialRunSupported` ставит сервер при подготовке: профиль умеет `trialRun`, и контрольное решение задания запустилось как программа, то есть исход запуска `program` не `phase: "compile"`. Решение Go в пакете без `main` программой не запускается, и кнопки у такого языка нет. Чтобы она была, агент готовит задание в `package main`: тесты Exercism с ним работают.

Отметка хранится в версии задания и не меняется, а профиль на этом компьютере может быть другим: курс установлен из пакета или язык обновлён. Поэтому `getStep` отдаёт `trialRunSupported: true`, только если отметка стоит и у профиля, который [выполнит код](entities/practice.md#languageprofilerecord), `trialRun` равен `true`. Иначе кнопки «Запустить код» нет, отправка доступна, а `startTrialRun` для этого языка отвечает `dsh-learn/invalid-input`. Готового профиля нет — остаётся отметка, а запуск закрывает `practice` с причиной.

**Ответ.** [TrialRunView](entities/practice.md#trialrunview) со `state: "running"`. Ожидание в очереди сервера выполнения тоже `running`. Закрытые тесты в запуске не участвуют.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/practice-unavailable` | Запустить заведомо нельзя | [`reason`](#причины-недоступности) | Назвать причину, код и ввод сохранены |
| `dsh-learn/run-in-progress` | В шаге идёт другой запуск, в том числе из другой панели | `runId` | `getTrialRun` с ним |
| `dsh-learn/step-version-outdated` | Действует другая версия | `stepId`, `requestedVersion`, `currentVersion` | `getStep` |
| `dsh-learn/invalid-input` | Код пуст или длинен, язык чужой или без пробного запуска, ввод у SQL | `issues` | Исправить |
| `dsh-learn/wrong-step-kind` | Не код и не SQL | `stepId`, `kind` | Ошибка панели |

Сервер выполнения отказал уже после ответа — это не ошибка, а `state: "not-started"`.

**Влияние на данные.** Записей нет. Последний запуск каждого шага лежит в памяти сервера, новый заменяет законченный. Черновик сохраняет `saveDraft`.

**Повтор и одновременность.** Тот же `runId` возвращает состояние того же запуска. Проверка отправки запуску не мешает, и наоборот. Исчерпанный лимит не мешает. После перезапуска DSH запуска нет, контейнер убирает [уборка при старте](#восстановление-и-уборка).

**После изменения.** Событие `trial-run` на каждое состояние.

Запрос `StartTrialRunRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "f0a1b2c3-4d5e-4f60-8172-93a4b5c6d7e8",
  "stepVersion": 1,
  "runId": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
  "languageProfileId": "python-3.13-r1",
  "code": "print(int(input()) * 2)\n",
  "input": "21\n"
}
```

Ответ `TrialRunView`:

```json
{
  "ok": true,
  "value": {
    "runId": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
    "stepId": "f0a1b2c3-4d5e-4f60-8172-93a4b5c6d7e8",
    "languageProfileId": "python-3.13-r1",
    "state": "running",
    "output": "",
    "error": null,
    "outputTruncated": false,
    "table": null
  }
}
```

Ошибка `dsh-learn/practice-unavailable`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/practice-unavailable",
    "message": "The execution server does not respond",
    "details": { "reason": "server-not-responding" }
  }
}
```

### getTrialRun

**Назначение.** Прочитать состояние и вывод пробного запуска. [Состояния запуска](../business-logic/code-practice.md#состояния-запуска), CODE-02, CODE-18, CODE-27, CODE-29, CODE-36, SQL-02. Задача 57.

**Механизм и вызов.** RPC `dsh-learn/getTrialRun`, панель: по событию `trial-run`, после обрыва и открытия шага. `runId` панель хранит в `sessionStorage` вкладки, пока запуск не закончен. Его там нет — форма готова, а идущий запуск назовёт `dsh-learn/run-in-progress`. **Подтверждение.** Не нужно, это чтение.

**Вход** [GetTrialRunRequest](operations.md#задания-и-ответы): `courseId`, `stepId`, `runId`. Все обязательны.

**Ответ.** [TrialRunView](entities/practice.md#trialrunview).

| `state` | `output` | `error` | `table` |
| --- | --- | --- | --- |
| `running` | пусто | `null` | `null` |
| `finished` | вывод, затем поток ошибок, если он не пуст | `null` | у SQL — таблица |
| `compile-error` | пусто | сообщение компилятора, у SQL — ошибка синтаксиса | `null` |
| `runtime-error` | что успело напечататься | поток ошибок, у SQL — ошибка на данных примера | `null` |
| `time-limit`, `memory-limit` | что успело напечататься | `null`, текст даёт панель по `state` | `null` |
| `not-started` | пусто | `null` | `null` |

Управляющие коды и пути контейнера удалены, вывод показывается как текст.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/entity-not-found` | Запуска нет: DSH перезапущен, запуск заменён или запрос не дошёл | `entity: "trial-run"`, `id` | Форма готова, код и ввод целы. Новое нажатие — новый `runId` |

**Влияние на данные.** Нет. **Повтор и одновременность.** Безопасен. **После изменения.** Событий нет.

Запрос `GetTrialRunRequest`:

```json
{
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "f0a1b2c3-4d5e-4f60-8172-93a4b5c6d7e8",
  "runId": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d"
}
```

Ответ `TrialRunView`:

```json
{
  "ok": true,
  "value": {
    "runId": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
    "stepId": "f0a1b2c3-4d5e-4f60-8172-93a4b5c6d7e8",
    "languageProfileId": "python-3.13-r1",
    "state": "finished",
    "output": "42\n",
    "error": null,
    "outputTruncated": false,
    "table": null
  }
}
```

Ошибка `dsh-learn/entity-not-found`:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/entity-not-found",
    "message": "The trial run is unknown",
    "details": { "entity": "trial-run", "id": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d" }
  }
}
```

## Практика, среда и языки

Выбор ученика и готовность среды — разные вещи, ENV-11, UNAV-01. Выбор пишет `learn_learner_write:practice`, среду меняет `learn_environment_change`. Одна среда обслуживает все курсы профиля DSH, ENV-19.

### Причины недоступности

В планируемом поведении плагина причины одинаковы у `ExerciseView.practice`, отказа `submitAnswer` и ошибки `startTrialRun`. Действует первая сверху, UNAV-09.

| Порядок | `PracticeUnavailableReason` | Когда |
| --- | --- | --- |
| 1 | `practice-unanswered` | Выбора нет |
| 2 | `practice-disabled` | Выбор «отключено», даже если среда готова, ENV-17 |
| 3 | `environment-not-installed` | Среда не установлена, удаляется или в ошибке: `not-installed`, `removing`, `error`. При `installing`, `verifying`, `awaiting-continuation` и `halted` — только если нужный язык ещё не `ready`: готовые языки работают, пока другой ставится, обновляется или чинится, ENV-12 |
| 4 | `environment-outdated` | Среда установлена прежней версией DSH Learn: у сервера выполнения другая `apiVersion` |
| 5 | `server-not-responding` | Среда есть, но сервер выполнения или Docker не отвечает |
| 6 | `limits-not-verified` | Закрыт общий запрет выпуска на отправку и пробный запуск, LIMIT-13, LIMIT-18 |
| 7 | `language-not-installed` | Записи о профиле этого языка нет или он ещё ставится, `installing`. Так бывает после установки пакета |
| 8 | `language-removed` | Язык удалён, `absent`, или удаляется |
| 9 | `language-profile-broken` | Профиль в состоянии `error` |

**Общий запрет.** Сейчас частный интерфейс сервера выполнения обслуживает только статус и изменения среды: запуска кода ученика через него ещё нет. [Задача 32](../../.scratch/dsh-learn-roadmap/issues/32-run-submit-code.md#acceptance-criteria) вводит в сервере плагина один закрытый запрет LIMIT-18 на передачу запусков ученика; пробный запуск из [Задачи 57](../../.scratch/dsh-learn-roadmap/issues/57-trial-run.md#acceptance-criteria) соблюдает тот же запрет. Пока он закрыт, `ExerciseView.practice`, `submitAnswer` и `startTrialRun` отвечают `limits-not-verified`, если выше в таблице нет другой причины, и на сервер выполнения не уходит ни один запуск ученика. Настройки и переменной окружения, которые его снимают, нет: открытое значение передаёт только тест, когда создаёт службу, и отдельная точка входа стенда. В пакет она не входит, это проверяет тест архива. Только [Задача 33](../../.scratch/dsh-learn-roadmap/issues/33-runner-unavailable-limits.md#acceptance-criteria) откроет запрет тем же изменением, которое приносит доказательства ограничений для выпуска (LIMIT-13, LIMIT-17). Ни готовый профиль, ни смена версии Docker не меняют этот запрет.

Когда эти операции появятся, перед приёмом отправки и пробным запуском сервер плагина будет спрашивать [`getStatus`](#getstatus), а не полагаться на сохранённую запись. До переключения при обновлении работает прежний профиль, если старый сервер совместим.

### learn_profile_read:practice

**Назначение.** Прочитать выбор практики, готовность среды и языков, доступные языки и задания, которым нужна среда. ENV-09, ENV-24–ENV-26, LANG-06, LANG-10, LIMIT-15, GENX-01, UNAV-01, UNAV-02, PLAT-05. Задача 14.

**Механизм и вызов.** Вариант инструмента `learn_profile_read`, класс «читает». **Подтверждение.** Не нужно.

**Вход** [LearnProfileReadPracticeRequest](tools.md#чтение): только `view: "practice"`.

**Ответ.** [PracticeView](entities/practice.md#practiceview).

- Задача 31 добавит чтение состояния `environment` на момент вызова, если выбор «включено»: [`getStatus`](#getstatus) с ожиданием до 2 секунд. По правилу Задачи 33, если совместимый сервер и Docker снова доступны и статус показывает готовые профили, недоступная среда становится `ready` или `partially-ready` без вопроса: ничего не чинилось. Смена только версии доступного Docker не меняет готовность или время контрольных запусков и не начинает изменение, ENV-36. При других выборах Docker не опрашивается, ENV-06.
- `pendingChange` — идущее или прерванное изменение. По нему агент следит за установкой.
- `availableLanguages` — языки, для которых у плагина есть готовое решение и которых нет среди готовых. Языка здесь нет — решения нет, LANG-06.
- `affected` — задания с кодом и SQL готовых модулей по курсам. Агент показывает их до отключения практики.
- Отпечатка образа, команд и адреса сервера в ответе нет, ENV-22.

**Ошибки.** Своих нет. Недоступный сервер — значение `environment: "unavailable"` с `reason`.

**Влияние на данные.** Если состояние изменилось, обновляется `execution_environment`. **Повтор и одновременность.** Безопасен. **После изменения.** Событие `practice`, если состояние изменилось.

Вход `LearnProfileReadPracticeRequest`:

```json
{ "request": { "view": "practice" } }
```

Ответ `PracticeView`:

```json
{
  "choice": "enabled",
  "asked": true,
  "environment": "partially-ready",
  "reason": "Go: контрольный запуск не прошёл",
  "pendingChange": null,
  "languages": [
    {
      "languageProfileId": "python-3.13-r1",
      "language": "python",
      "version": "3.13",
      "state": "ready",
      "reason": null,
      "capabilities": { "trialRun": true, "unitTests": true, "outputComparison": false, "queries": false },
      "limits": {
        "timeMs": 20000,
        "cpus": 1,
        "memoryBytes": 536870912,
        "processes": 128,
        "files": 1000,
        "diskBytes": 268435456,
        "outputBytes": 65536, "reportBytes": 1048576
      },
      "emulated": false
    },
    {
      "languageProfileId": "go-1.27-r1",
      "language": "go",
      "version": "1.27",
      "state": "error",
      "reason": "Контрольный запуск не прошёл",
      "capabilities": { "trialRun": true, "unitTests": true, "outputComparison": false, "queries": false },
      "limits": {
        "timeMs": 60000,
        "cpus": 1,
        "memoryBytes": 1073741824,
        "processes": 256,
        "files": 20000,
        "diskBytes": 536870912,
        "outputBytes": 65536, "reportBytes": 4194304
      },
      "emulated": false
    }
  ],
  "availableLanguages": [
    {
      "languageProfileId": "go-1.27-r1",
      "language": "go",
      "version": "1.27",
      "capabilities": { "trialRun": true, "unitTests": true, "outputComparison": false, "queries": false },
      "emulated": false
    }
  ],
  "affected": [
    {
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "title": "Python с нуля",
      "stepIds": ["f0a1b2c3-4d5e-4f60-8172-93a4b5c6d7e8"]
    }
  ]
}
```

Числа `limits` — пример, их утверждает Задача 03. Ошибка:

```text
Error: dsh-learn/storage-unavailable: the storage cannot be read. Next: tell the learner and call again later. Details: {"reason":"read-failed"}
```

### learn_learner_write:practice

**Назначение.** Записать, нужны ли ученику задания с движком. ONB-02–ONB-10, DIAG-36, ENV-02–ENV-07, ENV-11, ENV-14–ENV-17, ENV-30, ENV-32, LANG-05. Задача 14.

**Механизм и вызов.** Вариант инструмента `learn_learner_write`, класс «пишет». **Подтверждение.** Не нужно: записывается ответ ученика, вернуть его можно в любой момент. До отключения агент показывает `affected`. Согласием на установку запись не считается, о ней спросит `learn_environment_change:install`.

**Вход** [LearnLearnerWritePracticeRequest](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `kind` | `'practice'` | да | — | — | Вариант |
| `choice` | [PracticeChoice](entities/common.md#practicechoice) | да | — | — | Ответ ученика. `unanswered` — вопрос задан, ответа нет. Это не отказ и не согласие, ONB-06, ONB-63 |

**Ответ.** [PracticeView](entities/practice.md#practiceview). `enabled` ничего не ставит. Уже установленная среда запускается при [штатном допуске](#доступ-и-транспорт), ENV-35.

**Ошибки.** Своих нет. Неизвестное значение — `dsh-learn/invalid-input`.

**Влияние на данные.** Одна запись **`practice_choice`**. При `unanswered` прежний ответ действует, запись не меняется; если её не было, она появляется со значением `unanswered`, и `asked` становится `true`: по ней следующие чаты не повторяют первую настройку. `unanswered` среду не меняет и идущую установку не останавливает.

При `disabled` идущее изменение сервер затем останавливает через [`stopChange`](#stopchange), поставленное остаётся:

| Что шло | После отключения |
| --- | --- |
| `install`, `restore` | Среда `halted` |
| `add-language` | Язык `error` «установка остановлена», остальные прежние |
| `update`, `update-language` | Действует прежняя версия, новая не включается |
| `remove`, `remove-language` | Удаление продолжается |

Готовая среда, уроки и попытки при отключении не меняются. Начатая проверка заканчивается, новые закрыты.

**Повтор и одновременность.** То же значение ничего не меняет. Две беседы — действует последний ответ.

**После изменения.** Событие `practice`. После `unanswered` его нет: выбор не изменился. После `enabled` агент предлагает установку. Если среда `halted`, он сразу повторяет вариант `learn_environment_change` из `pendingChange`: согласие уже есть, и установка продолжается с незавершённой части без второго вопроса, ENV-12. После `disabled` ничего не удаляется.

Вход `LearnLearnerWritePracticeRequest`:

```json
{ "request": { "kind": "practice", "choice": "enabled" } }
```

Ответ `PracticeView`:

```json
{
  "choice": "enabled",
  "asked": true,
  "environment": "not-installed",
  "reason": null,
  "pendingChange": null,
  "languages": [],
  "availableLanguages": [
    {
      "languageProfileId": "python-3.13-r1",
      "language": "python",
      "version": "3.13",
      "capabilities": { "trialRun": true, "unitTests": true, "outputComparison": false, "queries": false },
      "emulated": false
    }
  ],
  "affected": []
}
```

Ошибка:

```text
Error: dsh-learn/invalid-input: 1 field is wrong. Next: ask the learner; no answer is unanswered, not a refusal. Details: {"issues":[{"path":"request.choice","reason":"unknown-value","limit":null}]}
```

### Общее для изменений среды

Семь вариантов `learn_environment_change` для среды выполнения описывают планируемый порядок работы плагина в Задачах 31, 33 и 35 поверх частного интерфейса статуса и изменений. Готовность языка в этих переходах не отменяет [общий запрет](#причины-недоступности) на запуск кода ученика. Среда обработки материалов отдельна, MENV-02, её четыре варианта — в [материалах](creation-materials.md#learn_environment_changeinstall-processing). Ниже у каждого — только отличия.

**Механизм и вызов.** Инструмент `learn_environment_change`, класс «спрашивает». Меняют среду только по просьбе ученика, в панели форм нет, ENV-18.

**Порядок.**

1. Незавершённое такое же изменение продолжается без второго вопроса, ENV-12. Уже достигнутое состояние — итог `already-applied`, вопроса нет.
2. Проверяются условия. Идёт другое изменение — `dsh-learn/environment-busy`, ENV-24. Прерванное изменение среду не занимает: оно лежит в `pendingChange`, но ничего не выполняется. Так бывает в состояниях `awaiting-continuation`, `halted`, `error` и после прерванного обновления. Другое изменение заменяет его после согласия ученика, поставленные части остаются. Прерванное удаление только продолжают.
3. Сервер спрашивает ученика, [вопрос DSH](conventions.md#вопрос-dsh). Текст составлен из [EnvironmentChangePreview](entities/practice.md#environmentchangepreview): что изменится, загрузки и их размер, затронутые курсы и задания, число идущих проверок. Вопрос один, `part: "main"`.
4. После согласия сервер просит разрешение DSH, `ctx.approval.request`, ENV-08. Согласие и разрешение друг друга не заменяют.
5. Условия проверяются снова. Последствия изменились — итог `consequences-changed`, ничего не сделано.
6. Пишутся `confirmations`, затем **`execution_environment`** с `pendingChange` и новым состоянием. С этого мига изменение начато.

   | Изменение | Состояние среды, пока оно идёт |
   | --- | --- |
   | `install`, `restore` | `installing`, затем `verifying`, если нужны контрольные запуски устанавливаемых или восстанавливаемых профилей. Языки, которые уже `ready`, работают |
   | `update` | `updating`, до переключения работает прежняя совместимая версия. При другой `apiVersion` код до переключения не проверяется |
   | `add-language`, `update-language`, `remove-language` | Прежнее, `ready` или `partially-ready`: остальные языки работают. Меняется состояние одного языка |
   | `remove` | `removing` |

7. Инструмент отвечает `applied`, не дожидаясь конца: загрузка образов бывает долгой. Дальше сервер плагина ведёт [изменение на сервере выполнения](#putchange), отмечает `completedParts` и посылает события `practice`.
8. Конец: `language_profiles`, затем `execution_environment` без `pendingChange`. Порядок записей при обновлении среды — в [`update`](#learn_environment_changeupdate). Не прошёл язык — `error` у этого языка, LANG-09. Если сервер работает и есть готовые профили, среда `ready` или `partially-ready` с причиной. Если сервер не удалось поставить или запустить либо нет ни одного готового профиля, итог установки — `error`, восстановления — `unavailable` с причиной.

**Язык с ошибкой.** Повторить один язык — `add-language` с ним, все сразу и сам сервер — `restore`. Оба ставят только незаконченное: скачанные части образа остаются, контрольные запуски идут заново. Вопрос ученику задаётся снова: прежнее изменение закончилось.

**Ответ.** [ConfirmationOutcome](entities/changes.md#confirmationoutcome). `practice` — состояние после ответа, `proposal`, `operation`, `queue`, `changeNumber` и `processingEnvironment` всегда `null`. `applied` значит «изменение начато»: чем оно кончилось, говорит [`learn_profile_read:practice`](#learn_profile_readpractice). Отказ ученика и пропуск — `declined` и `no-answer`, среда прежняя.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `dsh-learn/precondition-failed` | Условия варианта не выполнены | `failedChecks` | По `detail` |
| `dsh-learn/environment-busy` | Другое изменение этой среды выполняется сейчас или не закончено удаление. Среде обработки оно не мешает | `environment: 'execution'`, `pendingChange` | Дождаться конца |
| `dsh-learn/permission-denied` | DSH не разрешил действие | `action` | Назвать настройку DSH, не обходить |
| `dsh-learn/confirmation-unavailable` | Вопрос задать нельзя | `reason` | Открыть DSH в браузере или другой чат |

**Повтор и одновременность.** Пока вопрос ждёт ответа, среда не занята: кто первым получил согласие, тот и начал, второй получит `environment-busy`. Остановка хода агента начатое изменение не прерывает.

**Перезапуск DSH или ОС.** Установка и восстановление получают `awaiting-continuation`, повтор варианта продолжает с незавершённой части, PLAT-09. При [обновлении среды](#learn_environment_changeupdate) до решающей записи сохраняется прежняя совместимая версия, а при несовместимом прежнем сервере среда остаётся `unavailable`. После этой записи сервер завершает переключение до первого запуска, без отката. Удаление остаётся `removing`, повтор продолжает его. Установка языка получает `error` «установка прервана».

**После изменения.** Событие `practice` на каждое состояние. Курсы, попытки и баллы не меняются, ENV-29.

### learn_environment_change:install

**Назначение.** Поставить сервер выполнения и образы языков, подтвердить готовность профилей контрольными запусками. ENV-08–ENV-13, ENV-15, ENV-28, ENV-33, ENV-34, LIMIT-15, LANG-01, LANG-02, PLAT-01–PLAT-09. Задача 31. Порядок, ответ, ошибки и повтор — [общие](#общее-для-изменений-среды).

**Вход** [LearnEnvironmentChangeInstallRequest](tools.md#вопросы-ученику).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `kind` | `'install'` | да | — | — | Вариант |
| `languages` | `string[]` | да | от 1, без повторов, из `availableLanguages[].language` | — | Какие языки поставить |

**Подтверждение.** Ученик видит: нужен ли Docker и есть ли он, работает ли язык через эмуляцию, PLAT-08, что будет загружено и сколько это займёт места, языки и версии, что код проверяют программы Exercism на его компьютере. Названы и лицензии: программы проверки — AGPLv3, со ссылкой на исходный код каждой; Docker, если его ставит сам ученик, — на условиях Docker. Существующий Docker без отдельного согласия не меняется. Если Docker нет, сервер говорит об этом и сам его не ставит.

**Условия.** `practice-not-enabled`, `language-unsupported`, `language-not-installed`. Система не подходит — `environment-not-ready`, причина в `detail`.

**Проверка компьютера.** При отказе от программной практики или без ответа Docker не опрашивается. Если ученик уже выбрал «включено», установщик из Задачи 03 проверяет компьютер до отдельного вопроса об установке и ничего не меняет. До установки сервера выполнения ещё нет, а сервер плагина к Docker не обращается:

| ОС | Что проверяется |
| --- | --- |
| Все | Версия ОС и процессор есть в перечне поддержки, хватает места. Docker отвечает, и по `docker info` он работает с Linux-контейнерами (`OSType`) и поддерживает пределы памяти, подкачки, процессов и процессора (`MemoryLimit`, `SwapLimit`, `PidsLimit`, `CpuCfsQuota`), PLAT-03, PLAT-07 |
| Linux | Доступ пользователя к Docker без прав администратора |
| macOS | Docker Desktop запущен, у его виртуальной машины хватает памяти для профилей. Intel и Apple проверяются отдельно |
| Windows | Виртуализация включена, Docker Desktop в режиме Linux-контейнеров, WSL 2 готов, и памяти, отданной ему, хватает для профилей |

До подтверждения установки ничего не загружается и ни один контейнер не запускается, ENV-34. Если ученик откажется от установки или не ответит, после этой проверки работа не продолжается. Установщик читает заявленные возможности Docker, а не проверяет действие пределов. Каждая непройденная строка — отдельная причина словами. Язык из-за неё не подменяется, PLAT-05.

**Части.** Сервер выполнения, затем каждый выбранный язык по очереди: загрузка образа по отпечатку (`downloading`), сразу затем шесть [контрольных запусков](#putchange) (`control-runs`), ENV-10, LIMIT-15. При ожидаемых исходах профиль получает `ready` и `verifiedAt`; при несовпадении — `error` с причиной. Готовые части не повторяются. Итог — `ready`, `partially-ready`, если часть языков не прошла, или `error`. Среда установлена, а названного языка нет или он в `error` — `precondition-failed` с условием `language-not-installed`: для этого есть [`add-language`](#learn_environment_changeadd-language).

Вход `LearnEnvironmentChangeInstallRequest`:

```json
{ "request": { "kind": "install", "languages": ["python"] } }
```

Ответ `ConfirmationOutcome`:

```json
{
  "result": "applied",
  "confirmationId": "e5f6a7b8-9c0d-4e1f-8a2b-4c5d6e7f8091",
  "changeNumber": null,
  "approvedParts": ["main"],
  "proposal": null,
  "operation": null,
  "queue": null,
  "practice": {
    "choice": "enabled",
    "asked": true,
    "environment": "installing",
    "reason": null,
    "pendingChange": { "kind": "install", "languages": ["python"] },
    "languages": [],
    "availableLanguages": [],
    "affected": []
  },
  "processingEnvironment": null,
  "gapChoice": null,
  "learnerText": null,
  "failedSessions": []
}
```

Ошибка:

```text
Error: dsh-learn/precondition-failed: 1 condition is not met. Next: ask whether the learner wants exercises that run code, save the answer, then install. Details: {"failedChecks":[{"code":"practice-not-enabled","detail":"The learner has not enabled executable practice","moduleIds":[],"stepIds":[]}]}
```

### learn_environment_change:restore

**Назначение.** Вернуть работу после сбоя: запустить сервер, поставить заново сломанные части и повторить контрольные запуски только для восстанавливаемых профилей. ENV-12, ENV-26, UNAV-02, UNAV-04–UNAV-07. Задача 33. Порядок, ответ, ошибки и повтор — [общие](#общее-для-изменений-среды).

**Вход** [LearnEnvironmentChangeEnvironmentRequest](tools.md#вопросы-ученику): только `kind: "restore"`.

**Подтверждение.** Ученик видит причину сбоя, что будет сделано и загружено. Без согласия восстановление не начинается.

**Условия.** `practice-not-enabled`. Среда не установлена — `environment-not-ready`: нужен `install`. Установлена прежней версией DSH Learn, другая `apiVersion`, — тоже `environment-not-ready`: восстановление запустило бы тот же сервер, нужен `update`. Проверка показала, что всё работает, — `already-applied` без вопроса.

**Итог.** `ready` или `partially-ready`. Не удалось — `unavailable` с новой причиной, повтор доступен. Отправленные раньше работы сами не перепроверяются: ученик отправляет ответ заново, CODE-28.

Вход `LearnEnvironmentChangeEnvironmentRequest`:

```json
{ "request": { "kind": "restore" } }
```

Ответ `ConfirmationOutcome`:

```json
{
  "result": "already-applied",
  "confirmationId": null,
  "changeNumber": null,
  "approvedParts": [],
  "proposal": null,
  "operation": null,
  "queue": null,
  "practice": {
    "choice": "enabled",
    "asked": true,
    "environment": "ready",
    "reason": null,
    "pendingChange": null,
    "languages": [],
    "availableLanguages": [],
    "affected": []
  },
  "processingEnvironment": null,
  "gapChoice": null,
  "learnerText": null,
  "failedSessions": []
}
```

Списки в примерах вариантов среды сокращены до пустых. Ошибка:

```text
Error: dsh-learn/permission-denied: DSH refused to start the execution server. Next: name the DSH permission setting to the learner and do not work around it. Details: {"action":"start-execution-server"}
```

### learn_environment_change:update

**Назначение.** Перевести сервер выполнения и все установленные языки на версии, которые поставляет эта версия плагина. ENV-27, ENV-31, LANG-17, PLAT-12. Задача 35. Порядок, ответ, ошибки и повтор — [общие](#общее-для-изменений-среды).

**Вход** [LearnEnvironmentChangeEnvironmentRequest](tools.md#вопросы-ученику): только `kind: "update"`. Версию агент не называет: она закреплена в плагине.

**Подтверждение.** Ученик видит прежние и новые версии, загрузки, затронутые задания, идущие проверки.

**Условия.** `practice-not-enabled`; `environment-not-ready`, если среда не `ready`, не `partially-ready` и не `unavailable` из-за другой `apiVersion`. В последнем случае старый сервер код проверять не может: вопрос говорит об этом, а неудача оставляет `unavailable`. Новее ничего нет — `already-applied`.

**Ход.** Всё или ничего (предложение):

1. Новый сервер и новые версии профилей ставятся рядом с прежними. Только новые версии проходят контрольные запуски; их записи остаются `installing` до переключения. Неизменившиеся готовые профили сохраняются без повторных контролей, как в [`putChange`](#putchange). До переключения код проверяет прежний совместимый сервер с прежними профилями; если сервер несовместим, код не проверяется, но новые версии профилей проходят те же контроли.
2. Все новые профили, которые заменяют ранее готовые, прошли контроли. Новые отправки называют новый профиль для изменившегося языка или сохранённый для неизменившегося, остаются в `accepted` и пока не посылаются. Идущие запуски заканчиваются на прежнем сервере, ENV-31.
3. **`execution_environment`** получает новый `serverVersion` и `pendingChange: null`. С этой решающей записи вместе действуют новый сервер и выбранные для него профили — новые и сохранённые.
4. Записи `language_profiles` успешно проверенных новых версий становятся `ready`, заменённые прежние профили стираются, ждущие отправки уходят на новый сервер. Среда — `ready`, а если какой-то язык был в `error` и остался, — `partially-ready`.

**Неудача.** Если до шага 3 новый сервер не заработал, новый профиль не прошёл контроли для ранее готового языка или DSH перезапустили, остаются прежние сервер и профили: среда возвращается к прежнему состоянию с причиной, а при несовместимом прежнем сервере остаётся `unavailable` с новой причиной. Если не прошёл язык, он назван в причине. Ждущие отправки получают сбой `environment-unavailable`, попытка цела. После шага 3 перезапуск только доделывает шаг 4, до первого запуска. Прошлые результаты не меняются. Первая неполная оценка на новом профиле сначала [проверяет эталон](#исход-запуска-и-результат).

Вход `LearnEnvironmentChangeEnvironmentRequest`:

```json
{ "request": { "kind": "update" } }
```

Ответ `ConfirmationOutcome`:

```json
{
  "result": "applied",
  "confirmationId": "f6a7b8c9-0d1e-4f2a-8b3c-5d6e7f809102",
  "changeNumber": null,
  "approvedParts": ["main"],
  "proposal": null,
  "operation": null,
  "queue": null,
  "practice": {
    "choice": "enabled",
    "asked": true,
    "environment": "updating",
    "reason": null,
    "pendingChange": { "kind": "update" },
    "languages": [],
    "availableLanguages": [],
    "affected": []
  },
  "processingEnvironment": null,
  "gapChoice": null,
  "learnerText": null,
  "failedSessions": []
}
```

Ошибка:

```text
Error: dsh-learn/environment-busy: another change of the environment is running. Next: read learn_profile_read practice and wait until it ends. Details: {"environment":"execution","pendingChange":{"kind":"add-language","language":"go"}}
```

### learn_environment_change:remove

**Назначение.** Удалить сервер выполнения, профили языков и образы этой установки. ENV-07, ENV-20, ENV-27–ENV-31, LANG-15. Задача 31. Порядок, ответ, ошибки и повтор — [общие](#общее-для-изменений-среды).

**Вход** [LearnEnvironmentChangeEnvironmentRequest](tools.md#вопросы-ученику): только `kind: "remove"`.

**Подтверждение.** Ученик видит, что будет удалено, какие курсы и задания останутся без проверки, сколько проверок идёт. Сказано, что курсы, черновики, попытки и сам Docker останутся.

**Условия.** Выбор практики не важен: удалить среду можно и после отключения. Среды нет — `already-applied`.

**Ход.** Новые запуски закрыты сразу, идущие проверки заканчиваются, затем ресурсы стираются через [`putChange`](#putchange) с `remove-all`, и сервер останавливается. Чужие и общие образы остаются. Выбор практики прежний, агент отдельно спрашивает, отключить ли её.

Вход `LearnEnvironmentChangeEnvironmentRequest`:

```json
{ "request": { "kind": "remove" } }
```

Ответ `ConfirmationOutcome`:

```json
{
  "result": "declined",
  "confirmationId": "07b8c9d0-1e2f-4a3b-8c4d-6e7f80910213",
  "changeNumber": null,
  "approvedParts": [],
  "proposal": null,
  "operation": null,
  "queue": null,
  "practice": {
    "choice": "enabled",
    "asked": true,
    "environment": "ready",
    "reason": null,
    "pendingChange": null,
    "languages": [],
    "availableLanguages": [],
    "affected": []
  },
  "processingEnvironment": null,
  "gapChoice": null,
  "learnerText": null,
  "failedSessions": []
}
```

Ошибка:

```text
Error: dsh-learn/confirmation-unavailable: the learner cannot be asked from a subagent. Next: return the decision to the parent agent. Details: {"reason":"subagent"}
```

### learn_environment_change:add-language

**Назначение.** Добавить язык, для которого у плагина есть готовая программа проверки, образ и подсветка. LANG-02, LANG-04–LANG-09, LANG-16, CODE-35, SQL-08, ENV-10. Задача 35. Порядок, ответ, ошибки и повтор — [общие](#общее-для-изменений-среды).

**Вход** [LearnEnvironmentChangeAddLanguageRequest](tools.md#вопросы-ученику).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `kind` | `'add-language'` | да | — | — | Вариант |
| `language` | `string` | да | из `availableLanguages[].language` | — | Язык. SQL добавляется так же |

**Подтверждение.** Ученик видит язык, версию, загрузку, место на диске и лицензию программы проверки со ссылкой на её исходный код. Готовые курсы не переводятся на него.

**Условия.** `practice-not-enabled`; `environment-not-ready`, если сервер выполнения не готов; `language-unsupported`, если готового решения нет. Доработку согласуют отдельно, LANG-06. Язык уже готов — `already-applied`. Язык в `error` — не отказ, а повтор.

**Итог.** Профиль `ready` только после контрольных запусков. Ошибка остаётся у этого языка, остальные работают.

Вход `LearnEnvironmentChangeAddLanguageRequest`:

```json
{ "request": { "kind": "add-language", "language": "go" } }
```

Ответ `ConfirmationOutcome`:

```json
{
  "result": "applied",
  "confirmationId": "18c9d0e1-2f3a-4b4c-8d5e-7f8091021324",
  "changeNumber": null,
  "approvedParts": ["main"],
  "proposal": null,
  "operation": null,
  "queue": null,
  "practice": {
    "choice": "enabled",
    "asked": true,
    "environment": "ready",
    "reason": null,
    "pendingChange": { "kind": "add-language", "language": "go" },
    "languages": [],
    "availableLanguages": [],
    "affected": []
  },
  "processingEnvironment": null,
  "gapChoice": null,
  "learnerText": null,
  "failedSessions": []
}
```

Ошибка:

```text
Error: dsh-learn/precondition-failed: 1 condition is not met. Next: tell the learner there is no ready solution for this language and offer an available one. Details: {"failedChecks":[{"code":"language-unsupported","detail":"No execution profile is shipped for cobol","moduleIds":[],"stepIds":[]}]}
```

### learn_environment_change:update-language

**Назначение.** Заменить установленный профиль языка новой версией после её проверки. LANG-03, LANG-10, LANG-12, LANG-14, LANG-17, PLAT-12. Задача 35. Порядок, ответ, ошибки и повтор — [общие](#общее-для-изменений-среды).

**Вход** [LearnEnvironmentChangeLanguageRequest](tools.md#вопросы-ученику).

| Поле | Тип | Обязательно | Пределы | По умолчанию | Смысл |
| --- | --- | --- | --- | --- | --- |
| `kind` | `'update-language'` | да | — | — | Вариант |
| `languageProfileId` | `LanguageProfileId` | да | из `PracticeView.languages`, состояние `ready` или `error` | — | Какой профиль заменить. Новую версию выбирает плагин |

**Подтверждение.** Ученик видит прежнюю и новую версии, затронутые курсы и задания.

**Условия.** `practice-not-enabled`, `environment-not-ready`. Новее нет — `already-applied`. Профиля нет — `dsh-learn/entity-not-found` с предметом `language-profile`.

**Ход.** [Запись](entities/persistence.md#материалы-пакеты-и-среда): новый `language_profiles` в `ready` со списком заменённых, затем удаление прежнего. Начатая проверка заканчивается на прежнем. Новый не прошёл — действует прежний, причина в `reason`.

Вход `LearnEnvironmentChangeLanguageRequest`:

```json
{ "request": { "kind": "update-language", "languageProfileId": "python-3.13-r1" } }
```

Ответ `ConfirmationOutcome`:

```json
{
  "result": "no-answer",
  "confirmationId": null,
  "changeNumber": null,
  "approvedParts": [],
  "proposal": null,
  "operation": null,
  "queue": null,
  "practice": {
    "choice": "enabled",
    "asked": true,
    "environment": "ready",
    "reason": null,
    "pendingChange": null,
    "languages": [],
    "availableLanguages": [],
    "affected": []
  },
  "processingEnvironment": null,
  "gapChoice": null,
  "learnerText": null,
  "failedSessions": []
}
```

Ошибка:

```text
Error: dsh-learn/entity-not-found: the language profile is not installed. Next: take languageProfileId from learn_profile_read practice. Details: {"entity":"language-profile","id":"python-3.12-r1"}
```

### learn_environment_change:remove-language

**Назначение.** Удалить профиль языка после показа затронутых заданий. LANG-04, LANG-10–LANG-16, ENV-29, ENV-31. Задача 35. Порядок, ответ, ошибки и повтор — [общие](#общее-для-изменений-среды).

**Вход** [LearnEnvironmentChangeLanguageRequest](tools.md#вопросы-ученику): `kind: "remove-language"` и `languageProfileId` из `PracticeView.languages`. Оба обязательны.

**Подтверждение.** Ученик видит задания по курсам с общим числом, идущие проверки и то, что условия, черновики, попытки и баллы останутся.

**Условия.** Выбор практики не важен. Профиля нет — `already-applied`.

**Ход.** Профиль сразу `removing`, новые запуски на нём закрыты, идущие заканчиваются. Затем стирается образ, если им не пользуется другой профиль или чужой контейнер. Запись профиля остаётся в состоянии `absent`: по ней причина отличается от языка, который не ставили. Задания остаются видны, причина — `language-removed`. Повторная установка совместимой версии возвращает проверку.

Вход `LearnEnvironmentChangeLanguageRequest`:

```json
{ "request": { "kind": "remove-language", "languageProfileId": "go-1.27-r1" } }
```

Ответ `ConfirmationOutcome`:

```json
{
  "result": "applied",
  "confirmationId": "29d0e1f2-3a4b-4c5d-8e6f-809102132435",
  "changeNumber": null,
  "approvedParts": ["main"],
  "proposal": null,
  "operation": null,
  "queue": null,
  "practice": {
    "choice": "enabled",
    "asked": true,
    "environment": "ready",
    "reason": null,
    "pendingChange": { "kind": "remove-language", "languageProfileId": "go-1.27-r1" },
    "languages": [],
    "availableLanguages": [],
    "affected": []
  },
  "processingEnvironment": null,
  "gapChoice": null,
  "learnerText": null,
  "failedSessions": []
}
```

Ошибка:

```text
Error: dsh-learn/environment-busy: another change of the environment is running. Next: read learn_profile_read practice and wait until it ends. Details: {"environment":"execution","pendingChange":{"kind":"update"}}
```

## Сервер выполнения

Внутренний контракт между сервером плагина и локальным сервером выполнения. Ни панель, ни агент его не вызывают, ENV-22. Нужен Задачам 31–35, 37, 51, 56 и 57.

**Что утверждено.** Код проверяют готовые Exercism Test Runners в локальном Docker, ENV-33. На каждую проверку создаётся новый контейнер из закреплённого образа, CODE-08. Контейнер без сети, прав администратора и доступа к Docker, с пределами, LIMIT-01–LIMIT-14. Это программы на компьютере ученика: код его не покидает, ENV-23.

**Граница доказательств.** Транспорт, процесс и очередь — проектируемый контракт. [Задача 03](../../.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md#design-evidence) отделяет измеренные параметры и отчёты от профильных пределов для выпуска; полноценной приёмки ни на одной паре ОС/CPU ещё нет.

```mermaid
flowchart LR
  P[Сервер плагина в DSH] -->|HTTP и JSON по локальному сокету, токен| R[Сервер выполнения]
  R -->|создать, остановить, удалить| D[Docker Engine]
  D --> C[Новый контейнер: Exercism Test Runner и решение]
  C -->|results.json| R
```

| Часть | За что отвечает | Чего не делает |
| --- | --- | --- |
| Сервер плагина | Приём отправки, лимит, выбор профиля, ключ и группы баллов, отбор для ученика, запись результата | Не обращается к Docker |
| Сервер выполнения | Профили, контейнеры, пределы, остановка, чтение отчёта, уборка | Не знает курса, ученика, баллов, закрытости и номеров тестов |
| Exercism Test Runner | Собирает решение, выполняет тесты, пишет `results.json` | Не ставит баллов |

### Доступ и транспорт

- **Адрес.** HTTP/1.1 по сокету Unix на Linux и macOS, по именованному каналу на Windows. Сетевой порт не открывается, поэтому браузер и другие компьютеры сервера не видят. Каталог сокета доступен только пользователю DSH, права `0700`. Предел пути — 107 байт на Linux и 103 на macOS ([Node.js](https://nodejs.org/docs/latest-v24.x/api/net.html#identifying-paths-for-ipc-connections)), поэтому наш — 100. `DSH_HOME` бывает длиннее: тогда сокет лежит в новом каталоге `dsh-learn-<8 случайных знаков>` внутри временной папки пользователя, с теми же правами, PLAT-10. Канал Windows создаётся без `readableAll` и `writableAll`. На него, как и на права каталога, защита не полагается: решает токен. Своя среда у каждого профиля DSH, имя сокета случайное.
- **Токен.** 32 случайных байта в base64url. Сервер плагина создаёт новый при каждом запуске сервера выполнения и хранит через службу учётных данных DSH в записи профиля. При запуске передаёт секрет только своему дочернему процессу по приватному наследуемому каналу и закрывает этот канал после передачи. Без штатного приватного запуска сервер не стартует. Каждый запрос, и `getStatus` тоже, несёт `Authorization: Bearer …`; сравнение не зависит от совпавшей части. Токен не попадает в аргументы, окружение процесса, журналы, контейнер, ответы и записи DSH Learn. Это не гарантия изоляции от произвольного процесса с правами того же системного пользователя.
- **Версия.** Адреса начинаются с `/v1`, `getStatus` называет `apiVersion`, его адрес и форма не меняются. Единственное исключение для формы — Задача 63: до первой установки у ученика (Задача 31) она одновременно уточняет форму ответов и запросов на обеих сторонах, не меняя адреса и версию. Прежние формы сборок разработки не поддерживаются. Задача, которая добавляет серверу вызов, вид запуска или профиль в поставляемый перечень, увеличивает `apiVersion`: 32, 57 и 51. Другая версия — среда `unavailable` с причиной «среда установлена прежней версией DSH Learn», нужен `learn_environment_change:update`. До Задачи 35 его нет: агент предлагает `remove`, затем `install`. Пока версия другая, ни один запуск не посылается и попытка не расходуется.
- **Тело.** JSON в UTF-8 до 16 МиБ. Файлы передаются содержанием, а не путями: путь на компьютере и путь внутри Docker различаются.
- **Ожидание.** `getStatus` — 2 секунды, остальное — 10 секунд сверх `waitMs`. Запуск и изменение не держат запрос до конца: они принимаются, а исход читают `getRun` и `getChange`.
- **Процесс.** Один сервер на установку профиля, без повышения прав, системной службы и сетевого listener. Три возможности ENV-35 — старт DSH, включение практики, один запуск по необходимости — применяются только при подтверждённом штатном допуске. Иначе нужен явный запрос в текущем чате и нативное разрешение только там, где DSH требует; дополнительного продуктового согласия для обычного старта нет. `allowed-once` не переиспользуется. Отказ или недоступность допуска не запускают процесс; выбор и курс остаются прежними. При выключенной практике запуска нет (ENV-06/17). Если реально разрешённый запуск не удался, среда `unavailable`; изменение для восстановления требует отдельного согласия (ENV-26). При закрытии DSH прекращается приём новых работ; идущая проверка может завершиться в своих пределах, затем сервер останавливается. Перезапуск сверяет состояние по [правилам восстановления](#восстановление-и-уборка). Остановку и приватную передачу токена отдельно доказывают на Unix и Windows Задачи 56 и 37.

### Типы сервера выполнения

Только для сервера: ни одно представление на них не ссылается.

```ts
interface RunnerStatus {
  apiVersion: number // 1
  serverVersion: string // Версия сервера выполнения
  docker: RunnerDocker // Состояние Docker
  profiles: RunnerProfile[] // Установленные профили для поддерживаемой среды
  activeRuns: number // Запуски в очереди и в работе
  changeId: string | null // Идущее изменение
}
interface RunnerDocker {
  available: boolean // Docker отвечает и по docker info работает с Linux-контейнерами
  engineVersion: string | null
  reason: string | null
}
interface RunnerProfile {
  languageProfileId: LanguageProfileId
  state: 'ready' | 'error' | 'removing'
  reason: string | null
  imageDigest: string // Закреплённый образ
  architecture: string // Архитектура образа. Поставка называет отпечаток для каждой, сервер берёт родную
  emulated: boolean // Родного образа нет, работает чужой через эмуляцию, PLAT-08
  limits: RunnerLimits
  verifiedAt: Timestamp | null // Последние успешные контрольные запуски
}
interface RunnerLimits {
  timeMs: number
  memoryBytes: number // Память вместе с подкачкой
  cpus: number // Доля процессоров
  processes: number // Процессы и потоки
  files: number // Число файлов
  diskBytes: number // Всё, что контейнер может записать
  outputBytes: number // Вывод
  reportBytes: number // Отчёт
}
```

```ts
interface RunnerRunRequest {
  languageProfileId: LanguageProfileId // Образ и команду сервер берёт из профиля
  timeMs: number // Не больше предела профиля, LIMIT-04
  memoryBytes: number // Не больше предела профиля
  task: RunnerTask
}
type RunnerTask =
  | { kind: 'unit-tests'; exerciseSlug: string; solutionPath: string; files: RunnerFile[] } // Exercism: тесты, настройки и решение. solutionPath — какой из файлов написал ученик
  | { kind: 'program'; solutionPath: string; files: RunnerFile[]; stdin: string } // Пробный запуск: решение и служебные файлы без тестов
  | { kind: 'query'; setupSql: string; query: string } // SQL: чистая база, данные, затем запрос, SQL-05
interface RunnerFile {
  path: string // Относительный, через /, без .. и ссылок
  contentBase64: string
}
interface RunnerRun {
  runId: string
  state: 'queued' | 'running' | 'finished'
  startedAt: Timestamp | null // Старт контейнера
  finishedAt: Timestamp | null
  imageDigest: string // Чем выполнено
  result: RunnerResult | null // Есть ровно при finished
}
type RunnerResult =
  | { kind: 'report'; report: ExercismReport; error: RunnerReportError | null; environmentOutput: string; outputTruncated: boolean } // error есть ровно при status error
  | { kind: 'program'; phase: 'compile' | 'run'; exitCode: number; stdout: string; stderr: string; outputTruncated: boolean }
  | { kind: 'table'; columns: string[]; rows: (SqlValue | null)[][]; truncated: boolean }
  | { kind: 'query-error'; phase: 'syntax' | 'execution'; message: string }
  | { kind: 'limit'; limit: 'time' | 'memory'; stdout: string; stderr: string; outputTruncated: boolean } // Причина установлена
  | { kind: 'stopped' }
  | { kind: 'failed'; reason: RunnerFailureReason; detail: string }
interface RunnerReportError { // Разбор общей ошибки отчёта по правилам профиля
  phase: 'compile' | 'run' // Сборка и загрузка имён; выполнение кода при загрузке
  source: RunnerErrorSource // Где ошибка
  solutionText: string | null // Только строки о файле решения, без путей контейнера. null, если их нет
}
type RunnerErrorSource =
  | 'solution' // Названо место в файле решения
  | 'tests' // Названы только другие файлы запроса
  | 'unknown' // Не назван ни один файл
  | 'runner' // Программа проверки сообщает о собственном сбое
type RunnerFailureReason =
  | 'docker-unavailable' // Docker перестал отвечать
  | 'image-missing' // Закреплённого образа нет
  | 'container-not-started' // Контейнер не создан или не запущен
  | 'report-invalid' // Отчёт не JSON, не того вида или больше предела
  | 'setup-failed' // Данные задания SQL не построились: ошибка в setupSql, а не в запросе
  | 'interrupted' // Отчёта нет, предел не достигнут, причина не установлена
interface RunnerRunSummary {
  runId: string
  state: 'queued' | 'running' | 'finished'
}
interface RunnerRunList {
  items: RunnerRunSummary[] // Все запуски, о которых сервер помнит, без порядка
}
```

```ts
type RunnerChangeRequest =
  | { kind: 'install-profile'; languageProfileId: LanguageProfileId } // Загрузить образ по отпечатку и проверить
  | { kind: 'remove-profile'; languageProfileId: LanguageProfileId } // Удалить после активных запусков
  | { kind: 'remove-all' } // Стереть все ресурсы этой установки
interface RunnerChange {
  changeId: string
  request: RunnerChangeRequest
  state: 'running' | 'finished' | 'failed' | 'stopped'
  step: 'downloading' | 'control-runs' | 'waiting-for-runs' | 'removing' | null // null — закончено
  controlRuns: RunnerControlRun[] // ENV-10
  reason: string | null // Есть при failed
}
interface RunnerControlRun {
  languageProfileId: LanguageProfileId
  solution: 'correct' | 'wrong' | 'compile-error' | 'runtime-error' | 'time-limit' | 'memory-limit' | 'trial-run' // 'trial-run' зарезервировано для Задачи 57
  passed: boolean // Исход оказался ожидаемым
}
interface RunnerError {
  error: { code: RunnerErrorCode; message: string }
}
type RunnerErrorCode =
  | 'unauthorized' | 'invalid-request' | 'too-large'
  | 'run-not-found' | 'run-conflict'
  | 'profile-not-found' | 'profile-not-ready'
  | 'change-not-found' | 'change-in-progress' | 'docker-unavailable' | 'no-space' | 'internal'
```

### Операции сервера выполнения

Сейчас частный интерфейс сервера выполнения поддерживает только статус и изменения среды:

| Операция | Адрес | Ответ | Повтор |
| --- | --- | --- | --- |
| [`getStatus`](#getstatus) | `GET /v1/status` | `200`, `RunnerStatus` | Безопасен |
| [`putChange`](#putchange) | `PUT /v1/changes/{changeId}` | `202`, `RunnerChange`; уже известное — `200` | То же изменение |
| [`getChange`](#getchange) | `GET /v1/changes/{changeId}?waitMs=` | `200`, `RunnerChange` | Безопасен |
| [`stopChange`](#stopchange) | `POST /v1/changes/{changeId}/stop` | `200`, `RunnerChange` | Текущее состояние |

Планируемые операции `/v1/runs` добавит [Задача 32](../../.scratch/dsh-learn-roadmap/issues/32-run-submit-code.md#contract), режим пробного запуска — [Задача 57](../../.scratch/dsh-learn-roadmap/issues/57-trial-run.md#contract). Оба действия ученика подчиняются [общему запрету LIMIT-18](#причины-недоступности).

| Операция | Адрес | Ответ | Повтор |
| --- | --- | --- | --- |
| [`putRun`](#putrun) | `PUT /v1/runs/{runId}` | `202`, `RunnerRun`; уже известный — `200` | Тот же запуск, второго контейнера нет |
| [`getRun`](#getrun) | `GET /v1/runs/{runId}?waitMs=` | `200`, `RunnerRun` | Безопасен |
| [`listRuns`](#listruns) | `GET /v1/runs` | `200`, `RunnerRunList` | Безопасен |
| [`stopRun`](#stoprun) | `POST /v1/runs/{runId}/stop` | `200`, `RunnerRun` | Текущее состояние |
| [`deleteRun`](#deleterun) | `DELETE /v1/runs/{runId}` | `204` | `204`, если его уже нет |

Незаконченное состояние `waitMs` (целое 0–30 000, по умолчанию 0) держит, пока оно не изменится или не выйдет время.

#### getStatus

Состояние сервера, Docker и профилей. Плагин будет вызывать его перед приёмом отправки, пробным запуском, подготовкой заданий с кодом и по [`learn_profile_read:practice`](#learn_profile_readpractice). Для готовности среды к запуску нужны `docker.available` и `ready` у нужного профиля; это не снимает [общий запрет LIMIT-18](#причины-недоступности). При недоступном Docker, без корректной версии или на неподдерживаемой платформе сервер не возвращает установленные профили, но сохраняет их состояние. Смена только версии Docker обновляет `docker.engineVersion`, не меняет готовый профиль и его `verifiedAt` и не начинает изменение или запуск.

Ответ `RunnerStatus`:

```json
{
  "apiVersion": 1,
  "serverVersion": "0.1.0",
  "docker": { "available": true, "engineVersion": "29.1.3", "reason": null },
  "profiles": [],
  "activeRuns": 0,
  "changeId": null
}
```

#### putRun

Принять запуск. `runId` — 1–128 знаков из `a-z`, `0-9`, `.` и `-`, его создаёт сервер плагина:

| Запуск | `runId` | `task` |
| --- | --- | --- |
| Отправка кода | `runnerCheckId`, точка, номер версии проверки | `unit-tests`: `inputFiles` языка и решение под именем `solutionFileName`, оно же `solutionPath` |
| Отправка SQL | то же | `query` с закрытыми данными. Ожидаемая таблица не передаётся |
| Пробный запуск | `trial.` и `runId` панели | `program`: код ученика и служебные файлы, [`CheckFile.helper`](entities/server-only.md#checkfile). Или `query` с данными примера |
| Контрольное решение, образцы ответов при подготовке, эталон на профиле или компьютере, где он ещё не проходил, и при неизвестном месте ошибки, пересмотр попыток | `prep.` или `regrade.` и новый UUID | `unit-tests`, `query`, при подготовке ещё `program` |

Версия проверки в имени нужна EX-37: исправленная проверка — это другой запуск той же отправки.

| Поле | Пределы |
| --- | --- |
| `timeMs`, `memoryBytes` | от 1 до предела профиля, иначе `invalid-request` |
| `files` | 1–201 файл, вместе до 8 МиБ 256 КиБ: предел файлов проверки и одно решение. Пути не повторяются, `solutionPath` среди них |
| `query`, `stdin` | по [техническим пределам](conventions.md#технические-пределы) |
| `setupSql` | до 8 МиБ |

Образ, команду, отпечаток и пути компьютера запрос не называет: их знает профиль. Лишнее поле — `invalid-request`. На одном сервере выполнения одновременно работает один контейнер проверки, пробного или контрольного запуска: общий FIFO по порядку приёма. Подготовка и пересмотр посылают запуски по одному. Предел ожидания — 10 минут от приёма, отдельно от времени выполнения. Это не гарантия задержки или общего расхода ресурсов нескольких профилей DSH.

Запрос `RunnerRunRequest`:

```json
{
  "languageProfileId": "python-3.13-r1",
  "timeMs": 15000,
  "memoryBytes": 268435456,
  "task": {
    "kind": "unit-tests",
    "exerciseSlug": "two-fer",
    "solutionPath": "two_fer.py",
    "files": [
      { "path": "two_fer.py", "contentBase64": "ZGVmIHR3b19mZXIobmFtZT0neW91Jyk6CiAgICByZXR1cm4gJ09uZSBmb3IgJyArIG5hbWUK" },
      { "path": "two_fer_test.py", "contentBase64": "aW1wb3J0IHVuaXR0ZXN0Cg==" }
    ]
  }
}
```

Ошибка `RunnerError`:

```json
{ "error": { "code": "profile-not-ready", "message": "The profile python-3.13-r1 is being removed" } }
```

#### getRun

Состояние и исход запуска. Сервер плагина ждёт исхода повторными вызовами с `waitMs`. Законченный запуск хранится до [`deleteRun`](#deleterun), но не дольше 7 дней.

Ответ `RunnerRun`:

```json
{
  "runId": "3e4f5a6b-7c8d-4e9f-8a0b-1c2d3e4f5a6b.1",
  "state": "finished",
  "startedAt": "2026-12-24T12:00:01.000Z",
  "finishedAt": "2026-12-24T12:00:04.000Z",
  "imageDigest": "sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5",
  "result": {
    "kind": "report",
    "report": {
      "version": 3,
      "status": "fail",
      "message": null,
      "tests": [
        {
          "name": "TwoFer > no name given",
          "testCode": "self.assertEqual(two_fer(), \"One for you, one for me.\")",
          "status": "fail",
          "failure": "wrong-answer",
          "message": "AssertionError: 'One for you' != 'One for you, one for me.'",
          "output": null,
          "taskId": 0
        }
      ]
    },
    "error": null,
    "environmentOutput": "",
    "outputTruncated": false
  }
}
```

#### listRuns

Перечень запусков после перезапуска, [уборка](#восстановление-и-уборка). Исходов в нём нет.

#### stopRun

Останавливает сам контейнер, а не ожидание, LIMIT-07. Ждущий запуск снимается с очереди. Ответ приходит, когда контейнер остановлен: `finished` с `stopped`. Уже законченный запуск сохраняет свой исход.

#### deleteRun

Стирает отчёт и временные файлы. Вызывается после записи результата, сбоя или остановки в `submissions`, а у пробного запуска — после чтения исхода. Идущий запуск сначала останавливается.

#### putChange

Начать изменение. Одновременно идёт одно, другое получает `change-in-progress`. `changeId` — UUID сервера плагина. Сервер принимает только профили из поставляемого с ним перечня: пакет курса, задание и агент образ назвать не могут, LIMIT-11, ENV-21.

| Вариант `learn_environment_change` | Изменения сервера выполнения по порядку |
| --- | --- |
| `install` | сервер поставлен и запущен, `install-profile` на каждый язык: `downloading`, затем `control-runs` |
| `restore` | сервер запущен, пригодные готовые профили сохранены, `install-profile` для профилей с ошибкой |
| `update` | новая версия сервера рядом, `install-profile` для новых версий языков, [переключение](#learn_environment_changeupdate), затем `remove-profile` для прежних. Без новых версий языков изменения профилей и контрольные запуски не нужны, `capabilities` остаются прежними. Поставка, в которой у профиля появилась новая возможность, называет новый `languageProfileId` с прежним в `replaces`, как `trialRun` в Задаче 57 |
| `remove` | `remove-all`, сервер остановлен, его файлы стёрты |
| `add-language`, в том числе повтор языка с ошибкой | `install-profile` |
| `update-language` | `install-profile` новой версии, затем `remove-profile` прежней |
| `remove-language` | `remove-profile` |

Поставка и остановка самого сервера — [задача установщика](../../.scratch/dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки). Только `install-profile` загружает образ, после согласия, по точному upstream-отпечатку из перечня выпуска для этой пары ОС/CPU. При отсутствии образа и проверенной локальной копии профиль не готов. Нет `latest`, автоматической подмены или зеркала. `emulated: true` возможен только для отдельно принятого и проверенного профиля, показывается до согласия и не снижает требования; без него профиль другой архитектуры не выбирается. Новому digest нужны заново снятые правила чтения отчёта, контроли и подтверждение ограничений при проверке выпуска.

Сейчас после загрузки каждого образа сразу идут шесть контрольных запусков: верное решение, неверное, ошибка компиляции или синтаксиса, исключение в одном тесте, превышение времени, превышение памяти. Только совпадение всех исходов даёт `ready` и `verifiedAt`; несовпадение даёт `error`.

[Задача 57](../../.scratch/dsh-learn-roadmap/issues/57-trial-run.md#scope) добавит седьмой контроль со своим вводом, который определит `trialRun`. Если не пройдёт только он, профиль остаётся `ready`, но с `trialRun: false`. Для отправки и пробного запуска нужны доказательства ограничений для каждого режима и снятие общего запрета (LIMIT-13/17/18). У планируемого профиля SQL те же контроли выполняются запросами.

Запрос `RunnerChangeRequest`:

```json
{ "kind": "install-profile", "languageProfileId": "python-3.13-r1" }
```

#### getChange

Состояние изменения. Перезапуск сервера выполнения обрывает его: `failed` с причиной, повтор — новое изменение, готовые слои образа не загружаются снова.

Ответ `RunnerChange`:

```json
{
  "changeId": "4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c",
  "request": { "kind": "install-profile", "languageProfileId": "python-3.13-r1" },
  "state": "running",
  "step": "control-runs",
  "controlRuns": [{ "languageProfileId": "python-3.13-r1", "solution": "correct", "passed": true }],
  "reason": null
}
```

#### stopChange

Останавливает загрузку и проверку, поставленное остаётся. Нужен, когда практику отключили во время установки. Начатое удаление не останавливается и возвращает `running`.

### Контейнер одной проверки

1. Создаётся **новый** контейнер из образа с отпечатком профиля, без загрузки. Повторно контейнер не используется. Папки компьютера к нему не подключаются: ни рабочая, ни домашняя, ни временная. Переменных DSH в нём нет, CODE-23.
2. `/solution`, `/output` и `/tmp` — каталоги в памяти (`tmpfs`) с пределами места и числа файлов, `size` и `nr_inodes`. Файлы запроса входят в `/solution` потоком `tar` через стандартный ввод.
3. Программа Exercism получает три параметра: `exerciseSlug`, `/solution/`, `/output/`, [контракт Exercism](https://raw.githubusercontent.com/exercism/docs/main/building/tooling/test-runners/interface.md). Она собирает решение, выполняет тесты и пишет `/output/results.json`. Её журнал идёт в поток ошибок.
4. Время считается от старта контейнера и включает сборку. По истечении контейнер останавливается.
5. Когда программа закончила, контейнер сам передаёт `results.json` в стандартный вывод, пока работает. После остановки каталоги в памяти исчезают, а `docker cp` из них не копирует и до неё. Сервер читает не больше `reportBytes`.
6. Сервер определяет исход по [порядку ниже](#предел-раньше-отчёта), проверяет вид отчёта, переводит `test_code` и `task_id` в `testCode` и `taskId`, ставит `failure` и `error` по [правилам профиля](#отчёты-базовых-языков), удаляет управляющие коды и пути контейнера. Код завершения сам по себе исхода не задаёт, CODE-07.
7. Контейнер удаляется, вместе с ним — все его файлы. Ошибка уборки пишется в журнал и исхода не меняет, LIMIT-08.

[Опыты 2026-12-24](../research/exercism-test-runners.md#что-запускалось) подтверждают поток `tar` на входе, получение отчёта до исчезновения `tmpfs`, наблюдения о тайм-ауте и OOM, удаление экспериментального контейнера и форму сохранённых отчётов. Сверка 79 архивных случаев на Linux/amd64 не проверяет ограниченное чтение `reportBytes` и журналов, серверный разбор и фильтрацию для браузера, вызовы, транспорт или жизненный цикл сервера. [Задача 03](../../.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md#profile-evidence-and-release-gates) фиксирует конфигурации опытов, непроверенные пределы и владельцев проверок.

| Ограничение | Как задано |
| --- | --- |
| Сеть | Отключена полностью |
| Права | Обычный пользователь, все дополнительные права сняты, повышение запрещено |
| Файлы | Корень только для чтения. Писать можно только в каталоги в памяти: `/solution`, `/output`, `/tmp`, у пробного запуска — каталог решения и `/tmp`, `diskBytes` и `files` — их общие `size` и `nr_inodes`. Для обычной проверки Go исполнение явно разрешается только на существующем ограниченном `/tmp`, где штатный раннер может запускать собранный код; `/solution` и `/output` остаются `noexec`. Остальные языки, пробные запуски, размеры, число файлов и все иные ограничения не меняются |
| Общая память и очереди | `/dev/shm` нет: `--ipc none`. Очереди сообщений закрыты: `--ulimit msgqueue=0:0`, LIMIT-16. Иначе Docker и при корне только для чтения оставляет `/dev/shm` на 64 МиБ и `/dev/mqueue` вне обоих пределов. Со всеми тремя образами проверено, `--shm-size 0` каталог не закрывает |
| Docker | Сокет Docker, устройства и пространства имён компьютера не передаются |
| Ресурсы | Память без дополнительной подкачки, процессор, процессы, вывод, отчёт — по `RunnerLimits`. Каталоги в памяти входят в предел памяти |
| Вывод | Оба потока читает сервер выполнения с пределом `outputBytes`. Журнал Docker выключен: он писал бы вывод решения на диск без предела |
| Принадлежность | Метка установки и `runId` на контейнере |

Пробный запуск идёт в таком же новом контейнере, но вместо программы Exercism выполняется решение со своим вводом. Тестов в каталоге нет. Как это устроено — в [командах пробного запуска](#команды-пробного-запуска). Запрос SQL получает новую пустую базу.

Тесты Exercism лежат рядом с решением, поэтому само решение может их прочитать, LIMIT-10, и записать `results.json` вместо программы проверки, LIMIT-09. Сервер проверяет вид отчёта, его размер и состав тестов, но намеренную подделку верного вида отличить не может: полной защиты продукт не обещает, LIMIT-09. Ученику закрытое не попадает: отбор делает сервер плагина.

#### Команды пробного запуска

Каталог решения собирается целиком: решение, служебные файлы задания и файлы профиля. Сначала сборка, потом программа, время у них общее.

| Язык | Сборка | Программа |
| --- | --- | --- |
| Python | Разбор файла решения без выполнения | `python3 -B two_fer.py` |
| Go | `go build` пакета. Пакет без `main` — ошибка сборки | Собранный файл |
| TypeScript | `tsc --noEmit` с настройками самой программы проверки, поэтому ошибки типов те же, что при отправке | `node --experimental-transform-types --disable-warning=ExperimentalWarning two-fer.ts`. Без первого ключа Node не выполняет `enum`, без второго каждый верный запуск печатал бы предупреждение в поток ошибок |

- **Сборка или выполнение.** Код завершения их не различает: `go run` отвечает 1 в обоих случаях. Поэтому перед стартом программы обёртка пишет в поток ошибок строку со случайной меткой запуска. Метки нет — `phase: "compile"`, есть — `phase: "run"`, текст до метки ученику не показан.
- **Ввод.** Файлы и ввод приходят одним потоком: сначала файлы известной длины, остальное читает программа.
- **Каталог.** Python и Go — `/solution`. TypeScript — `/opt/test-runner/solution`, такой же каталог в памяти: настройки и библиотеки сборка берёт из каталога над ним, а в `/solution` она их не находит и не собирает даже верный код.
- **Память Node.** Профиль TypeScript задаёт `NODE_OPTIONS=--max-old-space-size` больше памяти контейнера и здесь. Без неё программа, заполнившая память, заканчивается ошибкой выполнения, а не «Превышен лимит памяти».
- **Пределы.** `timeLimitMs` и `memoryLimitBytes` задания, те же, что при отправке. Ограничения контейнера тоже те же: Задача 33 доказывает все тринадцать и для этого вида запуска, LIMIT-17. Отчёта у него нет, `report` здесь — предел чтения потоков.
- **Очередь.** Общая с проверками и контрольными запусками. Запуск, который ждёт 10 минут, заканчивается `not-started` (предложение).
- **SQL** на данных примера — [ниже](#запрос-sql).

Команды и различение сборки и выполнения проверены [22 архивными запусками](../research/exercism-test-runners.md#выводы) на Linux/amd64. В них были другие численные пределы, чем в опытах с отправкой; это не подтверждает одинаковые пределы продукта.

#### Запрос SQL

Запросы выполняет SQLite, SQL-09: программа `sqlite3` 3.53.4 из образа `exercism/sqlite-test-runner`, `sha256:2ddac687…`, AGPLv3, только amd64. Его собственная программа проверки работает, но пишет в каталог решения и ждёт сравнения внутри теста, а сравнивает у нас сервер плагина. Поэтому её отчёт не используется.

1. Новая пустая база строится из `setupSql` первым вызовом `sqlite3`. Ошибка здесь — `setup-failed`, запрос не выполняется.
2. Второй вызов готовит запрос, не выполняя его: `CREATE TEMP VIEW … AS <запрос>`. Названия столбцов даёт `pragma_table_info`, поэтому они известны и у пустого результата. Ошибка здесь — `query-error` с `phase: "syntax"`: неверная запись, неизвестная таблица или столбец, запрос без таблицы (`DELETE`, `INSERT … RETURNING`).
3. SQLite хранит текст представления до конца первого выражения. Если после него остались не только `;`, пробелы и комментарии, в запросе есть второе выражение: тоже `syntax`.
4. Третий вызов выполняет сам запрос в режиме `-quote`. Класс каждого значения виден по записи: `14` — `integer`, `14.0` и `Inf` — `real`, `'14.0'` и `unistr('…')` — `text`, `x'00ff'` — `blob`, `NULL`. Ошибка здесь, например переполнение, — `phase: "execution"`.
5. Все вызовы идут с ключом `-safe`: команды программы (`.shell`, `.read`) и `ATTACH` не выполняются.

Проверено 2026-12-24 на образе: три запроса через программу проверки и двадцать пять напрямую, в том числе пустой результат, все классы значений, второе выражение, превышение времени и памяти. SQLite обрывает текст на нулевом знаке.

#### Предел раньше отчёта

Отчёт верного вида бывает и у проверки, которая вышла за предел: при нехватке памяти система убивает один процесс, а программа Go успевает записать `fail`. Поэтому исход — первая подошедшая строка:

| Порядок | Признак | `RunnerResult` |
| --- | --- | --- |
| 1 | При наступлении `timeMs` проверка ещё активна в точно опознанном контейнере этой установки, и штатная остановка через Docker подтверждена | `limit`, `time`. Отчёт не читается |
| 2 | Сервер остановил контейнер по `stopRun` | `stopped` |
| 3 | Docker отметил нехватку памяти: `State.OOMKilled`, даже если убит не главный процесс | `limit`, `memory`. Отчёт не читается |
| 4 | Программа закончила, отчёта нет | `failed`, `interrupted` |
| 5 | Отчёт не JSON, не того вида или больше `reportBytes` | `failed`, `report-invalid` |
| 6 | Отчёт разобран | `report` |

Если о естественном завершении уже известно, строка 1 не применяется и исход определяется по остальным строкам. Если результат остановки по `timeMs` неизвестен, это технический сбой (`failed`, `interrupted`), а не тайм-аут. Для строки 1 не требуется отдельно доказывать, что именно сигнал Docker вызвал выход; одного таймера, кода выхода или неподтверждённого запроса остановки недостаточно.

`limit` описывает наблюдение сервера, не решение о попытке. Предел расходует попытку отправки, только если установлен вклад решения; сбой сборки среды или неизвестная причина — технический сбой без попытки. Контрольное решение при подготовке идёт с теми же `timeMs` и `memoryBytes`, и задание готово, только если оно уложилось в половину времени (предложение). Время одной и той же проверки Go на одном компьютере отличалось вдвое.

### Отчёты базовых языков

Правила чтения отчёта принадлежат профилю языка и поставляются вместе с отпечатком образа. Сняты 2026-12-24 с образов `sha256:609b6d4d…` (Python), `sha256:48300a2a…` (Go) и `sha256:a9381217…` (TypeScript), Linux, amd64. Новый образ — новый профиль: правила снимаются заново, контрольные запуски их подтверждают.

| Что случилось | Python | Go | TypeScript |
| --- | --- | --- | --- |
| Ошибка синтаксиса или типа в решении | `error`, версия 3 | `error`, версия 3, `tests: null` | `error`, **версия 1**, без `tests` |
| Функция не объявлена | `error`, названы оба файла | `error`, названы только строки теста | Сборка проходит, у каждого теста `fail` с `… is not a function`: типы в файлах тестов не проверяются |
| Исключение в одном тесте | `fail`, остальные тесты выполнены | `fail`, **следующих тестов в отчёте нет**, текста паники обычно тоже | `fail`, остальные тесты выполнены |
| Исключение при загрузке решения | `error`, файл не назван | `error`, `panic:` и место в решении | `error`, версия 3, файл не назван |
| Решение завершило процесс | `sys.exit` — `fail`, `os._exit` — отчёта нет | `error` у теста, следующих тестов нет | Файл отчёта без JSON |
| Превышено время | Отчёта нет | Отчёта нет | Файл есть, но без JSON |
| Превышена память | Отчёта нет | **Отчёт верного вида**, у теста `error` | Файл без JSON |
| Сборке не хватило памяти | Отчёта нет | **`error` верного вида** | **`error` верного вида**, версия 1 |

По ним сервер выполнения ставит поля:

| Поле | Python | Go | TypeScript |
| --- | --- | --- | --- |
| `phase: "compile"` | Исключение `SyntaxError` и его виды, `ImportError`, `ModuleNotFoundError` | В сообщении `[build failed]` | Версия 1 |
| `phase: "run"` | Другое исключение | Сообщение начинается с `panic:` | Версия 3 |
| `source` | По последнему месту в трассировке: `File "…", line 1` или `файл:3:`. Путь записан через точки: `.solution.two_fer.py` | По строкам `./two_fer.go:4:14:`, у паники — по строкам стека. Есть хотя бы одна о решении — `solution` | По строкам `two-fer.ts(3,1): error` |
| `source: "runner"` | `Unexpected ExitCode.` | `[no test files]` | `cannot be ran by the test-runner`, `was not subjected to any type or execution tests` |
| `solutionText` | От последней строки `File` о решении до конца | Строки о файле решения, у паники ещё первая строка | Строки о файле решения |
| `failure: "wrong-answer"` | Сообщение начинается с `AssertionError` | `fail` без строки `panic:` | После удаления цвета — `Error: expect(` |
| `failure: "runtime-error"` | Другой `fail` и `error` | `error` и `fail` со строкой `panic:` | Другой `fail` |
| `message` | Как есть | Строки `файл_теста:номер:` с продолжением и строка `panic:` | Как есть, без цвета |
| `output` | Программа его не передаёт | Остальные строки сообщения, кроме служебных, которые начинаются с `===` и `---` | Только вывод, который программа не смогла привязать к тесту |

- **Собственная проверка решения.** `assert` в коде ученика на Python не отличить от проверки теста: вид ошибки — `wrong-answer`. На попытку и баллы это не влияет.
- **Память Node.** Без настройки Node останавливается на своём пределе раньше контейнера, и признака нехватки памяти нет. Профиль TypeScript задаёт `NODE_OPTIONS=--max-old-space-size` больше памяти контейнера.
- **Невыполненные тесты Go.** Настройка `taskIdsEnabled` добавляет в отчёт тесты верхнего уровня с сообщением `This test was not executed.`. Сервер выполнения убирает их: это недостающие тесты, а подтестов среди них всё равно нет.
- **Сборка Go.** Профиль Go запускает контейнер от пользователя образа и берёт готовый кеш образа только для чтения: 3–7 секунд вместо 17–39 с пустым. Нужна настройка `GODEBUG=goindex=0`: без неё Go пытается писать в кеш, когда файлы старше двух секунд, и сборка не идёт даже у верного решения. Настройка обязательна и для отправки, и для пробного запуска.
- **Размер отчёта.** Программа Go вывод не обрезает: 200 000 знаков в каждом из четырёх тестов дали отчёт в 804 КБ. `reportBytes` профиля Go это учитывает.
- **Место.** Программа TypeScript копирует в `/output` 61 МиБ и 4541 файл. Go с кешем образа занимает 44 КиБ, с пустым — 62 МиБ и до 1362 файлов. Меньшие `diskBytes` и `files` профиль задать не может.
- **Дополнительный язык** получает такие же правила до выпуска профиля. Язык, у которого неверный ответ не отличить от исключения, в перечень профилей не входит.

### Исход запуска и результат

Сервер плагина сверяет отчёт с тестами проверки, [таблица отчёта](entities/server-only.md#exercismtestreport), и отбирает поля по CODE-29. Результат без полного балла записывается, только если эталон этой версии проверки уже прошёл на этом профиле и на этом компьютере. Иначе сервер сначала запускает эталон, а отправка остаётся `checking`; не прошёл — сбой `checker-error`, попытка цела, [правило](entities/server-only.md#exercismtestreport), CODE-37.

| `RunnerResult` | Отправка кода или SQL | Пробный запуск |
| --- | --- | --- |
| `report`, `error`, `source: "solution"` | результат `compile-error` или `runtime-error` по `phase`, 0 баллов, CODE-33. Версия отчёта любая | — |
| `report`, `error`, `source` `tests` или `unknown` | эталон проходит — то же без текста, иначе сбой `checker-error`. При `unknown` эталон запускается заново | — |
| `report`, `error`, `source: "runner"` или нет сообщения | сбой `checker-error` | — |
| `report`, `pass` или `fail`, имена тестов сошлись | результат: `tests-passed`, `tests-failed` или `runtime-error` | — |
| `report`, `fail`, части тестов нет, лишних нет | результат: решение оборвало тесты, недостающие — `runtime-error` | — |
| `report`, остальное: лишнее или повторное имя, нехватка при `pass`, версия 1 с `pass` или `fail` | сбой `report-invalid` | — |
| `program`, `compile` | — | `compile-error` |
| `program`, `run` | — | код 0 — `finished`, иначе `runtime-error` |
| `table` | [сравнение](entities/server-only.md#sqlkey) с ожидаемой таблицей: `tests-passed` или `tests-failed` | `finished` |
| `query-error`, `syntax` | результат `compile-error` с текстом, SQL-06, SQL-07 | `compile-error` |
| `query-error`, `execution` | результат `runtime-error` без текста, SQL-07 | `runtime-error` с текстом |
| `limit` | результат `time-limit` или `memory-limit`, CODE-33 | то же состояние |
| `stopped` | уже записано `stopped`. Если ученик проверку не останавливал — сбой `interrupted`: место в лимите свободно | `not-started` |
| `failed`: `report-invalid` | сбой `report-invalid` | — |
| `failed`: `setup-failed` | сбой `checker-error` | `not-started` |
| `failed`: `interrupted` | сбой `interrupted`, CODE-34 | `not-started` |
| `failed`, остальные | сбой `environment-unavailable` | `not-started` |

`compile-error` без текста панель поясняет словами: «Тесты не смогли вызвать решение. Проверьте имя и параметры функции из условия» (предложение). Баллы при `report` с тестами — по [GradingRule](entities/practice.md#gradingrule).

**Вывод открытых тестов.** При закрытых тестах не показывается `output`, а `message` из runner передаётся только в части с доказанной принадлежностью открытому тесту: TypeScript относит чужой вывод к открытому тесту, а Go может вклеить его в `message`. При недоказанной принадлежности показываются обычный вид ошибки и открытые данные версии проверки, без сырого текста runner (CODE-20, LIMIT-10). Код открытого теста берётся только из `testCode` версии проверки, не из отчёта (CODE-41). Намеренная подделка остаётся ограничением LIMIT-09.

**Ввод → вывод ([Q57](../business-logic/owner-questions.md#вопрос-57), будущее расширение).** Для такого вида проверки сравнение ограниченного stdout с ожидаемым выводом остаётся на серверной стороне вне контейнера решения. В контейнер передаётся ввод, не ожидаемый вывод и не результат сравнения. Это решение о границе доверия, не новый маршрут в текущем контракте: отправка кода по-прежнему идёт через Exercism, а профиль `program` не становится отправкой. Перед включением этого вида нужен согласованный контракт маршрута и исхода; пробный запуск не становится проверкой.

Учебный результат отправки, включая доказанную ошибку решения или превышение предела, расходует попытку. Технический сбой, неизвестная причина, истечение очереди и остановка по просьбе до записи результата попытку не расходуют. Пробный запуск не расходует её ни при каком исходе. Полный отчёт и `environmentOutput` живут только в [диагностике](entities/server-only.md#checkdiagnostics).

### Ошибки сервера выполнения

Тело — `RunnerError`. Сообщение на английском, без токена, путей и содержания файлов.

| HTTP | Код | Когда | Что делает сервер плагина |
| --- | --- | --- | --- |
| `401` | `unauthorized` | Нет токена или он другой | Среда `unavailable`, не повторять |
| `400` | `invalid-request` | Негодное поле, путь, предел | Ошибка плагина. Отправка — `failed`, `checker-error` |
| `413` | `too-large` | Тело или файлы больше предела | То же |
| `404` | `run-not-found` | Запуска нет | После перезапуска — `failed`, `host-restarted`. Иначе `interrupted` |
| `409` | `run-conflict` | Тот же `runId` с другим содержанием | Ошибка плагина, `checker-error` |
| `404`, `409` | `profile-not-found`, `profile-not-ready` | Профиля нет, он сломан или удаляется | До приёма — отказ `practice-unavailable`. После — `failed`, `environment-unavailable` |
| `404` | `change-not-found` | Изменения нет | Прочитать `getStatus`, начать новое |
| `409` | `change-in-progress` | Идёт другое изменение | `dsh-learn/environment-busy` |
| `503` | `docker-unavailable` | Docker не отвечает | Среда `unavailable`. Отправка — `environment-unavailable` |
| `507` | `no-space` | Нет места | Изменение — `error` с причиной. Отправка — `environment-unavailable` |
| `500` | `internal` | Прочее | Прочитать состояние, затем один повтор |

**Нет ответа** — исход вызова неизвестен. Сервер плагина спрашивает `getRun` каждые 2 секунды до 60 секунд и не создаёт запуск с другим `runId`. Дальше отправка получает `failed` с `environment-unavailable`, а поздний отчёт отбрасывается, CODE-31. Запуск в `running`, который на 60 секунд пережил свой `timeMs`, считая от `startedAt`, сервер плагина останавливает и записывает `interrupted`. Ожидание в `queued` в это время не входит. Для него свой предел — 10 минут от приёма, затем `environment-unavailable` (предложение).

### Восстановление и уборка

Файл состояния изменений и профилей проверяется строго. Неизвестные поля и недействительные записи сборок разработки отклоняются без перезаписи; миграции нет.

1. Сервер выполнения при старте находит только контейнеры и каталоги этой установки. Продолжает ждать живой контейнер лишь если восстановлены прежний предел времени, идентификатор и ограниченный сбор результата. Иначе останавливает свой контейнер и записывает технический сбой. Для завершённого контейнера использует только уже сохранённый ограниченный отчёт; исчезнувший `tmpfs` или код выхода отчёт не заменяют. Никакого повторного исполнения того же запуска для восстановления исхода.
2. Сервер плагина до первого запроса панели только составляет список незаконченных отправок кода и SQL: это чтение хранилища, сервера выполнения оно не ждёт. Остальные шаги идут в фоне, и курс открыт, даже если среда не отвечает, UNAV-05.
3. В фоне для каждой отправки из списка вызывается [`getRun`](#getrun), исход — по [таблице](#исход-запуска-и-результат). Пока он не известен, отправка остаётся `checking` и занимает место, ATT-17.
4. Один раз читается [`listRuns`](#listruns). До ответа на него новые запуски этому серверу не передаются: принятая за это время отправка ждёт в `accepted`. Поэтому в перечне бывают только запуски прежней работы. Каждый, которого нет в списке шага 2, останавливается и стирается. Так уходят пробные запуски, прерванная подготовка и остановленные проверки.
5. Чужие контейнеры, образы и тома без метки этой установки не трогаются никогда, LIMIT-08, ENV-28.
