# 83: Give DSH Learn a sidebar tab icon

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 64, 71

**Issue:** #141

**Status:** resolved

**Sources:** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [panel platform](../map.md#panel-platform), [DESIGN.md](../../../DESIGN.md), [design acceptance](../../../docs/agents/design-acceptance.md); Better Sidebar `0.36.0` [launcher registration](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/index.ts#L646-L671) and [open-tab chip](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/tab-adapter.tsx#L711-L756)

**Designs:** Better Sidebar launcher and open-tab glyph: use the actual-size light/dark images approved by the owner; no Penpot board or new screen group.

**Owns:**

**Shares:** PRD §8.1

**Tickets:** about 3.

## Context

The owner asked: «Давай сделаем подходящую иконку. Посмотри, как это устроено в плагине Better Sidebar и что для этого нужно. При реализации подготовь несколько вариантов и согласуй их со мной» ([#100, C01, with the default cube capture](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122031459)). [C06](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120186) identifies the descriptor and asks for both locations and themes. The existing [Learn registration](../../../packages/learn/src/client/index.ts#L25-L41) passes the tab ID, localized title and description, `single`, and a component but no `icon`. In Better Sidebar `0.36.0` the [launcher guide](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/index.ts#L646-L671) and [open-tab chip](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/tab-adapter.tsx#L711-L756) use the same `TabDescriptor.icon` for an ordinary page tab. That is tagged source evidence, not proof of what version the later run will load.

## Goal

The learner can recognise DSH Learn by the same approved glyph before opening it from the Better Sidebar launcher and after opening its tab.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — verify the effective runtime.** Identify the installed Better Sidebar version actually loaded by the authorized disposable stand and confirm that version's public descriptor and its mapping to both surfaces. If it differs from `0.36.0`, verify rather than assuming compatibility; if it cannot support both locations by public contract, stop and report that blocker instead of applying a vendor workaround.
- **Ticket 2 — show options and wait.** Prepare multiple distinct glyphs, for example an open book, a learning route or a book with bookmark. Show every option at actual rendered size in both the launcher and the open tab, in Light and Dark, using previews separate from final product code. Label the variants, send the images to the owner, and wait for explicit approval of the exact glyph. Choosing the Task or requesting a different option is not approval; do not code the final glyph until it is approved.
- **Ticket 3 — apply the approved glyph.** Provide that one glyph through `icon` on the existing ordinary public `registerTab` descriptor. Keep existing labels, `dsh-learn:panel`, `single`, entry behavior and body unchanged. Reuse the host's available sizing and semantic color; no manifest icon swap, vendor patch, internal import or Better Sidebar DOM/stylesheet override.

## Business logic

The learner still opens the tab expressly from Better Sidebar in a conversation. The glyph is a visual identifier, not an action, a replacement for the localized name, or a new course type. Before selection, this is a design decision for the owner; only an explicit response naming the exact variant permits the final code. Existing behavior when Better Sidebar is absent does not change. Stepik supplies no rule for this host-only integration.

## Data

The approved static glyph is part of the existing client descriptor. The approval record identifies the exact option and both rendered preview locations. There is no new learner state, setting, storage or migration.

## Contract

No DSH Learn operation, stream or data shape changes. There is one public Better Sidebar descriptor; only its optional `icon` changes. Verify against the effective installed version before implementing the integration, and do not infer the glyph from the package manifest or from a file-icon path.

## Dependencies

- [64: Accept milestone 1: open and read a course](64-accept-reading.md) provides the accepted icon request.
- [71: Refactor the project after milestone 1](71-refactor-milestone-1.md) provides the accepted refactored starting point for the second milestone.
- Independent of 79–82. The owner approves the glyph during this Task; their approval gates final code, not preparation of options.

## Acceptance Criteria

- [x] Record the effective installed Better Sidebar version and evidence that its ordinary public `TabDescriptor.icon` is the appropriate contract for both locations; `0.36.0` tagged sources alone are not runtime evidence.
- [x] Before final glyph code, the owner saw each actual-size option in both locations in Light and Dark and explicitly approved the exact variant; the record links the images and response.
- [ ] With the candidate installed and loaded on the disposable stand, the approved glyph replaces the cube in the launcher and on the open tab, remains clear in both themes and retains the existing title, focus behavior, open/close behavior and tab identity. No change to the package manifest icon or Better Sidebar itself.

**Limited acceptance:** on 2026-12-28 at 13:07:35 MSK (10:07:35 UTC) the owner chose «Да, принять и перенести замечания». The decision accepts the Learn open-book icon A on the [observed installed evidence](../../dsh-learn-roadmap-83/issues/03-approved-tab-glyph.md#installed-evidence), not the unchecked full design criterion. The four unobserved narrow launcher cells and the measured focus/accessibility findings are handed to [Task 86](86-panel-theme-acceptance.md#task-83-native-sidebar-handoff). No cause has been attributed to Learn or Better Sidebar.

## Testing

Check Learn's descriptor with a component or registration test and verify both host surfaces and actual rendered sizes with the built artifact on the [disposable stand](../../../docs/TEST-STAND.md). Review base Light and Dark and `dsh-claude-style` Light/Dark, including narrow and wide panel use. The owner-approved samples govern the glyph's look and states; preserve panel composition and width-dependent layout, with no change to transitions or NAV-46 loading. Essential focus, visible state and the identifying glyph keep at least 3:1 contrast. Apply [design acceptance](../../../docs/agents/design-acceptance.md) to these approval samples and the actual host, not to an unrelated screen board.

## Out of Scope

Course-card cover art, default course icon, package or market icon, any edit to learning screens or Penpot, and changes to Better Sidebar or the owner's installed profile.

## Preparation

### Facts from the project

- [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), lines 251, 255 and 269: the conversation and the learning panel stay separate. DSH Learn needs one identifying glyph in two places: the right-sidebar launcher and the open tab. The owner chooses it after seeing both places in Light and Dark. This is host chrome, not a lesson or library screen and not a new action.
- [Learn's registration](../../../packages/learn/src/client/index.ts#L10-L14) and its [descriptor](../../../packages/learn/src/client/index.ts#L33-L41) already supply `dsh-learn:panel`, localized title and description, `single: true` and the existing component, but no icon. [The narrow local type](../../../packages/learn/src/client/host-types.ts#L34-L44) likewise has no `icon` yet. The [platform rules](../map.md#panel-platform), lines 43–56, keep opening user-initiated and leave the no-Better-Sidebar case unchanged.
- `pnpm run stand start --port 43184` exited 0 and reported `HTTP 401`. The started stand's installed `dsh-better-sidebar/package.json`, lines 2–4, reports `0.36.0` (read once); its exported `lib/types/client/service.d.ts`, lines 189–215 and 958, declares `TabDescriptor.icon` and `registerTab`. This is the installed package on a healthy start, not a browser observation of either glyph surface. Confirm the effective Client version and the two real surfaces when collecting the previews; do not treat the stand pin or the Git tag alone as a live Client readback.
- In the matching tag, the [public descriptor](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/service.ts#L239-L266) allows a node or a size callback, but the [native launcher adapter](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/index.ts#L220-L233) forwards **only the callback** from the [ordinary page guide](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/index.ts#L646-L671), using the host's size with a 16 px fallback. The [open-tab chip](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/tab-adapter.tsx#L745-L756) calls the same callback with its own [16 px size](https://github.com/omdsh-dev/DSH-better-sidebar/blob/v0.36.0/src/client/native/tab-adapter.tsx#L45). The file-icon path is for editor tabs, not Learn.
- The [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) and [screen index](../screens.md#screen-groups) contain no board or screen group for this host glyph. The native launcher and chip already provide both surfaces; no missing SDK control or custom screen component is needed. There are no parts of a DSL-83 board to defer. [Roadmap ownership](../map.md#tasks), lines 77–84: 79–82 own panel loading and composition, 84–85 own motion and transitions, and 86 owns all-screen theme acceptance. [DESIGN.md](../../../DESIGN.md#responsive-behavior), lines 377–390, and [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match), lines 13–19, govern theme roles and meaningful contrast; the owner-approved preview images are the design reference for this Task alone.

### Decided by Dot

- Use one size-aware `icon` callback on the existing ordinary descriptor for both surfaces. Use the supplied size and inherited semantic color; keep the localized labels, id, `single`, focus, opening and closing, and panel body unchanged. No manifest icon, file icon, vendor patch, private import, or host DOM or stylesheet override. If the effective Client version differs, read its public contract before proceeding; if it cannot support both surfaces, report the blocker.
- Prepare three labeled candidates later, in a disposable preview separate from final product code: **A — Open book** (symmetric pages), **B — Learning route** (a rising path with three nodes), **C — Book with bookmark** (a closed cover with a ribbon). A is the starting recommendation, not a selection. Capture each at its actual rendered size, without resizing the glyph, in the real launcher and open tab in base Light and Dark. Keep the labels outside the glyph preview. Final verification also covers the agreed Claude Style Light/Dark and narrow/wide use; keep at least 3:1 contrast for the identifying glyph and meaningful focus or states.
- Follow [What to test](../../../AGENTS.md#what-to-test): later check the descriptor Learn hands to `registerTab` using the [existing capture seam](../../../tests/client/mounted-panel.ts#L239-L267) and observe Learn's result in the two real surfaces. Do not separately prove vendor behavior. No domain term, durable interface or architectural decision changes, so no Glossary or ADR edit is needed.

### Owner answers

- 2026-12-27 — The [accepted correction](64-accept-reading.md#owner-answers), line 94, and this step authorize preparation without Penpot. Show the real previews first, then ask for one explicit choice of the exact variant. Record the choice and the matching images before final glyph code. No variant is approved yet; no separate owner decision is needed before the previews.

## Comments

- 2026-12-27 — Claimed DSL-83 on `task-dsh-learn-roadmap-83` from `bb0b42191fd10191d8ac6c5db49563fc12194e18`. Reserved disposable stand port `43184`; no stand started. Ordinary model `openai-codex/gpt-6.2-sol`, effort `high` (confirmed).
- 2026-12-27 — Recorded preparation only. The disposable stand started on `43184` for the installed version read. `pnpm run stand stop` exited 1: `stand process ownership could not be verified; refusing to stop`. The port still listened after the refusal; no bypass or reset was attempted. Use the existing stand only within DSL-83 and resolve the native stop refusal before a fresh start. No previews, code, tests, spec or tickets were added.
- 2026-12-28 — Waiting for the owner: choose the exact glyph A, B or C after reviewing the twelve actual-size previews delivered in [ticket 02](../../dsh-learn-roadmap-83/issues/02-preview-glyph-options.md#comments). 2/3 tickets resolved; the original Learn package and ready UI were restored on the disposable stand. No final glyph implementation before the [approval gate](../../dsh-learn-roadmap-83/map.md#g1-explicit-owner-approval).
- 2026-12-28 — Resumed. After seeing all twelve previews, the owner confirmed «A — открытая книга» at 08:10:33 UTC. [G1](../../dsh-learn-roadmap-83/map.md#g1-explicit-owner-approval) records both replies and the four original A views. Ticket 03 may proceed source-only; the separate installed product and design check remains pending.
- 2026-12-28 — Resolved on the Task branch for [PR #154](https://github.com/swimmwatch/dsh-learn/pull/154), not merged. The owner's [limited acceptance](#acceptance-criteria) applies to A only. Independent Standards/Spec reviews were cleared on the unchanged executable diff; the independent installed design reviewer confirmed the [measured evidence and residuals](../../dsh-learn-roadmap-83/issues/03-approved-tab-glyph.md#installed-evidence), carried forward to [Task 86](86-panel-theme-acceptance.md#task-83-native-sidebar-handoff). Linux pre-PR checks: `pnpm run check` and `pnpm run check:package` exit 0; 2,282 node/Client tests passed, 3 skipped, 135 offline stand tests passed. macOS and Windows: not run. The restored baseline All Courses UI check exited 0 after exact package/DB restoration and theme removal. At 640 CSS px the learner can find the book to the left of Learn in the launcher and on the opened tab. Dot owns the serialized merge and any later lasting-stand update.
