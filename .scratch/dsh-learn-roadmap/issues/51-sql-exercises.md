# 51: Solve SQL exercises

**Stage:** Stage 4: practice with code execution

**Blocked by:** 34, 35

**Issue:** #57

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334), §9.1.1 (line 344); [technical design](../../dsh-learn/technical-design.md) §5 (line 220); [SQL](../../../docs/business-logic/code-practice.md#sql): SQL, CODE-01–CODE-05, CODE-20, CODE-22, CODE-33, GENX-13, GENX-14; contracts [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий), [results by type](../../../docs/contracts/exercises.md#результат-по-типам-заданий), [`startTrialRun`](../../../docs/contracts/exercises.md#starttrialrun), [`getTrialRun`](../../../docs/contracts/exercises.md#gettrialrun), [`putRun`](../../../docs/contracts/exercises.md#putrun), [outcomes](../../../docs/contracts/exercises.md#исход-запуска-и-результат), [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep); types [SqlForm](../../../docs/contracts/entities/practice.md#sqlform), [SqlKey](../../../docs/contracts/entities/server-only.md#sqlkey); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md), [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** C-12

**Owns:** rules SQL

**Shares:** PRD §9.1; screens C-12; rules CODE, EX, LIMIT, LANG

**Tickets:** about 4–5.

## Context

The owner split the former Task 36 into data, SQL and HTML/CSS exercises, in this order (2026-12-24), and decided that SQL comes as a language profile of its own. The code step of [Task 32](32-run-submit-code.md) submits programs that are checked by tests, and [Try code with an own input](57-trial-run.md) runs them without an attempt. A query has no tests: its result is a table, and the plugin server compares it with the expected one. Nothing can run a query yet, and no profile for SQL is shipped.

## Goal

The learner reads the tables, writes a query in the panel, tries it on the sample data as often as they like without spending an attempt, and submits it for a check on data they do not see.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **The step** for the type `sql`: condition with the limits, schema of the tables, editor, «Выполнить запрос», table of the result, «Отправить на проверку», scoring and success texts, result. The path of a submission is that of [Task 21](21-choice-exercises.md), the run that of Task 57.
- **Technology.** The editor is CodeMirror 6 with `@codemirror/lang-sql` (MIT). A query runs in local Docker Engine, in a new container per run and with the same restrictions as code. This is software on the learner's computer, not the exercism.org service; no query leaves the computer.
- **The database is SQLite** (SQL-09): the program `sqlite3` 3.53.4 from the ready-made image `exercism/sqlite-test-runner`, pinned by its digest `sha256:2ddac687…`, about 6 MB, only for `linux/amd64`. The image was tried on 2026-12-24 on Linux: three queries through its own runner (`pass`, `fail`, `error`) and twenty-five directly, with an empty result, every kind of value, a second statement and the limits of time and memory. Its runner writes into the folder of the solution and expects the comparison inside a test, so its report is not used; the plugin server compares. The runner is under the AGPLv3, and [Task 37](37-platforms-updates.md) ships its notice with the others.
- The condition names SQLite. If a goal needs another database, the agent says so before the plan is approved.
- **Delivery** as an entry of the list of [Task 35](35-languages-add-remove.md): image, limits, `queries: true` and `unitTests: false`, control queries, highlighting. The learner adds SQL like any language, also at the first installation. `apiVersion` grows, as in Task 32: a server installed before does not know the kind `query` nor this entry, so the environment is updated first and SQL is added then. Until the update the step names the cause `environment-outdated`.
- **Restrictions.** The profile enters the shipped list only in the same pull request as the proof of all restrictions of [Task 33](33-runner-unavailable-limits.md) in its image, for a check and for a run on the sample; until then `sql` is not offered. There is no second switch.
- **Preparation:** the kind `sql` opens for the agent, with the proof of [Task 34](34-executable-generation.md). The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).
- Sheet C-12 (`e24280e9-9035-8039-8008-eaad061a8f29`) shows the form; there is no full screen, so only the look of the full step is open ([screens](../screens.md#requirements-with-an-interface-and-no-screen)). Follow the `CODE` step of Task 32. Match the density and shapes of the sheet; only the palette differs, and the layout follows the width of the panel.
- Where sheet and rules differ, the rules win: «Успешно · … · 2 из 2» after «Выполнить запрос» belongs to a submission, not to a run; the accepted query on the sheet returns a column `id` that its condition does not ask for.
- No question of the owner blocks this Task.

## Business logic

**Actors.** The learner writes, runs and submits. The plugin server chooses the data, compares the tables and counts points. The execution server runs one query and knows nothing of the expected table. The agent prepares data and query and explains results in the chat.

| Rules | What this Task does |
| --- | --- |
| SQL-01, CODE-01 | The learner sees the tables with columns and types. «Выполнить запрос» and «Отправить на проверку» are separate actions |
| SQL-08, LANG-02 | SQL is a language profile of its own with readiness, limits and removal of its own |
| SQL-02, CODE-02, CODE-03, CODE-21 | A run on the sample data gives a table or an error, no attempt, no points and no completion. It works after the attempts are used up as well |
| SQL-09 | SQLite runs the queries, and the condition says so |
| SQL-03, CODE-06 | The table on the closed data is compared with the expected one. The text of the query is never compared, so every correct way is accepted |
| SQL-04, SQL-10 | Number, order and values of the columns count, not their names; the condition says which columns and which type of value are needed. The order of the rows counts only if the condition names it; without it the rows are compared as a collection in which repeated rows count |
| SQL-05, CODE-08 | Every run and check starts with an empty database and the same data. Nothing of an earlier run is there |
| SQL-06, CODE-33 | An error of a submitted query is a wrong answer and costs an attempt; an exceeded limit with an established cause as well |
| SQL-07, CODE-20, CODE-29 | The table of the closed data and an error that arose on them stay on the server. An error of the query itself is shown: it speaks of syntax, table and column names, which the learner sees anyway |
| CODE-04, CODE-05, CODE-09 | A submission freezes the query; the text is saved by itself and survives every error |
| CODE-15 | The maximum for the right table, otherwise 0. There are no partial points for SQL |
| CODE-22, CODE-26 | A check can be stopped through the agent, without a result and without an attempt |
| LIMIT-03, LIMIT-05, LIMIT-12 | The container of a query has the restrictions of every other one: no network, no rights, limits |
| GENX-04, GENX-05, GENX-13, GENX-14 | Before the exercise is ready, the reference query gives the expected table in half of the time, another correct query passes, a wrong one that returns a table fails, and the starting query does not pass |
| UNAV-01, UNAV-03, UNAV-08 | Without the practice or the profile the step stays readable, names its cause and spends nothing |
| NAV-46 | One loading indicator per request: the button that was pressed |

Proposals in this section, not confirmed by the owner: SQL-02, SQL-03, SQL-04, SQL-05, SQL-06, SQL-07, SQL-09, SQL-10, CODE-20, CODE-26, CODE-29, UNAV-08, GENX-13, GENX-14, CODE-37.

All rules of the group SQL are implemented here.

**States.** Those of the run in Task 57 and of the submission in Task 32, with the same table of buttons. A run ends in one of these:

| Outcome of the run | «Выполнить запрос», sample data | «Отправить на проверку», closed data |
| --- | --- | --- |
| A table | The table, at most 200 rows and 1 000 characters per cell, with «показаны не все строки» when it was cut | Equal: correct. Not equal: wrong, without the table |
| The query cannot be prepared: syntax, unknown table or column, no table, a second statement | The text of the error | Wrong, `compile-error`, with the text; one attempt |
| The query breaks on the data | The text of the error | Wrong, `runtime-error`, only the kind; one attempt |
| Time or memory exceeded | The limit is named | Wrong, the limit is named; one attempt |
| The environment failed | «Код не удалось запустить» | «Проверка не завершена»; no attempt |

**Comparing tables.** ([contract](../../../docs/contracts/entities/server-only.md#sqlkey)) The number and the order of the columns are equal; their names are not compared, so `count(*)` and `count(*) AS total` are the same. Rows stand in order with `rowOrderMatters`, otherwise in any order; repeated rows count. `NULL` equals only `NULL`, not an empty text. Text equals only text: the number `14` and the text `'14'` differ. Two values of the class `integer` are compared exactly. If at least one number is `real`, both are rounded to 9 significant digits: `avg(x)` and `sum(x) / count(x)` differ in the last one, and `14` equals `14.0`. Everything else is compared character by character, with case. The expected table has at most 10 000 rows and fits into `reportBytes`. The class belongs to each value, not to the column. Without a named order the tables are equal if each row of one can be paired with one equal row of the other: rows are grouped by their numbers rounded to 9 digits and paired inside a group.

**Showing a table** (proposal of the contract). Classes are told apart without colour: a number as it is, `NULL` as a label of its own, an empty text as `''`, a binary value as `x'00ff'`. A text has no quotes, but gets them if it reads as a number or equals `NULL`. A repeated column name arrives as `id:1`.

**Example of an order.** Names and points by falling points, expected Алексей 98, Мария 94. Without `ORDER BY` Мария may come first, which is wrong because the condition names the order.

**Edge cases.** The query changes or deletes data: it touches only the database of this run. An answer is exactly one statement that returns a table. No table (`DELETE`), a second statement or a command of the program (`.shell`, `.read`) is an error of the query, `phase: "syntax"`; `ATTACH` is closed as well. The query is right on the sample and wrong on the closed data: the result says so in general and shows no row. A query without an order gives a lucky order today: with a named order the closed data must hold rows whose natural order is another one, and a required wrong sample proves it. A recursive query without end reaches the limit of time. A result of millions of rows is cut at `reportBytes`; the server goes on reading and drops the rest, so that the program does not stand still until the time limit. A cut table never equals the expected one. The profile is updated to another SQLite version: past results stay. The data script of the exercise is broken: a technical failure, no attempt. A table that is not the expected one counts only after the reference query has passed on this profile and computer; until then the submission stays in `checking`, and a failed reference is `checker-error` without an attempt (CODE-37). SQL is removed: the query stays and can be edited, both buttons name the cause.

**Different from Stepik.** Stepik checks queries on its server; here they run on the learner's computer. A run on sample data without an attempt comes from sheet C-12 and not from the help of Stepik, which describes only the check.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [SqlForm](../../../docs/contracts/entities/practice.md#sqlform) | `language` with `languageProfileId`, `timeLimitMs`, `memoryLimitBytes`, `trialRunSupported`, `starterCode`; `tables` | Stored in the step version. Starting query and limits come from the input, the limits of the profile where the input names none. The browser gets the schema, not the sample file |
| [SqlTable](../../../docs/contracts/entities/practice.md#sqltable), [SqlColumn](../../../docs/contracts/entities/practice.md#sqlcolumn) | `name`, `columns` with `name` and `type` | Stored; read from the sample database by the server at the preparation, not typed by the agent |
| [SqlKey](../../../docs/contracts/entities/server-only.md#sqlkey) | `sampleDataFileId`, `hiddenDataFileId`, `expectedResultFileId`, `rowOrderMatters`, `referenceQuery` | Stored in the check version, server only. The expected table is the result of the reference query on the closed data |
| [SqlAnswer](../../../docs/contracts/entities/practice.md#sqlanswer) | `query` | Stored in draft and submission |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | `runLanguageProfileId`, `runnerCheckId`, `state` with `stopped` | Stored as for code |
| [CodeCheckResult](../../../docs/contracts/entities/practice.md#codecheckresult) | `outcome`, `compileMessage`; `tests` is always empty | Stored in the result. The table of the closed data is not stored |
| [SqlResultTable](../../../docs/contracts/entities/practice.md#sqlresulttable) in [TrialRunView](../../../docs/contracts/entities/practice.md#trialrunview) | `columns`, `rows` with [SqlValue](../../../docs/contracts/entities/practice.md#sqlvalue) (`type`: `integer`, `real`, `text` or `blob`; `value`) or `null`, `truncated` | In the memory of the server, the last run per step; gone after a restart |
| [LanguageProfileRecord](../../../docs/contracts/entities/practice.md#languageprofilerecord) | `language: 'sql'`, `version` as «SQLite 3.53.4», `capabilities.queries`, `limits` | Stored like every profile |

No new table. The strict forms that this Task adds ([rule of the map](../map.md#order-of-work)): `sql` in the step, its key and samples in drafts of steps and in the check, its answer in drafts and submissions. Sample and closed data are files of the course and go with it; for a package see [Task 42](42-export-course.md).

## Contract

This Task owns no operation. It adds the type `sql` to these:

- `getStep` (Task 08): the form with the schema and `practice`; never the key, the sample file or the expected table. `openTests` stays empty.
- `saveDraft` (Task 12): the answer `sql` with `query` up to 256 KiB; an empty or broken query is saved too.
- `resetDraft` (Task 21): returns `starterCode` after a confirmation in the panel. `languageProfileId` is refused here: it belongs to code. A used up limit does not close the reset, a running trial does (`dsh-learn/run-in-progress`).
- `submitAnswer`, `resolveSubmission` (Task 21): `answer-empty` for nothing or spaces, `answer-format` above the limit. The server does not check the syntax before accepting. `practice-unavailable` with `practiceReason` as in [Task 33](33-runner-unavailable-limits.md).
- `startTrialRun`, `getTrialRun` (Task 57): `code` holds the query; `input` must be an empty string, otherwise `dsh-learn/invalid-input`; `languageProfileId` is the one of the form. The answer has `table` when the state is `finished`, otherwise `error`.
- `learn_stop:code-check` (Task 32): works for a query as for code.
- `learn_module_write:step`, `learn_module_write:check` (Task 17, runs from Task 34): the task `sql`, table below. `dsh-learn/practice-unavailable` without the profile.
- `learn_regrade_propose:check` (Task 30, runs from Task 34): past attempts run again with the kind `query`, in the same long operation `attempt-recheck`.
- `learn_solution_read:dispute` (Task 30): [SqlCheckDisclosure](../../../docs/contracts/entities/server-only.md#sqlcheckdisclosure) in `sqlCheck`: `hiddenData` up to 16 000 characters with `hiddenDataTruncated`, `expected` and `submitted` up to 200 rows each. The table of the disputed query is computed again and not stored; it is `null` if the query ended in an error or the environment is not available. The reference query and `rowOrderMatters` stand in `key`.
- `learn_profile_read:practice` (Task 14), `learn_environment_change:add-language`, `learn_environment_change:update-language`, `learn_environment_change:remove-language` (Task 35): `sql` in `availableLanguages` and `languages`; exercises with SQL count as affected.

**Input of the task `sql`** ([types](../../../docs/contracts/tools.md#запись)); required unless marked.

| Field | Limits |
| --- | --- |
| `languageProfileId` | The profile of SQL, ready |
| `sampleDataPath`, `hiddenDataPath` | SQL scripts for SQLite of up to 8 MiB each that build the same tables with the same columns |
| `referenceQuery` | Not empty, up to 256 KiB, one statement that returns a table on both |
| `starterCode` | The query shown at the start, may be empty |
| `timeLimitMs`, `memoryLimitBytes` | Optional; from 1 to the limit of the SQL profile, which applies without a value |
| `rowOrderMatters` | `true` only if the condition names the order |
| `answerSamples` | Up to 20 queries in `values`; at least one correct one other than the reference and one wrong that returns other rows; with a named order also a second wrong one with the right rows in another order |
| `grading` | Only `exact` |

**What the preparation runs.** The reference on the sample (sets `trialRunSupported`) and on the closed data (gives the expected table), the schema of both databases, and every sample query on the closed data. The exercise is not ready if a schema differs, the expected table has more than 10 000 rows or is cut, a wrong query or the starting query passes, or the reference needs more than half of the time. At least one wrong query must return a table whose rows differ from the expected ones, not only their order; a query that ends in an error does not count for this. If `rowOrderMatters` is true, a second wrong query must return exactly the expected rows in another order, and the condition must settle the order of equal values, or the closed data hold none: the skill says so.

**Internal contract: the execution server** ([`putRun`](../../../docs/contracts/exercises.md#putrun)). The server comes from [Check code in a closed container](56-closed-container.md). This Task builds the kind `query` with `setupSql` and `query`: an empty database, the data, then the query. The names of the runs are those of code. It answers with one of these:

| `RunnerResult` | When |
| --- | --- |
| `table` with `columns`, `rows`, `truncated` | The query returned a table, also an empty one with its columns |
| `query-error`, `phase: 'syntax'` | The query could not be prepared: the second call failed, or a second statement was found |
| `query-error`, `phase: 'execution'` | It broke while running: the third call failed |
| `failed`, `reason: 'setup-failed'` | `setupSql` did not build the data: `checker-error` without an attempt; for a trial run `not-started` |
| `limit`, `stopped`, other `failed` | As for code |

The [order](../../../docs/contracts/exercises.md#запрос-sql) is three calls of `sqlite3 -safe`:

1. `setupSql` builds a new empty database.
2. `CREATE TEMP VIEW … AS <query>` prepares the query without running it, and `pragma_table_info` gives the columns, also of an empty result. SQLite keeps the text of the view up to the end of the first statement; anything after it except `;`, spaces and comments is a second statement.
3. The query itself runs with `-quote`; the literal shows the class of each value.

The phase follows from the call that failed, never from the text of the message.

**Lists:** none. **Events:** `trial-run`, `submission`, `progress`, `draft` and `practice` as in Task 32.

## Dependencies

- Blocking: [Generate executable exercises with checked tests](34-executable-generation.md) supplies the proof of an exercise before publication and the long operation `attempt-recheck`; through it [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) the opened gate, the causes in the step and the table of restrictions.
- Blocking: [Add and remove languages through the agent](35-languages-add-remove.md) supplies the shipped list and the way a language profile is added, SQL included.
- Inherited: [Run and submit code in the panel](32-run-submit-code.md) supplies the CodeMirror 6 editor, the submission of code, the buttons and their states.
- Inherited: [Try code with an own input](57-trial-run.md) supplies the trial run, its two operations and its states, which this Task extends.
- Inherited: [Check code in a closed container](56-closed-container.md) supplies the execution server, the container and the control runs.
- Related: [Solve data exercises](36-web-data-exercises.md) comes first in the owner's order and does not block this Task.

## Acceptance Criteria

- [ ] The learner sees the schema, runs a query on the sample and gets a table or an error as often as they like, without an attempt, points or completion, also after the attempts are used up (SQL-01, SQL-02).
- [ ] A submission is graded only by the table on the closed data: two different correct queries pass; a missing, extra or swapped column, a lost repeated row and a wrong order that the condition names fail; an order that is not named does not count (SQL-03, SQL-04).
- [ ] An error of the query and an exceeded limit cost an attempt with their kind, a failure of the environment none. Neither the browser nor, outside preparation and a dispute (REGR-16), the agent receives a row, a value or an error text of the closed data, also not when the query is written to show them (SQL-06, SQL-07).
- [ ] Every run starts from the same data: a query that deletes a table changes no later run, neither of this learner's step nor of a check (SQL-05).
- [ ] SQL is added, updated and removed like a language of its own; it is on offer only after every restriction of Task 33 has been proved in its image for both kinds of run, and ready only after its control queries (SQL-08, LIMIT-13, LIMIT-17). Without it the step stays readable with its cause, in all four themes and with at least 3:1 contrast of borders, state and focus.

## Testing

- Table-driven tests of the comparison: order named and not, repeated rows, `NULL` and an empty text, `98` and `98.0`, `98` and `'98'`, two whole numbers of ten digits that differ in the last one, a column with mixed classes, a column with two integers of ten digits and a real in both orders of the rows, a binary value, `avg(x)` against `sum(x) / count(x)`, other column names, two columns of one name, no rows, Cyrillic letters, a cut table.
- Service tests with a fake execution server: each outcome for a run and a submission, a restart in between, a stop, a corrected check while an answer waits, an error in the data script, a reference that does not pass on this computer; a dispute with a cut script, with a query that ends in an error and without the environment; a server of the former `apiVersion`: `unavailable` with its cause, `environment-outdated` in the step, no run is sent, no attempt is spent.
- A test that no answer of RPC, event, tool or error text holds a value of the closed data, except the answer to the agent in a dispute. Queries for it: one that divides by a closed value, one that puts a value into an error, one that returns all rows.
- Component tests through `apply(ctx)`: schema, every class of value, `NULL`, an empty text and a text that reads as a number, table with long cells and many rows at a narrow panel, keyboard, focus, reset with its confirmation. Compare with sheet C-12.
- On an authorised disposable stand with real Docker: an exercise whose only wrong sample ends in an error and one with a named order without a wrongly ordered sample (both refused); the seven control queries (correct, wrong, syntax, an overflow as the error while running, a recursive query without end, a query that fills the memory, a run on the sample), the restrictions of Task 33 in the image of this profile for both kinds of run, a query with commands of the `sqlite3` program, adding and removing the profile. The [recorded reports](../../experiments/README.md) of the trial are the fixtures of the unit tests of the three calls: an unknown column, `DELETE`, `INSERT … RETURNING`, a second statement, a comment after the query, an empty result with repeated names.
- On the worker stand with a real model: one prepared SQL exercise, run and solved in the panel. Run `pnpm run check`. The evidence counts for Linux amd64; other systems and ARM belong to Task 37.

## Out of Scope

HTML and CSS are [Solve HTML and CSS exercises](52-html-css-exercises.md), data files [Solve data exercises](36-web-data-exercises.md). Partial points for a query, other databases, exercises that change data and are checked by the state afterwards, and a shared database for several steps are not built. The help of the teacher with a query is [Get help from the AI teacher in the chat](20-teacher-help.md).
