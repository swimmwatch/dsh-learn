# 03: Close the open questions of the execution server

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Issue:** #49

**Status:** claimed

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD §9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики); technical design [§1](../../dsh-learn/technical-design.md#1-принятое-направление-и-границы), [§3](../../dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки), [§3.1](../../dsh-learn/technical-design.md#31-ос-хоста-и-среда-контейнеров), [§3.2](../../dsh-learn/technical-design.md#32-переносимость-кода-и-установки), [§7](../../dsh-learn/technical-design.md#7-ограничения-ресурсов-и-безопасность), [§9](../../dsh-learn/technical-design.md#9-лицензии-и-обновления), [§11](../../dsh-learn/technical-design.md#11-открыто-перед-реализацией); code practice: [choice and environment](../../../docs/business-logic/code-practice.md#выбор-практики-и-установка-среды), [languages](../../../docs/business-logic/code-practice.md#языки), [limits and isolation](../../../docs/business-logic/code-practice.md#пределы-и-изоляция), [three systems](../../../docs/business-logic/code-practice.md#три-операционные-системы); contract of the [execution server](../../../docs/contracts/exercises.md#сервер-выполнения) and [environment changes](../../../docs/contracts/exercises.md#общее-для-изменений-среды); [execution engines](../../../docs/research/code-execution-engines.md); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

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

## Preparation

### Facts from the project

- **Settled baseline.** The optional, local execution environment serves one DSH profile, not a course. Practice choice, environment readiness and language-profile readiness are separate. A refusal or no answer does not start installation; a technical failure neither changes consent nor spends an attempt. A trial run with the learner's input spends no attempt. The three target OSes remain required. See [PRD §9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики) (lines 336–350) and [§9.3](../../dsh-learn/prd.md#93-попытки) (lines 369–377), the [owner record](../../../docs/business-logic/README.md#L215-L223) and [persistence](../../../docs/contracts/entities/persistence.md#L223-L227).
- **Isolation is not verdict integrity.** The [owner decision](../../../docs/business-logic/README.md#L69-L72) and [LIMIT rules](../../../docs/business-logic/code-practice.md#L323-L345) prevail over the earlier alternatives in [TD §7](../../dsh-learn/technical-design.md#7-ограничения-ресурсов-и-безопасность) (lines 337–358) and [research](../../../docs/research/code-execution-engines.md#L196-L215): ordinary local Docker, one new container per check from a pinned digest, all code untrusted, no network, admin rights, host mounts, Docker access or DSH secrets. Submission and trial must both fail closed until the limits are proved. The solution and the Exercism tests share the container; deliberate forgery is a known limitation, not permission to leak closed tests in ordinary feedback. The [design entry](../../design-remaining-2084/coding-agent-current/README.md#L7-L13) and [screen ownership](../screens.md#L37-L39) assign no panel state to Task 03.
- **Delivery and changes.** [TD §3–3.2](../../dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки) (lines 45–86) leaves physical packaging open and rules out host shell/Linux-service assumptions. The installer does not install or reconfigure Docker. A shown plan, learner consent and native DSH permission govern a change; they do not replace each other. Serialize changes, wait for active checks before updating/removing, and touch only owned resources. Distinguish an interrupted `getChange` operation from the saved installation workflow that continues unfinished parts. See the [change contract](../../../docs/contracts/exercises.md#L2054-L2094), [`getChange`](../../../docs/contracts/exercises.md#L2823-L2825) and [Task 31 preflight](31-execution-build-consent.md#L122-L126).
- **Process and IPC are not verified.** The [draft contract](../../../docs/contracts/exercises.md#L2493-L2522) separates Docker control from grading and state, uses HTTP/JSON over a profile-local Unix socket or Windows named pipe, opens no network listener, and requires authentication even for status. Keep native credential ownership, a new token per server start, the short private socket path, and no secret in arguments, diagnostics, container or responses. A private handoff to the child, stop on each OS, and bounded report capture or recovery across DSH/process restart are unproved. An exited container cannot supply its vanished `tmpfs` report; missing evidence is a technical failure, not a verdict. Reconcile only owned resources under the same request IDs, not blind duplicate runs. See [credentials](../../../docs/INTEGRATIONS.md#L31-L36), [idempotency](../../../docs/contracts/exercises.md#L2664-L2678), [streaming](../../../docs/contracts/exercises.md#L2844-L2854), and [recovery](../../../docs/contracts/exercises.md#L3004-L3012). [31](31-execution-build-consent.md) owns admission/installation; [56](56-closed-container.md) the server and client; [32](32-run-submit-code.md) submission reconciliation.
- **Native approval limitation.** The installed `@deepseek-ai/dsh` manifest lines 2–4 identify `0.3.0-rc.4`. Its shipped `dsh-user-approval/src/index.ts:225–261` requires an open turn, grants only `allowed-once`, and fails closed without an answerer. [TD §4.3](../../dsh-learn/technical-design.md#43-агентские-возможности-инструменты-скиллы-и-инструкции) (lines 150–161) separates the learner question from permission. ENV-35's three startup opportunities do not prove unattended process admission. Task 31's no-new-question requirement does not authorize recycling the installation grant. No runtime permission probe was run.
- **Measured on one computer.** The [run record](../../../docs/research/exercism-test-runners.md#L5-L43) names Ubuntu 24.04, amd64, 24 cores, 31 GB RAM, Engine 29.10.2, cgroup v2; 79 checks and 22 trials. Submission experiments used Python 15 s/512 MiB, Go 20 s/1 GiB and TypeScript 40 s/1 GiB, each 1 CPU/256 processes. Observed time/peak RAM: Python about 2 s/47 MiB, cached Go 3–7 s/143 MiB, TypeScript 4–17 s/up to 532 MiB, empty-cache Go 17–39 s/up to 394 MiB. TypeScript output used 61 MiB and 4,541 entries; Go used 44 KiB with cache and 62 MiB/up to 1,362 entries without. `tmpfs` counts toward RAM. The [trial script](../../experiments/exercism/trial.py#L58-L86) used 10 s/512 MiB and different temporary budgets; it proves the build/run distinction, not equal profile limits. [Submission script](../../experiments/exercism/probe.py#L252-L305) and trial collect streams before truncation, so no production output/report caps were proved. Go's large report is about 803 KB in the [raw evidence index](../../experiments/README.md#L18-L33). None of these numbers is a minimum machine, a guarantee on disk or a product limit.
- **Report evidence changes the design.** A valid report can follow OOM: the limit is assessed before report interpretation. Go can omit tests after panic and its `message` can carry delayed output; TypeScript can assign closed-test output to an open test. The contract's unconditional open-test `message` clause needs reconciliation with LIMIT-10 before a browser consumer relies on it. Keep the Go cache setting, TypeScript memory setting and IPC restrictions tied to the measured profiles, not to an OS claim. See [observations](../../../docs/research/exercism-test-runners.md#L25-L43) and [report contract](../../../docs/contracts/exercises.md#L2903-L2983).
- **Supply and platform gaps.** The [full pins and licences](../../../docs/research/exercism-test-runners.md#L12-L21) identify what ran, not present registry availability; the script used `--pull=never`. The Task's amd64-only and moving-`latest` statements are dated observations. Linux Engine, macOS Docker Desktop, and Windows Docker Desktop in Linux mode with WSL 2 are candidate paths; neither Docker Desktop nor ARM nor product installation/IPC is verified. Record each OS/CPU pair separately. Version floors, free space/peak installation use, VM plus DSH memory, Docker terms and the platform proof remain evidence gaps. The Task's 0.1/1.4/0.5 GB are approximate unpacked image sizes, not download size or a disk minimum. Direct upstream download is distinct from redistributing or modifying a runner; AGPLv3 requires review of matching source, notices and changes if the project distributes images, and does not replace MIT terms of track materials. [Task 31](31-execution-build-consent.md#L31-L35) discloses the terms and [Task 37](37-platforms-updates.md#L110-L117) owns release notices; see [TD §9](../../dsh-learn/technical-design.md#9-лицензии-и-обновления) (lines 399–403).

### Decided by Dot

- **Q57 and Q40.** Compare expected output for input/output checks on the server outside the solution container; keep Exercism for function/module tests. Keep stopping a check through the existing agent operation, without adding a panel button. These are the recorded recommendations and preserve the trust boundary and right to stop. See [Q57](../../../docs/business-logic/owner-questions.md#L281-L287), [Q40](../../../docs/business-logic/owner-questions.md#L231-L237) and the [stop contract](../../../docs/contracts/exercises.md#L785-L799).
- **Carry forward the narrow delivery design.** One versioned optional server artifact and portable installer under the DSH profile, not a per-course install, Compose, system service or shell-specific bootstrap. Stage a replacement alongside the current version until the documented switch. Preflight can read Docker capabilities once practice is requested, but no interrogation on refusal or no answer, no downloads or containers before consent. Show versions, transfer estimates versus installed size, emulation and licences separately. Keep the existing local IPC contract as the baseline, not a newly exposed endpoint or permission mechanism.
- **Queue and controls.** Retain one running container and FIFO, with the proposed ten-minute queued expiry separate from execution time. Expiry is technical, with no attempt. This bounds concurrent load without a wait-time guarantee. Retain the six readiness controls, the separate seventh trial capability check, per-language/per-mode isolation coverage and the server-side gate. First-image environmental proof and all-profile coverage are distinct. A Docker version change invalidates prior proof. Keep the half-time reference margin; measurements must justify product profile numbers. See [queue](../../../docs/contracts/exercises.md#L2704-L2724), [expiry](../../../docs/contracts/exercises.md#L3004), [readiness](../../../docs/contracts/exercises.md#L2801-L2815) and [outcomes](../../../docs/contracts/exercises.md#L2903-L2916).
- **Pin and fail closed.** Keep a release-owned allowlist keyed by profile/platform; neither a course nor the agent selects an image or command. Prefer a measured upstream pin; any changed digest needs renewed proof of controls, restrictions and report behavior. If the exact pin cannot be fetched and no verified local copy exists, name the dependency as unavailable; no `latest`, silent replacement, mirror or download during a check. Explicitly disclosed amd64 emulation is the first ARM candidate, not the unconditional fallback in [`putChange`](../../../docs/contracts/exercises.md#L2801-L2815). No unproved pair is ready; [Task 37](37-platforms-updates.md#L27-L39) verifies the same limits and measures it separately. This does not change the three-OS requirement or decide release coverage.
- **2026-12-24 UTC — startup within native admission.** Keep the three ENV-35 opportunities wherever the installed DSH is proved to permit the start. Without a verified native admission path, do not launch in the background: wait for explicit action in the current chat and request the native permission there only if DSH requires it. Denial or unavailable permission is not a grant. Do not ask for product consent again for routine startup of the installed environment, spend an attempt, change the practice choice or block the course. No permanent service, broader rights or policy change to simulate startup. [ENV-35](../../../docs/business-logic/code-practice.md#L47-L49) remains a proposal; ENV-06/17 and [native permission](01-dsh-interfaces.md#L86-L89) take precedence. Tasks [56](56-closed-container.md) and [37](37-platforms-updates.md) verify the native path and lifecycle; apply ENV-35 wherever they confirm the path without bypass.

### Owner answers

- **2026-12-24, already recorded:** ordinary local Docker and mandatory restrictions, the personal-course limit on report integrity, and attempt/trial rules. Sources above. No new approval for packaging, permissions, support or profile limits is recorded here.
- No further owner answer is needed for preparation. Platform release coverage and profile limits remain evidence-dependent; no approval is inferred from this step.

## Design evidence

- [TD §3](../../dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки), [§3.1](../../dsh-learn/technical-design.md#31-ос-хоста-и-среда-контейнеров) and [§11](../../dsh-learn/technical-design.md#11-открыто-перед-реализацией) record the portable ZIP, installed process, six OS/CPU pairs and downstream work; the [server contract](../../../docs/contracts/exercises.md#сервер-выполнения) owns IPC, admission, recovery and grading boundaries. The [onboarding inputs](../../dsh-learn/onboarding.md#состав-сведений-и-влияние-на-генерацию) inherit the [practice choice and readiness](../../../GLOSSARY.md#language) separately. Decided by Dot: keep one bounded FIFO per execution server, prefer a measured upstream pin, choose evidenced emulation over an unverified native rebuild, and do not install a daemon or bypass DSH admission. Q57 and Q40 carry forward unchanged. Do not expose raw runner messages when open-test ownership of the text cannot be shown; the normal display boundary must uphold LIMIT-10 on Go as well as TypeScript.
- **New evidence is offline only.** `python3 .scratch/experiments/exercism/check_rules.py` returned `79 reports, 0 mismatches`. A read-only check verified that all 22 trial records are tracked and checked nine representative outcomes against their archive: for each language the input/helper case completed, syntax error was `compile`/91 and explicit exit 1 was `run error`/1, all at the corresponding submission digest. This checks archived classification, not a new container or a production parser. Neither Docker script ran: [`probe.py`](../../experiments/exercism/probe.py#L252-L300) overwrites its output directories, and both it and [`trial.py`](../../experiments/exercism/trial.py#L73-L86) collect unbounded streams before truncation. The exact combined production limits and safe non-overwriting run were not available in these scripts. No Docker or environment/stand access was attempted.
- **Fixture set, already tracked in Git.** [Synthetic cases and runner evidence index](../../experiments/README.md#exercism): `probe.py`, `trial.py`, `check_rules.py`, `docker-facts.txt`, per-language case inputs, `run.json`, reports or their documented absence, and `trial/*.json`. [Exact pins and experiment versions](../../../docs/research/exercism-test-runners.md#что-запускалось); [runner source notices](../../exercise-mvp/README.md#безопасность-и-границы). Runners are AGPL-3.0; images and runner source are not included. Fixture solutions/tests are project-owned, not the MIT track exercises. The existing fixtures are reused in place; no copying from another computer, stand or course. Tasks 31 and 37 own learner notices and release packaging, including source correspondence before any redistribution.

### Profile evidence and release gates

The recorded machine was Ubuntu 24.04 amd64, 24 cores, 31 GB RAM, Engine 29.10.2, cgroup v2. Values below are observed data and **candidate test settings**, not validated product limits or minimum hardware. Each reference check used its pinned profile; its elapsed time was below half of the candidate timer on that machine. Trial input/helper times were 0.4/1.1/3.1 s at 10 s and 512 MiB in all three trials; the build/execute distinction is observed, parity with submission ceilings is not. See the [archived measurements](../../../docs/research/exercism-test-runners.md#выводы) and the [submission settings](../../experiments/exercism/probe.py#L252-L271).

| Resource | Python | Go | TypeScript | Gate before claiming a release setting |
| --- | --- | --- | --- | --- |
| Wall time | 15 s candidate; reference 2.3 s ≤ 7.5 s | 20 s candidate; cached reference 3.3 s ≤ 10 s; no-cache runs 17–39 s | 40 s candidate; reference 8.9 s ≤ 20 s | Cold/warm and emulated runs as applicable; build included; reference passes within half on each offered pair and profile. |
| RAM, no additional swap | 512 MiB; observed up to 47 MiB | 1 GiB; 143 MiB cached, up to 394 MiB uncached | 1 GiB; up to 532 MiB, with runner Node heap setting above the container ceiling | Prove effective limit, `OOMKilled`, no extra swap and `tmpfs` accounting; measure DSH plus one run and Docker VM overhead on the lowest candidate machine. |
| CPU and processes | 1 CPU, 256 processes configured | Same | Same | Prove both limits actually bind in both modes; do not treat CPU quota as a wall timer. Not measured as minima. |
| Space and files | `/solution` 16 MiB/1,000 inodes, `/tmp` 512 MiB/20,000, `/output` 64 MiB/20,000 configured | Same; observed 44 KiB cache-hot; cold up to 62 MiB/about 1,362 entries | Same except `/output` 384 MiB; observed about 61 MiB/4,541 output entries | Test cumulative bytes and file counts on each pair; directory entry counts are not inode telemetry. Verify no writable area falls outside the budget. |
| Output | No proved streaming bound | No proved streaming bound; delayed output can enter a message | No proved streaming bound; output can be attributed to the wrong test | Task 56 bounds reads and Docker logs; Tasks 33/37 verify the bound under both modes and its safe display treatment. Do not adopt a numeric bound from archived log tails. |
| Report | Largest archive 1,410 B | Largest archive 803,205 B | Largest archive 5,967 B | Numbers are sample maxima, not caps. Task 56 sets and verifies a bounded read that accepts intended reports and rejects oversized/invalid ones; Task 37 repeats with the exact pins. |

**Still untested for Task 37.** On macOS amd64/ARM64 and Windows amd64/ARM64, and on Linux ARM64, prove OOM/no swap, `tmpfs` size/inodes, disabled IPC/shared-memory paths, process/CPU/time limits, byte-exact archive/report streams and path handling, authenticated profile-local IPC and lifecycle, cached Go and TypeScript memory behavior, timing and report semantics. Under emulation remeasure independently; no fallback if the backend or platform is unproved. Linux amd64 still needs packaged installation, IPC, lifecycle and the same release suite. Task 03's support decision is **no currently supported release pair**, not a change to the target platforms. Task 03 owns the version/distribution, memory and disk floors in [TD §3.1](../../dsh-learn/technical-design.md#31-ос-хоста-и-среда-контейнеров); the [Task 37 matrix](37-platforms-updates.md#scope) supplies the evidence (including Docker terms) before any floor or supported status is recorded there. Neither task may infer a minimum from this archive. The [Task 33](33-runner-unavailable-limits.md) and [Task 56](56-closed-container.md) checks are prerequisites, not new runtime evidence here.

**Startup handoff.** Read the startup rows of Tasks 31 and 37 with the [native admission contract](../../../docs/contracts/exercises.md#доступ-и-транспорт). Where unattended admission is not verified, explain that the learner can start the installed server by an explicit action in the current chat, subject to native DSH permission when required. The practice choice is unchanged, and there is no second product-consent question.

### Review against acceptance criteria

| Criterion | Document review result |
| --- | --- |
| 1 — Decisions and ownership | Met. TD §§3, 3.1 and 11 lead to the local ordinary Docker decision, a fresh pinned container and downstream owners. Q40 retains the agent stop; Q57 fixes the trust boundary for a future input/output check, not a new route. |
| 2 — Installation and platforms | Met via the unsupported-pair alternative only. The six target pairs have a delivery, IPC and image design but no release support at this revision. Linux amd64 has runner evidence only. Task 37 supplies the missing version, resource and platform evidence; TD §3.1 remains the home of the resulting floors. |
| 3 — Numeric profile limits | Partial. Archived references pass in 2.3/3.3/8.9 s, inside 7.5/10/20 s on the recorded machine. CPU/process and filesystem flags are settings, not measured safe floors or proof of enforcement. No measured streaming output or report caps and no full combined-profile measurements. Do not select release numbers from these samples. |
| 4 — Choice, readiness and attempts | Met. Refusal gates use; technical failure leaves choice intact and costs no attempt. Only an attributed learner outcome of a submission costs an attempt; a trial never does. |
| 5 — Reproducible evidence and trials | Archive portion met: 79 reports/0 classifier mismatches; all 79 match the published form, status order, OOM flag and seconds. All 22 trial records carry the documented pins; nine success/compile/run-error outcomes and exit codes were checked. Tracked fixtures, licences and the platform handoff are present. The requested live repeat with exact combined limits was not done; different trial settings and unbounded historical capture cannot substantiate it. |

### Targeted evidence for criteria 3 and 5

**2026-12-24 UTC, read-only preflight.** Local Engine 29.1.3 reported `linux/amd64`, cgroup v2, and capability flags for memory, swap, CPU quota and process limits. These are advertised capabilities, not enforcement evidence. Local inspect returned `No such image` for each of the [three exact upstream pins](../../../docs/research/exercism-test-runners.md#что-запускалось). No other images or containers were inspected. No pull, install, Docker change or container execution; no harness was added. Admission for execution was not exercised.

The table measures byte lengths of the tracked Git blobs at the reviewed revision. [`probe.py`](../../experiments/exercism/probe.py#L273-L300) saves the full captured report stream when nonempty, but only a decoded log tail. [`trial.py`](../../experiments/exercism/trial.py#L73-L86) saves decoded fields capped at 2,000 characters, with stderr restricted to one phase. The trial columns count UTF-8 bytes of the stored fields, not wire bytes. None reached the character cap or contained a replacement character; that does not make the saved stderr a full stream.

| Profile | Full report blobs | Reference bytes | Largest full report (bytes) | Candidate report cap for bounded tests | Trial records; largest saved stdout / stderr (bytes) |
| --- | --- | --- | --- | --- | --- |
| Python | 17 | 699 | `tests-broken` — 1,410 | 2 KiB | 6; 7 / 340 |
| Go | 32 | 1,629 | `long-output` — 803,205 | 1 MiB | 8; 7 / 150 |
| TypeScript | 23 | 624 | `recursion` — 5,967 | 8 KiB | 8; 7 / 463 |

The report candidates are the next powers of two above the largest complete captured streams. This gives test headroom over the archived sample, not a production requirement or an enforced cap. The separate one-byte TypeScript pre-kill capture is partial and excluded; captured streams that are not valid JSON still count toward bytes. No complete submission log or combined raw trial stream supports a numeric output cap. Do not derive it from log tails or saved trial excerpts.

**Remaining Task 03 evidence, before Task 56.** An authorised local Engine with the three exact pins already available is required, or separate authorisation to make them available. Then first review a Task-local non-overwriting test harness against the [container contract](../../../docs/contracts/exercises.md#контейнер-одной-проверки). It must enforce the same combined limits in both modes and bound reads before buffering: raw stdout/stderr in each mode and report bytes when a submission produces a report. A trial produces no Exercism report. Repeat the existing harmless controls in fresh owned containers; record exact flags, machine/runtime, elapsed time, memory, writable space and file use, byte counts and limit outcomes, with the reference solution for each language inside half its timer. Compare form, order and outcomes to the pinned archive, including build-vs-run classification; record synthetic evidence separately from the original fixtures. Do not start a run if safety or admission cannot be established. Criteria 3 and the exact-repeat part of 5 stay open in Task 03; no dependency changes. Tasks 56, 33 and 57 own later product checks and Task 37 owns later platform evidence, not this missing repeat.

**2026-12-24 UTC — Decided by Dot:** fetch only the three immutable upstream Exercism pins as routine public test dependencies under the owner's authorisation, not as a Docker or system installation. Before fetching, the existing local Engine admitted read-only calls, reported no mirrors, and the Engine and default containerd storage filesystems each exceeded the conservative 10 GiB free-space gate (Engine filesystem: 150,401,839,104 bytes available). Each anonymous pull targeted Docker Hub and `linux/amd64` with a 180-second deadline. Local inspect confirmed each exact repository digest and platform, no image-declared volumes or healthcheck, and Engine `Size` values of 22,392,741 (Python), 273,948,171 (Go) and 158,346,999 (TypeScript) bytes. `Size` is an image metadata value, not measured unpacked or peak disk use. No login, daemon change, unrelated inspect or cleanup.

**Runtime safety stop:** the image prerequisite is now met, but ordinary Docker CLI `--network none` still selects a network mode rather than disabling network-file assembly. The [versioned CLI mapping](https://github.com/docker/cli/blob/v29.1.3/cli/command/container/opts.go#L682-L694), [Engine sandbox and hostname setup](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/container_operations.go#L433-L498) and [Engine network mounts](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/container/container_unix.go#L62-L125) show that the Engine can bind host-side per-container files such as its generated hostname file into the container. `--read-only` makes those mounts read-only; it does not remove them. This is a source-backed finding, not a local mount probe. With the explicit no-host-mount condition, that path was not used. No container was created or started, no harness was added, and no archived or new runtime result was changed. Do not proceed without an approved no-host-mount path or explicit clarification of the boundary for Engine-generated files. This is not a request to mount host folders, user data or secrets, or to change the runtime or the product's boundaries.

### Document matrix

| Case | Rule and resulting state | Cause shown / effect |
| --- | --- | --- |
| Refusal with ready environment | ENV-06/07/17: choice disabled, stored readiness alone does not grant use | Practice disabled; no start, Docker check, download or deletion. |
| Consent then install/verification failure | ENV-11/26, UNAV-03: choice enabled; environment `error` or `partially-ready` if another language remains ready | Name the failed prerequisite or control; no attempt, no automatic repair. |
| No answer | ENV-05/32: `unanswered`, `practice-unanswered`, existing resources unchanged | No consent yet; no install, probe of Docker or dependent generation. |
| Missing native image on ARM | PLAT-05/08: no ready profile unless a specifically verified emulated one was disclosed and accepted | State the unsupported/unverified pair; no replacement language or unchecked emulation. |
| DSH/OS interrupted an installation | ENV-12, PLAT-09: saved change awaits continuation; the interrupted server operation itself failed | Continue unfinished parts of the same installation, no repeated product consent or substituted profile. Local policy still governs process admission. |
| Remove language during active check | LANG-11/12/13, ENV-31: `removing`, no new check; accepted active check retains pinned profile until it ends | Removal pending; previous results and attempts stay, the active check counts only if it yields a valid outcome. |

## Comments

- 2026-12-24 — Claim in `dsh-learn-roadmap-03 spec` from base `3b01c4c6acbeab8577a4d5539ee5e88db8ba9a1c`. The first attempt from `9cc8bf7` stopped before push because PR #83 updated `WORKFLOW.md` on `origin/main`.
- 2026-12-24 — Design commit `9c1708696945c191d12d9ad823663a52a0b7bba6`: [technical design](../../dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки), [execution contract](../../../docs/contracts/exercises.md#сервер-выполнения), and [design evidence](#design-evidence). Offline archive check: 79 reports, 0 mismatches; 22 trial records tracked, nine representative outcomes checked. `pnpm run check`: 131 project tests and 26 offline stand-helper tests passed; `git diff --check` passed. Docker runs, production limits, IPC and platform acceptance remain unverified. Next: separate independent review.
- 2026-12-24 — Independent document review of `638f22325dc3fc450b382ccb2b43357d36941ce1` against `origin/main` at `3b01c4c6acbeab8577a4d5539ee5e88db8ba9a1c`. Standards: two major (redaction in result storage/display and the ambiguous Q57 route), one minor (section links). Spec: two major (support matrix ownership and overstated runtime evidence), one minor (startup wording in consumers). No critical finding. The same two reviewers each checked only their findings and the changed lines once. They confirmed the document fixes and the native-admission handoff; Spec retained one major evidence gap for criterion 3 and the exact-profile repeat. See the [five-criterion assessment](#review-against-acceptance-criteria). No requirement waived and no support/readiness declared.
- 2026-12-24 — Review checks: `pnpm run check` passed (131 project and 26 offline stand-helper tests, Markdown lint zero issues); changed section links and `git diff --check` passed. Rechecked 79 archive cases with zero classifier mismatches and matching report form and test-status order, all submission and trial digests, and nine outcomes across 22 tracked trials. No Docker run, platform probe or live stand: the historical scripts overwrite evidence and buffer streams without bounds. The product check and package check do not apply to these document changes. Task remains `claimed`; no PR or merge at review. Next evidence: bounded reproducible path and measured limits from Tasks 56, 33 and 57, with platform evidence from Task 37 as recorded above.
- 2026-12-24 — Targeted follow-up to `93e72059bb4fe8bc266da606e6cd7cdcb38d0484`, not a new full review. The same Spec reviewer independently reproduced the archived byte counts and confirmed that the report candidates are not tested limits and that the required repeat belongs to Task 03. The major remains open: the local Engine did not have any of the three exact pins, so the repeat did not start. See the [preflight, measurements and prerequisites](#targeted-evidence-for-criteria-3-and-5). `pnpm run check` passed (131 project tests, 26 offline stand-helper tests); no release or readiness claim.
- 2026-12-24 — Targeted follow-up to `dbb126bb106cb3505c2729f15f8712a175d01b71`: the three exact public pins are now locally available. The same Spec reviewer checked only the new safety finding and independently confirmed the daemon's bind of the container-generated hostname file and the read-only flag. The stop is about the explicit mount boundary, not image availability or a failed Docker run. The major for criteria 3/5 stays open; no tests ran in containers, no existing fixture was overwritten and no candidate cap was promoted. `pnpm run check` passed (131 project tests, 26 offline stand-helper tests). Task remains `claimed`; no PR or merge.
