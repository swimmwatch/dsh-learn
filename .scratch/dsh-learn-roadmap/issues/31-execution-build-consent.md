# 31: Choose and install the optional execution build

**Stage:** Stage 4: practice with code execution

**Blocked by:** 14, 63, 67, 74

**Issue:** #51

**Status:** needs-triage

**Sources:** [PRD §9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики), [PRD §11, scenarios 23 and 27](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части); technical design [§5](../../dsh-learn/technical-design.md#5-языковой-профиль-и-установка-новых-языков), [onboarding and installation](../../dsh-learn/technical-design.md#выбор-при-онбординге-и-установка-сборки), [choice and readiness](../../dsh-learn/technical-design.md#выбор-пользователя-отдельно-от-готовности-среды), [new-course onboarding](../../dsh-learn/technical-design.md#связь-с-онбордингом-нового-курса), [§3](../../dsh-learn/technical-design.md#3-состав-устанавливаемой-сборки), [§9](../../dsh-learn/technical-design.md#9-лицензии-и-обновления), [§10](../../dsh-learn/technical-design.md#10-приёмка-будущей-интеграции); [code practice](../../../docs/business-logic/code-practice.md#выбор-практики-и-установка-среды): ENV, [languages](../../../docs/business-logic/code-practice.md#языки) LANG-01, LANG-02, [limits](../../../docs/business-logic/code-practice.md#пределы-и-изоляция) LIMIT-13–LIMIT-16; contracts [`learn_environment_change:install`](../../../docs/contracts/exercises.md#learn_environment_changeinstall), [`learn_environment_change:remove`](../../../docs/contracts/exercises.md#learn_environment_changeremove), [execution server](../../../docs/contracts/exercises.md#сервер-выполнения); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §9.1.1; TD §5, §5 › Выбор при онбординге и установка сборки, §5 › Выбор пользователя отдельно от готовности среды, §5 › Связь с онбордингом нового курса; scenarios 23, 27; rules ENV; operations `learn_environment_change:install`, `learn_environment_change:remove`

**Shares:** TD §3, §10; rules DIAG, LIMIT, LANG

**Tickets:** about 5.

## Context

[Task 14](14-onboarding-profile.md) asks at the first set-up whether the learner wants exercises that run code, stores the answer for the DSH profile and reports the environment as `not-installed`. [Task 03](03-execution-server-design.md) decided the delivery and the support matrix, and [Task 56](56-closed-container.md) built the execution server with its container and three languages, which only a developer can start. The learner has no way yet to get it, and nothing asks for consent.

## Goal

A learner who said yes gets a working local environment for Python, Go and TypeScript from the current DSH chat, knows beforehand what it changes on the computer, and can remove it. A learner who said no, or has not answered, gets nothing installed and loses nothing else.

## Scope

- **Technology.** Code is checked by the ready-made Exercism Test Runners in local Docker Engine: Linux containers on every system, a new container per check from an image pinned by its digest. This is software on the learner's computer, not the exercism.org service: no learner code leaves the computer. The container is an ordinary one with restrictions; gVisor is neither required nor offered.
- **Installer** as designed in Task 03: after the learner opts into code practice, it checks the computer before asking separately to confirm the installation. The check changes nothing, starts no container and downloads nothing. After installation is confirmed and DSH permits it, the installer installs the execution server of Task 56, leads the installation of the languages, and can continue and remove. DSH Learn does not install Docker, does not reconfigure an existing one and does not restart DSH.
- **Start.** The plugin starts an installed environment itself, with a new token and without a question, at three moments: when DSH starts, when the practice is switched on, and once when the environment is needed and the server does not run. The consent to the installation covers it. With the practice switched off it is not started. Only a failed try makes it `unavailable`, and the restoration then asks (ENV-26).
- **Version-only status changes.** If Docker remains available, a different version reported by `getStatus` leaves ready profiles and their control timestamps intact and starts no work. It does not change the separate LIMIT-18 gate. A failed start or unavailable Engine still follows the ordinary unavailability path.
- **Licences.** The question says that the runners are under the AGPLv3, with a link to the source of each, and that Docker, which the learner installs, comes under the terms of Docker. An exercise of the Exercism tracks, where one is used, is under the MIT licence. The release ships the notices in [Task 37](37-platforms-updates.md).
- No form of installation or administration in the panel, and no board: the conversation is the only surface.
- Open questions of this area do not block the installation: [question 57](../../../docs/business-logic/owner-questions.md#вопрос-57) (comparison of output) keeps `outputComparison` at `false` in all three profiles until the answer.
- **Instruction of the agent.** This Task writes the offer, the installation and the removal of the code environment into the [bundled onboarding skill of Task 14](14-onboarding-profile.md#scope) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner answers in the chat. The agent asks, explains and calls the operations. The plugin server asks the DSH question itself, then the permission of DSH, and leads the change. The installer reads what Docker says about itself; everything else with Docker is done by the execution server.

| Rules | What this Task does |
| --- | --- |
| ENV-01, ENV-03 | Course, panel and every exercise that needs no engine work without the environment and during its installation |
| ENV-33, ENV-23 | Installs the Exercism Test Runners locally; no code goes to an outside service |
| ENV-05, ENV-06, ENV-07 | If the learner declines code practice or has not answered that question, nothing is downloaded or started and Docker is not polled. An installed Docker does not override a refusal; a refusal removes no program |
| ENV-08, ENV-34 | After opt-in and the read-only check, the installation question names Docker and whether it is there, downloads, disk space, languages with versions, emulation, licences, and that code is checked on this computer. Before installation is confirmed, no container starts and nothing is downloaded. If installation is declined or unanswered, no work follows the check |
| ENV-09, ENV-10, LANG-02 | A language is ready only after six real runs with the expected outcome: correct, wrong, compile or syntax error, exception in one test, time exceeded, memory exceeded. The seventh control run, a trial run with an input, comes with [Task 57](57-trial-run.md); if only it fails, the language is ready without that run |
| LIMIT-15, LIMIT-16 | After the pinned download, each language goes straight into its [control runs](../../../GLOSSARY.md#language). Every container keeps all restrictions, including the IPC restrictions; release evidence is separate from readiness |
| ENV-35, ENV-36 | An installed environment is started at three moments without a new question. A Docker version change alone starts nothing and leaves readiness and admission unchanged |
| ENV-11, ENV-30 | A failure or a removal does not change the choice. After a removal the agent asks separately whether to switch the practice off |
| ENV-12, ENV-25, LANG-01 | Readiness is decided per language. Python, Go and TypeScript are offered; ready parts stay and are not installed again |
| ENV-13 | Docker is not reconfigured without consent and DSH is not restarted |
| ENV-14, ENV-15 | A later yes takes the same way and rewrites no prepared course |
| ENV-16, ENV-17, ENV-29 | Switching off and removing change no lesson, draft, attempt, point or progress. New runs are closed by the choice, even if the environment is on the disk |
| ENV-18, ENV-22 | No form in the panel. The browser neither controls Docker nor names an image or a command |
| ENV-19, ENV-20 | One environment per DSH profile serves all courses; deleting a course does not remove it |
| ENV-24 | One change at a time; a second one is refused with the reason |
| ENV-27, ENV-28, ENV-31, LANG-15 | Removal only at the learner's request, after affected courses, exercises and active checks are shown. It waits for active checks and erases only resources with the mark of this installation |
| LANG-09 | A language that failed keeps `error` and its cause; the others work |
| PLAT-03, PLAT-05, PLAT-07–PLAT-09 | Checks this system and architecture; the presence of a Docker program is not readiness; names emulation, and continues after a restart of the system |

Proposals among them, not confirmed by the owner: ENV-34, ENV-35, ENV-10, ENV-12, ENV-13, ENV-20, ENV-22, ENV-24, ENV-25, ENV-27, ENV-28, ENV-30, ENV-31, ENV-32, LANG-09, LANG-15, LIMIT-16, PLAT-07, PLAT-08, PLAT-09.

Rules of the group in other Tasks: ENV-02, ENV-04 and ENV-32 (question, stored answer, asking again) in [Task 14](14-onboarding-profile.md); ENV-21 (a package names languages and installs nothing) in [Task 43](43-import-course.md); ENV-26 (cause and restoration) in [Task 33](33-runner-unavailable-limits.md); the update of ENV-27 and ENV-31 in [Task 35](35-languages-add-remove.md). Generation reads the choice and the readiness in [Task 34](34-executable-generation.md).

**States of the environment** ([full table](../../../docs/business-logic/code-practice.md#выбор-и-готовность--два-разных-состояния)). The choice is a separate record and stays `enabled` in every row, unless the learner changes it.

| State | Event | New state |
| --- | --- | --- |
| `not-installed` | Consent and permission of DSH | `installing` |
| `not-installed` | Consent, but DSH refuses the permission | `not-installed`, the cause is named |
| `installing` | The server and the image of the first language are in place; controls start | `verifying` |
| `verifying` | All languages pass their controls | `ready` |
| `verifying` | Some languages pass and some fail | `partially-ready`, the failed ones in `error` |
| `installing`, `verifying` during an installation | The server could not be installed or no profile qualified | `error` with the cause; what is installed stays |
| `installing`, `verifying` during an installation | DSH or the system restarted | `awaiting-continuation` |
| `installing`, `verifying` during an installation, `awaiting-continuation`, `error` | Practice switched off | `halted`, what is installed stays |
| `awaiting-continuation`, `error`, `halted` with practice on again | The same change is called | `installing` from the unfinished part, no second question |
| `ready`, `partially-ready` | DSH started again, the server runs | The same state, no question |
| `ready`, `partially-ready` | The start by the plugin failed | `unavailable` with the cause |
| `ready`, `partially-ready` | Only the version of an available Docker Engine changed | The same state; no change starts |
| Any installed | Removal confirmed | `removing`; new runs are closed |
| `removing` | Resources of this installation erased | `not-installed` |
| `removing` | An error or a restart | `removing`; a repeat goes on |

A language that is `ready` works while another one is downloaded, checked or waits to go on. The way out of `unavailable` belongs to Task 33, or to Task 35 when a former DSH Learn installed the environment, `updating` to Task 35; adding, updating or removing one language leaves the environment `ready` or `partially-ready`.

**Edge cases.** Docker is missing: the learner is told, DSH Learn does not install it, nothing is downloaded. `docker info` reports Windows containers or no support of a limit: refused before the question, with that cause. A control outcome does not match: that profile gets `error` with the cause. Too little space for an image: the change fails, the choice stays. The learner switches the practice off during a download: the download stops, installed parts stay. Two chats ask for the installation: the first consent starts it, the second gets `dsh-learn/environment-busy`. Stopping the turn of the agent does not stop a started change. A removal is asked for during a check: the check ends first. Practice was off when DSH started and is switched on later: the server is started then, nothing is repaired. The computer was restarted: the environment works again without a question.

**Different from Stepik.** Stepik checks code on its own servers and has nothing to install. Here [the environment is local and optional](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [PracticeChoiceRecord](../../../docs/contracts/entities/practice.md#practicechoicerecord) | `choice` | Stored by Task 14, only read here |
| [ExecutionEnvironmentRecord](../../../docs/contracts/entities/practice.md#executionenvironmentrecord) | `state`, `reason`, `pendingChange`, `completedParts`, `serverVersion`, `checkedAt` | Stored in `execution_environment`, one per DSH profile. The last checked state: asked again before use |
| [LanguageProfileRecord](../../../docs/contracts/entities/practice.md#languageprofilerecord) | `languageProfileId`, `language`, `version`, `replaces`, `state`, `reason`, `capabilities`, `limits`, `imageDigest`, `architecture`, `emulated`, `verifiedAt` | Stored in `language_profiles`. `capabilities` are written once with the end of the control runs: `trialRun` is what the seventh one showed (Task 57). After that only `state`, `reason` and `verifiedAt` change. Digest and architecture stay on the server |
| [EnvironmentChange](../../../docs/contracts/entities/practice.md#environmentchange) | `install` with `languages`, `remove` | Stored inside `pendingChange` |
| [EnvironmentChangePreview](../../../docs/contracts/entities/practice.md#environmentchangepreview) | `downloads`, `affected`, `activeChecks`, `shown` | Derived, the text of the question |
| [ConfirmationRecord](../../../docs/contracts/entities/changes.md#confirmationrecord) | The consent to this change | Stored before the environment is touched |
| [PracticeView](../../../docs/contracts/entities/practice.md#practiceview) | `environment`, `reason`, `pendingChange`, `languages`, `availableLanguages`, `affected` | Derived; the end of a change is read here |

This Task adds the tables `execution_environment` and `language_profiles`. The change starts with the write of `execution_environment` with `pendingChange` and ends with the write of `language_profiles`, then of `execution_environment` with `pendingChange: null`. A failure between the two writes is settled at the next start by `getStatus` ([write order](../../../docs/contracts/entities/persistence.md)). The token of the server lies in the credential service of DSH, not in these records. Containers, images and folders carry the mark of this installation.

## Contract

Both are variants of the agent tool `learn_environment_change`; the panel has none.

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_environment_change:install` | Agent, at the learner's request; always asks | `kind`; `languages`: required, at least 1, no repeats, each from `availableLanguages[].language`; no default | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome) with `practice`: `applied` means started, not finished; `already-applied`; `declined`; `no-answer`; `consequences-changed` | Common errors below. `failedChecks`: `practice-not-enabled`, `language-unsupported`, `environment-not-ready` with the cause when the computer does not fit. The environment is installed and the named language is missing or in `error`: `language-not-installed`, the way is `add-language` of Task 35 | Installs the server, then downloads and runs the controls for each language in turn. An interrupted installation goes on without a second question; ready parts are not installed again |
| `learn_environment_change:remove` | The same | Only `kind: 'remove'` | The same; nothing installed is `already-applied` | Common errors below. The choice does not matter | Closes new runs at once, waits for active checks, erases server, profiles and images of this installation. Docker, foreign and shared images stay. A repeat goes on with an interrupted removal |

Full descriptions, the source of truth: [`learn_environment_change:install`](../../../docs/contracts/exercises.md#learn_environment_changeinstall), [`learn_environment_change:remove`](../../../docs/contracts/exercises.md#learn_environment_changeremove), and the [common order](../../../docs/contracts/exercises.md#общее-для-изменений-среды) of all changes.

**Common errors.** `dsh-learn/precondition-failed` with `failedChecks`: act by `detail`. `dsh-learn/environment-busy` with `environment: 'execution'` and `pendingChange`: wait for its end; the processing environment of [Task 46](46-processing-environment.md) does not make this one busy. `dsh-learn/permission-denied` with `action`: name the setting of DSH and do not go around it. `dsh-learn/confirmation-unavailable` with `reason`: go on in a chat that is open in the browser.

**Two answers for one change.** First the learner's consent in one DSH question written by the server, then the permission of DSH through `ctx.approval.request`. Neither replaces the other. Conditions and consequences are checked again after the answer; if they changed, the result is `consequences-changed` and nothing is done.

**Check of the computer,** by the installer, after opt-in to code practice and before the installation confirmation: supported system and processor, free space, Docker answers, and `docker info` reports Linux containers (`OSType`) and support of the limits of memory, swap, processes and processor (`MemoryLimit`, `SwapLimit`, `PidsLimit`, `CpuCfsQuota`). On Linux also access to Docker without administrator rights, on macOS a running Docker Desktop with enough memory for its virtual machine, on Windows virtualisation and WSL 2. The check is read-only: no container is started and nothing is downloaded. Each failed line is a cause of its own in words. Reported support is not release evidence.

**Internal contract: the execution server** of [Task 56](56-closed-container.md). This Task installs it, starts it and calls [`getStatus`](../../../docs/contracts/exercises.md#getstatus), then [`putChange`](../../../docs/contracts/exercises.md#putchange) with `install-profile` for each chosen language in turn, or with `remove-all`. Each installation goes from `downloading` to `control-runs`, and readiness is read from the resulting profile status. It follows a change with [`getChange`](../../../docs/contracts/exercises.md#getchange) and ends it with [`stopChange`](../../../docs/contracts/exercises.md#stopchange). The installer itself is not part of that protocol; its contract comes from Task 03.

**Events and lists.** The server sends `practice` on every new state. There is no list with pages.

**Used and extended operations.**

- `learn_profile_read:practice` (Task 14): this Task adds the state checked now with `getStatus`, waiting at most 2 seconds and only when the choice is `enabled`; also `pendingChange`, `languages`, `availableLanguages` and `affected`. An unreachable server is the value `unavailable`, not an error.
- `learn_learner_write:practice` (Task 14): this Task adds that `disabled` stops a running installation with `stopChange` and leaves `halted`; a removal goes on. `enabled` installs nothing by itself, but starts an environment that is already installed.
- After the end of an installation with a language in `error`, a repeat is a new change with a new question: `add-language` (Task 35) for one language, `restore` (Task 33) for all and for the server. An environment that a former DSH Learn installed, with another `apiVersion`, is not repaired by `restore`: until the update of Task 35 is there, the agent offers `remove`, then `install`.

## Dependencies

- Blocking: [Accept milestone 4: exercises, attempts and points](67-accept-exercises.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Stop testing Docker on the learner's computer](63-no-restriction-check-on-computers.md) keeps Task 56's restricted container and three profiles, with readiness based on controls rather than a local restriction self-check.
- Inherited: [Close the open questions of the execution server](03-execution-server-design.md) supplies the installer, the support matrix and the numbers.
- Blocking: [Onboard a new course in the chat](14-onboarding-profile.md) supplies the question, the stored choice and `learn_profile_read:practice`. This Task reads the choice and does not ask again in every course.
- Inherited: [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies the agent tools, the DSH question and the permission.
- Related, not blocking: [Install the local material processing environment](46-processing-environment.md) installs the separate environment for materials. One consent does not cover the other, and a failure of one does not touch the other.

## Acceptance Criteria

- [ ] After opt-in to code practice, the installer checks the computer without changing it. The learner sees dependencies, downloads, space, versions, emulation and licences before confirming installation. Until confirmation no container starts and nothing is downloaded; if it is declined or unanswered, no work follows the check. After confirmation and the permission of DSH a language becomes ready only when its six control runs give the expected outcomes (scenario 23, ENV-08–ENV-10, ENV-34, LIMIT-15).
- [ ] After a refusal of code practice or without an answer to that question, nothing is downloaded or started and Docker is not polled, even if it is installed; every exercise without an engine still works. No answer is not stored as a no (scenario 27, ENV-05–ENV-07).
- [ ] A failed language, a refused permission, a full disk or a restart leaves the choice and the ready languages as they were. The same call goes on from the unfinished part without a second question (ENV-11, ENV-12, PLAT-09).
- [ ] A removal shows the affected exercises and erases only resources of this installation, while Docker, foreign images, courses, attempts and points stay (ENV-27–ENV-31).
- [ ] After a restart of DSH or of the computer, a stop of the server and a practice switched off and on, a ready environment works again without a question; with the practice switched off nothing is started; a failed start names its cause. Only the Docker version changed: no new change or container, same readiness, control timestamp and admission (ENV-06, ENV-35, ENV-36).

## Testing

- Table-driven tests of choice × state × event, with a fake execution server: every row of the table above, two chats, a repeated call, a changed consequence between question and answer.
- With recorded answers of `docker info`, cover Windows containers, an unsupported limit, no access and no Engine response. Check that declining or not answering the practice question does not poll Docker, that opt-in allows only the read-only check before installation confirmation, and that declining or not answering that confirmation does not start further work.
- With a fake execution server, cover one and several selected profiles, interruptions during download and controls, restart handling and version-only status reads. Check our removal selection beside an unrelated container and image with substitutes. Use the normal native install/status/removal path once to confirm the adapter call and result (see [What to test](../../../AGENTS.md#what-to-test)).
- One path through the real chat: question, consent, permission, reading of the end. Run `pnpm run check`.
- Evidence is from the system it was taken on. macOS, Windows and ARM are proved in Task 37 and are reported as untested until then.

## Out of Scope

The execution server, the container and the control runs belong to [Check code in a closed container](56-closed-container.md); submitting by the learner to [Run and submit code in the panel](32-run-submit-code.md) and the trial run to [Try code with an own input](57-trial-run.md); release evidence, the unavailability state and restoration to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md); updates and further languages to [Add and remove languages through the agent](35-languages-add-remove.md); exercises with code to [Generate executable exercises with checked tests](34-executable-generation.md); the acceptance on three systems to [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md).
