# 33: Handle an unavailable runner and resource limits

**Stage:** Stage 4: practice with code execution

**Blocked by:** 57

**Issue:** #54

**Status:** needs-triage

**Sources:** [PRD §9.1](../../dsh-learn/prd.md#91-проверка-заданий), [§9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики), [§11, scenario 26](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части); technical design [§7](../../dsh-learn/technical-design.md#7-ограничения-ресурсов-и-безопасность) and [result trust boundary](../../dsh-learn/technical-design.md#граница-доверия-результата); [code practice](../../../docs/business-logic/code-practice.md): [LIMIT](../../../docs/business-logic/code-practice.md#пределы-и-изоляция), [UNAV](../../../docs/business-logic/code-practice.md#среда-недоступна), ENV-26, CODE-33, CODE-34; contracts [`learn_environment_change:restore`](../../../docs/contracts/exercises.md#learn_environment_changerestore), [causes of unavailability](../../../docs/contracts/exercises.md#причины-недоступности), [container of one check](../../../docs/contracts/exercises.md#контейнер-одной-проверки), [errors of the execution server](../../../docs/contracts/exercises.md#ошибки-сервера-выполнения); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** CODE-UNAVAILABLE

**Owns:** TD §7, §7 › Граница доверия результата; scenarios 26; screens CODE-UNAVAILABLE; rules LIMIT, UNAV; operations `learn_environment_change:restore`

**Shares:** rules CODE

**Tickets:** about 4–5.

## Context

[Task 32](32-run-submit-code.md) submits code and [Task 57](57-trial-run.md) runs it with an own input, but only with harmless fixtures: in a release both actions are closed. [Task 56](56-closed-container.md#open-go-qualification-evidence) recorded evidence for the restricted container on Linux amd64 with Docker 29.1.3, not platform or trial-run acceptance. [Task 63](63-no-restriction-check-on-computers.md#business-logic) removed the local self-check. The panel still needs words for an environment that is missing, stopped or broken.

## Goal

Learner code may run when the release evidence covers every required container restriction and the common gate opens. When it cannot run, the learner reads why, loses no code, attempt or point, and can have the environment repaired from the chat.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Technology.** Exercism Test Runners for Python, Go and TypeScript in local Docker Engine, a new container per check from the prepared image. This is software on the learner's computer, not the exercism.org service; no learner code leaves the computer.
- **Isolation as the owner decided on 2026-12-24:** an ordinary Docker container with restrictions. gVisor and a separate host are neither required nor offered. The restrictions apply to all code: written, pasted or received from the agent.
- **Release evidence and gate.** Cover all 13 restrictions of the [container contract](../../../docs/contracts/exercises.md#контейнер-одной-проверки) for each of the three base profiles and both modes. The profile settings differ; trial run also has a different command, a different TypeScript folder and bounded output to the learner rather than a report. Check the project's complete create request, its outcome handling and exact owned cleanup; record release evidence, not a local self-check or tests of Docker itself. Task 33 opens the one switch in the plugin server for submission and trial run together, in the same pull request as the release evidence. Until then `limits-not-verified` means the gate is closed, not that a learner profile failed a control.
- **Trust in the result.** A broken report gives no points. Forging on purpose is not prevented, and the product promises no protection against it: solution and Exercism tests share one container.
- **Unavailable state** in the step with the cause in words, and the restoration through the agent.
- Boards of `CODE-UNAVAILABLE`: 640 px `6355b972-e08b-8059-8008-f1051e8c05f7`, 1440 px with the program hidden `f8154918-27cf-80ee-8008-f1980f3eb400`; the others in the [state index](../../design-preparation-2026-11-17/handoff-state-index.json). Match density and shapes; only the palette differs, and the layout follows the width of the panel. «Отправить на проверку» stays active as on the board; the server refuses before accepting.
- A board is missing for a practice that is switched off ([screens](../screens.md#requirements-with-an-interface-and-no-screen)): the same place and shape as the unavailable state, but words that name a choice and not a failure.
- No open question of the owner is left in this Task. That a learner can forge a result on purpose was accepted on 2026-12-24 (LIMIT-09).
- **Instruction of the agent.** This Task writes the causes of an unavailable environment and the offer of its restoration into the [bundled onboarding skill of Task 14](14-onboarding-profile.md#scope) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner reads the cause, keeps working on the rest of the course and agrees to a repair. The agent names the cause, offers the restoration and calls it. The plugin server decides the availability and refuses. The execution server enforces the limits and cleans up.

| Rules | What this Task does |
| --- | --- |
| LIMIT-01, LIMIT-12 | Learner code never runs with the rights of DSH. All code counts as untrusted, in an ordinary Docker container |
| LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-14 | Proves by tests: limits of time, memory, processes, output, processor, space, files and report; no network; only the files of the exercise, no Docker and no secrets; no administrator rights and no way to get them |
| LIMIT-13, LIMIT-17, LIMIT-18 | The gate opens only after these tests, on each base language and for both kinds of run. It is one switch in the server code; no setting and no variable opens it |
| LIMIT-15 | Profile readiness on the learner's computer comes from its control runs; it does not open the release gate |
| LIMIT-16 | `/dev/shm` and message queues are closed, so nothing can be written past the limits of space and files |
| LIMIT-02, LIMIT-04 | The profile sets the numbers, an exercise may only lower them, a trial run gets the same, and the condition shows time and memory. Sample numbers of boards and prototype are not used |
| LIMIT-07 | A limit and a stop end the container itself, with every process in it |
| LIMIT-08 | Only containers and files with the mark of this installation are removed. A failed cleaning is recorded as a technical problem and changes no result |
| LIMIT-09 | The points follow the report; a report broken by accident gives none. Forging on purpose is accepted and not prevented |
| LIMIT-19 | Refuses a report of a wrong form, with an extra or repeated test, or «all passed» with a test missing: a technical failure. Tests missing after a failed one are failed tests of the solution |
| LIMIT-10 | Closed tests do not reach the browser. That the solution itself cannot read them is not promised |
| LIMIT-11 | A package or a generated exercise gets neither network nor a right to install; only the server's own list names images |
| CODE-33, CODE-34 | A compile error and an exceeded limit cost a submission attempt only when the solution's contribution is established; an exceeded limit gives 0 points, because its report is not read. An unknown cause costs no attempt. The ordinary native deadline outcome (Task 56 D6) is distinct from the fixed time control and still needs product evidence in the release acceptance below |
| UNAV-01 | A choice of the learner and a technical failure have different words |
| UNAV-02, UNAV-07, ENV-26 | The agent names the cause and offers the restoration. No installation and no repair starts by itself or without consent; the one try to start the server is not a repair (ENV-35) |
| UNAV-03, UNAV-08 | A profile known to be unavailable is refused before acceptance; a check that fails later costs no attempt and changes no points |
| UNAV-04, UNAV-05, UNAV-06 | Code, input and earlier results stay, the rest of the course works, and the course is not changed because of a failure |
| UNAV-09 | Each of the nine causes has its own words, table below |
| UNAV-10 | An environment that a former DSH Learn installed is brought to the new version by the update of Task 35, not by the restoration. Until then no code is sent and no attempt is spent |
| ENV-11, ENV-12 | A failure is not a refusal; the restoration repeats only what is broken |

Proposals among them, not confirmed by the owner: ENV-35, ENV-12, CODE-34, LIMIT-04, LIMIT-07, LIMIT-08, LIMIT-19, LIMIT-10, LIMIT-11, LIMIT-16, LIMIT-17, LIMIT-18, UNAV-08, UNAV-09, UNAV-10.

**Release evidence.** Assert the complete request against independent expected create options and limits. Leaving out a restriction must fail the assertion at the project's adapter boundary. The canonical container contract owns the required options; outcome and stream tests verify our handling of a confirmed stop, timeout or OOM and of bounded output and reports, including the absence of a report in trial mode. Keep the existing rules for attempts and cleanup. Use [the Task 56 record](56-closed-container.md#open-go-qualification-evidence) only for the configurations and modes it measured; close any missing learner-execution evidence here before opening the gate.

**Causes in the panel.** The first that applies from the top, the same for the step, a refusal and a run.

| `PracticeUnavailableReason` | What the learner reads | Way out |
| --- | --- | --- |
| `practice-unanswered` | The choice about exercises with code is still open | The agent asks |
| `practice-disabled` | Practice with code is switched off, by the learner's choice | Switch it on through the agent |
| `environment-not-installed` | The environment is not installed, is being removed or is in error; during an installation or repair only for a language that is not ready yet | Install or continue, Task 31 |
| `environment-outdated` | The environment was installed by a former version of DSH Learn: the execution server has another `apiVersion` | The update of [Task 35](35-languages-add-remove.md), until it is there removal and installation of Task 31; the restoration does not help |
| `server-not-responding` | The execution server or Docker does not answer | Restoration |
| `limits-not-verified` | This release does not permit submission or trial run | No learner action; Task 33 opens the common gate when the release evidence is complete |
| `language-not-installed` | This language is not installed yet | Add it, [Task 35](35-languages-add-remove.md) |
| `language-removed` | This language was removed | Add it again, Task 35 |
| `language-profile-broken` | The environment of this language is broken | Restoration |

**States of the environment** that this Task adds to those of Task 31:

| State | Event | New state |
| --- | --- | --- |
| `ready`, `partially-ready` | After an update of DSH Learn the execution server has another `apiVersion` | `unavailable`, «среда установлена прежней версией DSH Learn»; no run is sent, no attempt is spent |
| `ready`, `partially-ready` | The start by the plugin failed or Docker does not answer | `unavailable` with the cause |
| `unavailable` | The next reading finds a compatible server, available Docker and ready profiles | `ready` or `partially-ready`, without a question: nothing was repaired |
| `unavailable`, `partially-ready` | Consent to the restoration | `installing`, then `verifying` for profiles needing controls; ready languages keep working |
| Restoration running | Everything passes, or some languages fail | `ready`, or `partially-ready` with these languages in `error` |
| Restoration running | DSH or the system restarted | `awaiting-continuation`; the same call goes on without a second question |
| Restoration running | Practice switched off | `halted`; what is installed stays |
| Restoration running | The server cannot be started or no profile can be made ready | `unavailable` with the new cause; a repeat is possible |

**Edge cases.** Docker stops during a check: the submission fails with `environment-unavailable`, the attempt stays free, and it is not checked again by itself after the restoration (CODE-28). The report was already read: the result counts. The computer is restarted or the server stops: the plugin starts it itself (ENV-35), and only a failed try is shown here. Only the version of an available Docker Engine changed: no new work and no change to readiness or admission (ENV-36). The execution server cannot remove a container: the result stands, the problem is recorded, the next start cleans up. Several causes at once: the first in the table. The whole installed course needs code: theory and other exercises stay open, and a change of the course is agreed separately.

**Different from Stepik.** Stepik does not describe what its own failure costs; here [it costs no attempt](../../dsh-learn/prd.md#93-попытки). Stepik runs code on servers apart from the learner. Here the learner owns the computer that checks, so protection against deliberate forging is not promised.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ExecutionEnvironmentRecord](../../../docs/contracts/entities/practice.md#executionenvironmentrecord) | `state` `unavailable`, `reason`, `pendingChange` with `restore`, `checkedAt` | Stored; independent of the release gate |
| [LanguageProfileRecord](../../../docs/contracts/entities/practice.md#languageprofilerecord) | `state` `error`, `reason`, `verifiedAt`, `limits` | Stored; the limits never change within a version |
| [PracticeAvailability](../../../docs/contracts/entities/practice.md#practiceavailability) | `available`, `reason`, `languageProfileIds` | Derived from choice, environment and profiles |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | `failureReason`: `environment-unavailable`, `report-invalid`, `checker-error`, `interrupted` | Stored; a refusal before acceptance is a [ClosedSubmissionRecord](../../../docs/contracts/entities/practice.md#closedsubmissionrecord) |
| [CheckDiagnostics](../../../docs/contracts/entities/server-only.md#checkdiagnostics) | `rawReport`, `environmentOutput` | Kept for a time on the server, never sent to the browser |

No new table. A failure of the environment writes nothing into the choice, drafts, attempts, points or the course. A saved `ready` is not proof: before each acceptance and run the server asks `getStatus`.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_environment_change:restore` | Agent, at the learner's request; always asks | Only `kind: 'restore'` | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome) with `practice`: `applied` means started; `already-applied` without a question when the check finds everything working; `declined`; `no-answer`; `consequences-changed` | `dsh-learn/precondition-failed`: `practice-not-enabled`, or `environment-not-ready` when nothing is installed, then `install`, or when the server has another `apiVersion`, because the same server would start again, then the update. `dsh-learn/environment-busy`: wait for `pendingChange`. `dsh-learn/permission-denied` with `action`: name the setting of DSH, do not go around it. `dsh-learn/confirmation-unavailable`: go on in a chat open in the browser | Starts the server and reinstalls only broken profiles: downloaded layers stay, control runs start anew for those profiles. Ready languages are not touched. An interrupted restoration goes on without a second question. Earlier submissions are not checked again |

Full description, the source of truth: [`learn_environment_change:restore`](../../../docs/contracts/exercises.md#learn_environment_changerestore) and the [common order](../../../docs/contracts/exercises.md#общее-для-изменений-среды): the question shows the cause, what will be done and downloaded; the learner's consent comes first, then the permission of DSH.

**Internal contract: the execution server.** The calls exist since Tasks 56, 32 and 57. This Task proves and completes:

- the [restrictions](../../../docs/contracts/exercises.md#контейнер-одной-проверки) and the [order in which the outcome is decided](../../../docs/contracts/exercises.md#предел-раньше-отчёта);
- the [errors](../../../docs/contracts/exercises.md#ошибки-сервера-выполнения): `profile-not-ready`, `profile-not-found` and `docker-unavailable` are a refusal before acceptance and `environment-unavailable` after it; `no-space` the latter; a call without an answer has an unknown outcome and starts no second run;
- the [cleaning](../../../docs/contracts/exercises.md#восстановление-и-уборка) at the start and after each run.

**Events and lists.** `practice` on every change of the state; the open code step then reads its availability again. There is no list.

**Used and extended operations.**

- `getStep` (Task 08): `practice` with `available: false` and the first cause.
- `submitAnswer` (Task 21): the refusal `practice-unavailable` with `practiceReason`, the last in the order, so that an empty answer or a used up limit is named first.
- `startTrialRun` (Task 57): the error `dsh-learn/practice-unavailable` with `reason`. A failure after the answer is the state `not-started`.
- `getTrialRun` (Task 57), `learn_stop:code-check` (Task 32): work without the execution server as well; a stopped submission stays stopped.
- `learn_profile_read:practice` (Task 14): the state `unavailable` with the cause in words for the agent.

## Dependencies

- Blocking: [Try code with an own input](57-trial-run.md) supplies the trial run, for which the same restrictions are proved.
- Inherited: [Run and submit code in the panel](32-run-submit-code.md) supplies the code step, the submission, the classification of outcomes and the closed gate.
- Inherited: [Choose and install the optional execution build](31-execution-build-consent.md) supplies the order of a change; [Check code in a closed container](56-closed-container.md) the restricted container and historical evidence; [Close the open questions of the execution server](03-execution-server-design.md) the numbers of the profiles and the policy of trust.
- Consumers: [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md) records platform-specific product evidence on the other systems and on ARM. Until then they are reported as untested.

## Acceptance Criteria

- [ ] Release evidence for each base profile covers all required restrictions for both submission and trial run: the exact restricted create request, the normal real product call and answer, and our handling of limits, output and cleanup. The same pull request opens submitting and running; without that evidence both stay closed (LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-12–LIMIT-18).
- [ ] An exceeded time or memory ends every process of the container and costs one submission attempt when the solution's contribution is established; an interruption without an established cause costs none. Afterwards nothing of this check is left, and foreign containers and images are untouched. The release evidence includes the ordinary native deadline outcome: an active run at `timeMs`, confirmed normal stop of its exact owned container, and the product classifies the outcome as a time limit. [Task 56's fixed time control](56-closed-container.md#open-go-qualification-evidence) is not that evidence; ordinary native D6 was left unmeasured (LIMIT-07, LIMIT-08, CODE-33, CODE-34).
- [ ] A report that is damaged, too large, has an extra or repeated test, or claims success with a test missing changes no attempt and no points (LIMIT-09, LIMIT-19).
- [ ] For each cause the step shows its own words, a refusal of the learner differently from a failure, as on the `CODE-UNAVAILABLE` boards in all four themes with at least 3:1 contrast. Code, input, attempts, points, consent and the rest of the course stay (scenario 26, UNAV-01–UNAV-06, UNAV-08, UNAV-09).
- [ ] The restoration starts only after a consent that shows the cause, repairs only what is broken and ends as ready or with a new cause. Without consent nothing is repaired, downloaded or changed (UNAV-02, UNAV-07, ENV-26).

## Testing

- Reuse recorded evidence on its exact revisions and environments. Check the complete restricted requests for both modes with a substitute and keep outcome cases (including previously observed natural completion, an unconfirmed stop, OOM, output and report precedence) on controlled adapter responses. Record the normal real product call and answer, including the outstanding ordinary native D6 observation, only as part of this Task's existing learner-execution acceptance on an authorised disposable stand with harmless fixtures. Platform-specific evidence belongs to [Task 37's existing acceptance](37-platforms-updates.md#acceptance-criteria). Do not repeat a Docker restriction suite, introduce a self-check or add a native check to Task 63.
- Unit tests of the reports: recorded ones of Task 03 (tests missing or broken, a process that ended itself, a memory shortage) and made ones: extra, repeated and missing test, wrong version, too large, not JSON.
- Service tests with a fake server: every cause and their order, a stop of Docker before acceptance, during the check and between report and record, a failed cleaning, a restoration that is refused, interrupted and repeated.
- Component tests through `apply(ctx)` for the nine causes, narrow and wide, with keyboard and focus. Compare with the `CODE-UNAVAILABLE` snapshots. Run `pnpm run check`.
- On the stand: stop the execution server and submit: it is started again without a question. Then make its start fail, read the cause, agree to the restoration in the chat, submit again. The same with a stopped Docker. Name system, architecture and Docker version in the evidence. What passes on Linux amd64 says nothing about macOS, Windows, ARM or emulation: these are listed as untested for Task 37, above all the memory flag of Docker, swap and the sizes of folders in memory.

## Out of Scope

Installing and removing the environment belong to [Choose and install the optional execution build](31-execution-build-consent.md), updating it and the languages to [Add and remove languages through the agent](35-languages-add-remove.md), the acceptance on the other systems to [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md). A check apart from the solution, protection against deliberate forging and a remote host are not built.
