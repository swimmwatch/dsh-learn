# 11: Mark theory as studied and see progress

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 08

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.2 (lines 353–367), §9.5 (lines 390–404); PRD §11 scenarios 5 (line 430), 14 (line 439); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** STUDIED, C-13

**Owns:** PRD §9.2, §9.5; scenarios 5, 14; screens STUDIED, C-13

**Tickets:** about 4.

## Context

PRD §9.2 and §9.5 separate completion from scores. Theory is completed by explicit learner action, not by opening a step or playing media.

## Goal

Save a studied mark for a theory step and show updated material progress without altering the learner's scores.

## Scope

- The learner uses the Studied action in Better Sidebar for text and video. Show pending, saved or failed; only the learner's explicit action and a saved mark complete theory. Viewing a video alone does not complete it. Persist via the profile store and expose step, lesson and module completion. Use C-13 for progress display, not for editing rules or attempts.
- Count successful steps equally within each module, not by lesson averages or score weights. A lesson/module is complete when all its steps succeed; course material progress uses agreed module weights and grants no completion for unprepared content. Define the progress input for practice as meeting its shown success criterion, even for zero-score tasks; partial score alone is not success. Formal course passing is not material progress.
- `STUDIED` anchors at 640 px: pending `f0c9a63a-0f71-80d0-8008-f3375d41d033`, saved `f0c9a63a-0f71-80d0-8008-f33852957f42`, failed `6355b972-e08b-8059-8008-f1051e895b72`. The [1440 px placement](../screens.md#screens-without-a-prd-requirement) remains open.

## Dependencies

- Blocking: [Read a text step](08-text-step.md) supplies the selected theory step and view for the studied action.
- Already required upstream: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies persisted marks and read/write ownership.
- Video integration only: [Watch a video step and read formulas](10-media-step.md) supplies the video view. This Task owns its Studied action and proof; the video view does not block the text slice.

## Acceptance Criteria

- [ ] A saved studied mark survives reloading and changes material progress but no score (scenario 5).
- [ ] Viewing a video alone leaves its step incomplete. Explicitly marking it Studied persists completion and updates material progress without awarding points.
- [ ] Three of six complete steps yield 50% module progress regardless of lesson lengths or score weights (scenario 14); an unprepared module contributes no completed content.
- [ ] Pending, saved and failed marks match their indexed states; a failed write is not displayed as saved.

## Testing

Unit-test aggregation with uneven lesson lengths, prepared/unprepared modules and success independent of score. Use `apply(ctx)` and persistence fixtures for pending, accepted and failed writes; verify a saved text mark after reload on the disposable worker stand and run `pnpm run check`. Task 11 also verifies viewing alone versus an explicit saved video mark on the Task 10 video view. If that view is unavailable, record video completion evidence as pending, not passed with the text slice.

## Out of Scope

Attempt accounting, formal passing and best/last aggregation belong to [Limit and count attempts](24-attempts-limits.md), [Pass a course by its score threshold](25-pass-threshold.md) and [Count the best or the last result and continue](26-best-or-last.md).
