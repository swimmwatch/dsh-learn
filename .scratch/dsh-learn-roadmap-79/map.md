# Task 79 implementation map

**Plan:** Dot directly accepted [specification](spec.md) `7c031c97525419aa3df8100484bc014b66dbc9ba`. [DSL-79 / #137](../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md) stays `claimed`. Planning base: `d7f0ba459c21e9a9139f102109ed08d15b2f730f`; fetch `main` again before the first code edit and integrate advances normally. Preserve DSL-83's book glyph and the shared workflow. Do not start implementation before Dot reads this map and tickets.

## Groups and blocking edges

| Group | Ticket | Direct blocker | Owned outcome | Expected size |
| --- | --- | --- | --- | --- |
| 1 | [01 — Seed the shared Russian reading fixture](issues/01-russian-reading-fixture.md) | None within DSL-79 | **Resolved** — guarded sample variant, verified ordinary readback and separate test-only visual map; no panel changes. | 5–6 files; about 300 changed lines plus the full fixture text. |
| 2 | [02 — Keep the shared frame and navigation anchor stable](issues/02-shared-frame-and-anchors.md) | 01 resolved | **Resolved** — shared frame and copy-local scroll/focus restoration on navigation. | 5–6 files, about 300 lines. |
| 3 | [03 — Present one delayed read region for library and About](issues/03-library-about-read-regions.md) | 02 resolved | **Resolved** — one reusable delay/skeleton; retained list and immediate known About facts. | 5–6 files, about 300 lines. |
| 4 | [04 — Keep confirmed material and address step retry](issues/04-program-step-read-regions.md) | 03 resolved | **Resolved** — program/material reuse the presenter; same-step rereads, verified new targets and outline failures stay distinct. | 5–6 files, about 300 lines. |
| 5 | [05 — Apply shared semantic roles and control states](issues/05-semantic-roles-and-controls.md) | 04 resolved | **Resolved** — shared native semantic roles, solid muted tracks and distinct Learn control states. | 5–6 files, about 250 lines. |
| 6 | [06 — Exercise actual panel transitions on the disposable stand](issues/06-browser-transition-regression.md) | 05 resolved; verify the [browser read seam](#browser-read-seam) at product check | **Implementation resolved** — reviewed Playwright scenario in the existing driver. Live evidence is pending. | 3–4 test files, about 250 lines. |

**6/6 implementation tickets resolved; corrected scoped Playwright passed on 43182.** The fixture came before panel code. 02–05 shared panel, window or style owners and ran in order. Within a group, disjoint work ran in parallel where useful; the coordinator alone integrated shared code. The optional Claude cells, additional candidate pairs, and the final design gate remain open under [WORKFLOW](../../WORKFLOW.md#route-larger-task).

**G1 complete.** [The receipt](issues/01-russian-reading-fixture.md#g1-completion-receipt) distinguishes native content/paging and zero metrics from the shared synthetic appearance map, and records the explicit stand-only selection without changes to the legacy launch. 06 alone wires the Playwright overlay. The ten Penpot comparisons are still open for final design acceptance.

**G2 complete.** [The receipt](issues/02-shared-frame-and-anchors.md#g2-completion-receipt) records the shared geometry, copy-local return, focus races, the two review axes and the green integrated checks. Styles and mounted tests were implemented concurrently in disjoint files. No 03 code was started during G2; actual geometry and pointer evidence remain for 06.

**G3 complete.** [The receipt](issues/03-library-about-read-regions.md#g3-completion-receipt) records the retained origin, one request-owned announcement, 180 ms regional wait, immediate About facts and green integrated gates. 04 starts after this group and consumes the shared presenter. No 04 behavior was written in G3; live evidence and the ten deferred wide boards stay open.

**G4 complete.** [The receipt](issues/04-program-step-read-regions.md#g4-completion-receipt) records confirmed structure/material retention, exact retry and removed/diagnostic outcomes, copy-visible indicator ownership and the green integrated gates. Parallel writes were disjoint production and tests. No 05 code was started; actual visual evidence stays at 06 and final acceptance.

**G5 complete.** [The receipt](issues/05-semantic-roles-and-controls.md#g5-completion-receipt) records the source palette, state/contrast fixes, separate style and contrast-helper work and green integrated gates. Actual theme/contrast/geometry and ten wide board comparisons remained open at the end of G5.

**G6 implementation complete; live and design gates remain open.** [The source receipt](issues/06-browser-transition-regression.md#g6-completion-receipt--implementation-only) records the reviewed scenario and offline gate. After the first browser failure, the [corrected run](issues/06-browser-transition-regression.md#corrected-product-run-on-the-same-disposable-instance) proved ownership and archive continuity and progressed through the native held read and refused step. It stopped on an incomplete axe contrast result before exact Retry and the appearance matrix. Ten exact 1440 px originals and their comparisons are still missing.

**Scoped product scenario passed.** [The live receipt](issues/06-browser-transition-regression.md#product-scenario-passed-design-acceptance-still-open) records the specific refusal contrast proof, exact Retry, one confirmed fixture change, separate synthetic evidence and actual Base Light/Dark coverage. Do not replay the changed fixture. Seven further exact-original comparisons are viewport-only; no complete design pass and no waived 1440 states.

## Evidence paths and board ownership

Use the Task worktree's `.local/task-runs/dsh-learn-roadmap-79/design/board-index.tsv` (exact ID/name/width) and `png-artifacts.tsv` (91 saved files: 88 boards, three sheets). An indexed, viewed row resolves to `.local/task-runs/dsh-learn-roadmap-79/design/<board ID>.png` in that worktree; from any ticket worktree use the owning path, not a second fixture, an archive or a lookalike. Each ticket pins representative IDs and selects all other inputs by named group/state, not an all-file export. Preserve the verified artifacts. Do not put binaries or unredacted diagnostics in Git.

Owner approved delaying only the [ten exact 1440 px boards](spec.md#deferred-design-evidence); none is counted as inspected until the actual board and its original are in the registry. The fresh design reviewer must compare those states on the candidate as well as the earlier states, with the same Russian fixture and ordinary design-acceptance evidence. If a board still cannot be obtained, its acceptance stays blocked; implementation does not wait for it now.

## Browser read seam

Confirmed in [the current browser scenario](../../tests/e2e/stand.spec.ts#L637-L709): Learn unaries are exact same-origin `POST /api/dsh-learn/<operation>`, success carries `{ result: { ok: true, value } }`, and the scenario can observe its native request/response. The existing [fixture change command](../../tests/e2e/library-fixture-change.ts#L42-L71) publishes an owned change; it cannot delay or refuse an arbitrary read. Existing mounted [component substitutes](../../tests/client/mounted-panel.ts#L24-L144) can already hold, reorder and reject replies.

For 06, use [Playwright page-local routing](https://playwright.dev/docs/network#modify-responses) in the existing disposable browser test, not a new product or stand API. The installed 1.66.1 declarations expose `Page.route`/`unroute`, `Route.fetch`/`fulfill`. Confirm that the owned page actually intercepts the intended read once before recording evidence. Match only the owned loopback origin, exact unary operation, method and targeted fixture request. Hold delivery of the actual native success until the test releases it; inject the documented typed `dsh-learn/storage-unavailable` refusal only at that browser boundary when the scenario needs failure, preserving the deployed envelope and verifying the panel reacts. A released later reply is a genuine observable UI timing case, not a claim that the backend failed. Separate successful normal reads, short/long and a failure/retry in one representative path; put broader reorder cases at the existing component seam. No stream mutation, network-wide interception, sleep-driven race, proxy service, host/SDK instrumentation, or production fault hook. Release holds and remove only the owned handler on teardown; no URL/header/body in public output. If the deployed path cannot be captured safely in that page, stop 06 and take any new seam to the owner; do not skip the live evidence or block group 01 on it.

## Not in this Task

- 80: pager move and its owner gate, search and card composition; 81: About/program composition; 82: lesson/outline styling and image reservation; 83: approved native glyph; 84/85: native and page transitions; 86: stage-wide theme acceptance. Preserve their edges, not their unfinished work.
- Marks, scoring, attempt/quote flows, durable place, course/step contract, storage, host registration, vendor tests, Penpot edits and the owner's profiles or stands.
- The independent exporter diagnosis is not a ticket. In the native Viewer interval a different or uncorrelated export can succeed; do not infer a blocked exporter or claim that response belongs to a missing board. At final comparison use a retained asset URI only if it came from this Task's own authorized export response and its board is correlated. Do not guess asset IDs or record secrets or URLs; another export is not part of this planning step.
