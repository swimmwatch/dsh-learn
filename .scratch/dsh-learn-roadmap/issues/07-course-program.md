# 07: Navigate a course's program in any order

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 05

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §7.2 (lines 199–204), §3 (lines 54–70); PRD §11 scenarios 4 (line 429); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** NAV-PROGRAM, NAV-LOAD, NAV-ERROR, C-11

**Owns:** PRD §7.2; scenarios 4; screens NAV-PROGRAM, NAV-LOAD, NAV-ERROR, C-11

**Shares:** PRD §3

**Tickets:** about 4.

## Context

A planned module is not a prepared module. PRD §7.2 makes order advisory: earlier lesson completion is not an access gate for prepared content.

## Goal

Let a learner open any lesson of any prepared module in the program without implicitly completing skipped work or switching DSH chats.

## Scope

- In Better Sidebar show the course → module → lesson → step hierarchy with the C-11 navigation treatments and distinct prepared/unprepared states. Preserve explicit course/step context on navigation. Show program loading, program-load failure and navigation failure as distinct indexed states.
- Use `NAV-PROGRAM`, `NAV-LOAD` and `NAV-ERROR`; anchors at 480 px: syllabus `6355b972-e08b-8059-8008-f104ef8795ed`, syllabus loading `f66d7d1d-7e5f-802a-8008-f30a345d7c73`, Program 2.1 navigation error `6355b972-e08b-8059-8008-f104ef884d6b`. The shared [1440 px question](../screens.md#screens-without-a-prd-requirement) remains open.
- Open question: How should a planned module without prepared lessons respond to selection? Its presence in the program is not approval for automatic generation or a creation control.

## Dependencies

Blocking: [See the course library in the panel](05-course-library.md) supplies selected course identity, shared navigation surface and course data access. The About page is an independent sibling, not a prerequisite.

## Acceptance Criteria

- [ ] A learner opens any lesson of a prepared module without finishing earlier lessons (scenario 4).
- [ ] A prepared future module opens before the previous module is passed, and skipped content does not become complete.
- [ ] Program, loading, load failure and navigation failure follow the indexed designs.

## Testing

Use component tests through `apply(ctx)` for expand/select, load failure and keyboard navigation. Seed a planned module and two prepared modules, then exercise out-of-order navigation on the disposable worker stand; run `pnpm run check`.

## Out of Scope

Step content in [Read a text step](08-text-step.md) and [Watch a video step and read formulas](10-media-step.md); restored position in [Continue where the learner left off](12-continue-where-left.md).
