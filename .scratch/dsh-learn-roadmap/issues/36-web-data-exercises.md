# 36: Solve data exercises

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 17, 23, 24

**Issue:** #44

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334, 341), §10 (line 420); [data exercises](../../../docs/business-logic/code-practice.md#задача-на-данные): DATA; [numbers and strings](../../../docs/business-logic/exercises.md#числовой-ответ): NUM-01–NUM-17, TEXT-01–TEXT-09, EX-02, EX-14; contracts [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий), [results by type](../../../docs/contracts/exercises.md#результат-по-типам-заданий), [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile), [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** C-12

**Owns:** rules DATA

**Shares:** PRD §9.1; screens C-12; rules SQL, WEB, EX, CODE

**Tickets:** about 3.

## Context

The owner split the former Task 36 into data, SQL and HTML/CSS exercises, in this order (2026-12-24). In a data exercise the learner downloads a file, works on it with any tool and enters only the answer, so nothing has to be run and no execution environment is needed (DATA-06). The number and the string are already checked by [Task 22](22-numeric-matching.md) and [Task 23](23-other-task-types.md), and a course file is already served to the panel. Missing are the form that joins the two and the file as a part of the exercise version.

## Goal

The learner downloads a data set from the step, enters a number or a string, and gets a result by the same rules as for a plain number or string, also with practice switched off.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- The step for the type `data`: condition, name, format and size of the file, «Скачать», one answer field, maximum, scoring and success texts, result. The path of a submission is the one of [Task 21](21-choice-exercises.md).
- The answer field of the nested form: the number field or the string field, as Tasks 22 and 23 built them. No second reader of numbers and no second comparison of strings is written.
- The data set as an unchangeable file of the exercise version, and the opening of the type for module preparation: check on the server, instruction for the skill, samples. The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).
- Sheet C-12 shows the form (`e24280e9-9035-8039-8008-eaad061a8f29`); there is no full screen, so only the look of the full step is open ([screens](../screens.md#requirements-with-an-interface-and-no-screen)). Follow the numeric step of Task 22. The timer with its closed button and «Повторить проверку» on the sheet are not built: only open work repeats a check (EX-36), and the button for sending is the one of Task 21. Match the density and shapes of the sheet; only the palette differs. The layout follows the width of the panel.
- The type itself is in scope (owner, 2026-11-08). No open question of the owner blocks this Task.

## Business logic

**Actors.** The learner downloads, works with a tool of their choice and answers. The plugin server serves the file and checks. The agent prepares file, key and solution; it neither runs the learner's work nor judges the result.

| Rules | What this Task does |
| --- | --- |
| DATA-01 | The learner downloads the file, processes it in any way and enters the answer in the field. How the answer was found is not asked and not checked |
| DATA-02 | The answer is checked as a number or as a string, whichever the exercise names |
| DATA-03, EX-26 | No timer, and sending never closes by time |
| DATA-04 | The file belongs to the version of the exercise, and an attempt belongs to that version. Another file is another version, to be done again (VER-02) |
| DATA-05 | The file can be downloaded any number of times, also after the last attempt. A download is no attempt and changes no progress |
| DATA-06 | No execution environment is needed: the exercise is prepared, opened and checked with practice switched off, without Docker and on every supported system |
| NUM-02–NUM-11, NUM-14–NUM-17 | For a number: notation, integer or decimal, unit, range, tolerance and wider tolerance as in Task 22 |
| TEXT-01–TEXT-06, TEXT-08 | For a string: spaces, case and accepted strings as in Task 23. Patterns and points for parts (TEXT-03, TEXT-07) are not offered for this type |
| EX-02, EX-09, EX-10 | Maximum, scoring and success condition stand in the step before sending. An empty or malformed answer costs no attempt |
| EX-14, EX-46 | The typed answer is saved as a draft while the learner types |
| EX-18, EX-19 | Key, tolerance and accepted strings never reach the browser, and a message to a wrong answer names neither the right one nor the distance. The data set is open by its purpose, so it must not hold the answer |
| NAV-46 | One loading indicator per request: the button for the check. The download is shown by the browser |

Proposals in this section, not confirmed by the owner: DATA-02, DATA-04, DATA-05, EX-46, EX-18, NUM-04, NUM-05, NUM-06, NUM-08, NUM-09, NUM-11, NUM-15, NUM-16, NUM-17, TEXT-04, TEXT-06, TEXT-08. The other rules are approved or come from the design.

All rules of the group DATA are implemented here. The groups SQL and WEB belong to [Task 51](51-sql-exercises.md) and [Task 52](52-html-css-exercises.md), CODE to [Task 32](32-run-submit-code.md).

**States.** Those of the form in Task 21, with no state of its own. The file has a separate state: available, or not readable. It never changes the state of the answer.

**Edge cases.**

- The file is lost or damaged on disk: the step stays open with the error of this one block and a repeat (STEP-21). A learner who already has the file can still answer.
- The version changes while the learner works on the older file: the submission is refused as `step-version-outdated` without an attempt. The step shows the new file, and the earlier answer apart from the form.
- An attempt of an earlier version in the history: its version still names its own file, which `getStep` with that version offers for download.
- The course is deleted during a download: the connection ends, the next request gets `410`.
- The same number typed as `12,5` and `12.5` is one answer; for a string these are two different ones. The condition says which form is expected.

**Different from Stepik.** Stepik gives a data exercise a time limit and may hand out a new data set for each try. Here there is no timer (PRD line 420), and the file stays the same within a version.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [DataForm](../../../docs/contracts/entities/practice.md#dataform) | `kind: 'data'`, `datasetFileId`, `answer`: a [NumericForm](../../../docs/contracts/entities/practice.md#numericform) or a [TextForm](../../../docs/contracts/entities/practice.md#textform) | Stored in the step version, unchangeable |
| [DataKey](../../../docs/contracts/entities/server-only.md#datakey) | `answer`: a [NumericKey](../../../docs/contracts/entities/server-only.md#numerickey) or a [TextKey](../../../docs/contracts/entities/server-only.md#textkey), of the same kind as the form | Stored in the version of the check, server only |
| [GradingRule](../../../docs/contracts/entities/practice.md#gradingrule) | `exact`; for a number also `wider-tolerance`. The type allows `text-parts` for a string, but the input of the agent has no parts | Stored |
| [DataAnswer](../../../docs/contracts/entities/practice.md#dataanswer) | `value`: the string as typed, for a number too | Stored in draft and submission |
| [CourseFileRecord](../../../docs/contracts/entities/course.md#coursefilerecord) | role `dataset`, audience `browser`, name, type, size | Stored; the bytes lie in the folder of the course |
| `ExerciseView.dataset` as [FileLink](../../../docs/contracts/entities/common.md#filelink) | `url`, `fileName`, `mediaType`, `byteSize`, `downloadable: true` | Derived |

The file is written before the version that names it, so no step points to a file that is not there. It survives a new version, because attempts of the earlier one refer to it, and goes with the course. A course package carries it. If its source may not be passed on, no package is made until the author allows it or replaces the data (EXP-51, [Task 42](42-export-course.md)).

## Contract

This Task owns no operation, because the operations of Tasks 08, 12, 17 and 21 carry every exercise type by `form.kind`. It adds the type `data` to them.

| Answer | `answer-empty` | `answer-format` | Result |
| --- | --- | --- | --- |
| `kind: 'data'`, `value` as a string, up to 2,000 characters | Empty or only spaces | By the nested form: a number outside NUM-05, NUM-06, NUM-15–NUM-17 or the named range; a string longer than the limit | As for a number or a string; `assessedBy: 'formal'`, `correctParts: null` |

Full tables: [answers by type](../../../docs/contracts/exercises.md#ответ-по-типам-заданий) and [results by type](../../../docs/contracts/exercises.md#результат-по-типам-заданий). The type has no technical failure of its own; after a restart the check runs again from the snapshot.

**Used and extended operations.**

- `getStep` ([Task 08](08-text-step.md)): the form with the nested field and `dataset`, never the key; with `stepVersion` those of an earlier version.
- `getCourseFile` (Task 08): the bytes of the role `dataset`; «Скачать» adds `download=1`. A type outside the closed list is always an attachment. `503` `dsh-learn/content-unavailable` shows the error of the block, `404` reads the step again.
- `saveDraft` ([Task 12](12-continue-where-left.md)): `value`, unfinished and malformed ones too.
- `submitAnswer`, `resolveSubmission`, `resetDraft` (Task 21): the answer above. «Начать сначала» empties the field; the file stays. `practice-unavailable` never occurs for this type.
- `listAttempts` ([Task 24](24-attempts-limits.md)): the answer, read only.
- `learn_module_write:step` ([Task 17](17-prepare-module.md)): this Task opens the kind `data`, refused until then. `datasetPath`: a file up to 50 MiB. `answerKind`: `integer`, `decimal` or `text`. `accepted`: exactly one number, or every accepted string. Only for a number, all optional: `unit`; `min` and `max`, not reversed and with the right number between them; `tolerance`, default 0; `widerTolerance`. Only for a string: `caseSensitive`, default no. Any other mix is `dsh-learn/invalid-input`. The path is read only by the means that DSH allows this conversation; the server stores a copy, and a later change of the original changes nothing.
- `learn_module_write:check` (Task 17): `answers` runs the key and `answerSamples` through the same check.
- The skill for module preparation (Task 17) gets its part on data exercises: calculate the answer from the attached file, name the form of the number or string in the condition, keep the answer out of the file, give samples of right and wrong answers.

**What the server cannot check.** It proves that the key passes its own check, not that the answer follows from the file. The agent calculates it from the very file that it attaches and writes the way into the solution; a wrong key is corrected by a dispute ([Task 30](30-solutions-and-corrections.md)).

**Lists, streams, events:** none new.

## Dependencies

- Blocking: [Answer the other Stepik task types](23-other-task-types.md) supplies the string answer and its check.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the writing and the check of a step, which refuses `data` until this Task opens it with the check on the server, the instruction for the skill and samples.
- Blocking: [Limit and count attempts](24-attempts-limits.md) supplies the history of attempts, which shows the answer and the version of the data set.
- Inherited: [Answer numeric and matching exercises](22-numeric-matching.md) supplies the numeric answer; [Read a text step](08-text-step.md) supplies the course file over HTTP.
- Not blocked by [Choose and install the optional execution build](31-execution-build-consent.md): the type needs no environment.
- Followed by [Solve SQL exercises](51-sql-exercises.md) and [Solve HTML and CSS exercises](52-html-css-exercises.md) in the owner's order. Neither needs the result of this Task.

## Acceptance Criteria

- [ ] The learner downloads the data set under its own name, as often as wanted, also after the last attempt. No download creates an attempt or changes points or progress (DATA-01, DATA-05).
- [ ] A number and a string are graded as in Tasks 22 and 23, tolerance and wider tolerance included. An empty answer, one of spaces only or a malformed one costs no attempt, and the browser never receives the key (DATA-02, EX-10, EX-18, EX-19).
- [ ] The step shows file, maximum, scoring and success condition before sending and has no timer. It follows C-12 and the numeric step, with one loading indicator per request and at least 3:1 contrast of borders, state and focus in all four themes (DATA-03, EX-02, NAV-46).
- [ ] With practice switched off and without Docker the exercise is prepared, opened, answered and graded (DATA-06).
- [ ] A new version with another file refuses an answer to the old one without an attempt. An earlier attempt keeps its version and its file, and a lost file closes neither the step nor the answer (DATA-04).

## Testing

- Table-driven tests: the shared cases of Tasks 22 and 23 run through the form `data`, for a number and for a string; a key of another kind than the form is refused when the draft is written.
- Service tests on a temporary store: the file of two versions, a lost and a shortened file, the deletion of the course, a changed original after the copy; a preparation with a number and two values, with a string and a tolerance, with a right number outside its range, with a file above 50 MiB, and with a path that the conversation may not read; samples that the check judges otherwise than stated.
- Route test: name in Cyrillic, `download=1`, a type outside the list as an attachment, a range request.
- A test that no answer of `getStep`, `submitAnswer` or the stream holds the key or the tolerance.
- Component tests through `apply(ctx)`: both fields, the error of the file block beside a usable field, keyboard and focus; the panel is usable in base Light and Dark and in `dsh-claude-style` Light and Dark.
- On the disposable stand without an execution environment: download, one wrong and one right answer, one reload. Use a small made-up data set, no user data. Run `pnpm run check`.

## Out of Scope

SQL belongs to [Solve SQL exercises](51-sql-exercises.md), HTML/CSS to [Solve HTML and CSS exercises](52-html-css-exercises.md), work on data by a program that is checked to [Run and submit code in the panel](32-run-submit-code.md). Patterns and points for parts of a string, a preview of the data in the panel, a new data set for each attempt, a timer and the upload of a processed file are not delivered.
