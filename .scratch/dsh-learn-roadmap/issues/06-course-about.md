# 06: Open a course's About page

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 05

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.1 (lines 239–265); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** LIB-ABOUT

**Owns:** screens LIB-ABOUT

**Shares:** PRD §8.1

**Tickets:** about 3.

## Context

The library selects a stored course; its description has its own success, loading and error states in `LIB-ABOUT`.

## Goal

Let the learner read a course description and return to the same library list in Better Sidebar.

## Scope

- Open About for the course selected in the library and display its stored description. Handle description loading and description failure without presenting a failed or stale load as an empty successful description. Keep the existing library filter on return; opening About does not change the DSH chat.
- Use the existing panel components and `LIB-ABOUT` states: 480 px About `6355b972-e08b-8059-8008-f104ef885052`, loading `f66d7d1d-7e5f-802a-8008-f30a5755283b`, description error `6355b972-e08b-8059-8008-f104ef885094`. Apply the shared [1440 px placement question](../screens.md#screens-without-a-prd-requirement), not a new layout rule.
- Open question: What should About display when a valid stored course has no description, if the storage contract permits that?

## Dependencies

Blocking: [See the course library in the panel](05-course-library.md) supplies selected course identity, the current list and the shared panel surface.

## Acceptance Criteria

- [ ] About shows the selected course's stored description in the indexed layout.
- [ ] Description loading and failure match their indexed states and remain distinguishable from a successful read.
- [ ] Returning to the library preserves the previous list without switching chats.

## Testing

Use component fixtures via `apply(ctx)` for available, delayed and failed descriptions and return navigation. Check the course route in the disposable worker stand and compare `LIB-ABOUT` at supported widths and themes using the [screen map evidence](../screens.md#where-the-designs-are); run `pnpm run check`.

## Out of Scope

The syllabus and selection of lessons/steps are owned by [Navigate a course's program in any order](07-course-program.md).
