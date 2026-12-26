# 23: Answer the other Stepik task types

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 17, 22, 24

**Issue:** #42

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1; PRD §11 scenarios 7; exercises: [SORT](../../../docs/business-logic/exercises.md#сортировка), [TABLE](../../../docs/business-logic/exercises.md#таблица), [GAP](../../../docs/business-logic/exercises.md#пропуски), [TEXT](../../../docs/business-logic/exercises.md#текстовая-задача), [PARS](../../../docs/business-logic/exercises.md#задача-парсона), [EX](../../../docs/business-logic/exercises.md#общие-правила-заданий); contracts [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий), [results by type](../../../docs/contracts/exercises.md#результат-по-типам-заданий), [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** C-16, C-09, C-12 (Parsons), C-13

**Owns:** screens C-16, C-09; rules SORT, TABLE, GAP, TEXT, PARS

**Shares:** PRD §9.1; scenarios 7; screens C-12, C-13; rules EX

**Tickets:** about 5–6.

## Context

Choice, number and matching work in the panel through one path of answer, draft, check and result. The approved set of learning formats is that of Stepik (owner, 2026-11-08). Five of its formats need neither code execution nor a calculation and are still missing: sorting, table, gaps, short text with a formal check, and Parsons problems. This Task adds them to the same path.

## Goal

The learner answers any of the five formats in the lesson step and gets a result by formal rules. No format needs the execution environment, so they work also for a learner who declined it.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Five forms: `sorting`, `table`, `gaps`, `text`, `parsons`, and the Select of C-09 for a gap with a list, its first user. The kinds open for writing by the agent: check on the server, instruction for the bundled skill of [Task 17](17-prepare-module.md), samples. The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).
- The forms come from the sheet C-16, Parsons from the sheet C-12. No full boards are drawn for them (owner, 2026-12-26): the frame of the step, the buttons, the loading, error and result states follow the full boards `NUMERIC-MATCHING` and `CHOICE`, and only the form itself follows the sheet. This is no missing design. What looks wrong is corrected at the acceptance of milestone 4. States, buttons and texts follow the common table of [exercises](../../../docs/business-logic/exercises.md#состояния-формы-и-отправки) and the built forms of Tasks [21](21-choice-exercises.md) and [22](22-numeric-matching.md): sorting moves items as matching does, a gap with a number uses the numeric field, a gap with a list uses the Select.
- Where C-16 differs from the rules, the rules win: text takes any string, not a number (TEXT-01); a table gives points for a row, not for a cell (TABLE-06); sorting does not open in the correct order (SORT-04); after a technical failure the learner returns to the answer instead of «Повторить проверку» (EX-36); under a shown result «Отправить» is off (EX-32), and «Начать сначала» stands beside «Изменить ответ».
- The checks run in the plugin server as data, never as code of the author: the short text has no `check()` as in Stepik, and Parsons blocks are not executed. A text pattern comes from the agent or from the package of another author, so it runs apart from DSH and with a limit of time.
- The layout follows the width of the panel: a wide table scrolls inside its own area, the blocks of Parsons stand one list under the other on a narrow panel. Match density and shapes of the sheets; only the palette differs.
- Open question, with the recommendation that applies until the answer: points of a table for a correct row ([question 17](../../../docs/business-logic/owner-questions.md#вопрос-17), yes).

## Business logic

**Actors.** The learner answers. The plugin server checks and counts. The agent prepares keys and explains in the chat; its opinion changes no result.

| Rules | What this Task does |
| --- | --- |
| SORT-01, SORT-02 | Items are moved by «Вверх» and «Вниз»; the outer buttons are off. The condition names the direction of the order |
| SORT-03, SORT-05, SORT-06 | The maximum for a fully correct order, otherwise 0. The key lists every correct order; items of equal content are interchangeable |
| SORT-04 | The first order equals no correct one and is the same at each opening without a draft |
| TABLE-01, TABLE-02 | The learner marks cells. The mode is one mark per row or any number of marks |
| TABLE-03, TABLE-04 | With one mark per row every row is required. With any number at least one mark in the table is; an empty row is allowed |
| TABLE-05, TABLE-06, TABLE-08 | By default the maximum only for the whole table. An exercise may give equal points per correct row; a row with any error gives 0. Success is always the whole table |
| TABLE-07, TABLE-09, TABLE-10 | Conditions of a key: at least one mark; with points per row a mark in every row and a maximum divisible by the number of rows |
| TABLE-11 | Rows and columns may be shuffled; the order is kept as for options (CHOICE-15) |
| GAP-01, GAP-02 | A gap is typed or chosen from a list. All gaps are required |
| GAP-03 | A numeric gap follows NUM and says whether it expects an integer or a decimal, like the numeric exercise; the text beside the gap names the unit. A text gap follows TEXT, a list the chosen option |
| GAP-04, GAP-05 | One rule for the exercise: all or nothing, or points per correct gap. Success is all gaps |
| GAP-06 | The number of correct gaps is always shown. Which gaps are wrong is shown only when the exercise allows it |
| TEXT-01–TEXT-03, TEXT-08 | A string compared with a pattern or a list of accepted strings, without a judgement of meaning |
| TEXT-04–TEXT-06 | Spaces at the ends are dropped and repeated ones count as one. The case is ignored unless the exercise says so in its condition. An empty string is not sent |
| TEXT-10 | A pattern has 1 second for an answer. Longer is a technical failure: no attempt is used and DSH keeps answering |
| TEXT-07, TEXT-09 | The maximum for a match, or points for each named part that is found; success is all parts. The check is data: a pattern, strings or parts |
| PARS-01, PARS-02 | Blocks go from «Доступные блоки» to «Ваш порядок» and back, change place and indent, all by buttons; dragging is optional |
| PARS-03, PARS-06, PARS-08 | The maximum for a correct order with correct indents, otherwise 0. An indent is a level, not a number of spaces. The key lists every equal order |
| PARS-09 | Blocks of equal content are interchangeable |
| PARS-04, PARS-05, PARS-07 | The code is not executed. An answer without a block is not sent. The condition warns about extra blocks |
| EX-10–EX-13, EX-38, EX-39 | «Отправить» is off while the answer is empty or malformed. The message stands at the field, gap or row and is not that of a wrong answer or a failure |
| EX-14, EX-15 | The raw input of each form is autosaved, malformed too, and stays after every outcome |
| EX-19, EX-20, EX-44 | A result names neither the right answer nor the places of errors, except GAP-06. The author's comment stands with it |
| EX-24, EX-32, EX-42 | Every action works from the keyboard. A shown result sends nothing. «Начать сначала» gives the first look of the form |

Proposals in this section, not confirmed by the owner: EX-12, EX-32, EX-39, EX-42, CHOICE-15, SORT-04, SORT-05, SORT-06, TABLE-03, TABLE-04, TABLE-06 (question 17), TABLE-07, TABLE-08, TABLE-09, TABLE-10, GAP-02, GAP-03, GAP-05, TEXT-04, TEXT-06, TEXT-08, TEXT-09, TEXT-10, PARS-04, PARS-05, PARS-06, PARS-07, PARS-08, PARS-09, REGR-23.

The other EX rules are built by [Task 21](21-choice-exercises.md) for every type. Formulas (MATH) and random values, also in gaps (GEN), belong to [Task 58](58-formulas-random-values.md). A key against TABLE-07, TABLE-09, TABLE-10, SORT-04 or PARS-07 is refused at the writing of a step; that it names every equal order (SORT-05, PARS-08) only the agent can ensure.

**States of the form.** The table of [Task 21](21-choice-exercises.md) holds. What differs:

| Form | State after opening without a draft | After «Начать сначала» |
| --- | --- | --- |
| `sorting` | Ready to send, in the first order | The same first order, ready to send |
| `table` | Not filled | No marks; a new order when the table is shuffled |
| `gaps` | Not filled | Empty gaps, the options of a list in the same order |
| `text` | Not filled | Empty field |
| `parsons` | Not filled, «Ваш порядок» is empty | The same; the order of the available blocks stays |

«Новая попытка» after a result returns to the form with the earlier answer and the same order.

**Examples that must hold.** Table of 2 rows, maximum 4, 2 points per row: one wrong row gives 2 without success, by default 0; all cells marked give only the rows whose key has all of them. A gap with an integer refuses `4,0`, one with a decimal takes `4` and `4,0` as equal. Gaps: 2 of 3 correct give 2 of 3 points without completion, or 0 by all or nothing. Text `event loop`: ` Event  Loop ` is correct, `eventloop` wrong. Five parts of 2 points: three found give 6 of 10. Parsons: a correct order with one wrong indent gives 0. Two blocks `}` changed places: still correct.

**Edge cases.** An answer to an earlier order of a shuffled table arrives after a reset in another panel: it is accepted and graded, because cells have identifiers. The letter «й» typed as one or two characters is the same (NFC). A pattern that exceeds its time would fail again for the same answer: the learner may dispute the check in the chat; [Task 30](30-solutions-and-corrections.md) opens the failed submission, corrects the check, and the learner sends the answer again (REGR-23). A numeric gap with letters is a format error, a text gap with a wrong word is a wrong answer. A row or column with the same text as another one is still told apart by its identifier.

**Different from Stepik.** No checking code of the author: it would need the execution environment, and the format must work without it (TEXT-09). The free answer that accepts any text is replaced by open work judged by criteria ([Task 27](27-agent-graded-text.md)). External Grader, LTI and grades of an instructor are not part of the product (PRD line 331).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [SortingForm](../../../docs/contracts/entities/practice.md#sortingform), [TableForm](../../../docs/contracts/entities/practice.md#tableform), [GapsForm](../../../docs/contracts/entities/practice.md#gapsform), [TextForm](../../../docs/contracts/entities/practice.md#textform), [ParsonsForm](../../../docs/contracts/entities/practice.md#parsonsform) | `items`; `rows`, `columns`, `mode`, `shuffled`; `template` with `{{itemId}}`, `gaps` with `kind`, `valueKind` (`integer` or `decimal`, `null` for text and a list) and `options`; nothing for text; `blocks`, `hasExtraBlocks` | Stored in the step version, unchangeable. The panel gets shuffled lists in the order of the variant |
| [SortingKey](../../../docs/contracts/entities/server-only.md#sortingkey), [TableKey](../../../docs/contracts/entities/server-only.md#tablekey), [GapsKey](../../../docs/contracts/entities/server-only.md#gapskey), [TextKey](../../../docs/contracts/entities/server-only.md#textkey), [ParsonsKey](../../../docs/contracts/entities/server-only.md#parsonskey) | `orders`; `cells`; a key per gap and `revealWrongGaps`; exactly one of `pattern`, `accepted`, `parts`, and `caseSensitive`; `orders` with indents | Stored, server only |
| [ConditionVariantRecord](../../../docs/contracts/entities/practice.md#conditionvariantrecord) | `orders` with the lists `items`, `rows`, `columns`, `blocks`, and `options` with `gapId` | Stored. The first one at the first reading of the version; a new one by «Начать сначала» for a shuffled table only |
| [GradingRule](../../../docs/contracts/entities/practice.md#gradingrule) | `exact` for all; `per-part` also for `table` (row) and `gaps` (gap); `text-parts` with `partPoints` for `text` | Stored |
| [Answer](../../../docs/contracts/entities/practice.md#answer) and the draft of the same kind | `itemIds`; `cells`; `values`; `value`; `placed` with `indent` | Stored in the draft and in the submission |
| [CheckResult](../../../docs/contracts/entities/practice.md#checkresult) | `correctParts`: always for `gaps`, for `table` with `per-part` and `text` with `text-parts`; `wrongGapIds`: only when `revealWrongGaps` | Stored with the submission |

No new table. The strict forms that this Task adds (the form `text` with its key exists since Task 12 for its test exercise and is completed here; [rule of the map](../map.md#order-of-work)): `sorting`, `table`, `gaps`, `text` and `parsons` in the step, their keys and grading rules, the answers in drafts and submissions, and the lists `items`, `rows`, `columns`, `blocks` and the options of a gap in the variant. The submission keeps `variantId`; the order that the learner saw comes from its `ConditionVariantRecord`.

## Contract

This Task owns no operation: the operations of Tasks 08, 12 and 21 carry any exercise type by `form.kind`. It adds the following to them.

**The answer and its refusal.** Full table: [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий). A refusal is final, costs no attempt and closes the `submissionId`; `rejection.issues` names each path, for example `answer.values.1.value`, with its reason.

| `form.kind` | `answer` | `answer-empty` | `answer-format` |
| --- | --- | --- | --- |
| `sorting` | `itemIds`: the whole list from top to bottom | Never | Not a permutation of the list |
| `table` | `cells`: pairs of `rowId` and `columnId`, any order | `one-per-row`: a row without a mark. `any`: no mark at all | A repeated cell, a foreign row or column, two marks in a row with `one-per-row` |
| `gaps` | `values`: one entry per gap; for a list `value` is the identifier of the option. Up to 2,000 characters each | A gap is not filled | A gap named twice or foreign, a numeric gap that is not a number of its kind, an option that was not shown |
| `text` | `value`: up to 2,000 characters | Empty or only spaces | Longer than the limit |
| `parsons` | `placed`: blocks from top to bottom with `indent` from 0 to 20 | No block | A repeated or foreign block, an `indent` that is not an integer in its range |

**Technical failure.** Only `text`, and a gap with a pattern, has its own: `failed` with `failureReason: 'checker-error'` when a pattern exceeds its time, no attempt. The others can only get `host-restarted`.

**Used and extended operations.**

- [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer) (Task 21): the five answers, their checks and results. `variantId` is required for every exercise with a variant: `sorting`, `parsons`, a shuffled `table` and `gaps` with a list; it is `null` for the others. An unknown one is refused with `variant-unknown`.
- [`saveDraft`](../../../docs/contracts/exercises.md#savedraft) (Task 12): the five drafts, unfinished and malformed ones too.
- [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft) (Task 21): the first look of each form by the table above; a new variant for a shuffled table. `dsh-learn/action-not-allowed` with `attempt-limit` leaves the form as it is.
- `getStep` (Task 08): the forms without a key, in the order of the variant; with `stepVersion` an earlier version.
- `resolveSubmission` and the event `submission` of `watchChanges`: unchanged.
- `listAttempts` ([Task 24](24-attempts-limits.md)): the five answers read only, in the order the learner saw, from `shownForm`.
- [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep) (Task 17): the five kinds join the input schema with their [conditions](../../../docs/contracts/creation-course.md#learn_module_writestep): at least two items to sort and an order that is not correct; a row and two columns, at least one mark in the key, and with points per row a mark in every row and a maximum divisible by the rows; each `{{n}}` once and as many as `gaps`, the right option of a list among its options, for a numeric gap `valueKind` and one correct number, whole with `integer`; exactly one of `pattern`, `accepted`, `parts`, a readable pattern of up to 1,000 characters; at least two blocks and one order. `parameters` and `answerExpressions` stay refused until Task 58.
- `learn_module_write:check` (Task 17): `answers` runs the same checks on the key, and on the `answerSamples` of `text` and `gaps`, up to 20 per exercise, each marked as accepted or not. The others refuse samples: their keys list the answers. A pattern that is too slow on the key or a sample fails the check.
- The skill for module preparation (Task 17): which format fits which action of the learner; what the condition must name: the direction of an order, the mode of a table, whether the case counts, the kind of number in a gap, extra blocks; every equal order in the key; accepted strings before a pattern; samples of another right spelling and of a typical mistake. Samples of all five formats come with this Task.

**Lists:** none. **Events:** none new.

## Dependencies

- Blocking: [Answer numeric and matching exercises](22-numeric-matching.md) supplies the reader and the comparison of numbers for gaps, the list moved by buttons for sorting, and an order that equals no correct one.
- Inherited: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies the submission, the states of the form, the record of the variant and `resetDraft`; [Continue where the learner left off](12-continue-where-left.md) the autosave.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the writing and the check of a step, which refuses these formats until this Task opens them with the check on the server, the instruction for the skill and samples.
- Blocking: [Limit and count attempts](24-attempts-limits.md) supplies `listAttempts`, whose history shows the answers of the new formats.
- Consumed by [Formulas and random values](58-formulas-random-values.md) (the gaps) and [Solve data exercises](36-web-data-exercises.md) (the comparison of strings).

## Acceptance Criteria

- [ ] Sorting, table and Parsons are graded by the examples above: several equal orders, interchangeable items, both table modes, points per row, indents as levels, equal blocks. The first order of a sorting is never correct (SORT-01–SORT-06, TABLE-01–TABLE-11, PARS-01–PARS-09).
- [ ] Gaps and text are graded by the examples above, by pattern, list and parts, with and without the case. Places of wrong gaps appear only when the exercise allows it. A pattern that would run almost forever stops after 1 second, costs no attempt and does not hold DSH (GAP-01–GAP-06, TEXT-01–TEXT-10).
- [ ] The agent can prepare each format; a key against the conditions, an unreadable pattern and a sample judged otherwise than marked are refused at the writing or the check, before the learner sees the step (Task 17).
- [ ] An empty or malformed answer creates no request and changes no shown points. The input of every format is autosaved and survives a reload and a restart without an attempt (EX-10–EX-15, EX-45).
- [ ] Every format works with the keyboard alone and at 300, 480, 640 and 1440 px, matches its sheet, and in the frame and the states the boards of numeric and matching exercises, apart from the deviations named in Scope, in the loading, empty, input error, checking, correct, partial, wrong and failed states, shows one loading indicator per request, and has at least 3:1 contrast of borders, marks, state and focus in base Light and Dark and in `dsh-claude-style` Light and Dark (EX-24, NAV-46).

## Testing

- Table-driven tests of each check: the examples above, every refusal, a maximum of 0; a table with `any` and an empty row; several `orders`; equal items and blocks; gaps of each kind; text with and without the case and in two Unicode forms; parts in another order.
- A pattern such as `(a+)+$` on a long string: the submission fails with `checker-error` after 1 second while another call to the plugin is answered.
- Service tests: a variant at the first reading, by a reset and after a repeated reset; a submission of an earlier and of a foreign variant; a restart between acceptance and result.
- A test that no answer before a result contains a key, a pattern or a comment, and that `wrongGapIds` is `null` unless allowed.
- Component tests through `apply(ctx)`: moving, marking, gaps in a text that wraps, indents, focus kept on the moved element.
- On the disposable stand: one path with a wrong and a correct answer per format, one of them prepared by a real model. Run `pnpm run check`.

## Out of Scope

Choice belongs to [Task 21](21-choice-exercises.md), number and matching to [Task 22](22-numeric-matching.md), formulas and random values to [Task 58](58-formulas-random-values.md). Data exercises belong to [Solve data exercises](36-web-data-exercises.md), code to [Run and submit code in the panel](32-run-submit-code.md), SQL to [Solve SQL exercises](51-sql-exercises.md), HTML and CSS to [Solve HTML and CSS exercises](52-html-css-exercises.md). Text judged by its meaning belongs to [Submit open text work checked by the agent](27-agent-graded-text.md). The history that shows variants and orders belongs to [Limit and count attempts](24-attempts-limits.md).
