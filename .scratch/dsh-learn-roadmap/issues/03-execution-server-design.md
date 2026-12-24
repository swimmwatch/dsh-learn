# 03: Close the open questions of the execution server

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Issue:** #49

**Status:** claimed

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1.1; [technical design](../../dsh-learn/technical-design.md) §1, §3, §3.1, §3.2, §7, §9, §11; [code practice](../../../docs/business-logic/code-practice.md): [choice and environment](../../../docs/business-logic/code-practice.md#выбор-практики-и-установка-среды), [languages](../../../docs/business-logic/code-practice.md#языки), [limits and isolation](../../../docs/business-logic/code-practice.md#пределы-и-изоляция), [three systems](../../../docs/business-logic/code-practice.md#три-операционные-системы); contract of the [execution server](../../../docs/contracts/exercises.md#сервер-выполнения) and [environment changes](../../../docs/contracts/exercises.md#общее-для-изменений-среды); [execution engines](../../../docs/research/code-execution-engines.md); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §3, §3.1, §11

**Shares:** PRD §9.1.1; TD §3.2; rules ENV, LANG, LIMIT, UNAV, PLAT

**Tickets:** about 4.

## Context

Learner code is checked by the ready-made Exercism Test Runners for Python, Go and TypeScript. They run locally in Docker Engine, in a new container per check from a prepared image. This is software on the learner's computer, not the exercism.org service: no learner code leaves the computer. TD §1 settled that direction, and the owner settled the isolation on 2026-12-24. The [contract of the execution server](../../../docs/contracts/exercises.md#сервер-выполнения) already proposes its calls, types, container and reading of reports. Real runs of the three images confirmed the container, the reading of reports and the trial run on one Linux computer; the calls, the transport and the server process have not been tried. TD §3 and §11 still describe most of this as open. Really open are the delivery on three systems, the processor architectures and the numbers.

## Goal

The authors of Tasks 31–35, 37, 51, 56 and 57 find in the technical design one answer to each point of TD §11 that concerns the execution server: what is decided, what was measured and on which computer, and what macOS, Windows and ARM still have to prove and in which Task.

## Scope

- Update TD §3, §3.1 and §11 and correct the contract of the execution server where a decision changes it. Link the rules and the contract; do not copy them.
- **Record as decided, not to be asked again:**

  | Decision | Rules |
  | --- | --- |
  | Exercism Test Runners in local Docker Engine; base languages Python, Go and TypeScript; CodeMirror 6 as the editor, with highlighting for every supported language | ENV-33, LANG-01, CODE-35 |
  | A new container per check from an image pinned by its digest. The image is reused, a used container never | CODE-08 |
  | An ordinary Docker container. gVisor and a separate host are neither required nor offered. All code counts as untrusted, whoever wrote it | LIMIT-12 |
  | No network, no administrator rights, only the files of the exercise; limits on time, memory, processes and output, and on processor, space, files and report | LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-14 |
  | Tests prove these restrictions, for each base language and for submission and trial run, before either is enabled | LIMIT-13, LIMIT-17, LIMIT-18 |
  | A compile error and an exceeded limit spend an attempt when the cause is established; a technical failure spends none | CODE-33, CODE-34, UNAV-03 |
  | A trial run with the learner's own input is in scope and spends no attempt. The Exercism runners have no such mode, so each language profile brings one of its own, with the limits of the submission | CODE-02, CODE-03, LIMIT-04 |
  | A learner who wants to do so can forge a result, because solution and tests share one container. This is accepted: the course is personal | LIMIT-09 |
  | The build is optional, belongs to the DSH profile and works on macOS, Linux and Windows | ENV-01, ENV-04, ENV-19, PLAT-01 |

  Proposals among them, not confirmed by the owner: CODE-34, LIMIT-04, LIMIT-17, LIMIT-18. They hold until he says otherwise.
- **Decide here,** with the reason and the rejected options:

  | Open | What is known | What this Task settles |
  | --- | --- | --- |
  | Delivery and installer per system | TD §3 names an archive or a script and requires no Docker Compose. The installer must not need Bash, `sudo`, systemd or GNU tools (TD §3.2). DSH Learn does not install Docker itself | The artifact with the execution server, where its files lie, how it is checked, updated and removed, and what the learner is shown about the size: the three images take about 0.1 GB (Python), 1.4 GB (Go) and 0.5 GB (TypeScript) unpacked |
  | Start and life of the server process | It listens on a Unix socket or a Windows named pipe with a token and no network port, and survives a restart of DSH or finds its containers again ([access](../../../docs/contracts/exercises.md#доступ-и-транспорт)) | Who starts and stops it on each system, with which rights, and what happens when DSH is closed. Transport and authentication, the part of TD §11 bullet 2 that [Task 01](01-dsh-interfaces.md) leaves here |
  | Start without a question | The plugin starts an installed environment itself when DSH starts, when the practice is switched on, and once when it is needed and the server does not run; the consent to the installation covers it (ENV-35). DSH can refuse to start a process | Whether DSH asks for its permission at each such start, and what the learner sees then |
  | Checks at a time | The contract proposes one container; the others wait in the order of acceptance, at most 10 minutes | Whether one is enough, and that the memory of one check plus DSH fits the lowest supported computer |
  | Processor architectures | Docker Hub offered the three images only for `linux/amd64` on 2026-12-24 | For ARM: emulation, which is named to the learner and checked with the same limits (PLAT-08), or images of our own built from the published source, with the duties of the AGPLv3. A language is never dropped silently (PLAT-05) |
  | Support matrix | Docker Desktop with Linux containers on macOS and Windows, usually WSL 2 there; Docker Engine on Linux (PLAT-06) | Lowest system versions, Linux distributions, free space and memory, cgroup versions, and the terms of use of Docker Desktop that the learner is told about |
  | Source of the images | `latest` had already moved away from all three measured digests on 2026-12-24 | A pinned digest per architecture, and what applies when Docker Hub no longer serves it. A copy of our own is a distribution under the AGPLv3 |
  | Trust in images and author tests | An imported package and a generated exercise get no right to install and no network (LIMIT-11). The server accepts only profiles from its own list | Who approves a new digest and by which checks: the control runs, the restrictions, and the rules for reading its reports taken again |
  | Numbers of each profile | The measurements below; the numbers on the screens and in the prototype are not product limits (LIMIT-04) | Time, memory, processor, processes, files, space, output and report of each base profile, each with the measurement behind it |

- **Record what the runs proved** on Linux, amd64, Docker Engine 29.10.2, cgroup v2, and nothing more:

  | Fact | Consequence |
  | --- | --- |
  | A report of a valid form also appears after a memory shortage: Go wrote `fail`, a build wrote `error` | The limit is checked before the report (CODE-38) |
  | An exception in one test has the status `fail` in all three languages; after a panic in Go the following tests are missing | The kind of error follows the rules of the profile, not the status; missing tests after a failed one are the fault of the solution (LIMIT-19) |
  | TypeScript puts the output of closed tests into an open one, Go puts late output of another test into the message | Output of an open test is shown only when the language has no closed tests (CODE-20) |
  | `docker cp` cannot read a `tmpfs`, neither during the run nor after it | Files go in as a `tar` stream, the report comes out as a stream before the container ends |
  | `tmpfs` counts towards the memory limit. TypeScript writes 61 MiB in 4541 files, Go 44 KiB with the build cache of its image and 62 MiB in about 1360 files without it | The space and the memory of a profile are chosen together |
  | Node stops at its own memory limit before the container does | The TypeScript profile raises that limit, otherwise there is no sign of a memory shortage |
  | Measured with the settings of the profiles: Go 3–7 s and 143 MiB, TypeScript 4–17 s and up to 532 MiB, Python about 2 s and 47 MiB. With an empty cache Go took 17–39 s and up to 394 MiB | The Go profile runs as the user of the image with its cache read-only. A control solution must fit into half of the time limit |
  | Without `GODEBUG=goindex=0` a right Go solution fails with this cache as soon as its files are older than two seconds | The setting is required for a submission and for a trial run |
  | Docker leaves `/dev/shm` writable with 64 MiB although the root is read-only; `--shm-size 0` does not close it. `--ipc none` removes it and `--ulimit msgqueue=0:0` closes the message queues; all three runners work with both | These two settings belong to every container (LIMIT-16) |
  | 22 trial runs told build and run apart in all three languages by a random mark between the build and the program. `go run` cannot: it ends with 1 in both cases | The [commands of the trial run](../../../docs/contracts/exercises.md#команды-пробного-запуска) belong to the profile; one control run with an input proves them. TypeScript builds only below the folder of the Exercism runner, and needs the raised memory limit of Node here too |

  The scripts of the runs and of the check of the rules, the solutions, the raw reports, the trial runs and the facts about Docker lie in the [experiments](../../experiments/README.md#exercism). This Task brings the reports into the tests as fixtures, with the digest of each image and the licence of its runner, for Tasks 31–34, 56 and 57. The solutions and tests are our own, not exercises of Exercism. In Go, open and closed subtests do not share a test function: the code of a subtest in the report is the whole function (CODE-41).
- **Name what is still to be proved on macOS, Windows and ARM.** Where a computer is at hand, this Task repeats the script there. Everything else is listed as untested for [Task 37](37-platforms-updates.md), which owns the acceptance on the three systems (PLAT-11):

  | To be proved | macOS | Windows | ARM |
  | --- | --- | --- | --- |
  | `State.OOMKilled` appears and no swap is used | yes, in the virtual machine of Docker Desktop | yes, in WSL 2 | yes, also under emulation |
  | `size` and `nr_inodes` of `tmpfs`, `--ipc none`, the closed message queues, processes, processor and time act | yes | yes | yes |
  | `tar` in and the report out keep every byte, with spaces and Cyrillic letters in the path of the profile (PLAT-10) | yes | yes, also drive letters and line ends | — |
  | Socket or named pipe is reachable only with the token; process start, stop and recovery | path of at most 100 bytes | named pipe, no Unix signals | — |
  | Times, the build cache of Go and the memory of TypeScript fit the limits | yes, Intel and Apple separately (TD §3.1) | yes | yes; under emulation the times are measured anew |
  | The reports have the same form | yes | yes | yes, a new image means new rules |

- Licences: the three runners are under the AGPLv3, the exercises of the Exercism tracks under the MIT licence (TD §9). This Task records which duties follow from downloading, copying and changing each of them. [Task 31](31-execution-build-consent.md) names them to the learner before the installation; [Task 37](37-platforms-updates.md) ships the notices with the release.
- Open questions, with the recommendation that applies until the answer: where the output of an input-output program is compared ([question 57](../../../docs/business-logic/owner-questions.md#вопрос-57), by the server outside the container); a button to stop a check in the panel ([question 40](../../../docs/business-logic/owner-questions.md#вопрос-40), only through the agent for now).

## Business logic

**Actors.** The owner approves the support matrix, the way for ARM and the numbers. The authors of Tasks 31–35, 37, 51, 56 and 57 read the result. The learner appears as the person whose computer and consent the design protects.

This Task implements no rule. It checks that the chosen technology can carry these, and records where it cannot:

| Rules | What the design must show |
| --- | --- |
| ENV-04–ENV-07, ENV-11, ENV-17 | The choice and the readiness are two records. A saved refusal forbids running and generating even when everything is installed; a failure of the installation does not turn consent into refusal |
| ENV-08, ENV-13, ENV-26, ENV-34, UNAV-07 | Nothing is installed, changed or restored without a shown plan and consent; before it no container starts and nothing is downloaded, only `docker info` is read. An existing Docker is not reconfigured and DSH is not restarted |
| ENV-09, ENV-10, LIMIT-13, LIMIT-15, LANG-07 | A profile is ready only after six real runs on this computer: correct, wrong, compile error, exception in one test, time, memory. A seventh, a trial run with an input, only decides whether the profile offers that run. The restrictions are proved in a container of the first language, before its control runs and before any other language is downloaded. One that does not act means not ready |
| ENV-12, ENV-24, PLAT-09 | An interrupted change continues from the unfinished part. One change of the environment runs at a time |
| ENV-25, LANG-02, LANG-03, LANG-09 | Readiness per language profile of a pinned version; one broken language does not stop the others |
| ENV-27, ENV-28, ENV-31, LANG-15, LIMIT-08, PLAT-12 | Update and removal wait for active checks and touch only resources that carry the mark of this installation |
| ENV-22, ENV-23, LIMIT-01, LIMIT-06, CODE-23 | Browser, chat and solution never reach Docker. No folder of the computer and no secret of DSH enters a container |
| LIMIT-07, CODE-07, CODE-37, CODE-38 | A limit stops the container itself. The outcome comes from the limit, then from the report, never from the exit code alone |
| LIMIT-09, LIMIT-10, LIMIT-19 | A broken report gives no points. Tests lie next to the solution, so protection against deliberate forging or reading of closed tests is not promised |
| UNAV-01, UNAV-02, UNAV-08, UNAV-09 | Every cause of unavailability has a name that the panel can put into words |
| PLAT-02, PLAT-03, PLAT-05–PLAT-08 | The same outcomes on all systems; system and architecture are checked separately; a Docker program on the disk is not readiness |

Proposals among them, not confirmed by the owner: ENV-34, ENV-10, ENV-12, ENV-13, ENV-22, ENV-24, ENV-25, ENV-27, ENV-28, ENV-31, LANG-03, LANG-09, LANG-15, CODE-37, CODE-38, CODE-07, CODE-23, LIMIT-07, LIMIT-08, LIMIT-19, LIMIT-10, LIMIT-15, UNAV-08, UNAV-09, PLAT-06, PLAT-07, PLAT-08, PLAT-09, PLAT-12.

**Cases the design must answer.** A computer without Docker; Docker with Windows containers; a Docker whose memory limit does not act; an Apple computer without a native image; two DSH profiles on one computer; a home folder whose path is too long for a socket; DSH closed during a check or a download; a restart of the system during the installation and long after it; a full disk; a digest that the registry no longer serves; Docker updated after the restrictions were proved.

**Different from Stepik.** Stepik checks code on its own servers. DSH Learn checks it on the learner's computer, and the learner may do without it (PRD line 339). Stepik does not describe whether its own failure costs an attempt; here it costs none (PRD line 376).

## Data

None: the Task decides and stores nothing. It confirms that the choice (`practice_choice`), the readiness (`execution_environment`) and the profiles (`language_profiles`) are separate records, as the [store](../../../docs/contracts/entities/persistence.md) describes them. Tasks 14 and 31 create them.

## Contract

This Task owns no operation: neither the panel nor the agent calls the execution server ([catalogue](../../../docs/contracts/operations.md#операции-по-задачам)). It reviews and fixes the internal contract between the plugin server and the execution server:

- **Division of work:** the plugin server accepts a submission, chooses the profile, counts points and filters what the learner sees. The execution server knows profiles, containers, limits, reports and cleaning, and neither the course nor the points. The runner builds, runs the tests and writes `results.json`.
- **Access:** [socket or pipe, token, version, waiting times](../../../docs/contracts/exercises.md#доступ-и-транспорт).
- **Calls:** [`getStatus`, `putRun`, `getRun`, `listRuns`, `stopRun`, `deleteRun`, `putChange`, `getChange`, `stopChange`](../../../docs/contracts/exercises.md#операции-сервера-выполнения). A run and a change have an identifier of the caller, so a repeat starts no second container.
- **Container:** [seven steps and the table of restrictions](../../../docs/contracts/exercises.md#контейнер-одной-проверки), then [the limit before the report](../../../docs/contracts/exercises.md#предел-раньше-отчёта).
- **Reports:** [the rules of the three languages](../../../docs/contracts/exercises.md#отчёты-базовых-языков) belong to the profile and ship with its digest.
- **Installer:** not described by the protocol. This Task adds its contract: the check of the computer before the question without a container or a download, the stages, the place to continue from, the removal.

Who uses what:

| Part | Task |
| --- | --- |
| Server process and access, `getStatus`, `putChange`, `getChange`, `stopChange`, the container with its restrictions, rules for reading reports, control runs | [56](56-closed-container.md) |
| Check of the computer, installer, installation and removal | [31](31-execution-build-consent.md) |
| Update of the environment and of a language | [35](35-languages-add-remove.md) |
| `putRun`, `getRun`, `listRuns`, `stopRun`, `deleteRun`, the outcome of a submission, recovery after a restart | [32](32-run-submit-code.md) |
| A trial run and its outcome | [57](57-trial-run.md) |
| Proof of each restriction, cleaning, invalid reports, restoration | [33](33-runner-unavailable-limits.md) |
| Runs for prepared exercises | [34](34-executable-generation.md) |
| `install-profile` and `remove-profile` for one language | [35](35-languages-add-remove.md) |
| Task kind `query` | [51](51-sql-exercises.md) |
| The three systems, architectures, notices | [37](37-platforms-updates.md) |

## Dependencies

None. The owner's decisions, the technical design, the prototype and the recorded runs are the inputs.

- Related, not blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies what DSH allows a plugin to start and how it asks for permission; [Decide how books and large materials are processed](04-material-processing-design.md) decides the other environment, which has its own consent and containers.
- Consumers: [Check code in a closed container](56-closed-container.md) is blocked by this Task and takes the server, the digests and the numbers; [Choose and install the optional execution build](31-execution-build-consent.md) takes the installer and the matrix.

## Acceptance Criteria

- [ ] TD §3, §3.1 and §11 name Exercism Test Runners in local Docker Engine, a new container per check and ordinary Docker without gVisor as decided. Each bullet of TD §11 leads to a decision, to the Task that carries it, or to a numbered question with options (ENV-33, LIMIT-12).
- [ ] For macOS, Linux and Windows, each with amd64 and ARM, the design states the installer, the start of the server, the image and the lowest versions, or that the pair is not supported and what the learner is told. An untested pair is marked as untested (PLAT-03, PLAT-05, PLAT-08).
- [ ] Every number of the three base profiles has a measurement with its computer behind it, and the control solution of each language fits into half of its time (LIMIT-03, LIMIT-04).
- [ ] The design keeps choice and readiness apart: a ready environment does not override a refusal, a technical failure does not become one, and each outcome of a run names whether it costs an attempt (ENV-11, ENV-17, CODE-33, CODE-34).
- [ ] The scripts and the reports of the runs, taken with the configuration of the profiles, lie in the repository with digests and licences; a trial run of each language tells a build error from a failed program; and every line of the table for macOS, Windows and ARM has a result or stands in Task 37 (PLAT-11).

## Testing

- Repeat the runs with the scripts on the pinned digests and in the configuration of the profiles; compare form, order of tests and outcome with the recorded reports. Use only the harmless solutions of the script, on a computer where its owner allowed it.
- Walk through a document matrix: refusal with a ready environment, consent with a failure, no answer, a missing native image, an interrupted installation, a removed language during a check. Each row ends in a rule, a state and a cause in words.
- A result from Linux amd64 is not evidence for macOS, Windows or ARM. The product check of WORKFLOW.md does not apply to a document Task.

## Out of Scope

Code. The consent and the installation are built in [Choose and install the optional execution build](31-execution-build-consent.md), the server and its container in [Check code in a closed container](56-closed-container.md), submitting in [Run and submit code in the panel](32-run-submit-code.md), the trial run in [Try code with an own input](57-trial-run.md), the proof of the restrictions in [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md), further languages in [Add and remove languages through the agent](35-languages-add-remove.md). A remote execution host, a public service for many users and a second check outside the container of the solution are not part of the product.

## Comments

- 2026-12-24 — Claim in `dsh-learn-roadmap-03 spec` from base `3b01c4c6acbeab8577a4d5539ee5e88db8ba9a1c`. The first attempt from `9cc8bf7` stopped before push because PR #83 updated `WORKFLOW.md` on `origin/main`.
