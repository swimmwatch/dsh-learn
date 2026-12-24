# 32: Run and submit code in the panel

**Stage:** Stage 4: practice with code execution

**Blocked by:** 24, 26, 31

**Issue:** #52

**Status:** needs-triage

**Sources:** [technical design](../../dsh-learn/technical-design.md) §1 (lines 8–16), §6 (lines 262–286); [code practice](../../../docs/business-logic/code-practice.md#запуск-и-отправка-кода): CODE, [what never reaches the browser](../../../docs/business-logic/code-practice.md#что-не-передаётся-в-браузер), [outcomes of a submission](../../../docs/business-logic/code-practice.md#исходы-отправки); [attempts](../../../docs/business-logic/attempts-scores-progress.md#попытки): ATT-17, ATT-30; [exercises](../../../docs/business-logic/exercises.md#общие-правила-заданий): EX-29–EX-37; contracts [`learn_stop:code-check`](../../../docs/contracts/exercises.md#learn_stopcode-check), [execution server](../../../docs/contracts/exercises.md#сервер-выполнения); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** CODE, C-12

**Owns:** TD §6; screens CODE, C-12; rules CODE; operations `learn_stop:code-check`

**Shares:** rules ATT, EX

**Tickets:** about 6.

## Context

The panel checks every exercise type that needs no engine, with attempts, limits and the best or last result. [Task 56](56-closed-container.md) built the local execution server with the Exercism Test Runners for Python, Go and TypeScript and proved them with control solutions; [Task 31](31-execution-build-consent.md) installs it for the learner. No code of the learner has run yet. Exercises with code come from fixtures until [Task 34](34-executable-generation.md) prepares them.

## Goal

In a programming step the learner writes Python, Go or TypeScript in the panel, submits it for the tests, and sees what failed. A submission with a result costs one attempt, and no error, restart or lost connection takes the code away.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Technology.** The editor is CodeMirror 6 with highlighting for Python, Go and TypeScript. A submission is checked by the Exercism Test Runner of its language in local Docker Engine: a new container per check from the prepared image, never a used one. This is software on the learner's computer, not the exercism.org service; no learner code leaves the computer. The runners are under the AGPLv3, the exercises of the Exercism tracks under the MIT licence.
- **The step:** condition with limits of time and memory, scoring, success condition, open tests; list of languages; editor; «Отправить на проверку»; result by tests; reset with a confirmation. «Запустить код» with input and output is [Task 57](57-trial-run.md); until then the step has no such button.
- **Gate.** The plugin server holds one switch in its code, closed in this Task. While it is closed, `getStep` and `submitAnswer` answer `limits-not-verified`, unless an earlier cause applies, and no run reaches the execution server. It is not a setting, and no environment variable opens it: only a test passes the open value when it creates the service. For the panel on the stand there is an entry of its own in the test tree: it is built from the same sources and passes the open value to the function that creates the service. The stand installs this build only for the checks with code. It is not part of the package, and the package check fails if the archive holds it. [Task 33](33-runner-unavailable-limits.md) opens it in the same pull request as the proofs. With it open, this Task works only with harmless fixtures on an authorised disposable stand.
- Boards of the `CODE` group at 640 px: normal `6355b972-e08b-8059-8008-f1051e8b5ff5`, submission pending `f0c9a63a-0f71-80d0-8008-f33755adc798`, status being read `f0c9a63a-0f71-80d0-8008-f3375996e701`, tests failed `6355b972-e08b-8059-8008-f1051e8bc197`, unknown outcome `6355b972-e08b-8059-8008-f1051e8b9510`, check failed `6355b972-e08b-8059-8008-f1051e8b9674`, attempts used up `6355b972-e08b-8059-8008-f1051e8b95c2`. Match their density and shapes; only the palette differs, and the layout follows the width of the panel. Of sheet C-12 this Task takes the programming part.
- Where boards and rules differ, the rules win: 15 seconds and 256 MB are sample values (LIMIT-04); «Тестируется через stdin → stdout» is shown only for an exercise that is checked that way; after a technical failure there is «Вернуться к коду» and no repeat of the same snapshot; there is no timer.
- A submission that ends with a compile error, a runtime error or an exceeded limit has no board of its own: it follows `tests-failed` with the kind of the error in words. A board is missing for the scoring text before sending ([screens](../screens.md#requirements-with-an-interface-and-no-screen)).
- Open questions, with the recommendation that applies until the answer: stopping a check from the panel ([question 40](../../../docs/business-logic/owner-questions.md#вопрос-40), only through the agent, there is no button); comparing the output of input-output programs ([question 57](../../../docs/business-logic/owner-questions.md#вопрос-57), not built here).

## Business logic

**Actors.** The learner writes and submits. The plugin server accepts, chooses the profile, counts points and filters what the learner sees. The execution server runs containers. The agent stops a check when the learner asks for it and explains results; it gives no points.

| Rules | What this Task does |
| --- | --- |
| CODE-35 | CodeMirror 6 highlights the language of the exercise |
| CODE-04, CODE-05, CODE-32, LANG-12 | A submission freezes code, language, profile, version of the step, of its formatting and of the check. Later edits change nothing in it, and it ends on its own profile |
| CODE-06, CODE-07, CODE-15 | Tests decide, not the agent and not the exit code. By default the maximum is given for all tests, otherwise 0 |
| CODE-14 | A partial point follows the groups of the exercise, never the share of passed tests |
| CODE-08, CODE-23, LIMIT-05, LIMIT-06 | Each check gets a new container without network, with only the files of the exercise and the solution |
| CODE-33, CODE-34, ATT-30 | A compile error and an exceeded limit of time or memory are results and cost an attempt, if the cause is established. An unknown cause is a technical failure and costs none |
| CODE-37 | An error of the build or of the loading that names the solution is the learner's. If it names only the test file, the known result of the reference solution on the same profile decides; it is run first if there is none. If it names no file, the reference is run again now, and the submission stays in checking. It passes: the learner's error, one attempt, without the text of the tests. It fails: a technical failure. The runner's own message about its failure, or an error without a message, is always a technical failure. Beyond errors: the first result without full points — a wrong answer, an error or an exceeded limit — counts only after the reference has passed on this profile and this computer; for an exceeded time within half of the limit. Until then the submission stays in checking. It fails: `checker-error`, no attempt, and the next submission tries it again. Full points do not wait for it. The process remembers a success until DSH is restarted or Docker or the profile changes |
| CODE-38 | A limit is checked before the report. The kind of error of a test follows the rules of the profile, not the status in the report |
| CODE-09, CODE-10 | Code per language is saved by itself and survives every error and a change of the language |
| CODE-11, CODE-25 | «Сбросить код» returns the initial code of the chosen language after a confirmation. Other languages, the input of a run and attempts stay |
| CODE-12, CODE-27, CODE-40 | Which buttons are closed when: table below |
| CODE-13, LANG-02 | The list holds only languages of the exercise that work now |
| CODE-16, CODE-17, CODE-31, EX-29–EX-34 | An unknown outcome is settled by asking about the same submission. A repeated delivery adds nothing, a late result after a recorded failure or stop is dropped |
| CODE-18 | Output is plain text of limited length without control codes, never HTML |
| CODE-19, CODE-20, CODE-29 | An open test shows its code, the message and what was expected and received. Of a closed test only number, passed or not and the kind of error leave the server. The output of an open test is sent only when its language has no closed test, otherwise it is `null`: the runners of TypeScript and Go put output of closed tests there. In Go the message is first separated from the output by the rules of the profile |
| CODE-41 | The code shown is `testCode` of the check version, never the code from a report. An open and a closed Go subtest may not share a test function, because its code holds both. [Task 34](34-executable-generation.md) refuses such a check when it is written; the fixtures of this Task are split the same way |
| CODE-22, CODE-26 | The learner can stop a check through the agent: no result, no attempt. A result written earlier stands |
| CODE-28, EX-36 | After a technical failure the learner returns to the code and sends a new submission |
| CODE-30 | Tools of the agent return no closed test here, and the instruction of the teacher says not to retell one. The dispute is [Task 30](30-solutions-and-corrections.md) |
| TEACH-66 | The learner submits in the panel; the agent has no tool that runs or submits code. The teacher's side is [Task 20](20-teacher-help.md) |
| ATT-17, EX-37 | One submission of an exercise at a time; it is graded by the check version that applies when it ends |
| LIMIT-13, LIMIT-18 | The gate: no learner code runs before the proofs of Task 33 |
| LIMIT-02 | Limits of time and memory stand in the condition before sending |

Proposals among them, not confirmed by the owner: CODE-36, CODE-34, CODE-37, CODE-38, CODE-39, CODE-07, CODE-10, CODE-13, CODE-14, CODE-18, CODE-20, CODE-41, CODE-23, CODE-25, CODE-26, CODE-40, CODE-29, CODE-30, CODE-31, CODE-32, LIMIT-18, EX-29, EX-30, EX-31, EX-32, EX-33, EX-37, TEACH-66.

Rules of the group in Task 57: CODE-01–CODE-03, CODE-21, CODE-24, CODE-36 and CODE-39, all about the run with an own input.

**States of a submission.** The common machine is that of [Task 21](21-choice-exercises.md). This Task adds:

| State | Event | New state | Attempt |
| --- | --- | --- | --- |
| Checking | All tests passed | Correct | one |
| Checking | Some tests failed, by a wrong answer or a runtime error | Partially correct or wrong, by the groups; the kind is named | one |
| Checking | Compile error, an error while the solution is loaded, a limit with an established cause | Wrong, 0 points, the kind is named | one |
| Checking | Server, image or profile gone, broken report, unknown cause | «Проверка не завершена» | none |
| Checking | Stopped through the agent | Draft with the same code | none |
| Checking | DSH or the execution server restarted | A found report is graded, a running check goes on; without either it is a technical failure | as the outcome |
| Unknown | «Получить результат» | State is read, then as the answer says | counted once |

**Buttons.** «Запустить код» joins this table in Task 57.

| Moment | Submit | Language | Reset | Edit |
| --- | --- | --- | --- | --- |
| Nothing runs | open | open | open | open |
| A submission is checked | closed | closed | closed | open |
| Outcome unknown | closed | open | closed | open |
| Its state is being read | closed | closed | closed | open |

«Следующий шаг» stays open in every row (EX-21).

**Edge cases.** Two panels: the second submission is refused with `already-checking` and shows the running one. The language is removed during a check: the check ends on its pinned profile; during writing: the code stays and the submission is refused. Endless output is cut and marked; the limit decides, not the cut. A solution that prints its input during a closed test shows nothing of it to the learner. The learner renamed the function: Go and Python give an error that names the test, TypeScript a failure of every test; all three are the learner's error. The solution ends the process: an attempt when a failed test is in the report, a technical failure when there is no readable report. A stop and a result arrive together: the first record counts.

**Different from Stepik.** Code is checked on the learner's computer (PRD line 339). A failure of the environment costs no attempt (PRD line 376).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CodeForm](../../../docs/contracts/entities/practice.md#codeform) with [CodeLanguage](../../../docs/contracts/entities/practice.md#codelanguage) | `languages` in the order of the author: `languageProfileId`, `solutionFileName`, `starterCode`, `timeLimitMs`, `memoryLimitBytes` | Stored in the step version, unchangeable |
| [CodeKey](../../../docs/contracts/entities/server-only.md#codekey) with [ExercismCheck](../../../docs/contracts/entities/server-only.md#exercismcheck) | `exerciseSlug`, `inputFiles`, `tests` with `number`, `name`, `visibility`, `groupId`, `referenceSolutionFiles` | Stored, server only |
| [OpenTest](../../../docs/contracts/entities/practice.md#opentest) | `number`, `name`, `testCode` | Derived from the check version; closed numbers are missing |
| [CodeDraft](../../../docs/contracts/entities/practice.md#codedraft) | `selectedLanguageProfileId`, `sources` | Stored as the draft of the step |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | `answer`, `runLanguageProfileId`, `runnerCheckId`, `state` with `stopped`, `failureReason`, `result` | Stored. The profile and the identifier of the check are written with the acceptance, before the container starts |
| [CodeCheckResult](../../../docs/contracts/entities/practice.md#codecheckresult) with [TestResult](../../../docs/contracts/entities/practice.md#testresult) | `outcome`, `compileMessage`, `tests` with `output`, `outputTruncated` | Stored in the result in its [short form](../../../docs/contracts/entities/practice.md#storedcodecheckresult), without closed content |
| [CheckDiagnostics](../../../docs/contracts/entities/server-only.md#checkdiagnostics) | `rawReport`, `environmentOutput`, `discardedResults` | A file in `diagnostics/checks/` outside the courses, no record; written after a technical failure or a dropped result, kept 7 days, at most 100 files; server only |

Points and success come from the groups of [GradingRule](../../../docs/contracts/entities/practice.md#gradingrule). The report on the execution server is erased only after the result is confirmed in the store, so a restart between the two can read it again.

**Change of the store.** No new table. This Task is the first to store `code` and adds its strict forms ([rule of the map](../map.md#boundaries-between-tasks)): `CodeForm` with its grading rule in `step_contents`; `CodeKey` with `ExercismCheck` in `exercise_checks`; `CodeDraft` in `drafts`, with `stdin`, which stays empty until Task 57; in `submissions` the answer, `runLanguageProfileId`, `runnerCheckId`, the state `stopped` and the short form of the result. It raises the `v` of these four tables, each with a translation that changes nothing, and the `generation` of the store ([Task 54](54-safe-storage.md)), also because `diagnostics/checks/` is a new place for files. `step_drafts` gets `code` in [Task 34](34-executable-generation.md), which opens the kind for the agent; `condition_variants` gets nothing, because code has no variant.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_stop:code-check` | Agent, at the learner's request; no question, because no attempt is lost and the code stays | `kind: 'code-check'`, `courseId`, `submissionId` from `AgentStepView.lastSubmission`, all required | [SubmissionView](../../../docs/contracts/entities/practice.md#submissionview): `stopped`, or the result or failure that was written earlier | `dsh-learn/invalid-input`: a submission of another type cannot be stopped. `dsh-learn/entity-not-found`: read the step | Writes `stopped` first, then stops and erases the container. A repeat returns the current state. The place in the limit is free again |

Full description, the source of truth: [`learn_stop:code-check`](../../../docs/contracts/exercises.md#learn_stopcode-check).

**The answer of this type.** `code`: `languageProfileId` and `code` of one language. Only spaces is `answer-empty`; a foreign language or more than 256 KiB is `answer-format`. The last refusal in the common order, `practice-unavailable` with `practiceReason`, is added here; what the panel shows for each cause belongs to Task 33.

**Internal contract: the execution server.** To the server of [Task 56](56-closed-container.md) this Task adds [`putRun`](../../../docs/contracts/exercises.md#putrun) with the kind `unit-tests`, [`getRun`](../../../docs/contracts/exercises.md#getrun), [`listRuns`](../../../docs/contracts/exercises.md#listruns), [`stopRun`](../../../docs/contracts/exercises.md#stoprun), [`deleteRun`](../../../docs/contracts/exercises.md#deleterun), the [table of outcomes](../../../docs/contracts/exercises.md#исход-запуска-и-результат) and the [recovery](../../../docs/contracts/exercises.md#восстановление-и-уборка). This Task raises `apiVersion`. An environment installed before is then `unavailable`, in the step `environment-outdated`, until it is brought to the new version: `learn_environment_change:update` of Task 35, before that Task `remove` and `install` of Task 31. The agent says so; nothing is replaced by itself.

- The identifier of a submission's run holds the number of the check version: a corrected check is another run of the same submission and still one attempt.
- One container works at a time, others wait in the order of acceptance. The plugin server waits with `getRun` and `waitMs` of up to 30 s. Only when a call gets no answer does it ask every 2 s, and after 60 s the submission fails with `environment-unavailable`. A run that outlives its time by 60 s is stopped and fails with `interrupted`; waiting in the queue ends after 10 minutes (proposals).
- A lost answer never leads to a run with another identifier.

**Reasons of a technical failure:** `environment-unavailable`, `report-invalid`, `checker-error`, `interrupted`, `host-restarted`. The panel names them in words.

**Lists:** none. Languages keep the order of the author, tests the order of their numbers.

**Events.** `submission` and `progress` as in Task 21. `practice` makes an open code step read its availability again.

**Used and extended operations.**

- `getStep` (Task 08): this Task adds the form with languages, `openTests`, and `practice` with its cause and the languages that work now.
- `saveDraft` (Task 12): code per language and the chosen language. A submission does not wait for a save, it carries the code itself.
- `resetDraft` (Task 21): `languageProfileId` is required for code. A used up limit does not close it for code.
- `submitAnswer`, `resolveSubmission` (Task 21): the answer `code`, its check, the state `stopped`. The operations themselves do not change.

## Dependencies

- Blocking: [Choose and install the optional execution build](31-execution-build-consent.md) supplies the installed environment and its readiness.
- Inherited: [Check code in a closed container](56-closed-container.md) supplies the execution server, the container with its restrictions, three checked profiles and the rules for reading their reports.
- Blocking: [Limit and count attempts](24-attempts-limits.md) supplies the limit, the place held by a running check and the history.
- Blocking: [Count the best or the last result and continue](26-best-or-last.md) supplies the counted result and the warning before sending.
- Inherited: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies the path of a submission; [Mark theory as studied and see progress](11-mark-studied-progress.md) the overlay of an unknown outcome; [Read a text step](08-text-step.md) the code block C-04 for tests and output.
- Consumers: [Try code with an own input](57-trial-run.md), [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md), [Generate executable exercises with checked tests](34-executable-generation.md), [Solve SQL exercises](51-sql-exercises.md), [Solve HTML and CSS exercises](52-html-css-exercises.md).

## Acceptance Criteria

- [ ] With the gate closed, as in a release, a submission is refused with `limits-not-verified`, no container is created and no attempt is spent; no setting and no variable opens it, and the delivered archive holds no entry that does (LIMIT-13, LIMIT-18). With it open, a submission is graded by the tests alone, with one attempt per result (CODE-04–CODE-07).
- [ ] For each of the three languages, a correct and a wrong solution, a compile error, an exception, a renamed function, an exceeded time and an exceeded memory give the outcome of the rules. The compile error and the limits cost an attempt; a lost server, a broken report and an unknown cause cost none (CODE-33, CODE-34, CODE-37, CODE-38, ATT-30).
- [ ] Code of every language survives an error, a reload, a restart and a change of the language. A double press, a lost answer, a restart during the check and a stop end in one submission with one outcome (CODE-09, CODE-10, CODE-16, CODE-17, CODE-22, CODE-26, CODE-31).
- [ ] No answer of the server to the browser or to the agent holds a closed test, its input, expected value, output or a path of the server, also not when the solution prints them and when open and closed tests of Go lie in one file (CODE-20, CODE-29, CODE-30, CODE-41).
- [ ] The states match the `CODE` boards, with keyboard and focus, in all four themes and with at least 3:1 contrast of borders, state and focus. A pending submission shows one indicator (CODE-12, NAV-46).

## Testing

- Table-driven tests of the classification on the recorded reports of the runners from Task 03, without Docker. Each case has an expected outcome and attempt; the critical ones: the Go cases with `oomKilled` and a report of a valid form, Go `exception-one-test` (missing tests), `missing-function` of all three, `import-exception` of Python and TypeScript, `hidden-output-wrong` and `deferred-output-wrong` of Go and TypeScript, `hard-exit` of Python and `exit-one-test` of TypeScript.
- Tests of the filter: a solution that prints the closed input, in a passed and in a failed test; no closed text in any RPC answer, event, tool answer or error.
- A test of the closed gate through every way to a submission, with a fake execution server that must receive nothing; the settings of the plugin and the variables it reads hold no key for it. A test of the archive that fails when the entry of the stand is put into it.
- Service tests with a fake execution server: a server of the former `apiVersion`: `unavailable` with the cause `environment-outdated`, no run is sent, no attempt is spent; each error code, a restart at each step between acceptance and `deleteRun`, a corrected check while an answer waits, a stop before, during and after the check, a wrong answer and an exceeded time where the reference passes, fails, and passes in more than half of the time (the test fails when the reference was not run before such a result), two panels, points by groups (2 of 4 and never 3.6).
- Component tests through `apply(ctx)`: the table of buttons, change of the language, reset with its confirmation, long output, text with HTML and colour codes.
- On an authorised disposable stand with its own entry, real Docker and harmless fixtures only: submissions in the three languages at narrow and wide panel, one lost connection, one restart during a check; compare with the `CODE` snapshots. Run `pnpm run check`. The evidence counts for the system it was taken on; macOS, Windows and ARM belong to Task 37.

## Out of Scope

The run with an own input belongs to [Try code with an own input](57-trial-run.md). The screen for an unavailable environment, the proof of the restrictions against hostile code and the restoration belong to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md); preparing exercises with tests to [Generate executable exercises with checked tests](34-executable-generation.md); further languages to [Add and remove languages through the agent](35-languages-add-remove.md). SQL is [Solve SQL exercises](51-sql-exercises.md), HTML and CSS [Solve HTML and CSS exercises](52-html-css-exercises.md), data without an engine [Solve data exercises](36-web-data-exercises.md).
