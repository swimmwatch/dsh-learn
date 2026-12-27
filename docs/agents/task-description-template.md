# DSH Learn task description template

Use this format for a roadmap Task. Each Task has one file under `.scratch/dsh-learn-roadmap/issues/`, one outcome, and one pull request. Read [task size and evidence](task-size.md) before writing implementation tickets; this description does not replace those tickets or the Task's specification.

A Task says what its implementer must build, down to the rules, the data and the contract. It takes them from the [business logic](../business-logic/README.md) and the [contracts](../contracts/README.md), cites rule IDs and operation names exactly, and does not contradict them: **the documents win**. A gap or an error found in a document is reported and fixed there, not worked around in the Task.

Models: [Task 05](../../.scratch/dsh-learn-roadmap/issues/05-course-library.md) (panel Task with a list) and [Task 21](../../.scratch/dsh-learn-roadmap/issues/21-choice-exercises.md) (exercise Task with a state machine).

## Tracker header

Keep the canonical title and one line per field in the existing tracker format: `Stage`, `Blocked by`, `Issue`, `Status`, `Sources`, `Designs`, `Owns`, `Shares`, and `Tickets`; a document Task also has `Route`, and a Task that waits for something other than a Task has `Starts when`. `Blocked by` lists only tasks whose output is necessary before this Task can start. `Sources` points to exact sections, the rule groups and the operations included. The PRD, the technical design, `onboarding.md` and `GLOSSARY.md` still change: cite them by section, scenario or term, never by line. Draft tasks keep `needs-triage`; a description by itself settles no open product decisions.

`Owns` and `Shares` hold the coverage keys of the [roadmap](../../.scratch/dsh-learn-roadmap/map.md) and the [screen map](../../.scratch/dsh-learn-roadmap/screens.md), separated by `;`: `PRD §8.1`, `TD §4`, `scenarios 13`, `screens LIB-LIST, C-01`, `rules LIB`, and in `Owns` also ``operations `listCourses` ``. Every key has exactly one owner, and [the roadmap test](../../tests/tooling/roadmap.test.ts) checks it. The owner of a rule group implements its main part and names the Task that implements any other rule of the group.

## Task body

Use these headings in order; the test checks them. Add tracker history under `## Comments` only when there is history to record.

```markdown
## Context

<Current state, the gap, and the constraint or prior decision that matters.>

## Goal

<One outcome: who will be able to do what, or what decision this Task settles.>

## Scope

<Required behavior, boundaries, and failure handling that the next three sections do not say. Name the approved technology where one is approved: MinerU, not "a processor"; CodeMirror 6, not "an editor". Name the responsible component only when known. List unresolved decisions as questions with their number in owner-questions.md.>

## Business logic

<Actors. Rules by ID, one line each. States and transitions this Task implements. Edge cases. Deliberate differences from Stepik with their reason.>

## Data

<Entities, stored records and views with the fields this Task introduces or changes; for each, stored or derived.>

## Contract

<One table of the operations this Task owns. Lists, streams and events. Operations it uses or extends.>

## Dependencies

<Link each blocking Task by its canonical title and state what result is consumed. Distinguish a related Task that does not block this one. If nothing blocks it, say so.>

## Acceptance Criteria

- [ ] <One observable outcome with a condition and expected result, and the rules it proves.>

## Testing

<Required levels, fixture or test seam, and evidence. Keep scenarios in Acceptance Criteria rather than repeating them here.>

## Out of Scope

<Related behavior owned elsewhere, with a link when helpful, or an explicitly excluded product change.>
```

Group closely related states into one acceptance check only when they prove the same behavior. Use at most five checkboxes, all under `Acceptance Criteria`. An open decision is not a requirement, and an unavailable fixture or environment is not a passing check.

### Business logic

- **Actors:** who acts, who sees the result, who confirms.
- **Rules:** a table `Rules | What this Task does`. Cite the ID and state the rule in one line in your own words; the document keeps the full text, the source and the status. Close rules may share a line: `LIB-36–LIB-40`, always with both full IDs. Below the table list in one line the rules whose status is `предложение`, with the number of their open question.
- **States and transitions:** only those this Task implements, as a table `State | Event | New state` or a list. Name the document's section for the rest.
- **Edge cases:** the ones an implementer would miss: two panels, a restart, a late answer, a deleted course, a new version.
- **Stepik:** where PRD, design and owner decisions are silent, Stepik's behavior is the approved default. Name only deliberate differences and their reason.

### Data

- A table `Name | Fields that matter here | Stored or derived`. Link the type in `docs/contracts/entities/`. Do not copy the whole type: name the fields this Task fills, reads or changes, and the rule for a derived one.
- Say which record makes a change take effect, and what survives a restart or a deletion, when the Task writes data.

### Contract

- **Owned operations:** one table with one row per operation of the header, its exact name in backticks in the first cell. Columns: `Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat`. Name each field with its type or limits, its default and whether it is required; name error codes as in [the conventions](../contracts/conventions.md#ошибки) and what the caller does. Leave out codes common to every operation.
- **Source of truth:** link the full description of each operation, for example [`listCourses`](../contracts/reading.md#listcourses). Requests and responses in JSON stay there.
- **Lists:** filters with their operator, search, sort tokens with their exact order, the default order, the stable last key, page size with its default and limit, what a page behind the end returns, and what an empty result means.
- **Streams and events:** which event is sent or received and what is read again.
- **Used and extended operations:** a bullet list, not a table: the test reads a table row that starts with an operation as an owned one. Say what this Task adds to an operation of another Task.
- **Internal contracts** (execution server, processing worker, search port): name the calls and link their section.

### When a section may say "None"

`Business logic`, `Data` and `Contract` may be `None` only with a reason in the same sentence: a document or audit Task decides or reviews and builds nothing, a foundation Task adds no operation, a Task that only shows data stores nothing. An owned operation or rule group rules out `None` in its section. The test rejects a bare `None`.

## What to describe by surface

Include only the rows that apply.

| Surface | Scope to state | Test evidence to name |
| --- | --- | --- |
| Better Sidebar and course UI | Entry point, actor action, visible result, relevant loading/error/focus state, exact screen or component IDs. Cite `DESIGN.md` and the saved design; record a missing or conflicting design as a question. | Component test and the changed scenarios on the disposable stand, using the current [stand rules](../TEST-STAND.md). |
| DSH chat and agent actions | Which conversation or course the action affects, who can commit a change, which question with buttons confirms it, what remains unchanged on failure. Verify DSH and Better Sidebar contracts against the installed versions before naming APIs. | A fixture or integration check for the bound data and observable DSH behavior; use a real model on the disposable stand when the workflow calls for it. |
| Local course data and progress | Source of truth, durable state, data affected by replacement, restart, retry or deletion. | Persistence and regression evidence at a real or fixture-backed boundary; check what survives or stays unchanged where required. |
| Books, imports and exports | Source or archive boundary, expected fallback for incomplete or rejected input, personal data included and excluded, and what is not installed or sent automatically. | Representative safe fixtures and negative cases; check the resulting course, stored state or archive against the contract. |
| Optional code execution | Exercism Test Runners in local Docker containers, user consent, workload limits and outcomes when the runner is unavailable. No learner code leaves the computer. | Use harmless fixtures on an isolated stand; name each required OS and report untested OSes separately. |
| Material processing | The local engine by name, its own consent apart from code execution, what is shown before the start, what stays unread, and that nothing goes to a cloud service unless the learner asked for it. | Safe sample files with a known text, an unreadable part and a failed part; check the fragments, their places and the gaps. |
| Technical decision or coverage audit | Decision to record, evidence required, options still open, and which subsequent Task consumes the result. | Verify source links and decision or coverage artifacts. A documentation result is not proof of running product behavior. |

Every Task that builds a part of the panel has this line in Scope, and the test checks it. Only the exact line `**Designs:** none: this Task has no panel screen.` says that a Task builds none. The [panel platform](../../.scratch/dsh-learn-roadmap/map.md#panel-platform) holds the rules; behind the line name only another ability of the SDK that the Task uses.

```markdown
- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
```

Every panel Task also states, with the rule or decision behind it: the layout follows the width of the panel; composition, hierarchy, details and states follow the indexed board, with the look of DSH, and transitions do not jump ([design acceptance](design-acceptance.md)); each request shows one loading indicator (NAV-46); the panel is usable in base Light and Dark and in `dsh-claude-style` Light and Dark. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Put these requirements into one criterion or into Testing, whichever keeps the limit of five.

Do not import KAP product conventions or technologies. Apply shared DSH Learn checks from [WORKFLOW.md](../../WORKFLOW.md); name only the checks particular to this Task. Preserve the difference between approved behavior, verified platform facts and proposed implementation.
