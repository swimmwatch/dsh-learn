# 57: Try code with an own input

**Stage:** Stage 4: practice with code execution

**Blocked by:** 32

**Issue:** #53

**Status:** needs-triage

**Sources:** [technical design](../../dsh-learn/technical-design.md) §6; [code practice](../../../docs/business-logic/code-practice.md#запуск-и-отправка-кода): CODE-01–CODE-03, CODE-12, CODE-18, CODE-21, CODE-24, CODE-27, CODE-36, CODE-39; [states of a run](../../../docs/business-logic/code-practice.md#состояния-запуска); ATT-13; contracts [`startTrialRun`](../../../docs/contracts/exercises.md#starttrialrun), [`getTrialRun`](../../../docs/contracts/exercises.md#gettrialrun); [screens](../screens.md) of the group below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** CODE-RUN, C-12

**Owns:** screens CODE-RUN; operations `startTrialRun`, `getTrialRun`

**Shares:** TD §6; screens C-12; rules CODE, ATT, LIMIT

**Tickets:** about 3–4.

## Context

[Task 32](32-run-submit-code.md) shows the code step and submits a solution. The trial run was part of it and became a Task of its own: it has its own operations, states and boards. The Exercism Test Runners cannot run a program with the learner's own input, so the trial run is a separate mode of the language profile.

## Goal

The learner runs the current code with an own input and sees what the program printed, or the exceeded limit, as often as wanted. A run spends no attempt, gives no points and stays available after the attempts are used up.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Technology.** The same local Docker Engine and the same prepared images of the Exercism Test Runners for Python, Go and TypeScript, a new container per run. The runner program itself does not take part: the container builds the learner's code and starts it as a program with the input. The editor is CodeMirror 6. This is software on the learner's computer, not the exercism.org service; no learner code leaves the computer. The runners are under the AGPLv3.
- **In the step:** «Запустить код», the field for the input, the output or the error, the pending state, the named limit.
- **Mode `program` of the three profiles** in the execution server: a build step apart from the start, so that a build error and a failed program are told apart, and the seventh control run, `trial-run`, with an input. If only this one fails, the profile is ready with `trialRun: false`, and the step has no such button for its language. `apiVersion` grows, as in Task 32. The three profiles get a new `languageProfileId` each, with the former one in `replaces`: only a new version makes an update run the control runs again, and the `trialRun: false` of an installed profile is never rewritten.
- **Gate.** The switch of [Task 32](32-run-submit-code.md) closes the run too. While it is closed, `startTrialRun` answers `limits-not-verified`, unless an earlier cause applies, and nothing reaches the execution server. No setting and no environment variable opens it; only a test passes the open value, and the stand uses the entry of its own from Task 32, which is not in the package. [Task 33](33-runner-unavailable-limits.md) opens it together with the proofs.
- Boards of `CODE-RUN` at 640 px: run pending `f0c9a63a-0f71-80d0-8008-f3372aa6ad43`, runtime error `6355b972-e08b-8059-8008-f1051e8bc2f1`, time exceeded `6355b972-e08b-8059-8008-f1051e8bc0e8`, input kept `6355b972-e08b-8059-8008-f1051e8bc249`; the button, the input and the output at rest are on `6355b972-e08b-8059-8008-f1051e8b5ff5` of `CODE`. Match density and shapes; only the palette differs, and the layout follows the width of the panel. 15 seconds and 256 MB on the boards are sample values.
- A board is missing for an exceeded memory limit: it follows the board of the time limit with «Превышен лимит памяти» (CODE-36).
- No open question of the owner blocks this Task. The run itself is decided (2026-12-24).

## Business logic

**Actors.** The learner writes code and input and presses the button; that is the whole decision. The plugin server refuses or passes on, the execution server builds and starts. The agent takes no part.

| Rules | What this Task does |
| --- | --- |
| CODE-01, CODE-02 | «Запустить код» is an action of its own with the current code and the learner's input, and shows output or error |
| CODE-03, ATT-13, CODE-21 | A run spends no attempt, gives no points and completes nothing; it works after the attempts are used up |
| CODE-39 | The button exists only for a language with `trialRunSupported`, which means that the reference solution of the exercise started as a program. Go needs `package main` for it. The mark is set by the preparation in [Task 34](34-executable-generation.md); fixtures set it here. In the answer of `getStep` it is true only if the stored mark is true and the profile that would run the code has `trialRun`; the stored mark does not change, and submitting stays open. Without a ready profile the stored mark is shown and `practice` closes the run with its cause. A run for a language without the mark is `dsh-learn/invalid-input` |
| CODE-24, CODE-09 | The input is saved by itself like the code and survives every error, a reload and a restart |
| CODE-12, CODE-27, CODE-40 | Which buttons are closed when: table below |
| CODE-18 | Output is plain text of limited length without control codes and paths of the container, never HTML; a cut is marked |
| CODE-36 | «Превышен лимит времени» and «Превышен лимит памяти», with what was printed before |
| CODE-08, CODE-23, LIMIT-05, LIMIT-06 | A new container without network. It gets the code and the auxiliary files of the exercise, never a test, an expected value or the reference solution |
| LIMIT-04 | The run gets the limits of time and memory of the exercise, the same as a submission |
| LIMIT-07 | A limit ends the container itself |
| TEACH-66 | The learner runs in the panel; the agent has no tool for it. The teacher's side is [Task 20](20-teacher-help.md) |
| LIMIT-13, LIMIT-18 | The gate: no learner code runs before the proofs of Task 33 |

Proposals among them, not confirmed by the owner: CODE-36, CODE-39, CODE-18, CODE-23, CODE-40, LIMIT-04, LIMIT-07, LIMIT-18, TEACH-66.

**States of a run** ([full table](../../../docs/business-logic/code-practice.md#состояния-запуска)). None costs an attempt.

| State | Event | New state |
| --- | --- | --- |
| Ready | «Запустить код» | Running, also while it waits in the queue |
| Running | `finished` | Output shown |
| Running | `compile-error`, `runtime-error` | Error shown; a runtime error also shows what was printed before |
| Running | `time-limit`, `memory-limit` | The limit is named, with what was printed before |
| Running | `not-started`, also after 10 minutes in the queue (proposal) | «Код не удалось запустить» |
| Running | Connection lost | The state is read; no output is invented |
| State is read | Answer | The state of the answer. Not found: ready, code and input kept |
| State is read | No connection | Still being read, a repeat is possible |
| Output, error, limit or a refused start shown | An edit of code or input | Ready |
| Output, error, limit or a refused start shown | «Запустить код» | A new run |
| Any | DSH restarted | Ready. The last run is gone, code and input stay |

**Buttons,** the table of Task 32 with the run:

| Moment | Run | Submit | Language | Reset | Edit |
| --- | --- | --- | --- | --- | --- |
| Nothing runs | open | open | open | open | open |
| A run in this panel | closed | closed | closed | closed | open |
| A submission is checked | closed | closed | closed | closed | open |
| Outcome of a submission unknown | open | closed | open | closed | open |
| Its state is being read | closed | closed | closed | closed | open |

**Edge cases.** Two panels on one step: the second run gets `dsh-learn/run-in-progress` and shows the running one; a run and a submission of different panels do not disturb each other, each has its own snapshot. A double press sends one `runId`. An empty input is allowed: a program that waits for more reads the end of the input. Code that only defines a function prints nothing, and the empty output is said in words, not shown as a failure. A program that ends with another code than 0 is a runtime error, a build that fails is a compile error, in Go too. Endless output is cut and marked, and the limit of time ends the run. The run is over before the panel asks: `getTrialRun` still knows the last run of each step.

**Different from Stepik.** The observed Stepik step had no run apart from the submission. The owner took it into the scope on 2026-12-24.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [TrialRunView](../../../docs/contracts/entities/practice.md#trialrunview) | `runId`, `languageProfileId`, `state`, `output`, `error`, `outputTruncated`; `table` is `null` for code | In the memory of the plugin server, the last run of each step. Never stored, gone after a restart |
| [CodeDraft](../../../docs/contracts/entities/practice.md#codedraft) | `stdin` | Stored with the draft of the step |
| [CodeLanguage](../../../docs/contracts/entities/practice.md#codelanguage) | `trialRunSupported`, `timeLimitMs`, `memoryLimitBytes` | Stored in the step version; read here |
| [CheckFile](../../../docs/contracts/entities/server-only.md#checkfile) | `helper`: the only files of the check that a run gets | Stored with the check, server only |
| [LanguageCapabilities](../../../docs/contracts/entities/practice.md#languagecapabilities) | `trialRun` | Part of the profile, written with the end of its control runs |

A run leaves no record: no submission, no attempt, no history, no diagnostics.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `startTrialRun` | Panel, RPC | All required, no defaults: `courseId`, `stepId`; `stepVersion`: the current one; `runId`: UUID, new for each press; `languageProfileId`: of this exercise, with `trialRunSupported`; `code`: not empty, up to 256 KiB; `input`: up to 64 KiB, may be empty | [TrialRunView](../../../docs/contracts/entities/practice.md#trialrunview) with `running`, also while it waits | `dsh-learn/practice-unavailable` with `reason`: name it, code and input stay. `dsh-learn/run-in-progress` with `runId`: read that run. `dsh-learn/step-version-outdated` with `currentVersion`: read the step. `dsh-learn/invalid-input` with `issues`. `dsh-learn/wrong-step-kind`: a defect of the panel. `dsh-learn/diagnostic-required` in an installed course whose diagnostic is not finished: the step is closed, nothing runs | No records. The same `runId` returns the same run. A new run replaces an ended one of the step. A refusal of the execution server after the answer is the state `not-started`, not an error |
| `getTrialRun` | Panel, RPC: on `trial-run`, after a broken stream, after a reload with the stored `runId` | `courseId`, `stepId`, `runId`, all required | [TrialRunView](../../../docs/contracts/entities/practice.md#trialrunview): `running`, `finished`, `compile-error`, `runtime-error`, `time-limit`, `memory-limit`, `not-started` | `dsh-learn/entity-not-found` with `entity: 'trial-run'`: restarted, replaced or never arrived; the form is ready, a new press takes a new `runId`. `dsh-learn/diagnostic-required` as above | None. Safe to repeat |

Full descriptions, the source of truth: [`startTrialRun`](../../../docs/contracts/exercises.md#starttrialrun), [`getTrialRun`](../../../docs/contracts/exercises.md#gettrialrun).

The panel keeps the `runId` in the `sessionStorage` of the tab until the run has ended. Without it the form is ready, and `dsh-learn/run-in-progress` names a run that still goes on.

**What the answer holds.** `finished`: the output, then the error stream if it is not empty. `compile-error`: no output, `error` with the message of the compiler. `runtime-error`: what was printed, `error` with the error stream. A limit: what was printed, `error` is `null`, the panel words it by `state`.

**Internal contract: the execution server** ([`putRun`](../../../docs/contracts/exercises.md#putrun)). This Task adds the kind `program` with `solutionPath`, `files` and `stdin` to the calls of Task 32. `runId` there is `trial.` and the `runId` of the panel. The answer is `program` with `phase`, `exitCode`, `stdout`, `stderr`, or a limit.

- In the container the files come first, then a build step whose output goes to the error stream, then a random mark, then the program with the learner's input. An end before the mark is `compile`, after it `run`. The build may not read the input. Build and program share the time limit.
- The [commands](../../../docs/contracts/exercises.md#команды-пробного-запуска) belong to the profile. Python: the solution is parsed, then started. Go: `go build` of the package, then the built file; `GODEBUG=goindex=0` is needed here too. TypeScript: the files lie in `/opt/test-runner/solution`, a folder in memory with the limits of `/solution`, because the build takes the settings and libraries of the Exercism runner from the folder above; `tsc --noEmit`, so the type errors are those of a submission, then `node --experimental-transform-types --disable-warning=ExperimentalWarning`, because the warning would stand in the output of every right run. `NODE_OPTIONS` of the profile raises the memory limit of Node above that of the container; otherwise Node ends itself and an exceeded memory looks like a runtime error.
- The folder is built as a whole, so that auxiliary files are seen.
- After the outcome is read the plugin server calls `deleteRun`. A run that a restart of DSH left behind is stopped and erased by the cleaning of Task 32.

**Events and lists.** The server sends `trial-run` with `runId` and `state` on every state; the panel then calls `getTrialRun`. There is no list, and a run does not enter the history of attempts.

**Used and extended operations.**

- `getStep` (Task 08): `trialRunSupported` as said at CODE-39; `practice` closes the run with the same cause as the submission.
- `saveDraft` (Task 12): this Task adds `stdin`, up to 64 KiB. A run does not wait for a save, it carries code and input itself.
- `resetDraft` (Task 21): new refusal `dsh-learn/run-in-progress`; the input stays after a reset.
- `watchChanges` (Task 05): this Task sends `trial-run`.

## Dependencies

- Blocking: [Run and submit code in the panel](32-run-submit-code.md) supplies the code step with the CodeMirror 6 editor, the saved code and input, the calls to the execution server and the gate.
- Inherited: [Check code in a closed container](56-closed-container.md) supplies the container with its restrictions and the three profiles, to which this Task adds the kind `program`; [Limit and count attempts](24-attempts-limits.md) the limit of attempts, which a run ignores.
- Consumers: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) proves the restrictions for this kind of run too and opens both actions; [Generate executable exercises with checked tests](34-executable-generation.md) sets `trialRunSupported` for an exercise; [Solve SQL exercises](51-sql-exercises.md) runs a query the same way.

## Acceptance Criteria

- [ ] In each of the three languages a run with an own input shows the output of the program and changes neither attempts nor points nor completion nor history, also after the attempts are used up (CODE-01–CODE-03, CODE-21, ATT-13).
- [ ] With the gate closed, as in a release, a run is refused with `limits-not-verified` and no container is created; no setting and no variable opens it (LIMIT-13, LIMIT-18).
- [ ] A build error, a program that ended with an error, an exceeded time and an exceeded memory are told apart in all three languages, and what was printed before stays visible (CODE-18, CODE-36).
- [ ] Code and input survive an error, a reload and a restart. A double press, a lost answer and a second panel lead to one run, and a run gone after a restart leaves the form ready (CODE-09, CODE-24).
- [ ] The states match the `CODE-RUN` boards, with keyboard and focus, in all four themes and with at least 3:1 contrast of borders, state and focus. While a run is pending only its indicator is visible, without the Play icon over it, and the tooltip matches the state (CODE-12, NAV-46).

## Testing

- Table-driven tests of the outcome on the recorded trial runs of Task 03: an input with an auxiliary file, a syntax error, a type error, an exception, an end with the code 1, time, memory, a TypeScript program that fills the heap, and Go without `main`, without Docker.
- Service tests with a fake execution server: a server of the former `apiVersion`: `unavailable` with the cause `environment-outdated`, no run is sent, no attempt is spent; the closed gate, each error code, the same and a new `runId`, two panels, a run beside a submission, a restart, a refusal after the answer, code and input at and beyond their limits.
- A test that the request to the execution server holds no test file, expected value or reference solution, and that a program that writes into the error stream or repeats messages of a compiler is still a run, not a build error.
- Component tests through `apply(ctx)`: the table of buttons, empty and long output, text with HTML and colour codes, a language without `trialRunSupported`, and one whose profile has lost the trial run.
- On an authorised disposable stand with its own entry, real Docker and harmless fixtures only: one run of each outcome per language at narrow and wide panel, one lost connection; compare with the `CODE-RUN` snapshots. Run `pnpm run check`. The evidence counts for the system it was taken on; the others belong to [Task 37](37-platforms-updates.md).

## Out of Scope

Submitting, points and what the learner sees of tests belong to [Run and submit code in the panel](32-run-submit-code.md); the proof of the restrictions, the words for each cause and the opening of the gate to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md); running a query to [Solve SQL exercises](51-sql-exercises.md); setting `trialRunSupported` to [Generate executable exercises with checked tests](34-executable-generation.md). A stop button for a run and a saved history of runs are not built.
