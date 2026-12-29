# 43: Import a course

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 15, 31, 33, 42

**Issue:** #68

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §4.3, §8.5, §9.1.1; PRD §11 scenarios 15, 29; [technical design](../../dsh-learn/technical-design.md) §8, §8.2; [installation](../../../docs/business-logic/course-sharing.md#2-установка-пакета): IMP; [onboarding of the recipient](../../../docs/business-logic/course-sharing.md#3-онбординг-получателя): RCPT-05, RCPT-12, RCPT-15, RCPT-20, RCPT-21; [diagnostic of an installed course](../../../docs/business-logic/onboarding-and-diagnostic.md#диагностика-вне-нового-курса): DIAG; [library and navigation](../../../docs/business-logic/library-and-navigation.md): LIB-55, LIB-56, NAV-47–NAV-49; [materials](../../../docs/business-logic/materials.md#согласие-хранение-и-установленный-курс): KB-19, KB-20; contracts [installation](../../../docs/contracts/reading.md#агент-установка-пакета), [access](../../../docs/contracts/conventions.md#доступ), [write order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда), [limits](../../../docs/contracts/conventions.md#технические-пределы)

**Designs:** none: this Task has no panel screen.

**Owns:** scenarios 15; rules IMP; operations `learn_preview:install`, `learn_discard:installation`, `learn_work_start:install`

**Shares:** PRD §8.5; scenarios 13, 29; rules RCPT, LIB, NAV, DIAG, COURSE, ENV, KB

**Tickets:** about 5.

## Context

[Task 42](42-export-course.md) produces a package with prepared content, checks, starting rules and questions of the author, but nothing reads it. Library, program and diagnostic know an installed course from a fixture only.

## Goal

The recipient names a package file in his DSH chat, sees what it contains and what is missing, and gets his own copy of the finished course. After the start diagnostic he studies all prepared lessons in any order.

## Scope

- Everything is a dialogue in the chat that the recipient chose. The panel has no button and no form for it (IMP-01). Missing sources are named in the chat; the panel marks only what is not available.
- **The package is untrusted data.** It is read as a stream and checked before anything of the course exists.
- **The start diagnostic comes before the lessons** (owner, 2026-12-24). Until then they are closed, in the panel and on the server. «Не знаю» is a full answer, and the result closes no lesson.
- The order in the chat: the course is installed, external sources and the diagnostic are announced, the choice of practice is asked if it is needed and was never made, then the diagnostic. [Task 59](59-recipient-onboarding.md) puts the author's questions before the diagnostic. Until it exists, they are only stored.
- **The recipient gets their own knowledge base** (proposal, KB-19, EXP-48): the author's base is not in the package. After importing sources, the Session agent follows [Task 47](47-course-knowledge-base.md) to check the search tools and build the base without a separate build request; the import and diagnostic do not wait. If tools are unavailable, explain word search and build when a later course Session can use them, not from an installation hook.
- The installation stores the author's questions and starting values. Asking the questions, changing the values and taking a missing source from the recipient belong to Task 59.
- [Open questions](../../../docs/business-logic/owner-questions.md), with the recommendation until the answer: 33, a package of the course is already installed (name it and create a second course only with consent, without progress); 34, whose starting values apply (the recipient's language and detail, the author's threshold, limit and counting rule); 35, which chat is the main one (the chat of the installation).
- **Instruction of the agent.** This Task writes the installation with the order of its dialogue into the bundled skill about courses of [Task 13](13-agent-course-tools.md) and tries it on the stand in a new chat. Its description names «установить курс из пакета» as a trigger.

## Business logic

**Actors.** The recipient names the file, confirms and answers the diagnostic. The agent shows and asks. The server checks, asks the DSH question itself and installs. The author sees nothing of it.

| Rules | What this Task does |
| --- | --- |
| IMP-01, IMP-02 | Starts from a request in the chat, apart from creating a course from materials |
| IMP-03, IMP-04, IMP-05, IMP-06, IMP-19 | Creates a personal copy with every prepared module unchanged, with the weights, maximum points and threshold of the package, and without attempts, points and marks |
| IMP-07, IMP-23 | Before the installation shows contents, external sources, limitations, needed languages, the points available without the environment and whether the threshold is reachable without it |
| IMP-08, IMP-09 | Installs without the external sources and says for each what to supply or open |
| IMP-10, IMP-20, LIMIT-11, TEACH-38 | Runs nothing from the package and gives it no right to install, to use the network or to instruct the agent |
| IMP-11, IMP-18 | Checks format, checksum, completeness, links, paths and size before a course exists, and refuses with the exact reason, also for an unknown format version |
| IMP-12 | The course appears in the library whole or not at all |
| IMP-13, IMP-30, IMP-31 | Leaves the file and other courses unchanged. Deleting the file does not touch the course, and deleting the course does not touch the file |
| IMP-14, IMP-15, IMP-16, IMP-17, IMP-21 | Installs no Docker, no Exercism Test Runner and no language, keeps a saved refusal, treats a missing choice as no consent, keeps dependent exercises with the missing part named, and leaves enabling and adaptation to separate agreements |
| IMP-22, ENV-32 | Asks for the choice of practice when the package has code exercises and no choice was made; the installation does not wait |
| IMP-24, IMP-25, IMP-28, IMP-35 | Names an installed course of the same source with both versions and creates a second one only after consent, with a distinguishable title and without progress. A deleted course does not count |
| IMP-26, IMP-27, IMP-36 | Refuses a second installation of the same source course while one runs; after its end a new preview asks by IMP-24 or IMP-25. Continues an interrupted one with the same future course, and removes it on request after a confirmation |
| IMP-29, COURSE-11, COURSE-76 | Gives new identifiers to course, modules, lessons, steps and materials and starts their versions again, with all links kept |
| IMP-32, IMP-33, IMP-34, COURSE-18 | The course belongs to this DSH profile and is seen from any folder; open panels show it at once; a new package does not update it |
| IMP-37, KB-19, KB-20, MENV-09 | The agent builds a separate base from imported sources when the tools are usable, without delaying import. Otherwise it explains word search once. Without sources there is no base, and the teacher uses the lessons |
| RCPT-05, DIAG-32, DIAG-40 | Runs the mandatory diagnostic without points, about 5–10 minutes, with questions from the description, the plan and the prepared modules |
| DIAG-33 | Changes no prepared lesson by the result of the diagnostic |
| RCPT-12, RCPT-15, DIAG-34, DIAG-46, NAV-49 | Opens all lessons of prepared modules after the last answer, whatever the answers are, without a restart of the panel |
| RCPT-20, RCPT-21, LIB-55, LIB-56, NAV-47, NAV-48 | Until then shows the course, «О курсе» and the program with lesson titles and says how to continue in the chat; the server refuses step content, «Изучено» and answers. The agent announces this before the first question |
| DIAG-41, DIAG-47 | A refused or postponed diagnostic keeps the lessons closed and the answers saved; it can go on in any chat; the one reminder comes with Task 59. A repeated or deeper check later closes nothing |
| TEACH-67, TEACH-68, TEACH-69 | Makes the chat of the installation the main one. If it already is the main chat of another course, the course gets none and a new chat is offered |

Proposals in this section, not confirmed by the owner: COURSE-11, COURSE-76, ENV-32, LIMIT-11, IMP-20, IMP-07, IMP-11, IMP-12, IMP-18, IMP-22, IMP-23, IMP-24 and IMP-25 (question 33), IMP-26, IMP-27, IMP-36, IMP-37, IMP-38, IMP-28, IMP-29, IMP-30, IMP-35, RCPT-21, LIB-55, LIB-56, NAV-48, KB-19, KB-20, MENV-09, EXP-48, EXP-50, DIAG-40, DIAG-41, DIAG-47, TEACH-67 (question 35), TEACH-69, TEACH-38. The other rules are approved.

Rules in other Tasks: IMP-38 (a source that the recipient supplies) and the rest of the group RCPT (RCPT-01–RCPT-04, RCPT-06–RCPT-11, RCPT-13, RCPT-14, RCPT-16–RCPT-19, RCPT-22) in [Task 59](59-recipient-onboarding.md).

**States of the installation.** The operation belongs to the DSH profile: no course exists yet.

| State | Event | New state |
| --- | --- | --- |
| File named | A check fails | Unusable: the reason; another file is needed |
| File named | Every check passes | Contents shown, with a course already installed if there is one |
| Contents shown | Refusal, skipped or closed question | Not started, nothing changed |
| Contents shown | «Установить», «Создать второй курс» or «Продолжить» | «В работе», not yet in the library |
| «В работе» | The course record is written | «Готово»: the course waits for the diagnostic |
| «В работе» | Stop or restart of DSH, or an error | «Остановлено» or «Ошибка» with the reason, no course in the library |
| «Остановлено», «Ошибка» | A new start of the same package | «В работе» again, the same future course |
| «Остановлено», «Ошибка» | Confirmed refusal | Closed; its files and records are removed |

**Lessons of an installed course** are closed or open, and nothing else is stored for it: they are open exactly when the mandatory diagnostic is finished. The states of the whole onboarding belong to Task 59.

**Edge cases.**

- The file changes between the shown contents and the start, or during the installation: a new check, or the state «Ошибка» with `package-invalid`.
- No space or a failed write: «Ошибка» with `storage-error`.
- A file that the author did not pass on (EXP-50): its block keeps place, caption and text alternative and says «Материал не передан вместе с курсом».

**Different from Stepik.** There the author changes one common course for everybody. Here the recipient owns his copy, and no update arrives.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `origin` with the [PackageIdentity](../../../docs/contracts/entities/course.md#packageidentity) that recognises the same package, `state: 'active'`, `currentPlanVersion: 1`, `rules` of the package, `preferences` (the recipient's language and detail, or the author's if he named none; the other fields only from the recipient's shared facts; question 34), `mainSessionId` | Stored; its writing makes the course exist |
| [InstallPreview](../../../docs/contracts/entities/sharing.md#installpreview) | `invalidReason`, `proposedTitle`, `modules`, `sources`, `limitations`, `languageRequirements`, `practice`, `pointsWithoutEnvironment`, `passThreshold`, `existingCourses`, `unfinishedOperationId`, `shown` | Derived; in memory of one chat |
| [RecipientOnboardingRecord](../../../docs/contracts/entities/sharing.md#recipientonboardingrecord) | `questions` from the package, no answers, `route` and `remindedAt` are `null` | Stored, table `recipient_onboarding`, one per course; Task 59 fills the rest |
| [RecipientOnboardingView](../../../docs/contracts/entities/sharing.md#recipientonboardingview) | `lessonsOpen` | Derived from the diagnostic |
| Materials of the package | `addedBy: 'package-author'`, `packagedState` (`included` or `external`), `packageTransfer: 'undecided'` | Stored by the [table of the installation](../../../docs/contracts/entities/sharing.md#packagedsource): the author's permission does not pass to the recipient's own export |
| Operation of the kind `package-install` | the future `courseId`, `state`, `stopReason`, `failure`, `closeReason` | Stored in `operations` of Task 47 |

- **Order of writing:** `confirmations`, `operations` with the future `courseId`, the files, all records of the course, then **`courses`** directly as `active`, then `operations` with `done`. Before the bold record only the reading of operations and `learn_stop:operation` accept the identifier.
- **After a break** a continuation checks what is there by checksums and writes the rest. A refusal closes the operation first, then removes files and records; the cleaning goes on after a restart.
- **The new table** `recipient_onboarding` gets a strict schema, its owner and its line of the recovery, and raises `generation` ([Task 54](54-safe-storage.md)).
- The server closes files with checks and solutions itself, whatever the package says.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_preview:install` | Agent, tool `learn_preview` | `path`: required, not empty, a regular file allowed by the file policy of the chat, no network address. `title`: optional, 1–200 characters, default the title of the package, or «Название (2)» if it is taken | InstallPreview. An unusable package is an answer with `invalidReason`: `too-large`, `not-a-package`, `format-unsupported`, `checksum-mismatch`, `unsafe-path`, `incomplete`, `broken-links` | `dsh-learn/invalid-input`: correct the field. `dsh-learn/material-unavailable`: no such file, no access or it changed while it was read; name another path or repeat | None. Every call gives a new `previewId`; another title needs a new call. With an unfinished installation its title applies and `title` is ignored |
| `learn_work_start:install` | Agent, tool `learn_work_start`, on request and in the chat that showed the contents | `previewId`: required. There is no `courseId` | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with a running operation, `already-applied`, `declined`, `no-answer`, `consequences-changed` | `dsh-learn/invalid-input`: contents of another kind. `dsh-learn/preview-outdated`: show again. `dsh-learn/precondition-failed`: `package-invalid`. `dsh-learn/operation-state-conflict`: another installation of this source course runs; wait and show again. `dsh-learn/confirmation-unavailable`. `dsh-learn/write-failed`: read the operations without a course, then repeat | Always asks, also to continue; says that lessons open after a short diagnostic. Repeat key is `previewId`, then the package: an unfinished installation continues, a finished one leads to the question about a second course |
| `learn_discard:installation` | Agent, tool `learn_discard` | `operationId`: required, an operation `package-install` | ConfirmationOutcome: `applied` with the closed operation, `already-applied`, `declined`, `no-answer`, `consequences-changed` | `dsh-learn/entity-not-found`. `dsh-learn/content-unavailable`: what the installation wrote or its owner is not fully known; then no question, no closing record and no cleaning ([rule](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе)). `dsh-learn/operation-state-conflict`: it runs, stop it first; or it is finished, delete the course. `dsh-learn/confirmation-unavailable`. `dsh-learn/write-failed`: read the operation, then repeat | Always asks and says what goes and what stays. Repeat key is `operationId`. A new installation of the package gets a new `courseId` and does not wait for the cleaning |

Full descriptions, the source of truth: [`learn_preview:install`](../../../docs/contracts/reading.md#learn_previewinstall) (order of the checks), [`learn_work_start:install`](../../../docs/contracts/reading.md#learn_work_startinstall), [`learn_discard:installation`](../../../docs/contracts/reading.md#learn_discardinstallation).

**Answers to the agent** have the [common form](../../../docs/contracts/tools.md#размер-ответа-и-продолжение): texts of the package are marked as data. A record that cannot be read gives `dsh-learn/content-unavailable`.

**Events.** `library` after the installation: panels read `listCourses` again and show «Ждёт диагностики». `lessons-opened` after the last answer of the diagnostic: panels read `getCourse`, `getProgram` and `listCourses` again.

**Closed lessons.** The step, its files, sources, «Изучено», the draft, answers and code runs, and `learn_solution_read` of Task 30 once it exists, answer `dsh-learn/diagnostic-required`, and the panel shows the explanation of LIB-56. The contract gives this refusal to every such operation. This Task proves them all on an installed course and adds a refusal that is missing.

**Used and extended operations:**

- `learn_learner_write:diagnostic-start` and `learn_learner_write:diagnostic-update` of Task 15: this Task uses the kind `required` for an installed course, which needs no goal and no material, and sends `lessons-opened` at its end. `learn_course_read:diagnostic` reads it.
- `listCourses` of Task 05 and `getProgram` of Task 07 show `awaitingDiagnostic` of a real course.
- `learn_course_read:course` of Task 13 returns `recipientOnboarding` with the received questions; `learn_course_read:operations` and `learn_stop:operation` of Task 47 get the kind `package-install`, and without a course the first one lists unfinished installations.
- Apply the first-build flow of Task 47 in the import Session or when the agent later has both sources and tools (KB-19). Keep the preview and start for a cloud model or to continue a stopped build.
- `learn_profile_read:practice` and `learn_learner_write:practice` of Task 14 read and store the choice of practice. `learn_course_write:link-conversation` of Task 13 changes the main chat.
- `learn_course_write:recipient-questions` of Task 42 holds the recipient's own questions, never the received ones.

## Dependencies

- Blocking: [Export a prepared course](42-export-course.md) supplies the archive with its manifest, questions and marks of the sources.
- Blocking: [Run the short diagnostic without scores](15-start-diagnostic.md) supplies the diagnostic, its saved answers and its end.
- Blocking: [Choose and install the optional execution build](31-execution-build-consent.md) supplies the saved choice and, apart from it, the readiness of the environment.
- Blocking: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) supplies the code exercise in the panel and the state that names what is missing.
- Inherited: Task [47](47-course-knowledge-base.md) for long operations and the base, Tasks [05](05-course-library.md) and [07](07-course-program.md) for the waiting course.
- Followed by [Onboard the recipient of a course](59-recipient-onboarding.md): the author's questions, the starting values and the missing sources.
- Related, not blocking: Task [35](35-languages-add-remove.md) adds a language the package needs.

## Acceptance Criteria

- [ ] In the chat the recipient sees contents, missing sources, languages and points without the environment, confirms, and gets every prepared module unchanged as his own course without progress. The file and other courses stay as they were (scenario 15, IMP-03–IMP-09, IMP-13, IMP-19, IMP-23, IMP-29).
- [ ] Until the diagnostic is finished, the panel shows the course, «О курсе» and the program with lesson titles and says how to go on in the chat, without a button, and the server refuses step content, «Изучено» and answers. After the last answer, also when all are «не знаю», all lessons open without a restart of the panel, and a later check closes nothing (RCPT-15, RCPT-20, DIAG-34, DIAG-46, DIAG-47, LIB-55, LIB-56, NAV-47–NAV-49).
- [ ] The agent announces the diagnostic at import and resumes it in any chat after a break. It builds the recipient's separate base from the package sources when the tools are usable, including in a later Session if necessary. Otherwise it explains word search once. No sources means no base, and the diagnostic changes no prepared lesson (RCPT-05, RCPT-21, DIAG-33, DIAG-41, IMP-37, KB-19, KB-20, MENV-09).
- [ ] A damaged, incomplete, too large, unknown or unsafe package creates nothing and names its reason. After a break at any step there is either a whole course or an installation that can be continued or removed, never a second course without consent (IMP-11, IMP-12, IMP-18, IMP-20, IMP-24–IMP-27, IMP-36).
- [ ] With a saved refusal or without a choice nothing is installed and no choice changes; code exercises stay and name what is missing. The author's knowledge base is not in the course (scenario 29, IMP-14–IMP-17, IMP-21, EXP-48).

## Testing

- Archive tests with harmless fixtures: each reason of `invalidReason`, a path with `..`, a link of the file system, a repeated path, an excess of the unpacked size with a false header, a closed file marked as open, a link to a file that is not listed, `null` in place of a file where it is not allowed. A package of Task 42 passes.
- Service tests with a break after each step of writing, two installations of one source course, the same and another package, a deleted source course, a taken title, a chat that is the main one of another course.
- A table test: every operation of «Closed lessons» refuses before the diagnostic and works after it, also without the panel.
- Agent tests: dialogue order, a postponed diagnostic, all answers «не знаю», a first build with sources and usable tools, word search and later build when tools are unavailable at import, and no build without sources.
- On the disposable stand with two DSH profiles: export in one, installation with a restart, diagnostic and first lesson in the other. The waiting course has no board: check it at 300, 480 and 640 px in base and `dsh-claude-style` Light and Dark. Run `pnpm run check`.

## Out of Scope

The author's questions, changes of the starting values and supplied sources belong to [Onboard the recipient of a course](59-recipient-onboarding.md). Creating the package belongs to [Export a prepared course](42-export-course.md). The environment and languages belong to Tasks [31](31-execution-build-consent.md) and [35](35-languages-add-remove.md), adaptation to [Change the plan and adapt the course](19-plan-changes.md). A personal backup, transfer of progress and updates by the author are not required.
