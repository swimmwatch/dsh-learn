# 96: Accept milestone 5 UI across DSH themes

**Stage:** Milestone 5: cross-theme design acceptance

**Blocked by:** 31, 32, 33, 38, 39, 40, 50, 53, 55, 57

**Issue:** #182

**Status:** needs-triage

**Sources:** [milestone order](../map.md#order-of-work), [screen map](../screens.md), [interfaces without full boards](../screens.md#requirements-with-an-interface-and-no-screen), [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review).

**Designs:** CODE, CODE-RUN, CODE-UNAVAILABLE, C-12, C-15; only the affected subtitle, transcript and source states in VIDEO-STEP, TEXT-STEP and C-07.

**Owns:**

**Shares:** screens CODE, CODE-RUN, CODE-UNAVAILABLE, C-12, C-15, VIDEO-STEP, TEXT-STEP, C-07

**Tickets:** about 4.

## Context

The owner's 29 December 2026 scope rule limits review to the milestone's UI delta. This milestone adds code submission and trials, large-material learner flows, and new media display states.

## Goal

Learners can operate the new code and media controls and distinguish real failures, a disabled option, and unavailable material across the agreed themes.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Apply the [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review) to the following changes only.

| Source Tasks | Screen or interface delta |
| --- | --- |
| [32](32-run-submit-code.md), [57](57-trial-run.md), [33](33-runner-unavailable-limits.md) | CODE, CODE-RUN, CODE-UNAVAILABLE and C-12: the editor, keyboard, reset, score condition, Submit versus Run, attempt-limit state, own input/output, pending, result, failure, resource limits and retry. A trial requires an eligible profile and exercise. Keep code/draft visible in unavailable cases and distinguish practice switched off from defects. The checks do not open the execution gate or enable an unavailable capability. |
| [50](50-slides-illustrations.md) | C-15: slides and illustration preview/open, slide navigation, close and focus return, loading, local retry, and unavailable versus interrupted display. Keep the text alternative/source when an illustration cannot be shown. No full board for these additions. Exercise the live illustration only when the existing isolation gate allows it; otherwise verify the fallback and retain usable slides. |
| [53](53-local-recordings.md), [40](40-source-versions.md) | VIDEO-STEP: embedded text subtitles and the state without a track; recognised speech shown as a transcript, never subtitles, through the existing transcript control, absent/error and retry states. TEXT-STEP/C-07: the changed source version and unavailable source after erasure, without changing the existing source-view design. Do not review speech recognition or source-refresh dialogs as panel UI. |

## Business logic

Learners see the approved capabilities and the precise reason when one is unavailable. The themed presentation preserves the separation of trial, attempt and stored result, and of source/media fallback from a failure of the lesson.

## Data

No new store or migration. Use safe code and media fixtures and record the enabled capabilities, expected states and exact reviewed versions.

## Contract

No API or mode changes. The execution, resource, source and media isolation gates stay with their owning Tasks.

## Dependencies

The six UI contributors listed in Scope supply the delta. [31](31-execution-build-consent.md), [38](38-books-large-files.md), [39](39-unread-parts.md) and [55](55-cloud-processing.md) complete the milestone baseline without adding panel designs. Wait for all ten Tasks; do not extend the theme matrix to their chat-only and processing paths.

## Acceptance Criteria

- [ ] The affected code, media and source states pass Base and Claude Style Light/Dark at applicable widths and the approved representative additional themes, including keyboard, contrast and actionable failure states.
- [ ] The review distinguishes enabled from withheld trial or illustration capabilities, verifies the applicable fallback and rechecks only affected earlier consumers of changed shared styles.
- [ ] Learn defects are fixed and rechecked under the design review rules; host/theme defects and unrun cases have separate, versioned evidence.

## Testing

Use the packed candidate and representative safe fixtures for editor, output, runner-unavailable, subtitles, source and media states. Reuse the source Tasks' execution/isolation evidence; this is not a second language, browser or container certification matrix.

## Out of Scope

Unchanged reader or prior exercise screens, later language profiles, engine setup or OCR/STT/cloud testing, weakening security gates, vendor patches, owner acceptance and milestone refactoring.
