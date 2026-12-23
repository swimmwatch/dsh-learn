# 08: Read a text step

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 07

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.2 (lines 353–367); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** TEXT-STEP, C-04, C-07, C-14

**Owns:** screens TEXT-STEP, C-04, C-07, C-14

**Shares:** PRD §9.2

**Tickets:** about 4.

## Context

Text is a theory step, distinct from a graded exercise. Its stored content can include formatted text, display-only code and source attribution.

## Goal

Let the learner read the selected text step in the Better Sidebar without rendering untrusted lesson text as raw HTML.

## Scope

- Render Markdown prose, inline code and read-only code blocks using C-04 and C-14; display C-07 source chips with the attributed material/version when supplied. Apply the lesson-content trust boundary in the renderer; displaying code does not execute it and merely opening theory does not award points or mark it studied.
- Show normal and program-hidden views, loading and load errors, keeping navigation context per the handoff. `TEXT-STEP` anchors: 480 px text `6355b972-e08b-8059-8008-f104ef87953d`, 480 px load error `6355b972-e08b-8059-8008-f104ef8795a5`, S3 program hidden `56dfeee2-bda7-806c-8008-f105dc7728ee`. The [1440 px placement](../screens.md#screens-without-a-prd-requirement) is unresolved.
- Open questions: What Markdown subset is approved and how are unavailable source links shown or opened? PRD §5.4 preserves source-version references but leaves the source-viewing interface open. The 1440 px `text / navigation-only` board is distinct from `text / load`; what triggers it and in which context, if any, should it appear?

## Dependencies

Blocking: [Navigate a course's program in any order](07-course-program.md) supplies the selected step and program context for the text view.

## Acceptance Criteria

- [ ] Markdown, inline code, code blocks and source chips use their indexed components and show the selected step's content when switching between two steps of the same lesson.
- [ ] Untrusted lesson text is never inserted as raw HTML.
- [ ] Normal, loading, load-error and program-hidden presentations match their applicable indexed states.

## Testing

Use renderer tests with representative Markdown, code and attribution; verify harmless untrusted markup is not inserted as raw HTML, without assuming it must display literally. Use `apply(ctx)` component tests for two distinct steps in one lesson, loading/failure and navigation visibility. Verify snapshots and keyboard use on the disposable worker stand and run `pnpm run check`.

## Out of Scope

[See Mermaid diagrams in lessons](09-lesson-diagrams.md), [Watch a video step and read formulas](10-media-step.md), [Mark theory as studied and see progress](11-mark-studied-progress.md), and [Quote a course step into the current chat](41-quote-step.md).
