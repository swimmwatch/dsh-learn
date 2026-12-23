# 05: See the course library in the panel

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 01, 02

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §3 (lines 54–70), §8 (lines 233–238), §8.1 (lines 239–265), §8.3.1 (lines 280–289); PRD §11 scenarios 13 (line 438); [technical design](../../dsh-learn/technical-design.md) §4 (lines 86–113), §8 (lines 310–317); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ERROR, REQ-STATUS, C-01, C-02, C-05, C-08, C-10

**Owns:** PRD §3, §8, §8.1, §8.3.1; scenarios 13; screens LIB-LIST, LIB-LOAD, LIB-ERROR, REQ-STATUS, C-01, C-02, C-05, C-08, C-10

**Shares:** TD §4, §8

**Tickets:** about 5–6.

## Context

The placeholder Better Sidebar tab does not expose a library. PRD §8.1 puts learning in the right panel and course management in the learner's independently selected DSH chat.

## Goal

Let the learner find courses from the active profile in All, In progress and Completed, regardless of workspace.

## Scope

- Read the profile-scoped course library via the plugin Host. Render list filters, empty and loading states and initial-load errors; represent the request-status-unavailable overlay separately from a course retrieval error. Changing course keeps the current chat; changing chat keeps the selected course. The panel neither embeds chat nor offers create, install, onboarding, initialization, diagnostic, Ask about step or Change course controls. It sends neither teacher questions nor course-change requests. This does not exclude the explicit [Quote to draft action](41-quote-step.md).
- Reuse the shared Button, overlay, pilot and tabs treatments from C-01, C-02, C-05, C-08 and C-10 for the indexed library states. Anchors: S1 `56dfeee2-bda7-806c-8008-f105dc76d30c`; request status unavailable at viewport480 `bb65c48f-7d07-8089-8008-f32c355de100`.
- Open questions from [the screen map](../screens.md#screens-without-a-prd-requirement): Does the library page at all, and if so what triggers paging and what stays available on next-page failure? `requested page2` at 480 px is `f66d7d1d-7e5f-802a-8008-f30aa501678a`. What host presentation, if any, uses the 1440 px designs? Do not infer fixed page sizes or breakpoints from fixtures. Which stored course state classifies an entry in In progress or Completed before formal score-based passing is available?

## Dependencies

- Blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies the public tab and Host/client boundary; [Decide how course content and learning state are stored](02-course-storage-design.md) supplies course identities, state and profile storage.
- Baseline: the existing Better Sidebar skeleton; real course creation is not required for seeded library fixtures.
- Related: [Get help from the AI teacher in the chat](20-teacher-help.md) owns the saved main course conversation, not panel selection.

## Acceptance Criteria

- [ ] On the stand a stored course appears in All and in the applicable agreed status list, with no courses from a different profile.
- [ ] Empty, loading, first-load failure and request-status-unavailable render distinctly; approved next-page states match the indexed designs at 300, 480 and 640 px in both themes.
- [ ] Switching courses keeps the current chat; switching chats keeps the selected course. The panel neither presents the excluded controls nor sends teacher questions or course-change requests (scenario 13).
- [ ] axe-core reports no violations in the library check.

## Testing

Use the existing public `apply(ctx)` component seam with fake Client services for filter/error transitions, keyboard focus and the excluded actions. On the disposable worker stand, seed profile data and use two courses and two chats to verify independence in both directions. Run `pnpm run check` and `pnpm run stand:browser <chrome>`; compare indexed states with available Light captures and Dark token evidence, not nonexistent full Dark captures.

## Out of Scope

Course description in [Open a course's About page](06-course-about.md); agent creation and mutations start with [Give the agent tools to read and change courses](13-agent-course-tools.md).
