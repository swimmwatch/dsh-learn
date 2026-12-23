# 29: Revise open work and keep the best result

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 28, 26

**Status:** needs-triage

**Sources:** [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** GRADE-REVISION

**Owns:** screens GRADE-REVISION

**Tickets:** about 5–6.

## Context

Submitting a new version of an answer is not editing the preceding submission or changing the exercise. An earlier success may still be the retained result.

## Goal

Let a learner revise open work while the active best/last rule and the full history remain visible.

## Scope

- Draft a new text answer, or a file answer if files are approved, without changing earlier submissions. The new grade applies only to the new submitted snapshot. Grading and attachment failures preserve the previous history and retained score.
- Show revision, retry, checking and best-preserved/after-success states. In `GRADE-REVISION`, use A08 `6355b972-e08b-8059-8008-f1051e89a7e1` and A08-best-preserved `6355b972-e08b-8059-8008-f1051e89a9e9` as 640 px references. For approved files, follow Task 28's attachment and recovery rules and use A08-best-file `6355b972-e08b-8059-8008-f1051e89c975`. See the [state index](../../design-preparation-2026-11-17/handoff-state-index.json) and [handoff Note 7](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-7) for counterparts.
- **Owner decision:** If file answers are rejected, record how Task 28 is resolved or the dependency is revised before starting this Task. Deliver text-only revisions in that case; file states are not required.

## Dependencies

- Blocking: [Answer open work with files](28-file-answers.md) — consumes the confirmed file answer states and managed attachment lifecycle for file revisions.
- Blocking: [Count the best or the last result and continue](26-best-or-last.md) — consumes the best/last rule that determines retained points and step completion.
- Inherited: [Submit open text work checked by the agent](27-agent-graded-text.md) — supplies immutable submission, rubric grading and read-only history for text revisions; this slice does not use a file implementation.

## Acceptance Criteria

- [ ] Grading a new revision adds a result while older submitted work and results remain read-only.
- [ ] After a weaker revision, Best preserves the previous success and Last uses the new result; pending or failed infrastructure does not replace an earlier grade.
- [ ] Text and agreed file revisions match the `GRADE-REVISION` states, including after-success and best-preserved variants.

## Testing

Use `pnpm run test` for text revisions and delayed grading after reopening. If files are approved, also test attachment failure without grade loss. Compare the applicable state variants on the disposable stand against the handoff.

## Out of Scope

Correction of an existing grade and new versions of exercise criteria belong to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md).
