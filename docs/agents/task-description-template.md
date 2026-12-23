# DSH Learn task description template

Use this format for a roadmap Task. Each Task has one file under `.scratch/dsh-learn-roadmap/issues/`, one outcome, and one pull request. Read [task size and evidence](task-size.md) before writing implementation tickets; this description does not replace those tickets or the Task's specification.

## Tracker header

Keep the canonical title and one line per field in the existing tracker format: `Stage`, `Blocked by`, `Status`, `Sources`, `Designs`, `Owns`, `Shares`, and `Tickets`. `Blocked by` lists only tasks whose output is necessary before this Task can start. `Sources` points to exact sections or line ranges. Keep coverage keys as defined in the [roadmap](../../.scratch/dsh-learn-roadmap/map.md) and [screen map](../../.scratch/dsh-learn-roadmap/screens.md). Draft tasks keep `needs-triage`; a description by itself settles no open product decisions.

## Task body

Use these headings in order. Add tracker history under `## Comments` only when there is history to record.

```markdown
## Context

<Current state, the gap, and the constraint or prior decision that matters.>

## Goal

<One outcome: who will be able to do what, or what decision this Task settles.>

## Scope

<Required behavior, state changes, boundaries, and failure handling. Name the responsible component only when known. List unresolved decisions as questions with their source.>

## Dependencies

<Link each blocking Task by its canonical title and state what result is consumed. Distinguish a related Task that does not block this one. If nothing blocks it, say so.>

## Acceptance Criteria

- [ ] <One observable outcome with a condition and expected result.>

## Testing

<Required levels, fixture or test seam, and evidence. Keep scenarios in Acceptance Criteria rather than repeating them here.>

## Out of Scope

<Related behavior owned elsewhere, with a link when helpful, or an explicitly excluded product change.>
```

Group closely related states into one acceptance check only when they prove the same behavior. Use at most five checkboxes, all under `Acceptance Criteria`. An open decision is not a requirement, and an unavailable fixture or environment is not a passing check.

## What to describe by surface

Include only the rows that apply. Cite the approved requirement for any concrete contract, or leave it open to the Task's preparation step.

| Surface | Scope to state | Test evidence to name |
| --- | --- | --- |
| Better Sidebar and course UI | Entry point, actor action, visible result, relevant loading/error/focus state, exact screen or component IDs. Cite `DESIGN.md` and the saved design; record a missing or conflicting design as a question. | Component test and the changed scenarios on the disposable stand, using the current [stand rules](../TEST-STAND.md). |
| DSH chat and agent actions | Which conversation or course the action affects, inputs and outputs, who can commit a change, what remains unchanged on failure. Verify DSH and Better Sidebar contracts against the installed versions before naming APIs. | A fixture or integration check for the bound data and observable DSH behavior; use a real model on the disposable stand when the workflow calls for it. |
| Local course data and progress | Source of truth, durable state, data affected by replacement, restart, retry or deletion. Separate existing contracts from open design decisions. | Persistence and regression evidence at a real or fixture-backed boundary; check what survives or stays unchanged where required. |
| Books, imports and exports | Source or archive boundary, expected fallback for incomplete or rejected input, personal data included and excluded, and what is not installed or sent automatically. | Representative safe fixtures and negative cases; check the resulting course, stored state or archive against the approved contract. |
| Optional code execution | Supported execution environment, user consent, workload limits and outcomes when the runner is unavailable. Leave unresolved packaging, language, and isolation decisions with their owner. | Use harmless fixtures on an isolated stand; name each required OS and report untested OSes separately. |
| Technical decision or coverage audit | Decision to record, evidence required, options still open, and which subsequent Task consumes the result. | Verify source links and decision or coverage artifacts. A documentation result is not proof of running product behavior. |

Do not import KAP product conventions or technologies. Apply shared DSH Learn checks from [WORKFLOW.md](../../WORKFLOW.md); name only the checks particular to this Task. Preserve the difference between approved behavior, verified platform facts and proposed implementation.
