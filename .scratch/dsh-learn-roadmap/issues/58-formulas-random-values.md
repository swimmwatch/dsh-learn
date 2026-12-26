# 58: Formulas and random values

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 23

**Issue:** #43

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1; PRD §11 scenarios 7; exercises: [MATH](../../../docs/business-logic/exercises.md#формула), [GEN](../../../docs/business-logic/exercises.md#условие-со-случайными-значениями), [EX](../../../docs/business-logic/exercises.md#общие-правила-заданий); contracts [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer), [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft), [notation and comparison of formulas](../../../docs/contracts/entities/server-only.md#formulakey), [values in the text](../../../docs/contracts/entities/server-only.md#variantparameter); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md), [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md); [trial of the comparison](../../../docs/research/formulas-and-selectors.md#formulas)

**Designs:** C-16, C-13: the formula and the condition with random values.

**Owns:** rules MATH, GEN

**Shares:** PRD §9.1; scenarios 7; screens C-16, C-13; rules EX, NUM, GAP

**Tickets:** about 4.

## Context

[Task 23](23-other-task-types.md) adds sorting, table, gaps, short text and Parsons problems. Formulas and random values were part of it and became a Task of their own: a formula needs a reader and a comparison of values, and random values change the condition, the draft, the key and what the agent writes. A random value is not a form but a property of a condition with a number, a formula or gaps.

## Goal

The learner answers with a formula in any equivalent notation, and practises a condition again with new numbers. Both are checked by formal rules on the plugin server and need no execution environment.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- The form `formula`: one line in the field of C-06, below it the variables and functions that the condition allows, the format message, the result. Format: «Формула не читается. Пишите знак умножения и точку в дробях: `2*x`, `0.5`», for an unknown name «Неизвестное имя: y», for a function «Функция sin здесь не разрешена». Failure: «Не удалось сравнить формулу. Попытка не израсходована. Запишите её в другом виде или оспорьте проверку в чате». The four texts are a proposal. Random values change only the text of the condition; the form stays that of a number, a formula or gaps.
- One reader of formulas in shared code, the same for the panel and the plugin server. The panel only reads: it closes «Отправить» and shows the message. The server reads again and alone calculates, compares and holds the key. It reads the closed notation of MATH-10; nothing is executed as code, and no SymPy or other environment is installed.
- One comparison by values at 40 points (MATH-09), and one calculation of the correct answer from the values of a variant.
- `formula` and random values open for writing by the agent: check on the server, instruction for the bundled skill of [Task 17](17-prepare-module.md), samples. The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).
- Forms, texts and states follow the sheet C-16 and the built forms of Tasks [21](21-choice-exercises.md)–[23](23-other-task-types.md). The layout follows the width of the panel: a long formula scrolls inside its field, the page does not. Only the palette differs from the sheet, with these deviations: after a technical failure the learner returns to the answer instead of «Повторить проверку» (EX-36); under a shown result «Отправить» is off (EX-32); the values belong to the learner's draft and not to a single attempt, as the sheet says «выбрано для попытки» (GEN-03).
- Open question, with the recommendation that applies until the answer: new values by «Начать сначала» and after a success ([question 18](../../../docs/business-logic/owner-questions.md#вопрос-18), yes).
- No full boards are drawn for them (owner, 2026-12-26): the frame of the step, the buttons and all states follow the full boards of the numeric exercise, and only the form follows the sheet. This is no missing design. What looks wrong is corrected at the acceptance of milestone 4.

## Business logic

**Actors.** The learner answers and asks for new values by «Начать сначала». The plugin server draws the values, calculates and compares. The agent prepares the key, the allowed values and the ranges; its opinion changes no result.

| Rules | What this Task does |
| --- | --- |
| MATH-01, MATH-04 | A formula in one line. The condition names variables, functions and how multiplication and power are written |
| MATH-10 | Signs `+`, `-`, `*`, `/`, power `^` or `**`, brackets, a decimal point. A sign may stand before any operand: `-x`, `2*-x`, `2^-x`, `+x`. Multiplication is always written: `2*x`. Functions `sqrt`, `abs`, `exp`, `ln`, `log`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, constants `pi` and `e`; `log(x)` is natural, `log(x, 10)` has the base 10. An exercise may allow fewer functions |
| MATH-05 | A syntax error, an unknown variable and a function that is not allowed are format errors: no request, no attempt |
| MATH-02, MATH-03 | An equivalent formula in any notation gives the maximum, another one 0. There are no partial points |
| MATH-09 | Equivalent means equal on the allowed values of the variables. Values are compared at 40 points of the ranges. The points follow from the key, the ranges and the values of the variant, never from an identifier, so the check of a step calculates the same points that a submission will meet. One point that differs, or an answer without a value where the key has one, makes it wrong. No such point and at least 30 equal ones make it correct |
| MATH-06, MATH-08 | Anything else is a technical failure without an attempt. The message asks to write the formula in another way and names the dispute in the chat; the same notation would fail again. The failed submission can be disputed (REGR-23) |
| MATH-07 | The check needs no execution environment |
| GEN-01, GEN-08 | Only numbers of the condition change. Question, maximum and success are equal for all variants |
| GEN-06 | The allowed values always give one answer. This is proved before the step is ready on all combinations, or on 1,000 random ones when there are more |
| GEN-02, GEN-05 | The values and the version of the check are kept with the attempt. The server calculates the answer; the browser never gets it |
| GEN-03, GEN-04 | A reload, an edit and a repeat after a failure keep the values. New ones come by «Начать сначала» and with a new attempt after a success |
| GEN-07 | All variants belong to one version; their results are compared for the best one, and attempts are counted together |
| GEN-09, GEN-10 | A submission names its variant and is graded by it, also when a newer one was given. A foreign or unknown one is refused without an attempt. The form shows the variant of the draft, without a draft the last one |
| NUM-07–NUM-09 | A calculated number is rounded to 12 significant digits and compared as a decimal with the tolerance |
| GAP-03 | A numeric gap may take its answer from the values; the other gaps keep their own key |
| EX-10–EX-15, EX-38, EX-39, EX-42 | «Отправить» is off for an empty or unreadable formula, the message stands at the field, the raw input is autosaved and stays after every outcome. «Начать сначала» empties it |
| EX-18, EX-19, EX-44 | Neither the key, an expression nor the allowed values reach the browser. A wrong answer names no correct one; the comment shows the values of the attempt |

Proposals in this section, not confirmed by the owner: EX-12, EX-18, EX-39, EX-42, NUM-08, NUM-09, GAP-03, MATH-04, MATH-05, MATH-06, MATH-07, MATH-08, MATH-09, MATH-10, GEN-02, GEN-03, GEN-04, GEN-05, GEN-06, GEN-08, GEN-09, GEN-10, REGR-23, REGR-11 (question 20).

The other EX rules are built by [Task 21](21-choice-exercises.md), partial points of a number or gaps by Tasks [22](22-numeric-matching.md) and [23](23-other-task-types.md). A correction of a wrong key belongs to [Task 30](30-solutions-and-corrections.md); it may change the key, the ranges or the expressions, never the allowed values, because other numbers are another condition. A submission that failed is not regraded itself: the learner sends the answer again. Other attempts of this version whose result the correction changes are part of the same proposal (REGR-11).

**States of the form.** The table of [Task 21](21-choice-exercises.md) holds. What differs with random values:

| State | Event | New state | Values |
| --- | --- | --- | --- |
| Loading | First reading of this version | Not filled | Drawn and stored |
| Wrong, partially correct, failure | «Изменить ответ», «Вернуться к ответу» | Ready to send with the earlier answer | The same |
| Correct | «Новая попытка» | Not filled | New; the earlier answer is saved first |
| Wrong, partially correct, failure | «Начать сначала» | Not filled | New |
| Checking, outcome unknown, no attempts left | «Начать сначала», «Новая попытка» | Not available | The same |

A new draw may give the earlier numbers when few are allowed. `formula` without random values starts a new attempt with the earlier answer.

**Comparison at one point.** `d` is the difference of the two values, `m` the greater of them, `s` the greatest intermediate value, all without sign.

| Point | When |
| --- | --- |
| Equal | `d` is not above `m · 10⁻⁹` |
| Differs | `d` is above `m · 10⁻⁶` and above `s · 10⁻¹²`, or the answer has no value and the key has one |
| Unclear | Everything else: the difference cannot be told from rounding |

The key is calculated at all 40 points first. If it has no value at any of them, the outcome is `formula-undecided` whatever the answer is, because the error is in the check. Only then is the answer compared.

**Examples that must hold.**

| Key | Answer | Range | Outcome |
| --- | --- | --- | --- |
| `(a+b)^2` | `a^2+2*a*b+b^2`; `a^2+b^2` | −10 to 10 | Correct; wrong |
| `sqrt(x^2)` | `x` | 1 to 10; −10 to 10 | Correct; wrong |
| `(x^2-1)/(x-1)` | `x+1` | 1 to 10 | Correct |
| `log(x, 10)` | `ln(x)/ln(10)`; `ln(x)` | 1 to 10 | Correct; wrong |
| `-x^2` | `-(x^2)`; `(-x)^2` | 1 to 10 | Correct; wrong |
| `ln(x^2)/2` | `ln(x)` | −5 to 5 | Wrong: no value for negative `x` |
| `x` | `x+0.0000005*x` | 1 to 10 | Undecided, no attempt |
| any | `a^2+`, `2x`, `0,5`, `sin x`, `1e5`, a name that is not declared | — | Format error |

Values `a = 7`, question «Найдите `@{a} + 2`», shown as «7 + 2»: 8 is wrong and `a` stays 7; after «Начать сначала» `a = 4` and the answer is 6.

**Edge cases.** Two panels: one resets, the other still shows the earlier values; its answer is accepted and graded by them. A value is negative: it is put in as it is, so the author writes brackets around it, `2 - (@{a})`. The text holds `@{b}` and no such parameter exists: it stays as text. A key such as `a/3` does not fit 12 digits and needs a tolerance above 0. An earlier version whose variant was never given shows the name `a` in place of the number. Formulas that differ only in a very narrow part of the range may be taken as equal; this limit is accepted, and the dispute remains.

**Different from Stepik.** SymPy compares formulas there; here values are compared, because SymPy needs an environment and the format must work without it (MATH-07). There numbers differ between learners, here they change for one learner by an action, because a course has one learner.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [FormulaForm](../../../docs/contracts/entities/practice.md#formulaform) | `variables`; `functions` from the closed list | Stored in the step version, unchangeable |
| [FormulaKey](../../../docs/contracts/entities/server-only.md#formulakey), [FormulaVariable](../../../docs/contracts/entities/server-only.md#formulavariable) | `expression`, `null` when it comes from the values; `min` and `max` of each variable as decimal strings | Stored, server only |
| [VariantRule](../../../docs/contracts/entities/server-only.md#variantrule) | `parameters` with `name` and `allowedValues`; `answers` with `expression`, one per field with a calculated answer, whose own key then holds `null` | Stored in the check version, server only |
| [ConditionVariantRecord](../../../docs/contracts/entities/practice.md#conditionvariantrecord), [VariantValue](../../../docs/contracts/entities/practice.md#variantvalue) | `variantId`, `values`, and `orders` for a list in gaps | Stored; drawn by the first reading of the version and by a reset |
| [ExerciseSpec](../../../docs/contracts/entities/practice.md#exercisespec) | `hasVariants: true` with random values | Stored |
| [FormulaAnswer](../../../docs/contracts/entities/practice.md#formulaanswer) | `expression` as typed | Stored in the draft and in the submission with its `variantId` |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | `variantId`; `state: 'failed'` with `failureReason: 'formula-undecided'` | Stored |

The calculated answer and the points of the comparison are not stored: they follow from the key and the values of the variant, also after a restart. No new table. The strict forms that this Task adds ([rule of the map](../map.md#order-of-work)): `formula` in the step, its key and its answer in drafts and submissions; `parameters` and `answers` of the check for a number, a formula and gaps; `values` in the variant.

**Values in the text.** The author writes `@{a}`; `{{…}}` is only for gaps. The server puts the value into the condition, captions, `GapsForm.template`, comments and the solution, also inside formulas and code, before the panel or the agent gets the text ([rules](../../../docs/contracts/entities/server-only.md#variantparameter)).

## Contract

This Task owns no operation: the operations of Tasks 08, 12 and 21 carry any exercise type by `form.kind`. It adds the following to them.

**The answer.** `formula`: `expression`, one line of up to 2,000 characters. Empty is `answer-empty`; an error of the [notation](../../../docs/contracts/entities/server-only.md#formulakey), an unknown variable or a function that is not allowed is `answer-format` with the path `answer.expression`. A refusal costs nothing and closes the `submissionId`. The rule is always `exact`. With random values `variantId` is required and decides the key; an unknown one is `variant-unknown`.

**Used and extended operations.**

- [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer) (Task 21): the answer above, the calculated key for a number, a formula and gaps, the technical failure `formula-undecided`.
- [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft) (Task 21): new values and an empty form. A repeat with the same `revision` returns the values already drawn. It also serves «Новая попытка», but only after a success with random values, after the earlier answer is saved. Refusals `already-checking` and `attempt-limit` leave values and draft as they are.
- [`saveDraft`](../../../docs/contracts/exercises.md#savedraft) (Task 12): the raw formula, unreadable too, with its `variantId`. After a conflict the chosen draft brings its own values back.
- `getStep` (Task 08) and `learn_step_read:step` (Task 17): the text with the numbers of the variant in force, `variant.values`, no parameters.
- `listAttempts`, `learn_step_read:attempts` (Task 24): `answer.variant` with the values of that attempt.
- [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep) (Task 17): the kind `formula`, and `parameters` with `answerExpressions` for a number, a formula and gaps: one expression, or one per calculated gap. A calculated gap is a numeric gap whose `accepted` is empty; the expressions follow the order of these gaps, and their number is equal. Every other gap keeps its `accepted`, and without `answerExpressions` an empty one is refused. A formula leaves `expression` out exactly then, a number `value`. Both fields come together. Names are declared once, differ from the variables of the formula and stand in the condition or `template` at least once; `min` is below `max`; the functions come from the closed list.
- `learn_module_write:check` (Task 17), `answers`: the key has a value at its 40 points and at 1,000 further random points of the ranges, for every allowed combination that is tried (proposal), and is equivalent to itself; `answerSamples` of a formula, up to 20, are judged as marked. Together with `parameters` they are refused with `not-allowed-together`: which values a sample means is unknown (proposal). With random values the correct answer gets the maximum on every allowed combination, or on 1,000 random ones when there are more. Each calculated answer is one that the form itself accepts: whole where `valueKind` of the number or the gap is `integer`, and inside the named range. An answer that does not fit 12 digits needs a tolerance above 0: it does not fit when rounding to 12 digits changes it by more than 10⁻¹⁴ of its size (proposal).
- The skill for module preparation (Task 17): when a formula fits and when a number is enough; ranges in which the key is defined; the notation named in the condition; allowed values that keep the difficulty equal and avoid a division by zero; brackets around a value that may be negative; no key that is always zero; samples of an equivalent notation and of a typical mistake. Samples of a formula, a number and gaps with random values come with this Task.

**Lists:** none. **Events:** none new; a reset sends `draft` as before.

## Dependencies

- Blocking: [Answer the other Stepik task types](23-other-task-types.md) supplies the gaps, which can hold random values, and the common parts of the C-16 forms.
- Inherited: [Answer numeric and matching exercises](22-numeric-matching.md) supplies the reader and the comparison of numbers; [Answer single and multiple choice exercises](21-choice-exercises.md) the submission, the record of the variant and `resetDraft`; [Prepare a module when the learner starts it](17-prepare-module.md) the writing of a step, which refuses `formula` and random values until this Task opens them with the check on the server, the instruction for the skill and samples; [Limit and count attempts](24-attempts-limits.md) the history of attempts, which shows the values of each attempt.

## Acceptance Criteria

- [ ] A formula is read and compared as in the examples above, with every sign, function and constant of the notation. The same answer always gets the same outcome, also after a restart (MATH-01–MATH-05, MATH-09, MATH-10).
- [ ] An unreadable formula creates no request; an undecided one is a technical failure that uses no attempt, keeps the input and offers another notation and the dispute in the chat (MATH-05, MATH-06, MATH-08).
- [ ] Values stay after a reload, an edit, a failure and a restart and change by «Начать сначала» and with a new attempt after a success. An answer to earlier values is graded by them, and the history shows the values of each attempt (GEN-01–GEN-04, GEN-07–GEN-10).
- [ ] Neither a key, an expression nor the allowed values are in any answer to the panel or in the text of a step, and `@{…}` of a parameter never appears. A step whose values give no answer, or one that the form refuses, does not become ready (GEN-05, GEN-06, EX-18).
- [ ] Both work with the keyboard alone and at 300, 480, 640 and 1440 px, match the sheet, and in the frame and the states the boards of the numeric exercise, apart from the deviations named in Scope, in the loading, empty, input error, checking, correct, wrong and failed states, show one loading indicator per request, and have at least 3:1 contrast of borders, state and focus in base Light and Dark and in `dsh-claude-style` Light and Dark (EX-24, NAV-46).

## Testing

- Table-driven tests of the reader: precedence, power from right to left, both minus signs, every refused notation, a name such as `constructor`, deep nesting within 2,000 characters, a sign before any operand. The same table runs for the panel and for the server.
- Table-driven tests of the comparison: the examples above, `sin(x)^2+cos(x)^2` and `1`, `sin(2*x)` and `2*sin(x)*cos(x)`, a factor of the order 10⁻¹¹, `0` against an expression that is zero only up to rounding: correct or undecided, never wrong. A key such as `sqrt(x)` with a range from −0.1 to 10 is refused at the check of the step; stored past the check, it gives `formula-undecided` for every answer, also a wrong one, when one of the 40 points has no value. The correct pairs are repeated with 500 sets of points and must never be judged wrong.
- Tests of the values: replacement in each place of the text, a negative value, an unknown name, a text that already holds `{{1}}`; a calculated number of 12 digits, `a/3` with and without a tolerance, `0.1+0.2` without one; a division by zero for one combination of many; a fraction for an integer and a number outside the range.
- Service tests on a temporary store: a first reading from two panels at once gives one variant; a repeated reset; a submission of an earlier and of a foreign variant; a reset without attempts left; a restart between acceptance and result.
- Component tests through `apply(ctx)`: format message, undecided formula, «Изменить ответ», «Новая попытка» and «Начать сначала» with and without random values.
- On the disposable stand with a real model: prepare one formula and one number with random values, solve each twice, restart in between. Run `pnpm run check`.

## Out of Scope

Partial points for a formula, a computer algebra system, numbers with an exponent and formulas over several lines are not part of the product. Random values in choice, matching, text and code are not offered. A number from a data set belongs to [Solve data exercises](36-web-data-exercises.md), the full solution and a corrected key to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md).
