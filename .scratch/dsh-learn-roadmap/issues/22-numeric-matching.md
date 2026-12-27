# 22: Answer numeric and matching exercises

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 17, 21, 66, 73

**Issue:** #37

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1; PRD §11 scenarios 7; exercises: [NUM](../../../docs/business-logic/exercises.md#числовой-ответ), [MATCH](../../../docs/business-logic/exercises.md#сопоставление), [EX](../../../docs/business-logic/exercises.md#общие-правила-заданий); contracts [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий), [results by type](../../../docs/contracts/exercises.md#результат-по-типам-заданий), [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** NUMERIC-MATCHING, C-06, C-13

**Owns:** screens NUMERIC-MATCHING, C-06; rules NUM, MATCH

**Shares:** PRD §9.1; scenarios 7; screens C-13; rules EX

**Tickets:** about 4–5.

## Context

[Task 21](21-choice-exercises.md) built the whole path of an answer: draft, submission, formal check, result, technical failure, unknown outcome. It knows only options. This Task adds two forms and their checks to that path and changes none of its rules. Both types need no execution environment.

## Goal

In a lesson step the learner enters a number or puts the right list into the order of the left one, submits it, and gets a result by formal rules, with the input kept after a format error, a wrong answer and a technical failure.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- The form `numeric`: one input of C-06 with the kind of number and the unit beside it, the format message, the result. The form `matching`: a fixed left list and a right list moved by arrow buttons, as on the full screen S8, which agrees with Stepik. The sheet C-16 draws matching as a choice from lists; the full screen wins.
- Two checks on the plugin server: a decimal comparison with a tolerance and a comparison of rows. Neither the key nor the size of a deviation reaches the browser.
- The kinds `numeric` and `matching` open for writing by the agent: check on the server, instruction for the bundled skill of [Task 17](17-prepare-module.md), samples. The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).
- `NUMERIC-MATCHING` anchors at 640 px: format error `6355b972-e08b-8059-8008-f1051e8b1ff5`, number retained after a format error `6355b972-e08b-8059-8008-f1051e8b1fa2`, number retained `6355b972-e08b-8059-8008-f1051e8b20a8`, matching `6355b972-e08b-8059-8008-f1051e8b21ae`, matching check failed `6355b972-e08b-8059-8008-f1051e8b5dd3`. The numeric format and matching boards were edited after the captured revision 2295: read them by ID from the index, not from the snapshot ([screens](../screens.md)).
- The numeric boards miss «Следующий шаг»: it stands there as on every step (EX-21), Primary, 32 px below the content. No board shows the row «Без пары», the scoring text and the success condition: follow a normal row of S8 and the texts of C-16 and C-13. The matching boards `matching / incorrect` and `matching / check-failed` miss «Начать сначала»: it stands beside «Изменить решение» as on the numeric board `6355b972-e08b-8059-8008-f1051e8b20fb`. There is no recovery board for matching; the form keeps the rows as the learner left them (MATCH-11).
- The hint of matching names the action, not a side: on a narrow panel the right item stands under its concept, so «справа» or «ниже» would be wrong at one of the widths.
- The layout follows the width of the panel. Match the density and shapes of the indexed board; only the palette differs.
- Open question, with the recommendation that applies until the answer: is a plain number enough, without `6.02e23` ([question 43](../../../docs/business-logic/owner-questions.md#вопрос-43), yes; the condition asks for other units).

## Business logic

**Actors.** The learner answers. The plugin server reads, checks and counts. The agent prepares the key and the tolerance and explains in the chat; its opinion changes no result.

| Rules | What this Task does |
| --- | --- |
| NUM-01, NUM-04 | One number in one field. The form says whether an integer or a decimal is needed and in which unit |
| NUM-02 | An empty field gives «введите число»; «Отправить» is off |
| NUM-03, NUM-17, NUM-18 | A value that is not a number of the needed kind is a format error whose message names the reason. For an integer: «введите целое число без букв», for `4,0` «введите целое число без дробной части». For a decimal: «введите число цифрами, дробную часть отделите точкой или запятой» |
| NUM-05, NUM-15, NUM-16 | Accepted: an optional sign, digits and one separator, point or comma, with a digit on both sides of it. `-` and `−` are equal, `+` and leading zeros are allowed, spaces at the ends are dropped |
| NUM-06 | Thousands separators, `1/2`, an exponent or a unit inside the field are format errors |
| NUM-07–NUM-09 | Correct when the difference from the key is not greater than the tolerance. The bound is included, the default tolerance is 0, the arithmetic is decimal |
| NUM-10, NUM-14 | An exercise may give fewer points inside a wider tolerance. Only the main tolerance is a success and completes the step |
| NUM-11 | A range such as «не меньше 0» is a format error only when the condition names it |
| NUM-12, NUM-13 | After a wrong answer the number stays. «Изменить решение» allows an edit, «Начать сначала» empties the field |
| MATCH-01, MATCH-02 | Lists of equal length. The left one is fixed; the learner moves right items up and down. Items of one row are a pair |
| MATCH-03, MATCH-04 | On a narrow panel the right item stands under its concept. Up is off for the first item, down for the last |
| MATCH-05 | The answer is always complete: it can be sent at once and has no «заполните» message |
| MATCH-06 | The first order equals no correct order and is the same at each opening without a draft |
| MATCH-07, MATCH-08 | By default the maximum only for all pairs. An exercise may give points for each correct pair; success still needs all pairs |
| MATCH-09 | Right items of equal content are interchangeable, empty places among them |
| MATCH-10, MATCH-12 | One of the lists may have empty places, shown as «Без пары»: a concept without a pair or an extra right item. With points per pair only rows with a concept count; an extra item brings no point. Success under every rule means that each row with a concept is correct: rows without a concept are interchangeable, so the order of several extra items never matters |
| MATCH-11 | After a failure and a wrong answer all rows and their order stay |
| EX-10–EX-13, EX-38, EX-39 | «Отправить» is off for an empty or unreadable number. The message appears when the learner leaves the field. The server repeats the check and refuses without an attempt. Format error, wrong answer and technical failure have different messages |
| EX-14, EX-15 | The raw input is autosaved, a malformed number too, and stays after every outcome |
| EX-19, EX-20, EX-44 | A wrong answer names neither the key nor the distance to it. With points per pair the number of correct pairs is shown, not their places. The author's comment stands with the result |
| EX-32 | While a result is shown, «Отправить» creates no request; the boards of both types remove the button. First the learner returns to the answer |
| EX-24, EX-36 | Every move works from the keyboard. After a technical failure the learner returns to the answer and sends it as a new submission |
| EX-42 | «Начать сначала» empties the number or restores the first order of the right list. Attempts and points stay |

Proposals in this section, not confirmed by the owner: EX-12, EX-32, EX-39, EX-42, NUM-04, NUM-05, NUM-06, NUM-08, NUM-09, NUM-11, NUM-15, NUM-16, NUM-17, NUM-18, MATCH-06, MATCH-09, MATCH-12. In MATCH-10 only the caption «Без пары» is a proposal.

The other EX rules are built by [Task 21](21-choice-exercises.md) for every type. A number calculated from random values of the condition (GEN) belongs to [Task 58](58-formulas-random-values.md).

**States of the form.** The table of [Task 21](21-choice-exercises.md) holds. Only these rows differ:

| State | Event | New state | Attempt |
| --- | --- | --- | --- |
| Loading, `numeric` | Read, no draft and no submission | Not filled | — |
| Loading, `matching` | Read, no draft and no submission | Ready to send, in the first order | — |
| Not filled, `numeric` | Leaving the field empty or with an unreadable value | Input error; the value stays | none |
| Input error | The value is corrected, or erased | Ready to send, or not filled | — |
| Wrong, partially correct, failure | «Начать сначала» | `numeric`: not filled. `matching`: ready to send, in the first order | — |

**Examples that must hold.** Key 3.14, tolerance 0.01: `3.14` and `3,15` are correct, `3,16` is wrong. Key −0.5: `-0.5`, `−0,5` and `-00,5` are correct, `-.5` is a format error. Key 4, maximum 2, 1 point for a difference of 1: 4 gives 2 with success, 3 and 5 give 1 without it, 6 gives 0. Three pairs with 1 point each: two swapped items give 1 of 3, a full shift 0; 2 of 3 occurs only with an extra item.

**Edge cases.** A binary fraction must not make `3,15` wrong. Two right items with the same text change places: still correct. All concepts have a pair and there is one extra item: its row has an empty place on the left and counts neither in the total nor in the points. Two extra items stand in the two rows without a concept, in either order: correct. A concept without a pair is correct only with an empty place in its row. A second panel saved another order: `dsh-learn/draft-conflict` shows both, the learner chooses. A repeated reset gives the same first order.

**Different from Stepik.** The result never tells how far the number was: the card of C-16 «Ответ отличается от верного на 1» is not followed, because a solution is shown only at the learner's request (PRD lines 268–272). Points for a wider tolerance and for single pairs come from the approved sheet C-16; Stepik describes parts only for gaps and text.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [NumericForm](../../../docs/contracts/entities/practice.md#numericform) | `valueKind`: `integer` or `decimal`; `unit`; `min`, `max`: decimal strings or `null` | Stored in the step version, unchangeable |
| [MatchingForm](../../../docs/contracts/entities/practice.md#matchingform), [MatchingItem](../../../docs/contracts/entities/practice.md#matchingitem) | `left`, `right`; `markdown: null` is an empty place and has its own `itemId` | Stored; `right` is given to the panel in the order of the variant, never in the order of the author |
| [NumericKey](../../../docs/contracts/entities/server-only.md#numerickey) | `value`, `tolerance`, `widerTolerance`: decimal strings; `widerTolerance` exactly with the rule `wider-tolerance` | Stored, server only |
| [MatchingKey](../../../docs/contracts/entities/server-only.md#matchingkey) | `rightItemIds` by rows, empty places included | Stored, server only |
| [GradingRule](../../../docs/contracts/entities/practice.md#gradingrule) | `numeric`: `exact` or `wider-tolerance` with `widerPoints` from 1 and below the maximum. `matching`: `exact` or `per-part`, the maximum is `pointsPerPart` times the rows with a concept | Stored |
| [ConditionVariantRecord](../../../docs/contracts/entities/practice.md#conditionvariantrecord) | `orders` with the list `right` | Stored at the first reading of a matching exercise, one for its version. `numeric` has none here, its `variantId` is `null` |
| [NumericAnswer](../../../docs/contracts/entities/practice.md#numericanswer), [MatchingAnswer](../../../docs/contracts/entities/practice.md#matchinganswer) | `value`: the string as typed; `rightItemIds` by rows | Stored in the draft and in the submission |
| [CheckResult](../../../docs/contracts/entities/practice.md#checkresult) | `points`, `success`, `message`, `comment`; `correctParts` only for `matching` with `per-part` | Stored with the submission |

No new table. The strict forms that this Task adds ([rule of the map](../map.md#order-of-work)): `numeric` and `matching` in the step, its key and grading rule, the answer in drafts and submissions, and the list `right` in the variant. What makes a submission and a result take effect, and what survives a restart, is set by [Task 21](21-choice-exercises.md#data).

## Contract

This Task owns no operation: the operations of Tasks 08, 12 and 21 carry any exercise type by `form.kind`. It adds the following to them.

**The answer and its refusal.** Full table: [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий). A refusal is final, costs no attempt and closes the `submissionId`; `rejection.issues` names path and reason.

| `form.kind` | `answer` | `answer-empty` | `answer-format` |
| --- | --- | --- | --- |
| `numeric` | `value`: string as typed, up to 2,000 characters | Empty or only spaces | Not the notation of NUM-05, NUM-06, NUM-15–NUM-17, or outside `min` and `max` |
| `matching` | `rightItemIds`: every item of the right list once, in the order of the rows, empty places included | Never | Not a permutation of the whole right list |

`-00,5` is unusual but readable and is accepted. The path is `answer.value` or `answer.rightItemIds`.

**Used and extended operations.**

- [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer) (Task 21): the two answers, their checks and results. Neither type has a technical failure of its own; `host-restarted` stays possible.
- [`saveDraft`](../../../docs/contracts/exercises.md#savedraft) (Task 12): the two drafts. Only the length, the kind and the membership of items are checked, so an unreadable number is saved.
- [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft) (Task 21): an empty string for `numeric`; the first order of the same variant for `matching`, no new variant.
- `getStep` (Task 08): the two forms without a key; `right` in the order of the variant.
- `resolveSubmission` and the event `submission` of `watchChanges`: unchanged.
- [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep) (Task 17): the kinds `numeric` and `matching` join the input schema with their conditions: decimal strings, tolerances from 0, `widerTolerance` greater than `tolerance`; `min` not above `max` and the correct number inside them, both given only when the condition names them; at least two pairs, empty places on one side only, and at least one order of the right list that is not correct: a set whose right items are all equal is refused (MATCH-06, MATCH-09).
- `learn_module_write:check` (Task 17): `answers` runs the same two checks on the key and on the `answerSamples` of a number, up to 20, each marked as accepted or not. Matching refuses `answerSamples`: its key lists the answer.
- The skill for module preparation (Task 17): when a number and when a matching fits the action of the learner; the kind of number, the unit and a range named in the condition; a tolerance with its reason; a scoring text that names the wider tolerance or the point per pair; samples of a correct number in another notation, one at the bound of the tolerance and a wrong one. Samples of both exercises come with this Task.

**Lists:** none. **Events:** none new.

## Dependencies

- Blocking: [Accept milestone 3: an own course from own materials](66-accept-own-course.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies the submission, its refusals, the states of the form, the result area, `resetDraft`, the record of the shown order and the recovery after a failure.
- Inherited: [Continue where the learner left off](12-continue-where-left.md) supplies the autosave and the conflict of two drafts.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the writing and the check of a step, which refuses `numeric` and `matching` until this Task opens them with the check on the server, the instruction for the skill and samples.
- Consumed by [Answer the other Stepik task types](23-other-task-types.md) (the reader of numbers for gaps, the moved list for sorting), [Formulas and random values](58-formulas-random-values.md) (the same reader for random values) and [Solve data exercises](36-web-data-exercises.md) (the numeric answer).

## Acceptance Criteria

- [ ] Numbers are read and compared as in the examples above: both separators and both minus signs, an included bound of the tolerance, a wider tolerance with points and without success. A format error names its reason, creates no request, costs no attempt and changes no shown points (NUM-01–NUM-18, EX-45).
- [ ] Matching is graded by rows, all or nothing or by points per pair, with equal items and rows without a concept interchangeable and with empty places on either side shown as «Без пары». The number of correct pairs is shown without their places (MATCH-01, MATCH-07–MATCH-10, MATCH-12, EX-20).
- [ ] The right list is moved with the mouse and with the keyboard alone, opens ready to send in an order that is not correct, and returns to that order by «Начать сначала». The hint is true at every width of the panel (MATCH-02–MATCH-06, EX-24, EX-42).
- [ ] An unsent number, a malformed one too, and an order of items survive a reload and a restart and cost no attempt. They stay after a wrong answer and a technical failure; while a result is shown, a second press sends nothing (EX-14, EX-15, EX-32, MATCH-11).
- [ ] The agent can prepare both kinds, and a wrong key, sample or range is refused at the writing or the check. The normal, loading, required, format, incorrect, check-failed, checking and recovery states match the indexed boards, with «Следующий шаг» on each of them, one loading indicator per request and at least 3:1 contrast of borders, state and focus in base Light and Dark and in `dsh-claude-style` Light and Dark (EX-21, NAV-46).

## Testing

- Table-driven tests of the reader: every accepted and refused notation above, integer and decimal, a number of 2,000 digits, a range with its bounds. The same table runs for the panel and for the server.
- Table-driven tests of the checks: the tolerance on, just inside and just outside its bound; a wider tolerance; every permutation of three pairs; equal items; an empty place on the left and on the right; two extra items in both orders under both rules; a maximum of 0.
- Service tests: each refusal of the two types; a request that goes around the form; the first order over many variants equals no correct one; a repeated reset.
- A test that neither the key nor the deviation is in an answer of `getStep` or `submitAnswer` before and after a wrong answer.
- Writing tests with a scripted agent: each condition of the two kinds, samples that the check judges otherwise than marked.
- Component tests through `apply(ctx)`: leaving the field, moving items by keyboard with the focus kept on the moved item, failure and return for both types.
- On the disposable stand at 300, 640 and 1440 px: a format error, a wrong and a correct number, a matching with «Без пары», a failed check. Run `pnpm run check`.

## Out of Scope

Sorting, table, gaps, text and Parsons belong to [Answer the other Stepik task types](23-other-task-types.md), formulas and random values to [Formulas and random values](58-formulas-random-values.md), a number calculated from a data set to [Solve data exercises](36-web-data-exercises.md). Limits and history belong to [Limit and count attempts](24-attempts-limits.md). A disputed key belongs to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md).
