# 37: Run the execution build on macOS, Linux and Windows

**Stage:** Stage 4: practice with code execution

**Blocked by:** 33, 35, 51

**Issue:** #59

**Status:** needs-triage

**Sources:** [PRD §9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики), [§11, scenarios 29 and 30](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части); technical design [§3](../../dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки), [§3.1](../../dsh-learn/technical-design.md#31-ос-хоста-и-среда-контейнеров), [§3.2](../../dsh-learn/technical-design.md#32-переносимость-кода-и-установки), [§9](../../dsh-learn/technical-design.md#9-лицензии-и-обновления), [§10](../../dsh-learn/technical-design.md#10-приёмка-будущей-интеграции); [three systems](../../../docs/business-logic/code-practice.md#три-операционные-системы): PLAT, ENV-01, ENV-14–ENV-17, ENV-29, LIMIT-03, LIMIT-15; contracts of the [execution server](../../../docs/contracts/exercises.md#сервер-выполнения), its [access](../../../docs/contracts/exercises.md#доступ-и-транспорт), the [container of one check](../../../docs/contracts/exercises.md#контейнер-одной-проверки) and the [reports](../../../docs/contracts/exercises.md#отчёты-базовых-языков); [table of open proofs](03-execution-server-design.md#scope) in Task 03; [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §3.2, §9, §10; scenarios 29, 30; rules PLAT

**Shares:** TD §3; rules ENV, LIMIT

**Tickets:** about 5–6.

## Context

The environment works on Linux with an amd64 processor: all measurements, the 79 recorded runs of the three languages, the 22 trial runs, the 28 runs of SQL and the evidence of Tasks 31–35 come from there. The Exercism Test Runners are Linux containers on every system, but Docker runs them differently: directly on Linux, in the virtual machine of Docker Desktop on macOS and in WSL 2 on Windows. The three images are published for `linux/amd64` only (checked on 2026-12-24), so a computer with an ARM processor needs emulation or an image of our own. CI runs the offline checks on the three systems; it starts no container. The licence notices of the shipped parts are not in the package yet.

## Goal

For macOS, Linux and Windows, each with its processor architecture, the owner knows from evidence what works, what does not and what nobody has tried, and a release claims support only for what was proved. The release carries the notices of everything it ships or downloads.

## Scope

- **Technology,** the same on each system: Exercism Test Runners for Python, Go and TypeScript in Docker Engine, a new container per check from an image pinned by its digest. This is software on the learner's computer, not the exercism.org service; no learner code leaves the computer.
- **The matrix.** Every row of the table "What is proved" below is carried out on each pair of system and architecture that [Task 03](03-execution-server-design.md) put into the support matrix. Each cell is `pass`, `fail` with the cause, or `blocked` with what is missing. `fail` and `blocked` are not support.
- **Corrections that the matrix demands** in code for paths, processes, access and installation belong to this Task. A correction that changes a contract goes into the document first. A correction that would weaken a restriction of the container is not made: the pair stays unsupported.
- **ARM.** Task 03 decides between emulation and images of our own. This Task proves the decision with the same limits and new measurements. An image of our own is a new language profile with a digest, control runs and reading rules of its own.
- **Licences are shipped here, and only here.** The three runners are under the AGPLv3, the exercises of the Exercism tracks under the MIT licence. The release gets a file with notices, sources and versions. [Task 31](31-execution-build-consent.md) names the licences to the learner before the installation. No version that can install the environment or holds an exercise of a track is released before this file is in the package; the package check of this Task enforces it from then on.
- **The core without the environment** is part of the matrix: installing the plugin and refusing the environment must work on every system, also on one where the environment is not supported.
- Updating is built in [Task 35](35-languages-add-remove.md); this Task proves on each system that active checks and past results survive it.
- No question of the owner is open here. The lowest versions, the Linux distributions and the memory are fixed by Task 03, not again.
- **Access to computers is a condition, not a detail.** A Mac with an Apple processor, a Mac with an Intel processor if it is in the matrix, and a Windows computer with WSL 2 are needed, each authorised for this and without personal courses. Without one its column is `blocked`, and this Task stays open: only the owner can decide to release without that system, and the release then says that it is not proved.

## Business logic

**Actors.** The person who carries out the check, on an authorised computer. The learner, who is told before the consent what applies to their computer. The owner, who reads the matrix and decides about the release.

| Rules | What this Task does |
| --- | --- |
| PLAT-01, PLAT-11 | Support of a system is proved by its own acceptance: installation, refusal, real checks of three languages, adding and removing a language, stop, update, cleaning |
| PLAT-02 | The same solution has the same outcome, points and cost of an attempt on every system. Compared by the recorded fixtures, not by eye |
| PLAT-03 | System and architecture are read on the learner's computer and proved separately |
| PLAT-04, ENV-01, ENV-06 | A refusal works alike everywhere: no download, no start, no question to Docker, the rest of the plugin complete |
| PLAT-05 | An unsuitable computer is shown as not ready, with the cause. No language is swapped or dropped silently, and nobody is told to change the system or to switch off its protection |
| PLAT-06 | Exercises run in Linux containers everywhere. Exercises that need Windows or macOS are not offered |
| PLAT-07, ENV-34 | A program called Docker is not readiness: a Linux container must have run. Before the consent only what Docker says about itself is read; nothing is downloaded or started |
| ENV-35, ENV-36 | The plugin starts an installed environment without a question when DSH starts, when the practice is switched on again, and once when it is needed and does not answer. A Docker version change alone starts nothing and does not change readiness or release admission |
| PLAT-08 | Emulation is named in the question before the consent and proved with the same limits |
| PLAT-09 | After a restart of the system the installation goes on from the saved place |
| PLAT-10 | Paths with spaces, Cyrillic letters and other separators work: home folder, DSH profile, socket or pipe, files of an exercise |
| PLAT-12, LANG-12 | An update changes neither an active check nor a past result |
| ENV-14–ENV-17, ENV-29 | Switching the practice on or off later rewrites no lesson, attempt or point and installs nothing by itself; without an answer nothing is installed either |
| LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-13–LIMIT-17 | Release evidence on each pair covers all restrictions for each pinned base image and both modes (SQL in its own image), including `/dev/shm` and `/dev/mqueue`. A pair without that product evidence is not supported. This does not add a local check to the learner's profile qualification |

Proposals in this section, not confirmed by the owner: PLAT-06, PLAT-07, PLAT-08, PLAT-09, PLAT-10, PLAT-12, CODE-37, ENV-34, ENV-35, LIMIT-16, LIMIT-17.

All rules of the group PLAT are proved here. They are built where the part is built: PLAT-03, PLAT-05 and PLAT-07–PLAT-09 in the container and the installation (Tasks 56 and 31), PLAT-08 also in Task 35, PLAT-12 in Task 35.

**What is proved on each pair.**

| Nr. | Check | Expected |
| --- | --- | --- |
| 1 | The plugin alone: install, open the panel, create a course, answer an exercise without code | Works without Docker |
| 2 | Refusal, and no answer, with Docker installed | Nothing is downloaded or started, Docker is not asked |
| 3 | Check of the computer before the question: no Docker, Docker stopped, Windows containers, too little memory given to Docker (macOS and Windows) or space | A cause of its own for each, nothing changed |
| 4 | Installation with consent; an interruption by a restart of DSH and of the system | Ready, or goes on from the saved place without a second question |
| 5 | Platform release evidence for the restricted calls and the observations required by [Task 33](33-runner-unavailable-limits.md#acceptance-criteria) | Full restricted create request and the expected product outcomes in both modes; a missing option fails the project's assertion |
| 6 | Seven control runs per profile: Python, Go, TypeScript and SQL, the trial run included | The expected outcomes |
| 7 | The recorded solutions of Task 03 and the recorded queries of Task 51; an exercise whose reference does not pass here | The same outcomes as in the recorded reports; a wrong answer to that exercise costs no attempt |
| 8 | In the panel: run and submission in three languages and in SQL, a stop, a restart of DSH during a check | As on Linux |
| 9 | Add and remove a language, once during a running check | The check ends and counts |
| 10 | Update with a running check, and one that fails on purpose | The old version works until the switch; past results are the same |
| 11 | A new start of DSH; another reported Docker version with Docker still available; then a stop of the server and of Docker, and the restoration | The environment starts by itself; changing only the version starts no work and changes no readiness or admission; after a failure the cause is named and nothing is lost |
| 12 | Removal beside a foreign container and a foreign image | Only resources of this installation are gone |

**What differs by system** and must be answered by the table of Task 03, line by line. Use evidence from the project's calls and how it reads the results, not a separate test of Docker's internals:

| To be proved | macOS | Windows | ARM |
| --- | --- | --- | --- |
| A memory-limit outcome is read from the Engine's `State.OOMKilled` with the no-swap request | In the virtual machine of Docker Desktop | In WSL 2 | Also under emulation |
| The request keeps `tmpfs` `size` and `nr_inodes`, process and CPU bounds; our timeout stops the owned run | yes | yes | yes |
| The create request includes both IPC restrictions: `--ipc none` for `/dev/shm`, `--ulimit msgqueue=0:0` for `/dev/mqueue` | yes, all three images | yes, all three images | Also under emulation |
| The pinned Go runner works with our `GODEBUG=goindex=0` request and its read-only cache, for submission and trial run, with files older than two seconds | yes | yes | Yes; an own image needs a cache of its own |
| `tar` in and the report out keep every byte | With spaces and Cyrillic letters in the profile path | Also with drive letters and line ends | — |
| Only the holder of the token reaches the server; start, stop and recovery | Socket path of at most 100 bytes | Named pipe, no Unix signals | — |
| Times and the memory of TypeScript fit the limits; Go took 3–7 s on Linux | Intel and Apple apart | yes | Measured anew |
| The reports have the same form | yes | yes | Yes; an own image has reading rules of its own |

**Edge cases.** A pair works, but the control solution needs more than half of the time: the limits of the profile for this architecture are too small and are measured again, not waived. On a slower computer a right solution exceeds the time: the reference runs there before the first result without full points, for an exceeded time within half of the limit. If it fails, the submission ends as `checker-error` without an attempt, and the next one tries again. A success is remembered only until DSH is restarted or Docker or the profile changes (CODE-37), independently of profile readiness. Docker Desktop has less memory than the profile needs: a cause of the check before the question, with the setting named. A Docker version change alone does not qualify the profile again; an actual failure still follows the ordinary unavailability or run-outcome path. A test on one system fails only sometimes: it counts as `fail` until its cause is known. The learner moves a course from Linux to Windows: a package carries no environment ([Task 42](42-export-course.md)); results stay as recorded.

**Different from Stepik.** Stepik runs in a browser and asks nothing of the computer. Here code runs on it, so the supported systems are named and proved.

## Data

No new record or field: this Task proves records that other Tasks write. What it reads as evidence:

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [LanguageProfileRecord](../../../docs/contracts/entities/practice.md#languageprofilerecord) | `imageDigest`, `architecture`, `emulated`, `limits`, `verifiedAt` | Stored; one digest per architecture. New limits for an architecture are a new version of the profile |
| [ExecutionEnvironmentRecord](../../../docs/contracts/entities/practice.md#executionenvironmentrecord) | `state`, `reason`, `serverVersion` | Stored; platform release evidence is recorded separately in the matrix |
| [LanguageOption](../../../docs/contracts/entities/practice.md#languageoption) | `emulated` | Derived: what the learner is told before the consent |

Two files in the repository are the result of this Task: the matrix, next to the design of Task 03, with system and version, architecture, Docker version, digest, date and cell; and the file of notices, which is part of the package.

**The file of notices** names each part with version or digest, source, licence and how it reaches the learner:

| Part | Licence | How it reaches the learner |
| --- | --- | --- |
| Python, Go and TypeScript Test Runners of Exercism, and the runner whose image serves SQL ([Task 51](51-sql-exercises.md)) | AGPLv3 | Downloaded from Docker Hub by digest. The notice names the source of exactly this version |
| An image of our own for ARM, if Task 03 chose it | AGPLv3 | Distributed by us: its complete source, the build recipe and every change must be offered with it |
| Exercises of the Exercism tracks used as control solutions or in a course | MIT, © Exercism | Shipped or copied: text of the licence and commit of the source; for an exercise in a course from `ContentOriginNote.licence` |
| CodeMirror 6 and the other libraries in the built package | Their own, read from the installed versions | Shipped in the bundle |

This is a list of duties, not legal advice. A part whose duties are unclear is not shipped until the owner has decided.

## Contract

This Task owns no operation and changes none: it proves on each system the ones that exist.

- `learn_profile_read:practice` (Task 14): the cause of an unsuitable computer, `emulated`, and the readiness per language.
- `learn_learner_write:practice` (Task 14): switching on and off later.
- `learn_environment_change:install`, `learn_environment_change:remove` (Task 31), `learn_environment_change:restore` (Task 33), `learn_environment_change:update`, `learn_environment_change:add-language`, `learn_environment_change:update-language`, `learn_environment_change:remove-language` (Task 35).
- `submitAnswer` (Task 21, code from Task 32), `startTrialRun` (Task 57), `learn_stop:code-check` (Task 32): the same outcomes on each system.

**Internal contract: the execution server** of [Check code in a closed container](56-closed-container.md). Its calls are the same everywhere. What may differ by system stands in one place in the code and is limited to:

- the [address](../../../docs/contracts/exercises.md#доступ-и-транспорт): Unix socket on Linux and macOS, named pipe on Windows, no network port on any;
- start, stop and recovery of the server process, without Bash, GNU tools, `sudo` or systemd (TD §3.2);
- finding the Docker endpoint: the chosen context, not one fixed path.

[`getStatus`](../../../docs/contracts/exercises.md#getstatus) has the same typed shape on every system, including Engine availability and optional version, profile states and control timestamps, active-run count and the current change ID. It does not report release evidence or per-restriction results. An unknown system is refused with its name and never treated like Linux.

**Lists:** none. **Events:** `practice` as in Task 31.

## Dependencies

- Blocking: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) supplies the release evidence requirements, the opened gate, the causes and the restoration.
- Blocking: [Add and remove languages through the agent](35-languages-add-remove.md) supplies adding, removing and both kinds of update.
- Blocking: [Solve SQL exercises](51-sql-exercises.md) supplies the fourth profile, its image and its control queries.
- Inherited: [Close the open questions of the execution server](03-execution-server-design.md) supplies the support matrix and the decision for ARM; the script and the recorded reports lie in [the experiments](../../experiments/README.md); Task 56 the server and the container; [Choose and install the optional execution build](31-execution-build-consent.md) the installation; [Run and submit code in the panel](32-run-submit-code.md) and Task 57 the code step.
- Evidence taken from other Tasks, no start blockers: [Generate executable exercises with checked tests](34-executable-generation.md) (TD §10 point 12) and [Import a course](43-import-course.md) (point 9 and the import of scenario 29). [Review the coverage of the PRD and the technical design](44-coverage-review.md) compares them with this matrix.

## Acceptance Criteria

- [ ] For each pair of the support matrix of Task 03, supported or not, all twelve checks have a result `pass`, `fail` or `blocked` with version, date and evidence, or with what is missing. The Task is finished only when macOS, Linux and Windows each have at least one pair with twelve `pass`; otherwise it stays open with the missing computer as its blocker, unless the owner decides explicitly to release without one of them. A pair with `fail` or `blocked` is not called supported in the release, and the learner reads the cause before the consent (scenario 30, PLAT-01, PLAT-03, PLAT-05, PLAT-11).
- [ ] The recorded solutions of the three languages and the recorded queries give the same outcome, the same points and the same cost of an attempt on each pair of the matrix that is called supported, with paths that hold spaces and Cyrillic letters (PLAT-02, PLAT-10).
- [ ] Release evidence for each supported pair covers every container restriction for the pinned profiles and enabled modes, showing the product's restricted calls and expected outcomes. Emulation is named beforehand and is accepted only with the same restrictions and limits (PLAT-07, PLAT-08, LIMIT-13, LIMIT-17).
- [ ] The plugin works without the environment on all three systems. Switching the practice on or off later, an update and a removal change no lesson, active check, attempt or point, and nothing is installed without a yes (scenario 29, PLAT-04, PLAT-12, ENV-14–ENV-17, ENV-29).
- [ ] The package holds the notices of all parts with the pinned versions, and the check of the package fails if a shipped library, an image digest or an exercise source has no entry (TD §9).

## Testing

- `pnpm run check` in CI on the three systems, with offline tests of the parts that differ: address, paths, stop of a process, choice of the Docker endpoint, an unknown system. They use a fake Docker and are no evidence for containers.
- Record the normal real product calls and responses for platform acceptance on authorised computers with harmless solutions only. Use the [recorded fixtures](../../experiments/README.md) for comparison: a difference in report shape or in the signal for a memory shortage stops the rest of that column until the reading rules are settled. Use substitutes for further request and outcome cases, including a version-only status change.
- Each cell links its log: command, system, architecture, Docker version, digest, duration. The log holds no token and no personal path.
- The points of TD §10: 1–3, 5–7, 10, 11, 13 and 14 by this matrix together with the tests of the Tasks that built them; 4 by checks 6–8; 8 by Task 32; 9 by Task 43; 12 by Task 34. Protection against deliberate forging in point 7 is not promised: the owner's decisions on isolation and on forged results apply (LIMIT-12, LIMIT-09).
- `pnpm run check:package` reads the file of notices against the lock file and the shipped list of profiles.
- Never on the owner's working DSH, his lasting stand or a computer with personal courses.

## Out of Scope

New languages and the ways of updating belong to [Add and remove languages through the agent](35-languages-add-remove.md), the restrictions themselves to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md), import and its diagnostic to [Import a course](43-import-course.md). The environment for materials with its own licences and systems is [Install the local material processing environment](46-processing-environment.md). Installing Docker for the learner, a remote host for execution and exercises for Windows or macOS are not built.
