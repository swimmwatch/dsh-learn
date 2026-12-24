# Ученик и диагностика

Общий контекст, профиль ученика в курсе и диагностика. В панель эти данные не попадают. Задачи 14, 15.

Как читать определения — в [указателе](../entities.md#как-читать). Идентификаторы и простые форматы — в [общих значениях](common.md#простые-значения).

Типы из других файлов:

- [common.md](common.md): [AnswerOutcome](common.md#answeroutcome), [ContextFactKey](common.md#contextfactkey), [ContextTextKey](common.md#contexttextkey), [DiagnosticKind](common.md#diagnostickind), [DiagnosticState](common.md#diagnosticstate), [FormatLimits](common.md#formatlimits), [PremiseOutcome](common.md#premiseoutcome)

## Записи

### LearnerContextRecord

Общий контекст и предпочтения. Одна запись на профиль DSH.

```ts
interface LearnerContextRecord {
  facts: ContextFact[]
  updatedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `facts` | `ContextFact[]` | да | хранится | меняется | агент | Сведения, не больше одного на ключ, ONB-13 |
| `updatedAt` | `Timestamp` | да | хранится | меняется | агент | Последнее изменение |

### ContextFact

Одно общее сведение с датой. Пропущенного сведения в списке нет, ONB-22.

```ts
type ContextFact =
  | { key: ContextTextKey; text: string; updatedAt: Timestamp }
  | { key: 'explanation-language'; language: LanguageTag; updatedAt: Timestamp }
  | { key: 'reading-languages'; languages: LanguageTag[]; updatedAt: Timestamp }
  | { key: 'format-limits'; limits: FormatLimits; updatedAt: Timestamp }
```

### LearnerProfileRecord

Профиль ученика в курсе. Предпочтения черновика лежат здесь, а утверждённого и установленного курса — в [записи курса](course.md#coursepreferences).

```ts
interface LearnerProfileRecord {
  courseId: CourseId
  goal: string | null
  scope: string | null
  motivation: string | null
  subjectExperience: string | null
  difficulties: string | null
  time: StudyTime | null
  ownPreferences: OwnPreferences
  excludedFacts: ContextFactKey[]
  updatedAt: Timestamp
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс, он же ключ |
| `goal` | `string \| null` | да или `null` | хранится | меняется | агент | Цель. `null`, пока не уточнена, ONB-37, вопрос 31 |
| `scope` | `string \| null` | да или `null` | хранится | меняется | агент | Что входит и что не входит |
| `motivation` | `string \| null` | да или `null` | хранится | меняется | агент | Мотивация |
| `subjectExperience` | `string \| null` | да или `null` | хранится | меняется | агент | Предметный опыт |
| `difficulties` | `string \| null` | да или `null` | хранится | меняется | агент | Затруднения |
| `time` | `StudyTime \| null` | да или `null` | хранится | меняется | агент | Время на учёбу, ONB-30 |
| `ownPreferences` | `OwnPreferences` | да | хранится | меняется | агент | Предпочтения, которые ученик назвал для этого курса. Читаются только у черновика, ONB-61 |
| `excludedFacts` | `ContextFactKey[]` | да | хранится | меняется | агент | Общие сведения, которые курс не использует, ONB-20 |
| `updatedAt` | `Timestamp` | да | хранится | меняется | агент | Последнее изменение |

### OwnPreferences

Предпочтения по отдельности. Каждое может отсутствовать.

```ts
interface OwnPreferences {
  language: LanguageTag | null // Язык объяснений, ONB-34
  detail: string | null // Пожелание о подробности словами ученика
  readingLanguages: LanguageTag[] | null // Языки, на которых ученик читает
  exampleContext: string | null // Откуда брать примеры
  formatLimits: FormatLimits | null // Ограничения форматов
}
```

| Курс | Откуда действующее значение |
| --- | --- |
| Черновик | Своё из `ownPreferences`, а при `null` — общее из [контекста](#learnercontextrecord), кроме сведений из `excludedFacts`, ONB-20, ONB-61 |
| Утверждённый или установленный | `CourseRecord.preferences`. Общее значение и `ownPreferences` больше не читаются, ONB-17 |

Утверждение плана вычисляет действующие значения и пишет их в запись курса вместе с новой версией плана, одной последней записью. Прерванное утверждение оставляет черновик с прежними правилами чтения.

### StudyTime

Время на учёбу словами ученика: диапазон, «не знаю», «без срока».

```ts
interface StudyTime {
  hoursPerWeek: string | null // Часы в неделю
  sessionLength: string | null // Длительность занятия
  deadline: string | null // Срок
}
```

### DiagnosticRecord

Диагностика. Законченная запись неизменна, DIAG-37. Уточнения добавляются, ONB-59.

```ts
interface DiagnosticRecord {
  diagnosticId: DiagnosticId
  courseId: CourseId
  kind: DiagnosticKind
  state: DiagnosticState
  startedAt: Timestamp | null
  finishedAt: Timestamp | null
  usedObservations: PastObservation[]
  premises: DiagnosticPremise[]
  questions: DiagnosticQuestion[]
}
```

| Поле | Тип | Обязательно | Хранение | Изменение | Видно | Смысл |
| --- | --- | --- | --- | --- | --- | --- |
| `diagnosticId` | `DiagnosticId` | да | хранится | неизменно | агент | Идентификатор |
| `courseId` | `CourseId` | да | хранится | неизменно | агент | Курс |
| `kind` | `DiagnosticKind` | да | хранится | неизменно | агент | Обязательная или по желанию |
| `state` | `DiagnosticState` | да | хранится | меняется | агент | Состояние |
| `startedAt` | `Timestamp \| null` | да или `null` | хранится | пишется один раз | агент | После первого вопроса |
| `finishedAt` | `Timestamp \| null` | да или `null` | хранится | пишется один раз | агент | После окончания |
| `usedObservations` | `PastObservation[]` | да | хранится | неизменно | агент | Прошлые наблюдения, DIAG-20 |
| `premises` | `DiagnosticPremise[]` | да | хранится | меняется | агент | Предпосылки |
| `questions` | `DiagnosticQuestion[]` | да | хранится | меняется | агент | Вопросы. Вопрос без ответа можно снять, DIAG-45 |

Сервер проверяет до записи: `finishedAt` задан ровно у законченной диагностики; у неё задан `outcome` каждой предпосылки, а у обязательной есть ответ на каждый вопрос. `questionId` и `premiseId` не повторяются, `question.premiseId` есть среди `premises`.

### PastObservation

Прошлое наблюдение, DIAG-24.

```ts
interface PastObservation {
  source: string // Курс и диагностика или задание
  description: string // Что учтено
  observedAt: Timestamp // Дата наблюдения
}
```

### DiagnosticPremise

Проверяемая предпосылка.

```ts
interface DiagnosticPremise {
  premiseId: PremiseId // Имя внутри диагностики
  statement: string // Что проверяется
  outcome: PremiseOutcome | null // Итог после окончания, DIAG-42. При doubtful — всегда unverified
  doubtful: boolean // Ответы есть, но агент отметил, что сомнение осталось
  interpretation: string | null // Предположение агента
}
```

### DiagnosticQuestion

Вопрос диагностики.

```ts
interface DiagnosticQuestion {
  questionId: QuestionId // Имя внутри диагностики
  premiseId: PremiseId // Предпосылка
  text: string // Вопрос дословно
  answer: DiagnosticAnswer | null // Первый сохранённый ответ не заменяется
  clarifications: DiagnosticClarification[] // Исправления и дополнения ученика
}
```

### DiagnosticAnswer

Ответ на вопрос.

```ts
interface DiagnosticAnswer {
  text: string // Дословно, включая «не знаю»
  outcome: AnswerOutcome // Исход
  answeredAt: Timestamp // Время ответа
}
```

### DiagnosticClarification

Уточнение ученика.

```ts
interface DiagnosticClarification {
  text: string // Текст
  addedAt: Timestamp // Время
}
```

## Агент

### LearnerView

Сведения об ученике для одного курса или общие.

```ts
interface LearnerView {
  context: ContextFact[] // Общие сведения с датами. В курсе — без исключённых
  profile: LearnerProfileView | null // Профиль ученика в курсе
  preferences: OwnPreferences | null // = Действующие предпочтения курса. Внутри null — значение неизвестно. null целиком, если курс не назван
  ownPreferences: OwnPreferences | null // Что ученик назвал для этого курса. null, если курс уже не черновик или не назван
  erasedStillUsedIn: string[] // = Где осталось стёртое сведение, ONB-60
}
```

### LearnerProfileView

Профиль ученика в курсе.

```ts
interface LearnerProfileView {
  courseId: CourseId // Курс
  goal: string | null // Цель
  scope: string | null // Охват
  motivation: string | null // Мотивация
  subjectExperience: string | null // Предметный опыт
  difficulties: string | null // Затруднения
  time: StudyTime | null // Время на учёбу
  excludedFacts: ContextFactKey[] // Исключённые общие сведения
  updatedAt: Timestamp // Последнее изменение
}
```

### DiagnosticView

Диагностика для агента.

```ts
interface DiagnosticView {
  diagnosticId: DiagnosticId // Идентификатор
  kind: DiagnosticKind // Вид
  state: DiagnosticState // Состояние
  startedAt: Timestamp | null // Начало
  finishedAt: Timestamp | null // Конец
  usedObservations: PastObservation[] // Прошлые наблюдения
  premises: DiagnosticPremise[] // Предпосылки
  questions: DiagnosticQuestion[] // Вопросы и ответы
  unansweredQuestionIds: QuestionId[] // = Вопросы без ответа
  blocksPlan: boolean // = Обязательная и не закончена
}
```

### DiagnosticHistory

Диагностики курса от новой к старой и прошлые наблюдения профиля.

```ts
interface DiagnosticHistory {
  diagnostics: DiagnosticView[] // = Диагностики
  pastObservations: PastObservation[] // = Из других курсов, до 100 новых, DIAG-19, DIAG-24
  totalPastObservations: number // = Сколько их всего
}
```
