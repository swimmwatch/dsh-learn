# 41: Quote a course step into the current chat

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 08, 09, 10, 21, 68, 75

**Issue:** #66

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.1 (lines 239–265, quoting 258–260); PRD §11 scenarios 20; [quoting rules](../../../docs/business-logic/lesson-steps.md#5-цитирование-в-черновик-чата): QUOTE; [addressing the teacher](../../../docs/business-logic/teacher-help.md#обращение-к-преподавателю): TEACH-04, TEACH-05, TEACH-08, TEACH-09; contracts [quote in the chat](../../../docs/contracts/reading.md#цитата-в-чат), [QuoteReference](../../../docs/contracts/entities/course.md#quotereference), [actions without an operation](../../../docs/contracts/operations.md#действия-без-операции); [handoff Note 4](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-4); [screens](../screens.md), [DESIGN.md](../../../DESIGN.md) tokens and components

**Designs:** C-07, C-08: the quote and its menu item; there is no full screen.

**Owns:** scenarios 20; rules QUOTE

**Shares:** PRD §8.1; rules TEACH

**Tickets:** about 3.

## Context

[Task 08](08-text-step.md) shows a step with its version and sources. The course in the panel and the chat of DSH are independent, so a learner who wants to discuss a passage must copy it by hand and then explain which course, step and version it came from. No checked plugin adds the course and the step; one of them may even switch the session (PRD line 260).

## Goal

The learner selects a passage of a step, chooses «Цитировать», and finds it in the draft of the open chat with its course, step and version. The draft keeps what it had, and nothing is sent.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform). Uses `scope.sessionId`, the conversation in which the copy of the tab stands. It is read at the click and never remembered: in the bottom workbench one component may serve several conversations.
- The menu item «Цитировать» next to a selection in a step, for the mouse and the keyboard, with a short confirmation or the reason of a refusal. The look follows sheet C-08 (menu, `Item · Disabled`) and sheet C-07 (the quote with its source); there is no board of a whole screen.
- Build it with the menu and quote components of the DSH SDK. The menu does not cover the selection and stays inside the panel at 300 px.
- One adapter writes to the draft of the current chat through a public DSH interface. Nothing reads or changes the DOM of the chat.
- **First ticket: prove the path to the draft on the stand,** before the menu is built. The contract names it: `conversation.input.requestDraftInitialization(binding, { prompt, whenDraftExists: 'append' })` adds plain text after the whole draft and keeps references and attachments. Read in the code of DSH 0.3.0-rc.4 and Better Sidebar 0.36.0, not seen working: the tab receives `scope.sessionId`, `ctx.sessions.binding(sessionId)` gives the binding, and DSH itself appends to a draft with the two in `dsh-client-ui-user-questions`. The ticket proves this from a tab and finds out how long a text the draft takes. `insertQuote` does not fit: it inserts at the caret and would put the line with the source inside the quote. If the path fails, the work stops and the contract is changed separately.
- Search once more for a ready plugin before building (QUOTE-21). A plugin fits only when it adds course, step and version, keeps the draft and does not switch the chat.
- Quoting is an action of the panel only. The panel gets no «Спросить по шагу» and no other way to write to the teacher (TEACH-04).
- There is no open question of the owner for this Task.

## Business logic

**Actors.** The learner selects, quotes, edits and sends. The panel builds the quote and writes it to the draft. The agent reads the quote only after the learner has sent the message. The server of DSH Learn takes no part. Nothing here needs a confirmation.

| Rules | What this Task does |
| --- | --- |
| QUOTE-01, QUOTE-11 | A selection alone changes nothing; without a selection the action is absent or disabled |
| QUOTE-02, QUOTE-03, QUOTE-08 | Adds exactly the selected passage with its course and step, never the whole step or course |
| QUOTE-20 | Adds the titles for the learner and `courseId`, `stepId`, `stepVersion` for the agent, because two courses may have one title (COURSE-16) |
| QUOTE-04, QUOTE-05, QUOTE-07 | Sends nothing and does not switch the chat: course B is quoted into chat A. The learner edits and sends the draft |
| QUOTE-06, QUOTE-19 | Keeps the earlier text and the attachments of the draft |
| QUOTE-09 | Names the source, its version and place when the passage comes from one block with one source |
| QUOTE-22 | Says «источников несколько» when the block has several sources; the agent sees the versions in the step |
| QUOTE-10 | Shows the menu next to the selection and makes it reachable by the keyboard |
| QUOTE-12, QUOTE-13 | Quotes text, code, a formula, a diagram and the condition of an exercise. Code and a formula go as their source text, a diagram as its text view and not as Mermaid (MERM-08). The learner's own answer is never quoted |
| QUOTE-14 | Takes the chat of the copy with the selection at the moment of the click. If the chat or its draft changed before the insertion, nothing is inserted and the panel offers to repeat |
| QUOTE-15 | Without an open chat or with a draft that cannot be edited it says why, and creates no chat |
| QUOTE-16 | A second click adds a second quote |
| QUOTE-17 | Never cuts a long passage silently: if the chat refuses it, nothing is inserted and the reason is shown |
| QUOTE-18 | A quote in the chat stays as it is when the step or course is changed or deleted later |
| QUOTE-23 | With two visible copies of the tab the quote goes to the conversation of the copy in which the text was selected |
| QUOTE-21 | A ready plugin that fits comes first, an own function only without one |
| STEP-19, STEP-21 | While a step loads or after its error there is no quoting. An error of one block or of the video does not stop the quoting of the text that is shown |
| TEACH-04, TEACH-05 | The panel sends no question, and the course opened in it does not become the subject of the chat |

Proposals in this section, not confirmed by the owner: QUOTE-10, QUOTE-12, QUOTE-13, QUOTE-14, QUOTE-15, QUOTE-16, QUOTE-17, QUOTE-18, QUOTE-20, QUOTE-22, QUOTE-23, COURSE-16, TEACH-08, TEACH-09. The other rules are approved or come from the design.

Rules in other Tasks: [Task 20](20-teacher-help.md) makes the agent treat a quote as the named step (TEACH-08) and keep it as the subject until another is named (TEACH-09).

**States of the action.**

| State | Event | New state |
| --- | --- | --- |
| No selection | The learner selects a passage of the step | Selected, «Цитировать» is offered |
| Selected | The selection is removed or the step is left | No selection |
| Selected | «Цитировать», the chat and the draft are unchanged | Added: the quote is in the draft, short confirmation |
| Selected | «Цитировать», no chat, the chat is closed, or its draft cannot be edited or holds a started command | Chat not available: the reason, the selection stays |
| Selected | «Цитировать», the chat or the draft changed before the insertion | Refused: no draft is changed, the selection stays, repeat is offered |

**Edge cases.**

- Two copies of the tab may be visible at once: the quote goes to the conversation of the copy in which the text was selected. In two browser windows it is the window where the action was chosen.
- A selection over several blocks is quoted whole, and the line names no source, also when all blocks have the same one: the data do not say where the passage came from. A block with several sources: the line says «источников несколько».
- A selection that runs from the condition into the answer field takes the condition only.
- An older version opened from the history is quoted with the shown version, not with the current one. A step removed from the course has no number and lesson; the line says «шаг убран из курса».
- The draft is locked while DSH sends a message: this is a refusal, not a wait. The same holds for a draft with a started «/» command: the quote would become its argument.
- Another workspace changes only which chat is current. A restart removes the selection; DSH keeps the draft.
- Text of a quote is data. It is inserted as text and never as HTML, and a passage that contains lines with `>` or a code fence does not break out of the quote.

**Different from Stepik.** On Stepik a learner asks in the comments under the step. Here a personal AI teacher works in the DSH chat, so the passage goes there, and the panel has no button to ask (PRD line 256).

## Data

DSH Learn stores nothing and keeps no history of quotes. The draft belongs to the DSH chat.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [QuoteReference](../../../docs/contracts/entities/course.md#quotereference) | `courseId`, `courseTitle`, `stepId`, `stepNumber`, `lessonTitle`, `stepVersion`, `source`, `text` | Derived in the panel from the shown step and the selection; only its text form reaches the draft |
| [StepView](../../../docs/contracts/entities/course.md#stepview) | `courseId`, `courseTitle`, `stepId`, `stepVersion`, `lesson` (`null` for a removed step), `position`, `blocks` with their sources | Read by Task 08; this Task adds no field |
| Selection | The blocks it touches and the selected text | In the copy of the tab where it was made, gone after a restart |

## Contract

None of the operations belongs to this Task: the panel builds the quote from the opened step and writes it to the draft by means of DSH, and the server does not take part.

**The quote,** source of truth: [quote in the chat](../../../docs/contracts/reading.md#цитата-в-чат).

- Fields: `courseId`, `courseTitle`, `stepId` and `stepVersion` come from the shown step. `stepNumber` is `lesson.number` and `position` («1.1, шаг 1»), `null` with `lessonTitle` for a removed step. `source` is `null` without a source, with several sources and for several blocks. `text` is the selected passage by QUOTE-12 and QUOTE-13.
- Text form: the passage as a Markdown quote, every line with `>`, code and formulas in their own fence inside it. Under it one line: course, number and title of the lesson, source with version and place when `source` is set, then `courseId`, `stepId` and `stepVersion` in brackets. With several sources it says «источников несколько» instead of a source. The wording of this line is a proposal.
- Order of the action: remember the current chat and `state.draftRev` of its draft; build the whole text; check that `state.phase` is `plain` and `canInsertReferences()` is `true`; compare chat and revision again; append with one call; confirm. Nothing is awaited between the comparison and the call.
- The answer `applied` is a success, `blocked` a refusal that is shown with its reason. DSH answers `applied` also for a started command and a closed chat, so the panel checks both itself.

**Used operations:**

- [`getStep`](../../../docs/contracts/reading.md#getstep) of Task 08 supplies the shown step. Quoting sends no new request.
- [`learn_step_read:step`](../../../docs/contracts/creation-course.md#learn_step_readstep) of Task 17 lets the agent read the step by the identifiers of the quote. After a deletion it answers `dsh-learn/entity-not-found` or `dsh-learn/course-not-found`; the quote stays.

No stream, event or list belongs to this Task.

## Dependencies

- Blocking: [Accept milestone 5: code and large materials](68-accept-code-large.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Read a text step](08-text-step.md) supplies the shown step, its version, its sources and blocks whose text can be selected.
- Blocking: [See Mermaid diagrams in lessons](09-lesson-diagrams.md), [Watch a video step and read formulas](10-media-step.md) and [Answer single and multiple choice exercises](21-choice-exercises.md) supply the diagram, the formula, and the condition with an answer field, which criterion 4 quotes.
- Inherited: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies the contract of the current draft or a documented gap. A gap does not unblock the insertion.
- Related, not blocking: [Get help from the AI teacher in the chat](20-teacher-help.md) uses the quote as the named step.

## Acceptance Criteria

- [ ] On the stand a passage of course B is added to the draft of the open chat A with the course, the step, its version and the source, or with «источников несколько». The earlier text and the attachment are unchanged, chat A stays open, nothing is sent, and the learner can edit and send the message (scenario 20, QUOTE-02–QUOTE-09, QUOTE-19, QUOTE-20, QUOTE-22).
- [ ] A selection alone, a missing selection, a loading step and a failed step change no draft and offer no working action (QUOTE-01, QUOTE-11, STEP-19). A failed block leaves the rest quotable (STEP-21).
- [ ] When the chat or its draft changes between the click and the insertion, when no chat is open, when the draft is locked, holds a started command or refuses a long passage, no draft changes and the panel names the reason and keeps the selection (QUOTE-14, QUOTE-15, QUOTE-17).
- [ ] Code, a formula, a diagram and the condition of an exercise are quoted in the form of the contract, the learner's answer is not, and a second click adds a second quote (QUOTE-12, QUOTE-13, QUOTE-16).
- [ ] The menu opens and works by the keyboard alone at 300, 480 and 640 px and returns the focus after closing. Its focus has at least 3:1 contrast in base Light and Dark and in `dsh-claude-style` Light and Dark (QUOTE-10).

## Testing

- Unit tests of the text form: one source, several sources, several blocks, a removed step, an older version, titles with brackets and quotes, a passage with `>` and with a code fence, two courses with one title.
- Component tests through `apply(ctx)` with a fake draft of two chats: a changed chat, a changed revision, a started command, a closed chat, the answer `blocked`, a failed video beside its text, a repeat, a selection that reaches into the answer field, two visible copies with different conversations, one component whose `scope` changes, two windows.
- On the disposable stand, by the [stand rules](../../../docs/TEST-STAND.md): course B and chat A with a text and an attachment in the draft, then the chat is switched during the action, then a manual send. A fake draft does not prove the DSH interface. The insertion without a switch of the chat is on the [list of checks](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh).
- The first measurement of the focus on «Цитировать» gave 1.11:1: measure it again in all four themes. Run `pnpm run check`.

## Out of Scope

What the teacher does with a quote belongs to [Get help from the AI teacher in the chat](20-teacher-help.md). Quoting the learner's own answer, a history of quotes, comments under a step and automatic questions to the teacher are not product requirements.
