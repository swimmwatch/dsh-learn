# Задания, попытки и среда выполнения

Открытая часть заданий, ответы, отправки, результаты, пробный запуск и среда. Ключей и закрытых тестов здесь нет. Задачи 12, 14, 21–37, 51, 52, 56–58.

Как читать определения — в [указателе](../entities.md#как-читать). Идентификаторы и простые форматы — в [общих значениях](common.md#простые-значения).

Типы из других файлов:

- [common.md](common.md): [AttachmentState](common.md#attachmentstate), [CheckFailureReason](common.md#checkfailurereason), [CodeOutcome](common.md#codeoutcome), [CountingRule](common.md#countingrule), [CourseMetrics](common.md#coursemetrics), [EnvironmentState](common.md#environmentstate), [FileLink](common.md#filelink), [LanguageProfileState](common.md#languageprofilestate), [PracticeChoice](common.md#practicechoice), [PracticeUnavailableReason](common.md#practiceunavailablereason), [StoredText](common.md#storedtext), [SubmissionRejectionReason](common.md#submissionrejectionreason), [SubmissionState](common.md#submissionstate), [SubmissionStatus](common.md#submissionstatus), [TestFailureKind](common.md#testfailurekind), [TrialRunState](common.md#trialrunstate), [Verdict](common.md#verdict)
- [course.md](course.md): [ContentOriginNote](course.md#contentoriginnote)

## Задание: открытая часть

### ExerciseSpec

Открытая часть задания одной версии. Условие — это блоки шага. Ключа, закрытых тестов и разбора здесь нет.

```ts
interface ExerciseSpec {
  form: ExerciseForm // Элементы формы без признака верности. form.kind — тип задания
  maxPoints: Points // Максимум баллов, SCORE-01
  grading: GradingRule // Формальное правило баллов и успеха, EX-02, EX-09
  scoringText: string // Способ начисления словами, EX-02
  successText: string // Критерий успеха словами, EX-09
  hasVariants: boolean // «Начать сначала» выдаёт новый экземпляр условия: другие числа, порядок или выборка, GEN-04, CHOICE-15, TABLE-11
  origin: ContentOriginNote // Происхождение задания
}
```

- **Тип задания** записан один раз, в `form.kind`, со значениями [ExerciseType](common.md#exercisetype). `Answer.kind`, `DraftAnswer.kind` и `AnswerKey.kind` того же задания ему равны, иначе сервер отклоняет запись или отправку.
- **Порядок списков.** В записи элементы стоят в порядке автора. Любое представление, и для панели, и для агента, отдаёт перемешанные списки в порядке [экземпляра условия](#conditionvariantrecord). Порядок автора не отдаётся никому, кроме случая `shuffled: false`: он выдал бы ответ.
- **Версии.** Другие `form`, `maxPoints`, `grading` или тексты правил — новая версия задания, VER-05. Правка оформления сохраняет `grading`, `maxPoints` и все `itemId`, `groupId`, `criterionId`: на них ссылаются черновики, попытки и ключ.

### GradingRule

Как из итогов проверки получаются баллы и успех. Считает только сервер и только по этим полям, EX-05, OPEN-14. Тексты `scoringText` и `successText` объясняют правило ученику и в расчёте не участвуют.

```ts
type GradingRule =
  | { kind: 'exact' } // Всё или ничего
  | { kind: 'per-part'; pointsPerPart: Points } // Балл за верную часть
  | { kind: 'wider-tolerance'; widerPoints: Points } // Балл за попадание в более широкую погрешность, NUM-10
  | { kind: 'text-parts'; partPoints: Points[] } // Баллы за искомые части по порядку TextKey.parts, TEXT-07
  | { kind: 'groups'; groups: GradingGroup[]; minPoints: Points } // Баллы за группы тестов или правил, CODE-14, WEB-04
  | { kind: 'criteria'; minPoints: Points } // Баллы за критерии открытой работы, OPEN-14
```

| `kind` | Баллы | Успех |
| --- | --- | --- |
| `exact` | `maxPoints`, если ответ верен, иначе 0 | Ответ верен |
| `per-part` | `pointsPerPart` × число верных частей. У нескольких вариантов любой лишний выбор даёт 0, CHOICE-14 | Ответ верен, то есть верны все части и лишнего нет |
| `wider-tolerance` | `maxPoints` в пределах основной погрешности, `widerPoints` только в пределах широкой, иначе 0 | Ответ в пределах основной погрешности, NUM-14 |
| `text-parts` | Сумма `partPoints` найденных частей | Найдены все части |
| `groups` | Сумма `points` пройденных групп. Группа пройдена, если пройдены все её тесты или правила | Пройдены все группы с `requiredForSuccess`, и сумма не меньше `minPoints` |
| `criteria` | Сумма баллов по критериям | Выполнен каждый критерий, у которого `requiredPoints` не `null`, и сумма не меньше `minPoints` |

Когда ответ верен, задаёт [таблица ключей](server-only.md#answerkey). Что допустимо у каждого типа и что считается частью:

| `form.kind` | Допустимые правила | Часть |
| --- | --- | --- |
| `single-choice`, `sorting`, `formula`, `parsons`, `sql` | `exact` | — |
| `multiple-choice` | `exact`, `per-part` | Верный показанный вариант, CHOICE-08 |
| `matching` | `exact`, `per-part` | Строка, где слева есть понятие, MATCH-12 |
| `table` | `exact`, `per-part` | Строка, TABLE-06, [вопрос 17](../../business-logic/owner-questions.md#вопрос-17) |
| `gaps` | `exact`, `per-part` | Пропуск, GAP-04 |
| `numeric` | `exact`, `wider-tolerance` | — |
| `text` | `exact`, `text-parts` | Искомая часть |
| `data` | `exact`, для числа ещё `wider-tolerance`, для строки `text-parts` | Как у числа или строки |
| `code`, `web` | `exact`, `groups` | Группа |
| `open-work` | `criteria` | Критерий |

Сервер проверяет до записи версии:

- `per-part`: `pointsPerPart` не меньше 1, `maxPoints` = `pointsPerPart` × число частей. Если вариантов больше, чем показывают, каждый экземпляр содержит ровно `maxPoints / pointsPerPart` верных: максимум у всех экземпляров один, GEN-08.
- `wider-tolerance`: `widerPoints` от 1 и меньше `maxPoints`.
- `text-parts`: длина `partPoints` равна числу частей в ключе, сумма равна `maxPoints`.
- `groups`: `groupId` не повторяются, сумма `points` равна `maxPoints`, у каждой группы есть хотя бы один тест или правило в каждой реализации.
- `criteria`: сумма `Criterion.maxPoints` равна `maxPoints`.
- `groups` и `criteria`: `minPoints` не больше `maxPoints`. Успех не бывает пустым: задан хотя бы один обязательный критерий или группа либо `minPoints` больше 0, OPEN-21.
- Задание с `maxPoints` 0 берёт те же правила: `exact`, `groups` или `criteria` с нулевыми баллами. Успех у него есть, EX-09.

**Расчёт.** Критерий «не меньше 3 из 5 и выполнен обязательный пункт»: `minPoints: 3`, у обязательного критерия с пределом 1 — `requiredPoints: 1`. Работа на 4 балла без него — 4 из 5, успеха нет. Работа на 3 балла с ним — 3 из 5, успех есть. Код с группами «базовые» 1, «граничные» 1, «скорость» 2 и `minPoints: 4`: без скорости 2 из 4, успеха нет.

### GradingGroup

Группа тестов или правил с общим баллом. Ученик видит её до отправки.

```ts
interface GradingGroup {
  groupId: FormItemId // Идентификатор группы
  title: string // Название, например «Граничные случаи»
  points: Points // Балл за группу целиком
  requiredForSuccess: boolean // Без неё успеха нет
}
```

### ExerciseForm

Форма ответа по типу задания.

```ts
type ExerciseForm =
  | ChoiceForm
  | NumericForm
  | MatchingForm
  | SortingForm
  | TableForm
  | GapsForm
  | FormulaForm
  | TextForm
  | ParsonsForm
  | OpenWorkForm
  | CodeForm
  | SqlForm
  | DataForm
  | WebForm
```

### FormItem

Элемент формы: вариант, строка, столбец или блок.

```ts
interface FormItem {
  itemId: FormItemId // Идентификатор, CHOICE-11
  markdown: string // Содержание элемента
}
```

### ChoiceForm

Один или несколько вариантов.

```ts
interface ChoiceForm {
  kind: 'single-choice' | 'multiple-choice' // Тип формы
  options: FormItem[] // Варианты. В представлении — в порядке показа
  shuffled: boolean // Порядок перемешивается, CHOICE-10. false — порядок несёт смысл
  shownCount: number | null // Сколько вариантов показывать. null — все, CHOICE-16
}
```

### NumericForm

Число.

```ts
interface NumericForm {
  kind: 'numeric' // Тип формы
  valueKind: 'integer' | 'decimal' // Какое число нужно, NUM-04
  unit: string | null // Единицы измерения
  min: string | null // Нижняя граница, если она названа в условии, NUM-11
  max: string | null // Верхняя граница, если она названа в условии
}
```

### MatchingForm

Сопоставление. Списки равной длины, MATCH-01. Пустые места бывают только в одном из них, MATCH-10.

```ts
interface MatchingForm {
  kind: 'matching' // Тип формы
  left: MatchingItem[] // Неподвижный список
  right: MatchingItem[] // Правый список в начальном порядке, MATCH-06
}
```

### MatchingItem

Строка сопоставления.

```ts
interface MatchingItem {
  itemId: FormItemId // Идентификатор. Есть и у пустого места
  markdown: string | null // Содержание. null — пустое место «Без пары»
}
```

### SortingForm

Сортировка.

```ts
interface SortingForm {
  kind: 'sorting' // Тип формы
  items: FormItem[] // Элементы в начальном порядке, SORT-04
}
```

### TableForm

Таблица.

```ts
interface TableForm {
  kind: 'table' // Тип формы
  rows: FormItem[] // Строки
  columns: FormItem[] // Столбцы
  mode: 'one-per-row' | 'any' // Режим отметок, TABLE-02
  shuffled: boolean // Строки и столбцы переставляются, TABLE-11
}
```

### GapsForm

Пропуски.

```ts
interface GapsForm {
  kind: 'gaps' // Тип формы
  template: string // Текст, где место пропуска записано как {{itemId}}
  gaps: GapField[] // Пропуски по порядку
}
```

### GapField

Один пропуск, GAP-01.

```ts
interface GapField {
  itemId: FormItemId // Идентификатор пропуска
  kind: 'numeric' | 'text' | 'choice' // Способ ввода
  valueKind: 'integer' | 'decimal' | null // Какое число нужно, NUM-04, GAP-03. null у текста и списка
  options: FormItem[] // Варианты списка. У других видов пусто
}
```

### FormulaForm

Формула.

```ts
interface FormulaForm {
  kind: 'formula' // Тип формы
  variables: string[] // Разрешённые переменные, MATH-04
  functions: string[] // Разрешённые функции из закрытого списка, MATH-10
}
```

### TextForm

Текстовая задача, TEXT-01.

```ts
interface TextForm {
  kind: 'text' // Тип формы
}
```

### ParsonsForm

Задача Парсона.

```ts
interface ParsonsForm {
  kind: 'parsons' // Тип формы
  blocks: FormItem[] // Доступные блоки, PARS-01
  hasExtraBlocks: boolean // Есть лишние блоки, PARS-07
}
```

### OpenWorkForm

Открытая работа.

```ts
interface OpenWorkForm {
  kind: 'open-work' // Тип формы
  criteria: Criterion[] // Критерии, OPEN-02
  fileRules: FileAnswerRules | null // Требования к файлу. null — файл не принимается
}
```

### Criterion

Критерий открытой работы. Входит в версию задания, OPEN-31.

```ts
interface Criterion {
  criterionId: FormItemId // Идентификатор критерия
  title: string // Название
  description: string // Что должно быть в работе
  maxPoints: Points // Предел баллов за критерий
  requiredPoints: Points | null // Сколько баллов нужно для успеха. null — для успеха не обязателен
}
```

У критерия с положительным пределом `requiredPoints` — от 1 до `maxPoints`. У критерия с пределом 0 — 0 или `null`; выполнен ли он, говорит [оценка проверяющего](#criterionassessment).

### FileAnswerRules

Требования к файлу ответа, FILE-15, FILE-18. Заполняет их сервер, а не агент: при записи шага с `acceptsFile: true` он берёт действующие пределы плагина. Сами форматы и размер утверждены владельцем. При `acceptsFile: false` вместо них `null`. Пределы хранятся в версии задания, поэтому другие числа потом получат только новые версии, а правка оформления прежних не меняет.

```ts
interface FileAnswerRules {
  extensions: string[] // Допустимые расширения. Сейчас .txt, .md, .pdf
  maxBytes: number // Предел размера. Сейчас 10 485 760
}
```

### CodeForm

Программирование. Открытые тесты принадлежат версии проверки и в форму не входят, COURSE-78. Панель и агент получают их отдельно, как [OpenTest](#opentest).

```ts
interface CodeForm {
  kind: 'code' // Тип формы
  languages: CodeLanguage[] // Языки задания в порядке автора
}
```

### CodeLanguage

Реализация задания на одном языке, GENX-12.

```ts
interface CodeLanguage {
  languageProfileId: LanguageProfileId // Закреплённый профиль языка, LANG-03
  language: string // Язык, например python. По нему редактор выбирает подсветку, CODE-35
  version: string // Версия для показа
  solutionFileName: string // Имя файла решения для программы проверки, например two_fer.py
  starterCode: string // Начальный код
  timeLimitMs: number // Предел времени, LIMIT-02
  memoryLimitBytes: number // Предел памяти, LIMIT-02
  trialRunSupported: boolean // Доступен ли пробный запуск. В записи — отметка сервера: контрольное решение запустилось как программа. В getStep она соединена с trialRun профиля, который выполнит код
}
```

### OpenTest

Открытый тест действующей или названной версии проверки, CODE-19. Хранится в [проверке задания](server-only.md#codecheckimplementation), здесь — её открытая часть. Закрытых тестов в списке нет.

```ts
type OpenTest =
  | { kind: 'unit-test'; number: number; languageProfileId: LanguageProfileId; groupId: FormItemId | null; name: string; testCode: string }
  | { kind: 'output-comparison'; number: number; languageProfileId: LanguageProfileId; groupId: FormItemId | null; name: string; input: string; expected: string }
```

- `unit-test` — тест программы Exercism: код теста вместо ввода и ожидания, ENV-33.
- `output-comparison` — сравнение вывода вне контейнера, отдельный вид проверки. **Не утверждён, [вопрос 57](../../business-logic/owner-questions.md#вопрос-57).**
- `number` — номер в общем порядке тестов этого языка, целое от 1. Номера закрытых тестов в списке пропущены.
- `groupId` — группа из [GradingRule](#gradingrule). `null` при правиле `exact`.

### SqlForm

Запрос SQL, SQL-01. Данные примера лежат [в проверке](server-only.md#sqlkey): пробный запуск читает их на сервере, браузеру нужна только схема.

```ts
interface SqlForm {
  kind: 'sql' // Тип формы
  language: CodeLanguage // Отдельный профиль языка SQL, SQL-08
  tables: SqlTable[] // Схема таблиц
}
```

### SqlTable

Таблица схемы.

```ts
interface SqlTable {
  name: string // Имя таблицы
  columns: SqlColumn[] // Столбцы по порядку
}
```

### SqlColumn

Столбец таблицы.

```ts
interface SqlColumn {
  name: string // Имя столбца
  type: string // Тип столбца
}
```

### DataForm

Задача на данные, DATA-01.

```ts
interface DataForm {
  kind: 'data' // Тип формы
  datasetFileId: FileId // Набор данных версии задания, DATA-04
  answer: NumericForm | TextForm // Поле ответа, DATA-02
}
```

### WebForm

HTML и CSS, WEB-01.

```ts
interface WebForm {
  kind: 'web' // Тип формы
  starterHtml: string // Начальный HTML
  starterCss: string // Начальный CSS
}
```

## Ответы

### Answer

Ответ, который панель передаёт на проверку и который видно в попытке. Тексты здесь полные. В записи лежит [StoredAnswer](#storedanswer).

```ts
type Answer =
  | SimpleAnswer
  | OpenWorkAnswer
  | CodeAnswer
```

### DraftAnswer

Черновик. Отличается от снимка только у открытой работы и кода.

```ts
type DraftAnswer =
  | SimpleAnswer
  | OpenWorkDraft
  | CodeDraft
```

### SimpleAnswer

Ответ, одинаковый в черновике и отправке.

```ts
type SimpleAnswer =
  | ShortAnswer
  | SqlAnswer
  | WebAnswer
```

### ShortAnswer

Ответ без длинного текста: любая строка в нём не длиннее [предела короткого ответа](../conventions.md#технические-пределы). В записи отправки хранится как есть.

```ts
type ShortAnswer =
  | ChoiceAnswer
  | NumericAnswer
  | MatchingAnswer
  | SortingAnswer
  | TableAnswer
  | GapsAnswer
  | FormulaAnswer
  | TextAnswer
  | ParsonsAnswer
  | DataAnswer
```

### ChoiceAnswer

Выбор варианта.

```ts
interface ChoiceAnswer {
  kind: 'single-choice' | 'multiple-choice' // Тип ответа
  optionIds: FormItemId[] // Выбранные варианты. У одного варианта — не больше одного
}
```

### NumericAnswer

Число, как его ввёл ученик.

```ts
interface NumericAnswer {
  kind: 'numeric' // Тип ответа
  value: string // Строка, NUM-05. Числом её читает сервер в десятичном виде, NUM-09
}
```

### MatchingAnswer

Сопоставление.

```ts
interface MatchingAnswer {
  kind: 'matching' // Тип ответа
  rightItemIds: FormItemId[] // Правые элементы по строкам
}
```

### SortingAnswer

Сортировка.

```ts
interface SortingAnswer {
  kind: 'sorting' // Тип ответа
  itemIds: FormItemId[] // Элементы сверху вниз
}
```

### TableAnswer

Таблица.

```ts
interface TableAnswer {
  kind: 'table' // Тип ответа
  cells: TableCell[] // Отмеченные ячейки
}
```

### TableCell

Ячейка таблицы.

```ts
interface TableCell {
  rowId: FormItemId // Строка
  columnId: FormItemId // Столбец
}
```

### GapsAnswer

Пропуски.

```ts
interface GapsAnswer {
  kind: 'gaps' // Тип ответа
  values: GapValue[] // Значения пропусков
}
```

### GapValue

Значение пропуска.

```ts
interface GapValue {
  itemId: FormItemId // Пропуск
  value: string // Введённая строка или идентификатор варианта
}
```

### FormulaAnswer

Формула.

```ts
interface FormulaAnswer {
  kind: 'formula' // Тип ответа
  expression: string // Запись одной строкой
}
```

### TextAnswer

Строка.

```ts
interface TextAnswer {
  kind: 'text' // Тип ответа
  value: string // Введённая строка
}
```

### ParsonsAnswer

Задача Парсона.

```ts
interface ParsonsAnswer {
  kind: 'parsons' // Тип ответа
  placed: ParsonsPlacement[] // Блоки по порядку
}
```

### ParsonsPlacement

Место блока.

```ts
interface ParsonsPlacement {
  itemId: FormItemId // Блок
  indent: number // Уровень вложенности от 0, PARS-06
}
```

### SqlAnswer

Запрос.

```ts
interface SqlAnswer {
  kind: 'sql' // Тип ответа
  query: string // Текст запроса
}
```

### DataAnswer

Ответ задачи на данные.

```ts
interface DataAnswer {
  kind: 'data' // Тип ответа
  value: string // Число или строка по форме
}
```

### WebAnswer

HTML и CSS.

```ts
interface WebAnswer {
  kind: 'web' // Тип ответа
  html: string // HTML
  css: string // CSS
}
```

### OpenWorkAnswer

Открытая работа: текст или файл, FILE-01.

```ts
type OpenWorkAnswer =
  | { kind: 'open-work'; mode: 'text'; text: string }
  | { kind: 'open-work'; mode: 'file'; attachmentId: AttachmentId }
```

### OpenWorkDraft

Черновик открытой работы. Выбор файла не стирает текст, FILE-06.

```ts
interface OpenWorkDraft {
  kind: 'open-work' // Тип ответа
  mode: 'text' | 'file' // Что будет отправлено
  text: string // Текст, может быть пустым
  attachmentId: AttachmentId | null // Прикреплённый файл. Панель сохраняет его до передачи, поэтому сервер может ещё не знать этот идентификатор
}
```

### CodeAnswer

Код одного языка.

```ts
interface CodeAnswer {
  kind: 'code' // Тип ответа
  languageProfileId: LanguageProfileId // Профиль языка
  code: string // Снимок кода
}
```

### CodeDraft

Черновик кода. Код хранится отдельно для каждого языка, CODE-10.

```ts
interface CodeDraft {
  kind: 'code' // Тип ответа
  selectedLanguageProfileId: LanguageProfileId // Выбранный язык
  sources: CodeSource[] // Код по языкам
  stdin: string // Пример ввода, CODE-24
}
```

### CodeSource

Код одного языка.

```ts
interface CodeSource {
  languageProfileId: LanguageProfileId // Профиль языка
  code: string // Код
}
```

### StoredAnswer

Снимок ответа в записи отправки. Отличается от [Answer](#answer) только видом длинных текстов.

```ts
type StoredAnswer =
  | ShortAnswer
  | { kind: 'sql'; query: StoredText }
  | { kind: 'web'; html: StoredText; css: StoredText }
  | { kind: 'open-work'; mode: 'text'; text: StoredText }
  | { kind: 'open-work'; mode: 'file'; attachmentId: AttachmentId }
  | { kind: 'code'; languageProfileId: LanguageProfileId; code: StoredText }
```

## Результат проверки

### CheckResult

Результат проверки, как его видят панель и агент. Баллы и успех считает сервер по [GradingRule](#gradingrule), OPEN-14. В записи лежит [StoredCheckResult](#storedcheckresult).

```ts
interface CheckResult {
  points: Points // Баллы от 0 до максимума
  success: boolean // Выполнен ли критерий успеха
  checkVersion: number // Версия проверки, по которой поставлен, EX-37
  message: string // Результат словами на языке курса. Верного ответа и отклонения в нём нет, EX-19. Лишний выбор назван здесь: «есть лишний вариант», без указания какой, CHOICE-17
  comment: string | null // Подошедшие пояснения к ошибкам, затем комментарий к верному или неверному ответу, EX-44, CHOICE-13
  assessedBy: 'formal' | 'agent' // Точная проверка или оценка агента по критериям, OPEN-36
  correctParts: PartsCount | null // Число верных частей без их мест, EX-20. null при правилах exact, wider-tolerance и criteria. У пропусков есть при любом правиле, GAP-06
  wrongGapIds: FormItemId[] | null // Пропуски с ошибками, если задание разрешает показ, GAP-06
  criteria: CriterionResult[] // Баллы и объяснения по критериям. Пусто у остальных типов
  code: CodeCheckResult | null // Итоги проверки кода и SQL
}
```

### PartsCount

Верные части.

```ts
interface PartsCount {
  correct: number // Сколько частей верно
  total: number // Сколько частей всего
}
```

### CriterionResult

Результат по критерию, OPEN-13.

```ts
interface CriterionResult {
  criterionId: FormItemId // Критерий
  points: Points // Баллы
  met: boolean // Выполнен ли критерий
  explanation: string // Объяснение
}
```

### CriterionAssessment

Оценка одного критерия, которую дают проверяющая модель и агент при пересмотре. Ответ без одного из критериев, с лишним критерием или с баллом вне пределов — сбой `reviewer-invalid-result` или `result-out-of-range`, OPEN-15.

```ts
interface CriterionAssessment {
  criterionId: FormItemId // Критерий
  points: Points // Баллы от 0 до предела критерия
  met: boolean | null // Выполнен ли критерий с пределом 0. null у критерия с положительным пределом
  explanation: string // Объяснение
}
```

`CriterionResult.met` считает сервер: у критерия с положительным пределом — `points` не меньше `requiredPoints`, а если `requiredPoints` равно `null`, не меньше предела. У критерия с пределом 0 берётся `met` оценки, и его отсутствие — `reviewer-invalid-result`. Текст объяснения на расчёт не влияет.

### CodeCheckResult

Итоги проверки кода или SQL после отбора по CODE-29.

```ts
interface CodeCheckResult {
  outcome: CodeOutcome // Вид исхода
  compileMessage: string | null // Строки об ошибке в файле ученика, ограниченной длины. null — ошибки нет или она названа только в файле теста
  tests: TestResult[] // Итоги тестов по номерам. Пусто у SQL и когда ни один тест не выполнен
  outputTruncated: boolean // Вывод обрезан
}
```

Ошибка SQL, которая возникла на закрытых данных, даёт только `outcome: 'runtime-error'` без текста, SQL-07.

### TestResult

Итог теста. У закрытого теста других полей нет, CODE-20.

```ts
type TestResult =
  | { visibility: 'hidden'; number: number; passed: boolean; failure: TestFailureKind | null }
  | { visibility: 'open'; number: number; passed: boolean; failure: TestFailureKind | null; test: OpenTest; message: string | null; output: string | null }
```

- `test` — сам тест, взятый по `checkVersion` результата: старая попытка показывает тот текст теста, по которому она оценена.
- `message` и `output` — только отобранные данные по [правилу вывода открытых тестов](../exercises.md#исход-запуска-и-результат); если содержимое нельзя показать по этому правилу, поле равно `null`. При сравнении вывода `output` — полученный ответ, а `message` — ошибка выполнения, с теми же ограничениями показа.

### StoredCheckResult

Результат в записи отправки. Неизменен. Поля и смысл — как у [CheckResult](#checkresult).

```ts
interface StoredCheckResult {
  points: Points
  success: boolean
  checkVersion: number
  message: string
  comment: string | null
  assessedBy: 'formal' | 'agent'
  correctParts: PartsCount | null
  wrongGapIds: FormItemId[] | null
  criteria: StoredCriterionResult[]
  code: StoredCodeCheckResult | null
}
```

### StoredCriterionResult

Результат по критерию в записи.

```ts
interface StoredCriterionResult {
  criterionId: FormItemId // Критерий
  points: Points // Баллы
  met: boolean // Выполнен ли критерий
  explanation: StoredText // Объяснение
}
```

### StoredCodeCheckResult

Итоги проверки кода в записи.

```ts
interface StoredCodeCheckResult {
  outcome: CodeOutcome // Вид исхода
  compileMessage: StoredText | null // Ошибка в файлах ученика после отбора
  tests: StoredTestResult[] // Итоги тестов по номерам
  openTestOutputs: StoredText | null // Сообщения и вывод всех открытых тестов: JSON-массив OpenTestOutput. null — открытых тестов нет
  outputTruncated: boolean // Вывод обрезан
}
```

### StoredTestResult

Итог теста в записи. Код теста, ввод и ожидание не копируются: они лежат в проверке с номером `checkVersion`.

```ts
interface StoredTestResult {
  visibility: 'open' | 'hidden' // Открытый или закрытый
  number: number // Номер теста
  passed: boolean // Пройден ли
  failure: TestFailureKind | null // Вид ошибки. null у пройденного
}
```

### OpenTestOutput

Сообщение и вывод одного открытого теста внутри `openTestOutputs`. До записи применяется то же [правило вывода открытых тестов](../exercises.md#исход-запуска-и-результат), что и для `TestResult`: отброшенные данные в эту запись не попадают. Один текст на всю отправку, а не файл на каждый тест. Представление соединяет его с тестом по `number`. Для закрытых тестов таких данных в записи нет.

```ts
interface OpenTestOutput {
  number: number // Номер теста
  message: string | null // Отобранное сообщение без путей сервера или null
  output: string | null // Разрешённый к показу вывод или null
}
```

## Записи

### DraftRecord

Черновик ответа к одной версии задания, POS-17.

```ts
interface DraftRecord {
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  answer: DraftAnswer
  variantId: VariantId | null
  revision: number
  resetFromRevision: number | null
  updatedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | панель | Курс |
| `stepId` | `StepId` | да | хранится | неизменно | панель | Шаг |
| `stepVersion` | `number` | да | хранится | неизменно | панель | Версия задания |
| `answer` | `DraftAnswer` | да | хранится | меняется | панель, агент | Текущий ввод. Агент читает только по просьбе ученика, вопрос 4 |
| `variantId` | `VariantId \| null` | да или `null` | хранится | меняется | панель | Экземпляр условия |
| `revision` | `number` | да | хранится | меняется | панель | Растёт на 1 при записи. Замечает чужую правку, POS-22. Пока черновика нет, номер считается равным 0 |
| `resetFromRevision` | `number \| null` | да или `null` | хранится | меняется | только сервер | С каким номером просили «Начать сначала». По нему узнаётся повтор того же запроса, у кода — вместе с начальным кодом названного языка. Обычное сохранение ставит `null` |
| `updatedAt` | `Timestamp` | да | хранится | меняется | панель, агент | Время записи |

### ConditionVariantRecord

Экземпляр условия: числа и порядок показа, GEN-02, CHOICE-15. Действует экземпляр черновика этой версии, а без черновика — последний созданный. Только действующий задаёт порядок перемешанных списков в представлениях.

```ts
interface ConditionVariantRecord {
  variantId: VariantId
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  values: VariantValue[]
  orders: ShownOrder[]
  createdAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `variantId` | `VariantId` | да | хранится | неизменно | панель | Идентификатор |
| `courseId` | `CourseId` | да | хранится | неизменно | панель | Курс |
| `stepId` | `StepId` | да | хранится | неизменно | панель | Шаг |
| `stepVersion` | `number` | да | хранится | неизменно | панель | Версия задания |
| `values` | `VariantValue[]` | да | хранится | неизменно | панель, агент | Числа условия. Пусто, если чисел нет |
| `orders` | `ShownOrder[]` | да | хранится | неизменно | панель, агент | Показанные элементы каждого перемешанного списка по порядку |
| `createdAt` | `Timestamp` | да | хранится | неизменно | только сервер | Когда выдан |

| Задание | Что в экземпляре | Новый экземпляр по «Начать сначала» |
| --- | --- | --- |
| Со случайными числами | `values` | да, а также при новой попытке после успеха, GEN-04 |
| Варианты, если `shuffled` или задан `shownCount` | `options` | да, CHOICE-15 |
| Таблица с `shuffled` | `rows`, `columns` | да, TABLE-11 |
| Сопоставление | `right` | нет, восстановлен начальный порядок, EX-42, MATCH-06 |
| Сортировка | `items` | нет, EX-42, SORT-04 |
| Парсон | `blocks` | нет |
| Пропуск со списком | `options` с `gapId` | нет, если в задании нет случайных чисел |

- Первый экземпляр сервер создаёт при первом чтении этой версии задания, панелью или агентом. У задания без строки в этой таблице `variantId` везде `null`.
- Порядок случаен и не зависит от порядка автора и ключа. У сопоставления и сортировки он не совпадает ни с одним верным, с учётом элементов одинакового содержания.
- Порядок с `shuffled: false` несёт смысл и показан как у автора, CHOICE-10.

### ShownOrder

Порядок одного списка.

```ts
interface ShownOrder {
  list: 'options' | 'rows' | 'columns' | 'right' | 'items' | 'blocks' // Какой список формы
  gapId: FormItemId | null // Пропуск, которому принадлежат варианты. null у остальных
  itemIds: FormItemId[] // Показанные элементы сверху вниз. Непоказанных вариантов здесь нет, CHOICE-16
}
```

### VariantValue

Значение случайного условия.

```ts
interface VariantValue {
  name: string // Имя в условии
  value: string // Значение десятичной строкой
}
```

В тексте автора место значения записано как `@{имя}`, [замена](server-only.md#variantparameter). Представления приходят уже с числом.

### SubmissionRecord

Отправка. С результатом она становится попыткой, ATT-01.

```ts
interface SubmissionRecord {
  submissionId: SubmissionId
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  presentationRevision: number
  acceptedCheckVersion: number
  variantId: VariantId | null
  answer: StoredAnswer
  acceptedOrder: number
  acceptedAt: Timestamp
  state: SubmissionState
  failureReason: CheckFailureReason | null
  runLanguageProfileId: LanguageProfileId | null
  runnerCheckId: string | null
  checkRound: number
  reviewedBy: ReviewedBy | null
  attemptNumber: number | null
  result: StoredCheckResult | null
  gradedAt: Timestamp | null
  regrades: Regrade[]
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `submissionId` | `SubmissionId` | да | хранится | неизменно | панель, агент | Создаёт панель до передачи, EX-29 |
| `courseId` | `CourseId` | да | хранится | неизменно | панель, агент | Курс |
| `stepId` | `StepId` | да | хранится | неизменно | панель, агент | Шаг |
| `stepVersion` | `number` | да | хранится | неизменно | панель, агент | Версия задания |
| `presentationRevision` | `number` | да | хранится | неизменно | панель, агент | Какое оформление видел ученик |
| `acceptedCheckVersion` | `number` | да | хранится | неизменно | панель, агент | Версия проверки при приёме |
| `variantId` | `VariantId \| null` | да или `null` | хранится | неизменно | панель, агент | Экземпляр условия |
| `answer` | `StoredAnswer` | да | хранится | неизменно | панель, агент | Снимок ответа, EX-16 |
| `acceptedOrder` | `number` | да | хранится | неизменно | только сервер | Порядок приёма в курсе, ATT-25 |
| `acceptedAt` | `Timestamp` | да | хранится | неизменно | панель, агент | Когда принята |
| `state` | `SubmissionState` | да | хранится | меняется | панель, агент | Состояние |
| `failureReason` | `CheckFailureReason \| null` | да или `null` | хранится | меняется | панель, агент | Причина сбоя |
| `runLanguageProfileId` | `LanguageProfileId \| null` | да или `null` | хранится | неизменно | панель, агент | Профиль, которым код проверяют на деле, CODE-04, LANG-12. Может быть новее закреплённого, см. [выбор профиля](#languageprofilerecord). `null`, если среда не нужна |
| `runnerCheckId` | `string \| null` | да или `null` | хранится | неизменно | только сервер | Проверка на сервере выполнения. Создаётся при приёме, до запуска контейнера, поэтому после перезапуска готовый отчёт и оставшийся контейнер находятся по нему. `null`, если среда не нужна |
| `checkRound` | `number` | да | хранится | меняется | панель | Какая по счёту проверка этого снимка, от 1. «Повторить проверку» прибавляет 1. Результат прежней по счёту отбрасывается, OPEN-28 |
| `reviewedBy` | `ReviewedBy \| null` | да или `null` | хранится | меняется | панель, агент | Поставщик и модель, которые проверяют или проверили работу, OPEN-38. Пишется, когда проверка начинается, до передачи. Повтор проверки заменяет значение |
| `attemptNumber` | `number \| null` | да или `null` | хранится | пишется один раз | панель, агент | Появляется вместе с результатом, ATT-22 |
| `result` | `StoredCheckResult \| null` | да или `null` | хранится | пишется один раз | панель, агент | Исходный результат |
| `gradedAt` | `Timestamp \| null` | да или `null` | хранится | пишется один раз | панель, агент | Когда получен результат |
| `regrades` | `Regrade[]` | да | хранится | только дополняется | панель, агент | Пересмотры, REGR-13 |

Отправка принята одной записью со всеми неизменными полями. Результат, `attemptNumber`, `gradedAt` и `state: 'graded'` тоже появляются одной записью. Сервер проверяет до каждой записи:

- `attemptNumber`, `result` и `gradedAt` заданы ровно при `graded`; `failureReason` — ровно при `failed`; `regrades` не пуст только при `graded`.
- `stopped` бывает только у кода и SQL, CODE-26. `runLanguageProfileId` и `runnerCheckId` заданы ровно у них, `reviewedBy` — только у открытой работы.
- `answer.kind` равен `form.kind` задания, `variantId` принадлежит той же `stepVersion`, GEN-09.
- В одной версии задания не больше одной читаемой отправки в `accepted` или `checking`, ATT-17, ATT-26.
- `result.points` не больше `maxPoints`. У открытой работы сумма `criteria.points` равна `points`, и каждый критерий есть ровно один раз.

**Закрыта более новой.** Отдельного поля нет. Отправка закрыта, если у того же шага и той же `stepVersion` есть отправка с большим `acceptedOrder`, ATT-23. Отказ записи отправки не создаёт и потому прежнюю не закрывает.

### Regrade

Пересмотр попытки. Действует, если изменение с этим `changeNumber` в силе, REGR-21, и называет эту отправку в `CourseChangeRecord.regradedSubmissionIds`. Одного номера мало: пересмотр прерванного изменения остаётся у отправки, которая не читалась при старте, а номер получает следующее изменение. Действующий результат — последний такой пересмотр, без него — `result`.

```ts
interface Regrade {
  changeNumber: ChangeNumber // С какого изменения действует
  result: StoredCheckResult // Новый результат
  reason: string // Причина
  confirmationId: ConfirmationId // Подтверждение ученика
  createdAt: Timestamp // Время
}
```

### ClosedSubmissionRecord

Идентификатор, который не стал отправкой, EX-33. Пишется при каждом отказе, до ответа панели. Ответа ученика в записи нет.

```ts
interface ClosedSubmissionRecord {
  submissionId: SubmissionId
  courseId: CourseId
  stepId: StepId
  rejection: SubmissionRejection
  closedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `submissionId` | `SubmissionId` | да | хранится | неизменно | панель | Закрытый идентификатор |
| `courseId` | `CourseId` | да | хранится | неизменно | панель | Курс |
| `stepId` | `StepId` | да | хранится | неизменно | панель | Шаг |
| `rejection` | `SubmissionRejection` | да | хранится | неизменно | панель | Прежний отказ целиком: повтор и `resolveSubmission` возвращают его без новой проверки. Текста ответа в нём нет |
| `closedAt` | `Timestamp` | да | хранится | неизменно | только сервер | Когда закрыт |

### AttachmentRecord

Прикреплённый файл ответа, FILE-03.

```ts
interface AttachmentRecord {
  attachmentId: AttachmentId
  courseId: CourseId
  stepId: StepId
  stepVersion: number
  fileName: string
  byteSize: number
  mediaType: string
  state: 'uploading' | 'ready' | 'error'
  errorReason: string | null
  fileId: FileId | null
  updatedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `attachmentId` | `AttachmentId` | да | хранится | неизменно | панель | Создаёт панель до передачи |
| `courseId` | `CourseId` | да | хранится | неизменно | панель | Курс |
| `stepId` | `StepId` | да | хранится | неизменно | панель | Шаг |
| `stepVersion` | `number` | да | хранится | неизменно | панель | Версия задания |
| `fileName` | `string` | да | хранится | неизменно | панель, агент | Имя файла |
| `byteSize` | `number` | да | хранится | неизменно | панель, агент | Размер |
| `mediaType` | `string` | да | хранится | неизменно | панель, агент | Формат |
| `state` | `'uploading' \| 'ready' \| 'error'` | да | хранится | меняется | панель | Состояние. `unavailable` из `AttachmentState` вычисляется при чтении: копия была, но пропала или изменена |
| `errorReason` | `string \| null` | да или `null` | хранится | меняется | панель | Причина ошибки словами |
| `fileId` | `FileId \| null` | да или `null` | хранится | пишется один раз | панель, агент | Сохранённая копия |
| `updatedAt` | `Timestamp` | да | хранится | меняется | только сервер | Последнее изменение |

**Файл отправлен**, если его `attachmentId` назван в ответе хотя бы одной принятой отправки. Одну копию могут называть несколько отправок: после сбоя ученик отправляет её снова, EX-36. После результата тот же файл не принимается, OPEN-30. Такую копию нельзя удалить или заменить, FILE-13. Другой файл в черновике получает новый `attachmentId`.

## Панель

### ExerciseView

Задание для ученика. Собирается из ExerciseSpec и следа обучения.

```ts
interface ExerciseView {
  spec: ExerciseSpec // Открытая часть задания
  checkVersion: number // Действующая версия проверки
  openTests: OpenTest[] // = Открытые тесты действующей версии проверки, CODE-19. Пусто у остальных типов
  dataset: FileLink | null // Файл задачи на данные
  variant: VariantView | null // Экземпляр условия. Форма в spec уже собрана по нему
  countingRule: CountingRule // Какой результат учитывается, EX-03
  budget: AttemptBudget // = Попытки, EX-04
  effective: EffectiveResult // = Учтённый результат
  warnBeforeSubmit: boolean // = Нужно предупреждение до отправки, RULE-12, RULE-13
  draft: DraftSlot // Черновик этой версии
  previousAnswer: PreviousAnswer | null // Ответ прежней версии. Сам не подставляется, EX-41, вопрос 38
  lastSubmission: SubmissionView | null // Последняя читаемая отправка к этой версии, EX-40
  unreadableCount: number // = Сколько отправок шага не читается, как в AttemptPage
  practice: PracticeAvailability | null // = Доступность запуска. null, если среда не нужна
  review: ReviewRecipient | null // = Кто получит открытую работу. null у остальных типов
}
```

### VariantView

Экземпляр условия.

```ts
interface VariantView {
  variantId: VariantId // Идентификатор
  values: VariantValue[] // Числа для подстановки в условие
}
```

### AttemptBudget

Счёт попыток в пределах версии задания, ATT-18, ATT-27.

```ts
interface AttemptBudget {
  limit: number | null // Лимит. null — без ограничений
  used: number // = Израсходовано
  reserved: number // = Занято отправкой, которая проверяется
  remaining: number | null // = Осталось. null — без ограничений
}
```

### EffectiveResult

Учтённый результат по правилу курса, SCORE-20–SCORE-24.

```ts
interface EffectiveResult {
  points: Points // = Учтённый балл, 0 без попыток
  maxPoints: Points // Максимум
  completed: boolean // = Шаг завершён
  bestAttemptNumber: number | null // = Лучшая попытка
  lastAttemptNumber: number | null // = Последняя попытка
  lastPoints: Points | null // = Балл последней попытки
  completedByAttemptNumber: number | null // = Какая попытка завершила шаг, SCORE-24. null — шаг не завершён
}
```

### DraftSlot

Черновик или причина, почему его нет. `failed` — запись или файл черновика не читается: шаг открыт, форма пустая. Прежнее значение [откладывается](persistence.md#запись-поверх-нечитаемой), а не стирается.

```ts
type DraftSlot =
  | { state: 'none' }
  | { state: 'loaded'; draft: DraftView }
  | { state: 'failed' }
```

### DraftView

Черновик.

```ts
interface DraftView {
  stepVersion: number // Версия задания
  answer: DraftAnswer // Ввод
  variantId: VariantId | null // Экземпляр условия
  revision: number // Номер записи. Панель возвращает его при сохранении
  updatedAt: Timestamp // Когда сохранён
}
```

### PreviousAnswer

Ответ к прежней версии задания. Форма и числа — той версии, поэтому ответ можно показать и скопировать, EX-41.

```ts
interface PreviousAnswer {
  stepVersion: number // Версия, для которой он введён
  shownForm: ExerciseForm // = Форма прежней версии, какой её видел ученик
  variant: VariantView | null // Экземпляр условия прежней версии
  answer: DraftAnswer // Ответ. Его можно скопировать
  updatedAt: Timestamp // Когда сохранён
}
```

### PracticeAvailability

Доступность запуска и отправки кода, UNAV-01, UNAV-09.

```ts
interface PracticeAvailability {
  available: boolean // = Можно ли запускать и отправлять
  reason: PracticeUnavailableReason | null // = Причина
  languageProfileIds: LanguageProfileId[] // = Языки, доступные сейчас, CODE-13
}
```

### ReviewRecipient

Кто получит открытую работу, OPEN-33.

```ts
interface ReviewRecipient {
  providerId: string | null // = Идентификатор поставщика модели в DSH. По нему сервер ищет согласие. null — определить нельзя
  provider: string | null // = Его название для показа
  model: string | null // = Модель, выбранная в DSH по умолчанию сейчас. До начала проверки может смениться, OPEN-32
  consentGiven: boolean // = Согласие этому поставщику уже дано
}
```

### ReviewedBy

Кто проверил открытую работу, OPEN-32, OPEN-38. Каждую проверяет та модель, которая в этот момент выбрана в DSH по умолчанию, поэтому у двух попыток одного задания модели бывают разные.

```ts
interface ReviewedBy {
  providerId: string // Идентификатор поставщика в DSH
  provider: string // Его название на момент проверки
  model: string // Модель
}
```

### SubmissionView

Известный серверу исход отправки. Один вид у отправки, проверки состояния, повтора и остановки.

```ts
interface SubmissionView {
  submissionId: SubmissionId // Идентификатор
  stepId: StepId // Шаг
  status: SubmissionStatus // Исход
  rejection: SubmissionRejection | null // Почему не принята. Есть только при rejected
  stepVersion: number | null // Версия задания. null при rejected
  acceptedAt: Timestamp | null // Когда принята
  answer: AnswerView | null // Проверяемый снимок
  failureReason: CheckFailureReason | null // Причина сбоя
  checkRound: number | null // Какая по счёту проверка этого снимка. Её панель называет в «Повторить проверку». null при rejected
  canRetryCheck: boolean // = Доступен повтор того же снимка: открытая работа со сбоем, не закрытая более новой, ATT-23, ATT-24
  reviewedBy: ReviewedBy | null // Кто проверяет или проверил открытую работу, OPEN-38. null у остальных типов, при rejected и до начала проверки
  attempt: AttemptView | null // = Попытка, если есть результат
  effective: EffectiveResult | null // = Учтённый результат после отправки. null при rejected: панель оставляет прежние показатели, EX-45
  budget: AttemptBudget | null // = Попытки после отправки. null при rejected
  warnBeforeSubmit: boolean | null // = Нужно ли предупреждение до следующей отправки, как в ExerciseView. null при rejected: действует прежнее
  metrics: CourseMetrics | null // = Показатели курса. Есть при graded
}
```

### SubmissionRejection

Отказ при приёме. Попытка не расходуется.

```ts
interface SubmissionRejection {
  reason: SubmissionRejectionReason // Причина
  issues: ValidationIssue[] // = Ошибки заполнения и формата
  currentStepVersion: number | null // = Действующая версия задания
  activeSubmissionId: SubmissionId | null // = Отправка, которая уже проверяется
  practiceReason: PracticeUnavailableReason | null // = Причина недоступности практики
}
```

### AnswerView

Снимок ответа для показа.

```ts
interface AnswerView {
  answer: Answer | null // Ответ с полными текстами. null — его файл потерян, COURSE-45
  runLanguageProfileId: LanguageProfileId | null // Профиль языка, которым проверяли. null, если среда не нужна
  file: FileLink | null // Файл ответа. null — его нет или копия потеряна
  variant: VariantView | null // Экземпляр условия
  shownForm: ExerciseForm | null // = Форма, какой её видел ученик. null, если она такая же, как у открытого шага, CHOICE-15
}
```

### AttemptView

Попытка в истории, HIST-02, HIST-07.

```ts
interface AttemptView {
  attemptNumber: number // Номер в версии задания
  submissionId: SubmissionId // Отправка
  stepVersion: number // Версия задания
  presentationRevision: number // Правка оформления
  answer: AnswerView // Ответ
  submittedAt: Timestamp // Когда отправлена
  gradedAt: Timestamp // Когда оценена
  maxPoints: Points // Максимум версии
  result: CheckResult // = Действующий результат
  verdict: Verdict // = Итог действующего результата
  reviewedBy: ReviewedBy | null // Кто поставил исходный результат открытой работы. Видно рядом с ним и в истории, OPEN-38. null у остальных типов
  originalResult: CheckResult | null // Исходный результат, если попытка пересмотрена
  regrades: RegradeView[] // Вступившие в силу пересмотры по порядку, REGR-13. Последний равен result
  isBest: boolean // = Лучшая, SCORE-21
  isLast: boolean // = Последняя
  isCurrentVersion: boolean // = false — «прежняя версия, не учитывается», HIST-06
  contentLost: boolean // = Файл ответа или отзыва потерян, COURSE-45. Баллы и итог прежние, панель называет потерю
}
```

### RegradeView

Один пересмотр в истории, REGR-08. Причина стоит рядом со своим результатом.

```ts
interface RegradeView {
  result: CheckResult // Результат пересмотра
  reason: string // Причина
  createdAt: Timestamp // Когда сделан
}
```

### CheckCorrectionResult

Ответ [`learn_regrade_propose:check`](../exercises.md#learn_regrade_proposecheck). Заполнено ровно одно поле.

```ts
interface CheckCorrectionResult {
  proposal: ProposalView | null // Предложение готово сразу: попыток с кодом и SQL у этой версии нет
  operation: OperationView | null // Попытки запускаются заново, предложение появится в конце операции
}
```

### AttemptPage

Порция истории, HIST-04–HIST-06. Сначала действующая версия, затем прежние, внутри — от новых к старым. Ответы и вывод приходят целиком, поэтому порция бывает короче `limit`: сервер заканчивает её, когда набралось 1 МиБ, но не раньше первой попытки (предложение). Конец истории — только `nextBefore: null`.

```ts
interface AttemptPage {
  items: AttemptView[] // = Попытки
  total: number // = Всего читаемых попыток шага
  unreadableCount: number // = Сколько попыток шага не читается. В баллы и в лимит они не входят
  nextBefore: AttemptCursor | null // = С чего продолжить. null — больше нет
  budget: AttemptBudget // = Попытки действующей версии
  effective: EffectiveResult // = Учтённый результат
}
```

### AttemptCursor

Место в истории. Порция начинается сразу после него.

```ts
interface AttemptCursor {
  stepVersion: number // Версия задания
  attemptNumber: number // Номер попытки
}
```

### AttachmentView

Прикреплённый файл.

```ts
interface AttachmentView {
  attachmentId: AttachmentId // Идентификатор
  fileName: string // Имя
  byteSize: number // Размер
  mediaType: string // Формат
  state: AttachmentState // = Состояние вместе с доступностью копии
  errorReason: string | null // Причина ошибки
  file: FileLink | null // Копия, если она готова
}
```

### TrialRunView

Пробный запуск. Живёт в памяти сервера, после перезапуска DSH не восстанавливается.

```ts
interface TrialRunView {
  runId: TrialRunId // Создаёт панель до запуска
  stepId: StepId // Шаг
  languageProfileId: LanguageProfileId // Язык
  state: TrialRunState // Состояние
  output: string // Вывод как текст, CODE-18
  error: string | null // Ошибка компиляции или выполнения без путей сервера
  outputTruncated: boolean // Вывод обрезан
  table: SqlResultTable | null // Таблица выполнения SQL на примере
}
```

### SqlResultTable

Результат запроса.

```ts
interface SqlResultTable {
  columns: string[] // Столбцы. Есть и у таблицы без строк. Повторное название приходит как id:1
  rows: (SqlValue | null)[][] // Строки. null — значение NULL, а не пустая строка
  truncated: boolean // Показаны не все строки
}
```

### SqlValue

Значение ячейки вместе с классом хранения SQLite: без него не отличить число `14.0` от строки `'14.0'`, а SQL-10 сравнивает их по-разному.

```ts
interface SqlValue {
  type: 'integer' | 'real' | 'text' | 'blob' // Класс хранения этого значения. В одном столбце бывают разные
  value: string // Запись значения: 14; 14.0, 1.0e+300, Inf; сам текст без кавычек; байты цифрами 00ff
}
```

Ученик различает их без цвета: число показано как есть, `NULL` — отдельной меткой «NULL», пустая строка — как `''`, двоичное значение — как `x'00ff'`. Текст показан без кавычек, а если он читается как число или совпадает с `NULL` — в кавычках: `'14.0'`. Показ — предложение.

## Среда выполнения

### PracticeChoiceRecord

Выбор практики с движком. Пока записи нет, выбор — `unanswered`. Запись с `unanswered` значит, что вопрос уже задан, а ответа нет, ONB-63.

```ts
interface PracticeChoiceRecord {
  choice: PracticeChoice
  updatedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `choice` | `PracticeChoice` | да | хранится | меняется | панель, агент | Выбор ученика, ENV-04 |
| `updatedAt` | `Timestamp` | да | хранится | меняется | агент | Когда выбран |

### ExecutionEnvironmentRecord

Последняя проверенная готовность среды. Перед запуском проверяется заново, MOD-12.

```ts
interface ExecutionEnvironmentRecord {
  state: EnvironmentState
  reason: string | null
  pendingChange: EnvironmentChange | null
  completedParts: string[]
  serverVersion: string | null
  limitsVerifiedAt: Timestamp | null
  checkedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `state` | `EnvironmentState` | да | хранится | меняется | агент | Состояние среды |
| `reason` | `string \| null` | да или `null` | хранится | меняется | агент | Причина словами |
| `pendingChange` | `EnvironmentChange \| null` | да или `null` | хранится | меняется | агент | Незавершённая установка, обновление или удаление |
| `completedParts` | `string[]` | да | хранится | меняется | агент | Что уже поставлено, ENV-12 |
| `serverVersion` | `string \| null` | да или `null` | хранится | меняется | только сервер | Версия сервера выполнения |
| `limitsVerifiedAt` | `Timestamp \| null` | да или `null` | хранится | меняется | агент | Когда на этом компьютере подтверждены ограничения окружения, LIMIT-15. `null` — среда не готова |
| `checkedAt` | `Timestamp` | да | хранится | меняется | агент | Последняя проверка |

### EnvironmentChange

Изменение среды. Одновременно идёт одно, ENV-24.

```ts
type EnvironmentChange =
  | { kind: 'install'; languages: string[] }
  | { kind: 'restore' }
  | { kind: 'update' }
  | { kind: 'remove' }
  | { kind: 'add-language'; language: string }
  | { kind: 'update-language'; languageProfileId: LanguageProfileId }
  | { kind: 'remove-language'; languageProfileId: LanguageProfileId }
```

### LanguageProfileRecord

Профиль языка закреплённой версии, LANG-03.

```ts
interface LanguageProfileRecord {
  languageProfileId: LanguageProfileId
  language: string
  version: string
  replaces: LanguageProfileId[]
  state: LanguageProfileState
  reason: string | null
  capabilities: LanguageCapabilities
  limits: LanguageLimits
  imageDigest: string
  architecture: string
  emulated: boolean
  verifiedAt: Timestamp | null
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `languageProfileId` | `LanguageProfileId` | да | хранится | неизменно | панель, агент | Идентификатор версии профиля |
| `language` | `string` | да | хранится | неизменно | панель, агент | Язык |
| `version` | `string` | да | хранится | неизменно | панель, агент | Версия для показа |
| `replaces` | `LanguageProfileId[]` | да | хранится | неизменно | только сервер | Все прежние версии профиля, вместо которых он проверяет код, а не только предыдущая: её запись могла быть удалена |
| `state` | `LanguageProfileState` | да | хранится | меняется | агент | Состояние |
| `reason` | `string \| null` | да или `null` | хранится | меняется | агент | Причина ошибки |
| `capabilities` | `LanguageCapabilities` | да | хранится | пишется один раз | панель, агент | Что умеет профиль. Пишется в конце контрольных запусков: `trialRun` — то, что показал запуск `trial-run`, остальное называет поставка |
| `limits` | `LanguageLimits` | да | хранится | неизменно | панель, агент | Пределы. Панель видит время и память |
| `imageDigest` | `string` | да | хранится | неизменно | только сервер | Отпечаток образа для `architecture` |
| `architecture` | `string` | да | хранится | неизменно | только сервер | Архитектура образа |
| `emulated` | `boolean` | да | хранится | неизменно | агент | Архитектура образа и компьютера разная, образ работает через эмуляцию, PLAT-08 |
| `verifiedAt` | `Timestamp \| null` | да или `null` | хранится | меняется | агент | Последние успешные контрольные запуски, ENV-10 |

**Какой профиль проверяет код.** Задание навсегда закрепляет `languageProfileId`, LANG-03. При приёме отправки, пробном запуске и показе доступных языков сервер выбирает:

1. Готовый профиль, у которого закреплённый есть в `replaces`. Из нескольких — тот, которого нет в `replaces` другого готового.
2. Иначе сам закреплённый, если он готов или обновляется.
3. Иначе язык заданию недоступен.

Выбранный профиль записан в `SubmissionRecord.runLanguageProfileId` и у начатой проверки не меняется, LANG-12. При обновлении сначала новый профиль получает `ready`, потом удаляется прежний: после сбоя между записями действует новый. Не прошедший проверку новый профиль `ready` не получает, и задания остаются на прежнем, LANG-17.

### LanguageCapabilities

Возможности профиля языка.

```ts
interface LanguageCapabilities {
  trialRun: boolean // Пробный запуск со своим вводом. true, только если контрольный запуск trial-run прошёл
  unitTests: boolean // Тесты Exercism Test Runner, ENV-33
  outputComparison: boolean // Сравнение вывода, вопрос 57
  queries: boolean // Запросы SQL, SQL-08. У профиля SQL true, а unitTests false
}
```

### LanguageLimits

Пределы, LIMIT-03. Числа задаёт профиль, LIMIT-04.

```ts
interface LanguageLimits {
  timeMs: number // Время
  cpus: number // Доля процессора: 1 — одно ядро, допустима дробь
  memoryBytes: number // Память
  processes: number // Процессы
  files: number // Число файлов
  diskBytes: number // Место
  outputBytes: number // Вывод
  reportBytes: number // Размер отчёта проверки
}
```

### PracticeView

Практика с движком для агента.

```ts
interface PracticeView {
  choice: PracticeChoice // Выбор ученика
  asked: boolean // = Спрашивали ли о практике: запись practice_choice есть, даже без ответа, ONB-63
  environment: EnvironmentState // = Готовность среды
  reason: string | null // = Причина словами
  pendingChange: EnvironmentChange | null // Незавершённое изменение
  languages: LanguageProfileView[] // = Профили языков, кроме absent
  availableLanguages: LanguageOption[] // = Языки, которые можно установить, в том числе удалённые
  affected: AffectedExercises[] // = Готовые задания, которым нужна среда. Агент показывает их до отключения
}
```

### LanguageProfileView

Профиль языка для агента.

```ts
interface LanguageProfileView {
  languageProfileId: LanguageProfileId // Идентификатор
  language: string // Язык
  version: string // Версия
  state: LanguageProfileState // Состояние
  reason: string | null // Причина ошибки
  capabilities: LanguageCapabilities // Возможности
  limits: LanguageLimits // Пределы
  emulated: boolean // Образ работает через эмуляцию, PLAT-08
}
```

### LanguageOption

Язык, для которого у плагина есть готовое решение, LANG-06.

```ts
interface LanguageOption {
  languageProfileId: LanguageProfileId // Версия профиля, которая будет установлена
  language: string // Язык
  version: string // Версия
  capabilities: LanguageCapabilities // Возможности
  emulated: boolean // = На этом компьютере язык будет работать через эмуляцию, PLAT-08
}
```

### EnvironmentChangePreview

Последствия изменения среды, ENV-08, ENV-27, LANG-10. Сервер показывает их в самом вопросе.

```ts
interface EnvironmentChangePreview {
  change: EnvironmentChange // Что изменится
  downloads: string[] // = Зависимости и загрузки
  affected: AffectedExercises[] // = Затронутые курсы и задания
  activeChecks: number // = Сколько проверок идёт
  shown: string // = Текст для ученика. Эмуляция чужой архитектуры названа здесь отдельной строкой, PLAT-08
}
```

### AffectedExercises

Затронутые задания одного курса.

```ts
interface AffectedExercises {
  courseId: CourseId // Курс
  title: string // Название
  stepIds: StepId[] // = Задания
}
```
