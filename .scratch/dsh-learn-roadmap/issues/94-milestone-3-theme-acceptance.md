# 94: Accept milestone 3 UI across DSH themes

**Stage:** Milestone 3: cross-theme design acceptance

**Blocked by:** 09, 10, 16, 17, 18, 20, 49

**Issue:** #180

**Status:** needs-triage

**Sources:** [milestone order](../map.md#order-of-work), [screen map](../screens.md), [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review), [DSH panel platform](../map.md#panel-platform).

**Designs:** LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, STUDIED, REQ-STATUS, VIDEO-STEP, MERMAID, C-13, C-15; CHOICE only for new formula and diagram blocks. No separate board for preparation status.

**Owns:**

**Shares:** screens LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, STUDIED, REQ-STATUS, VIDEO-STEP, MERMAID, CHOICE, C-13, C-15

**Tickets:** about 4.

## Context

On 29 December 2026 at 21:22:36 MSK the owner requested a separate final theme check for each later product milestone, limited to «какие экраны, какие интерфейсы делались в рамках этапа». The first own course now uses both the existing reading frame and new lesson and preparation states.

## Goal

Use the milestone 3 course creation and lesson UI changes across the agreed DSH themes without losing meaning, readability or interaction stability.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Apply the [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review) to the following changes only.

| Source Tasks | Screen or interface delta |
| --- | --- |
| [16](16-plan-from-sources.md), [17](17-prepare-module.md) | LIB-LIST/LIB-ABOUT and NAV-PROGRAM/TEXT-STEP: witness the first own course with unprepared modules and its transition to a published, readable module in the existing frame. The plan confirmation and Learn's preparation tool card are native chat integrations; check Learn's contribution only, not the chat shell. No new library or lesson layout. |
| [18](18-long-preparation.md) | NAV-PROGRAM and C-13: unprepared, preparing, stopped and failed module labels in the program, with old content and focus retained where applicable. No panel retry button or full-screen board for these cards. |
| [10](10-media-step.md) | VIDEO-STEP and C-15: player, captions from a separate file and the video studied control using STUDIED and REQ-STATUS. Check the new formula blocks and their fallback in video, text and exercise conditions, not the full earlier screens. Check actual controls, pause when hidden, and outline/layout at affected widths. |
| [09](09-lesson-diagrams.md) | MERMAID: inline diagram, enlargement and return, text alternative, error and local retry. Include the same block in text, below video and in an exercise condition; unchanged blocks remain out of scope. |

## Business logic

The learner sees only the approved plan, preparation and study states defined by the source Tasks. The reviewer preserves distinctions between unprepared, preparing, stopped, failed and readable modules and between media failure and lesson failure. The [contrast and state rules](../../../docs/agents/design-acceptance.md#what-has-to-match) apply to the Learn surfaces.

## Data

No new stored record or migration. Use representative safe fixtures for the source Task states and record the actual build, versions and observations.

## Contract

No operation or API changes; theme corrections do not alter confirmation, publication, progress, media or teacher behavior.

## Dependencies

The 09, 10, 16, 17 and 18 outputs in Scope supply the actual UI. [20](20-teacher-help.md) and [49](49-local-documents.md) complete the milestone baseline, but their chat/processing flows add no panel check. Do not start before all listed blockers finish.

## Acceptance Criteria

- [ ] Record the actual versions, fixture and in-scope matrix. Check the named changes in Base and Claude Style Light/Dark at applicable widths and in the approved representative additional themes.
- [ ] Preparation states, player/formula/studied interactions and diagram/error/retry states keep their meaning, contrast and focus. A shared-role correction retests only its affected prior consumers.
- [ ] Fix and recheck Learn defects under the design review rules. Record vendor findings and blocked cases separately; neither is a pass.

## Testing

Use the actual packed candidate and the shared review; choose representative fixtures for delayed preparation, a failed module, readable media and a failing diagram. Compare against the cited boards or sheets where one exists. Reuse earlier checks for behavior not changed by a correction.

## Out of Scope

Unchanged milestone 2 UI, teacher dialogue and recognition internals, future embedded-subtitle processing, vendor patches, and the separate owner acceptance and refactoring.
