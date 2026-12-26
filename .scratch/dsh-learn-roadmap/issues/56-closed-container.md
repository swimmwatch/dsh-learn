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

**Outcome of one check,** in this order ([table](../../../docs/contracts/exercises.md#предел-раньше-отчёта)): deadline reached while the check is active and ordinary Docker stop of its exact owned container is confirmed; stopped by request; Docker marks a memory shortage; no report; a report that is not JSON, of a wrong form or too large; the report itself. Already-known natural completion is not a timeout; an unknown deadline stop is a technical interruption. A timeout does not decide learner contribution or attempt consumption.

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
- [ ] Whichever language is installed first, all 13 restrictions are proved in a container of it before its control runs. With one restriction removed the change fails with its name, no control run starts and no other image is downloaded (LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-14–LIMIT-16). Go uses explicit execution permission only in its existing bounded `/tmp`; `/solution` and `/output` stay `noexec` and all other language settings stay unchanged. A successful fixed compile/run is not qualification: Go-first still needs 13 restrictions under this exception, six fixed controls and confirmed exact cleanup.
- [ ] The recorded reports of the three runners give the outcome, the kind of error and the place of the error that the contract names, and a confirmed limit wins over a report of a valid form (CODE-07, CODE-38). A still-active deadline with confirmed native Docker stop yields timeout; already-known natural completion and an unknown stop do not. Assess learner contribution and attempts separately.
- [ ] On a computer without any image Docker counts as available and the first installation starts; after another version of Docker no run starts before a new proof (PLAT-07, ENV-36). A call without the token or with another one is refused, no network port is open, and no request can name an image, a command or a path of the computer (ENV-22, LIMIT-11).
- [ ] After a check, a stop, a failure or a restart nothing of the check is left, and foreign containers, images and volumes are untouched. An interrupted installation loads no finished layer again (CODE-08, LIMIT-07, LIMIT-08).

## Testing

- Table-driven tests of the reading rules and of the order of outcomes on the recorded reports of [Task 03](03-execution-server-design.md), without Docker: every recorded case with its expected outcome, above all a valid report after a memory shortage, missing tests after a panic, a build error that names only the test, a process that ended itself, a report without JSON.
- Tests of the server with a replaced Docker: access, each error code, a second change, a repeat with the same identifier, a stop and a restart in every step, a body and a path beyond their limits.
- On an authorised disposable stand with real Docker and harmless solutions: the 18 control runs; the installation started with each of the three languages; one restriction removed on purpose; a write into `/dev/shm` and a new message queue, both refused in each image; a Go solution whose files are older than two seconds; an interrupted download; `remove-all` beside a foreign container and image.
- The evidence names system, architecture and version of Docker and counts for them only. macOS, Windows, ARM and emulation are proved in Task 37. Run `pnpm run check`.

## Out of Scope

The question to the learner, the installer and the records belong to [Choose and install the optional execution build](31-execution-build-consent.md); submissions, their points and what the learner sees to [Run and submit code in the panel](32-run-submit-code.md); the learner's own input to [Try code with an own input](57-trial-run.md); hostile code, the gate and the restoration to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md); updates and further languages to [Add and remove languages through the agent](35-languages-add-remove.md); a copy of the images or an image for ARM is a decision of Task 03.

## Preparation

### Facts from the project

- **Product and design.** [PRD §9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики), lines 336–352, makes local execution optional, requires real checks for Python, Go and TypeScript, and does not add installation controls to the panel. This Task supplies the runner portion of [scenarios 23 and 30](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части), lines 449 and 456, not onboarding, installation or platform acceptance. Screens, snapshots and components: N/A. This Task's `Designs` line is explicit; the [revision 2295 design package](../../design-remaining-2084/coding-agent-current/README.md), lines 5–13, and [ownership map](../screens.md#screen-groups), lines 37–39 and 58, assign the related groups and C-12 to other Tasks. [DESIGN.md](../../../DESIGN.md#practice-code), lines 357–360, calls the depicted limits fixtures, not product defaults.
- **Ownership.** [TD §3](../../dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки), lines 45–65, and [§11](../../dsh-learn/technical-design.md#11-открыто-перед-реализацией), lines 437–443, separate the optional build and process admission (Task 31) from this server and typed client. [ADR 0003](../../../docs/adr/0003-local-practice-execution-boundary.md#граница-локального-выполнения-программной-практики), lines 3–5, and the [internal contract](../../../docs/contracts/exercises.md#сервер-выполнения), lines 2493–2513, leave grading and attempts to the plugin, Docker and normalized reports to the execution server. No product route, tool, learner submission or Learn store record is added here. Task 32 owns the submission and queue API; Task 33 owns the release gate and full per-profile/per-mode proof; Tasks 37, 51 and 57 own platform acceptance, SQL and trial runs respectively.
- **Current main and reusable seams.** [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 3–29 and 58–62, assigns plugin-side ownership to Host `practice`, keeps composition thin and credentials and Node out of shared/client code. The built Host entry registers only `dshLearn` ([source](../../../packages/learn/src/host/index.ts), lines 8–23); [its integration test](../../../tests/integration/host-service.test.ts), lines 9–28, covers native install/dispose in an in-process Cordis context with no Learn store. The [Typert fixture](../../../docs/RPC-BUILD.md#grow-the-fixture-not-the-product-archive), lines 12–16, is for the DSH-facing RPC seam, not this internal IPC. Use the existing test runner and fixture conventions: archived report cases, the server/client over local IPC with fake credentials and a substituted Docker boundary, then the authorized disposable real-Docker check. The [stand guide](../../../docs/TEST-STAND.md#offline-verification), lines 20–40, distinguishes offline tests from runtime evidence. No model or browser is needed for this slice.
- **Local protocol and actual DSH API.** [Access](../../../docs/contracts/exercises.md#доступ-и-транспорт), lines 2515–2522, specifies HTTP/1.1 over a private Unix socket or Windows named pipe, no network listener, 100-byte socket-path limit, 16 MiB JSON limit and authentication even for status. [Operations](../../../docs/contracts/exercises.md#операции-сервера-выполнения), lines 2664–2682 and 2801–2842, give `getStatus`, `putChange`, `getChange` and `stopChange`; `/v1` has no submission routes here. The installed CLI manifest (`@deepseek-ai/dsh/package.json`, lines 2–4) identifies `0.3.0-rc.4`. Its shipped `dsh-credentials/src/index.ts`, lines 205–208 and 245–290, declares `ctx.credentials`, `readRecord`, `describeRecord`, `modifyRecord` and `deleteRecord`; the package README, lines 65–83, documents the owner/id key. Use a project-owned record, a fresh token per execution-server start and the contract's private child handoff, not argv, environment, diagnostics or container files ([Integrations](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–36). `dsh-user-approval/src/index.ts`, lines 225–261, requires an open turn, grants only `allowed-once` and fails closed without an answerer. This is source evidence, not proof of unattended launch or private handoff; do not infer either from the native API or reuse a grant.
- **Container and profile evidence.** The [container contract](../../../docs/contracts/exercises.md#контейнер-одной-проверки), lines 2844–2869, and [TD §7](../../dsh-learn/technical-design.md#7-ограничения-ресурсов-и-безопасность), lines 348–369, specify fresh non-root ordinary Docker, disabled network and privilege escalation, read-only root, no host folders or secrets, bounded `tmpfs` and streams, no Docker logs. Files enter as `tar`; the report leaves before `tmpfs` disappears. [Research](../../../docs/research/exercism-test-runners.md#что-запускалось), lines 5–23 and 33–42, names the exact three tested digests, runner licenses and original Linux/amd64 Engine 29.10.2 evidence. [Task 03's bounded repeat](03-execution-server-design.md#bounded-repeat-on-the-existing-engine), lines 256–268, measured on Engine 29.1.3: Python 15 s/512 MiB, Go 20 s/1 GiB, TypeScript 40 s/1 GiB, all 1 CPU/256 processes with no extra swap; it records per-directory and stream/report candidate caps. Its 18 comparisons were nine checks plus nine trials, not this Task's six controls per language. Neither archive proves this server, limit enforcement under load, minimum hardware or other platforms.
- **Reports and recovery.** [Outcome priority](../../../docs/contracts/exercises.md#предел-раньше-отчёта), lines 2903–2916: time, stop, Docker OOM, missing report, invalid/oversized report, valid report. A valid Go report can follow OOM; exit code alone is not a verdict. [Language rules](../../../docs/contracts/exercises.md#отчёты-базовых-языков), lines 2918–2953, cover absent Go tests after panic, Go's read-only cache setting and TypeScript's higher Node heap ceiling; the [report DTOs](../../../docs/contracts/entities/server-only.md#exercismreport), lines 405–446, distinguish raw server reports from plugin-side matching and grading. Reused the read-only [archive checker](../../experiments/exercism/check_rules.py) during preparation: `79 reports, 0 mismatches`. That is not production-parser or Docker evidence; the older live probe overwrites its output ([experiment index](../../experiments/README.md#exercism), lines 18–33). [Recovery and cleanup](../../../docs/contracts/exercises.md#восстановление-и-уборка), lines 3008–3014, prohibit touching foreign resources or replaying a check to guess its lost outcome.

### Decided by Dot

- **Readiness (ENV-10/25/36, LANG-03/09, LIMIT-15/16, PLAT-06–08).** Follow the existing `docker.available`/`isolationVerifiedAt`/profile split: `docker info` reporting Linux works before the first image, but is not proof of enforcement. In the first installed language, prove all 13 restrictions before any of its controls or another download; a failed restriction names the failure and stops that sequence. Use Task 03's approved ordinary Docker configuration, including disabled shared memory and message queues, and its measured profile settings as the test baseline, not the editor's examples or release-wide minima. Run six distinct controls per language (18 total); a control mismatch affects only that profile. A Docker version change invalidates the proof; re-verification of restrictions does not download images or rerun already successful controls. Emulation needs a separately verified profile, not a fallback. These choices separate availability, proof and profile readiness without promising unmeasured platform support. See [practice rules](../../../docs/business-logic/code-practice.md), lines 46–65, 139–147, 327–345 and 444–446, and [status and change contracts](../../../docs/contracts/exercises.md#getstatus), lines 2680–2682 and 2801–2815.
- **Authority, limits and ownership (ENV-22, CODE-23, LIMIT-04/07/08/11).** Only the typed plugin-server client calls the authenticated local server; only `install-profile` may fetch an exact shipped digest. Neither caller data nor a course chooses a command, image or host path; requests cannot raise the profile's time or memory ceilings. Stop the container, not just its waiter. Serialize changes, make a repeated UUID refer to the same change, leave a started removal running, and fail interrupted changes truthfully on restart without re-downloading finished layers. Remove only objects proven to belong to this installation; record cleanup failure without replacing the outcome. This preserves the agreed trust and ownership boundaries without a new permission mechanism. See [change contract](../../../docs/contracts/exercises.md#putchange), lines 2801–2842, and [container and cleanup](../../../docs/contracts/exercises.md#контейнер-одной-проверки), lines 2844–2865 and 3008–3014.
- **Classification and later work (CODE-07/38, Q57).** Classify by the agreed priority and pinned profile, not a generic `fail` or process status. An attributed error is not automatically an infrastructure failure, and a normalized report is not a grade. Keep raw report text inside the server side; [the existing display rule](../../../docs/contracts/exercises.md#исход-запуска-и-результат), lines 2955–2985, handles uncertain open-test attribution later. Carry forward Task 03's [Q57 decision](03-execution-server-design.md#decided-by-dot), lines 187–193: compare expected output outside the solution container for that future check, but do not add `outputComparison` or advertise it now. Keep `trialRun: false` until Task 57 and no learner execution here. This preserves the existing trust boundary and adds neither a route nor a capability.

### Owner answers

- No new owner-only question. The existing [owner decision](../../../docs/business-logic/README.md#решения-от-2026-12-24), lines 71, 223 and 238, requires ordinary local Docker with real restrictions and accepts that the shared-container test report is not tamper-proof. Task 03's [owner answer](03-execution-server-design.md#owner-answers), lines 195–199, permits ordinary Engine-generated metadata for harmless fixtures only; it is not permission to read host data, use real learner code, change isolation or claim release readiness. The current instruction keeps that narrow scope. [Glossary](../../../GLOSSARY.md#language), lines 83–101, and ADR 0003 already distinguish choice, readiness, profile, trial and grading; neither needs a change.

### Owner answer: ordinary deadline attribution (D6)

- 2026-12-26 07:43 UTC (10:43 MSK) — The owner answered the question asked at 02:10 UTC: «Да, обычная семантика Docker (рекомендую)». Use ordinary Docker stop confirmation for the exact owned check still active at its deadline; already-known natural completion and unconfirmed stop do not count as timeout. The reason is to classify the server's ordinary operational observation without requiring a separate causal signal receipt; learner contribution and attempts retain their own evidence rule. This is the owner's decision, not a physical result. [Ticket 39](../../dsh-learn-roadmap-56/issues/39-ordinary-deadline-evidence.md) bounds implementation and tests.
- Clarification of the same answer: the owner was told a concurrent natural exit cannot be causally distinguished. Exclude terminal completion already known before dispatch, not every possible concurrent exit. With exact owned running and terminal observations around a successful ordinary stop, do not require a separate Engine status code or request-correlated event. Error or uncertainty still means no timeout. This is not a second decision and does not change attempt accounting.
- Preserve verified `3c64c70239264038722753fcc8f01830072859c1` and `31f2259f590f9135cfafadef6406cd49a353a7b6`. Publish the D6 plan for Dot's direct reading before implementation. Fixed deadline controls are not evidence of ordinary D6. Implementation and route checks still block full qualification, PR, main merge and lasting-stand update.

### Open Go qualification evidence

- 2026-12-26 05:04 UTC — The candidate `67f2ac2722a8648c289081df1df309ff27588197` retains unchanged runner profiles and container settings from `0d252d0`. All three configured tmpfs (`/solution`, `/output`, `/tmp`) specify `rw,size,nr_inodes,mode=1777` without an explicit execution option. The saved Go cold diagnostic reports effective `noexec` for `/tmp` and `permission denied` at execution; no saved effective Go mount flags for `/solution` or `/output` were found. Capacity, flags sent to Docker, and the shipped `run.sh` changing into the solution directory do not establish where the prebuilt runner executes compiled tests.
- A later passive same-pin observation at that SHA confirmed effective `rw,nosuid,nodev,noexec,relatime` on all three existing Go workspaces: `/solution`, `/output`, `/tmp`. It ran no compiled program; the owned container was removed and pre/post inventories matched. Compilation followed by native execution from these paths is blocked under the observed flags; whether the shipped runner uses one of those paths was not established. No equivalent installed utility for the fixed IPC check has been confirmed.
- **Owner answer, 2026-12-26 07:45 UTC (10:45 MSK)** — To the question asked at 05:08 UTC, the owner replied «Да, разрешить exec только в /tmp Go». The cold diagnostic reached native launch and received `permission denied`; ordinary compiled Go execution needs permission in its existing bounded `/tmp`. Keep `/solution` and `/output` `noexec`, other languages and all existing limits, user, capabilities, read-only root, network and lifetime unchanged. No extra mount, privilege, loader or runtime. [Ticket 41](../../dsh-learn-roadmap-56/issues/41-go-bounded-tmp-exec.md) scopes the change and verification; no permission has been changed in code or on the Engine. This does not change the separate D6 answer.
- On this Linux x86_64 / Docker 29.1.3 scope, Python and TypeScript have 12/18 physical controls combined and 2/3 first-language orders at their recorded exact revisions. Go-first stopped at `isolation:disk` before controls. Neither Go readiness nor ordinary D6 is resolved. No new physical run, PR, main merge or lasting-stand update.
- Go feasibility only: at `72d1f101628da16791651cfe495f59c6966c2780`, fixed cold-cache compile/run exited 0 in 9.623 seconds of the 20-second budget; only Go `/tmp` allowed execution, and exact cleanup restored the baseline. This is not qualification. [42](../../dsh-learn-roadmap-56/issues/42-go-fixed-ipc-compatibility.md) scopes the remaining fixed IPC work for Dot's direct reading. No further Go run before the checked residual and D6/41 integration gate.

- 2026-12-26 08:50 UTC — Go-first passed once on `a44b82f3750419220a97bcf8a8014d7291376fb5` (tree `79dfc905c3e7287dcef857e477a3cc94068fbf07`), with the D6, Go `/tmp` and Go IPC corrections together. On Ubuntu 26.04.1 LTS Linux x86_64 / Docker Engine 29.1.3, the exact Go profile reached `ready`: 13/13 restrictions, 6/6 fixed controls, 84.322 seconds for the test, exit 0. Typed `remove-all` finished; all nine exact owned containers were removed and container, image and volume inventories matched the baseline. This completes the fixed-control matrix across the three recorded revisions (18/18 controls, 3/3 first-language orders), not physical evidence for ordinary D6 or completion of all product checks.
- Decided by Dot for that one run: D4/T3 permit the normal `install-profile` pull of only the exact shipped Go digest (`sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565`); the no-download constraint still applies to the feasibility program and IPC helper, and container networking remains disabled. The native installation continued successfully after pull, and one Engine pull event for that digest was observed. Downloaded layers and registry traffic were not measured; the image inventory was unchanged. Do not repeat this run merely to count the result again.

## Comments

- 2026-12-25 UTC — Claimed on `task-dsh-learn-roadmap-56`. Sole Session for all stages: `dsh-learn-roadmap-56`.
- 2026-12-26 05:34 UTC — Waiting for the owner: choose A or B for ordinary deadline attribution (D6, requested 02:10 UTC), and authorize execution only in the existing bounded Go `/tmp` or retain `noexec` and defer Go (requested 05:08 UTC), as recorded above. The independent test cleanup correction `31f2259f590f9135cfafadef6406cd49a353a7b6` passed offline and closed targeted review; no independent product step remains. Keep `claimed`, retain exact commits and worktrees. Next: resume only the scope authorized by the owner decisions, validate affected behavior, and leave the other decision pending if unanswered. No physical reruns, PR, merge or lasting-stand update while waiting.
- 2026-12-26 07:43 UTC — Resumed D6 documentation only on the owner's answer above. Waiting for the owner: the Go `/tmp` execution decision is still unanswered. Keep `claimed` and the waiting card; preserve exact commits, worktrees, settings and evidence. Next: Dot reads the published D6 plan directly before code work; no new tests or review now.
- 2026-12-26 07:45 UTC — Resumed after both owner answers. Remain `claimed`; move only this card back to `В работе`. Next: Dot directly reads the published Go plan and the prior D6 plan before implementation. Preserve exact commits, worktrees and evidence; no code, Go execution, PR, merge or lasting-stand update at this gate.
- 2026-12-26 09:29 UTC — Waiting for the owner: Dot asked whether to accept the current evidence and defer the missing real cases to Tasks 33/37 before learner execution, or complete those cases first. Dot recommends accepting the current evidence and explicitly deferring those cases; no answer or scope change is assumed. [Ticket 40](../../dsh-learn-roadmap-56/issues/40-native-product-control-test.md#step-6-residual-observations) records the gaps and the single native cleanup pass beside a separately owned container on the same cached image. The preexisting image inventory was unchanged; no distinct foreign fixture image was tested. Keep `claimed`, preserve the tested commits, worktrees and evidence, and do not repeat physical checks or proceed to PR, merge or lasting-stand update while waiting.
