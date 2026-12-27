# 35: Add and remove languages through the agent

**Stage:** Stage 4: practice with code execution

**Blocked by:** 31, 33, 68, 75

**Issue:** #56

**Status:** needs-triage

**Sources:** [PRD §9.1.1](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики), [§11, scenarios 24 and 25](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части); technical design [§1, item 3](../../dsh-learn/technical-design.md#1-принятое-направление-и-границы), [§5](../../dsh-learn/technical-design.md#5-языковой-профиль-и-установка-новых-языков), [add a language](../../dsh-learn/technical-design.md#добавь-язык-через-агента), [remove a language](../../dsh-learn/technical-design.md#удали-язык-через-агента); [languages](../../../docs/business-logic/code-practice.md#языки): LANG, CODE-35, ENV-24, ENV-29, ENV-31, PLAT-12; contracts [`learn_environment_change:update`](../../../docs/contracts/exercises.md#learn_environment_changeupdate), [`learn_environment_change:add-language`](../../../docs/contracts/exercises.md#learn_environment_changeadd-language), [`learn_environment_change:update-language`](../../../docs/contracts/exercises.md#learn_environment_changeupdate-language), [`learn_environment_change:remove-language`](../../../docs/contracts/exercises.md#learn_environment_changeremove-language), [order of all changes](../../../docs/contracts/exercises.md#общее-для-изменений-среды), [`putChange`](../../../docs/contracts/exercises.md#putchange), [language profile](../../../docs/contracts/entities/practice.md#languageprofilerecord); [recorded runs of the Test Runners](../../../docs/research/exercism-test-runners.md)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §5 › «Добавь язык» через агента, §5 › «Удали язык» через агента; scenarios 24, 25; rules LANG; operations `learn_environment_change:update`, `learn_environment_change:add-language`, `learn_environment_change:update-language`, `learn_environment_change:remove-language`

**Shares:** scenarios 30; rules ENV, LIMIT, PLAT

**Tickets:** about 5.

## Context

[Task 31](31-execution-build-consent.md) installs the environment with the languages that the learner chose at that moment, and can remove it as a whole. It cannot be updated. An exercise is tied to a pinned language profile, not to "the latest Python". There is no way yet to add one language later, to remove one, or to bring one language or the whole environment to a newer version, and a language name in a package installs nothing.

## Goal

The learner asks in the chat for a language and can use it once real runs have proved it, or asks to remove it, or to update it or the whole environment, and first reads which exercises that touches. Drafts, attempts, points and running checks stay as they are.

## Scope

- **Technology.** A language is a ready-made Exercism Test Runner in local Docker Engine: an image pinned by its digest, a new container per check. This is software on the learner's computer, not the exercism.org service; no learner code leaves the computer. The editor is CodeMirror 6.
- **Four changes:** add, update and remove one language, and update the environment, which is the execution server with every installed language. Each has one question with its consequences, the permission of DSH, a way to go on after an interruption, and an end that is read, not guessed.
- **An update of the environment** puts the new server and any new profile versions beside the old ones, qualifies the new profiles through their control runs and retains unchanged ready profiles without repeating controls. The old compatible version works meanwhile; an incompatible server cannot check code before the switch but does not waive qualification of new profiles. The switch follows after the active checks have ended. The versions are those that this version of the plugin ships; the agent names none.
- **What makes a language "ready to offer".** The plugin ships a list of profiles; only a profile of this list can be installed. Each entry has all of this, and a language without one of these parts is not in the list:

  | Part | Why |
  | --- | --- |
  | Image with a digest per architecture, its source and licence | It is pinned and can be told to the learner |
  | Version of the language, capabilities, all eight limits | LANG-03, LIMIT-03, LIMIT-04 |
  | Rules for reading its reports, taken from real runs of this image | A wrong answer must be told from an exception (CODE-38) |
  | Seven control solutions with their expected outcomes: the six of ENV-10 and a trial run with an own input | ENV-10. If only the trial run fails, the profile is ready with `trialRun: false` |
  | A mode of CodeMirror 6 with highlighting | A language without it does not count as supported (CODE-35) |
  | `replaces`: every earlier version that it stands in for | Exercises keep their pinned profile |

- The list holds Python, Go and TypeScript; SQL joins it with [Task 51](51-sql-exercises.md). This Task adds no other language: it writes the steps for a developer who adds one next to the list.
- A course does not move to a new language. A second language of an exercise is a new version of the exercise with its own tests, made by [Task 34](34-executable-generation.md) and agreed as any change of prepared content.
- Languages are managed in the chat only. How an exercise shows that its language is missing is settled in [Task 33](33-runner-unavailable-limits.md), so nothing here is open.
- **Instruction of the agent.** This Task writes adding, updating and removing a language and the update of the environment into the [bundled onboarding skill of Task 14](14-onboarding-profile.md#scope) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner asks and agrees with a button. The agent explains and calls operations. The plugin server writes the question, asks DSH for permission and leads the change. The execution server downloads, checks, waits and erases.

| Rules | What this Task does |
| --- | --- |
| LANG-04 | Adding and removing starts from a request in the chat, nowhere else |
| LANG-01, LANG-02 | Python, Go and TypeScript are always on offer. An exercise lists a language only if it has its own implementation and tests for it and the profile is ready |
| LANG-05 | With the practice switched off the agent first agrees on switching it on. Asking for a language is not that answer |
| LANG-06 | Without a ready solution the agent says so and names what is on offer. Whether to develop one is agreed apart |
| LANG-07, ENV-10 | A new language is ready only after its control runs on this computer |
| LANG-08, LANG-14 | No prepared exercise moves to a new language, and neither its language nor its tests are replaced silently |
| LANG-03 | An exercise keeps its pinned profile for good. Another profile checks it only if it names the pinned one in `replaces` |
| LANG-09 | A failed installation of one language leaves the others working |
| LANG-10 | Before a removal and an update the learner sees the exercises by course, their number and the running checks |
| LANG-11, LANG-12 | After the consent no new check starts on a removed profile. A running one ends on its own pinned profile, unless the learner stops it |
| LANG-13, ENV-29 | Conditions, drafts, attempts, points and progress stay |
| LANG-15 | An image that another profile or a foreign container uses stays on the disk |
| LANG-16 | Installing a compatible version again brings the checks back, for the same exercises and with their code |
| LANG-17, PLAT-12 | A new version of a language or of the environment is proved beside the old one and takes over only then. Past results do not change |
| ENV-27, ENV-28, ENV-31 | The environment is updated only at the learner's request, after affected courses, exercises and active checks are shown. The switch waits for the active checks; afterwards only resources of this installation are erased |
| LIMIT-15 | The new profile must pass its control runs; a failed qualification keeps the old version. Every container keeps the restrictions, and a new pin needs its own release evidence |
| CODE-35 | Highlighting comes with the plugin, so code stays readable after a removal |
| ENV-24 | One change of this environment at a time |
| PLAT-08 | If the computer has no image of its architecture, the question names the emulation in a line of its own |

Proposals in this section, not confirmed by the owner: ENV-10, ENV-24, ENV-27, ENV-28, ENV-31, LANG-03, LANG-09, LANG-15, LANG-16, LANG-17, CODE-37, PLAT-08, PLAT-12.

All rules of the group LANG are carried out here. LANG-02 and LANG-12 are also enforced where checks start, in [Task 32](32-run-submit-code.md).

**States of a language** ([full table](../../../docs/business-logic/code-practice.md#языки)).

| State | Event | New state | New checks |
| --- | --- | --- | --- |
| No record, or `absent` | Consent and permission to add | `installing` | no |
| `installing` | The six runs of ENV-10 as expected | `ready` | yes |
| `installing` | A failure, or DSH restarted («установка прервана») | `error` with the cause; what was downloaded stays | no |
| `error` | The same language is asked for again, new consent | `installing` | no |
| `installing` | The practice is switched off | `error` «установка остановлена»; what was downloaded stays | no |
| `error` | Removal confirmed | `absent` | no |
| `error` | Update confirmed | `updating`; no checks meanwhile | no |
| `updating` from `error` | The new one failed, or a restart | `error` with the new cause | no |
| `updating` | The practice is switched off | The former state and version | as the choice allows: no |
| `ready` | Update confirmed | `updating`: the old one works, the new one is proved beside it | yes, old |
| `updating` | The new one passed | The new one `ready`, the old one erased after its last check | yes, new |
| `updating` | The new one failed, or a restart | `ready` with the old version and the cause; a repeat is possible | yes, old |
| `ready` | Removal confirmed | `removing`, or at once `absent` without running checks | no |
| `removing` | Last check ended or stopped, image erased | `absent` | no |
| `removing` | Cleaning failed, or a restart | `removing`; the removal can be repeated | no |

During a change of one language the state of the environment as a whole stays `ready` or `partially-ready`, and during its update the old version works, unless the server has another `apiVersion`. So a ready language keeps working while another one is changed. The cause `environment-not-installed` appears only for a language that is not ready itself.

**States of the environment during its update.**

| State | Event | New state |
| --- | --- | --- |
| `ready`, `partially-ready` | Update confirmed | `updating`: the old version checks code |
| `unavailable`, another `apiVersion` | Update confirmed | `updating`; code cannot be checked until the end |
| `updating` | The new server is ready, new versions of previously `ready` profiles passed their controls, and active checks ended | After the deciding write and completion of the switch: `ready`, or `partially-ready` if a language was in `error` before and still is. Unchanged ready profiles are retained without new controls |
| `updating` | An error, a replacement for a `ready` profile fails its controls, or a restart before the deciding write | The former server, profiles and state with the cause, naming the language if it failed; the update can be repeated. Started from `unavailable`, it remains `unavailable` with the new cause |
| `updating` | A restart after the deciding write | Complete the switch before the first run; no rollback |

**Which profile checks an exercise.** A ready profile that names the pinned one in `replaces`; of several, the one that no other ready profile replaces. Otherwise the pinned one while it is ready or being updated; otherwise the language is not available for this exercise. The chosen one is written into the submission and stays for it.

**Edge cases.** The language is removed while the learner writes: the code stays, submitting is refused with `language-removed`. During a check: the check ends and counts. The last language is removed: the environment stays. A package names a language never installed: `language-not-installed`, adding it is its own request. The new version has no trial run: «Запустить код» disappears for its exercises, submitting stays. The first result without full points on a new profile counts only after the reference has passed there; otherwise it is `checker-error` without an attempt, and the next submission tries the reference again (CODE-37). A module preparation or a repeated check of past attempts is running: the question names it apart from the learner's checks. The run in progress ends; the next one is refused, and that operation ends by its own rules ([Task 34](34-executable-generation.md)). A check starts before the answer: `consequences-changed`. Docker stops in the middle: the language gets `error`, the others are unavailable.

**Different from Stepik.** Here [a language takes space on the learner's computer, so the learner decides](../../dsh-learn/prd.md#911-устанавливаемая-среда-программной-практики).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [LanguageProfileRecord](../../../docs/contracts/entities/practice.md#languageprofilerecord) | `languageProfileId`, `language`, `version`, `replaces`, `state`, `reason`, `capabilities`, `limits`, `imageDigest`, `architecture`, `emulated`, `verifiedAt` | Stored in `language_profiles`; after the control runs `capabilities` is written once, with `trialRun` as its control run showed; otherwise only `state`, `reason` and `verifiedAt` change. A new version is a new record. The record of a removed language stays as `absent`: it tells a removed language from one never installed |
| [ExecutionEnvironmentRecord](../../../docs/contracts/entities/practice.md#executionenvironmentrecord) | `state`, `pendingChange`, `completedParts`, `serverVersion`, `reason` | Stored; a change of a language occupies the environment |
| [EnvironmentChange](../../../docs/contracts/entities/practice.md#environmentchange) | `add-language` with `language`; `update-language`, `remove-language` with `languageProfileId`; `update` | Stored in `pendingChange` |
| [EnvironmentChangePreview](../../../docs/contracts/entities/practice.md#environmentchangepreview) with [AffectedExercises](../../../docs/contracts/entities/practice.md#affectedexercises) | `downloads`, `affected` with `courseId`, `title`, `stepIds`; `activeChecks`, `shown` | Derived, the text of the question |
| [LanguageOption](../../../docs/contracts/entities/practice.md#languageoption) | `languageProfileId`, `language`, `version`, `capabilities`, `emulated` | Derived from the shipped list without the ready ones |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | `runLanguageProfileId` | Stored by Task 32, only read here to count running checks |

**Order of writing** ([table](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда)). Every change writes `confirmations` and `execution_environment.pendingChange` first.

- Update of the environment, [all or nothing](../../../docs/contracts/exercises.md#learn_environment_changeupdate): the new server and any new profile versions are checked beside the old ones. New profile records stay `installing` until the switch; unchanged ready profiles are retained. When all replacements for ready profiles have passed their controls, new submissions name the new or retained profile and wait in `accepted`; the active runs end on the old compatible server. Then `execution_environment` gets the new `serverVersion` and `pendingChange: null`: this write takes effect. After it the server marks the qualified new profiles `ready`, removes the replaced ones and sends the waiting submissions; after a stop it finishes this before the first run. After a stop before that write the old compatible version stays, or the environment stays `unavailable` if the old server was incompatible. Waiting submissions fail with `environment-unavailable`, without an attempt.
- Update of a language: the new record in `ready` with its `replaces` takes effect, then the old one is erased. After a failure between the two writes the new one works and the server finishes the cleaning by itself.
- Removal: `removing` takes effect, then the image goes, then `absent`. After a failure in between new checks stay closed and the removal is repeated at the learner's request.

None of them writes a course, a draft, a result or an attempt. Only an update of the environment that ends without the switch writes the failure of the submissions that waited for it.

## Contract

All four are variants of the agent tool `learn_environment_change`. The panel has none.

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_environment_change:update` | Agent, at the learner's request; always asks | Only `kind: 'update'`. The version is pinned in the plugin | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome) with `practice`: `applied` means started, not finished; nothing newer is `already-applied`; `declined`; `no-answer`; `consequences-changed` | Common errors below. `failedChecks`: `practice-not-enabled`; `environment-not-ready` unless the state is `ready`, `partially-ready`, or `unavailable` only because the server has another `apiVersion`. In that case no old version can check code meanwhile, the question says so, and a failure leaves `unavailable` | Qualify new profile versions, retain unchanged ready profiles, wait for active checks, switch and remove replaced profiles. A failure or restart before the deciding write leaves the old compatible version or `unavailable`; after the write a restart completes the switch |
| `learn_environment_change:add-language` | Agent, at the learner's request; always asks | `kind`; `language`: required, one of `availableLanguages[].language`; no default. The agent names no version and no image | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome) with `practice`: `applied` means started, not finished; `already-applied`: it is ready; `declined`; `no-answer`; `consequences-changed` | Common errors below. `failedChecks`: `practice-not-enabled`: agree on enabling first; `environment-not-ready`: install or restore the environment; `language-unsupported`: say so, offer what is there | Downloads the image by its digest, runs the control solutions. A failure stays with this language. A language in `error` is tried again with a new question: the parts that are there stay, the control runs start anew |
| `learn_environment_change:update-language` | The same | `kind`; `languageProfileId`: required, from `PracticeView.languages`, in `ready` or `error`. The plugin chooses the new version | The same; nothing newer is `already-applied` | Common errors below. `practice-not-enabled`, `environment-not-ready`. `dsh-learn/entity-not-found` with `entity: 'language-profile'`: read the practice again | Installs the new profile, runs its controls, switches, erases the old one after its last check. A failure or a restart before the switch keeps the old one, with the cause in `reason` |
| `learn_environment_change:remove-language` | The same | `kind`; `languageProfileId`: required, from `PracticeView.languages` | The same; no such profile is `already-applied` | Common errors below. The choice of the practice does not matter | Closes new checks at once, waits for running ones, erases the image if nobody else uses it. A repeat goes on with an interrupted removal without a second question |

Full descriptions, the source of truth: [`learn_environment_change:update`](../../../docs/contracts/exercises.md#learn_environment_changeupdate), [`learn_environment_change:add-language`](../../../docs/contracts/exercises.md#learn_environment_changeadd-language), [`learn_environment_change:update-language`](../../../docs/contracts/exercises.md#learn_environment_changeupdate-language), [`learn_environment_change:remove-language`](../../../docs/contracts/exercises.md#learn_environment_changeremove-language).

**Common errors.** `dsh-learn/precondition-failed` with `failedChecks`: act by `detail`. `dsh-learn/environment-busy` with `environment: 'execution'` and `pendingChange`: wait for its end. `dsh-learn/permission-denied` with `action`: name the setting of DSH, do not go around it. `dsh-learn/confirmation-unavailable` with `reason`: go on in a chat that is open in the browser.

**The question.** One DSH question written by the server, then the permission of DSH; neither replaces the other. Adding shows language, version, download, space, emulation and the licence of the runner with a link to its source, and that prepared courses do not move to it. An update shows both versions, and for the environment those of the server and of every language. An update and a removal show the exercises by course with their total and the running checks. A removal adds that conditions, drafts, attempts and points stay.

**Internal contract: the execution server** ([`putChange`](../../../docs/contracts/exercises.md#putchange)). Adding is `install-profile`; an update of a language is `install-profile` of the new version, then `remove-profile` of the old one; a removal is `remove-profile`. An update of the environment starts the new server beside the old one, sends it `install-profile` for new language versions, and sends `remove-profile` for the replaced profiles after the switch. Each `install-profile` goes from `downloading` directly to `control-runs`. If no language version changes, neither profile changes nor new control runs are needed; [`getStatus`](../../../docs/contracts/exercises.md#getstatus) reports Engine availability and profile readiness. The server accepts only identifiers of the list shipped with it, so neither a package nor an exercise nor the agent can name an image. `remove-profile` goes through `waiting-for-runs` and `removing`. The control runs of the new version compare its reading rules as well.

**Lists.** `languages`, `availableLanguages` and `affected` come whole, without pages, search or sorting; `affected` is grouped by course. The learner sees languages in an exercise in the order of the author. **Events:** `practice` on every state; an open code step then reads its availability again.

**Used and extended operations.**

- `learn_profile_read:practice` (Task 14, readiness from Task 31): this Task adds the states `installing`, `updating`, `error` and `removing` of single languages, removed languages in `availableLanguages`, and the progress of the change in `pendingChange`.
- `learn_learner_write:practice` (Task 14): switching the practice on, before a language is added. Switching it off during an installation stops the installation.
- `learn_environment_change:install` (Task 31) takes the languages of the first installation; afterwards a missing one is added here. `learn_environment_change:restore` (Task 33) tries again all languages in `error` at once, and the server itself; with another `apiVersion` it refuses with `environment-not-ready`, because only an update helps; one language is tried again with `learn_environment_change:add-language`.
- `learn_stop:code-check` (Task 32): the only way to end a running check before a removal; the learner asks for it.
- `getStep` (Task 08), `submitAnswer` (Task 21), `startTrialRun` (Task 57): unchanged; they answer with `environment-outdated` while the server has another `apiVersion`, and with `language-removed`, `language-not-installed` or `language-profile-broken` from Task 33.

## Dependencies

- Blocking: [Accept milestone 5: code and large materials](68-accept-code-large.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Choose and install the optional execution build](31-execution-build-consent.md) supplies the installed environment, the installer and the order of a change with its two answers. The execution server with `putChange`, the control runs and the three base profiles come from [Check code in a closed container](56-closed-container.md), on which Task 31 builds.
- Blocking: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) supplies the opened gate and the causes in the step, and through it [Run and submit code in the panel](32-run-submit-code.md) the running checks and their stop.
- Consumers: [Solve SQL exercises](51-sql-exercises.md) adds its profile this way; [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md) repeats the four changes on every system.

## Acceptance Criteria

- [ ] A language is offered to exercises only after a request, a consent, the permission of DSH and the expected control runs. With the practice switched off nothing starts before a separate yes; a language without a ready solution is named as such, and no download happens (scenario 24, LANG-02, LANG-04–LANG-07).
- [ ] A failed or interrupted installation leaves the other languages working and names the cause; a new request with a new consent tries it again and keeps what was downloaded. No prepared exercise changes its language or tests (LANG-08, LANG-09, LANG-14).
- [ ] Before a removal the learner sees the exercises by course, their number and the running checks. After the consent no new check starts, a running one ends on its pinned profile and counts, and conditions, code, attempts, points and progress are the same as before (scenario 25, LANG-10–LANG-13).
- [ ] An image that a foreign container or another profile uses stays. Installing a compatible version again makes the same exercises checkable with the saved code (LANG-15, LANG-16).
- [ ] An update of a language or of the environment takes over only after the required new profiles qualify through their controls and the active checks end. Unchanged ready profiles stay without new controls. An incompatible former server cannot check code before the switch; the qualification rule still applies. A failure or restart respects the deciding write and no past result changes (LANG-17, PLAT-12, ENV-27, ENV-31).

## Testing

- Service tests with a fake execution server: every row of the table of states; choice × state × operation with each `failedChecks` code; two chats at once; a consequence that changes between question and answer; a stop of the process before and after each write of both kinds of update and of a removal; an update of the environment with a running check, with one required language that fails its controls (nothing switches), with a server of another `apiVersion`, with a submission that arrives while the switch waits, and with a stop before and after the write that takes effect; a removal during a preparation.
- Table-driven tests of the choice of the profile: pinned, replaced once, replaced twice with the middle record gone, removed, in `error`, and two ready successors.
- A test of the shipped list: every entry has all parts of the table in Scope, and CodeMirror 6 has a mode for its `language`.
- On an authorised disposable stand with real Docker: add Go to an environment with Python; remove it during a running check, once to the end and once with a stop; add it again and submit the saved code; an update from a fixture profile with an older digest, once with a control run that fails on purpose; a foreign container on the same image. Use fixtures, never personal courses.
- One path through the real chat with question, consent and permission. Run `pnpm run check`. The evidence counts for Linux amd64 only; the images exist for `linux/amd64` alone, so ARM with emulation, macOS and Windows are proved in Task 37.

## Out of Scope

Installing and removing the environment as a whole belong to [Choose and install the optional execution build](31-execution-build-consent.md), the causes in the step and the restoration to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md), a second language for an exercise to [Generate executable exercises with checked tests](34-executable-generation.md), the proof on three systems to [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md). A further programming language, a runner with another contract and an installer inside a course package are not part of this Task.
