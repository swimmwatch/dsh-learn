# 97: Accept milestone 6 UI across DSH themes

**Stage:** Milestone 6: cross-theme design acceptance

**Blocked by:** 34, 35, 37, 41, 42, 43, 44, 51, 52, 59, 62, 70

**Issue:** #183

**Status:** needs-triage

**Sources:** [milestone order](../map.md#order-of-work), [screen map](../screens.md), [interfaces without full boards](../screens.md#requirements-with-an-interface-and-no-screen), [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review).

**Designs:** CODE, CODE-UNAVAILABLE and conditional CODE-RUN for Rust; C-12 for the new exercise variants; C-07/C-08 quote integration; unboarded import states on LIB-LIST, LIB-ABOUT, NAV-PROGRAM and the affected lesson/source blocks; native plugin detail/listing surfaces specified by Task 70.

**Owns:**

**Shares:** screens CODE, CODE-RUN, CODE-UNAVAILABLE, C-12, C-07, C-08, LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, VIDEO-STEP, C-15

**Tickets:** about 4.

## Context

The owner's 29 December 2026 scope rule limits review to the milestone's UI delta. The last product milestone extends exercises, adds installed-course states and gives Learn a quote action and visible listing materials.

## Goal

Learners can use the new exercise, quote and installed-course interfaces across the agreed themes and read the Learn-owned plugin detail content without mistaking a preview for a release.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Apply the [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review) to the following changes only.

| Source Tasks | Screen or interface delta |
| --- | --- |
| [62](62-rust-exercises.md) | CODE, CODE-UNAVAILABLE, C-12 and conditional CODE-RUN: Rust highlighting, submission and unavailable states. Verify the absent trial control by default; review the trial UI only for a proved and eligible profile/exercise. |
| [51](51-sql-exercises.md), [52](52-html-css-exercises.md) | C-12: SQL schema, editor, sample run/result table and checked submission; HTML/CSS tabs, in-step preview controls, stale/unavailable preview and result. The preview's own white content is intentional; theme its surrounding Learn UI, not learner content. No full new boards. |
| [41](41-quote-step.md) | C-07/C-08: selection and «Цитировать» menu, confirmation/refusal and the visible insertion into the current native chat draft with prior text/attachments retained. No recheck of all quoting source screens or of the host composer. |
| [43](43-import-course.md), [59](59-recipient-onboarding.md) | LIB-LIST, LIB-ABOUT and NAV-PROGRAM: the imported-course diagnostic lock, explanation, closed actions and automatic unlock. In the affected lesson block a file not passed with the course keeps its place, caption and text alternative with an explanation (TEXT-STEP/VIDEO-STEP/C-15 as applicable). A supplied source refreshes the open source view (C-07), not the missing lesson media. The diagnostic and recipient/source questions stay in chat. |
| [70](70-plugin-page-and-listing.md) | Native Plugins detail view: Learn title, description, icon and detail image at the applicable widths and locales. Follow Task 70's Light/Dark and narrow requirements; review the Learn-owned assets against representative backgrounds. Treat the Market draft and screenshots as artifacts, without publishing or testing unrelated marketplace UI. |

## Business logic

Keep the capability, quote-target and diagnostic rules of the source Tasks. Theme review proves visible distinctions and access to controls, not authorization to run an unpublished profile, send a chat message or publish a listing.

## Data

No new store or migration. Use the existing safe code, imported-course, quote and packaged detail fixtures. Evidence excludes real learner material and credentials.

## Contract

No new API. Leave execution, draft, source, course transfer and publishing contracts unchanged.

## Dependencies

The Tasks in Scope supply the interface delta. [34](34-executable-generation.md), [35](35-languages-add-remove.md), [37](37-platforms-updates.md), [42](42-export-course.md) and [44](44-coverage-review.md) complete the milestone baseline without adding independent theme surfaces. Wait for all twelve Tasks and keep platform and audit evidence under their original owners.

## Acceptance Criteria

- [ ] The affected exercise, quote and import states pass Base and Claude Style Light/Dark at applicable widths and the approved representative additional themes. Learn's detail assets are readable on the required backgrounds without a release.
- [ ] Controls, unavailable or locked states and recovery remain legible and usable; shared-style changes retest only affected prior consumers.
- [ ] Learn defects are corrected and rechecked under the design review rules. The record distinguishes vendor findings, intentionally unavailable variants and unrun cases from passes.

## Testing

Use the packed candidate with scoped keyboard, contrast, state and layout witnesses for the changed interfaces. Reuse the source Tasks' profile, platform, isolation and listing evidence. Confirm only the visible delta in inherited views.

## Out of Scope

Unchanged milestone screens, runner or platform recertification, publication, changes to host or theme plugins, owner acceptance or refactoring, and the separate documentation site and its theme acceptance in milestone 7.
