# 09: See Mermaid diagrams in lessons

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 08

**Status:** needs-triage

**Sources:** [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** MERMAID

**Owns:** screens MERMAID

**Tickets:** about 3.

## Context

The `MERMAID` group has 19 indexed states; the PRD does not explicitly approve Mermaid. A design sample alone does not settle product scope.

## Goal

If approved, let the learner understand supported diagrams in a text step even when graphical rendering is unavailable.

## Scope

- Owner question before implementation: Is Mermaid in scope, and which indexed diagram types, styles, render and error states should ship? How are text alternatives supplied? Confirm the host placement of 1440 px focused states; see [screens without a PRD requirement](../screens.md#screens-without-a-prd-requirement).
- Implement only the approved slice within the text renderer's content trust boundary. Flowchart, sequence, class, state and mindmap are design examples, not mandatory types. Keep a readable text alternative and, for approved render-error states, show the source and error rather than a blank area.
- `MERMAID` anchors: 640 px classic flowchart `6355b972-e08b-8059-8008-f1051e895adb`, text alternative `6355b972-e08b-8059-8008-f1051e88fc15`, and error `6355b972-e08b-8059-8008-f1051e88fc6c`.

## Dependencies

Blocking: [Read a text step](08-text-step.md) supplies the text rendering surface, content trust boundary and normal/error lesson context. Owner approval is separate from task ordering.

## Acceptance Criteria

- [ ] Owner approval identifies the accepted diagram types, render states and error states. A rejected or unresolved feature is not accepted as delivered.
- [ ] Each approved diagram type renders in its agreed states and exposes a readable text alternative.
- [ ] In approved error states, render failure shows the source and an error, not a blank area.

## Testing

Verify the owner decision against the design matrix. For approved implementation, use harmless renderer/component fixtures for the approved types, render and error states and text alternatives. Verify approved fallbacks and focus on the disposable worker stand; run `pnpm run check`.

## Out of Scope

Video and formula media in [Watch a video step and read formulas](10-media-step.md).
