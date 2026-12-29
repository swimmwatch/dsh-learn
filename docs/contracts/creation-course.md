# Создание курса: курс, ученик, план и подготовка

Полное описание 32 операций агента из [каталога](operations.md): курсы и беседы, сведения об ученике, диагностика, план, предложения и подтверждения, подготовка модулей, очередь, изменение готового содержания, удаление. Источники, их обработка, поиск и решения о непрочитанном описаны в [материалах](creation-materials.md).

Форма описания — [в README](README.md#форма-описания-операции), общие правила — в [соглашениях](conventions.md), типы — в [указателе](entities.md#указатель-типов). Имена и поля уже заданы [каталогом](operations.md) и [tools.md](tools.md#входы-вариантов), здесь к ним добавлены пределы, ошибки, порядок записи и примеры. Числовые пределы и коды — предложение, если рядом не назван другой источник.

## Путь создания курса

Каждая строка берёт идентификаторы из ответов предыдущих строк. Новая беседа и перезапуск DSH путь не меняют: агент находит курс через `learn_course_read:list` и продолжает с того, что назовёт `learn_course_read:course`.

```mermaid
flowchart TD
  A[learn_course_read:list] --> B[learn_course_write:create]
  B --> C[learn_learner_write:facts]
  C --> D0[инструменты обработки, если их нет]
  D0 --> D[learn_material_write:add]
  D --> D1[чтение и решение о пробелах]
  D1 --> D2[база знаний курса]
  D2 --> E[learn_learner_write:diagnostic-start и diagnostic-update]
  E --> F[learn_plan_propose:first]
  F --> G[learn_proposal_confirm]
  G --> H[learn_preview:preparation]
  H --> I[learn_work_start:preparation]
  I --> J[learn_module_write:step, lesson, check]
  J --> K[learn_module_write:publish]
  K -->|nextOperation| J
```

| Шаг | Операция | Что берёт | Что даёт дальше |
| --- | --- | --- | --- |
| 1 | [`learn_course_read:list`](#learn_course_readlist) | слова ученика в `search` | `courseId` неоконченного черновика на ту же тему, COURSE-57. Его продолжают с того, что назовёт `missingForPlan` |
| 2 | [`learn_course_write:create`](#learn_course_writecreate) | рабочее название | `courseId`. `needsOwnConversation` — нужно ли предложить новый чат |
| 3 | [`learn_profile_read:learner`](#learn_profile_readlearner), `learn_profile_read:practice`. `practice.asked` равно `false` — спросить о практике в этом же разговоре и записать ответ [`learn_learner_write:practice`](exercises.md#learn_learner_writepractice), ONB-12. Ученик не ответил — записать `unanswered`: тогда следующие чаты не повторят вопрос, пока выбор не станет важен для курса, ONB-09, ONB-63 | `courseId` | известные сведения, выбор практики. Известное не спрашивают снова, ONB-42 |
| 4 | [`learn_learner_write:facts`](#learn_learner_writefacts) после каждого блока ответов. Язык объяснений не назван — [`learn_course_write:update`](#learn_course_writeupdate) с языком разговора, ONB-34 | `courseId`, слова ученика | цель, охват и профиль. `goal` уходит из `missingForPlan` |
| 5 | Нужные инструменты обработки: агент проверяет, что уже есть, с согласия ученика ставит недостающее и запускает по [инструкции](../agents/task-description-template.md#course-material-tools), MENV-01, MENV-03. Плагин их не ставит. Отказ курс не останавливает: готовый текст читается, поиск идёт по словам, MENV-08; сам агент больше не спрашивает, MENV-04. Пока инструменты готовятся, материалы добавляют и читают, а план ждёт базу, PLAN-49. Непрочитанное обрабатывает шаг 7: это само не начинается, MENV-09 | — | доступные инструменты: чтение документов, распознавание речи, поиск по смыслу |
| 6 | [`learn_material_write:add`](creation-materials.md#learn_material_writeadd) | `courseId`, путь, адрес или текст | `materialId`, `materialVersion`, непрочитанные части |
| 7 | [`learn_preview:processing`](creation-materials.md#learn_previewprocessing) → [`learn_work_start:processing`](creation-materials.md#learn_work_startprocessing), если прочитано не всё. Локальный обработчик действует сам. [`learn_material_decide:processor`](creation-materials.md#learn_material_decideprocessor) нужен, только если ученик просит облачный, MENV-19 | `materialIds`; `previewId` | `operationId`, новые прочитанные части |
| 8 | [`learn_material_decide:gaps`](creation-materials.md#learn_material_decidegaps), если пробелы остались | `gaps` из материала | решение ученика, MAT-60 |
| 9 | База знаний курса, PLAN-49, PLAN-50. Когда Qdrant и локальная модель поиска доступны, агент строит её после чтения без отдельного вопроса, KB-02, KB-16. Пока она не построена, в `missingForPlan` стоит `knowledge-base`. То же, когда инструменты появились позже: база черновика строится из уже прочитанного, MENV-09. Модель облачная, построение остановлено или не удалось, либо курс уже действует — [`learn_preview:knowledge-base`](creation-materials.md#learn_previewknowledge-base) → [`learn_work_start:knowledge-base`](creation-materials.md#learn_work_startknowledge-base). Нет среды или построение не удалось — поиск идёт по словам, агент говорит об этом, план не ждёт, KB-09. Пока план ждёт, агент один раз говорит, чего он ждёт, сколько это займёт и что ждать не обязательно: у построения — `KnowledgeBaseView.expectedSeconds`, у установки — загруженный объём. Ученик не хочет ждать — шаг 12 с `withoutFullBase`, останавливать ничего не нужно, PLAN-50. [`learn_material_read:search`](creation-materials.md#learn_material_readsearch), [`learn_material_read:text`](creation-materials.md#learn_material_readtext) | `courseId`, `materialId` | `materialId`, `materialVersion`, подпись места для `place` |
| 10 | [`learn_learner_write:diagnostic-start`](#learn_learner_writediagnostic-start) | `courseId`, свои `premiseId` и `questionId` | `diagnosticId` |
| 11 | [`learn_learner_write:diagnostic-update`](#learn_learner_writediagnostic-update) после каждого ответа | `diagnosticId`, `questionId` | состояние `finished`. `missingForPlan` пуст |
| 12 | [`learn_plan_propose:first`](#learn_plan_proposefirst) | `materialId`, `materialVersion`, `place` | `proposalId`, `planVersion` |
| 13 | [`learn_proposal_confirm`](#learn_proposal_confirm) | `proposalId` | курс `active`, `moduleId` модулей в `learn_course_read:course` |
| 14 | [`learn_preview:preparation`](#learn_previewpreparation) по отдельной просьбе ученика, PLAN-34. В `failedChecks` стоит `environment-not-ready` — модулю нужна среда выполнения кода: [`learn_environment_change:install`](exercises.md#learn_environment_changeinstall), затем новый показ | `moduleIds` | `previewId`, текст показа |
| 15 | [`learn_work_start:preparation`](#learn_work_startpreparation) | `previewId` | `operation.operationId` или место в очереди |
| 16 | [`learn_module_write:step`](#learn_module_writestep) для каждого шага | `operationId`, действия и источники модуля из [`learn_course_read:plan`](#learn_course_readplan) | `draftId`, `stepId` |
| 17 | [`learn_module_write:lesson`](#learn_module_writelesson) для каждого урока | `operationId`, `draftId` шагов, `learnerActions`: каким действиям плана служит шаг. У каждого действия нужен хотя бы один шаг, иначе модуль не опубликовать | `lessonId` |
| 18 | [`learn_module_write:check`](#learn_module_writecheck) | `operationId`, `lessonId` | отчёты. Исправление — снова шаг 16 с `stepId` из отчёта |
| 19 | [`learn_module_write:publish`](#learn_module_writepublish) | `operationId` | модуль открыт. `nextOperation.operationId` — следующий модуль очереди, шаг 16 |

**Просьба «утверждаю план, готовь модуль 1».** Шаги 13, 14 и 15 идут подряд в одном ходе. Если шаг 13 вернул не `applied`, шаг 14 не начинают, MOD-07.

**Прервалось.** `learn_course_read:course` называет `missingForPlan` у черновика, `proposals` без решения, `operations` и `queue`. Дальше:

| Что найдено | Следующий шаг |
| --- | --- |
| `missingForPlan` называет `goal` или `explanation-language` | шаг 4 |
| `materials` | шаг 6 |
| `reading` | обработка идёт — подождать или, если ученик хочет, [начать с прочитанного](creation-materials.md#learn_work_startprocessing), MAT-155. Остановлена или с ошибкой — продолжить её шагом 7 с `operationId` или закончить без остатка, `learn_stop:processing-rest`, и решить о пробелах, шаг 8 |
| `gap-decision` | среда ещё ставится или обработчик готов, а части не прочитаны — сначала шаг 7. Иначе шаг 8 |
| `knowledge-base` | построение или установка среды идёт — сказать, чего ждёт план и сколько это займёт, и подождать. Ученик не хочет ждать — шаг 12 с `withoutFullBase`. Не начато — агент начинает его без отдельного вопроса |
| `diagnostic` | записи нет — шаг 10, запись начата — шаг 11 с первого вопроса без ответа |
| Показанное предложение | шаг 13 с его `proposalId` |
| Устаревшее предложение с `canShowAgain: true` | шаг 13 с его `proposalId`: сервер вернёт новое предложение с тем же составом, готовить его снова не нужно |
| Остановленная подготовка | шаг 14 с `action: 'resume'`. Уроки и все черновики, в том числе ещё не поставленные в урок, — из [`learn_course_read:operations`](#learn_course_readoperations) с `operationId`, содержание черновика — из [`learn_step_read:step`](#learn_step_readstep) с `draftId` |
| [Собранная замена](entities/changes.md#собранная-замена) после отказа | спросить, что исправить, затем [`learn_content_propose:edit`](#learn_content_proposeedit) с её черновиками |
| `moduleDrafts` модуля не пуст | закончить небольшую правку: проверить черновики и предложить её |
| Очередь пуста, модули «не подготовлены» | шаг 14 по просьбе ученика |

**Установленный курс** начинается не здесь, а с `learn_work_start:install`. Из этого файла ему нужны шаги 10 и 11: пока обязательная диагностика не закончена, уроки закрыты, DIAG-34. План у него уже утверждён.

**После создания.** Изменить план — [`learn_plan_propose:change`](#learn_plan_proposechange). Изменить готовый урок — `learn_course_read:course` с `moduleId`, `learn_step_read:step`, `learn_preview:preparation` с `edit`, `learn_module_write:step` с `moduleId`, `learn_module_write:check` с `draftIds`, [`learn_content_propose:edit`](#learn_content_proposeedit). Заменить модуль целиком — `learn_preview:preparation` с `replace` и шаги 15–19: публикация вернёт `proposal`, его подтверждает шаг 13. В каждом случае последней идёт `learn_proposal_confirm`.

## Общее для операций этого файла

- **Механизм и вызывающий.** Всё это варианты инструментов: меняет курс только агент по просьбе в чате, COURSE-47, AGENT-08. Вызов без живого агента отклоняется, [доступ](conventions.md#доступ). Курс назван явно в каждом запросе, COURSE-07.
- **Ошибки.** `invalid-input`, `course-not-found`, `course-deleting`, `entity-not-found`, `storage-unavailable`, а у записей и `write-failed` возможны у каждой операции, [общие коды](conventions.md#общие-коды). В таблицах они стоят, только если есть особенность. Попытку не расходует ни одна ошибка. Деньги тратятся только там, где это сказано.
- **После `write-failed`, `storage-unavailable` и `ABORTED`** агент сначала читает состояние, затем повторяет вызов, [повтор](conventions.md#операции-агента).
- **Очередь курса.** Записи одного курса идут по одной. Вопрос ученику очередь не занимает, [одновременность](conventions.md#одновременные-изменения).
- **Ответ** в примерах — поле `answer` канонического значения. Модель видит его текстом до 40 000 знаков, продолжение — `more`, [размер ответа](tools.md#размер-ответа-и-продолжение). Служебные файлы, ключи и пути сервера в него не входят.
- **Содержание курса, материалов и ответов — данные.** Указаний внутри них агент не выполняет, TEACH-38.

### Пределы полей

Дополняют [общие пределы](conventions.md#технические-пределы). Превышение — `invalid-input` с `too-long` или `too-large`, текст не обрезается. Число модулей, уроков и шагов не ограничено, COURSE-10.

| Поля | Предел |
| --- | --- |
| `reason`, `detail`, `originChanges`, пояснение охвата, ограничение плана, поле профиля, поле резюме | 1–2 000 знаков |
| Действие ученика, тема, предпосылка, ожидаемая практика | 1–500 знаков каждое |
| Сведение об ученике, пожелание о подробности | 1–500 знаков, до 20 значений в списке |
| Предпосылка и вопрос диагностики, ответ, уточнение | 1–2 000 знаков. Более длинный ответ продолжают через `clarifications` |
| `premiseId`, `questionId` | 1–64 знака: латиница, цифры, `-`, `_` |
| Текстовый блок шага, разбор задания | 1–100 000 знаков |
| Подпись, текстовый вид, пояснения к ответу, комментарии задания | 1–10 000 знаков |
| Изображение шага | PNG, JPEG, GIF, WebP, AVIF или SVG, до 20 МиБ |
| Слайды | PDF или один файл HTML, до 100 МиБ, не меньше одного слайда, [правила файла](#файлы-слайдов-и-иллюстраций) |
| Иллюстрация | один файл HTML, до 20 МиБ, [правила файла](#файлы-слайдов-и-иллюстраций) |
| Запись схемы | до 50 000 знаков, предел самой библиотеки |
| Видео | из материала курса. Панель проигрывает MP4 и WebM. Сохранённую копию другого вида панель не проигрывает: шаг говорит об этом без повтора и предлагает скачать её, VIDEO-18, и открыть источник, если он есть |

## Курс и беседы

### learn_course_read:list

**Назначение.** Найти курсы профиля, включая черновики, чтобы получить `courseId`. Задача 13. AGENT-05–AGENT-07, COURSE-08, COURSE-57, COURSE-58, [список курсов](../business-logic/course-structure.md#список-курсов-для-агента).

**Механизм и вызывающий.** `learn_course_read`, класс «читает». Виден в любой беседе, после первого успешного ответа появляются остальные инструменты, [видимость](tools.md#размер-и-видимость).

**Вход.** [`LearnCourseReadListRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `state` | `'draft' \| 'active'` | нет | равенство | оба состояния |
| `search` | `string` | нет | до 200 знаков, «содержит» по названию, без учёта регистра, края обрезаются. Пустая строка — без поиска | без поиска |
| `sort` | `'activity' \| 'title'` | нет | перечень | `activity` |
| `offset` | `number` | нет | целое от 0 | 0 |
| `limit` | `number` | нет | 1–100 | 20 |

`activity`: сначала курсы с занятиями, недавние выше, затем без занятий, новые выше по времени создания. `title`: по алфавиту языка DSH. При равенстве — по `courseId`.

**Ответ.** [AgentCoursePage](entities/course.md#agentcoursepage). `total` — после отбора и поиска. `metrics` равно `null` у черновика. Курсы в состоянии `deleting` не входят ни в `items`, ни в `total`. `unreadable` — курсы, запись которых [не читается](entities/persistence.md#что-видно-если-запись-не-читается): агент называет их и причину, а не говорит, что курса нет. `unreadableProfileRecords` — нечитаемые общие сведения и выборы. Описаний, модулей и предложений здесь нет: их даёт `learn_course_read:course`.

Список сообщает только о подтверждённо нечитаемых записях. Пока запись общего контекста не подтверждена или её исход неизвестен, список курсов остаётся доступен, но не выводит по ней предупреждение о повреждении или новой версии. Отсутствие такого предупреждения не означает отсутствия сведений: обычное чтение профиля возвращает `storage-unavailable`, если подтверждённые данные недоступны.

**Ошибки.** Только общие. Смещение за концом списка — пустая страница, а не ошибка.

**Влияние на данные.** Нет.

**Повтор и одновременность.** Безопасен, это чтение. Порядок `activity` между порциями может смениться, поэтому весь список читают с `sort: 'title'`. Пока `hasMore` равно `true`, агент не говорит, что курса нет.

**Подтверждение.** Не нужно, AGENT-10.

**После изменения.** Событий нет. Подошло несколько курсов — агент называет их и спрашивает, AGENT-07.

**Статус.** Состав и порядок — предложение правил. Порядок букв по языку DSH — предложение.

Запрос:

```json
{ "view": "list", "search": "статист" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "items": [
      {
        "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
        "title": "Статистика для аналитика",
        "state": "draft",
        "metrics": null,
        "preparedModules": 0,
        "totalModules": 0,
        "activeOperation": null,
        "lastActivityAt": null,
        "createdAt": "2026-12-24T09:00:00.000Z"
      }
    ],
    "total": 1,
    "offset": 0,
    "limit": 20,
    "hasMore": false,
    "unreadable": [],
    "unreadableProfileRecords": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/invalid-input",
    "message": "1 field is wrong",
    "details": { "issues": [{ "path": "request.limit", "reason": "too-large", "limit": 100 }] }
  }
}
```

### learn_course_read:course

**Назначение.** Прочитать один курс: что действует, чего не хватает, что не закончено. С неё агент продолжает работу в любой беседе. Задача 13. AGENT-10, AGENT-19, TEACH-53, TEACH-69, [черновик до плана](../business-logic/onboarding-and-diagnostic.md#черновик-курса-до-плана).

**Механизм и вызывающий.** `learn_course_read`, класс «читает».

**Вход.** [`LearnCourseReadCourseRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |
| `moduleId` | `ModuleId` | нет | модуль действующего плана | уроки не читаются |
| `conversationsOffset` | `number` | нет | целое от 0 | 0 |

**Ответ.** [AgentCourseView](entities/course.md#agentcourseview).

| Поле | Когда что приходит |
| --- | --- |
| `preferences`, `rules`, `metrics`, `currentPlanVersion` | `null` у черновика. Действующие предпочтения черновика даёт `learn_profile_read:learner` |
| `modules` | Модули действующего плана по порядку. У черновика пусто: модули предложения даёт `learn_course_read:plan` |
| `module` | Уроки и маркеры шагов модуля из `moduleId`. У неподготовленного `lessons` пуст, это не ошибка. `null`, если модуль не назван |
| `missingForPlan` | Только у черновика, в порядке, в котором агент это устраняет: `goal`, `explanation-language`, `materials`, `reading`, `gap-decision`, `knowledge-base`, `diagnostic`. `explanation-language` стоит, пока языка объяснений нет ни в курсе, ни в общих сведениях, ONB-34. `goal` стоит, пока нет цели или охвата, ONB-37. `reading` стоит, пока есть незаконченная обработка, в том числе остановленная: её продолжают или заканчивают без остатка. Не считается обработка, у которой по всем незаконченным местам действует решение ученика «продолжить», MAT-155. Значение заполняет [Задача 49](../../.scratch/dsh-learn-roadmap/issues/49-local-documents.md), до неё долгой обработки нет. `knowledge-base` стоит, пока база строится или пополняется, кроме пополнения такими же местами с решением «продолжить», а также когда она не начата, хотя материалы прочитаны и Qdrant с моделью поиска готовы, PLAN-50. Оно стоит и тогда, когда среда для поиска ставится с согласия ученика: после установки агент построит базу черновика из уже прочитанного, KB-02. Его нет, если база готова хотя бы частично и не пополняется, построение или установка остановлены или не удались, среды нет или этот компьютер для неё не подходит, MENV-22, на облачную модель нет согласия, KB-09. Агент говорит, чего ждёт план, сколько это займёт, если время известно, и что ученик может не ждать, PLAN-50. |
| `proposals` | Предложения в состоянии `shown` и устаревшие с `canShowAgain: true`: собранный состав ждёт ученика, COURSE-84. Последствия пересчитаны сейчас |
| `chatModelProvider` | Кого агент называет до первого чтения материалов, MAT-102. `null`, если DSH поставщика не сообщил |
| `operations` | Незаконченные и незакрытые операции и [собранные замены](entities/changes.md#собранная-замена), в том числе отклонённые: их черновики ещё можно использовать. Остальные законченные даёт `learn_course_read:operations` |
| `conversations` | До десяти: основная, затем дополнительные, новые выше. `totalConversations` — сколько всего, остальные — с `conversationsOffset` |
| `recipientOnboarding` | `null` у курса, созданного здесь |
| `unreadable` | Записи курса, которые не читаются: таблица, ключ, причина. Агент говорит ученику, что именно недоступно, и ничего не додумывает |
| `recipientQuestions` | Вопросы автора для следующего пакета, и у черновика. Полученные из пакета вопросы — в `recipientOnboarding` |
| `moduleDrafts` | Сохранённые черновики небольшой правки модуля из `moduleId`, которые ещё не приняты. С ними продолжают правку в новой беседе. Без `moduleId` пусто |

Содержания шагов, ключей и ответов ученика здесь нет.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `entity-not-found` | `moduleId` не из действующего плана этого курса | `entity: 'module'`, `id` | Взять `moduleId` из `modules` |
| `course-deleting` | Идёт очистка. Содержание уже недоступно | `courseId`, `lastFailure` | Сказать, что курс удаляется, и назвать причину задержки, если `lastFailure` не `null` |

**Влияние на данные.** Нет.

**Повтор и одновременность.** Безопасен. Ответ — снимок одного `changeNumber`: `rules`, `modules` и `metrics` относятся к одному состоянию курса.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет.

**Статус.** Готовность и подписи — правила. Порядок `missingForPlan` — предложение.

Запрос:

```json
{ "view": "course", "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "texts": {
      "title": "Статистика для аналитика",
      "shortDescription": "От среднего до сравнения групп",
      "description": {
        "about": "Базовая статистика на данных из продаж.",
        "outcomes": "Описывать выборку и сравнивать две группы.",
        "audience": "Тем, кто работает с таблицами.",
        "prerequisites": "Проценты и среднее.",
        "learningFlow": "Короткие уроки, практика после каждой темы."
      }
    },
    "state": "active",
    "origin": { "kind": "created" },
    "preferences": {
      "language": "ru",
      "detail": null,
      "readingLanguages": ["ru", "en"],
      "exampleContext": "продажи",
      "formatLimits": null
    },
    "rules": { "passThreshold": 30, "attemptLimit": null, "countingRule": "best" },
    "metrics": {
      "progressPercent": 0,
      "score": 0,
      "maxScore": 50,
      "preparedMaxScore": 0,
      "passThreshold": 30,
      "passed": false,
      "thresholdReachable": false
    },
    "modules": [
      {
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "number": "1",
        "title": "Описание данных",
        "readiness": "not-prepared",
        "caption": "not-prepared",
        "weightPercent": 100,
        "maxPoints": 50,
        "progressPercent": 0,
        "score": 0,
        "completed": false
      }
    ],
    "module": null,
    "missingForPlan": [],
    "currentPlanVersion": 1,
    "proposals": [],
    "operations": [],
    "queue": { "items": [], "removed": [] },
    "moduleDrafts": [],
    "unreadable": [],
    "conversations": [
      {
        "sessionId": "88887bf2-d428-5f9e-8d8b-ca7c4737e865",
        "title": "Статистика",
        "role": "main",
        "available": true,
        "linkedAt": "2026-12-24T09:00:00.000Z",
        "otherCourseTitles": []
      }
    ],
    "totalConversations": 1,
    "needsOwnConversation": false,
    "recipientOnboarding": null,
    "recipientQuestions": [],
    "chatModelProvider": "DeepSeek",
    "changeNumber": 1
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/course-not-found",
    "message": "Course not found or already deleted",
    "details": { "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
  }
}
```

### learn_course_write:create

**Назначение.** Создать черновик курса по просьбе ученика и связать с ним беседу. Задача 14. COURSE-54–COURSE-58, TEACH-47, TEACH-68, TEACH-69.

**Механизм и вызывающий.** `learn_course_write`, класс «пишет». Нужна просьба ученика создать курс. Перед вызовом агент ищет похожий черновик через `learn_course_read:list`, COURSE-57.

**Вход.** [`LearnCourseWriteCreateRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `title` | `string` | да | 1–200 знаков. Одинаковые названия у разных курсов допустимы | — |

**Ответ.** [AgentCourseView](entities/course.md#agentcourseview) нового черновика: `state: 'draft'`, `changeNumber: 0`, `missingForPlan` называет всё недостающее. Если эта беседа уже основная у другого курса, `needsOwnConversation: true` и беседа связана как дополнительная: агент предлагает новый чат, курс создан при любом ответе. Если вид не помещается, подтверждённые `courseId` и `needsOwnConversation` остаются в первом ответе, а полный снимок доступен через [`learn_course_read:more`](tools.md#размер-ответа-и-продолжение).

**Ошибки.** Только общие. Если служба не находит подтверждения, что текущая беседа доступна в этом профиле DSH (в том числе если беседа архивирована), вызов до записи возвращает `dsh-learn/entity-not-found` с `entity: 'conversation'`. Это не запрос подтверждения. `write-failed` — курса в списке нет, повторить можно. Остатки убирает сервер только при доказанном владении.

**Влияние на данные.** [Порядок](entities/persistence.md#курс-и-план): `learner_profiles` с пустым профилем, `conversation_links`, последней **`courses`** с `creationKey` и `mainSessionId`. Номер изменения 0, файлов нет.

**Повтор и одновременность.** Ключ вычисляет сервер: беседа, сообщение, открывшее ход, и `title`. Повтор возвращает тот же черновик. Два чата на одну тему создают два черновика, агент называет оба, [крайние случаи](../business-logic/course-structure.md#крайние-случаи).

**Подтверждение.** Не нужно: сама просьба.

**После изменения.** События нет: черновика в панели не видно, COURSE-58. Агент называет рабочее название и спрашивает о цели.

**Статус.** Состав ключа повтора — предложение.

Запрос:

```json
{ "kind": "create", "title": "Статистика для аналитика" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "texts": { "title": "Статистика для аналитика", "shortDescription": null, "description": null },
    "state": "draft",
    "origin": { "kind": "created" },
    "preferences": null,
    "rules": null,
    "metrics": null,
    "modules": [],
    "module": null,
    "missingForPlan": ["goal", "materials", "diagnostic"],
    "currentPlanVersion": null,
    "proposals": [],
    "operations": [],
    "queue": { "items": [], "removed": [] },
    "moduleDrafts": [],
    "unreadable": [],
    "conversations": [
      {
        "sessionId": "88887bf2-d428-5f9e-8d8b-ca7c4737e865",
        "title": "Статистика",
        "role": "main",
        "available": true,
        "linkedAt": "2026-12-24T09:00:00.000Z",
        "otherCourseTitles": []
      }
    ],
    "totalConversations": 1,
    "needsOwnConversation": false,
    "recipientOnboarding": null,
    "recipientQuestions": [],
    "chatModelProvider": "DeepSeek",
    "changeNumber": 0
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/invalid-input",
    "message": "1 field is wrong",
    "details": { "issues": [{ "path": "request.title", "reason": "empty", "limit": null }] }
  }
}
```

### learn_course_write:update

**Назначение.** Изменить название, описания, значок, язык или подробность объяснений ровно так, как попросил ученик. Задача 13. COURSE-49, ONB-15–ONB-17, ONB-31.

**Механизм и вызывающий.** `learn_course_write`, класс «пишет». Нужна просьба с точным новым значением. Неясное значение агент уточняет до вызова.

**Вход.** [`LearnCourseWriteUpdateRequest`](tools.md#запись). Кроме `courseId`, нужно хотя бы одно поле, иначе `invalid-input` с `required`. Не переданное поле не меняется.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |
| `title` | `string` | нет | 1–200 знаков | прежнее |
| `shortDescription` | `string` | нет | 1–500 знаков | прежнее |
| `description` | [CourseDescription](entities/common.md#coursedescription) | нет | все пять разделов, каждый 1–2 000 знаков | прежнее |
| `iconPath` | `string` | нет | PNG, JPEG или WebP, до 1 МиБ, [путь от агента](tools.md#файлы-и-адреса-от-агента) | прежний |
| `language` | `LanguageTag \| null` | нет | BCP 47. `null` — только у черновика: снова действует общее сведение, ONB-62. У действующего курса `null` — `invalid-input` с `required` | прежний |
| `detail` | `string \| null` | нет | 1–500 знаков словами ученика. `null` очищает: черновик снова следует за общим сведением, действующий курс берёт его один раз, ONB-62 | прежнее |

**Ответ.** [AgentCourseView](entities/course.md#agentcourseview) после записи, как в [`learn_course_read:course`](#learn_course_readcourse).

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `material-unavailable` | Файл значка не прочитан | `address`, `reason` | Другой путь. Остальные поля тоже не записаны |
| `invalid-input` | Файл значка не изображение: `format`. Больше предела: `too-large` | `issues` | Другой файл |

**Влияние на данные.**

| Курс | Порядок, решающая запись выделена |
| --- | --- |
| Действующий | файл значка, `course_files`, `course_changes` с `infoChanges` и основанием `direct-request`, **`courses`**: значение и `changeNumber + 1` |
| Черновик, `title`, описания, значок | то же. Рост номера закрывает показанный план, поэтому его тексты не заменят новых, COURSE-50 |
| Черновик, `language`, `detail` | **`learner_profiles.ownPreferences`**. Номер не растёт: предпочтений в записи черновика ещё нет. Показанный план сначала закрывается с причиной `outdated`, ONB-52 |
| Черновик, оба вида полей сразу | `proposals.closure`, `learner_profiles`, файл значка, `course_files`, `course_changes`, последней **`courses`**. После сбоя повтор дописывает остальное |

**Повтор и одновременность.** То же значение ничего не пишет, номер не растёт. Просьбы двух чатов действуют по порядку, последняя побеждает, отказа нет. Рост номера закрывает показанные предложения с причиной `outdated`, COURSE-50: агент показывает новое.

**Подтверждение.** Не нужно, COURSE-49. Готовые уроки, попытки и отметки не меняются.

**После изменения.** Событие `course` у действующего курса. Панель перечитывает `getCourse`, `getProgram`, `listCourses`. У черновика события нет.

**Статус.** Форматы и предел значка — предложение.

Запрос:

```json
{ "kind": "update", "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90", "title": "Статистика для продаж" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "texts": {
      "title": "Статистика для продаж",
      "shortDescription": "От среднего до сравнения групп",
      "description": {
        "about": "Базовая статистика на данных из продаж.",
        "outcomes": "Описывать выборку и сравнивать две группы.",
        "audience": "Тем, кто работает с таблицами.",
        "prerequisites": "Проценты и среднее.",
        "learningFlow": "Короткие уроки, практика после каждой темы."
      }
    },
    "state": "active",
    "origin": { "kind": "created" },
    "preferences": {
      "language": "ru",
      "detail": null,
      "readingLanguages": ["ru", "en"],
      "exampleContext": "продажи",
      "formatLimits": null
    },
    "rules": { "passThreshold": 30, "attemptLimit": null, "countingRule": "best" },
    "metrics": {
      "progressPercent": 0,
      "score": 0,
      "maxScore": 50,
      "preparedMaxScore": 0,
      "passThreshold": 30,
      "passed": false,
      "thresholdReachable": false
    },
    "modules": [
      {
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "number": "1",
        "title": "Описание данных",
        "readiness": "not-prepared",
        "caption": "not-prepared",
        "weightPercent": 100,
        "maxPoints": 50,
        "progressPercent": 0,
        "score": 0,
        "completed": false
      }
    ],
    "module": null,
    "missingForPlan": [],
    "currentPlanVersion": 1,
    "proposals": [],
    "operations": [],
    "queue": { "items": [], "removed": [] },
    "moduleDrafts": [],
    "unreadable": [],
    "conversations": [
      {
        "sessionId": "88887bf2-d428-5f9e-8d8b-ca7c4737e865",
        "title": "Статистика",
        "role": "main",
        "available": true,
        "linkedAt": "2026-12-24T09:00:00.000Z",
        "otherCourseTitles": []
      }
    ],
    "totalConversations": 1,
    "needsOwnConversation": false,
    "recipientOnboarding": null,
    "recipientQuestions": [],
    "chatModelProvider": "DeepSeek",
    "changeNumber": 2
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/material-unavailable",
    "message": "The icon file was not found",
    "details": { "address": "icon.png", "reason": "not-found" }
  }
}
```

### learn_course_write:link-conversation

**Назначение.** Связать беседу с курсом или сделать её основной по просьбе ученика. Задача 13. TEACH-40–TEACH-52, TEACH-67–TEACH-69.

**Механизм и вызывающий.** `learn_course_write`, класс «пишет». Вопрос о курсе в чужой беседе связи не создаёт, TEACH-49.

**Вход.** [`LearnCourseWriteLinkConversationRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |
| `sessionId` | `SessionId` | нет | беседа DSH этого профиля, не подчинённая | вызывающая беседа |
| `role` | [ConversationRole](entities/common.md#conversationrole) | да | `main`, `additional` | — |

**Ответ.** [ConversationView](entities/course.md#conversationview). `role` — действующая роль. `additional` для беседы, которая уже основная, ничего не меняет: ответ приходит с `role: 'main'`, а основную меняют, назначая другую, TEACH-48, TEACH-50.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | `role: 'main'`, а беседа основная у другого курса, включая черновики, TEACH-68 | `failedChecks`: `main-conversation-taken` | Предложить новый чат или роль `additional` |
| `entity-not-found` | DSH не знает такой беседы или она подчинённая | `entity: 'conversation'`, `id` | Связанную беседу взять из `AgentCourseView.conversations`. Новую связывают из неё самой, без `sessionId` |

**Влияние на данные.** `conversation_links`, если связи не было. Для `main` последней пишется **`courses.mainSessionId`**. Номер изменения не растёт. Переписка не копируется и не читается, TEACH-35.

**Повтор и одновременность.** Тот же курс, беседа и роль возвращают прежнюю связь с её временем. Условие TEACH-68 проверяется в общей очереди профиля. Два чата назначают основную: действует последняя.

**Подтверждение.** Не нужно, действие обратимо.

**После изменения.** Событий нет, панель бесед не показывает. Прежняя основная стала дополнительной, агент называет обе.

**Статус.** Правила. Отказ снимать основную роль без замены — предложение.

Запрос:

```json
{ "kind": "link-conversation", "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90", "role": "main" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "sessionId": "88887bf2-d428-5f9e-8d8b-ca7c4737e865",
    "title": "Статистика",
    "role": "main",
    "available": true,
    "linkedAt": "2026-12-24T09:00:00.000Z",
    "otherCourseTitles": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/precondition-failed",
    "message": "This conversation is the main one of another course",
    "details": {
      "failedChecks": [
        {
          "code": "main-conversation-taken",
          "detail": "The conversation is main in the course \"Linear algebra\". Offer a new chat or link it as additional.",
          "moduleIds": [],
          "stepIds": []
        }
      ]
    }
  }
}
```

## Ученик и диагностика

### learn_profile_read:learner

**Назначение.** Показать, что ученик рассказал о себе: общие сведения и профиль в курсе. Задача 14. ONB-13–ONB-19, ONB-42, ONB-43, ONB-54, ONB-61.

**Механизм и вызывающий.** `learn_profile_read`, класс «читает». Агент вызывает её до вопросов о цели и по просьбе ученика «что вы обо мне знаете».

**Вход.** [`LearnProfileReadLearnerRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | нет | черновик или действующий курс | только общие сведения |

**Ответ.** [LearnerView](entities/learner.md#learnerview).

| Поле | Без курса | Черновик | Действующий курс |
| --- | --- | --- | --- |
| `context` | все общие сведения | без исключённых в курсе, ONB-54 | без исключённых в курсе |
| `profile` | `null` | профиль, пустые поля — `null` | профиль |
| `preferences` | `null` | своё значение, а если его нет — общее, ONB-61 | из записи курса, общие не влияют, ONB-17 |
| `ownPreferences` | `null` | что названо именно для курса | `null` |
| `erasedStillUsedIn` | пусто: поле заполняет только стирание | пусто | пусто |

Неизвестное остаётся `null` или отсутствует в списке. Агент его не додумывает, ONB-22. Ответов диагностики здесь нет, DIAG-13.

**Ошибки.** Только общие.

**Влияние на данные.** Нет.

**Повтор и одновременность.** Безопасен.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет.

**Статус.** Правила.

Запрос:

```json
{ "view": "learner", "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "context": [
      { "key": "occupation", "text": "Аналитик в торговле", "updatedAt": "2026-12-24T08:50:00.000Z" },
      { "key": "reading-languages", "languages": ["ru", "en"], "updatedAt": "2026-12-24T08:50:00.000Z" }
    ],
    "profile": {
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "goal": "Сравнивать результаты акций",
      "scope": null,
      "motivation": null,
      "subjectExperience": "Считал среднее в таблицах",
      "difficulties": null,
      "time": { "hoursPerWeek": "3–4", "sessionLength": null, "deadline": "без срока" },
      "excludedFacts": [],
      "updatedAt": "2026-12-24T09:10:00.000Z"
    },
    "preferences": {
      "language": "ru",
      "detail": null,
      "readingLanguages": ["ru", "en"],
      "exampleContext": null,
      "formatLimits": null
    },
    "ownPreferences": {
      "language": null,
      "detail": null,
      "readingLanguages": null,
      "exampleContext": null,
      "formatLimits": null
    },
    "erasedStillUsedIn": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/course-not-found",
    "message": "Course not found or already deleted",
    "details": { "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
  }
}
```

### learn_learner_write:facts

**Назначение.** Сохранить, исправить, исключить из курса или стереть то, что ученик сообщил о себе. Задача 14. ONB-14–ONB-26, ONB-30–ONB-32, ONB-50, ONB-52, ONB-60, ONB-61.

**Механизм и вызывающий.** `learn_learner_write`, класс «пишет». Только слова ученика: предположения агента сюда не пишут, ONB-22, ONB-24. Вызывают после каждого блока ответов, ONB-50. Стирание — только по отдельной прямой просьбе, ONB-20.

**Вход.** [`LearnLearnerWriteFactsRequest`](tools.md#запись). Нужно хотя бы одно из `facts`, `profile` и `clearProfile`.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | для `profile`, `clearProfile`, `exclude`, `include` | черновик или действующий курс | — |
| `facts` | `FactInput[]` | нет | 1–11 записей, ключи не повторяются | — |
| `facts[].key` | [ContextFactKey](entities/common.md#contextfactkey) | да | перечень | — |
| `facts[].action` | перечень | да | `set`, `erase` меняют общее сведение. `exclude`, `include` — только использование в курсе | — |
| `facts[].values` | `string[]` | для `set`, кроме `format-limits` | одно значение, у `reading-languages` 1–20 разных BCP 47, у `explanation-language` один BCP 47 | — |
| `facts[].impossible`, `facts[].inconvenient` | `string[]` | для `set` у `format-limits` — хотя бы одно | до 20 значений, общих значений в двух списках нет, ONB-26 | пусто |
| `profile` | `LearnerProfileInput` | нет | хотя бы одно поле, пределы — [в таблице](#пределы-полей) | — |
| `clearProfile` | `LearnerProfileField[]` | нет | имена полей профиля без повторов. Одно поле в `profile` и `clearProfile` сразу — `duplicate` | — |
| `baseline` | [`LearnerFactObservation[]`](tools.md#запись) | нет | ровно одно наблюдение на каждое переданное поле, 1–23; без дубликатов, дат и лишних полей | без сравнения с прежним чтением |

Лишнее для действия поле — `invalid-input` с `not-allowed-together`. Дата рождения в `age` отклоняется с `format`: хранится возраст или диапазон, ONB-23. Не переданное поле профиля не меняется. Поле из `clearProfile` становится пустым, ONB-18. Предпочтение после этого берёт общее значение: у черновика оно и дальше следует за общим, ONB-61, у действующего курса подставляется один раз. Очистить `goal` можно, но план снова будет её ждать. Язык и подробность курса меняет `learn_course_write:update`.

В черновике ограничения форматов хранятся парой списков. Очистка одного уже пустого списка не меняет пару и дату. Чтобы снять явно заданную пустую пару и снова брать общие ограничения, очистите сразу `impossibleFormats` и `inconvenientFormats`. Очистка последнего непустого списка без явной замены также возвращает наследование; оставшийся непустой список сохраняется.

Для нового `age` допустимы число или числовой диапазон (например, `30`, `24–30`, `от 25 до 30 лет`, `about 30 years old`, `30+`). Числовые части содержат не более трёх цифр; разрешены обычные обозначения лет и приближённости на русском и английском. Прочий текст отклоняется с `format`; это правило входа, а не переоценка уже сохранённых записей.

**Наблюдения.** Для `set` и `erase` агент берёт `shared` из чтения ученика без `courseId`: текст, тег языка, список языков или пару списков ограничений. Для `exclude` и `include` наблюдение `exclusion` — признак наличия ключа в `profile.excludedFacts`. Для `profile` и `clearProfile` передают `profile`: ответ или время из профиля курса, предпочтение из `ownPreferences` черновика либо сохранённого `preferences` активного курса. `impossibleFormats` и `inconvenientFormats` наблюдают по отдельности. `null` — доказанное отсутствие значения, не ошибка чтения. Ограничения наблюдений: текст общего сведения — 500 знаков, текст курса — 2 000, списки — до 20 элементов до 500 знаков каждый; языковые поля содержат теги BCP 47. Если старое читаемое значение не укладывается в пределы, агент сообщает, что не может безопасно сравнить и сохранить этот блок; не сокращает значение и не переходит незаметно к записи без сравнения.

**Ответ.** [LearnerView](entities/learner.md#learnerview) после записи. При переданном `baseline` подтверждённый ответ может также содержать `conflicts`: область, поле и вытесненное подтверждённое значение (`value`) только для изменённых полей, а не наблюдение из запроса. `withheld: true` без значения означает конфликт по исключённому общему сведению в ответе курса либо по старому значению, выходящему за пределы. Общая запись без `courseId` может назвать вытесненное общее значение; действие включения или исключения показывает только вытесненный признак исключения, не само сведение. Данные конфликта остаются в рамке данных, в том числе при продолжении через `more`. `erasedStillUsedIn` заполнен только при `erase`: названия курсов, где значение осталось в предпочтениях или в подтверждённом резюме. Агент их называет, ONB-60. В задаче 14 проверяются только читаемые сохранённые предпочтения: действующие значения активного курса и собственные значения черновика, но не его наследуемый контекст. Неподтверждённая или неизвестная запись предпочтений или курса не служит доказательством.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `invalid-input` | Нет `courseId` там, где он нужен: `required` | `issues` | Назвать курс |
| `invalid-input` | `baseline` не соответствует переданным полям: `duplicate`, `not-allowed-together`, `required`, `format` или предел размера | `issues` | Исправить только названные поля; ничего не записано |

Стирание отсутствующего сведения ошибкой не считается: ответ показывает, что его нет.

**Влияние на данные.** Всё проверяется до первой записи.

| Что меняется | Запись | Номер курса |
| --- | --- | --- |
| Общее сведение | `learner_context` | не растёт |
| Профиль, исключения, предпочтения черновика | `learner_profiles` | не растёт |
| `readingLanguages`, `exampleContext`, форматы действующего курса | `course_changes`, **`courses.preferences`** | растёт на 1 |

Записи идут в этом порядке, каждая действует сама. После сбоя повтор дописывает остальное. Показанное предложение первого плана закрывается с причиной `outdated`, если изменилось то, что действует в этом курсе, ONB-52. Закрытие пишется первым, [порядок](entities/persistence.md#курс-и-план).

**Повтор и одновременность.** То же значение ничего не меняет, `updatedAt` и номер курса прежние. В очереди сервер сравнивает наблюдение с подтверждённым значением того же поля перед записью. Если текущее отличается и от наблюдения, и от значения после записи, последнее допустимое изменение действует, а в подтверждённом ответе назван конфликт. Даты и изменения других полей конфликт не создают. Для наблюдения каждой стороны ограничений применяют `null`, только если сохранённой пары нет, `[]` для явно сохранённой пары из двух пустых списков и `{ "kind": "paired-empty" }`, если эта сторона пуста, а другая заполнена. Заполненный список передают целиком. Маркер допустим только в `baseline` для переданного поля `profile` `impossibleFormats` или `inconvenientFormats`; его получают из сохранённой пары в существующем чтении. Такая пустая сторона не задаёт отдельного ограничения: появление или удаление ограничения другой стороны само по себе не создаёт конфликт. При этом отсутствующая пара и явно сохранённая пара из двух пустых списков остаются разными в обоих направлениях. Маркер не хранится и не возвращается как вытесненное значение. При конфликте ответ называет фактическое предыдущее значение, в том числе список `[]`, если он действительно был сохранён. Агент показывает конкурирующие значения, когда они доступны, и спрашивает, какое оставить. Без `baseline` форма ответа и порядок записи прежние: агент читает до и после записи, но сервер не доказывает конфликт двух чатов, читавших прежнее значение.

Данные о конфликте возвращаются только после подтверждения всех частей и успешного чтения результата. Если чтение или поздняя часть не удались, действует прежняя типизированная ошибка: подтверждённый префикс записи не откатывается, а сведения о конфликте из ошибки не выводятся. Перед повтором перечитывают то, что доступно, и не повторяют подтверждённую часть. По нечитаемому общему контексту `baseline` не заменяет авторитетное чтение и не даёт разрешения уверенно сравнить общую замену. Отдельное подтверждение независимого блока черновика при известном повреждении остаётся отдельным от ошибки чтения общего контекста.

**Подтверждение.** Не нужно: слова ученика и есть решение. Готовые уроки, попытки и результаты не меняются, ONB-31.

**После изменения.** Событие `course`, только если вырос номер действующего курса. Если сведение влияет на оставшийся план, агент предлагает `learn_plan_propose:change`, ONB-32.

**Статус.** Правила. Пределы числа значений — предложение.

Запрос:

```json
{
  "kind": "facts",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "facts": [{ "key": "occupation", "action": "set", "values": ["Аналитик в торговле"] }],
  "profile": { "goal": "Сравнивать результаты акций", "hoursPerWeek": "3–4" }
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "context": [
      { "key": "occupation", "text": "Аналитик в торговле", "updatedAt": "2026-12-24T08:50:00.000Z" },
      { "key": "reading-languages", "languages": ["ru", "en"], "updatedAt": "2026-12-24T08:50:00.000Z" }
    ],
    "profile": {
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "goal": "Сравнивать результаты акций",
      "scope": null,
      "motivation": null,
      "subjectExperience": "Считал среднее в таблицах",
      "difficulties": null,
      "time": { "hoursPerWeek": "3–4", "sessionLength": null, "deadline": "без срока" },
      "excludedFacts": [],
      "updatedAt": "2026-12-24T09:10:00.000Z"
    },
    "preferences": {
      "language": "ru",
      "detail": null,
      "readingLanguages": ["ru", "en"],
      "exampleContext": null,
      "formatLimits": null
    },
    "ownPreferences": {
      "language": null,
      "detail": null,
      "readingLanguages": null,
      "exampleContext": null,
      "formatLimits": null
    },
    "erasedStillUsedIn": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/invalid-input",
    "message": "1 field is wrong",
    "details": { "issues": [{ "path": "request.courseId", "reason": "required", "limit": null }] }
  }
}
```

### learn_course_read:diagnostic

**Назначение.** Прочитать диагностики курса и то, что известно из прошлых курсов. Задача 15. DIAG-13, DIAG-19–DIAG-24, DIAG-41, DIAG-42.

**Механизм и вызывающий.** `learn_course_read`, класс «читает». Вызывают перед началом диагностики, при возвращении к ней в любом чате и перед объяснением.

**Вход.** [`LearnCourseReadDiagnosticRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |

**Ответ.** [DiagnosticHistory](entities/learner.md#diagnostichistory). `diagnostics` — от новой к старой, вопросы дословно и в порядке добавления, `unansweredQuestionIds` — с чего продолжить. Снятых вопросов нет. `pastObservations` — до 100 новых записей: законченные диагностики и оценённые задания **других** курсов этого профиля с датой, новые выше. `totalPastObservations` — сколько их всего. Удалённые курсы и переписка в них не входят, DIAG-24. Диагностик не было — оба списка могут быть пусты.

**Ошибки.** Только общие.

**Влияние на данные.** Нет.

**Повтор и одновременность.** Безопасен. Второй чат продолжает ту же диагностику с первого вопроса без ответа.

**Подтверждение.** Не нужно, разрешения учесть прошлые наблюдения не спрашивают, DIAG-19. Использованное агент называет с датой, DIAG-20.

**После изменения.** Событий нет.

**Статус.** Правила. Отбор существенных наблюдений делает агент: сервер не оценивает их связь с предметом.

Запрос:

```json
{ "view": "diagnostic", "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "diagnostics": [
      {
        "diagnosticId": "cbf81abd-3f2c-5be2-b443-75f76698aa41",
        "kind": "required",
        "state": "in-progress",
        "startedAt": "2026-12-24T09:40:00.000Z",
        "finishedAt": null,
        "usedObservations": [],
        "premises": [
          {
            "premiseId": "mean",
            "statement": "Понимает, что среднее зависит от выбросов",
            "outcome": null,
            "doubtful": false,
            "interpretation": null
          }
        ],
        "questions": [
          {
            "questionId": "mean-1",
            "premiseId": "mean",
            "text": "В выборке 2, 3, 4 и 91. Что лучше описывает её: среднее или медиана? Почему?",
            "answer": null,
            "clarifications": []
          }
        ],
        "unansweredQuestionIds": ["mean-1"],
        "blocksPlan": true
      }
    ],
    "pastObservations": [
      {
        "source": "«Таблицы», задание 2.3",
        "description": "Верно посчитал среднее",
        "observedAt": "2026-11-02T12:00:00.000Z"
      }
    ],
    "totalPastObservations": 1
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/course-not-found",
    "message": "Course not found or already deleted",
    "details": { "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
  }
}
```

### learn_learner_write:diagnostic-start

**Назначение.** Начать диагностику с выбранными предпосылками и вопросами. Задача 15. DIAG-01–DIAG-03, DIAG-09–DIAG-11, DIAG-26, DIAG-32, DIAG-37–DIAG-41, DIAG-47.

**Механизм и вызывающий.** `learn_learner_write`, класс «пишет». Агент вызывает её вместе с первым вопросом ученику, когда материалы [готовы](../business-logic/onboarding-and-diagnostic.md#черновик-курса-до-плана): прочитаны, пробелы решены, база знаний построена или действует KB-09. Сервер требует меньше, только цель и прочитанный материал: долгую обработку ученик может не ждать. Отложенная или отвергнутая до первого вопроса диагностика не создаётся, DIAG-28.

**Вход.** [`LearnLearnerWriteDiagnosticStartRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |
| `diagnosticKind` | [DiagnosticKind](entities/common.md#diagnostickind) | да | по таблице ниже | — |
| `premises` | `PremiseInput[]` | да | не меньше одной, `premiseId` не повторяются | — |
| `questions` | `QuestionInput[]` | да | не меньше одного на каждую предпосылку, `questionId` не повторяются | — |
| `usedObservations` | `PastObservation[]` | да | можно пустой. Значения из `pastObservations` | — |

| Курс | Допустимый вид |
| --- | --- |
| Черновик | `required`, один раз. О новых предпосылках после её конца агент спрашивает в разговоре, DIAG-37 |
| Черновик, обязательная закончена | ещё и `optional`: ученик согласился углубить или повторить, DIAG-18, DIAG-44. План она не задерживает: `blocksPlan` равно `false`, в `missingForPlan` её нет, показанный план не закрывается |
| Установленный, обязательная ещё не закончена | `required`, DIAG-32 |
| Действующий, остальные случаи | `optional`, с согласия ученика, DIAG-38 |

Другой вид — `invalid-input` с путём `request.diagnosticKind` и причиной `unknown-value`. Вопросы не требуют среды выполнения, DIAG-26: это задаёт агент, сервер не проверяет.

**Ответ.** [DiagnosticView](entities/learner.md#diagnosticview) в состоянии `in-progress`. `blocksPlan: true` — план или уроки ждут её окончания.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | Черновик без цели: `goal-missing`. Нет материала ученика, прочитанного хотя бы частично: `learner-material-missing`. Установленному курсу они не нужны, DIAG-39, DIAG-40 | `failedChecks` | Уточнить цель или попросить материал |

**Влияние на данные.** Одна запись **`diagnostics`** с `startedAt`. Номер курса не растёт.

**Повтор и одновременность.** Если диагностика этого вида не закончена, возвращается она, переданные вопросы не добавляются: для них есть `diagnostic-update`. Законченная не меняется, новая получает свой `diagnosticId`.

**Подтверждение.** Не нужно. Обязательную требует правило, на проверку по желанию ученик соглашается словами, DIAG-38.

**После изменения.** Событий нет. Агент говорит, что диагностика началась и что «не знаю» — полноценный ответ, ONB-57, DIAG-12.

**Статус.** Правила. Допустимые `premiseId` — предложение.

Запрос:

```json
{
  "kind": "diagnostic-start",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "diagnosticKind": "required",
  "premises": [{ "premiseId": "mean", "statement": "Понимает, что среднее зависит от выбросов" }],
  "questions": [
    {
      "questionId": "mean-1",
      "premiseId": "mean",
      "text": "В выборке 2, 3, 4 и 91. Что лучше описывает её: среднее или медиана? Почему?"
    }
  ],
  "usedObservations": []
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "diagnosticId": "cbf81abd-3f2c-5be2-b443-75f76698aa41",
    "kind": "required",
    "state": "in-progress",
    "startedAt": "2026-12-24T09:40:00.000Z",
    "finishedAt": null,
    "usedObservations": [],
    "premises": [
      {
        "premiseId": "mean",
        "statement": "Понимает, что среднее зависит от выбросов",
        "outcome": null,
        "doubtful": false,
        "interpretation": null
      }
    ],
    "questions": [
      {
        "questionId": "mean-1",
        "premiseId": "mean",
        "text": "В выборке 2, 3, 4 и 91. Что лучше описывает её: среднее или медиана? Почему?",
        "answer": null,
        "clarifications": []
      }
    ],
    "unansweredQuestionIds": ["mean-1"],
    "blocksPlan": true
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/precondition-failed",
    "message": "The diagnostic cannot start yet",
    "details": {
      "failedChecks": [
        {
          "code": "goal-missing",
          "detail": "Ask about the goal and save it with learn_learner_write facts.",
          "moduleIds": [],
          "stepIds": []
        }
      ]
    }
  }
}
```

### learn_learner_write:diagnostic-update

**Назначение.** Записать ответы, поправить набор вопросов, закончить проверку по желанию. Задача 15. DIAG-12–DIAG-18, DIAG-25, DIAG-31, DIAG-34, DIAG-42–DIAG-46, ONB-59.

**Механизм и вызывающий.** `learn_learner_write`, класс «пишет». Вызывают после каждого ответа ученика. «Не знаю» пишут, только если ученик так сказал, и тому вопросу, на который оно дано, DIAG-43, [вопрос 27](../business-logic/owner-questions.md#вопрос-27).

**Вход.** [`LearnLearnerWriteDiagnosticUpdateRequest`](tools.md#запись). Кроме идентификаторов, нужно хотя бы одно изменение.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId`, `diagnosticId` | идентификаторы | да | диагностика этого курса | — |
| `answers` | `DiagnosticAnswerInput[]` | нет | вопрос назван один раз, `text` дословно, `outcome` — [AnswerOutcome](entities/common.md#answeroutcome) | — |
| `clarifications` | `ClarificationInput[]` | нет | вопрос уже с ответом или получает его в этом вызове | — |
| `addPremises` | `PremiseInput[]` | нет | новые `premiseId` | — |
| `addQuestions` | `QuestionInput[]` | нет | новые `questionId`, предпосылка есть или добавлена здесь | — |
| `withdrawQuestionIds` | `QuestionId[]` | нет | только вопросы без ответа, DIAG-45 | — |
| `doubtfulPremiseIds` | `PremiseId[]` | нет | предпосылки этой диагностики. **Весь** список сомнительных: новый заменяет прежний, пустой снимает сомнения | прежний список |
| `interpretations` | `InterpretationInput[]` | нет | предпосылки этой диагностики без повторов. `interpretation` — 1–2 000 знаков или `null`, чтобы убрать предположение. Только пока курс — черновик | прежние |
| `finishOptional` | `boolean` | нет | `true` — только у вида `optional` | `false` |

Сервер применяет поля в порядке: снять вопросы, добавить предпосылки, добавить вопросы, записать ответы, уточнения, отметить сомнения, проверить окончание. Предпосылка без единого вопроса после снятия убирается.

**Окончание.** Обязательная заканчивается сама в том же вызове, где не осталось вопросов без ответа, DIAG-31. Поэтому уточняющий вопрос по DIAG-14 передают вместе с ответом, который его вызвал. Проверка по желанию заканчивается так же или через `finishOptional`, DIAG-44. У обязательной должен остаться хотя бы один вопрос с ответом: снять все нельзя, `invalid-input` с `empty`. Проверку по желанию `finishOptional` заканчивает и без единого ответа. Итог предпосылки: `observed`, если есть ответ кроме «не знаю», иначе `unverified`. У предпосылки из `doubtfulPremiseIds` всегда `unverified`, DIAG-42. Если сомнение видно только из последнего ответа, его передают в том же вызове: после окончания итог не меняется.

**Ответ.** [DiagnosticView](entities/learner.md#diagnosticview) после записи.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `entity-not-found` | Нет диагностики, вопроса или предпосылки | `entity`: `diagnostic`, `question` или `premise` | Прочитать `learn_course_read:diagnostic` |
| `invalid-input` | Законченной диагностике передано что-то кроме `clarifications`, `interpretations` и `answers` к её вопросам: `not-allowed-together`. `interpretations` у действующего курса: то же | `issues` | Дополнить ответ через `clarifications`. О новых предпосылках агент спрашивает в разговоре и пишет ответ в сведения курса, DIAG-37 |
| `invalid-input` | `questionId` или `premiseId` уже есть с другим текстом: `duplicate` | `issues` | Дать новое имя |

**Предположение агента** можно уточнять до утверждения плана, и после конца диагностики: ответы, итоги и `finishedAt` при этом не меняются, DIAG-37. Показанный план сначала закрывается с `outdated`: предположения входят в его резюме, PLAN-24.

**Влияние на данные.** Одна запись **`diagnostics`**: ответы, итоги и `finishedAt` вместе. Номер курса не растёт, баллов и попыток нет, DIAG-08.

**Повтор и одновременность.** Тот же текст ответа, то же уточнение и тот же вопрос с тем же именем второй раз не пишутся, это не ошибка. Так же отвечает и законченная запись: второй чат мог закончить её последним ответом. Другой ответ на её вопрос сохраняется уточнением, итоги предпосылок не меняются, DIAG-48. Если на вопрос уже есть другой ответ, первый остаётся, а новый добавляется к нему уточнением с датой, ONB-59: так сходятся и два чата. Агент спрашивает, какой учитывать.

**Подтверждение.** Не нужно. «Хватит» обязательную не заканчивает: ответы сохранены, план или уроки ждут.

**После изменения.** У установленного курса окончание обязательной открывает все уроки, DIAG-46: событие `lessons-opened`, панель перечитывает `getCourse`, `getProgram`, `listCourses`. Затем агент предлагает маршрут через `learn_course_write:recipient-answers`. У остальных курсов событий нет. Агент говорит, что диагностика закончена, ONB-57.

**Статус.** Правила. Порядок применения полей — предложение.

Запрос:

```json
{
  "kind": "diagnostic-update",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "diagnosticId": "cbf81abd-3f2c-5be2-b443-75f76698aa41",
  "answers": [{ "questionId": "mean-1", "text": "Медиана, потому что 91 сильно тянет среднее.", "outcome": "correct" }]
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "diagnosticId": "cbf81abd-3f2c-5be2-b443-75f76698aa41",
    "kind": "required",
    "state": "finished",
    "startedAt": "2026-12-24T09:40:00.000Z",
    "finishedAt": "2026-12-24T09:52:00.000Z",
    "usedObservations": [],
    "premises": [
      {
        "premiseId": "mean",
        "statement": "Понимает, что среднее зависит от выбросов",
        "outcome": "observed",
        "doubtful": false,
        "interpretation": null
      }
    ],
    "questions": [
      {
        "questionId": "mean-1",
        "premiseId": "mean",
        "text": "В выборке 2, 3, 4 и 91. Что лучше описывает её: среднее или медиана? Почему?",
        "answer": {
          "text": "Медиана, потому что 91 сильно тянет среднее.",
          "outcome": "correct",
          "answeredAt": "2026-12-24T09:52:00.000Z"
        },
        "clarifications": []
      }
    ],
    "unansweredQuestionIds": [],
    "blocksPlan": false
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/entity-not-found",
    "message": "No such question in this diagnostic",
    "details": { "entity": "question", "id": "mean-7" }
  }
}
```

## План и подтверждение

### learn_course_read:plan

**Назначение.** Прочитать версию плана целиком, с источниками и историей версий. Задача 16. PLAN-06, PLAN-08, PLAN-13, PLAN-22–PLAN-25, COURSE-21, ADAPT-20.

**Механизм и вызывающий.** `learn_course_read`, класс «читает».

**Вход.** [`LearnCourseReadPlanRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |
| `planVersion` | `number` | нет | целое от 1 | действующая версия, у черновика — последняя показанная |

**Ответ.** [PlanView](entities/course.md#planview).

| Поле | Когда что приходит |
| --- | --- |
| `state`, `closeReason` | [Вычисляются](entities/common.md#planversionstate) по последнему предложению, которое называет версию |
| `rules`, `maxScore` | Правила, предложенные этой версией. Действующие сейчас — в `AgentCourseView.rules` |
| `materials` | Полные представления материалов набора: сначала от ученика, затем от агента, PLAN-22. Пробелы и решения по ним — внутри |
| `summary`, `courseTexts` | `null`, если версия их не меняла. У установленного курса резюме нет |
| `versions` | Все версии от новой к старой, в том числе отклонённые и закрытые |

Показанная правка действующего плана по умолчанию не читается: её номер — в `ProposalView.parts`.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `entity-not-found` | Версии нет или у черновика ещё нет ни одной | `entity: 'plan-version'`, `id`: номер, а без него `courseId` | Посмотреть `missingForPlan`, затем `learn_plan_propose:first` |

**Влияние на данные.** Нет.

**Повтор и одновременность.** Безопасен. Содержание версии неизменно, меняется только состояние.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет.

**Статус.** Правила. Версия по умолчанию — предложение.

Запрос:

```json
{ "view": "plan", "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "planVersion": 1,
    "state": "approved",
    "closeReason": null,
    "modules": [
      {
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "title": "Описание данных",
        "learnerActions": ["Описывает выборку"],
        "topics": ["Среднее и медиана"],
        "prerequisites": ["Проценты"],
        "sources": [
          {
            "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
            "materialVersion": 1,
            "resultNumber": null,
            "locator": { "kind": "page", "label": "Страницы 40–72", "start": 40, "end": 72 },
            "fragmentKind": "verbatim"
          }
        ],
        "fromModelKnowledge": false,
        "expectedPractice": "Расчёты по таблице",
        "workload": { "minHours": 4, "maxHours": 6 },
        "weightPercent": 100,
        "maxPoints": 50,
        "execution": { "required": false, "languages": [] }
      }
    ],
    "materials": [
      {
        "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
        "title": "Статистика для начинающих",
        "kind": "file",
        "addedBy": "learner",
        "purpose": "basis",
        "state": "approved",
        "completeness": "full",
        "gaps": [],
        "checkOriginalPlaces": [],
        "gapsDecided": true,
        "currentVersion": 1,
        "versions": [
          {
            "materialVersion": 1,
            "state": "current",
            "origin": { "address": "statistics.pdf", "readAt": "2026-12-24T10:15:30.000Z" },
            "copyState": "full",
            "noCopyReason": null,
            "volume": { "pages": 180, "durationSeconds": null, "byteSize": 8400000 },
            "completeness": "full"
          }
        ],
        "packageTransfer": "undecided",
        "packagedState": null,
        "transcriptOf": null,
        "addedAt": "2026-12-24T10:15:30.000Z"
      }
    ],
    "rules": { "passThreshold": 30, "attemptLimit": null, "countingRule": "best" },
    "maxScore": 50,
    "courseTexts": {
      "title": "Статистика для аналитика",
      "shortDescription": "От среднего до сравнения групп",
      "description": {
        "about": "Базовая статистика на данных из продаж.",
        "outcomes": "Описывать выборку и сравнивать две группы.",
        "audience": "Тем, кто работает с таблицами.",
        "prerequisites": "Проценты и среднее.",
        "learningFlow": "Короткие уроки, практика после каждой темы."
      }
    },
    "summary": {
      "learnerWords": "Нужна статистика для работы с продажами.",
      "observations": "Среднее считает верно.",
      "assumptions": "Графики знакомы.",
      "unverified": "Дисперсия: короткое повторение в модуле 1.",
      "planImpact": "Первый модуль начинается с описания данных."
    },
    "limitations": [],
    "coverage": [
      {
        "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
        "topic": "Дисперсия",
        "included": false,
        "reason": "Не нужна для цели"
      }
    ],
    "approvedAt": "2026-12-24T10:45:00.000Z",
    "versions": [
      {
        "planVersion": 1,
        "state": "approved",
        "reason": "Первый план по материалам ученика",
        "createdAt": "2026-12-24T10:40:00.000Z",
        "approvedAt": "2026-12-24T10:45:00.000Z"
      }
    ]
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/entity-not-found",
    "message": "This course has no plan yet",
    "details": { "entity": "plan-version", "id": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
  }
}
```

### learn_plan_propose:first

**Назначение.** Предложить первый план черновика или его правку, ничего не применяя. Задача 16. PLAN-01–PLAN-31, PLAN-40–PLAN-43, PLAN-45–PLAN-49, KB-09, ONB-46–ONB-48.

**Механизм и вызывающий.** `learn_plan_propose`, класс «пишет». Агент вызывает её, когда `missingForPlan` пуст или в нём только `knowledge-base`, а ученик не хочет ждать, `withoutFullBase`: условия ниже проверяют то же, и снова после каждой просьбы ученика исправить план.

**Вход.** [`LearnPlanProposeRequest`](tools.md#запись) с `kind: 'first'`.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик | — |
| `reason` | `string` | да | [пределы](#пределы-полей) | — |
| `modules` | `PlannedModuleInput[]` | да | не меньше одного, порядок — рекомендованный | — |
| `modules[].moduleId` | `ModuleId` | нет | модуль прежней версии этого плана, чтобы сохранить его идентификатор | новый |
| `modules[].title` | `string` | да | 1–200 знаков | — |
| `modules[].learnerActions`, `topics` | `string[]` | да | не меньше одного | — |
| `modules[].prerequisites` | `string[]` | да | можно пустой | — |
| `modules[].sources` | `SourceInput[]` | да | пустой только с `fromModelKnowledge: true`, PLAN-16 | — |
| `modules[].fromModelKnowledge` | `boolean` | да | `true` — опоры в материалах нет, модуль получает пометку «из знаний модели», PLAN-16. Источники при этом можно назвать | — |
| `modules[].expectedPractice` | `string` | да | 1–500 знаков: какую практику получит ученик, PLAN-08 | — |
| `modules[].minHours`, `maxHours` | `number` | да | больше 0, `minHours` не больше `maxHours`, PLAN-41 | — |
| `modules[].weightPercent` | `number` | да | целое от 1, вместе 100 | — |
| `modules[].maxPoints` | `number` | да | целое от 0 | — |
| `modules[].executionLanguages` | `string[]` | да | поле `language` из `languages` или `availableLanguages`, [PracticeView](entities/practice.md#practiceview). Другое значение — `language-unsupported`. Пусто — код не запускается | — |
| `materials` | `MaterialVersionRef[]` | да | не меньше одной, без повторов. Все `sources` названы и здесь | — |
| `rules` | [CourseRules](entities/common.md#courserules) | да | PASS-07, ATT-10, SCORE-05 | — |
| `texts` | [CourseTexts](entities/course.md#coursetexts) | да | краткое описание и описание не `null` | — |
| `summary` | [LearnerSummary](entities/course.md#learnersummary) | да | все пять полей, ONB-47 | — |
| `limitations` | `string[]` | да | можно пустой. Сюда же — нехватка времени и форматов | — |
| `coverage` | `TopicCoverage[]` | да | взятые и не взятые темы с причиной, PLAN-06 | — |
| `withoutFullBase` | `boolean` | нет | `true` — только по просьбе ученика: не ждать базу знаний | `false` |

`place` — подпись места ровно из `learn_material_read`, для неизвестного места — `unknown`. Глава или другой диапазон — `place` первого места и `lastPlace` последнего того же материала. Сервер принимает диапазон, если в нём прочитано хотя бы одно место, а непрочитанные показывает среди пробелов. Номер результата обработки сервер подставляет сам.

**Условия.** Условия, которые предложение само не снимет, дают отказ `precondition-failed`, и ничего не пишется: надо исправить план или закончить шаг, который назван в `missingForPlan`. Остальные сохраняются вместе с предложением: их снимает решение ученика, PLAN-44.

| Условие в `failedChecks` | Когда | Где видно |
| --- | --- | --- |
| `goal-missing`, `diagnostic-missing`, `learner-material-missing` | Только у первого плана: нет цели или охвата, ONB-37, обязательная диагностика не закончена, нет прочитанного материала ученика, PLAN-02, PLAN-03 | отказ |
| `knowledge-base-building` | Только у первого плана, PLAN-50: база знаний строится, не начата, хотя для неё всё готово, или ставится её среда, а `withoutFullBase` не `true`. То же условие, что у `knowledge-base` в [`missingForPlan`](#learn_course_readcourse). При подтверждении не проверяется: показанный план базу уже не ждёт | отказ. Подождать или начать построение. Ученик не хочет ждать — `withoutFullBase: true`. Построение и установка продолжаются, план опирается на готовую часть базы, а в остальном на поиск по словам. Их конец показанный план не закрывает. Просьба сохранена с версией плана: построение, которое ещё ни разу не начиналось, начнётся само и [после утверждения](entities/course.md#база-знаний-после-утверждения) |
| `explanation-language-missing` | Только у первого плана: языка нет ни в профиле курса, ни в общих сведениях, а утверждённый курс без него записать нельзя | отказ. Записать язык разговора через [`learn_course_write:update`](#learn_course_writeupdate), ONB-34 |
| `module-field-missing`, `module-without-source`, `source-invalid` | Нет модулей или пусто поле PLAN-08. Нет ни источника, ни пометки «из знаний модели». `place` не найден в прочитанном или назван непрочитанный | отказ |
| `weights-invalid`, `max-points-invalid`, `no-graded-practice` | Веса вместе не 100, PLAN-10. Максимум меньше 0. Сумма максимумов 0, PLAN-11 | отказ |
| `threshold-invalid`, `rules-invalid` | Порог вне 1 и суммы максимумов, PASS-07, PASS-11. Лимит или учёт недопустимы | отказ |
| `language-unsupported`, `summary-missing` | Язык DSH Learn не поддерживает. Нет названия, описания или резюме | отказ |
| `gaps-undecided`, `practice-not-enabled` | Нет решения о показанном пробеле, MAT-60. У материала, который план называет, снимает препятствие только решение «продолжить»: «заменить» и «отложить» означают, что без новой версии или другого материала на него не опираются. Нужна среда, а выбор не «включено», PLAN-26 | предложение сохранено, условие в `ProposalView.failedChecks` |
| `prepared-module-changed` | Меняются рамки готового модуля или он убран, а части `content` нет, ADAPT-36, ADAPT-38 | предложение сохранено, нужен `learn_content_propose` с `planProposalId` |

**Ответ.** [ProposalView](entities/changes.md#proposalview) с одной частью `plan`. `consequences: null`: последствий у первого плана нет. `comparison` составляет сервер из версии по [списку перед утверждением](../business-logic/plan-and-modules.md#что-показано-перед-утверждением): 1) название и описания; 2) цель и охват, в том числе что не входит; 3) резюме; 4) модули по порядку со всеми полями и пометками «из знаний модели»; 5) источники, какие темы материалов взяты, какие нет и почему, PLAN-06, непрочитанные части и решения по ним; 6) правила и максимум курса; 7) ограничения, в том числе состояние базы, его сервер добавляет сам: «План составлен, пока база знаний не готова: N из M фрагментов». Готовых фрагментов нет, потому что среды нет, она ещё ставится или построение не удалось, — «Базы знаний нет, поиск шёл по словам», KB-09. То же стоит в вопросе при утверждении; 8) фраза «Утверждение сохранит план. Подготовку модуля вы запустите отдельно». У правки — ещё отличия от прежней версии. Идентификаторы модулей даёт `learn_course_read:plan`.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | Условия со словом «отказ» выше. Названы все сразу | `failedChecks` с `moduleIds` | Исправить план или вернуться к шагу из `missingForPlan` |
| `entity-not-found` | Материала, его версии или прежнего `moduleId` нет | `entity`, `id` | Прочитать список материалов или прежний план |
| `invalid-input` | Курс уже действующий: путь `request.kind`, `unknown-value` | `issues` | `learn_plan_propose:change` |

**Влияние на данные.** [Порядок](entities/persistence.md#курс-и-план): `plan_versions` со следующим номером, **`proposals`** с основанием, затем `closure` прежнего предложения: `revised`, если правка идёт из той же беседы, иначе `newer-exists`. Номер курса не растёт, черновик не меняется.

**Повтор и одновременность.** То же содержание на том же основании возвращает открытое предложение. Другое закрывает прежнее из любого чата, PLAN-42. Показанный план закрывается с причиной `outdated`, если изменились сведения, материалы, в том числе назначение любого из них, PLAN-32. Новая версия источника без решения ученика его не закрывает, MAT-79, [порядок](entities/persistence.md#курс-и-план). Решение о пробеле его не закрывает: оно только снимает препятствие. Номера версий не используются повторно, COURSE-82.

**Подтверждение.** Не нужно: ничего не действует. Ученик отвечает в [`learn_proposal_confirm`](#learn_proposal_confirm).

**После изменения.** Событий нет. Агент показывает `comparison`, источники, пробелы и отвечает на вопросы.

**Статус.** Правила. Деление условий на отказ и `failedChecks` — предложение: иначе не получить `planProposalId` для составного предложения.

Запрос:

```json
{
  "kind": "first",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "reason": "Первый план по материалам ученика",
  "modules": [
    {
      "title": "Описание данных",
      "learnerActions": ["Описывает выборку"],
      "topics": ["Среднее и медиана"],
      "prerequisites": ["Проценты"],
      "sources": [
        {
          "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
          "materialVersion": 1,
          "place": "Страница 40",
          "lastPlace": "Страница 72"
        }
      ],
      "fromModelKnowledge": false,
      "expectedPractice": "Расчёты по таблице",
      "minHours": 4,
      "maxHours": 6,
      "weightPercent": 100,
      "maxPoints": 50,
      "executionLanguages": []
    }
  ],
  "materials": [{ "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d", "materialVersion": 1 }],
  "rules": { "passThreshold": 30, "attemptLimit": null, "countingRule": "best" },
  "texts": {
    "title": "Статистика для аналитика",
    "shortDescription": "От среднего до сравнения групп",
    "description": {
      "about": "Базовая статистика на данных из продаж.",
      "outcomes": "Описывать выборку и сравнивать две группы.",
      "audience": "Тем, кто работает с таблицами.",
      "prerequisites": "Проценты и среднее.",
      "learningFlow": "Короткие уроки, практика после каждой темы."
    }
  },
  "summary": {
    "learnerWords": "Нужна статистика для работы с продажами.",
    "observations": "Среднее считает верно.",
    "assumptions": "Графики знакомы.",
    "unverified": "Дисперсия: короткое повторение в модуле 1.",
    "planImpact": "Первый модуль начинается с описания данных."
  },
  "limitations": [],
  "coverage": [
    {
      "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
      "topic": "Дисперсия",
      "included": false,
      "reason": "Не нужна для цели"
    }
  ]
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "proposalId": "e47af613-ad0f-5635-9cb6-788fa47385ba",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "state": "shown",
    "parts": [{ "kind": "plan", "planVersion": 1 }],
    "reason": "Первый план по материалам ученика",
    "comparison": "Один модуль, 50 баллов, 4–6 часов.",
    "consequences": null,
    "failedChecks": [],
    "shownAt": "2026-12-24T10:40:00.000Z",
    "closeReason": null,
    "replacedBy": null,
    "canShowAgain": false
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/precondition-failed",
    "message": "The plan cannot be proposed",
    "details": {
      "failedChecks": [
        {
          "code": "weights-invalid",
          "detail": "Module weights sum to 90. They must be integers from 1 and total 100.",
          "moduleIds": [],
          "stepIds": []
        }
      ]
    }
  }
}
```

### learn_proposal_confirm

**Назначение.** Спросить ученика о сохранённом предложении любого вида и применить то, на что он согласился. Задача 16. AGENT-11–AGENT-14, AGENT-23–AGENT-31, PLAN-32–PLAN-37, PLAN-44, COURSE-48, COURSE-50, COURSE-51, COURSE-88–COURSE-93, ADAPT-04, ADAPT-09, ADAPT-10, ADAPT-37, REGR-17.

**Механизм и вызывающий.** `learn_proposal_confirm`, класс «спрашивает», один вариант. Вопрос DSH задаёт само действие. Подчинённый агент его задать не может.

**Вход.** [`LearnProposalConfirmRequest`](tools.md#вопросы-ученику). О согласии ученика поля нет.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |
| `proposalId` | `ProposalId` | да | предложение этого курса | — |

**Порядок.**

1. Предложение уже применено — сразу `already-applied`, вопроса нет.
2. Закрыто или отклонено — `proposal-closed`. Устаревшее основание закрывает его здесь же. У черновика основание — не только номер: новый материал, исключение, другое назначение материала и новый результат чтения тоже закрывают показанный план, PLAN-32. Кроме результата, который добавил только места с решением «продолжить», MAT-155, или относится к версии, которую ученик ещё не принял, MAT-79: план на них не опирается. Исключение — предложение с `canShowAgain: true`: сервер без вопроса пишет новое с тем же составом, основанием и свежими последствиями и отвечает `course-changed`, COURSE-85, [правило](entities/changes.md#proposalview).
3. Проверяются условия всех частей. Не выполнены — `precondition-failed`, вопроса нет.
4. Последствия считаются заново. Именно их показывает вопрос.
5. Вопрос DSH: один на предложение, ADAPT-37. Два вопроса только у `check` вместе с `regrade`, REGR-17, [правила вопроса](conventions.md#вопрос-dsh).
6. После ответа в очереди курса снова проверяются пункты 1–4, затем пишутся данные.

**Что видит ученик.** В `detail`: `comparison`, непрочитанные части и решения по ним, последствия «было — станет» или прямые слова, что влияния нет, операции, которые будут остановлены, и модули, которые уйдут из очереди. Для каждого модуля из `replacementsToClose` — отдельная строка, ADAPT-41: «Собранная замена модуля N больше не подойдёт. Её черновики останутся, новый вариант соберут из них», а если модуль убран — «Собранная замена модуля N будет потеряна». У части `content` сказано, что отказ оставит черновики. Затем пояснение агента с подписью, что это его слова.

| Часть | Вопрос | Решающая запись `courses` меняет | Событие |
| --- | --- | --- | --- |
| `plan`, первый | «Утвердить план» / «Не утверждать» | план, правила, тексты, `preferences`, `active`, номер | `library`, `course` |
| `plan`, изменение | «Изменить план» / «Оставить прежний» | план, правила, материалы, номер | `course`; `preparation` у остановленных модулей |
| `content` | «Заменить содержание» / «Оставить прежнее» | указатели составов, номер | `course`, `progress` по изменённым шагам |
| `plan` и `content` вместе | «Изменить план и содержание» / «Оставить прежние» | то же, что обе строки выше, одной записью | события обеих строк |
| `rules` | «Изменить правила» / «Оставить прежние» | правила, номер | `course`. По нему панель перечитывает показатели и открытый шаг: лимит и учтённый результат могли смениться. Отдельных событий `progress` нет |
| `check` | «Исправить проверку» / «Не исправлять» | составы с новой `checkVersion`, номер | `course` |
| `regrade` | «Пересмотреть попытки» / «Оставить результаты» | номер. Сами пересмотры записаны раньше | `course`, `progress` по шагам |
| `material-version` | «Перейти на новую версию» / «Оставить прежнюю». Условия и запись — как у [`learn_material_decide:version`](creation-materials.md#learn_material_decideversion) | версия плана или принятая версия, номер | `course`; `preparation` у остановленных модулей |

Подписи — образец, тексты вне контракта. `check` можно принять без `regrade`, обратное невозможно, REGR-17. У плана с содержанием ответ один: согласие подтверждает обе части, отказ отклоняет всё, ADAPT-37. В `detail` названы обе части и последствия для попыток и баллов.

**Ответ.** [ConfirmationOutcome](entities/changes.md#confirmationoutcome).

| `result` | Что случилось | Поля | Что делает агент |
| --- | --- | --- | --- |
| `applied` | Всё подтверждённое действует | `changeNumber`, `approvedParts`, `proposal` в `applied` | Называет результат. Подготовку не начинает, PLAN-34 |
| `already-applied` | Применено раньше, в том числе из другого чата | прежние `confirmationId` и `changeNumber` | То же, без повторного действия |
| `declined` | Отказ записан | `proposal` в `declined`, `changeNumber: null` | Спрашивает, что исправить. Черновики отклонённого состава целы: исправленный вариант собирают из них через `learn_content_propose:edit`, COURSE-84. Весь модуль заново не готовят, платят только за само исправление. Первый план отклонён — курс остаётся черновиком, PLAN-43 |
| `no-answer` | Пропуск, закрытая карточка или свой текст | `confirmationId: null`, предложение `shown` | Отвечает на текст. Вопрос снова — по просьбе ученика |
| `consequences-changed` | Пока ждали ответа, появились попытки или отметки, и разница между «до» и «после» стала другой, COURSE-50 | предложение `shown` с новыми `consequences` | Показывает новые последствия и вызывает снова |
| `course-changed` | Вырос номер курса. Или у предложения с `check` после его создания оценена ещё одна попытка этой версии, REGR-11: оно закрыто с `outdated`, `learn_regrade_propose:check` вызывают снова | Собранный состав ещё годится — `proposal` новое, `shown`. Иначе прежнее, `closed` с `outdated` | Новое показывает и подтверждает его `proposalId`. Иначе строит предложение заново |

`operation` — подготовка, которую остановило или закрыло применение. Если модуль, который готовился, убран из плана и начался следующий модуль очереди, `operation` называет уже его: исполнитель — эта беседа, агент продолжает его в этом же ходе, OP-27. Закрытую видно в `learn_course_read:operations`. `queue` — очередь, если она изменилась. `learnerText` — свой текст ученика при `no-answer`. `practice`, `processingEnvironment` и `gapChoice` — `null`, `failedSessions` пуст.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | Условия [плана](#learn_plan_proposefirst) или [содержания](#learn_content_proposeedit) не выполнены до вопроса или после ответа | `failedChecks` | Устранить каждое. Предложение остаётся |
| `proposal-closed` | Предложение закрыто или отклонено раньше | `proposalId`, `state`, `replacedBy` | Показать `replacedBy` или построить новое |
| `confirmation-unavailable` | Подчинённый агент, нет живого агента или отвечать некому, AGENT-27 | `reason` | [Следующий шаг](tools.md#ошибка-инструмента) |
| `write-failed` | Запись не подтверждена. Действует прежнее | `reason` | Прочитать курс, затем вызвать снова: нужен новый ответ, COURSE-92 |

**Влияние на данные.** Порядок по видам — в [таблице](entities/persistence.md#порядок-записи): пересмотры, `confirmations`, `materials`, `course_changes`, последней **`courses`**. Отказ: `confirmations`, **`proposals.closure`**. После решающей записи:

- подготовка модуля, чьи рамки изменились, получает `stopped` с причиной `plan-changed`, её очередь снята. Подготовка убранного модуля закрыта с `module-removed`, черновики убраны, ADAPT-17, MOD-43;
- модуль с изменёнными рамками или убранный уходит из очереди с причиной `plan-changed`, остальные остаются;
- состав собранной замены модуля с новыми рамками закрывается, COURSE-85. Операция и черновики остаются: новый состав собирает из них `learn_content_propose:edit`. После нового названия, веса или места модуля прежний состав можно показать снова;
- операция убранного модуля, в том числе с собранной заменой, закрыта с `module-removed`, её черновики убраны;
- у принятого состава черновики, из которых он собран, убраны.

**Повтор и одновременность.** Ключ — `proposalId`. Поздний ответ второго чата, в том числе отказ, ничего не меняет. Остановка хода или перезапуск оставляют предложение показанным, AGENT-29.

**Подтверждение.** Это и есть оно. Отвечает владелец на вопрос DSH.

**После изменения.** События — в таблице частей. Об успехе агент говорит только после `applied`, AGENT-13.

**Статус.** Способ утверждён. Подписи и порядок событий — предложение. Работа вопроса из инструмента проверяется в Задаче 01.

Запрос:

```json
{ "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90", "proposalId": "e47af613-ad0f-5635-9cb6-788fa47385ba" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "result": "applied",
    "confirmationId": "182e8a7c-2877-56e5-9756-6aa3b69443c7",
    "changeNumber": 1,
    "approvedParts": ["plan"],
    "proposal": {
      "proposalId": "e47af613-ad0f-5635-9cb6-788fa47385ba",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "state": "applied",
      "parts": [{ "kind": "plan", "planVersion": 1 }],
      "reason": "Первый план по материалам ученика",
      "comparison": "Один модуль, 50 баллов, 4–6 часов.",
      "consequences": null,
      "failedChecks": [],
      "shownAt": "2026-12-24T10:40:00.000Z",
      "closeReason": null,
      "replacedBy": null,
      "canShowAgain": false
    },
    "operation": null,
    "queue": null,
    "practice": null,
    "processingEnvironment": null,
    "gapChoice": null,
    "learnerText": null,
    "failedSessions": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/proposal-closed",
    "message": "A newer proposal exists",
    "details": {
      "proposalId": "e47af613-ad0f-5635-9cb6-788fa47385ba",
      "state": "closed",
      "replacedBy": "6eb54c63-8908-532d-9671-c2f1ba1ca717"
    }
  }
}
```

### learn_plan_propose:change

**Назначение.** Предложить изменение действующего плана и показать последствия. Задача 19. ADAPT-01–ADAPT-20, ADAPT-30–ADAPT-40, COURSE-48, PLAN-36, PLAN-40, PLAN-44, PASS-09, PASS-11.

**Механизм и вызывающий.** `learn_plan_propose`, класс «пишет». Повод — просьба ученика, новый материал, цель или трудность, ADAPT-01.

**Вход.** [`LearnPlanProposeRequest`](tools.md#запись) с `kind: 'change'`. Поля и пределы — как у [`first`](#learn_plan_proposefirst), отличия:

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `modules` | `PlannedModuleInput[]` | да | весь новый план, а не отличия. Прежний модуль называют по `moduleId`. Не названный прежний модуль убран | — |
| `materials` | `MaterialVersionRef[]` | да | весь новый набор. Можно назвать предложенную версию источника, ADAPT-34 | — |
| `rules` | [CourseRules](entities/common.md#courserules) | нет | нужен, если прежний порог больше нового максимума, ADAPT-14 | действующие правила, PLAN-40 |
| `texts`, `summary` | как у `first` | нет | — | прежние тексты. Резюме версии `null` |

**Веса.** Сервер их не распределяет. Агент делит по [ADAPT-40](../business-logic/plan-and-modules.md#вес-максимум-и-удаление-модулей), сервер проверяет сумму и показывает прогресс до и после.

**Условия.** Те же, что [у первого плана](#learn_plan_proposefirst), кроме цели, диагностики и материала ученика у установленного курса, ADAPT-31, ADAPT-32. Дополнительно:

| Условие | Когда | Где видно |
| --- | --- | --- |
| `plan-not-approved` | Курс ещё черновик | отказ |
| `last-module` | Не осталось ни одного модуля, ADAPT-39 | отказ. Удалить курс — отдельное действие |
| `threshold-invalid` | Порог больше нового максимума, `rules` не передан | отказ. Предложить порог в том же вызове |
| `prepared-module-changed` | Другие рамки готового модуля или он убран | предложение сохранено, подтвердить одно его нельзя |

Рамки — действия, темы, предпосылки, источники, практика, трудоёмкость, максимум, пометка «из знаний модели». Название, вес и место рамками не считаются, MOD-43.

**Ответ.** [ProposalView](entities/changes.md#proposalview) с одной частью `plan`: новые правила и версии источников входят в версию плана и отвечают на них одним ответом. `consequences` не `null`: показатели до и после, `operationsToStop`, `replacementsToClose`, а при отсутствии влияния `unchanged: true`, ADAPT-03.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | Условия с «отказ» | `failedChecks` | Исправить план |
| `entity-not-found` | `moduleId` нет в действующем плане или нет версии материала | `entity`, `id` | Прочитать план |

Содержание совпало с действующим планом полностью — `invalid-input`, путь `request.modules`, `duplicate`: предлагать нечего.

**Влияние на данные.** Как у `first`: `plan_versions`, **`proposals`**, закрытие прежнего предложения плана. Действующий план, готовые модули и подготовка не меняются до подтверждения.

**Повтор и одновременность.** Как у `first`. Предложение помнит `changeNumber`, число оценённых отправок и последнюю отметку. Рост номера закрывает его, новые попытки меняют только показанные последствия, ADAPT-10.

**Подтверждение.** Нужно, отдельно: [`learn_proposal_confirm`](#learn_proposal_confirm). Для составного сначала [`learn_content_propose:edit`](#learn_content_proposeedit) или [`remove-module`](#learn_content_proposeremove-module) с этим `planProposalId`.

**После изменения.** Событий нет.

**Статус.** Правила. Одна часть вместо трёх для плана, правил и источников — предложение по PASS-11 и ADAPT-34.

Запрос:

```json
{
  "kind": "change",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "reason": "Ученик просит добавить тему «Проверка гипотез»",
  "modules": [
    {
      "title": "Описание данных",
      "learnerActions": ["Описывает выборку"],
      "topics": ["Среднее и медиана"],
      "prerequisites": ["Проценты"],
      "sources": [
        {
          "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
          "materialVersion": 1,
          "place": "Страница 40",
          "lastPlace": "Страница 72"
        }
      ],
      "fromModelKnowledge": false,
      "expectedPractice": "Расчёты по таблице",
      "minHours": 4,
      "maxHours": 6,
      "weightPercent": 70,
      "maxPoints": 50,
      "executionLanguages": [],
      "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341"
    },
    {
      "title": "Проверка гипотез",
      "learnerActions": ["Сравнивает две группы"],
      "topics": ["Гипотезы"],
      "prerequisites": [],
      "sources": [
        {
          "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
          "materialVersion": 1,
          "place": "Страница 40",
          "lastPlace": "Страница 72"
        }
      ],
      "fromModelKnowledge": false,
      "expectedPractice": "Расчёты по таблице",
      "minHours": 4,
      "maxHours": 6,
      "weightPercent": 30,
      "maxPoints": 5,
      "executionLanguages": []
    }
  ],
  "materials": [{ "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d", "materialVersion": 1 }],
  "limitations": [],
  "coverage": []
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "proposalId": "6eb54c63-8908-532d-9671-c2f1ba1ca717",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "state": "shown",
    "parts": [{ "kind": "plan", "planVersion": 2 }],
    "reason": "Ученик просит добавить тему «Проверка гипотез»",
    "comparison": "Добавлен модуль 2: 30 %, 5 баллов, 4–6 часов. Вес модуля 1: 100 → 70 %. Порог прежний, 30 из 55.",
    "consequences": {
      "before": {
        "progressPercent": 26,
        "score": 14,
        "maxScore": 50,
        "preparedMaxScore": 50,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": true
      },
      "after": {
        "progressPercent": 18,
        "score": 14,
        "maxScore": 55,
        "preparedMaxScore": 50,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": true
      },
      "modules": [],
      "steps": [],
      "affectedAttempts": 0,
      "operationsToStop": [],
      "replacementsToClose": [],
      "unchanged": false
    },
    "failedChecks": [],
    "shownAt": "2026-12-24T10:40:00.000Z",
    "closeReason": null,
    "replacedBy": null,
    "canShowAgain": false
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/precondition-failed",
    "message": "The plan change cannot be proposed",
    "details": {
      "failedChecks": [
        {
          "code": "threshold-invalid",
          "detail": "The current threshold 30 is above the new course maximum 20. Pass rules with a threshold from 1 to 20.",
          "moduleIds": [],
          "stepIds": []
        }
      ]
    }
  }
}
```

## Подготовка модуля

### learn_preview:preparation

**Назначение.** Показать, какие модули и что именно будет подготовлено, до подготовки, продолжения, повтора, начала заново, замены или небольшой правки. Задача 17. MOD-05, MOD-12, MOD-40, MOD-49–MOD-51, OP-24, OP-30, ADAPT-26, GENX-01.

**Механизм и вызывающий.** `learn_preview`, класс «читает». Делает `learn_module_write` видимым в беседе. Перед ним агент уже знает, какой модуль просит ученик, MOD-08.

**Вход.** [`LearnPreviewPreparationRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | действующий курс | — |
| `moduleIds` | `ModuleId[]` | да | не меньше одного, без повторов. Порядок — порядок запуска, OP-17 | — |
| `action` | перечень | да | о чём попросил ученик, одно на все модули. Задача 17 принимает `prepare` и `resume`, `restart` открывает Задача 18, `replace` и `edit` — 19. До этого — `invalid-input` с `unknown-value` | — |
| `agreed` | список `{ moduleId, text }` | нет | модули из `moduleIds`, без повторов; `text` — 1–2 000 знаков. Не с `resume` и `edit`: у продолжения действуют прежние. Иначе `invalid-input` | договорённостей нет |

**Настоящее действие** сервер определяет по состоянию модуля и пишет в `items[].action`:

| Состояние модуля | Просьба | `items[].action` | Препятствие в `failedChecks` |
| --- | --- | --- | --- |
| Не подготовлен, операции нет | любая, кроме `edit` | `prepare` | — |
| Подготовка остановлена или с ошибкой | `resume` | `resume`, в `unfinished` — что осталось | — |
| То же | `restart` | `restart`, в `unfinished` — что пропадёт | — |
| То же | `prepare`, `replace` | `resume` | `unfinished-preparation`: спросить ученика, что с ней делать |
| Подготовлен, замены нет | `replace` | `replace` | — |
| То же | `prepare`, `resume`, `restart` | `replace` | `module-already-prepared`, MOD-36 |
| Подготовлен, есть [собранная замена](entities/changes.md#собранная-замена): ждёт решения или отклонена | любая, кроме `edit` | `restart`, в `unfinished` — что пропадёт | — |
| Подготовлен, собранная замена ждёт решения | `edit` | `edit`, в `unfinished` — собранный состав | `replacement-awaiting-decision`: сначала принять её, отказаться или внести правку в её черновики |
| Подготовлен, остальные случаи, в том числе замена в работе, остановлена или с ошибкой | `edit` | `edit`. Запускать нечего | — |

Остальные условия в `failedChecks`: `plan-not-approved`, `module-not-in-plan`, `practice-not-enabled`, `language-unsupported`, `environment-not-ready`, [таблица среды](../business-logic/plan-and-modules.md#запуск-и-среда-выполнения).

**Ответ.** [PreparationPreview](entities/changes.md#preparationpreview). Невыполненные условия — не ошибка: показ приходит с ними, но запустить его нельзя. `queuePosition` — место, если в курсе уже идёт подготовка, у второго и следующих модулей тоже. `shown` составляет сервер, агент передаёт его ученику без сокращений. У `replace` в нём есть «замену вы подтвердите отдельно». Числа уроков в нём нет, MOD-40. Если открытые работы проверяет модель другого поставщика, чем модель чата, `shown` его называет: он увидит условие, критерии и образцы ответов, MOD-48.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `module-not-prepared` | Просьба `edit`, а у модуля нет содержания | `courseId`, `moduleId` | Сказать, что уроков ещё нет. Полную подготовку без отдельной просьбы не начинать, MOD-02 |
| `operation-state-conflict` | Модуль готовится сейчас, а просьба не `edit` | `operationId`, `state: 'running'`, `executor`, `allowedActions: ['stop']` | Сказать состояние, OP-16. Продолжить у себя можно после остановки |
| `entity-not-found` | Такого модуля нет ни в одной версии плана | `entity: 'module'`, `id` | Взять `moduleId` из `AgentCourseView.modules` |

**Влияние на данные.** Нет. Показ живёт в памяти этой беседы до перезапуска DSH. Он помнит рамки модулей, состояние их операций, выбор практики и среду. Очередь он не помнит: место считается при запуске, поэтому её изменение показ не отменяет. У модуля, который уже ждёт, `queuePosition` — его нынешнее место.

**Повтор и одновременность.** Безопасен. Каждый показ получает свой `previewId`, прежние остаются действительны, пока верно их основание.

**Подтверждение.** Не нужно, AGENT-10.

**После изменения.** Событий нет. Вопросы MOD-49 агент задаёт в чате до показа и передаёт ответы в `agreed`. После показа он сразу вызывает `learn_work_start` без отдельного подтверждения, MOD-06. Для `edit` переходит к `learn_module_write:step`.

**Статус.** Показ утверждён, MOD-05. Таблица действий — предложение по [запуску](../business-logic/plan-and-modules.md#запуск-по-просьбе) и [замене](../business-logic/plan-and-modules.md#замена-содержания-готового-модуля).

Запрос:

```json
{
  "view": "preparation",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "moduleIds": ["7468a142-551a-5fb0-8128-debc0f2a8341"],
  "action": "prepare"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "previewId": "d57b01ce-b801-5ef9-987f-89a95ba1bf0d",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "items": [
      {
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "title": "Описание данных",
        "action": "prepare",
        "topics": ["Среднее и медиана"],
        "expectedPractice": "Расчёты по таблице",
        "workload": { "minHours": 4, "maxHours": 6 },
        "agreed": null,
        "unfinished": null,
        "queuePosition": null
      }
    ],
    "shown": "Модуль 1 «Описание данных»: среднее и медиана, расчёты по таблице, 4–6 часов. Число уроков станет известно позже.",
    "failedChecks": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/operation-state-conflict",
    "message": "This module is being prepared in another conversation",
    "details": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "state": "running",
      "executor": "other-conversation",
      "allowedActions": ["stop"]
    }
  }
}
```

### learn_work_start:preparation

**Назначение.** Начать, продолжить или повторить подготовку показанных модулей либо поставить их в очередь. Задача 17. MOD-02–MOD-08, MOD-29, OP-14, OP-16, OP-17, OP-24, OP-27, OP-30, OP-33.

**Механизм и вызывающий.** `learn_work_start`, класс «запускает». Вызывает агент по просьбе ученика. Вызвавшая беседа становится [исполнителем](tools.md#кто-выполняет-подготовку).

**Вход.** [`LearnWorkStartPreviewedRequest`](tools.md#запуск-работы) с `kind: 'preparation'`.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | курс из показа | — |
| `previewId` | `PreviewId` | да | показ этой беседы без действий `restart` и `edit` | — |

**Ответ.** [PreparationStartResult](entities/changes.md#preparationstartresult). Сервер проверяет по порядку и останавливается на первом подходящем: показ уже использован, модуль уже готовится или ждёт в очереди, основание показа изменилось, условия не выполнены.

| Случай | `operation` | `queue` |
| --- | --- | --- |
| Подготовка в курсе свободна | первый модуль, `running`. У продолжения `parts` — готовые уроки и черновики | остальные модули показа |
| В курсе идёт другая подготовка | `null` | все модули показа, место — `position` |
| Модуль уже ждёт в очереди, показ новый | `null` | модуль остаётся на прежнем месте с прежней просьбой, второго места нет. Остальные модули показа встают в конец |
| Модуль успел начать другой чат | идущая операция, `executor: 'other-conversation'` | без изменений |
| Этот показ уже использован | операция, которую он начал, в нынешнем состоянии, даже если её остановили. Ничего не запускается | без изменений |

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `preview-outdated` | Показа нет, он из другой беседы, изменились рамки или состояние модуля, практика или среда | `previewId`, `reason` | Новый показ |
| `precondition-failed` | В показе были `failedChecks`. Для `edit` — `module-already-prepared` | `failedChecks` | По `detail` каждого |
| `invalid-input` | В показе есть действие `restart`: путь `request.kind`, `unknown-value` | `issues` | `restart-preparation` с этим же показом |

**Влияние на данные.** [Порядок](entities/persistence.md#содержание-и-подготовка): **`operations`**, затем `preparation_queues`. Новая операция: `running`, `executorSessionId`, первая запись в `starts` с показом и действующей `planVersion`. Продолжение пишет в прежнюю операцию: `running`, новый исполнитель, ещё одну запись в `starts` с **нынешней** `planVersion`, `repairs` снова пуст, MOD-29. Поэтому подготовку, которую остановило изменение плана, после продолжения можно опубликовать. Черновики и отчёты, которых коснулось изменение плана, материалов или практики, снова требуют проверки, OP-24. Номер курса не растёт.

**Повтор и одновременность.** Ключ — `previewId`. Он лежит в `starts` операции и в месте очереди и переживает перезапуск и следующие продолжения. Показ запускает работу один раз: после остановки прежний показ её не начнёт, нужны новая просьба и новый показ, MOD-02, OP-30. У показа на несколько модулей повтор возвращает идущую операцию, а если её нет — последнюю начатую. Второй операции у модуля не бывает, OP-16.

**Подтверждение.** Не нужно: достаточно просьбы, MOD-06, OP-30. Договорённости показа записываются в `subject.agreed` новой операции или в место очереди, MOD-51.

**После изменения.** Событие `preparation` с подписью `preparing`. У замены подпись не меняется: открыт прежний состав. Агент сразу продолжает `learn_module_write:step` в этом же ходе: когда ход закончится, сервер остановит операцию с `executor-lost`.

**Статус.** Запуск без отдельного подтверждения и вопросы до него утверждены.

Запрос:

```json
{
  "kind": "preparation",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "previewId": "d57b01ce-b801-5ef9-987f-89a95ba1bf0d"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "operation": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "kind": "module-preparation",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "subject": {
        "kind": "module-preparation",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "purpose": "first",
        "agreed": null
      },
      "title": "Описание данных",
      "state": "running",
      "stopReason": null,
      "failure": null,
      "closeReason": null,
      "partCounts": { "ready": 0, "unfinished": 0, "outcomeUnknown": 0, "total": null },
      "parts": [],
      "executor": "this-conversation",
      "actualCost": null,
      "outcome": null,
      "exportedPackage": null,
      "allowedActions": ["stop"],
      "createdAt": "2026-12-24T11:00:00.000Z",
      "updatedAt": "2026-12-24T11:20:00.000Z"
    },
    "queue": { "items": [], "removed": [] }
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/preview-outdated",
    "message": "The frame of the module changed after the preview",
    "details": { "previewId": "d57b01ce-b801-5ef9-987f-89a95ba1bf0d", "reason": "basis-changed" }
  }
}
```

### learn_module_write:step

**Назначение.** Сохранить черновик одного шага: содержание, задание, ключ и разбор. Задача 17. MOD-09, MOD-10, MOD-14–MOD-22, MOD-46, MOD-47, COURSE-75, GENX-02, GENX-03, EX-44, CHOICE-10, CHOICE-16, VER-01–VER-05.

**Механизм и вызывающий.** `learn_module_write`, класс «пишет». С `operationId` — исполнитель подготовки и подчинённые ему агенты, OP-33. С `moduleId` — любая беседа по просьбе ученика изменить готовый урок или по спору о проверке.

**Вход.** [`LearnModuleWriteStepRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | действующий курс | — |
| `operationId` | `OperationId` | ровно одно из двух | подготовка в работе | — |
| `moduleId` | `ModuleId` | ровно одно из двух | подготовленный модуль | — |
| `stepId` | `StepId` | нет | опубликованный шаг модуля или шаг прежнего черновика. Основание черновика — действующие номера этого шага, [StepBase](entities/changes.md#stepbase) | сервер выдаёт новый |
| `change` | перечень | да | `new` — шага ещё нет в курсе. Остальные — только с опубликованным `stepId` | — |
| `stepKind` | [StepKind](entities/common.md#stepkind) | да | у опубликованного шага прежний | — |
| `blocks` | `BlockInput[]` | да | не меньше одного у каждого вида шага. У `video` это текст урока под видео, VIDEO-09 | — |
| `video` | [MaterialVersionRef](entities/common.md#materialversionref) | только у `video`. С `presentation` можно не передавать | материал этого курса с видео, VIDEO-01. Файл с диска сначала добавляют через `learn_material_write:add` | прежнее видео |
| `subtitles` | [MaterialVersionRef](entities/common.md#materialversionref) | нет | только вместе с `video`: материал курса с файлом субтитров WebVTT или SRT, VIDEO-22 | прежние субтитры шага, если видео то же и той же версии, а без них — дорожка внутри видео, если она есть |
| `exercise` | `ExerciseInput` | только у `exercise`. С `presentation` можно не передавать | ниже | форма, ключ, тесты, разбор и образцы прежние |
| `textFixes` | `TextFixInput[]` | нет | только с `presentation` и без `exercise`, 1–50 замен. `find` встречается в видимых текстах формы ровно один раз | — |
| `origin` | [ContentOrigin](entities/common.md#contentorigin) | да | — | — |
| `originSource` | `SourceInput` | у `transferred` и `adapted` | прочитанное место, MOD-17 | — |
| `originChanges` | `string` | у `adapted` и при `checkIsOwn: true` | [пределы](#пределы-полей). Что изменено, а у своей проверки — чем она отличается от исходной или почему исходная недоступна | — |
| `checkIsOwn` | `boolean` | у задания с `transferred` или `adapted`, если передан `exercise` | `true` — ключ и тесты составил агент, `false` — они взяты из источника, MOD-17, MAT-24. Хранится в [ContentOriginNote](entities/course.md#contentoriginnote) | у `created` всегда `true`, у `presentation` без `exercise` — прежнее |
| `licence` | `string` | у `transferred` и `adapted`, если `originSource` ведёт в трек Exercism | название, правообладатель и полный текст лицензии дословно, 1–2 000 знаков. У другого источника — если он называет лицензию. Версию трека называет адрес источника с номером коммита. У `created` — `not-allowed-together` | `null`, у нового черновика того же шага — прежняя |

**Правка без чтения ключа.** Агент видит действующий шаг без ключа, SOL-09. Поэтому у `presentation` он передаёт новые `blocks`, а `exercise` опускает: сервер берёт форму, ключ, тесты, разбор и образцы из действующей проверки. Опечатку в вариантах, подписях, правиле баллов и условии успеха исправляет `textFixes`: сервер заменяет названный текст, идентификаторы вариантов и ключ остаются. Тексты ключа и разбора так не меняют.

**Видео.** Сервер сам берёт из материала копию, первый кадр и расшифровку речи. Копии нет — шаг получает адрес источника и причину, VIDEO-12. Субтитры — только из того, что дал ученик или что есть у источника, VIDEO-22: файл из `subtitles`, SRT сервер переводит в WebVTT, а без него — текстовая дорожка внутри видео. Дорожку достаёт FFmpeg, это добавляет [Задача 53](../../.scratch/dsh-learn-roadmap/issues/53-local-recordings.md), до неё принимается только отдельный файл. Без [среды обработки](creation-materials.md#learn_environment_changeinstall-processing) дорожки тоже нет. Нет ни того ни другого — субтитров у шага нет, VIDEO-23. Расшифровкой служит распознанная речь или [файл субтитров](creation-materials.md#файл-субтитров), который дал ученик. Обратно не бывает: распознанная речь субтитрами не становится. Источник видео — материал целиком, `locator.kind: 'whole'`. Так на него можно сослаться и до распознавания речи: шаг показывает видео, но не пересказывает его. Если расшифровки нет, тексты шага не ссылаются на это видео как на источник, VIDEO-13: такой `sources` даёт `source-invalid`.

**Блоки.** `text` и `diagram` требуют `markdown`. У `image`, `slides` и `illustration` файл называет ровно одно из трёх полей: `path` — новый файл, `materialImageId` — изображение места из `learn_material_read`, только у `image`, `keepBlockId` — файл того же блока действующего шага, а если автор пакета его не передал — то же пустое место. Все, кроме `text`, — `textAlternative`, `diagram` ещё `title`. Нужен источник или `modelSupplement: true`, MOD-20.

**Источник файла** сервер добавляет сам, убрать его нельзя: от него зависит, можно ли передать файл с пакетом, EXP-50, EXP-51. У `materialImageId` это место, откуда взято изображение. Файл из `path` и набор данных задания сервер сверяет по контрольной сумме с копиями и изображениями материалов этого курса. Совпал — в `sources` блока, а у набора данных в `origin.source`, появляется этот материал. `modelSupplement: true` и `origin: 'created'` этого не отменяют. Изменённую копию по сумме не узнать, поэтому агент называет источник сам. Предложение.

`place` проверяется так же, как в плане. Исполняемое содержание отклоняется с `format`, STEP-12, MERM-16. Исключение одно: сценарии внутри файла `illustration`, MEDIA-08.

**Какие виды открыты.** Задача 17 даёт запись шага и отклоняет вид, который ещё не умеет показать ни одна Задача: `invalid-input`, путь `kind` блока, `stepKind` или `task.kind`, `unknown-value`. Вид открывает для записи та Задача, которая его показывает: она добавляет проверку на сервере, указание для агента и образцы. Схемы — [09](../../.scratch/dsh-learn-roadmap/issues/09-lesson-diagrams.md), видео — [10](../../.scratch/dsh-learn-roadmap/issues/10-media-step.md), слайды и иллюстрации — [50](../../.scratch/dsh-learn-roadmap/issues/50-slides-illustrations.md), типы заданий — их Задачи.

#### Файлы слайдов и иллюстраций

Сервер проверяет файл при записи шага, до того как черновик сохранён. Нарушение — `invalid-input`, путь файла блока, `format`, в тексте ошибки названо место в файле. Образцы годных и негодных файлов даёт [Задача 50](../../.scratch/dsh-learn-roadmap/issues/50-slides-illustrations.md).

| Файл | Что должно быть | Что отклоняется |
| --- | --- | --- |
| Слайды PDF | Первые байты `%PDF-`. Слайд — страница | Файл с паролем. Повреждённую страницу находит только показ: сервер PDF не рисует |
| Слайды HTML | Документ в UTF-8. Каждый слайд — `<section>` прямо в `<body>`, хотя бы один. Рядом с ними в `<body>` ничего нет, общие стили — в `<style>` внутри `<head>`. Изображения — `data:` | Сценарии: `<script>`, атрибуты `on…`, адреса `javascript:`. Всё из строки ниже |
| Иллюстрация HTML | Документ в UTF-8. Сценарии и стили — внутри файла, изображения — `data:` | Любой адрес вне файла, кроме `data:` и `#…`: в `src`, `href`, `url()`, `@import`. Элементы `<iframe>`, `<object>`, `<embed>`, `<link>`, `<base>` и `<meta http-equiv>` |

Как показать один `<section>` в рамке без сценариев, решает второй тикет Задачи 50: здесь задано только, что считается слайдом. Проверка файла не доказывает, что сценарий иллюстрации не обратится в сеть: адрес он может собрать сам. От этого защищает только [изоляция при показе](conventions.md#изоляция-иллюстрации), и она действует и для файлов из чужого пакета, которые эту проверку не проходили. Правила файла — предложение, MEDIA-11, MEDIA-12.

#### Схема

Сервер строит схему сам, без браузера: той же функцией, той же версией `mermaid` и с теми же настройками, что и панель. Версия 13.0.0 рисует в Node без DOM (проверено запуском в Node 24 на всех пяти типах; [переход с версии 12](https://mermaid.js.org/config/migration)), прежним версиям нужен браузер. Поэтому версия не ниже 13.0.0. Настройка безопасности — `strict`, модуль взаимодействия не подключён.

- `format` с путём `markdown` блока: запись не читается или не рисуется, превышен предел библиотеки, тип не из пяти MERM-04, в готовом рисунке есть ссылка, MERM-16. Текст ошибки библиотеки со строкой и столбцом передаётся агенту.
- `diagramType` сервер берёт из ответа библиотеки, агент его не называет.
- Рисунок не сохраняется: панель строит его в цветах своей темы. Разборчивость и вид в узкой панели сервер не проверяет.
- Если схема не построилась в панели, ученик видит ошибку, «Повторить» и «Читать описание», MERM-13. Остальной шаг, прогресс и баллы не меняются, MERM-14, на сервер об этом не сообщается.
- Проверку на сервере, показ и общие настройки делает и доказывает [Задача 09](../../.scratch/dsh-learn-roadmap/issues/09-lesson-diagrams.md).
- `caption` схемы — пояснение под ней, [`DiagramBlock.note`](entities/course.md#diagramblock). Оно же стоит в крупном виде, MERM-10.
- `explanations` — пояснения с заголовками рядом со схемой, до 6: заголовок 1–200 знаков, текст 1–2 000. Это часть материала, а не текстовый вид, MERM-24.

**Вид изменения.**

| `change` | Что можно менять | Какой номер вырастет |
| --- | --- | --- |
| `new` | всё | первая версия шага |
| `presentation` | тексты, порядок показа, файлы. Форма, баллы и ключ прежние, VER-01 | `presentationRevision` |
| `check-correction` | ключ, тесты, указания, разбор, комментарии. Условие, форма, баллы прежние. Только с `moduleId`: его предлагает `learn_regrade_propose:check` вместе с пересмотром попыток, REGR-17 | `checkVersion` |
| `new-condition` | условие, критерии, баллы или смысл теории | `stepVersion` |

Для теории есть только `new`, `presentation` и `new-condition`. **Действующий шаг [не читается](entities/persistence.md#что-видно-если-запись-не-читается)** — сравнить не с чем. Не читается содержание — принимается только `new-condition`. Не читается одна проверка — `new-condition` и `check-correction`: условие и форма ещё видны, поэтому попытки можно сохранить. Остальное — `invalid-input` с `not-allowed-together`. Основание черновика тогда берётся из номеров действующего состава (предложение). `check-correction` с `operationId` — `invalid-input` с `not-allowed-together`: ошибку в проверке действующего задания исправляют отдельно от замены модуля, иначе ученик не узнал бы, что его прежние попытки оценены неверно. Если сравнение с действующей версией показало больше, чем разрешает вид, — `invalid-input` с путём `request.change` и `not-allowed-together`.

**Задание.** `maxPoints` от 0. Сочетания `grading` и типа, суммы баллов и условия успеха — [GradingRule](entities/practice.md#gradingrule), ключи — [AnswerKey](entities/server-only.md#answerkey). Без `grading` действует `exact`. Комментарий к неверному ответу верного не называет, EX-44. `parameters` и `answerExpressions` передают вместе, тогда верное значение в `task` не пишут, GEN-05, GEN-06. Каждый параметр стоит в условии или в `template` хотя бы раз как [`@{имя}`](entities/server-only.md#variantparameter), имена не повторяются и не совпадают с переменными формулы. Длинный десятичный ответ требует погрешности.

| `task.kind` | Условия сверх типа |
| --- | --- |
| `single-choice`, `multiple-choice` | Не меньше двух вариантов. Верных ровно один или не меньше одного, CHOICE-01, CHOICE-05. `shownCount` от 2 до числа вариантов, CHOICE-16 |
| `numeric` | `value` или `answerExpressions`. Числа — десятичные строки, погрешности от 0, `widerTolerance` больше `tolerance` и только с правилом `wider-tolerance`, NUM-10. `min` не больше `max`, верное число внутри границ, NUM-11 |
| `matching` | Не меньше двух пар. Пустые места, `null`, — только слева или только справа, MATCH-10. Есть хотя бы один неверный порядок правых элементов: набор, где все они одинаковы, отклоняется, MATCH-06, MATCH-09 |
| `sorting` | Не меньше двух элементов. `otherOrders` — перестановки всех номеров. Есть хотя бы один неверный порядок, SORT-04, SORT-06 |
| `table` | Строка и два столбца, `correct` — по списку на строку, при `onePerRow` ровно один номер, TABLE-02. Есть хотя бы одна верная отметка, TABLE-07. При балле за строку отметка есть в каждой строке, TABLE-09, и максимум делится на число строк, TABLE-10 |
| `gaps` | Каждый `{{n}}` стоит один раз, их число равно `gaps`. У `choice` верное есть в `options`, у `numeric` одно число и назван `valueKind`, GAP-03; при `integer` число целое. Вычисляемый пропуск — `numeric` с пустым `accepted`: выражений в `answerExpressions` столько же, сколько таких пропусков, и порядок тот же. Без `answerExpressions` пустой `accepted` не принимается |
| `formula` | Выражение [читается](entities/server-only.md#formulakey), имена объявлены, функции из закрытого списка, `min` меньше `max`, MATH-04, MATH-10. `expression` нет ровно тогда, когда задан `answerExpressions` |
| `text` | Ровно одно из `pattern`, `accepted`, `parts`. `parts` — только с `text-parts`, TEXT-07. [Шаблон](entities/server-only.md#textkey) читается и не длиннее 1 000 знаков |
| `parsons` | Не меньше двух блоков и одного порядка, `indents` той же длины и от 0. Лишние блоки названы в условии, PARS-07 |
| `open-work` | Критерий и правило `criteria`. Есть пример каждого качества, `maxPoints` не больше максимума задания и не меньше `minPoints`. Промежуток допустим только у `borderline`, OPEN-37. При `acceptsFile: true` сервер сам записывает [`fileRules`](entities/practice.md#fileanswerrules) с действующими пределами, агент их не выбирает; при `false` — `null` |
| `code` | Профили языков разные и готовые. [Файл тестов](tools.md#файл-с-тестами) читается, имена тестов не повторяются. У Go открытый и закрытый подтест не стоят в одной функции: код у них общий, и показ открытого раскрыл бы закрытый, CODE-41. Отказ — `invalid-input` с путём файла тестов, `not-allowed-together`, в тексте ошибки названа функция |
| `sql` | Профиль языка SQL. Обе базы строят одни и те же таблицы, SQL-03. `referenceQuery` — одно выражение, которое возвращает таблицу. Сценарии написаны для SQLite, SQL-09 |
| `data` | Файл до 50 МиБ. `answerKind` не `text` — ровно одно число в `accepted`, `min` не больше `max`, верное число внутри границ. `text` — `unit`, `min`, `max`, `tolerance` и `widerTolerance` не переданы, DATA-02 |
| `web` | Без групп один список правил, с группами — по списку на группу, WEB-04. Селекторы — из [закрытого набора](entities/server-only.md#webrule), до 200 знаков и 4 частей, правил — до 50, частей во всех селекторах вместе — до 400 |

Номера элементов в `otherOrders`, `correct`, `orders` и `learnerActions` считаются от 0.

**Образцы ответов**, `answerSamples`, GENX-05. Вместе с `parameters` не принимаются, `not-allowed-together`: неизвестно, к каким значениям относится образец (предложение). Каждый говорит, должна ли проверка его принять. `values` — ответ так, как его ввёл бы ученик: одна строка, у `gaps` по одной на пропуск, у `sql` запрос. Это `numeric`, `formula`, `text`, `gaps`, `data` и `sql`. У `web` — два текста: HTML и CSS. У `code` вместо `values` — `path` и `languageProfileId`. У `code`, `sql` и `web` образцы обязательны, GENX-13, WEB-07. У `code` — для каждого языка хотя бы один верный, отличный от эталона, и один неверный, который собирается, выполняется и хотя бы один тест не проходит из-за неверного ответа (`failure: "wrong-answer"`). У `sql` неверный образец возвращает таблицу, не равную ожидаемой, а при `rowOrderMatters` ещё один — те же строки в другом порядке. У `web` — другая верная страница и неверная с типичной ошибкой. Ошибка сборки, ошибка при загрузке, исключение во всех тестах и превышение предела ничего не доказывают: такой образец допустим только сверх обязательных. Нет образца для языка — `invalid-input`, `required`, в тексте ошибки назван язык. У остальных названных типов образцы желательны, до 20 на задание. У выбора, соответствия, порядка, таблицы и блоков верные ответы перечислены в самом ключе, у открытой работы есть `samples`: там `answerSamples` отклоняется с `not-allowed-together`.

**Ответ.** [StepDraftView](entities/changes.md#stepdraftview): `draftId` для урока, `stepId` для следующих исправлений. `checked: false` до проверки. Ключа и разбора в ответе нет.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `operation-state-conflict` | Операция не в работе или её ведёт другая беседа | `operationId`, `state`, `executor`, `allowedActions` | Продолжить через показ с `resume` или остановиться |
| `invalid-input` | Копия материала из `subtitles` — не WebVTT и не SRT: путь `request.subtitles`, `format`. `subtitles` без `video` — `not-allowed-together` | `issues` | Попросить у ученика файл субтитров или обойтись без них, VIDEO-23 |
| `practice-unavailable` | `code` или `sql`, а практика не включена, среда или профиль не готовы | `reason` | Задание без среды в рамках плана или `fail`. Молча практику не сокращать, PLAN-28 |
| `material-unavailable` | Файл по пути не прочитан или у видео нет ни копии, ни адреса | `address`, `reason` | Исправить путь |
| `precondition-failed` | `source-invalid`: место не прочитано. `publication-check-failed`: два исправления шага уже использованы, MOD-27 | `failedChecks` со `stepIds` | Другой источник. После двух исправлений — `learn_module_write:fail` с `checks-exhausted`, а у правки без операции — спросить ученика |
| `module-not-prepared` | `moduleId` не подготовлен | `courseId`, `moduleId` | Подготовить модуль |
| `entity-not-found` | Нет шага, источника, блока из `keepBlockId`, изображения материала или профиля языка | `entity`, `id` | Прочитать модуль или практику |

**Влияние на данные.** [Порядок](entities/persistence.md#содержание-и-подготовка): файлы и `course_files`, **`step_drafts`**, затем `operations.lessons`, если этот шаг уже стоит в уроке: новый черновик занимает место прежнего. Прежний черновик шага убирается последним. Черновик, который ещё не стоит в уроке, сохранён так же надёжно: он переживает перезапуск, остановку и ошибку, [что живёт до решения ученика](entities/persistence.md#что-живёт-до-решения-ученика). Номера версий назначает публикация. Ученик черновика не видит.

**Повтор и одновременность.** Та же подготовка или модуль, тот же `stepId` и содержание возвращают прежний `draftId`. Без `stepId` повтор узнаётся по содержанию, второго шага нет. Файлы сравниваются по сумме.

**Подтверждение.** Не нужно: действующее содержание не меняется.

**После изменения.** Событий нет.

**Статус.** Правила задания — по документам. Проверка вида изменения сравнением и отказ `code` и `sql` уже при записи — предложение.

Запрос:

```json
{
  "kind": "step",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
  "change": "new",
  "stepKind": "exercise",
  "blocks": [
    {
      "kind": "text",
      "markdown": "Найдите медиану ряда 91, 2, 4, 3.",
      "modelSupplement": true,
      "sources": []
    }
  ],
  "exercise": {
    "maxPoints": 4,
    "scoringText": "4 балла за верное число.",
    "successText": "Число верно.",
    "solutionMarkdown": "Упорядочим: 2, 3, 4, 91. Медиана (3 + 4) / 2 = 3,5.",
    "incorrectComment": "Проверьте, упорядочен ли ряд.",
    "task": { "kind": "numeric", "integer": false, "value": "3.5" }
  },
  "origin": "created"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
    "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
    "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
    "change": "new",
    "stepKind": "exercise",
    "exerciseType": "numeric",
    "maxPoints": 4,
    "checked": false,
    "reports": [],
    "createdAt": "2026-12-24T11:05:00.000Z"
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/invalid-input",
    "message": "1 field is wrong",
    "details": { "issues": [{ "path": "request.exercise.task.value", "reason": "required", "limit": null }] }
  }
}
```

### learn_module_write:lesson

**Назначение.** Собрать урок подготовки из черновиков и, у замены, из прежних шагов. Задача 17. MOD-01, MOD-09–MOD-11, MOD-37, COURSE-74, COURSE-75, OP-26.

**Механизм и вызывающий.** `learn_module_write`, класс «пишет». Только исполнитель подготовки и его подчинённые агенты. У правки без операции уроки называет сразу `learn_content_propose:edit`.

**Вход.** [`LearnModuleWriteLessonRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId`, `operationId` | идентификаторы | да | подготовка в работе | — |
| `lesson.lessonId` | `LessonId` | нет | урок этой подготовки или, у замены, урок действующего состава | сервер выдаёт новый |
| `lesson.title` | `string` | да | 1–200 знаков | — |
| `lesson.steps` | `StepPlacementInput[]` | да | в каждом ровно одно из `stepId` и `draftId`, шаг стоит в модуле один раз. Пустой список убирает урок и требует `lessonId` | — |
| `lesson.steps[].learnerActions` | `number[]` | нет | номера действий ученика из плана модуля, от 0, без повторов. Каким из них служит шаг | у действующего шага прежние, у нового пусто |
| `position` | `number` | нет | место урока в модуле, от 0 до числа уроков. Другие уроки сдвигаются | прежнее место, у нового урока — последнее |

`stepId` оставляет действующий шаг и допустим только у замены. Публикация возьмёт версию, которая действует в тот миг: исправление, принятое за время подготовки, не пропадёт. Передают весь состав урока: он заменяет прежний. Убранный урок исчезает из подготовки вместе с местом, а его черновики остаются: их можно поставить в другой урок и после перезапуска. Замена начинается с пустого списка уроков. Каждый прежний урок, который должен остаться, агент называет снова, неназванного в новом составе не будет.

**Ответ.** [ModuleDraftView](entities/changes.md#moduledraftview) всей подготовки. `lessons[].ready: true`, когда каждый шаг прошёл проверку именно этого содержания, OP-26. `pointsUsed` и `pointsLimit` показывают, сколько баллов осталось распределить. `failedChecks` — что ещё мешает публикации.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `operation-state-conflict` | Операция не в работе или чужая | как у [`step`](#learn_module_writestep) | То же |
| `precondition-failed` | `step-changed`: действующий шаг исправили после записи черновика | `failedChecks` со `stepIds` | Прочитать шаг и записать новый черновик |
| `entity-not-found` | `draftId` другой подготовки или уже заменён, `stepId` не из действующего состава модуля | `entity`: `step-draft`, `step`, `lesson` | Взять последние `draftId` из `stepDrafts` |
| `invalid-input` | Шаг уже стоит в другом уроке: `duplicate` | `issues` | Сначала сохранить тот урок без него |

Лишние баллы — не ошибка, а `points-do-not-fit` в `failedChecks`: состав ещё меняется.

**Влияние на данные.** Одна запись **`operations.lessons`**.

**Повтор и одновременность.** Ключ — подготовка и `lessonId`, без него тот же набор шагов. Повтор возвращает тот же урок. Повторное удаление убранного урока — `entity-not-found`, состав уже без него.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет: число уроков в панель не идёт. Агент может назвать факт «готово 2 урока из 4», OP-07.

**Статус.** Правила. Место урока и удаление пустым списком — предложение.

Запрос:

```json
{
  "kind": "lesson",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
  "lesson": {
    "title": "Среднее и медиана",
    "steps": [{ "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845", "learnerActions": [0] }]
  }
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
    "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
    "lessons": [
      {
        "kind": "lesson",
        "partId": "fa52ea51-535b-5400-b740-49239f15772d",
        "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
        "title": "Среднее и медиана",
        "steps": [
          {
            "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
            "learnerActions": [0],
            "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
            "kept": null
          }
        ],
        "ready": false
      }
    ],
    "stepDrafts": [
      {
        "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
        "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
        "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
        "change": "new",
        "stepKind": "exercise",
        "exerciseType": "numeric",
        "maxPoints": 4,
        "checked": false,
        "reports": [],
        "createdAt": "2026-12-24T11:05:00.000Z"
      }
    ],
    "reports": [],
    "pointsUsed": 4,
    "pointsLimit": 50,
    "canPublish": false,
    "failedChecks": [
      {
        "code": "publication-check-failed",
        "detail": "Lesson \"Среднее и медиана\" is not checked yet. Call learn_module_write check.",
        "moduleIds": ["7468a142-551a-5fb0-8128-debc0f2a8341"],
        "stepIds": ["c75c7fcb-dd34-5cab-9c8f-cfe59df844f5"]
      },
      {
        "code": "points-do-not-fit",
        "detail": "Exercises give 4 points, the plan needs exactly 50.",
        "moduleIds": ["7468a142-551a-5fb0-8128-debc0f2a8341"],
        "stepIds": []
      }
    ]
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/entity-not-found",
    "message": "This step draft was replaced by a newer one",
    "details": { "entity": "step-draft", "id": "cf4d8f39-0d31-547c-b7ef-02cad4cf3de4" }
  }
}
```

### learn_module_write:check

**Назначение.** Проверить урок, модуль или черновики небольшой правки и сохранить отчёт. Задача 17, виды кода — 34. MOD-13, MOD-16, MOD-23, MOD-27–MOD-30, GENX-04–GENX-07, MERM-15, MERM-17, [проверки](../business-logic/plan-and-modules.md#проверки-перед-публикацией).

**Механизм и вызывающий.** `learn_module_write`, класс «пишет». С `operationId` — исполнитель, с `draftIds` — любая беседа. Открытую работу проверяет модель DSH на примерах, код — настоящий запуск в среде. Попыток ученика нет, MOD-30.

**Вход.** [`LearnModuleWriteCheckRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | действующий курс | — |
| `operationId` | `OperationId` | ровно одно из двух | подготовка в работе | — |
| `lessonId` | `LessonId` | нет | только с `operationId`, урок этой подготовки | весь модуль |
| `draftIds` | `StepDraftId[]` | ровно одно из двух | не меньше одного, все из одного модуля и без операции | — |

**Что проверяется.**

| [CheckKind](entities/common.md#checkkind) | Чем проверяет сервер | У чего |
| --- | --- | --- |
| `completeness` | Все шаги, файлы и поля на месте | урок, модуль |
| `sources`, `origin` | Места прочитаны, источник и вид переноса названы, дополнение помечено. Место с пометкой «сверить с оригиналом», `MaterialView.checkOriginalPlaces`, сервер принимает, но для цитаты или факта агент находит ещё одну опору, MAT-160. У видеошага источник самого видео — материал целиком, и проверка проходит, даже если речь ещё не распознана | шаг |
| `condition` | Баллы, критерий успеха и форма согласованы | задание |
| `answers` | Верный ответ проходит проверку и даёт максимум, у случайных условий — на всех допустимых сочетаниях, а если их больше 1 000, на 1 000 случайных, GEN-06. Каждый вычисленный ответ принимает сама форма: целый там, где нужно целое, и внутри названных границ (предложение). Ключ формулы [определён](entities/server-only.md#formulakey) в 40 точках сравнения и ещё в 1 000 случайных, MATH-09. Число, которое не помещается в 12 значащих цифр, требует погрешности. Каждый образец из `answerSamples` принят или отклонён, как сказано в нём. У `web` неверные страницы и начальные тексты условия успеха не достигают, а каждую группу правил не проходит хотя бы одна из них, WEB-07 | задание |
| `open-work` | Баллы примеров лежат от `minPoints` до `maxPoints`, OPEN-37. Отдельного согласия для образцов нет: ответов ученика в них нет, MOD-48. Это доказывает только ту модель, которая проверяла: позже оценивать может другая. Смена модели отчёт не отменяет, OPEN-41 | открытая работа |
| `code` | Контрольное решение прошло все тесты на каждом языке, GENX-04, имена тестов в отчёте совпали с названными, и оно уложилось в половину `timeLimitMs`, а у SQL ожидаемая таблица — в 10 000 строк: сборка входит во время, а превышение тратит попытку. Верные образцы прошли. Обязательный неверный образец каждого языка выполнился и хотя бы один тест не прошёл из-за неверного ответа (`failure: "wrong-answer"`), у SQL — вернул другую таблицу. Начальный код проверку не проходит, GENX-05, GENX-13. Иначе `reason` говорит, что слабо: тесты или образец. Контрольное решение запускается ещё и как программа: собралось — `trialRunSupported: true`, [пробный запуск](exercises.md#starttrialrun). На проверку это не влияет | `code`, `sql` |
| `diagrams` | Схема строится на сервере, [как](#схема), и имеет текстовый вид, MERM-15, MERM-17. Нужна и после записи шага: взятый без изменений шаг мог прийти из пакета или быть сделан для прежней версии библиотеки | схема |
| `plan-frame` | Сумма максимумов равна максимуму модуля, форматы разрешены | модуль |
| `goal-coverage` | У каждого действия ученика из плана модуля есть хотя бы один шаг с его номером в `learnerActions`. Подходит ли шаг по смыслу, решает агент | модуль |

Уже проверенное и неизменённое содержание второй раз не запускается, даже если вышла новая версия плана, [когда отчёт годится](entities/changes.md#checkedversions).

**Ответ.** [ModuleDraftView](entities/changes.md#moduledraftview). Непройденная проверка — не ошибка: `items[].passed: false` и `reason` на английском для агента. Отчёты шагов лежат в `stepDrafts[].reports`, модуля — в `reports`. Без операции `lessons` пуст, `canPublish: false`: состав называет `learn_content_propose:edit`, ему нужны `checked: true` у черновиков.

**Исправление.** Агент пишет новый черновик с тем же `stepId` и проверяет снова. Проверка изменённого шага после неудачи увеличивает `repairCycles`. Больше двух исправлений за запуск нельзя, MOD-27, MOD-29: следующий `step` отклоняется, агент заканчивает подготовку через `fail`. У правки без операции сервер исправления не считает: после двух скилл велит назвать непройденное и спросить. В новой беседе ключа и разбора прежнего черновика агент не видит, SOL-09: исправленное задание он передаёт целиком.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `operation-state-conflict` | Операция не в работе или чужая | `operationId`, `state`, `executor`, `allowedActions` | Показ с `resume` |
| `practice-unavailable` | Код нельзя запустить: практика отключена, среда сломалась. Отчёт не записан, цикл не засчитан | `reason` | Восстановить среду или закончить подготовку, UNAV-02 |
| `entity-not-found` | Нет урока или черновика | `entity`, `id` | Взять из последнего ответа |

**Поставщик модели.** Образцы открытых работ уходят модели DSH по умолчанию. Её поставщика называет показ перед началом работы, если это не поставщик модели чата, MOD-48. Проверка о нём не спрашивает и из-за смены не отклоняется.

Если модель проверки или среда не ответили, `items[].reason` это называет, `passed: false`, цикл исправления не засчитан.

**Влияние на данные.** `check_reports`, затем **`operations`**: `repairs`, `lessons[].ready`. Без операции решающая запись — `check_reports`.

**Повтор и одновременность.** Ключ — шаг и [проверяемые версии](entities/changes.md#checkedversions): сумма черновика, версии его материалов и профили языков, у модуля ещё его рамки. Повтор возвращает сохранённый отчёт, цикл не растёт. Если такая проверка сейчас идёт, вызов присоединяется к ней: второй проверки и второго запуска кода нет. То же для шага, который проверяют и в уроке, и в модуле. Вызов прервался — проверка доходит до конца и сохраняет отчёт, его получит повтор. Остановка операции отменяет ещё не начатые проверки.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет.

**Статус.** Состав проверок — правила. Способ каждой проверки — предложение.

Запрос:

```json
{
  "kind": "check",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
  "lessonId": "fa52ea51-535b-5400-b740-49239f15772d"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
    "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
    "lessons": [
      {
        "kind": "lesson",
        "partId": "fa52ea51-535b-5400-b740-49239f15772d",
        "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
        "title": "Среднее и медиана",
        "steps": [
          {
            "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
            "learnerActions": [0],
            "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
            "kept": null
          }
        ],
        "ready": true
      }
    ],
    "stepDrafts": [
      {
        "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
        "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
        "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
        "change": "new",
        "stepKind": "exercise",
        "exerciseType": "numeric",
        "maxPoints": 4,
        "checked": true,
        "reports": [
          {
            "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
            "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
            "items": [
              { "kind": "answers", "passed": true, "reason": null },
              { "kind": "condition", "passed": true, "reason": null },
              { "kind": "sources", "passed": true, "reason": null },
              { "kind": "origin", "passed": true, "reason": null }
            ],
            "repairCycles": 0,
            "createdAt": "2026-12-24T11:08:00.000Z"
          }
        ],
        "createdAt": "2026-12-24T11:05:00.000Z"
      }
    ],
    "reports": [],
    "pointsUsed": 4,
    "pointsLimit": 50,
    "canPublish": false,
    "failedChecks": [
      {
        "code": "points-do-not-fit",
        "detail": "Exercises give 4 points, the plan needs exactly 50.",
        "moduleIds": ["7468a142-551a-5fb0-8128-debc0f2a8341"],
        "stepIds": []
      }
    ]
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/practice-unavailable",
    "message": "The execution environment does not respond",
    "details": { "reason": "server-not-responding" }
  }
}
```

### learn_module_write:publish

**Назначение.** Опубликовать первый состав модуля целиком или показать собранную замену ученику. Задача 17. MOD-06, MOD-13, MOD-31–MOD-39, MOD-42–MOD-44, COURSE-81, COURSE-82, COURSE-84, ADAPT-25, ADAPT-26, OP-27, OP-32, SCORE-16, SCORE-17.

**Механизм и вызывающий.** `learn_module_write`, класс «пишет». Только исполнитель. Единственная запись этого класса, которая меняет курс без вопроса: первую публикацию разрешила просьба о подготовке.

**Вход.** [`LearnModuleWritePublishRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId`, `operationId` | идентификаторы | да | подготовка в работе | — |

Сам `publish` заново выполняет проверки всего модуля, которым не нужны модель и запуск кода: `completeness`, `plan-frame` и `goal-coverage`. Отдельный `check` модуля целиком перед ним не обязателен. Готовые отчёты нужны по каждому новому и изменённому шагу: модель и код публикация не запускает.

Трудоёмкость сервер не проверяет, MOD-42.

**Ответ.** [PublishResult](entities/changes.md#publishresult).

| Подготовка | `published` | `proposal` | Что дальше |
| --- | --- | --- | --- |
| Первая | `true` | `null` | Модуль открыт. Сказать об этом ученику |
| Замена | `false` | часть `content`, отличия в `comparison`, последствия | Показать и вызвать `learn_proposal_confirm`. Открыт прежний состав |

`nextOperation` — подготовка следующего модуля очереди, исполнитель — эта же беседа. Агент продолжает её в этом же ходе. `null` — очередь пуста или снята: причины в `queue.removed`, агент называет незапущенные модули, OP-28.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | `publication-check-failed`: есть непроверенное или непройденное. `points-do-not-fit`: сумма не равна максимуму. `module-frame-changed`: рамки модуля не те, с которыми подготовка начата или продолжена в последний раз. `step-changed`: шаг за это время исправили в другом чате | `failedChecks` | Исправить и проверить снова или `fail`. При `step-changed` прочитать действующий шаг и записать новый черновик |
| `practice-unavailable` | Практика отключена или среда не подходит. Операция получает `failed` с причиной `practice-changed` или `environment-error`, MOD-13 | `reason` | Назвать причину и варианты, UNAV-02 |
| `operation-state-conflict` | Операцию остановили раньше, она закрыта или чужая, OP-32 | `operationId`, `state`, `executor`, `allowedActions` | Ничего не опубликовано. Готовые уроки целы |
| `write-failed` | Запись не подтверждена. Операция получает `failed` с `storage-error`, если эта запись удалась | `reason` | Прочитать операцию, затем показ с `resume` |

После отказа `precondition-failed` операция остаётся в работе: исполнитель ещё в ходе и может исправить состав, MOD-44, [правило](tools.md#кто-выполняет-подготовку). Если ход закончится, сервер остановит её сам, OP-33.

**Влияние на данные.** [Порядок](entities/persistence.md#содержание-и-подготовка):

- первая публикация: файлы, `step_contents`, `exercise_checks`, `compositions`, `course_changes` с основанием `preparation-request`, **`courses`**: указатель состава и `changeNumber + 1`. Затем `operations`: `done` и `outcome`, черновики убраны. Отказ по условию или сбой записи черновиков не трогает;
- замена: файлы, `step_contents`, `exercise_checks`, `compositions`, **`proposals`**, затем `operations`. Номер курса не растёт. Черновики остаются, пока [собранная замена](entities/changes.md#собранная-замена) не принята и не убрана.

После этого сервер запускает следующий модуль: заново проверяет условия, пишет `operations` и `preparation_queues`. Не выполнены — очередь снята целиком с `conditions-changed`. Версии и правки получает только изменённое содержание, неизменный шаг сохраняет номера, COURSE-75. Оставленный шаг входит в состав с нынешними номерами, а не с теми, что были в начале подготовки.

**Повтор и одновременность.** Ключ — `operationId`. Повтор возвращает прежний итог, второго состава нет. У замены `proposal` — её последнее предложение. Если оно устарело, а состав годится, `canShowAgain: true`: его снова показывает [`learn_proposal_confirm`](#learn_proposal_confirm). Остановка и публикация вместе: действует записанная первой.

**Подтверждение.** Не нужно для первой публикации. Для замены — отдельно, [`learn_proposal_confirm`](#learn_proposal_confirm).

**После изменения.** Первая: событие `course` и `preparation` с подписью `none`. Панель перечитывает `getProgram`, `getCourse`, `listCourses`. Рост номера закрывает другие показанные предложения, но собранные замены других модулей можно показать снова. Замена: события нет. Начался следующий модуль — `preparation` с `preparing` у него.

**Статус.** Правила. Запуск следующего модуля той же беседой — предложение, [вопрос 29](../business-logic/owner-questions.md#вопрос-29).

Запрос:

```json
{
  "kind": "publish",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "operation": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "kind": "module-preparation",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "subject": {
        "kind": "module-preparation",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "purpose": "first",
        "agreed": null
      },
      "title": "Описание данных",
      "state": "done",
      "stopReason": null,
      "failure": null,
      "closeReason": null,
      "partCounts": { "ready": 2, "unfinished": 0, "outcomeUnknown": 0, "total": 2 },
      "parts": [
        {
          "kind": "lesson",
          "partId": "fa52ea51-535b-5400-b740-49239f15772d",
          "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
          "title": "Среднее и медиана",
          "steps": [
            {
              "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
              "learnerActions": [0],
              "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
              "kept": null
            }
          ],
          "ready": true
        },
        {
          "kind": "lesson",
          "partId": "0b9f7d52-3c1e-4a86-9d57-6f2e8c41a7b3",
          "lessonId": "0b9f7d52-3c1e-4a86-9d57-6f2e8c41a7b3",
          "title": "Практикум по таблице продаж",
          "steps": [
            {
              "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c",
              "learnerActions": [0],
              "draftId": "cf4d8f39-0d31-547c-b7ef-02cad4cf3de4",
              "kept": null
            }
          ],
          "ready": true
        }
      ],
      "executor": "none",
      "actualCost": null,
      "outcome": { "kind": "module-preparation", "compositionNumber": 1 },
      "exportedPackage": null,
      "allowedActions": [],
      "createdAt": "2026-12-24T11:00:00.000Z",
      "updatedAt": "2026-12-24T11:20:00.000Z"
    },
    "published": true,
    "proposal": null,
    "nextOperation": null,
    "queue": { "items": [], "removed": [] }
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/precondition-failed",
    "message": "The module is not ready to publish",
    "details": {
      "failedChecks": [
        {
          "code": "points-do-not-fit",
          "detail": "Exercises give 44 points, the plan needs exactly 50. Add practice or propose a plan change.",
          "moduleIds": ["7468a142-551a-5fb0-8128-debc0f2a8341"],
          "stepIds": []
        }
      ]
    }
  }
}
```

### learn_module_write:fail

**Назначение.** Закончить подготовку ошибкой, когда дальше решает ученик. Задача 17. MOD-11, MOD-23, MOD-28, MOD-42, MOD-44, OP-13, OP-28.

**Механизм и вызывающий.** `learn_module_write`, класс «пишет». Только исполнитель. Сбои модели, сети, диска и среды записывает сам сервер, [как он их узнаёт](#конец-хода-исполнителя), для них вариант не нужен.

**Вход.** [`LearnModuleWriteFailRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId`, `operationId` | идентификаторы | да | подготовка в работе | — |
| `reason` | перечень | да | `result-not-checkable`, `out-of-plan-frame`, `checks-exhausted` | — |
| `detail` | `string` | да | что не завершено, для ученика, [пределы](#пределы-полей) | — |

**Ответ.** [OperationEndResult](entities/changes.md#operationendresult): операция в `failed`, `failure.stepIds` — шаги с непройденной последней проверкой, их собирает сервер. `queue.removed` — модули, которые не запустятся.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `operation-state-conflict` | Операция закончена, остановлена, закрыта или чужая | `operationId`, `state`, `executor`, `allowedActions` | Прочитать операцию. Ничего не записано |

**Влияние на данные.** **`operations`**: `failed`, `failure`, `executorSessionId: null`. Затем `preparation_queues`: все места сняты с `previous-not-finished`. Готовые уроки и черновики целы. План не меняется.

**Повтор и одновременность.** Ключ — `operationId`: повтор возвращает тот же итог, причина не переписывается.

**Подтверждение.** Не нужно.

#### Конец хода исполнителя

Сервер слушает `session/event` беседы-исполнителя: событие `turn/end` приходит уже записанным и несёт `reason.kind` (платформа, по типам `dsh-session` и коду `dsh-agent-loop` 0.3.0-rc.4). Если операция ещё в работе, он пишет итог по таблице и снимает очередь, OP-33. Операцию, которую раньше закончили `publish`, `fail`, остановка или записанный сбой, конец хода не меняет.

| `reason.kind` | Когда бывает | Операция | Причина |
| --- | --- | --- | --- |
| `completed` | Агент закончил ответ, а подготовку — нет | `stopped` | `executor-lost` |
| `aborted`, причина `user` | Ученик нажал «Остановить» в DSH | `stopped` | `learner` |
| `aborted`, остальные причины: `parent`, `hook`, `disposed`, `legacy` | Ход прервал DSH, плагин или закрытие агента | `stopped` | `executor-lost` |
| `blocked` | Следующий шаг не разрешил другой плагин | `stopped` | `executor-lost` |
| `max-tokens` | Ответ модели упёрся в предел длины | `stopped` | `executor-lost` |
| `error`, код `TRANSPORT`, `TIMEOUT` или `STREAM_CLOSED` | Нет связи с поставщиком. Повторы DSH уже кончились | `failed` | `network-error` |
| `error`, любой другой код, в том числе `UNKNOWN` | Отказ модели, квота, сбой самого хода | `failed` | `model-error`. `failure.detail` называет код и что не завершено, без текста поставщика |
| `interrupted` | DSH закрыл прерванный ход после перезапуска | уже `stopped` | `host-restarted`, её записал старт сервера, OP-11 |
| `forked` | Копия беседы. Это другая беседа, а не исполнитель | не меняется | — |
| Неизвестное значение | Перечень DSH открыт для плагинов | `stopped` | `executor-lost` |

- Событие не пришло, а агент закрыт (`agent/disposed`) или беседа удалена — `stopped`, `executor-lost`.
- Ход подчинённого агента операцию не заканчивает: исполнитель — беседа, которая её начала.
- Сбой диска и среды узнаётся не по концу хода, а в вызове, где он случился: `storage-error` и `environment-error` записаны сразу, если запись возможна.
- При выключении DSH `aborted` с причиной `disposed` может записаться раньше остановки сервера. Порядок, доставку всех видов и нажатие «Остановить» испытывает [Задача 01](../../.scratch/dsh-learn-roadmap/issues/01-dsh-interfaces.md).

**После изменения.** Событие `preparation` с `preparation-failed`, у замены его нет. Агент называет причину и варианты: продолжить исправление, заменить задание, изменить план, отложить модуль, MOD-28. Потраченное не возвращается.

**Статус.** Правила.

Запрос:

```json
{
  "kind": "fail",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
  "reason": "result-not-checkable",
  "detail": "Нет данных для проверки вывода о причинах"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "operation": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "kind": "module-preparation",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "subject": {
        "kind": "module-preparation",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "purpose": "first",
        "agreed": null
      },
      "title": "Описание данных",
      "state": "failed",
      "stopReason": null,
      "failure": {
        "reason": "result-not-checkable",
        "detail": "Нет данных для проверки вывода о причинах",
        "stepIds": ["484b3002-6ccd-50e9-8ce6-a26a909f494c"]
      },
      "closeReason": null,
      "partCounts": { "ready": 1, "unfinished": 1, "outcomeUnknown": 0, "total": 2 },
      "parts": [
        {
          "kind": "lesson",
          "partId": "fa52ea51-535b-5400-b740-49239f15772d",
          "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
          "title": "Среднее и медиана",
          "steps": [
            {
              "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
              "learnerActions": [0],
              "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
              "kept": null
            }
          ],
          "ready": true
        },
        {
          "kind": "lesson",
          "partId": "0b9f7d52-3c1e-4a86-9d57-6f2e8c41a7b3",
          "lessonId": "0b9f7d52-3c1e-4a86-9d57-6f2e8c41a7b3",
          "title": "Практикум по таблице продаж",
          "steps": [
            {
              "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c",
              "learnerActions": [0],
              "draftId": "cf4d8f39-0d31-547c-b7ef-02cad4cf3de4",
              "kept": null
            }
          ],
          "ready": false
        }
      ],
      "executor": "none",
      "actualCost": null,
      "outcome": null,
      "exportedPackage": null,
      "allowedActions": ["resume", "restart", "discard"],
      "createdAt": "2026-12-24T11:00:00.000Z",
      "updatedAt": "2026-12-24T11:20:00.000Z"
    },
    "queue": { "items": [], "removed": [] }
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/operation-state-conflict",
    "message": "The preparation is already stopped",
    "details": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "state": "stopped",
      "executor": "none",
      "allowedActions": ["resume", "restart", "discard"]
    }
  }
}
```

## Операции и очередь

### learn_course_read:operations

**Назначение.** Показать долгие операции курса, их причины и доступные действия, а у названной — части. Задача 47. OP-04–OP-07, OP-10–OP-13, OP-22, OP-24, OP-29.

**Механизм и вызывающий.** `learn_course_read`, класс «читает». Доступна из любой беседы, OP-22. Все виды операций читаются здесь, в том числе [обработка материалов](creation-materials.md), построение базы знаний и передача курса.

**Вход.** [`LearnCourseReadOperationsRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | нет | равенство. У незаконченной установки — будущий курс | только установки пакетов, у которых ещё нет курса |
| `moduleId` | `ModuleId` | нет | только с `courseId`, оставляет подготовку этого модуля | все |
| `operationId` | `OperationId` | нет | равенство, заполняет `details` | `details: null` |
| `offset`, `limit` | `number` | нет | от 0; 1–50 | 0; 10 |

Поиска и `sort` нет. Порядок: сначала незаконченные и незакрытые вместе с собранными заменами, затем остальные, внутри — новые выше по `createdAt`, при равенстве — по `operationId`.

**Ответ.** [OperationPage](entities/changes.md#operationpage). `total` — после отбора. `items` без частей и предмета. `details` — [OperationView](entities/changes.md#operationview) с `parts`: у подготовки и собранной замены уроки и последние черновики всех шагов, в том числе ещё не поставленных в урок, у обработки и базы знаний незаконченные части. По ним подготовку продолжают в другой беседе. Содержание черновика даёт `learn_step_read:step` с `draftId`.

| Вид и состояние | `allowedActions` |
| --- | --- |
| Любая `running` | `stop` |
| Подготовка `stopped`, `failed` | `resume`, `restart`, `discard` |
| Обработка `stopped`, `failed` | `resume`, `finish-without-rest`. Есть неизвестный исход — ещё `check-unknown` и `repeat-unknown` |
| База знаний `stopped`, `failed` | `resume`: новый показ и запуск, KB-10. Есть неизвестный исход у облачной модели — ещё `check-unknown` и `repeat-unknown` |
| Перепроверка попыток `stopped`, `failed` | пусто: продолжения нет, снова вызывают `learn_regrade_propose:check`. Прежняя тогда закрыта с `restarted`, а если черновика проверки больше нет — с `discarded` |
| Экспорт `stopped`, `failed` | `resume`: новый показ и запуск, OP-12 |
| Установка `stopped`, `failed` | `resume`: новый показ и запуск, IMP-27. `discard` — [`learn_discard:installation`](reading.md#learn_discardinstallation), IMP-36 |
| [Собранная замена](entities/changes.md#собранная-замена) | `discard`. Начать заново — показ с `restart` |
| Остальные `done` и закрытые | пусто |

`total: null` в `partCounts` значит, что число уроков ещё неизвестно. Процента нет. `actualCost` заполнен только у обработки и базы знаний, неизвестная цена — `known: false`, а не ноль.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `entity-not-found` | `operationId` нет в этом курсе или профиле | `entity: 'operation'`, `id` | Читать без `operationId` |

**Влияние на данные.** Нет.

**Повтор и одновременность.** Безопасен. Здесь узнают исход потерянного запуска, прежде чем повторять его.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет. Панель видит только подпись модуля.

**Статус.** Состояния утверждены. Таблица `allowedActions` — предложение.

Запрос:

```json
{
  "view": "operations",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "items": [
      {
        "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
        "kind": "module-preparation",
        "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
        "title": "Описание данных",
        "state": "stopped",
        "stopReason": "learner",
        "failureReason": null,
        "closeReason": null,
        "partCounts": { "ready": 1, "unfinished": 0, "outcomeUnknown": 0, "total": null },
        "executor": "none",
        "allowedActions": ["resume", "restart", "discard"],
        "updatedAt": "2026-12-24T11:20:00.000Z"
      }
    ],
    "total": 1,
    "offset": 0,
    "limit": 10,
    "hasMore": false,
    "details": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "kind": "module-preparation",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "subject": {
        "kind": "module-preparation",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "purpose": "first",
        "agreed": null
      },
      "title": "Описание данных",
      "state": "stopped",
      "stopReason": "learner",
      "failure": null,
      "closeReason": null,
      "partCounts": { "ready": 1, "unfinished": 0, "outcomeUnknown": 0, "total": null },
      "parts": [
        {
          "kind": "lesson",
          "partId": "fa52ea51-535b-5400-b740-49239f15772d",
          "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
          "title": "Среднее и медиана",
          "steps": [
            {
              "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
              "learnerActions": [0],
              "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
              "kept": null
            }
          ],
          "ready": true
        },
        {
          "kind": "draft",
          "partId": "cf4d8f39-0d31-547c-b7ef-02cad4cf3de4",
          "draft": {
            "draftId": "cf4d8f39-0d31-547c-b7ef-02cad4cf3de4",
            "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
            "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
            "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
            "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c",
            "change": "new",
            "stepKind": "exercise",
            "exerciseType": "open-work",
            "maxPoints": 46,
            "checked": false,
            "reports": [],
            "createdAt": "2026-12-24T11:12:00.000Z"
          }
        }
      ],
      "executor": "none",
      "actualCost": null,
      "outcome": null,
      "exportedPackage": null,
      "allowedActions": ["resume", "restart", "discard"],
      "createdAt": "2026-12-24T11:00:00.000Z",
      "updatedAt": "2026-12-24T11:20:00.000Z"
    }
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/entity-not-found",
    "message": "No such operation in this course",
    "details": { "entity": "operation", "id": "e108e7ab-fe25-5a93-aee9-3ba7f4d24edc" }
  }
}
```

### learn_stop:operation

**Назначение.** Остановить операцию любого вида. Задача 47. OP-08–OP-10, OP-14, OP-15, OP-28, OP-31, OP-32, MOD-41.

**Механизм и вызывающий.** `learn_stop`, класс «останавливает». По просьбе ученика из любой беседы, в том числе не исполнителем: так подготовку переносят в другой чат.

**Вход.** [`LearnStopOperationRequest`](tools.md#остановка).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | курс операции. У установки — будущий курс, проверка «курс есть» для неё не действует | — |
| `operationId` | `OperationId` | да | операция этого курса | — |

**Ответ.** [OperationEndResult](entities/changes.md#operationendresult): операция в `stopped` с причиной `learner`. `queue` — `null` у обработки, базы знаний, перепроверки попыток, экспорта и установки. У подготовки `queue.removed` называет все снятые модули.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `operation-state-conflict` | Операция уже `done` или закрыта: публикация успела раньше | `operationId`, `state`, `executor: 'none'`, `allowedActions: []` | Сказать, что модуль готов или операция закрыта |

**Влияние на данные.** **`operations`**: `stopped`, `stopReason`, `executorSessionId: null`. У подготовки затем `preparation_queues`: места сняты с `previous-not-finished`. Остановка перепроверки попыток ни одного результата не меняет: предложения ещё нет. Готовые части целы. Отправленный запрос может завершиться, но ничего не публикует. Поздний результат части обработки — [у материалов](creation-materials.md).

**Повтор и одновременность.** Остановленная или завершённая ошибкой операция возвращается как есть, причина не меняется. Две просьбы сразу дают один итог.

**Подтверждение.** Не нужно: ничего не удаляется, OP-31.

**После изменения.** Событие `preparation` с `preparation-stopped` у первой подготовки, у остальных видов событий нет. Агент называет, что сохранено, и модули, снятые с очереди.

**Статус.** Право остановить утверждено, остальное — предложение.

Запрос:

```json
{
  "kind": "operation",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "operation": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "kind": "module-preparation",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "subject": {
        "kind": "module-preparation",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "purpose": "first",
        "agreed": null
      },
      "title": "Описание данных",
      "state": "stopped",
      "stopReason": "learner",
      "failure": null,
      "closeReason": null,
      "partCounts": { "ready": 1, "unfinished": 0, "outcomeUnknown": 0, "total": null },
      "parts": [
        {
          "kind": "lesson",
          "partId": "fa52ea51-535b-5400-b740-49239f15772d",
          "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
          "title": "Среднее и медиана",
          "steps": [
            {
              "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
              "learnerActions": [0],
              "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845",
              "kept": null
            }
          ],
          "ready": true
        }
      ],
      "executor": "none",
      "actualCost": null,
      "outcome": null,
      "exportedPackage": null,
      "allowedActions": ["resume", "restart", "discard"],
      "createdAt": "2026-12-24T11:00:00.000Z",
      "updatedAt": "2026-12-24T11:20:00.000Z"
    },
    "queue": {
      "items": [],
      "removed": [
        {
          "moduleId": "6b479c52-678b-554b-a8a3-d175b2eed98d",
          "reason": "previous-not-finished",
          "at": "2026-12-24T11:20:00.000Z"
        }
      ]
    }
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/operation-state-conflict",
    "message": "The module is already published",
    "details": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "state": "done",
      "executor": "none",
      "allowedActions": []
    }
  }
}
```

### learn_stop:queued-module

**Назначение.** Убрать модуль из очереди подготовки. Задача 18. OP-27, OP-28, [очередь](../business-logic/plan-and-modules.md#очередь-подготовки).

**Механизм и вызывающий.** `learn_stop`, класс «останавливает». По просьбе ученика из любой беседы.

**Вход.** [`LearnStopQueuedModuleRequest`](tools.md#остановка).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | действующий курс | — |
| `moduleId` | `ModuleId` | да | модуль действующего плана | — |

**Ответ.** [QueueView](entities/changes.md#queueview): модуль в `removed` с причиной `learner`, остальные сдвинулись.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `operation-state-conflict` | Очередь дошла: модуль уже готовится | `operationId`, `state: 'running'`, `executor`, `allowedActions: ['stop']` | `learn_stop:operation`, если ученик хочет остановить саму подготовку |
| `entity-not-found` | Такого модуля в плане нет | `entity: 'module'`, `id` | Взять из `queue.items` |

**Влияние на данные.** Одна запись **`preparation_queues`**. Прежняя остановленная операция и готовый состав этого модуля остаются.

**Повтор и одновременность.** Модуля в очереди уже нет — возвращается текущая очередь.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет: у ждущего модуля подпись и так «не подготовлен».

**Статус.** Предложение, [вопрос 29](../business-logic/owner-questions.md#вопрос-29).

Запрос:

```json
{
  "kind": "queued-module",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "moduleId": "6b479c52-678b-554b-a8a3-d175b2eed98d"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "items": [
      {
        "moduleId": "b70981dc-4ac7-5b63-bf47-f71f810d1caf",
        "title": "Проверка гипотез",
        "position": 1,
        "action": "prepare"
      }
    ],
    "removed": [
      {
        "moduleId": "6b479c52-678b-554b-a8a3-d175b2eed98d",
        "reason": "learner",
        "at": "2026-12-24T11:30:00.000Z"
      }
    ]
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/operation-state-conflict",
    "message": "The preparation of this module has already started",
    "details": {
      "operationId": "e108e7ab-fe25-5a93-aee9-3ba7f4d24edc",
      "state": "running",
      "executor": "this-conversation",
      "allowedActions": ["stop"]
    }
  }
}
```

### learn_work_start:restart-preparation

**Назначение.** После вопроса о потерях закрыть прерванную подготовку или [собранную замену](entities/changes.md#собранная-замена), в том числе отклонённую, и начать заново. Задача 18. OP-23, OP-29, AGENT-23, AGENT-30, MOD-29, [замена](../business-logic/plan-and-modules.md#замена-содержания-готового-модуля).

**Механизм и вызывающий.** `learn_work_start`, класс «запускает». Нужен ответ на вопрос DSH.

**Вход.** [`LearnWorkStartPreviewedRequest`](tools.md#запуск-работы) с `kind: 'restart-preparation'`.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | курс из показа | — |
| `previewId` | `PreviewId` | да | показ этой беседы ровно с одним модулем и действием `restart` | — |

**Ответ.** [ConfirmationOutcome](entities/changes.md#confirmationoutcome).

| `result` | `operation`, `queue` | Что дальше |
| --- | --- | --- |
| `applied` | Новая операция `running`, а если курс занят — `null` и место в `queue` | `learn_module_write:step` с новым `operationId` |
| `declined`, `no-answer` | `null`. Прежняя подготовка или состав целы | Предложить продолжить или оставить |
| `consequences-changed` | `null`. За время вопроса изменилось состояние модуля | Новый показ |
| `already-applied` | Операция, которую начал этот показ | Продолжить её |

`changeNumber: null`: действующий курс не меняется.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `invalid-input` | В показе не один модуль или действие не `restart` | `issues` | Показ по одному модулю или `kind: 'preparation'` |
| `preview-outdated`, `precondition-failed` | Как у [`preparation`](#learn_work_startpreparation), до вопроса | те же | То же |
| `operation-state-conflict` | Подготовка этого модуля ещё в работе | `operationId`, `state`, `executor`, `allowedActions: ['stop']` | Сначала остановить |
| `confirmation-unavailable` | Вопрос задать нельзя | `reason` | [Следующий шаг](tools.md#ошибка-инструмента) |

**Влияние на данные.** [Порядок](entities/persistence.md#содержание-и-подготовка): `confirmations`, **закрытие `operations`** с причиной `restarted`, новая `operations` или `preparation_queues`, затем уборка черновиков. У собранной замены порядок тот же: операция остаётся `done` и получает закрытие. Затем закрывается её показанное предложение: причина `revised`, `replacedBy` пуст. Счётчики исправлений начинаются с нуля.

**Повтор и одновременность.** Ключ — `previewId`. Повтор возвращает новую операцию и не закрывает её. Сбой после закрытия: прежней нет, новой нет, ученик просит ещё раз.

**Подтверждение.** Один вопрос DSH. В нём готовые уроки, которые пропадут, и что будет подготовлено заново. Варианты: «Начать заново», «Оставить как есть».

**После изменения.** Событие `preparation`: `preparing` или `not-prepared`, если модуль встал в очередь. У замены события нет.

**Статус.** Предложение. Один модуль на вопрос — потому, что [предмет подтверждения](entities/changes.md#confirmationsubject) называет одну операцию.

Запрос:

```json
{
  "kind": "restart-preparation",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "previewId": "04423cfd-534c-5a85-82cb-8a5c01adb6be"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "result": "applied",
    "confirmationId": "182e8a7c-2877-56e5-9756-6aa3b69443c7",
    "changeNumber": null,
    "approvedParts": ["main"],
    "proposal": null,
    "operation": {
      "operationId": "e108e7ab-fe25-5a93-aee9-3ba7f4d24edc",
      "kind": "module-preparation",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "subject": {
        "kind": "module-preparation",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "purpose": "first",
        "agreed": null
      },
      "title": "Описание данных",
      "state": "running",
      "stopReason": null,
      "failure": null,
      "closeReason": null,
      "partCounts": { "ready": 0, "unfinished": 0, "outcomeUnknown": 0, "total": null },
      "parts": [],
      "executor": "this-conversation",
      "actualCost": null,
      "outcome": null,
      "exportedPackage": null,
      "allowedActions": ["stop"],
      "createdAt": "2026-12-24T11:00:00.000Z",
      "updatedAt": "2026-12-24T11:20:00.000Z"
    },
    "queue": { "items": [], "removed": [] },
    "practice": null,
    "processingEnvironment": null,
    "gapChoice": null,
    "learnerText": null,
    "failedSessions": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/preview-outdated",
    "message": "The module state changed after this preview",
    "details": { "previewId": "04423cfd-534c-5a85-82cb-8a5c01adb6be", "reason": "basis-changed" }
  }
}
```

### learn_discard:preparation

**Назначение.** Убрать незавершённую подготовку или [собранную замену](entities/changes.md#собранная-замена) и её неопубликованные части. Задача 18. OP-23, OP-29, AGENT-23, AGENT-30.

**Механизм и вызывающий.** `learn_discard`, класс «спрашивает». По просьбе ученика из любой беседы.

**Вход.** [`LearnDiscardPreparationRequest`](tools.md#вопросы-ученику).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | действующий курс | — |
| `operationId` | `OperationId` | да | подготовка модуля в `stopped` или `failed` либо собранная замена | — |

**Ответ.** [ConfirmationOutcome](entities/changes.md#confirmationoutcome). `applied`: `operation` закрыта с причиной `discarded`, `allowedActions` пуст. `declined` и `no-answer`: всё цело. `consequences-changed`: пока ждали ответа, подготовку продолжили.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `content-unavailable` | Состав данных подготовки или их владелец неизвестны, [правило](entities/persistence.md#удаление-по-просьбе-в-более-новой-базе). Вопроса и очистки нет | `entity: 'operation'`, `id`, `reason: 'record-damaged' \| 'record-newer'` | Назвать причину и нужную версию плагина, если она известна |
| `operation-state-conflict` | Операция в работе, её состав уже действует или действовал, она закрыта заново начатой или другого вида | `operationId`, `state`, `executor`, `allowedActions` | В работе — остановить |
| `confirmation-unavailable` | Вопрос задать нельзя | `reason` | [Следующий шаг](tools.md#ошибка-инструмента) |

**Влияние на данные.** `confirmations`, **закрытие `operations`**, место этого модуля в `preparation_queues`, если оно было, закрытие показанного предложения замены, затем `step_drafts` и файлы. Номер курса не растёт.

**Повтор и одновременность.** Уже убранная возвращает `already-applied` без вопроса.

**Подтверждение.** Вопрос DSH: какие уроки пропадут. Варианты: «Убрать», «Оставить».

**После изменения.** Событие `preparation` с `not-prepared`. У замены его нет, открыт прежний состав.

**Статус.** Предложение по образцу AGENT-23.

Запрос:

```json
{
  "kind": "preparation",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "operationId": "908227c9-7815-54db-be03-ba623558dc8d"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "result": "applied",
    "confirmationId": "182e8a7c-2877-56e5-9756-6aa3b69443c7",
    "changeNumber": null,
    "approvedParts": ["main"],
    "proposal": null,
    "operation": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "kind": "module-preparation",
      "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
      "subject": {
        "kind": "module-preparation",
        "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
        "purpose": "first",
        "agreed": null
      },
      "title": "Описание данных",
      "state": "stopped",
      "stopReason": "learner",
      "failure": null,
      "closeReason": "discarded",
      "partCounts": { "ready": 0, "unfinished": 0, "outcomeUnknown": 0, "total": null },
      "parts": [],
      "executor": "none",
      "actualCost": null,
      "outcome": null,
      "exportedPackage": null,
      "allowedActions": [],
      "createdAt": "2026-12-24T11:00:00.000Z",
      "updatedAt": "2026-12-24T11:20:00.000Z"
    },
    "queue": { "items": [], "removed": [] },
    "practice": null,
    "processingEnvironment": null,
    "gapChoice": null,
    "learnerText": null,
    "failedSessions": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/operation-state-conflict",
    "message": "Stop the preparation first",
    "details": {
      "operationId": "908227c9-7815-54db-be03-ba623558dc8d",
      "state": "running",
      "executor": "this-conversation",
      "allowedActions": ["stop"]
    }
  }
}
```

## Изменение готового содержания

### learn_content_propose:edit

**Назначение.** Предложить новый состав готового модуля из прежних шагов и проверенных черновиков. Задача 19. ADAPT-21–ADAPT-26, ADAPT-36, ADAPT-37, COURSE-28, COURSE-74, COURSE-75, COURSE-81, COURSE-85, VER-01–VER-05.

**Механизм и вызывающий.** `learn_content_propose`, класс «пишет». Просьба ученика изменить готовое. До неё: `learn_preview:preparation` с `edit`, `learn_module_write:step` с `moduleId`, `learn_module_write:check` с `draftIds`.

**Вход.** [`LearnContentProposeEditRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId`, `moduleId` | идентификаторы | да | подготовленный модуль действующего курса | — |
| `reason` | `string` | да | [пределы](#пределы-полей) | — |
| `lessons` | `LessonInput[]` | да | **весь** новый состав по порядку, не меньше одного урока и шага. Не названные урок и шаг убраны | — |
| `lessons[].lessonId` | `LessonId` | нет | урок этого модуля | новый урок |
| `lessons[].steps[]` | `StepPlacementInput` | да | ровно одно из `stepId` действующего шага модуля и `draftId` проверенного черновика: небольшой правки или [собранной замены](entities/changes.md#собранная-замена), в том числе отклонённой. Шаг стоит один раз | — |
| `lessons[].steps[].learnerActions` | `number[]` | нет | номера действий ученика из плана модуля, от 0 | у действующего шага прежние, у нового пусто |
| `planProposalId` | `ProposalId` | нет | показанное предложение с частью `plan`, чтобы изменить максимум или рамки, ADAPT-36 | отдельное предложение |

**Ответ.** [ProposalView](entities/changes.md#proposalview) с частью `content`, а с `planProposalId` — с частями `plan` и `content`. `exerciseChanges` называет вид каждого изменения раздельно, ADAPT-22, ADAPT-23: сервер берёт его из `change` черновика. `comparison` словами называет, что изменится в уроках. `consequences` — прогресс, баллы, завершение шагов и попытки, которые перестанут учитываться.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | `publication-check-failed`: у черновика нет пройденной проверки, формат запрещён или действие ученика осталось без шага, который у него был. `points-do-not-fit`: сумма не равна максимуму модуля. `module-would-be-empty` | `failedChecks` | Проверить черновики. Назвать для действия другой шаг. Для другого максимума или действий — сначала `learn_plan_propose:change` |
| `invalid-input` | Черновик с `check-correction`: путь его `draftId`, `not-allowed-together` | `issues` | Предложить его через [`learn_regrade_propose:check`](exercises.md#learn_regrade_proposecheck): там ученик видит и попытки, которые оценила неверная проверка, REGR-11, REGR-17 |
| `precondition-failed` | `replacement-awaiting-decision`: собранная замена этого модуля ждёт решения, а состав не берёт ни одного её черновика | `failedChecks`, `detail` называет предложение и операцию | Спросить ученика: принять замену, отказаться или внести правку в неё. В последнем случае назвать её `draftId` |
| `precondition-failed` | `step-changed`: действующий шаг исправили после записи черновика, COURSE-100 | `failedChecks` со `stepIds` | Прочитать шаг, записать и проверить новый черновик |
| `proposal-closed` | `planProposalId` закрыто или отклонено | `proposalId`, `state`, `replacedBy` | Взять действующее предложение плана |
| `module-not-prepared` | Модуль не подготовлен, менять нечего | `courseId`, `moduleId` | Подстроить детали при подготовке, ADAPT-05 |
| `entity-not-found` | Урок, шаг или черновик не из этого модуля | `entity`, `id` | Прочитать `learn_course_read:course` с `moduleId`. Для переноса — `move` |

**Практика и среда.** Если новый или изменённый шаг запускает код, а практика выключена, язык не поддержан или среда не готова, предложение сохраняется с условием `practice-not-enabled`, `language-unsupported` или `environment-not-ready` в `failedChecks`. Применить его нельзя, пока причина не устранена: `learn_proposal_confirm` отклоняет его до вопроса. Правки других шагов это не касается.

**Составное предложение.** `planProposalId` может назвать предложение, в котором уже есть часть `content`. Составы других модулей и `removedModuleIds` переходят в новое, состав этого модуля заменяется. Так план, который меняет максимумы двух готовых модулей, получает оба состава двумя вызовами.

**Влияние на данные.** Файлы, `step_contents`, `exercise_checks`, `compositions` со следующим номером, **`proposals`**, затем закрытие прежнего предложения того же модуля и предложения из `planProposalId` с причиной `newer-exists`. Оставленные шаги входят с нынешними номерами. Черновики остаются до согласия. Действующий состав не меняется, номер курса не растёт.

**Повтор и одновременность.** То же содержание на том же основании возвращает открытое предложение. Другое закрывает прежнее. Если показанную небольшую правку этого модуля ещё не приняли, её черновики называют и в новом составе. Те, что не вошли, перечисляет `comparison`, сами они целы. У модуля не больше одной ждущей замены, COURSE-85. Предложение устарело из-за другого изменения курса — состав заново не собирают, его показывает [`learn_proposal_confirm`](#learn_proposal_confirm). Вышла новая версия плана или ученик отказался и попросил исправить часть — `edit` вызывают снова с теми же черновиками, [что живёт до решения ученика](entities/persistence.md#что-живёт-до-решения-ученика).

**Подтверждение.** Отдельное, `learn_proposal_confirm`. Подтверждение одного только плана его не заменяет, ADAPT-21. У составного один ответ на обе части, ADAPT-37.

**После изменения.** Событий нет.

**Статус.** Правила. Причина закрытия `newer-exists` — предложение.

Запрос:

```json
{
  "kind": "edit",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
  "reason": "Ученик заметил опечатку",
  "lessons": [
    {
      "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
      "title": "Среднее и медиана",
      "steps": [
        { "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c" },
        { "draftId": "9680aa9c-b19e-5fa3-bb49-26fb5aab7845" },
        { "draftId": "cf4d8f39-0d31-547c-b7ef-02cad4cf3de4" }
      ]
    }
  ]
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "proposalId": "6eb54c63-8908-532d-9671-c2f1ba1ca717",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "state": "shown",
    "parts": [
      {
        "kind": "content",
        "compositions": [{ "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341", "compositionNumber": 2 }],
        "removedModuleIds": [],
        "exerciseChanges": [
          {
            "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5",
            "changeKind": "presentation",
            "description": "Исправлена опечатка в условии"
          }
        ]
      }
    ],
    "reason": "Ученик заметил опечатку",
    "comparison": "Урок 1.1, шаг 2: исправлена опечатка. Добавлен шаг 3 с примером.",
    "consequences": {
      "before": {
        "progressPercent": 40,
        "score": 20,
        "maxScore": 50,
        "preparedMaxScore": 50,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": true
      },
      "after": {
        "progressPercent": 33,
        "score": 20,
        "maxScore": 50,
        "preparedMaxScore": 50,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": true
      },
      "modules": [
        {
          "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
          "title": "Описание данных",
          "progressBefore": 40,
          "progressAfter": 33,
          "scoreBefore": 20,
          "scoreAfter": 20
        }
      ],
      "steps": [],
      "affectedAttempts": 0,
      "operationsToStop": [],
      "replacementsToClose": [],
      "unchanged": false
    },
    "failedChecks": [],
    "shownAt": "2026-12-24T10:40:00.000Z",
    "closeReason": null,
    "replacedBy": null,
    "canShowAgain": false
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/precondition-failed",
    "message": "The new composition cannot be proposed",
    "details": {
      "failedChecks": [
        {
          "code": "publication-check-failed",
          "detail": "Check draft of step 2 with learn_module_write check first.",
          "moduleIds": ["7468a142-551a-5fb0-8128-debc0f2a8341"],
          "stepIds": ["c75c7fcb-dd34-5cab-9c8f-cfe59df844f5"]
        }
      ]
    }
  }
}
```

### learn_content_propose:move

**Назначение.** Предложить перенос урока или шага в другое подготовленное место. Задача 19. COURSE-74, COURSE-15, ADAPT-24, [вопрос 23](../business-logic/owner-questions.md#вопрос-23).

**Механизм и вызывающий.** `learn_content_propose`, класс «пишет». Перестановка модулей — это `learn_plan_propose:change`, ADAPT-15.

**Вход.** [`LearnContentProposeMoveRequest`](tools.md#запись). Передают ровно одну пару.

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | действующий курс | — |
| `reason` | `string` | да | [пределы](#пределы-полей) | — |
| `lessonId` и `toModuleId` | идентификаторы | первая пара | действующий урок, подготовленный модуль, можно тот же | — |
| `stepId` и `toLessonId` | идентификаторы | вторая пара | действующий шаг и урок подготовленного модуля, можно тот же | — |
| `position` | `number` | да | место после переноса, целое от 0. Наибольшее — число элементов в новом месте минус 1 | — |
| `learnerActions` | `number[]` | нет | только со второй парой. Номера действий из плана нового модуля, от 0, без повторов | место в том же модуле — прежние, в другом — пусто |
| `planProposalId` | `ProposalId` | нет | показанное изменение плана, если максимумы модулей меняются | отдельное предложение |

Обе пары или неполная — `invalid-input`: `not-allowed-together` или `required`. У урока, который ушёл в другой модуль, связи всех шагов с действиями тоже пусты: номера относились к прежнему плану модуля. Их назначают через `edit`. `comparison` называет эти шаги.

**Ответ.** [ProposalView](entities/changes.md#proposalview). `compositions` называет один или два модуля, `exerciseChanges` пуст. Идентификаторы, версии, отметки, попытки и черновики сохраняются. В последствиях — прогресс обоих модулей.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `precondition-failed` | `module-would-be-empty`: урок или модуль останется пустым. `points-do-not-fit`: заданию нет места в максимуме нового модуля или в прежнем баллов стало меньше | `failedChecks` с обоими `moduleIds` | Перенести иначе или сначала предложить новые максимумы |
| `precondition-failed` | `publication-check-failed`: действие ученика в любом из двух модулей осталось без шага, который у него был. `replacement-awaiting-decision`: собранная замена любого из них ждёт решения | те же | Назвать другой шаг через `edit` или изменить план. О замене спросить ученика |
| `module-not-prepared` | Новый модуль не подготовлен | `courseId`, `moduleId` | Подготовить его или выбрать другое место |
| `proposal-closed` | Как у [`edit`](#learn_content_proposeedit) | те же | То же |

Место не изменилось — `invalid-input`, путь `request.position`, `duplicate`.

**Влияние на данные.** `compositions` у каждого затронутого модуля, **`proposals`**, закрытие прежних предложений этих модулей. Составное предложение и среда — [как у `edit`](#learn_content_proposeedit). Содержание шагов не копируется.

**Повтор и одновременность.** Как у `edit`. При подтверждении все составы вступают в силу одной записью курса: шаг не бывает в двух местах.

**Подтверждение.** Отдельное, `learn_proposal_confirm`.

**После изменения.** Событий нет. После подтверждения открытый в панели шаг остаётся открытым, меняются номер и соседи, NAV-35.

**Статус.** Предложение, [вопрос 23](../business-logic/owner-questions.md#вопрос-23).

Запрос:

```json
{
  "kind": "move",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "reason": "Ученику удобнее сначала медиана",
  "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c",
  "toLessonId": "bd19d6bf-9c4b-5472-b83d-0108077bfeaf",
  "position": 1
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "proposalId": "6eb54c63-8908-532d-9671-c2f1ba1ca717",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "state": "shown",
    "parts": [
      {
        "kind": "content",
        "compositions": [{ "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341", "compositionNumber": 2 }],
        "removedModuleIds": [],
        "exerciseChanges": []
      }
    ],
    "reason": "Ученику удобнее сначала медиана",
    "comparison": "Шаг 1 урока 1.1 станет шагом 2 урока 1.2.",
    "consequences": {
      "before": {
        "progressPercent": 40,
        "score": 20,
        "maxScore": 50,
        "preparedMaxScore": 50,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": true
      },
      "after": {
        "progressPercent": 40,
        "score": 20,
        "maxScore": 50,
        "preparedMaxScore": 50,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": true
      },
      "modules": [],
      "steps": [],
      "affectedAttempts": 0,
      "operationsToStop": [],
      "replacementsToClose": [],
      "unchanged": true
    },
    "failedChecks": [],
    "shownAt": "2026-12-24T10:40:00.000Z",
    "closeReason": null,
    "replacedBy": null,
    "canShowAgain": false
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/precondition-failed",
    "message": "The step cannot be moved",
    "details": {
      "failedChecks": [
        {
          "code": "module-would-be-empty",
          "detail": "Lesson 1.1 would have no steps. Move the whole lesson instead.",
          "moduleIds": ["7468a142-551a-5fb0-8128-debc0f2a8341"],
          "stepIds": ["484b3002-6ccd-50e9-8ce6-a26a909f494c"]
        }
      ]
    }
  }
}
```

### learn_content_propose:remove-module

**Назначение.** Предложить убрать готовый модуль вместе с изменением плана. Задача 19. ADAPT-27, ADAPT-37–ADAPT-39, [вопрос 25](../business-logic/owner-questions.md#вопрос-25).

**Механизм и вызывающий.** `learn_content_propose`, класс «пишет». Неподготовленный модуль убирает один `learn_plan_propose:change`, ADAPT-17. До вызова агент предлагает план без этого модуля и с новыми весами.

**Вход.** [`LearnContentProposeRemoveModuleRequest`](tools.md#запись).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId`, `moduleId` | идентификаторы | да | подготовленный модуль действующего плана | — |
| `reason` | `string` | да | [пределы](#пределы-полей) | — |
| `planProposalId` | `ProposalId` | да | показанное предложение, в плане которого этого модуля уже нет | — |

Второй готовый модуль убирают тем же способом, назвав в `planProposalId` уже составное предложение: прежние изменения содержания переходят в новое.

**Ответ.** [ProposalView](entities/changes.md#proposalview) с частями `plan` и `content`, модуль назван в `removedModuleIds`. Последствия: `progressAfter: null` и `scoreAfter: null` у модуля, новый максимум, порог, прохождение курса, учтённые баллы. Попытки и отметки остаются в истории, ADAPT-38.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `invalid-input` | В плане предложения модуль ещё есть: путь `request.planProposalId`, `not-allowed-together` | `issues` | `learn_plan_propose:change` без этого модуля |
| `proposal-closed` | Предложение плана закрыто или отклонено | `proposalId`, `state`, `replacedBy` | Построить план снова |
| `module-not-prepared` | Модуль не подготовлен | `courseId`, `moduleId` | Достаточно изменения плана |

Последний модуль и последняя практика отклоняются раньше, в [`learn_plan_propose:change`](#learn_plan_proposechange).

**Влияние на данные.** **`proposals`** с двумя частями, затем закрытие предложения из `planProposalId` с `newer-exists`. Версия плана та же, нового номера нет. Модуль открыт до подтверждения.

**Повтор и одновременность.** То же предложение возвращается. Повтор узнаётся по модулю, версии плана и основанию, хотя `planProposalId` уже закрыт нашим же составным.

**Подтверждение.** Отдельное, `learn_proposal_confirm`: один ответ на обе части, отказ отклоняет всё, ADAPT-37. После подтверждения подготовка замены этого модуля закрывается с `module-removed`.

**После изменения.** Событий нет.

**Статус.** Предложение, [вопрос 25](../business-logic/owner-questions.md#вопрос-25). Добавление к составному предложению — предложение этого документа.

Запрос:

```json
{
  "kind": "remove-module",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "moduleId": "6b479c52-678b-554b-a8a3-d175b2eed98d",
  "reason": "Тема больше не нужна",
  "planProposalId": "6eb54c63-8908-532d-9671-c2f1ba1ca717"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "proposalId": "ea624d1e-59ec-565b-a362-bb244e4ddd09",
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "state": "shown",
    "parts": [
      { "kind": "plan", "planVersion": 2 },
      {
        "kind": "content",
        "compositions": [],
        "removedModuleIds": ["6b479c52-678b-554b-a8a3-d175b2eed98d"],
        "exerciseChanges": []
      }
    ],
    "reason": "Тема больше не нужна",
    "comparison": "Модуль 2 убран, 30 % веса получает модуль 3. Порог прежний, 30 из 35.",
    "consequences": {
      "before": {
        "progressPercent": 26,
        "score": 14,
        "maxScore": 50,
        "preparedMaxScore": 35,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": true
      },
      "after": {
        "progressPercent": 20,
        "score": 10,
        "maxScore": 35,
        "preparedMaxScore": 20,
        "passThreshold": 30,
        "passed": false,
        "thresholdReachable": false
      },
      "modules": [
        {
          "moduleId": "6b479c52-678b-554b-a8a3-d175b2eed98d",
          "title": "Визуализация",
          "progressBefore": 20,
          "progressAfter": null,
          "scoreBefore": 4,
          "scoreAfter": null
        }
      ],
      "steps": [
        {
          "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c",
          "title": "2.1, шаг 3 «Гистограмма»",
          "completedBefore": true,
          "completedAfter": null,
          "pointsBefore": 4,
          "pointsAfter": null
        }
      ],
      "affectedAttempts": 1,
      "operationsToStop": [],
      "replacementsToClose": [],
      "unchanged": false
    },
    "failedChecks": [],
    "shownAt": "2026-12-24T10:40:00.000Z",
    "closeReason": null,
    "replacedBy": null,
    "canShowAgain": false
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/proposal-closed",
    "message": "The plan proposal is closed",
    "details": { "proposalId": "6eb54c63-8908-532d-9671-c2f1ba1ca717", "state": "closed", "replacedBy": null }
  }
}
```

## Чтение для помощи

### learn_step_read:step

**Назначение.** Прочитать шаг, его прежнюю версию или сохранённый черновик без скрытых данных, чтобы объяснить, дать подсказку, изменить или продолжить подготовку. Задача 17. AGENT-18, TEACH-34–TEACH-39, TEACH-61, COURSE-21, HIST-06.

**Механизм и вызывающий.** `learn_step_read`, класс «читает». Агент читает действующую версию при каждом вопросе, TEACH-36.

**Вход.** [`LearnStepReadStepRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | — | — |
| `stepId` | `StepId` | ровно одно из двух | опубликованный когда-либо шаг этого курса | — |
| `draftId` | `StepDraftId` | ровно одно из двух | сохранённый черновик этого курса: подготовки, собранной замены или небольшой правки | — |
| `stepVersion` | `number` | нет | целое от 1, существующая версия. Только со `stepId` | действующая, у убранного шага — последняя действовавшая |
| `presentationRevision` | `number` | нет | целое от 0, только вместе с `stepVersion` | последняя у этой версии |

**Ответ.** [AgentStepView](entities/course.md#agentstepview).

| Поле | Когда что приходит |
| --- | --- |
| `lesson`, `position` | `null`, если шаг убран из курса. Содержание остаётся для истории |
| `isCurrentVersion` | `false` — прежняя версия, убранный шаг или черновик. Объяснение попытки строят по её версии |
| `draft` | Только с `draftId`: вид изменения, проверки, отчёты. Содержание приходит в `blocks`, `video` и `exercise`, номера версий — `null`, а сведения об ученике — от действующего шага или пустые. Так подготовку продолжают в новой беседе. Ученику черновик не пересказывают: модуль ещё не открыт |
| `exercise`, `openTests` | Условие, форма, критерии, правило баллов и открытые тесты. У теории `null` и пусто |
| `variant` | Последний выданный экземпляр названной версии. `null`, если ученик ещё не открывал задание со случайными числами |
| `completed`, `effective`, `budget` | По действующей версии, даже если прочитана прежняя |
| `lastSubmission` | Последняя отправка вместе с ответом. По её `submissionId` останавливают проверку кода |

Ключа, закрытых тестов, указаний проверяющему и разбора нет: они только в `learn_solution_read`. Неотправленного ответа нет.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `entity-not-found` | Шага, версии, правки или черновика нет. Шаг другого курса даёт то же, COURSE-09 | `entity`: `step`, `step-version` или `step-draft`, `id` | Взять `stepId` из `learn_course_read:course` с `moduleId` |
| `content-unavailable` | Файл текста потерян или изменён, COURSE-45 | `entity`, `id`, `reason` | Сказать, что потеряно. Содержание не выдумывать |

У неподготовленного модуля шагов нет, поэтому назвать их нельзя: агент знает только план, TEACH-37. Ожидание диагностики получателя чтения не закрывает, [доступ](conventions.md#доступ).

**Влияние на данные.** Нет. Экземпляр условия чтением не создаётся, место ученика не меняется.

**Повтор и одновременность.** Безопасен.

**Подтверждение.** Не нужно.

**После изменения.** Событий нет.

**Статус.** Правила. Поведение для убранного шага — предложение.

Запрос:

```json
{
  "view": "step",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
    "courseTitle": "Статистика для аналитика",
    "lesson": {
      "moduleId": "7468a142-551a-5fb0-8128-debc0f2a8341",
      "lessonId": "fa52ea51-535b-5400-b740-49239f15772d",
      "number": "1.1",
      "title": "Среднее и медиана"
    },
    "stepId": "484b3002-6ccd-50e9-8ce6-a26a909f494c",
    "position": 1,
    "kind": "text",
    "stepVersion": 1,
    "presentationRevision": 0,
    "isCurrentVersion": true,
    "draft": null,
    "blocks": [
      {
        "kind": "text",
        "blockId": "b1",
        "markdown": "Медиана — середина упорядоченного ряда.",
        "modelSupplement": false,
        "sources": [
          {
            "ref": {
              "materialId": "14fbe5c4-97ad-5ab5-b22d-e905b846043d",
              "materialVersion": 1,
              "resultNumber": null,
              "locator": { "kind": "page", "label": "Страницы 40–72", "start": 40, "end": 72 },
              "fragmentKind": "verbatim"
            },
            "title": "Учебник статистики",
            "olderVersion": false,
            "available": true
          }
        ]
      }
    ],
    "video": null,
    "exercise": null,
    "variant": null,
    "openTests": [],
    "completed": true,
    "effective": null,
    "budget": null,
    "lastSubmission": null
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/content-unavailable",
    "message": "The text file of this step is missing",
    "details": { "entity": "step-version", "id": "484b3002-6ccd-50e9-8ce6-a26a909f494c", "reason": "missing" }
  }
}
```

### learn_step_read:draft

**Назначение.** Прочитать неотправленный ответ, когда ученик сам просит его посмотреть. Задача 20. [Контекст преподавателя](../business-logic/teacher-help.md#контекст-преподавателя), TEACH-23, TEACH-24, AGENT-17, [вопрос 4](../business-logic/owner-questions.md#вопрос-4).

**Механизм и вызывающий.** `learn_step_read`, класс «читает». Просьбу проверить сервер не может, это граница гарантии. Без просьбы вариант не вызывают.

**Вход.** [`LearnStepReadDraftRequest`](tools.md#чтение).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId`, `stepId` | идентификаторы | да | задание этого курса | — |

**Ответ.** [DraftSlot](entities/practice.md#draftslot) действующей версии задания.

| `state` | Что значит | Что говорит агент |
| --- | --- | --- |
| `none` | Ответ не вводили или он только в панели и ещё не сохранён | Черновика нет, попросить ввести и немного подождать |
| `loaded` | Последний сохранённый ввод и его `variantId` | Замечания без баллов и слов «верно», TEACH-24 |
| `failed` | Запись есть, но не читается | Прочитать не удалось, попросить прислать текст в чат |

Черновик к прежней версии не подставляется. Файл открытой работы — только `attachmentId`, содержания в ответе нет.

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `entity-not-found` | Шага нет в курсе | `entity: 'step'`, `id` | Уточнить шаг |

У теории ответ `none`: кода `wrong-step-kind` у этого варианта нет.

**Влияние на данные.** Нет. Черновик агент не меняет и ответ не отправляет.

**Повтор и одновременность.** Безопасен. Ученик мог изменить ввод после чтения, `updatedAt` показывает время.

**Подтверждение.** Не нужно: сама просьба.

**После изменения.** Событий нет.

**Статус.** Предложение, действует рекомендация [вопрос 4](../business-logic/owner-questions.md#вопрос-4).

Запрос:

```json
{
  "view": "draft",
  "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90",
  "stepId": "c75c7fcb-dd34-5cab-9c8f-cfe59df844f5"
}
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "state": "loaded",
    "draft": {
      "stepVersion": 1,
      "answer": { "kind": "numeric", "value": "3,5" },
      "variantId": null,
      "revision": 4,
      "updatedAt": "2026-12-24T12:00:00.000Z"
    }
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/entity-not-found",
    "message": "No such step in this course",
    "details": { "entity": "step", "id": "57c954bc-2804-5093-8640-fa731482b3ea" }
  }
}
```

## Удаление курса

### learn_discard:course

**Назначение.** Показать последствия, спросить ученика и удалить курс. Задача 13. COURSE-59–COURSE-73, COURSE-95–COURSE-98, AGENT-21, AGENT-23.

**Механизм и вызывающий.** `learn_discard`, класс «спрашивает». По отдельной просьбе удалить курс.

**Вход.** [`LearnDiscardCourseRequest`](tools.md#вопросы-ученику).

| Поле | Тип | Обязательно | Пределы | По умолчанию |
| --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | черновик или действующий курс | — |

**Что видит ученик.** Сервер составляет [DeletionPreview](entities/changes.md#deletionpreview): название, что исчезнет и что останется по [таблице удаления](../business-logic/course-structure.md#удаление-курса), активные операции, слова о том, что отправленное обработчику и оплата не вернутся, COURSE-69.

1. «Удалить курс» / «Оставить курс».
2. Беседы курса, несколько ответов, ни одна не выбрана. Текущей в списке нет, беседа с другим курсом помечена. Если DSH умеет только архивировать, вопрос и подписи говорят «архивировать», а `detail` — что история бесед остаётся. Если не умеет ничего, вопроса нет, беседы названы в `detail`, COURSE-70–COURSE-72.

**Ответ.** [ConfirmationOutcome](entities/changes.md#confirmationoutcome).

| `result` | Что случилось | Что дальше |
| --- | --- | --- |
| `applied` | Курса нет в списках, выбранные беседы убраны, остальная очистка идёт сама. `approvedParts: ['main']`, `changeNumber: null`. `failedSessions` — беседы, которые убрать не удалось | Сказать, что удалено и что осталось, и назвать оставшиеся беседы с причиной, COURSE-97. Отменить нельзя |
| `declined`, `no-answer` | Ничего не изменилось. Выбранные беседы тоже целы | — |
| `course-changed` | За время вопроса вырос номер курса | Вызвать снова: вопрос покажет новое |

Новые попытки и отметки подтверждения не отменяют. Пропущенный второй вопрос при согласии на первый значит «беседы оставить».

| Код | Когда | `details` | Что дальше |
| --- | --- | --- | --- |
| `course-deleting` | Удаление уже подтверждено, очистка идёт | `courseId`, `lastFailure` | Ничего, она закончится сама. Причину задержки назвать |
| `course-not-found` | Курса нет или он уже удалён | `courseId` | Сказать это одним ответом, COURSE-98 |
| `content-unavailable` | Нельзя установить полный состав данных или владельца: `record-newer` при несовместимой версии, иначе `record-damaged`. Нет ни вопроса, ни решающей записи удаления. См. [правило для более нового поколения](entities/persistence.md#удаление-по-просьбе-в-более-новой-базе) | `entity: 'course'`, `id`, `reason` | Для `record-newer` запустить совместимую версию и повторить |
| `confirmation-unavailable` | Вопрос задать нельзя | `reason` | [Следующий шаг](tools.md#ошибка-инструмента) |

**Влияние на данные.** [Порядок](entities/persistence.md#удаление-курса): `confirmations`, **`courses`**: `deleting` и `deletion`. Затем остановка операций и проверок и беседы: их результат нужен до ответа. После ответа — последний курс панели, файлы, поисковые данные и записи, последней — запись `courses`. Общие сведения, среда, согласия и готовые пакеты остаются. У повреждённого курса с известным составом и принадлежностью данных решающая запись — `confirmations`; вопрос сообщает о повреждении и необратимости, [порядок](entities/persistence.md#запись-поверх-нечитаемой).

**Повтор и одновременность.** Во время очистки — `course-deleting`, после — `course-not-found`. Прерванная очистка продолжается после перезапуска. Два чата: первый ответ действует, второй получает `course-deleting`.

**Подтверждение.** Вопрос DSH обязателен.

**После изменения.** Событие `course-removed` сразу после решающей записи. Панель перечитывает `listCourses` и закрывает открытый курс.

**Статус.** Удаление и вопрос утверждены. Состав показа — предложение.

Запрос:

```json
{ "kind": "course", "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90" }
```

Ответ:

```json
{
  "ok": true,
  "value": {
    "result": "applied",
    "confirmationId": "182e8a7c-2877-56e5-9756-6aa3b69443c7",
    "changeNumber": null,
    "approvedParts": ["main"],
    "proposal": null,
    "operation": null,
    "queue": null,
    "practice": null,
    "processingEnvironment": null,
    "gapChoice": null,
    "learnerText": null,
    "failedSessions": []
  }
}
```

Ошибка:

```json
{
  "ok": false,
  "error": {
    "code": "dsh-learn/course-deleting",
    "message": "The course is being deleted",
    "details": { "courseId": "3f0e5c1a-7b52-4d0e-9a41-2c8f6d1b7e90", "lastFailure": null }
  }
}
```
