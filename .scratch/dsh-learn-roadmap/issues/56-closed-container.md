# 56: Check code in a closed container

**Stage:** Stage 4: practice with code execution

**Blocked by:** 03, 61

**Issue:** #50

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1.1; [technical design](../../dsh-learn/technical-design.md) §3, §6, §7; [code practice](../../../docs/business-logic/code-practice.md): ENV-09, ENV-10, ENV-22, ENV-23, ENV-33, CODE-08, CODE-23, CODE-38, LANG-01–LANG-03, LIMIT-01–LIMIT-06, LIMIT-12–LIMIT-15; contracts [execution server](../../../docs/contracts/exercises.md#сервер-выполнения), [container of one check](../../../docs/contracts/exercises.md#контейнер-одной-проверки), [reports of the base languages](../../../docs/contracts/exercises.md#отчёты-базовых-языков); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** PRD §9.1.1; TD §3, §6, §7; scenarios 23, 30; rules ENV, LANG, LIMIT, CODE, PLAT

**Tickets:** about 5.

## Context

[Task 03](03-execution-server-design.md) decided how learner code is checked: ready-made Exercism Test Runners in the local Docker Engine, a new container per check, with restrictions and without gVisor. Nothing of it is built. The server, the container and the three languages were part of [Task 31](31-execution-build-consent.md); together with the installation for the learner they made ten or more tickets, so they became a Task of their own. Like Task 45, it has no agent tool and no panel.

## Goal

The execution server checks a solution in Python, Go and TypeScript in a closed container on this computer and returns the outcome of every test. A language counts as ready only after the restrictions are proved in a container of the first language and its control runs gave the expected outcomes. No learner code leaves the computer.

## Scope

- **Technology.** The Exercism Test Runners for Python, Go and TypeScript in local Docker Engine: Linux containers on every system, a new container per check from an image pinned by its digest. This is software on the learner's computer, not the exercism.org service; no learner code leaves the computer. The container is an ordinary one with restrictions; gVisor is neither required nor offered. The runners are under the AGPLv3.
- **Execution server:** a process of its own on Node.js with a local socket or named pipe, a token and its state, and the typed client in the plugin server that all later Tasks call. Installing it, starting it with DSH and removing it as a program belong to Task 31.
- **Container of one check:** files in, runner, report out, one outcome, everything removed.
- **Check of the restrictions** on this computer, in the image of the first language. The program that tries them comes with the server and needs only what all three images have, because any of the three may be the first.
- **Three base profiles** with a digest per architecture, user, environment, limits, folder sizes, reading rules and six control solutions, with the numbers of Task 03. They declare `unitTests`; the seventh control run, `trial-run`, and with it the capability `trialRun` come with [Task 57](57-trial-run.md), until then it is `false`. `outputComparison` waits for [question 57](../../../docs/business-logic/owner-questions.md#вопрос-57).
- **Changes of profiles:** install, check, remove, remove everything, stop.
- No operation for the panel or the agent, no record in the store of DSH Learn, and no run of a submission: nothing here can execute learner code in a release.
- Solution and tests share one container, so a result can be forged on purpose. The owner accepted this on 2026-12-24 (LIMIT-09).

## Business logic

**Actors.** The plugin server is the only caller. The execution server alone talks to Docker. The learner and the agent meet the result only through Tasks 31, 32 and 57.

| Rules | What this Task does |
| --- | --- |
| ENV-33, ENV-23 | Runs the ready-made Exercism Test Runners locally; nothing is sent to an outside service |
| ENV-22 | No caller names an image, a command, a digest or a path of the computer: they come from the profile. Browser and chat cannot reach the server |
| ENV-09, ENV-10, LANG-02 | A profile is ready only after six real runs with the expected outcome: correct, wrong, compile or syntax error, exception in one test, time exceeded, memory exceeded |
| LIMIT-13, LIMIT-15 | After the first image is on the computer, every restriction is proved in a container of it, then come its control runs, then the other languages. One restriction that does not act stops here: no control run, no further download |
| LIMIT-01, LIMIT-12, LIMIT-14 | An ordinary container, an ordinary user, no additional rights and no way to get them |
| LIMIT-03, LIMIT-04, LIMIT-16 | Time, memory without extra swap, processor, processes, space, files, output and report are limited by the numbers of the profile; a request may only lower time and memory. `/dev/shm` is removed with `--ipc none`, message queues are closed with `--ulimit msgqueue=0:0`; `--shm-size 0` would not do it |
| LIMIT-05, LIMIT-06, CODE-23 | No network, no Docker, no device, no folder, variable or secret of the computer. Only the files of the request enter |
| LIMIT-07, LIMIT-08 | A limit or a stop ends the container with all its processes. Only resources with the mark of this installation are removed; a failed cleaning goes into the journal and changes no outcome |
| LIMIT-11, ENV-21 | A profile is installed only from the list that ships with the server; a package or an exercise cannot add an image |
| CODE-08 | A used container is never used again |
| CODE-07, CODE-38 | The outcome comes from the first matching sign: time, stop, memory, no report, bad report, report. The exit code alone decides nothing, and the kind of error of a test follows the profile, not the status |
| LANG-01, LANG-03, LANG-09, ENV-25 | Python, Go and TypeScript, each in a pinned version with a state of its own; one that fails leaves the others |
| PLAT-06–PLAT-08 | Linux containers on every system; Docker counts as available when it answers and `docker info` names Linux containers (`OSType`), because before the first image nothing can run. That a container really runs and is closed is what `isolationVerifiedAt` says; both are needed before a run; an image of another architecture is marked `emulated` and passes the same control runs |

Proposals among them, not confirmed by the owner: ENV-36, ENV-10, ENV-22, ENV-25, LANG-03, LANG-09, CODE-38, CODE-07, CODE-23, LIMIT-04, LIMIT-07, LIMIT-08, LIMIT-11, LIMIT-15, LIMIT-16, PLAT-06, PLAT-07, PLAT-08.

This Task owns no group of rules. ENV is carried out in [Task 31](31-execution-build-consent.md), CODE in [Task 32](32-run-submit-code.md), LIMIT in [Task 33](33-runner-unavailable-limits.md), LANG in [Task 35](35-languages-add-remove.md), PLAT in [Task 37](37-platforms-updates.md).

**Steps of `install-profile`.**

| Step | Event | Next |
| --- | --- | --- |
| `downloading` | Image is there, no installed profile has proved the restrictions yet | `verifying-isolation` |
| `downloading` | Image is there, the restrictions are proved | `control-runs` |
| `verifying-isolation` | Every restriction acts | `control-runs`, and `isolationVerifiedAt` is set |
| `verifying-isolation` | One does not act | `failed` with its name; `isolationVerifiedAt` stays `null` |
| `control-runs` | Six expected outcomes | Finished, the profile is `ready` |
| `control-runs` | Another outcome | `failed`, the profile is `error` with the solution that differed |
| Any | `stopChange` | `stopped`; what is downloaded stays |
| Any | The server restarted | `failed` with the reason; a repeat is a new change and loads no finished layer again |

**Outcome of one check,** in this order ([table](../../../docs/contracts/exercises.md#предел-раньше-отчёта)): stopped by the time limit; stopped by request; Docker marks a memory shortage; no report; a report that is not JSON, of a wrong form or too large; the report itself.

**Edge cases.** Go writes a valid report although a limit of memory was exceeded: the mark of Docker counts. Node stops at its own memory limit before the container does: the TypeScript profile raises that limit. The cache of the Go image is read-only and needs `GODEBUG=goindex=0`: without it a right solution fails as soon as its files are older than two seconds. Go leaves out the tests after a panic, and `taskIdsEnabled` adds some of them as not executed: they are removed from the report as missing. `docker cp` cannot read a folder in memory: the container writes the report into its output before it ends. Docker changed its version: `isolationVerifiedAt` is `null` until a `verify` or an `install-profile` proves the restrictions again; the plugin server starts it (Task 31, ENV-36). A control run takes its place in the same queue as the runs of the learner: one container works at a time. The digest is no longer served: `failed` with that reason, never another image. The disk is full: `no-space`. A foreign container has a similar name: only the mark of this installation counts.

**Different from Stepik.** Stepik checks on its own servers. Here the computer of the learner checks (PRD line 339), so the server proves its own restrictions before it trusts them.

## Data

No record in the store of DSH Learn: `execution_environment` and `language_profiles` come with Task 31. The execution server keeps its own state in its own folder. Its [types](../../../docs/contracts/exercises.md#типы-сервера-выполнения) are internal; no view refers to them.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| `RunnerStatus` | `apiVersion`, `serverVersion`, `docker`, `isolation`, `isolationVerifiedAt`, `profiles`, `activeRuns`, `changeId` | Derived at the call. `isolation` names each of the 13 restrictions exactly once; `isolationVerifiedAt` is `null` when one is not proved, and also, without a failed check, when Docker has another version than at the proof |
| `RunnerIsolationCheck` | `limit`, `passed`, `detail` | Kept by the server with the version of Docker it was proved on |
| `RunnerProfile` | `languageProfileId`, `state`, `reason`, `imageDigest`, `architecture`, `emulated`, `limits`, `verifiedAt` | Kept by the server; everything but state, reason and time ships with it |
| `RunnerChange` with `RunnerControlRun` | `changeId`, `request`, `state`, `step`, `controlRuns`, `reason` | Kept by the server. One runs at a time |
| `RunnerResult` with `RunnerReportError` | `kind`, for a report `phase`, `source`, `solutionText` | The answer of one check, not kept here |
| [ExercismReport](../../../docs/contracts/entities/server-only.md#exercismreport) with [ExercismTestReport](../../../docs/contracts/entities/server-only.md#exercismtestreport) | `version`, `status`, `message`, `tests` with `name`, `status`, `failure`, `message`, `output` | Read from `results.json`; `failure` is set by the rules of the profile. Never sent to the browser |

Containers, images and folders carry the mark of this installation. The token is created by the plugin server at each start of the execution server and lies in the credential service of DSH.

## Contract

This Task owns no operation: neither the panel nor the agent calls the execution server ([catalogue](../../../docs/contracts/operations.md#операции-по-задачам)). It builds this part of the [internal contract](../../../docs/contracts/exercises.md#сервер-выполнения):

| Call | Input | Answer | Errors | Repeat |
| --- | --- | --- | --- | --- |
| [`getStatus`](../../../docs/contracts/exercises.md#getstatus) | None; also needs the token | `200`, `RunnerStatus`; the client waits 2 s | `unauthorized` | Safe |
| [`putChange`](../../../docs/contracts/exercises.md#putchange) | `changeId`: UUID of the plugin server; `install-profile` or `remove-profile` with `languageProfileId` from the list of the server; `verify`, which needs an installed profile, otherwise `profile-not-found`; `remove-all`. A removal waits for active runs | `202`, `RunnerChange`; a known one `200` | `profile-not-found`, `change-in-progress`, `docker-unavailable`, `no-space` | The same change |
| [`getChange`](../../../docs/contracts/exercises.md#getchange) | `changeId`; `waitMs`: 0–30 000, default 0 | `200`, `RunnerChange` | `change-not-found` | Safe |
| [`stopChange`](../../../docs/contracts/exercises.md#stopchange) | `changeId` | `200`, `RunnerChange`; a started removal goes on and stays `running` | `change-not-found` | The current state |

- **Access** ([section](../../../docs/contracts/exercises.md#доступ-и-транспорт)): HTTP/1.1 over a Unix socket in a folder with the rights `0700`, or over a Windows named pipe; no network port. The path of a socket is at most 100 bytes, otherwise it lies in the temporary folder of the user. Every call carries the token, compared in constant time; the token never enters an argument, a journal, a container or an answer. Addresses start with `/v1`; `getStatus` names `apiVersion`, here 1, and its own address and form never change. A Task that adds a call, a kind of run or a profile to the delivered list raises it: 32, 57 and 51. A body is JSON up to 16 MiB.
- **Container** ([seven steps and the restrictions](../../../docs/contracts/exercises.md#контейнер-одной-проверки)): read-only root; `/solution`, `/output` and `/tmp` in memory with limits of space and files, which count towards the memory; files enter as a `tar` stream; the Docker journal is off; both streams are read up to `outputBytes`, the report up to `reportBytes`.
- **Reports** ([rules of the three languages](../../../docs/contracts/exercises.md#отчёты-базовых-языков)): they set `phase`, `source`, `solutionText`, `failure`, `message` and `output`, remove control codes and paths of the container, and belong to the digest. A new image is a new profile with rules taken again.
- **Network:** only `install-profile` uses it, and only for a digest of its own list.
- **Errors** ([table](../../../docs/contracts/exercises.md#ошибки-сервера-выполнения)): a message in English without token, path or content of a file.

`putRun`, `getRun`, `listRuns`, `stopRun`, `deleteRun` and the queue come with [Task 32](32-run-submit-code.md), the kind `program` with [Task 57](57-trial-run.md), the kind `query` with [Task 51](51-sql-exercises.md). The container and the outcome built here serve all of them.

**Lists and events:** none.

## Dependencies

- Blocking: [Decide the code structure](61-code-structure.md) supplies the folders, layers, import boundaries and rules for code this server follows.
- Blocking: [Close the open questions of the execution server](03-execution-server-design.md) supplies the server with its access, the numbers and digests of the three profiles, the recorded runs as fixtures and the treatment of `/dev/shm`.
- Consumers: [Choose and install the optional execution build](31-execution-build-consent.md) installs the server and the languages through `putChange`; [Run and submit code in the panel](32-run-submit-code.md) adds the runs of submissions; [Add and remove languages through the agent](35-languages-add-remove.md) adds, updates and removes languages through the same change.
- Not in this Task: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) proves every restriction against hostile code in all three profiles and opens running and submitting. Until then only fixtures and control solutions run here.

## Acceptance Criteria

- [ ] Each of the three languages becomes ready only when its six control runs gave the expected outcomes; another outcome leaves this language in `error` with the reason and the others as they were (ENV-09, ENV-10, ENV-25, LANG-09).
- [ ] Whichever language is installed first, all 13 restrictions are proved in a container of it before its control runs. With one restriction removed the change fails with its name, no control run starts and no other image is downloaded (LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-14–LIMIT-16).
- [ ] The recorded reports of the three runners give the outcome, the kind of error and the place of the error that the contract names, and an exceeded limit wins over a report of a valid form (CODE-07, CODE-38).
- [ ] On a computer without any image Docker counts as available and the first installation starts; after another version of Docker no run starts before a new proof (PLAT-07, ENV-36). A call without the token or with another one is refused, no network port is open, and no request can name an image, a command or a path of the computer (ENV-22, LIMIT-11).
- [ ] After a check, a stop, a failure or a restart nothing of the check is left, and foreign containers, images and volumes are untouched. An interrupted installation loads no finished layer again (CODE-08, LIMIT-07, LIMIT-08).

## Testing

- Table-driven tests of the reading rules and of the order of outcomes on the recorded reports of [Task 03](03-execution-server-design.md), without Docker: every recorded case with its expected outcome, above all a valid report after a memory shortage, missing tests after a panic, a build error that names only the test, a process that ended itself, a report without JSON.
- Tests of the server with a replaced Docker: access, each error code, a second change, a repeat with the same identifier, a stop and a restart in every step, a body and a path beyond their limits.
- On an authorised disposable stand with real Docker and harmless solutions: the 18 control runs; the installation started with each of the three languages; one restriction removed on purpose; a write into `/dev/shm` and a new message queue, both refused in each image; a Go solution whose files are older than two seconds; an interrupted download; `remove-all` beside a foreign container and image.
- The evidence names system, architecture and version of Docker and counts for them only. macOS, Windows, ARM and emulation are proved in Task 37. Run `pnpm run check`.

## Out of Scope

The question to the learner, the installer and the records belong to [Choose and install the optional execution build](31-execution-build-consent.md); submissions, their points and what the learner sees to [Run and submit code in the panel](32-run-submit-code.md); the learner's own input to [Try code with an own input](57-trial-run.md); hostile code, the gate and the restoration to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md); updates and further languages to [Add and remove languages through the agent](35-languages-add-remove.md); a copy of the images or an image for ARM is a decision of Task 03.

## Comments

- 2026-12-25 UTC — Claimed on `task-dsh-learn-roadmap-56`. Sole Session for all stages: `dsh-learn-roadmap-56`.
