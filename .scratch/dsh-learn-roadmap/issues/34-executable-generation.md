# 34: Generate executable exercises with checked tests

**Stage:** Stage 4: practice with code execution

**Blocked by:** 17, 30, 33, 68, 75

**Issue:** #55

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §6.1, §9.1.1; PRD §11 scenarios 28; [technical design](../../dsh-learn/technical-design.md) §5 › Генерация заданий под наш движок, §5 › Связь с согласованным подходом к генерации; [preparing exercises with tests](../../../docs/business-logic/code-practice.md#подготовка-заданий-с-тестами): GENX, CODE-37, CODE-39; [preparing a module](../../../docs/business-logic/plan-and-modules.md#подготовка-и-публикация-модуля): MOD-12, MOD-13, MOD-27–MOD-30; [review of a wrong check](../../../docs/business-logic/open-work.md#пересмотр-ошибочной-проверки): REGR-11; contracts [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep), [`learn_module_write:check`](../../../docs/contracts/creation-course.md#learn_module_writecheck), [`learn_module_write:publish`](../../../docs/contracts/creation-course.md#learn_module_writepublish), [`learn_regrade_propose:check`](../../../docs/contracts/exercises.md#learn_regrade_proposecheck), [file with tests](../../../docs/contracts/tools.md#файл-с-тестами), [`putRun`](../../../docs/contracts/exercises.md#putrun); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §5 › Генерация заданий под наш движок, §5 › Связь с согласованным подходом к генерации; scenarios 28; rules GENX

**Shares:** rules MOD

**Tickets:** about 4.

## Context

[Task 17](17-prepare-module.md) prepares a module from texts and exercises that need no engine, and refuses the kind `code`. [Task 32](32-run-submit-code.md) submits code to the tests, but only of fixtures, and [Task 33](33-runner-unavailable-limits.md) opened it in the release after the restrictions of the container had been proved. Nobody writes an exercise with tests yet or proves its tests.

## Goal

A learner who enabled practice with code gets, in a prepared module, programming exercises whose tests were proved by real runs on this computer. A learner who did not gets a full module without them, and is told if the goal cannot be reached that way.

## Scope

- **Technology.** Tests are written for the ready-made Exercism Test Runners of Python, Go and TypeScript and run in local Docker Engine, a new container per run from the pinned image. This is software on the learner's computer, not the exercism.org service: neither the exercise nor any solution leaves the computer. The runners are under the AGPLv3, exercises of the tracks under the MIT licence. An exercise taken from a track keeps the text of its licence; it is shown with the origin and travels in the package. A licence whose text is too long for the field is not transferred.
- **The kind `code` opens for writing:** the server accepts it in a step draft, the bundled skill of Task 17 tells the agent how to write it, and samples of good and bad exercises come with this Task. The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md). `sql` is opened by [Task 51](51-sql-exercises.md), `web` by [Task 52](52-html-css-exercises.md).
- **Proof before publication** by real runs on the learner's own environment: the check `code` joins the report of a step.
- **Corrections of a check with code:** past attempts run again on the corrected tests. This Task builds them as a long operation with progress and stop, which the call of [Task 30](30-solutions-and-corrections.md) starts, and measures them (below).
- Only the method `unit-tests` is built. Comparing the output of input-output programs waits for the answer to [question 57](../../../docs/business-logic/owner-questions.md#вопрос-57); its recommendation is a comparison by the server outside the container. Until then no profile offers `outputComparison` and such exercises are not created. A task of Stepik that is checked by stdin and stdout is adapted to unit tests, or it is replaced.

## Business logic

**Actors.** The learner asks for the module and decides when the goal and the choice contradict each other. The agent writes the exercise. The plugin server checks the files, starts the runs and refuses the publication. The execution server only runs.

| Rules | What this Task does |
| --- | --- |
| GENX-01, MOD-12 | Choice and readiness are read again for the plan and before every module, as two separate values |
| GENX-02 | Without a yes no exercise that needs the engine is written, even if the environment is ready. Other practice stays, with a positive score |
| GENX-03, GENX-12, LANG-02, LANG-03 | An exercise has condition, starter code, files, tests, a reference solution and a pinned profile, complete for each of its languages |
| GENX-04 | The reference solution passes every test on this environment before the exercise is ready, and the names in the report are the named ones |
| GENX-05, GENX-13 | For each language at least one other correct solution passes, and at least one wrong one runs and fails a test. The starter code does not pass. |
| GENX-14 | The reference solution needs at most half of the time limit of the exercise. Building counts, because an exceeded limit costs the learner an attempt |
| GENX-06, MOD-27–MOD-29 | After the first failed check at most two automatic corrections per exercise. Then cause and options; a request of the learner to go on starts the count again |
| GENX-07, MOD-30 | Runs of the preparation are not attempts and change no points |
| GENX-08, MOD-13 | Before publication choice, environment and profiles are read again. If they no longer fit, the whole module is not published |
| GENX-09, PLAN-28 | If the goal cannot be reached without code, the agent says so and agrees on goal, formats or enabling the environment |
| GENX-10 | A failure of the environment is no reason for easier exercises without consent |
| GENX-11, MOD-15–MOD-17, MAT-24 | Original tests that were not read are never claimed as read. A transferred or adapted exercise says with `checkIsOwn` whether its tests are the agent's own, and `originChanges` how they differ or why the original ones are missing |
| CODE-39 | The reference solution also runs as a program. If it builds, the language gets «Запустить код»; a Go exercise is therefore written in the package `main`. This does not decide the check |
| CODE-14, CODE-15 | By default the maximum for all tests, otherwise 0. Partial points only by groups of tests, set in advance |
| CODE-19, CODE-20, CODE-41 | The code of an open test is shown from the check version, never from a report. A Go check in which an open and a closed subtest share one test function is refused when it is written: the code of that function shows the closed values |
| CODE-30, SOL-09 | Tests and solutions go in as files, so neither the arguments nor the answers of the tools carry them. Reading them back is possible only in a dispute, Task 30 |
| LIMIT-04, LIMIT-11 | An exercise may lower time and memory of the profile, never raise them, and names neither image nor command nor network |
| REGR-11, REGR-21 | A corrected check with code runs every past attempt of this version again before the consequences are shown; until the change is recorded all results stay |

Proposals in this section, not confirmed by the owner: GENX-03, GENX-13, GENX-14, GENX-07, GENX-08, GENX-12, MOD-13, MOD-29, MOD-30, CODE-37, CODE-39, CODE-41, CODE-14, CODE-20, CODE-30, LANG-03, LIMIT-04, LIMIT-11, REGR-11 (question 20), REGR-21, SOL-09.

**Start and publication** ([table](../../../docs/business-logic/plan-and-modules.md#запуск-и-среда-выполнения)). A module that needs no code never waits for the environment.

| Choice | Environment and language | The module needs code |
| --- | --- | --- |
| No answer | any | Not started. The agent asks the question of Task 14 |
| Disabled | any | Not started. The agent offers to change the plan or to enable the practice |
| Enabled | ready | Prepared |
| Enabled | not ready, or the language is missing | Not started. The agent names the cause and offers restoration or the language |

**An exercise during the preparation.**

| State | Event | New state |
| --- | --- | --- |
| Draft | `check`: all runs have the expected outcome | Checked, with its profiles in the report |
| Draft | `check`: a test, a sample or the time fails | Not passed, one correction used; the agent writes a new draft |
| Draft | `check`: the environment did not answer | Not passed or refused; no correction used |
| Not passed for the third time | — | `fail` with `checks-exhausted`; checked lessons stay |
| Checked | Content, language profile or tests changed | Checked again. A new number of the plan alone changes nothing |
| Checked | Practice switched off, language removed or broken | Publication refused, the operation fails, drafts and reports stay |

**What the runs of one language prove.**

| Run | Expected | If not |
| --- | --- | --- |
| Reference solution with the tests | `pass`, every named test exactly once, at most half of `timeLimitMs` | The test, the solution or the limit is wrong |
| Other correct solutions | All tests pass | The tests demand one way of writing instead of a result |
| Wrong solutions | At least one of them builds, runs and fails at least one named test with a wrong answer. A build error, an error while loading or an exceeded limit counts only for a further wrong solution | The tests are too weak, or the sample proves nothing: the reason says which |
| Starter code | It does not pass | The exercise is solved before the learner begins |
| Reference solution as a program | Not a build error | No failure: the language has no trial run |

A run that ends in a technical failure proves nothing.

**Edge cases.** The learner switches the practice off during a preparation: started runs end, publication is refused with `practice-changed`. A language is updated: the report belongs to the old profile, so the exercise is checked again. A test depends on chance: the agent sets a fixed seed. The report names a test in its own way, `Probe > open zero` in Python and TypeScript and `TestDescribe/ open zero` in Go: names are written as in the report, otherwise the check fails and the reason lists the names that differ. In Go everything before the slash is the test function, and the runner gives each of its subtests the code of the whole function; so open and closed cases stand in functions of their own, also when a transferred exercise has one table for all. A reference solution near half the limit passes today and not on a slower day: the agent raises the limit within the profile or makes the task lighter. An imported course brings its own tests: nothing runs at the installation ([Task 43](43-import-course.md)); the reference must pass on the recipient's computer before the first result without full points counts (CODE-37).

**Different from Stepik.** On Stepik an author supplies the tests. Here the agent writes them, so right and wrong solutions must run before the exercise is shown (PRD line 181).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CodeForm](../../../docs/contracts/entities/practice.md#codeform) with [CodeLanguage](../../../docs/contracts/entities/practice.md#codelanguage) | `languageProfileId`, `language`, `version`, `solutionFileName`, `starterCode`, `timeLimitMs`, `memoryLimitBytes`, `trialRunSupported` | Stored in the step version. The server sets `trialRunSupported` from the run as a program |
| [CodeKey](../../../docs/contracts/entities/server-only.md#codekey) with [ExercismCheck](../../../docs/contracts/entities/server-only.md#exercismcheck) | `exerciseSlug`, `inputFiles` with `helper`, `tests`, `referenceSolutionFiles` | Stored in the draft, then in the check version, server only |
| [UnitTest](../../../docs/contracts/entities/server-only.md#unittest) | `number` from 1 in the order of the file, `name`, `testCode`, `visibility`, `groupId` | Stored |
| [AnswerSample](../../../docs/contracts/entities/server-only.md#answersample) | `correct`, `fileId`, `languageProfileId` | Stored; needed again when the check is corrected |
| [CheckReportRecord](../../../docs/contracts/entities/changes.md#checkreportrecord) | `items` with the kind `code`, `versions.languageProfileIds` | Stored. The report is valid only for these profiles |
| [LanguageLimits](../../../docs/contracts/entities/practice.md#languagelimits) | `timeMs`, `memoryBytes` | Read as the upper bounds of the exercise |
| [OperationRecord](../../../docs/contracts/entities/changes.md#operationrecord) | `kind: 'attempt-recheck'`, `subject` with `stepId`, `stepVersion`, `draftId`; `processingCounts`, `state`, `failure`, `outcome` with `proposalId` | Stored in `operations` of Task 47. The write of the proposal decides; before it nothing has an effect |
| [Regrade](../../../docs/contracts/entities/practice.md#regrade) | The new result of a past attempt with code | Stored by Task 30; this Task supplies the result |
| [ContentOriginNote](../../../docs/contracts/entities/course.md#contentoriginnote) | `source`, `checkIsOwn`, `changes`, `licence` | Stored with the step version |

No new table. The strict forms that this Task adds ([rule of the map](../map.md#order-of-work)): `code` with key and samples in `step_drafts`, `licence` wherever the origin is stored, and `attempt-recheck` in `operations`. The step, its check, drafts and submissions hold `code` since Task 32. Runs, their output and the raw reports of the preparation are not stored: the report keeps the outcome and a reason for the agent. After a restart unfinished runs of a preparation are stopped and erased ([cleaning](../../../docs/contracts/exercises.md#восстановление-и-уборка)); saved drafts and reports stay, and nothing already proved runs twice.

## Contract

This Task owns no operation. It fills in the parts of these that need the engine:

- `learn_profile_read:practice` (Task 14): the agent reads choice, environment and `languages` before it writes a plan, a module and an exercise.
- `learn_preview:preparation` (Task 17): `failedChecks` with `practice-not-enabled`, `language-unsupported` and `environment-not-ready` by the table above. Nothing is written.
- `learn_module_write:step` (Task 17): the task `code`, table below. New error `dsh-learn/practice-unavailable` with `reason`: the agent takes an exercise without the engine within the plan, or ends with `fail`.
- `learn_module_write:lesson` (Task 17): unchanged.
- `learn_module_write:check` (Task 17): the check `code`. New error `dsh-learn/practice-unavailable`: no report is written and no correction is counted. A repeat with the same content and profiles returns the stored report; a second call joins the running one, so there is no second run. If the call is interrupted, the check runs to its end and stores the report, which the repeat returns; a stop of the operation cancels the runs that have not started.
- `learn_module_write:publish` (Task 17): choice, environment and profiles are read once more. `dsh-learn/practice-unavailable` ends the operation as failed with `practice-changed` or `environment-error`; drafts stay.
- `learn_regrade_propose:check` (Task 30): [CheckCorrectionResult](../../../docs/contracts/entities/practice.md#checkcorrectionresult) with `operation` instead of `proposal`, and `dsh-learn/operation-state-conflict`, below.
- `learn_course_read:operations`, `learn_stop:operation` (Task 47): the kind `attempt-recheck`. A stop returns the operation as `stopped` with the reason `learner` and `queue: null`.
- `startTrialRun`, `getTrialRun` (Task 57): open for the languages whose reference solution ran as a program.
- `learn_solution_read:dispute` (Task 30): `hiddenTests` of the language of the disputed submission.

**Input of the task `code`** ([types](../../../docs/contracts/tools.md#запись), [conditions](../../../docs/contracts/creation-course.md#learn_module_writestep)).

| Field | Limits and default |
| --- | --- |
| `implementations` | At least one; every profile different and ready |
| `languageProfileId`, `starterCode`, `solutionFileName`, `referenceSolutionPath` | Required. Paths are files that the agent prepared |
| `check` | `method: 'unit-tests'`, `exerciseSlug`, `files` with `path`, `name` and `helper` (default `false`; `true` only without tests and expected values, for example `go.mod`), `testsPath` |
| `timeLimitMs`, `memoryLimitBytes` | Optional; from 1 to the limit of the profile, which applies without a value (LIMIT-04) |
| File of `testsPath` | JSON list: `name` as in the report and unique, `testCode`, `visibility` `open` or `hidden`, `group` from 1, `null` without groups. An error is `dsh-learn/invalid-input` and names the path inside the file. An open and a closed Go subtest of one test function are `not-allowed-together`, and the text names the function |
| `licence` of the step | Required for `transferred` and `adapted` from a track, `not-allowed-together` for `created`: name, copyright line and full text, 1–2 000 characters; default the one of the earlier draft. The source address holds the commit |
| `answerSamples` | Up to 20, each with `correct`, `path` and `languageProfileId`. For **each** language at least one correct that differs from the reference, and one wrong that runs. A language without them is `dsh-learn/invalid-input`, `required`, and the text names the language |
| Files of one language | At most 200 and 8 MiB together; code at most 256 KiB |

**Internal contract: the execution server.** This Task adds no call. It uses [`getStatus`](../../../docs/contracts/exercises.md#getstatus) before the runs, [`putRun`](../../../docs/contracts/exercises.md#putrun) with a `runId` that starts with `prep.` or `regrade.`, the kinds `unit-tests` and `program`, [`getRun`](../../../docs/contracts/exercises.md#getrun) and [`deleteRun`](../../../docs/contracts/exercises.md#deleterun). Runs are sent one at a time, so a learner who submits meanwhile waits for one foreign run at most. The first report decides the names: a missing or extra name is a failed check, not a technical failure.

**Runs of past attempts** are the long operation `attempt-recheck`; this Task builds it.

- **Start:** `learn_regrade_propose:check` answers with `operation` at once when the version has attempts with code, otherwise with `proposal` as in Task 30. There is no question before it: the runs are local, free and change nothing. The draft `check-correction` has passed `learn_module_write:check` before.
- **Work:** the server runs the stored snapshot of every graded attempt of this version of the step on the corrected tests, one run per attempt and one at a time, also of an attempt graded meanwhile. An exceeded limit is a result as in a submission.
- **Progress:** `partCounts` of `learn_course_read:operations`, one part per attempt, without a percentage. **Stop:** `learn_stop:operation`.
- **End:** the server checks the conditions again, writes the proposal with only the changed results and names it in `outcome.proposalId`. Then `learn_proposal_confirm` asks as usual. An attempt graded after that closes the proposal as `outdated` at the confirmation.
- **End without a proposal:** a stop, a restart of DSH (`host-restarted`), a technical failure of one run (`environment-error`, the attempt is named), or changed conditions (`conditions-changed`). All earlier results stay in force, as they do during the whole operation. Outcomes of single runs are not stored, so nothing is continued: the same call starts a new operation from the beginning and closes the old one as `restarted`.
- **Repeat:** one such operation per step. The same call returns the running one, afterwards its open proposal; another draft gets `dsh-learn/operation-state-conflict`. `environment-not-ready` is refused before the start.
- **Between two runs** the server reads choice and profile again. If the practice is switched off, or the profile that would run the code is no longer the one of the checked draft, the operation ends with `conditions-changed`; the run in progress is finished and dropped.

**Measuring.** The recorded runs took about 2 s in Python, 3–7 s in Go with the cache of the image and 4–17 s in TypeScript (8.9 s for the correct solution), so 20 attempts in TypeScript need about 3 to 6 minutes. This Task measures 1, 10 and 50 attempts per base language with a correct solution, and 10 that reach the time limit. The upper bound is the number of attempts times `timeLimitMs`; the agent names the expected time to the learner. The Task also measures the check of a lesson with one exercise in three languages; the agent names the expected time before the call.

**Lists:** none. **Events:** those of the operations above; a run of the preparation sends nothing to the panel.

## Dependencies

- Blocking: [Accept milestone 5: code and large materials](68-accept-code-large.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the drafts, reports, corrections, the refusal of a publication and the skill that this Task extends.
- Blocking: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) supplies the proof of the restrictions and the opened gate. Code that an agent wrote is as untrusted as the learner's, so it does not run before that.
- Blocking: [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) supplies the draft `check-correction`, the call `learn_regrade_propose:check` and the confirmation, which this Task extends with runs.
- Inherited: [Run and submit code in the panel](32-run-submit-code.md) supplies the runs with tests, the classification of outcomes and the step that shows the exercise; [Try code with an own input](57-trial-run.md) the run as a program that sets `trialRunSupported`; [Check code in a closed container](56-closed-container.md) the execution server and the profiles.
- Inherited: [Choose and install the optional execution build](31-execution-build-consent.md) supplies choice and readiness; [Build the course knowledge base and search it](47-course-knowledge-base.md) the shared record of a long operation, its reading and its stop; [Build a personal plan from the learner's sources](16-plan-from-sources.md) the plan that names the expected practice.
- Consumers: [Solve SQL exercises](51-sql-exercises.md) uses the same proof with the kind `query`; [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md) repeats the proof on other systems.

## Acceptance Criteria

- [ ] A module with code is published only after, for every language of every exercise, the reference and another correct solution passed, a wrong one ran and failed a test, the names matched and the reference needed at most half of the time, all on this computer (scenario 28, GENX-03–GENX-05, GENX-12–GENX-14).
- [ ] Without a yes no exercise with code is written although the environment is ready, and the module still has practice with a positive score. A failure of the environment is named, keeps the choice and replaces nothing by easier work; an unreachable goal is agreed with the learner (GENX-02, GENX-09, GENX-10).
- [ ] After two failed corrections the learner reads cause and options; finished lessons stay and no part of the module is shown as ready. A failure of the environment uses no correction (GENX-06, MOD-27–MOD-29).
- [ ] A change of the choice, of a profile or of the environment between check and publication prevents the publication and loses no draft. No run of the preparation appears as an attempt, in the points or in the history (GENX-07, GENX-08).
- [ ] A corrected test runs all past attempts of the version again as an operation with progress and stop, and its proposal holds only the changed results. A failure, a stop or a restart leaves every earlier result, and the same call starts anew. The measured times stand in the pull request (REGR-11, REGR-21).

## Testing

- Table-driven tests with a fake execution server: choice × readiness at plan, start and publication; every row of the table of proofs; the only wrong solution has a syntax error, an error while loading or an endless loop (refused); a language without samples of its own (refused); a missing, extra and repeated name; exactly half, just above half and the whole of the limit; a technical failure in each run; the counter of corrections with and without an operation; a repeat and two calls at once.
- Tests of the file with tests: not JSON, repeated name, unknown group, a Go file with an open and a closed subtest in one function (refused) and in two (accepted), `helper` on a file with tests, 201 files, a path out of the folder. The refusal names the place.
- A test that no answer of a tool, no event and no card holds a hidden test, a solution or an expected value.
- On an authorised disposable stand with real Docker and harmless code: for each base language one transferred, one adapted and one new exercise with a reference, an alternative and two wrong solutions; one exercise in two languages; one with groups (2 of 4 points and never 3.6); one weak test that a wrong solution passes and that must be refused.
- Service tests of `attempt-recheck`: no attempt, one and many; an attempt graded during the runs and after the proposal; a stop, a restart, a technical failure, a practice switched off and an updated profile in the middle; a changed step, a waiting replacement and a removed draft at the end; the same call and another draft while it runs.
- The measurement above, with computer, system and Docker version; macOS, Windows and ARM belong to Task 37.
- On the worker stand with a real model: a module of a programming course, read and solved in the panel; a history course prepared with practice switched off. A person judges whether an exercise teaches well. Run `pnpm run check`.

## Out of Scope

Installing and removing languages belongs to [Add and remove languages through the agent](35-languages-add-remove.md). SQL is [Solve SQL exercises](51-sql-exercises.md). [Solve data exercises](36-web-data-exercises.md) and [Solve HTML and CSS exercises](52-html-css-exercises.md) need no engine and are prepared without this Task. The dispute and the confirmation of a review stay in [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md).
