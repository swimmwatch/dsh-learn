# 83: Give DSH Learn a sidebar tab icon

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 64, 71

**Issue:** #141

**Status:** claimed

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

- [ ] Record the effective installed Better Sidebar version and evidence that its ordinary public `TabDescriptor.icon` is the appropriate contract for both locations; `0.36.0` tagged sources alone are not runtime evidence.
- [ ] Before final glyph code, the owner saw each actual-size option in both locations in Light and Dark and explicitly approved the exact variant; the record links the images and response.
- [ ] With the candidate installed and loaded on the disposable stand, the approved glyph replaces the cube in the launcher and on the open tab, remains clear in both themes and retains the existing title, focus behavior, open/close behavior and tab identity. No change to the package manifest icon or Better Sidebar itself.

## Testing

Check Learn's descriptor with a component or registration test and verify both host surfaces and actual rendered sizes with the built artifact on the [disposable stand](../../../docs/TEST-STAND.md). Review base Light and Dark and `dsh-claude-style` Light/Dark, including narrow and wide panel use. The owner-approved samples govern the glyph's look and states; preserve panel composition and width-dependent layout, with no change to transitions or NAV-46 loading. Essential focus, visible state and the identifying glyph keep at least 3:1 contrast. Apply [design acceptance](../../../docs/agents/design-acceptance.md) to these approval samples and the actual host, not to an unrelated screen board.

## Out of Scope

Course-card cover art, default course icon, package or market icon, any edit to learning screens or Penpot, and changes to Better Sidebar or the owner's installed profile.

## Comments

- 2026-12-27 — Claimed DSL-83 on `task-dsh-learn-roadmap-83` from `bb0b42191fd10191d8ac6c5db49563fc12194e18`. Reserved disposable stand port `43184`; no stand started. Ordinary model `openai-codex/gpt-6.2-sol`, effort `high` (confirmed).
