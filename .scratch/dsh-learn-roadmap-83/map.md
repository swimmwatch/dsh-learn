# Task 83 implementation map

**Plan:** [Specification](spec.md) accepted by Dot at `9b4699da9fe13750a34b029113f069295f7067f1`. [DSL-83](../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md) remains `claimed`. This plan does not authorize implementation.

## Groups and blocking edges

| Group | Ticket | Direct blockers | Deliverable |
| --- | --- | --- | --- |
| 1 | [01 — Verify Learn's effective tab boundary](issues/01-effective-tab-boundary.md) | None within DSL-83 | Identify the loaded Better Sidebar Client and record the ordinary public descriptor contract for both Learn surfaces. No product changes. |
| 2 | [02 — Show actual-size glyph options](issues/02-preview-glyph-options.md) | 01 resolved | Disposable A/B/C previews in both native locations, in base Light and Dark, delivered to the owner. No final glyph. |
| 3 | [03 — Apply the approved tab glyph](issues/03-approved-tab-glyph.md) | 02 resolved **and** [G1 — explicit owner approval](#g1-explicit-owner-approval) recorded | One approved glyph on the existing descriptor and a mounted regression. The existing later product check verifies the installed result on both native surfaces. |

**Totals:** 3 tickets in 3 sequential groups; 0/3 resolved at publication. No pair of tickets is independent. G1 is an external decision, not a fourth ticket. The parent blockers [64](../dsh-learn-roadmap/issues/64-accept-reading.md) and [71](../dsh-learn-roadmap/issues/71-refactor-milestone-1.md) are resolved; 79–82 do not block this work.

**Current progress:** 3/3 tickets resolved through source implementation. [01](issues/01-effective-tab-boundary.md#comments) records the effective Better Sidebar Client and both native Learn surfaces. [02](issues/02-preview-glyph-options.md#comments) delivered all twelve native views and restored the exact baseline. [03](issues/03-approved-tab-glyph.md#installed-evidence) implemented the approved A and passed offline checks and review. On 2026-12-28 at 13:07:35 MSK (10:07:35 UTC), the owner chose «Да, принять и перенести замечания» for Learn's A, observed in 12/16 installed Base/Claude cells. Full design acceptance is not claimed. [Task 86](../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#task-83-native-sidebar-handoff) receives the unobserved narrow launcher cells and the focus and accessibility findings; its stage, order and blockers are unchanged. The original package, DB and ready UI were verified after rollback; Claude Style was removed. This decision does not authorize merge or a lasting-stand update.

**Stand safety prerequisite.** Use only DSL-83's existing authorized disposable stand on `43184`. Ticket 01 can inspect the already running stand only after confirming the supported access still reaches the owned stand. The recorded stop refusal is unresolved. Before any fresh start or candidate reload that requires a restart, resolve it with the supported own-stand method and confirm the port is free. Do not bypass the refusal, alter ownership records, reset the stand, or switch to another stand or port. If safe access or candidate loading cannot proceed with the existing method, report the exact blocker to Dot; do not add a seam.

## G1: Explicit owner approval

**State: approved — original A, symmetric open pages.** After delivery of all twelve native views, the owner replied on 2026-12-28 at 11:10:22 MSK (08:10:22 UTC) «DSL-83 — открытая книга», then at 11:10:33 MSK (08:10:33 UTC) «A — открытая книга». This is approval of the unchanged A source, not a new or revised option.

**Approved evidence:** private `.local/task-runs/dsh-learn-roadmap-83/preview-index.md`, **G1: Approved original A**. Its four original native-size PNGs are `A-launcher-light.png`, `A-open-tab-light.png`, `A-launcher-dark.png`, and `A-open-tab-dark.png`. All four 16 × 16 CSS px glyph views match the retained SHA-256 manifest. The approved `g2-drafts/A-open-book.svg` has SHA-256 `aab88bc0d9ac7108594000c90d380649c0700107d27e88cd5345273f01c436b9`.

## Coverage and design acceptance

| Scope | Native states and design reference | Owner |
| --- | --- | --- |
| [PRD §11.13](../dsh-learn/prd.md#L445), entry to the existing learning panel only | **Better Sidebar launcher — DSH Learn entry, tab not open** → **Better Sidebar open tab — DSH Learn chip, tab open**. Same localized name, user-initiated entry and unchanged body and conversation. | 01 establishes the boundary; 03 verifies it with the installed Learn candidate. |
| [PRD §8.1](../dsh-learn/prd.md#L269), one glyph in both places | The same two native states, no product screen IDs or board paths. Ticket 02 supplies 12 actual-size views; the four views selected at G1 become the design references. | 02 → G1 → 03. |
| [Design acceptance](../../docs/agents/design-acceptance.md#what-has-to-match) | Fresh reviewer compares the installed glyph to the approved views and uses both real surfaces, including keyboard focus and open/close. Scope: base and `dsh-claude-style`, Light and Dark, narrow and wide, with ≥3:1 contrast for meaningful glyph/focus/state cues. | 03 carries the result into the existing product-check/design-acceptance step. No Penpot. |

Use the existing mounted `apply(ctx)` capture for Learn's registration and the existing disposable browser seam for what Learn shows. Do not duplicate the vendor test or treat a stand package pin, screenshot mock, or offline regression as installed evidence. Keep only sanitized evidence references in tracker records; no credential, sign-in or private run data.

## Not in this Task

- 79–82: panel loading and composition. 84–85: motion and transitions. 86: all-screen theme acceptance. No unrelated screens, new state groups, Penpot work, or changes to NAV-46 loading.
- Course-card cover art, default course icon, package or market manifest icon, file icons, vendor proof or changes, and changes to course, conversation, storage or the owner's installed profile.
- A new runner, test or preview seam; stand lifecycle fixes, ownership bypasses, and a fresh stand as an alternative to the existing one. The installed design check is part of 03 and the existing product-check route, not a separate ticket.
