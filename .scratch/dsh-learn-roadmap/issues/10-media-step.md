# 10: Watch a video step and read formulas

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 07

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.2 (lines 353–367); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** VIDEO-STEP, C-15

**Owns:** screens VIDEO-STEP, C-15

**Shares:** PRD §9.2

**Tickets:** about 3–4.

## Context

PRD §8 and §9.2 distinguish text with formulas and sourced video from practice. The designs show video in normal, loading, media-error and program-hidden contexts.

## Goal

Let the learner play video in the selected step and read formulas inline with lesson text, without awarding scores for either theory presentation.

## Scope

- Video slice: open video from the course program in Better Sidebar and play approved source media. Keep lesson and program context on failure. `VIDEO-STEP` 480 px anchors: normal `6355b972-e08b-8059-8008-f104ef87d8e4`, loading `f66d7d1d-7e5f-802a-8008-f30a37097cee`, media error `6355b972-e08b-8059-8008-f104ef87d9a5`. Follow the shared [1440 px placement question](../screens.md#screens-without-a-prd-requirement). [Task 11](11-mark-studied-progress.md) owns manual video completion.
- Formula integration: once the text renderer is available, display C-15 formulas in lesson text. These are displayed formulas, not submitted answers.
- Open questions: Which source media formats/playback contracts and formula syntax/fallback are supported? The design examples do not approve external media transfer, generated lectures or a specific renderer.

## Dependencies

- Blocking: [Navigate a course's program in any order](07-course-program.md) supplies selected video steps and context.
- Formula only: [Read a text step](08-text-step.md) supplies the renderer for C-15. It does not block the video slice.

## Acceptance Criteria

- [ ] A selected video plays and loading, media failure and program visibility follow the applicable indexed states.
- [ ] Formulas in lesson text match C-15 after integration with the Task 08 renderer.
- [ ] Watching video changes no score.

## Testing

Use component stubs for video loading, playback and failure. Verify one permitted fixture and keyboard-operable playback on the disposable worker stand; run `pnpm run check`. Task 10 verifies C-15 in the Task 08 renderer; if that renderer is unavailable, record formula integration as pending, not covered by the video result.

## Out of Scope

Manual completion in [Mark theory as studied and see progress](11-mark-studied-progress.md); formula answers in [Answer the other Stepik task types](23-other-task-types.md); new media ingestion in [Build a course from books and large files](38-books-large-files.md).
