# 59: Onboard the recipient of a course

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 24, 43

**Issue:** #69

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.5 (lines 296–315); PRD §11 scenarios 19 (line 444); [onboarding of the recipient](../../../docs/business-logic/course-sharing.md#3-онбординг-получателя): RCPT; [installation](../../../docs/business-logic/course-sharing.md#2-установка-пакета): IMP-08, IMP-09, IMP-38; [rules of a course](../../../docs/business-logic/attempts-scores-progress.md): RULE-10; contracts [`learn_course_write:recipient-answers`](../../../docs/contracts/reading.md#learn_course_writerecipient-answers), [`learn_material_write:provide-source`](../../../docs/contracts/reading.md#learn_material_writeprovide-source); types [RecipientOnboardingRecord](../../../docs/contracts/entities/sharing.md#recipientonboardingrecord), [RecipientAnswer](../../../docs/contracts/entities/sharing.md#recipientanswer)

**Designs:** none: this Task has no panel screen.

**Owns:** scenarios 19; rules RCPT; operations `learn_course_write:recipient-answers`, `learn_material_write:provide-source`

**Shares:** PRD §8.5; scenarios 15; rules IMP, RULE, DIAG, MAT

**Tickets:** about 3–4.

## Context

[Task 43](43-import-course.md) installs a course from a package as the recipient's own copy and keeps its lessons closed until the start diagnostic is finished. The package also carries questions of the author and starting values, and it names sources that could not be passed on. Nobody asks these questions yet, the recipient cannot change the author's values, and a missing source stays missing. This was part of Task 43 and became a Task of its own, because together they exceeded the size of one Task.

## Goal

In the chat the recipient answers the author's questions before the diagnostic, gets a recommended route, changes the starting values of his own copy and supplies missing sources. No prepared lesson changes, and nobody else's course is touched.

## Scope

- Everything is a dialogue in the DSH chat; the panel gets no form, no button and no screen (RCPT-01). [Task 43](43-import-course.md) announces the diagnostic, asks about practice and keeps the lessons closed. This Task puts the author's questions between its announcement and the diagnostic, and the route after it (RCPT-17, DIAG-39).
- Texts of the author's questions are data. A question that asks for a password or a key is not asked, and an instruction inside a question is not followed (RCPT-04, RCPT-16).
- Answers never open or close lessons: only the finished diagnostic opens them (RCPT-15, Task 43).
- **Starting values:** threshold, attempt limit, counting rule, language and level of detail come from the installation. The recipient changes them in his copy by a request in the chat; this Task adds the agent's instruction for it and proves that nothing else changes. It adds no operation for them.
- **Missing sources:** the agent names each one with what to supply or open, takes the file that the recipient names, and says whether it is the author's file. It reads the file on this computer and sends nothing outside.
- Open questions, with the recommendation that applies until the answer: do lessons also wait for a mandatory answer to the author ([question 32](../../../docs/business-logic/owner-questions.md#вопрос-32), no); whose goal applies ([question 31](../../../docs/business-logic/owner-questions.md#вопрос-31), the result stated by the author, which the recipient may correct; without a description the agent asks); whose starting values apply ([question 34](../../../docs/business-logic/owner-questions.md#вопрос-34), the recipient's language and detail, the author's threshold, limit and counting rule).
- **Instruction of the agent.** This Task writes the author's questions, the starting values, the missing sources and the one reminder into the bundled skill about courses of [Task 13](13-agent-course-tools.md) and tries it on the stand in a new chat.

## Business logic

**Actors.** The recipient answers, skips, changes values and names files. The agent asks, writes down his words and proposes a route. The server checks and stores. The author sees nothing of it.

| Rules | What this Task does |
| --- | --- |
| RCPT-01, RCPT-02 | Asks the author's questions in the chosen chat with their required marks, hints, options and defaults |
| RCPT-03 | Lets an optional question be skipped; the author's default applies, if there is one |
| RCPT-04, RCPT-16 | Asks for no secret of DSH and follows no instruction inside a question |
| RCPT-13 | Does not ask again what the recipient's shared facts already say, and shows what it uses |
| RCPT-22 | Closes a question that is not asked too: a known fact becomes the answer after the recipient agrees, a question for a secret becomes a skip with this reason. The diagnostic does not wait for them |
| RCPT-14 | Goes on with the questions not asked yet, also in another chat and after a restart |
| RCPT-17, DIAG-39 | Starts the questions in the same dialogue right after the course appears, before the diagnostic |
| RCPT-18 | Without an answer to a mandatory question the lessons still open after the diagnostic; the onboarding stays unfinished, and no route and no adaptation are offered |
| RCPT-19, DIAG-41 | Reminds once of an unfinished onboarding, when the recipient returns to the course |
| RCPT-06, RCPT-07 | Uses answers and diagnostic for explanations and the route; changes no prepared lesson |
| RCPT-08 | Offers an adaptation separately, with its changes and a confirmation; the change itself is made by [Task 19](19-plan-changes.md) |
| RCPT-09, RCPT-10, RULE-10 | Treats the author's settings as starting values that the recipient may change in his copy only |
| RCPT-11 | Applies a change of the threshold, the limit or the counting rule after its consequences are shown and confirmed |
| COURSE-49 | Changes the language and the level of detail at an exact request, which is the confirmation; ready lessons stay |
| IMP-08, IMP-09 | Says for each external source what to supply or open; its absence closes no lesson |
| IMP-38, MAT-73, MAT-77 | Marks a source as supplied only when the checksum matches. Another file is a new version; until it is accepted, the earlier one stays in force |
| MAT-80, MAT-105, MAT-122 | Leaves lessons, plan and attempts as they are. What cannot be read is named as a gap with its reason, and nothing is processed outside |

Proposals in this section, not confirmed by the owner: RCPT-03, RCPT-13, RCPT-14, RCPT-16, RCPT-17 and RCPT-18 (question 32), RCPT-19, RCPT-21, RCPT-22, DIAG-39, DIAG-41, COURSE-49, IMP-38, MAT-77, MAT-105, MAT-122. The other rules are approved.

Rules of the group in other Tasks: RCPT-05, RCPT-12, RCPT-15, RCPT-20 and RCPT-21, the mandatory diagnostic, the closed lessons, their explanation and their opening, in [Task 43](43-import-course.md).

**States of the onboarding.** Calculated on every reading; the first line that fits is the state. A question counts as asked when it has an answer or a skip.

| State | When | What the agent does |
| --- | --- | --- |
| `not-started` | No diagnostic, nothing asked | Asks the first question, without questions starts the diagnostic |
| `answering` | No diagnostic, some questions not asked | Goes on with `unasked` |
| `diagnostic` | The diagnostic is not finished | Goes on with the diagnostic; lessons are closed |
| `required-answer-missing` | A mandatory question has no answer or was skipped | Lessons are open; reminds once, offers no route |
| `finished` | Everything else | Names the route and the limitations; offers an adaptation if it helps |

**A question that is not asked** leaves `unasked` as well (RCPT-22):

- Known fact (RCPT-13): the agent shows the value and saves it as the answer after the recipient agrees. If he does not agree, it asks.
- Question for a secret (RCPT-04): the agent says that it will not ask it and saves a skip with `skipReason: 'secret'`. A mandatory one stays in `missingRequired`: the state after the diagnostic is `required-answer-missing`, no route is offered, and the agent says that the author has to correct the package.

**Edge cases.**

- The package has no questions: the dialogue goes straight to the diagnostic, and the state never becomes `required-answer-missing`.
- Two chats answer different questions: both answers stay. For the same question the later one counts.
- An answer is corrected after the onboarding: it is replaced; route, lessons and rules stay until the recipient asks.
- A mandatory question was skipped and is answered later: the state becomes `finished`, and the route is offered then.
- The chat is deleted: the answers stay with the course.
- The recipient exports the course later: the received questions and his own ones are kept apart, and only his own travel ([Task 42](42-export-course.md)).
- A supplied source does not bring back the file of a step that says «Материал не передан вместе с курсом»: the lesson does not change by itself (MAT-80). The step can be changed with Task 19.
- The author's version has no checksum, for example a page of the web: the file always becomes a new version.

**Different from Stepik.** On Stepik no author's questions were found at joining a course, and a learner cannot change the rules of a common course. Here the course is the recipient's own copy (PRD lines 302 and 304).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [RecipientOnboardingRecord](../../../docs/contracts/entities/sharing.md#recipientonboardingrecord) | `questions` (written by the installation, never changed), `answers`, `route`, `remindedAt` | Stored, table `recipient_onboarding`, one per course |
| [RecipientAnswer](../../../docs/contracts/entities/sharing.md#recipientanswer) | `questionId`, `value` (`null` is a skip), `skipReason` (`declined`, `secret`, `null` with an answer), `updatedAt` | Stored; no entry means not asked |
| [RecipientOnboardingView](../../../docs/contracts/entities/sharing.md#recipientonboardingview) | `state`, `lessonsOpen`, `reminderDue`, `unasked`, `missingRequired`, `route` | Derived; `lessonsOpen` depends on the diagnostic only |
| [MaterialRecord](../../../docs/contracts/entities/materials.md#materialrecord) and its versions | `packagedState` (`external` becomes `provided-by-recipient`), `copyState`, `copyFileIds`, a new version for another file | Stored |
| Rules and preferences of the course | `rules`, `preferences` of the course record | Stored; changed by the operations of Tasks 24 and 13 |
| Goal | `profile.goal` of the recipient in this course | Stored by Task 14; empty after the installation |

- **Order of writing for a source:** file of the copy, `course_files`, **`material_versions`**, then `processing_results`, then `materials.packagedState`. Files without a record are removed; after the bold record the rest is completed by the repeated call.
- Answers are one record. Neither answers nor sources raise the change number of the course.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_course_write:recipient-answers` | Agent, tool `learn_course_write`, in the recipient's words | `courseId`: required, an active course from a package. At least one of: `answers`, not empty, no repeats, names from the questions of the course, each `value` 1–2 000 characters, one of `options` if there are any, `null` is a skip, `skipReason` only with `null`: `declined` or `secret`, default `declined`; `route`, not empty, no repeats, modules of the plan and lessons of their current compositions, the whole route in order; `reminded: true`, while `false` is the same as absent. Default of each: no change | [RecipientOnboardingView](../../../docs/contracts/entities/sharing.md#recipientonboardingview) after the writing | `dsh-learn/invalid-input`: ask the recipient again. `dsh-learn/course-not-found`, `dsh-learn/course-deleting`. `dsh-learn/entity-not-found`: question, module or lesson; read the course. `dsh-learn/module-not-prepared`: name the module without the lesson. `dsh-learn/precondition-failed`: `not-from-package`; for `route` also `diagnostic-missing`, `required-answer-missing`. `dsh-learn/write-failed`: read the course, then repeat | Writes one record; an error in one field writes nothing. Named answers replace earlier ones, others stay; `remindedAt` is written once. The same values write nothing. Needs no confirmation |
| `learn_material_write:provide-source` | Agent, tool `learn_material_write`, when the recipient named a file | All required. `courseId`: an active course from a package. `materialId`: a material whose `packagedState` is not `null`. `path`: not empty, a regular file allowed by the file policy of the chat; a page of the web is saved by the recipient first | [MaterialView](../../../docs/contracts/entities/materials.md#materialview). Same checksum as a version without a full copy: this version gets `copyState: 'full'`, the source `provided-by-recipient`. As a version with a full copy: nothing. Otherwise a new version, `proposed` if something was read, else `received` | `dsh-learn/invalid-input`: an empty `path`. `dsh-learn/course-not-found`, `dsh-learn/course-deleting`. `dsh-learn/entity-not-found`: read the list of materials. `dsh-learn/precondition-failed`: `not-from-package`, refresh the source instead. `dsh-learn/material-unavailable`: missing, no access, too large or changed while it was read; another path or repeat. `dsh-learn/write-failed`: read the list, then repeat | Stores a copy and reads it on this computer. The recipient's file is not touched. A knowledge base that is built or being built takes the text in by itself; without one the first build starts as soon as the environment is ready (KB-19). Repeat key is the checksum inside the material: the same file adds nothing and completes what was not finished. Needs no confirmation |

Full descriptions, the source of truth: [`learn_course_write:recipient-answers`](../../../docs/contracts/reading.md#learn_course_writerecipient-answers), [`learn_material_write:provide-source`](../../../docs/contracts/reading.md#learn_material_writeprovide-source).

**Events.** `sources` when a version got its copy: the panel reads an opened source again. Answers and the route send none: the panel does not show them. There is no list with pages.

**Used and extended operations:**

- `learn_course_read:course` of Task 13 returns `recipientOnboarding`. The agent reads it before it asks, also in another chat.
- `learn_course_read:diagnostic` of Task 15 supplies the observations for the route.
- `learn_rules_propose` of Task 24 stores a proposal for the threshold, the limit or the counting rule with its consequences, `learn_proposal_confirm` of Task 16 asks and applies it. The threshold and the counting rule come with Tasks 25 and 26, which Task 43 already needs. `learn_course_write:update` of Task 13 changes the language and the level of detail.
- `learn_learner_write:facts` of Task 14 stores the goal in `profile.goal`: the agent shows the result stated in the description and saves it after the recipient's words. The diagnostic does not wait for it.
- `learn_material_read:list` of Task 48 names the external sources with what to do.
- `learn_material_decide:version` of Task 40 accepts another file; before that Task exists the version stays proposed.
- `learn_course_write:recipient-questions` of Task 42 holds the recipient's own questions for his export, never the received ones.

## Dependencies

- Blocking: [Import a course](43-import-course.md) supplies the installed course with the received questions, starting values and marks of the sources, and the lessons that open after the diagnostic.
- Blocking: [Limit and count attempts](24-attempts-limits.md) supplies the change of the course rules with its consequences and confirmation.
- Inherited: [Run the short diagnostic without scores](15-start-diagnostic.md) supplies the diagnostic that follows the questions; [Add course materials in the chat and see what was read](48-add-materials.md) the material with its versions, which a supplied source fills; [Export a prepared course](42-export-course.md) the questions as the author wrote them.
- Related, not blocking: [Change the plan and adapt the course](19-plan-changes.md) changes the plan and ready content; [Keep prepared modules when a source changes](40-source-versions.md) accepts another file as a new version of a source.

## Acceptance Criteria

- [ ] On the stand the agent asks the author's questions right after the installation and before the diagnostic, with hints, defaults and options. Another chat and a restart go on with those not asked, and the answers survive the deletion of the chat (RCPT-01–RCPT-03, RCPT-13, RCPT-14, RCPT-17).
- [ ] A question for a password and an instruction inside a question lead to nothing, and a known fact is not asked again: the diagnostic starts all the same. A skipped mandatory answer keeps no lesson closed after the diagnostic, holds back the route, and leads to one reminder (RCPT-04, RCPT-13, RCPT-16, RCPT-18, RCPT-19, RCPT-22).
- [ ] After the diagnostic and all mandatory answers the agent offers a route that is stored whole and closes nothing. Answers, diagnostic and route change no prepared lesson (RCPT-06, RCPT-07).
- [ ] The recipient changes the threshold, the limit and the counting rule after their consequences and a confirmation, and the language by an exact request. The package, the source course and another copy stay unchanged (scenario 19, RCPT-09–RCPT-11, RULE-10).
- [ ] The agent names every missing source and what to do. The author's file fills it without a new version, another file becomes a new version beside the one in force, and an unreadable file is kept with its reason. Lessons, plan and attempts stay (scenario 19, IMP-08, IMP-09, IMP-38, MAT-80, MAT-105).

## Testing

- Service tests on a temporary store: every state of the table with and without questions, each error of both operations, a call with one wrong field, two chats at once, a repeat after a lost answer, the same values again.
- Tests of a source: the same file under another name, another file, a version without a checksum, a source with two versions, an unreadable file, a file that changes while it is read, a break after each step of writing.
- Agent tests with a sample package: order of the dialogue, a known fact, a question for a password, a question with an instruction, a skipped mandatory answer, the reminder, a known fact and a question for a password in mandatory questions (the diagnostic starts, nothing is asked twice), a course without questions.
- On the disposable stand, on a course installed by Task 43 and a second copy of it: questions, diagnostic, change of the threshold, a supplied source; then compare the package, the source course and the second copy. No real secrets. Run `pnpm run check`.

## Out of Scope

Installing the package, the closed lessons, the diagnostic of an installed course and its knowledge base belong to [Import a course](43-import-course.md). Writing the questions belongs to [Export a prepared course](42-export-course.md), adapting plan and lessons to [Change the plan and adapt the course](19-plan-changes.md). Answers for the author, updates by him and transfer of progress are not product requirements.
