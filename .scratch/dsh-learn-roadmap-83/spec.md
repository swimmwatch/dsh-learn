# Task 83: Give DSH Learn a sidebar tab icon

**Status:** ready-for-agent

**Source of scope:** [DSL-83 and its preparation](../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#preparation) at `58fb029d0423afe9be77c56177d6b5b223d3b709`, based on `bb0b42191fd10191d8ac6c5db49563fc12194e18`. This status applies to the specification; the Task remains `claimed`. Dot accepted showing A/B/C, not a final glyph.

## Problem Statement

The learner sees a generic cube instead of a recognizable DSH Learn icon, both when looking for Learn in the Better Sidebar launcher and when returning to its open tab. The owner needs to compare options in those actual locations before deciding which icon represents Learn.

## Solution

Show the same owner-approved glyph beside the existing localized name in the launcher and the open tab. Use the existing tab registration and let Better Sidebar render it at the size and in the colors of each location. The glyph identifies the learning panel; it does not open it automatically, add an action, or move any learner interaction between the panel and the conversation.

## User Stories

1. As a learner, I want to recognize DSH Learn in the right-sidebar launcher before opening its tab, so that I can find the learning panel without relying on the generic cube.
2. As a learner, I want the open tab to show the same glyph, so that I can recognize the panel after opening it.
3. As a learner using Light or Dark or a narrow or wide panel, I want the glyph and meaningful focus or state cues to remain clear, so that I can find and use Learn in my usual layout.
4. As a keyboard user, I want the same localized label, focus behavior, and open and close actions, so that the glyph does not create another control or change how I reach Learn.
5. As a learner, I want the panel and conversation to keep their existing roles, so that opening the tab still shows the learning panel without switching or sending anything in chat.
6. As the owner, I want to compare three distinct candidates at actual rendered size in both places and both base themes, so that I can decide from what learners will see.
7. As the owner, I want only the exact variant I explicitly approve after seeing the previews to reach product code, so that a recommendation or request for revisions is not mistaken for my choice.
8. As a maintainer, I want the glyph to use the installed public Better Sidebar boundary, so that Learn needs no vendor patch and behaves as before when Better Sidebar is absent.

## Implementation Decisions

- **D1 — Effective public boundary (stories 1–2, 8).** Start with the installed `0.36.0` package and its public declarations recorded in preparation. Confirm the effective Web Client version in the existing disposable stand when observing Learn; the installed package and tagged source alone do not prove which Client is loaded. On the recorded version the ordinary launcher accepts the size-callback form of `icon`, not a static node; the chip calls the same callback with its own size. If the effective version differs, read its public contract for the two locations; if it cannot support both, report the blocker instead of applying a workaround. Do not separately test Better Sidebar.
- **D2 — Separate disposable preview ticket (stories 6–7).** After establishing D1, prepare three labeled candidates separate from final product code: **A — Open book** (symmetric pages), **B — Learning route** (a rising path with three nodes), and **C — Book with bookmark** (a closed cover with a ribbon). Reuse the authorized disposable stand and public descriptor. For each candidate capture the real launcher entry and the real open-tab chip in base Light and Dark at native rendered size, with labels outside the glyph; do not resize one location's glyph to simulate the other. Present all four views per option together. The preview ticket produces review material only, not a product glyph.
- **D3 — Explicit owner approval (story 7).** After the owner sees all previews, record the dated response naming the exact variant and link it to that variant's images for both locations and themes. No final glyph implementation before that record. A recommendation, starting the Task, silence, or a request for revisions is not approval; present a revised option in the same four views before accepting it as a choice.
- **D4 — Final glyph in the existing registration (stories 1–5, 8).** After D3, apply only the approved glyph with a size-aware `icon` callback on the ordinary public `registerTab` descriptor. Reuse the supplied size and inherited semantic color. Keep `dsh-learn:panel`, `single: true`, localized title and description, user-initiated entry, focus and open/close behavior, and the panel body unchanged. Keep narrow/wide layout, transitions and NAV-46 loading unchanged. Do not add a focus target, a setting, learner state, storage, a migration, or a change to an operation or stream. When Better Sidebar is absent, leave behavior unchanged.

## Testing Decisions

- **T1 — Learn's registration seam.** Reuse the [existing mounted-client capture](../../tests/client/mounted-panel.ts#L239-L267) through `apply(ctx)`. Assert the descriptor Learn hands to `registerTab`: the existing tab identity, localized labels and single-tab contract, and the approved glyph delivered by a callback that can render at the requested size. Test Learn's contribution, not how Better Sidebar renders its other tabs.
- **T2 — Preview and approval evidence.** Reuse the same disposable stand and real locations for D1–D3. Record the effective Client version, the actual-size views and the owner's exact choice. The installed package version was already read in preparation; do not repeat package inspection as a separate check. Neither a Penpot board nor a standalone lookalike is evidence of the two rendered locations.
- **T3 — Installed Learn result.** With the final candidate built and loaded on the disposable stand, observe the same approved glyph replacing the cube in both locations, with unchanged label, focus and open/close behavior. Review base Light and Dark and `dsh-claude-style` Light/Dark in narrow and wide use; require at least 3:1 contrast for the identifying glyph and meaningful focus or visible state. Compare with the owner's approved images under [design acceptance](../../docs/agents/design-acceptance.md#what-has-to-match); do not retest unrelated screens or vendor internals. No new seam is agreed for this Task.

## Acceptance Mapping

The product scenario in scope is [PRD §11, scenario 13](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части), line 445, **only the Better Sidebar entry into the existing learning panel**. [PRD §8.1](../dsh-learn/prd.md#81-библиотека-и-беседа), lines 251, 255 and 269, separates the panel from the conversation and defines the two-location icon and selection requirement. §11 scenarios 1–12 and 14–30 are outside DSL-83; their behavior does not change.

| Source or requirement | Host state | Stories and decisions | Evidence |
| --- | --- | --- | --- |
| §11 scenario 13: entry to the existing learning panel; chat remains separate | **Better Sidebar launcher — DSH Learn entry, tab not open** → **Better Sidebar open tab — DSH Learn chip, tab open** | 1–5, 8; D1, D4 | T1, T3 |
| §8.1 and DSL-83 launcher surface | **Better Sidebar launcher — DSH Learn entry, tab not open** (Light, Dark) | 1, 3–4, 6–8; D1–D4 | T1–T3 |
| §8.1 and DSL-83 open-tab surface | **Better Sidebar open tab — DSH Learn chip, tab open** (Light, Dark) | 2–4, 6–8; D1–D4 | T1–T3 |
| DSL-83 owner approval before final code | Both named native states in base Light and Dark for each of A/B/C | 6–7; D2, D3 | T2 |

The [roadmap row](../dsh-learn-roadmap/map.md#tasks), line 81, names these two surfaces. DSL-83 has no Penpot board or [product screen group](../dsh-learn-roadmap/screens.md#screen-groups); the state names above identify the native host locations, not new product screen IDs.

## Out of Scope

- Package or market manifest icon, file icons, default course icon, and course-card cover art.
- Changes to the learning screens, Penpot, or the owner's installed profile. Tasks 79–82 own panel loading and composition, 84–85 own motion and transitions, and 86 owns all-screen theme acceptance.
- Vendor changes, private imports, host DOM or stylesheet overrides, and a new preview or test seam.

## Further Notes

- The exact glyph is still open; the owner decides after the preview ticket. Spec approval and ticket planning do not pass D3.
- The DSL-83 stand remains the only authorized stand (`43184`). Preparation recorded a native stop refusal because process ownership could not be verified. Do not bypass it, change ownership records, reset the stand, or start a new instance while the refusal remains unresolved. Resolve it only by a supported own-stand method before a fresh start. This specification neither resolves nor re-tests the refusal.
