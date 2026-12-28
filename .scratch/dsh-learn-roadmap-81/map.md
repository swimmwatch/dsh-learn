# DSL-81 implementation map

**Plan:** On 2026-12-28 UTC Dot accepted [the specification](spec.md#L1-L115) automatically after reading it in full at `be97f56d62b426b9636555958dc053d9b3c00972`, including its 30 PRD scenarios, eight screen groups, owned About and Program scope, existing test seams and [two exact fresh PNG debts](spec.md#L114). Planning base: `779709de9d49b71c31171606154ed9b720e22c66` (DSL-79 merged). [DSL-81, GitHub #139](../dsh-learn-roadmap/issues/81-polish-about-program.md) stays `claimed`. Complex: `openai-codex/gpt-6.2-sol`, `xhigh` (confirmed). No children, product code, export or stand work in planning.

## Groups and blocking edges

| Group | Ticket | Direct blockers | Owned outcome | Planned change |
| --- | --- | --- | --- | --- |
| G1 | [01 — Restore About summary and actions](issues/01-about-summary-and-actions.md) | None within DSL-81 | A1/A4/A5: summary, full description/topics, selected navigation and the program actions; local About read presentation and control states. | Up to 5 files, about 150–220 lines. |
| G1 | [02 — Restore program hierarchy and read states](issues/02-program-hierarchy-and-read-states.md) | None within DSL-81 | P1/P3/P4: number tiles, module and lesson rows, spacing and regional Program read states; the four addressed Program error cases in existing capture. | Up to 6 files, about 220–280 lines. |
| G2 | [03 — Restore the About and Program course rails](issues/03-about-and-program-course-rails.md) | 01 and 02 resolved | A2/A3/P2: wide rails, course identity and existing return controls; narrow About title and measured transition geometry. | Up to 6 files, about 180–260 lines. |

G1 runs 01 and 02 in parallel: the About and Program production files and their writable test files are disjoint. Both use the merged DSL-79 frame, fixture and read seams. G2's About rail/layout shares `about-page.tsx` and `about-styles.ts` with 01; its Program rail/layout shares `program-page.tsx` and `program-style.ts` with 02. It may add only its rail/return geometry check to 02's capture owner after integration. These edges serialize overlapping edits, not About and Program behavior. Do not prefactor the views or move rules into a shared file to manufacture parallelism. No edge to DSL-80 or DSL-82. Tickets are `ready-for-agent`; 0/3 resolved. Dot reads this plan and the ticket files before implementation.

## Board files and comparison scope

Board IDs and state names are in the tickets and [accepted preparation](../dsh-learn-roadmap/issues/81-polish-about-program.md#L90-L110). Read the applicable original from `.local/task-runs/dsh-learn-roadmap-81/design/<board ID>.png` relative to the owning Task worktree, including from ticket worktrees. `dsl-79-originals.tsv` and `native-and-pinned.tsv` in that directory record provenance. Keep the existing PNGs and receipts out of Git. The 24 in-scope board states and four sheets are shared inputs, not three separate full screenshot campaigns. Use one paired full-height neutral base Light comparison per owned state on the integrated candidate; 01 and 02 own the respective content, 03 assesses rail and return geometry on those same pairs. Keep the theme, input-modality, contrast and axe checks from [the spec](spec.md#L97-L103).

| Open final comparison evidence | Exact board ID | Preparation reference |
| --- | --- | --- |
| `02 Errors / Error / syllabus / load / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e895cde` | `<board ID>.rev2295.png` plus matching live identity, structure and copy; not a fresh PNG. |
| `02 Errors / Error / syllabus / load / 1440 / Full content` | `56dfeee2-bda7-806c-8008-f105dc775049` | `<board ID>.rev2295.png` plus matching live identity, structure and copy; not a fresh PNG. |

Obtain each exact fresh PNG read-only before its final comparison. Only then add its verified digest to the scoped capture inventory if needed. No historical raster, guessed digest, geometry readback, unrelated board, or candidate screenshot settles the original-PNG debt. Neither debt blocks code planning; both block final design acceptance until their verified live PNGs and matching candidate comparisons are recorded. No re-export in this step.

## Verification and handoff

- Use only the tickets' owned mounted cases and the existing scoped browser route; do not extend the fixture, read-fault control, shared frame or layout source. 01 owns About content/actions evidence, 02 owns Program rows and local retry evidence, 03 owns shared-edge and return/resize evidence for the two changed views. Reuse an existing named witness where it proves a preserved rule. Each implementer records the rule-to-test link, exact command/results and calls `ticket-self-check`; this plan runs no product tests.
- No stand start by a ticket implementer. If live evidence is needed, use the authorized coordinator's candidate/receipts, or report it pending if unavailable; never report visual or runtime acceptance from a component pass. Before the first authorized disposable start Dot checks and reserves a free unreserved port under the [allocation rule](../../docs/agents/task-runs.md#L55-L57). No port is reserved by this plan. Keep the Russian fixture's native zero results, synthetic board values and original Penpot evidence separate.
- After each group's integration, do the required review and targeted recheck, then the coordinator runs the aggregate once through [the existing check lock](../../docs/agents/task-runs.md#L69-L78) on the corrected candidate. Keep the whole-Task review and scoped running-panel design review before PR/merge. Do not rerun unrelated DSL-79 board families. Follow [the current hosted CI and merge route](../../WORKFLOW.md#L197-L202): exact resolved pushed head with fresh `main`, Linux/macOS/Windows, `package` and `commits`. No Task change to CI, check gates or the lock.

## Not in this Task

- DSL-80's library, cards, search and pager; DSL-82's strip, lesson/material, outline (including `Program 2.1/2.2` and `program21/22 / navigation`) and image reservation. DSL-79's shared frame, palette, router/window state, shared course icon, read control and opted-in fixture are used unchanged.
- Tab glyph (DSL-83), motion (84/85), all-screen theme acceptance (86), marks/progress (11), durable continuation (12), preparation (17/18), practice and scoring (21–25), quoting (41) and C-10's sample Theory/Practice content or C-11's prototype breadcrumb/step rows. No changes to Host/RPC, data, source content or chat behavior.
- Penpot edits, exporter diagnosis or a testing-only ticket. Keep the two unresolved raster receipts and the scoped live review as final gates, not implementation slices. No changes to other worktrees, GitHub cards or the lasting stand; the latter stays deferred until the next acceptance.
