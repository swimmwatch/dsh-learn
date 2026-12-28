# 02: Show actual-size glyph options

**What to build:** Give the owner a comparable set of actual-size previews of A — Open book, B — Learning route, and C — Book with bookmark in the native launcher and open tab. This ticket delivers the previews, not the owner's decision or a final product glyph.

**Blocked by:** [01 — Verify Learn's effective tab boundary](01-effective-tab-boundary.md). Safe preview loading is also subject to the [stand safety prerequisite](../map.md#groups-and-blocking-edges). Owner approval is **not** a blocker for making and delivering these previews.

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D1–D3, T2 and state mapping](../spec.md#L26-L50), [Task scope and criteria](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#L29-L58), [candidate descriptions](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#L78-L86), and 01's recorded Client and descriptor evidence.
- [Learn's existing ordinary registration](../../../packages/learn/src/client/index.ts#L21-L41), [local descriptor type](../../../packages/learn/src/client/host-types.ts#L34-L49), and the [existing disposable browser runner](../../../scripts/stand-browser.ts#L21-L45) and [native Learn opening flow](../../../tests/e2e/stand.spec.ts#L216-L223). Use the same public Learn descriptor and the existing authorized browser seam. Its ordinary panel-only screenshots are not the required two-location evidence; capture the actual entry and actual chip within that seam, not a lookalike or alternate driver.
- [Owned stand and installed-artifact checks](../../../docs/TEST-STAND.md#L5-L18), [safe candidate load](../../../docs/TEST-STAND.md#L34-L41), and [What to test](../../../AGENTS.md#L68-L76). If the owned stand cannot load a preview safely through the supported route, stop this work and report the exact blocker to Dot. No new runner, fixture, model, diagnostic path, vendor edit, or production switch.

## Screen and state references

- Screen/group ID and board path: not applicable (host chrome; no Penpot board).
- [Native states](../spec.md#L43-L50): **Better Sidebar launcher — DSH Learn entry, tab not open** and **Better Sidebar open tab — DSH Learn chip, tab open**, each in base Light and Dark for each variant. Keep the existing localized label visible, use the host's actual rendered size in each state, and put the option name outside the glyph. The 12 views are the evidence, not a product screen group.

## Expected changes

- Tracked change in this slice: this ticket's Comments recording the delivered preview set and its evidence. Put the preview index in `.local/task-runs/dsh-learn-roadmap-83/preview-index.md` and the images in fresh `.local/stand/evidence/playwright-*` output directories of the existing runner.
- Preview-only candidate builds may temporarily use `packages/learn/src/client/index.ts` and `packages/learn/src/client/host-types.ts` in the Task's own disposable build context. Any temporary capture belongs to the existing `tests/e2e/stand.spec.ts` scenario, without a new runner or persistent test mode. Leave none of those preview edits in the Task's published code. If built Learn supplies the wrong glyph, correct only the temporary Learn registration or candidate, not the host.
- Estimate: 10–16 KB of document inputs, up to 4 code references, 15–40 changed tracker lines in one tracked file and up to ~120 temporary lines across the existing three preview/capture files. Images and transient artifacts are not tracked.

## Acceptance criteria

- [ ] Produce three distinct labeled options: A — symmetric open pages; B — a rising route with three nodes; C — a closed cover with a ribbon. Use the authorized existing stand and its actual public ordinary Learn tab boundary from 01.
- [ ] Deliver 12 views: all three options × both real locations × base Light and Dark. Capture the glyph at its native rendered size in each location, without rescaling to mimic the other, and retain the current Learn label.
- [ ] Record the preview references and delivery in this ticket. Keep all previews separate from final product code and publish no final glyph or selector for choosing one.
- [ ] Hand off to [G1](../map.md#g1-explicit-owner-approval) only after delivering the complete set. Do not record a recommendation, a request to revise, or a missing response as approval; no variant is selected by this ticket.

## Comments

- 2026-12-28 — 01 resolved at `0bf1224ad2027d6d154e7aabe5c3c3155a3a07b6`. Prepared three isolated SVG source drafts (`A-open-book.svg`, `B-learning-route.svg`, `C-bookmark.svg`) and the native capture matrix in `.local/task-runs/dsh-learn-roadmap-83/preview-index.md`. The index links the actual launcher and selected-tab baselines from 01. No candidate is installed, selected, or approved; all twelve native Light/Dark views are still pending. The [documented disposable load path](../../../README.md#L82-L86) installs the Learn archive as part of `stand start`. The existing `43184` stand's ownership stop refusal remains and a restart is not authorized. Keep native capture blocked until Dot confirms a supported preview-only load on that owned stand; no live artifact edits, substitute stand, vendor changes, or final glyph code.
- 2026-12-28 — Dot conditionally authorized ordinary stop and restart of this disposable stand only. A single metadata-only check at that boundary found a live process outside the launcher's Linux session whose process status includes the stand UID, but whose `/proc/<pid>/environ` metadata is UID 0, mode `0400`, unreadable to the stand operator. No environment contents were read. The [mandatory native scan](../../../scripts/stand.ts#L800-L843) cannot classify that process, and [termination](../../../scripts/stand.ts#L854-L866) requires the scan before sending a stop request. The earlier refusal therefore still applies: no `stop` or `start` invoked, and no signals, ownership changes, reset, candidate installation or other stand. All 12 views remain pending, as do G1 and 03. The narrow supported next step is to wait for the unrelated process to end normally, then recheck the stop prerequisite before a single native stop. The three drafts and baseline captures remain available in the private preview index. Shared `signIn` and the DSL-88 work were not changed.
