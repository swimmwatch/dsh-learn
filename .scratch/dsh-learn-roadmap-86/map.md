# DSL-86 preparation: stage-2 panel theme matrix

This is the preparation plan for [DSL-86](../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md),
not the specification or a test result. Source snapshot: `origin/main` at
`5cfbfdace7f059390b94c40eb14f8c448693a7e2`; claim `4dead702b24cc8c30ca9d117d60f309509bec511`.
No product or browser checks, stand, port reservation, theme installation or code edits in this step.

## Matrix and fixture

Panel/container widths are **300, 480, 640 and 1440 CSS px**, not viewport settings or product
breakpoints. For each applicable stage-2 delta state use **Base Light, Base Dark, Claude Style Light,
Claude Style Dark**. Pair Base Light with the exact indexed board, at the same width, at full
content height without pointer or focus; capture hover and keyboard focus separately. Observe the
other three modes on the actual build, not against a fabricated Dark board. Where a board is not
defined at a width, use the existing behavior/contract and label it as such; do not invent a pair.
The 320 px case applies only to the DSL-83 launcher/tab witness below. See
[screen groups and matching rules](../dsh-learn-roadmap/screens.md#screen-groups),
[DESIGN components and widths](../../DESIGN.md#components), the [colour delta](../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#цвет-и-темы)
and [design acceptance](../../docs/agents/design-acceptance.md#milestone-theme-review).

| Lane | Changed surface and cases to observe | Indexed boards and limits |
| --- | --- | --- |
| Main: DSL-79/80 library | `LIB-LIST`, `LIB-LOAD`, `LIB-ERROR`: frame, Courses and «Моё обучение», applicable list tabs, search/empty, cards and progress deltas, pager before results, short/last page, page 2 in flight, failure/retry. Keep known results on background reads; initial/target loading uses the correct skeleton. | Use the [eight approved pager roots](../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#screen-and-state-addresses) and exact names for list pending/error in the index. Do not copy the revision 2295 pager placement over the approved revision 2350 change. |
| Main: DSL-79/81 About and program | `LIB-ABOUT`, `NAV-PROGRAM`, `NAV-LOAD`, `NAV-ERROR`, `NAV-RESTORE`: course summary and full description, prepared and unprepared module composition/metrics, About error/retry, target program pending/error, outline-only loss and retry retaining material. | Match the About, syllabus/Program and recovery rules in the index. `NAV-RESTORE` has boards at 300/480/640 only and means retrying outline loading, not resuming a saved place. |
| Main: DSL-79/82 material | `TEXT-STEP`: outline and reading surfaces, selected/current markers, next action, Markdown/code/keyboard, slow/failed images, bounded layout with unknown dimensions, same-step reread vs new target loading/refusal. At 1440 include the affected shown/hidden outline variants; keep the saved-source dialog as its own witness. | Map text ready/pending/load vs navigation-only errors to distinct roots. Use C-04/C-07/C-11/C-14 for affected code, sources, navigation and Markdown only. Saved-source behavior is an existing route/component witness, not a new board. |
| Main: DSL-11 study and progress | `STUDIED`, `REQ-STATUS` and progress portions of C-13: action available, saving, saved, refusal, unknown result and explicit status check of the same operation; changed progress/points rows on library, About, program and lesson. Learn does not send the mark again to check status. A failed read uses its own retry. | [DSL-11 exact state roots and accepted clarifications](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#preparation). The overlay boards are 268 px at panel 300 and 440 px at panel 480/640/1440. Desktop missing raster title is not a request to omit it; preserve the accepted title and wording. Progress is distinct from points. |
| Main: DSL-83/84/85 icon, controls and transitions | Approved open-book A at launcher and tab, changed list/tab/menu control motion, library ↔ About ↔ program ↔ lesson navigation/back, target skeleton vs retained region, fast actions, resize and reduced motion. Sample common frame, retained scroll and the final winning focus/state; don't replay every prior capture. | The DSL-83 specimens replace a board group. Use affected C-01/C-02, C-05/C-06/C-10/C-11 with the actual state roots of the four routes. C-06 is search/relevant input only. Scope remaining handoffs by the table below. |
| Held: DSL-12 | New Continue and restored-place surfaces on library/About/program/step, restored focus/context, draft error where used. Do not recognize old read-only states or an existing button as proof of the new workflow. | No separate restored-place board. Follow [DSL-12](../dsh-learn-roadmap/issues/12-continue-where-left.md), [reading contract](../../docs/contracts/reading.md#панель-место-и-настройки) and the affected C-12 draft-error fragment only. |
| Held: DSL-21 | `CHOICE` single/multiple choice, pending load/draft/submit, feedback/scoring/success, known failure, unknown outcome and recovery. No exercises of another type. | Use the `CHOICE` index rule, only the matching single/multiple boards and affected C-03/C-13. C-16 is a scoring/success row reference, not a new case or exercise. |

Use the [state index](../design-preparation-2026-11-17/handoff-state-index.json) to select the
exact state name on its page; carry its `rootId` (not `canvasRef`) into each indexed check. Ready-state
anchors in width order 300 / 480 / 640 / 1440 are below, in addition to the linked DSL-80/11 tables.
The anchors name the layout, not substitutes for pending or error boards.

| State | Root IDs in width order |
| --- | --- |
| About ready | `cce83b1c-a731-8066-8008-f1042ed81b2c` / `6355b972-e08b-8059-8008-f104ef885052` / `6355b972-e08b-8059-8008-f1051e8c6755` / `f8154918-27cf-80ee-8008-f1980f3efcbe` |
| Program ready | `cce83b1c-a731-8066-8008-f1042ed63cac` / `6355b972-e08b-8059-8008-f104ef8795ed` / `6355b972-e08b-8059-8008-f1051e895c2c` / `56dfeee2-bda7-806c-8008-f105dc774f0a` |
| Text ready | `cce83b1c-a731-8066-8008-f1042ed5eb60` / `6355b972-e08b-8059-8008-f104ef87953d` / `6355b972-e08b-8059-8008-f1051e88fbad` / `56dfeee2-bda7-806c-8008-f105dc76d4eb` |
| Choice ready, held | Single: `cce83b1c-a731-8066-8008-f1042ed63d7c` / `6355b972-e08b-8059-8008-f104ef8796bd` / `6355b972-e08b-8059-8008-f1051e895cfc` / `56dfeee2-bda7-806c-8008-f105dc775076`. Multiple: `cce83b1c-a731-8066-8008-f1042ed737c4` / `6355b972-e08b-8059-8008-f104ef87da20` / `6355b972-e08b-8059-8008-f1051e8aa8c4` / `e6d4be74-d47e-8001-8008-f1071c2c230a`. |

Reuse the [DSL-79 Russian fixture and native receipt](../dsh-learn-roadmap-79/issues/01-russian-reading-fixture.md#g1-completion-receipt):
explicit disposable `russian-reading` variant, «Python: от основ к практике», full description,
13-course `5/5/3` paging baseline, six modules (four prepared), lesson 2.1 text/code/image and
six markers. Keep native reads, synthetic visual values and Penpot references separate. DSL-79's
historic zero metrics and its visual estimate of `16%`/`18` points do not assert today's actual
metrics. Reuse scoped, page-local [test response routing](../../tests/e2e/russian-reading-route.ts#L98-L152)
for delay/error and controlled presentation only. A real mark and lost acknowledgement use the
existing native DSL-11 seam; a fixture response is not proof of persistence, outcome or resume.
No second fixture, changes to product defaults or learner data. Later extend only for actually
merged stage-2 states not already covered by these inputs.

## Baselines and approval

Public source metadata checked 2026-12-30 UTC. Installed observations in the handoffs are historical;
effective versions, theme selections and computed roles of the DSL-86 build have not been read.

| Input | Exact release or candidate and source | Disposition |
| --- | --- | --- |
| Base and SDK | DSH `0.3.0-rc.4`, `@deepseek-ai/dsh-client-ui-primitives@0.3.0-rc.4`: [Learn engine](../../packages/learn/package.json#L2-L12), [workspace pins](../../package.json#L33-L36), [panel contract](../dsh-learn-roadmap/map.md#panel-platform). | Use native Base Light/Dark, no theme bundle for Base. Verify the packed Learn revision and loaded SDK on the owned disposable run, not the current owner instance. |
| Better Sidebar | [`dsh-better-sidebar@0.36.0` npm](https://registry.npmjs.org/dsh-better-sidebar/0.36.0), [tag](https://github.com/omdsh-dev/DSH-better-sidebar/tree/v0.36.0), MIT, `engines.dsh >=0.3.0-rc.1 <0.4.0`. [Latest `0.37.0`](https://registry.npmjs.org/dsh-better-sidebar/latest) requires `>=0.4.0-rc.1 <0.5.0`. | Keep the project pin. Learn supplies the tab descriptor/icon; do not patch native launcher/tab HTML or CSS. |
| Claude Style | [`dsh-claude-style@0.24.0` npm](https://registry.npmjs.org/dsh-claude-style/0.24.0), [tag license](https://raw.githubusercontent.com/Nwflower/dsh-claude-style/v0.24.0/LICENSE). Package-declared DSH/SDK floor `>=0.2.2-rc.3` (nested engine; peers optional), built against SDK `0.3.0-rc.4` and historically observed on that target. Current stable [`0.25.0`](https://registry.npmjs.org/dsh-claude-style/latest) requires DSH/SDK `>=0.4.0-rc.2`. | Pin `0.24.0` as the newest applicable stable candidate, not an installed verdict. `0.19.9` was earlier package research; `0.23.6` was the owner report/older handoff pin; `0.24.0` was separately witnessed by DSL-82/84/85. MIT package metadata does not relicense Sodium (PolyForm Shield), OFL fonts or proprietary assets. Reuse no vendor assets. |
| Extra: palette | [`dsh-theme-gruvbox@0.2.0`](https://registry.npmjs.org/dsh-theme-gruvbox/0.2.0), [source README](https://raw.githubusercontent.com/newbeebird/dsh-theme-gruvbox/a7935b9ed50a4b2e9e1bc0ec4e255dbdddb487f1/README.md), declared MIT. | Dark only. `engines.dsh >=0.2.1-0` is not proof of compatibility with the pinned prerelease; verify the loader's actual rule before recommending. |
| Extra: hard angles | [`dsh-theme-brutal-garden@1.3.0`](https://registry.npmjs.org/dsh-theme-brutal-garden/1.3.0), registry source revision `300dccb79ff0b8165badfc21ba13d6eae5802ead`, declared MIT. | Sharp corners/bold borders; declared DSH floor `>=0.3.0-rc.1`. Source/license and effective mode still need verification. |
| Extra: glass | [`dsh-skin-liquid-pistachio@3.0.2`](https://registry.npmjs.org/dsh-skin-liquid-pistachio/3.0.2), [source README](https://raw.githubusercontent.com/charles-fin-leo-mc/dsh-skin-liquid-pistachio/213df669da94523532b5d175cd900b2c354555fa/README.md), declared MIT. | Light/Dark, declared range includes the `0.3.0` RC line. Check actual composited background with an authorized wallpaper, never a flat ancestor alone. |

No applicable approval for the exact extra-theme releases/sources was found. All remain **not run**.
For the future choice, verify source, effective compatibility and license (including assets and
wallpaper), reuse an approval only for the same compatible release/source, otherwise request the
owner's explicit approval before installation. Do not add a package, change the lockfile or install
anything now. Cover representative conditions only, not a full matrix per extra theme. Registry
metadata, a prerelease range and old screenshots do not prove which bundle loads.

## Existing handoffs and attribution

| Handoff | Independent witness on the current main UI | Ownership and later check if a fix qualifies |
| --- | --- | --- |
| DSL-82 | Base Light/Dark syntax roles: match SDK, scoped axe and computed colors/size/weight, 12 historical light failures plus short tokens measured individually. Claude Light 300: Tab, actual horizontal scroll and focus before/after lazy highlighting. Claude Light/Dark 480: partially clipped token readable after native scroll; check actual obstruction and paint. | Distinguish the SDK renderer from the Learn wrapper and its background; [Markdown boundary](../../packages/learn/src/client/reading/safe-markdown.tsx#L33-L49). Do not fix SDK syntax or renderer internals in Learn. |
| DSL-83 | Four Base/Claude scheme cells at panel 320: establish the reachable native launcher, not a pass from the wide case. Claude Light open-tab focus at 320/640 (historical `2.995346:1`); launcher focus in all four 640 cells. Revisit open-tab name/`nested-interactive` in the eight historical observed cells, launcher name mismatch in four 640 cells, and launcher `color-contrast` in Base/Claude Light at 640. | Inspect [Learn tab descriptor/glyph](../../packages/learn/src/client/index.ts#L60-L68) vs native DOM and winning declaration. Correct a Learn descriptor only if its own output is at fault, using the existing panel mount seam. Do not replay all 24 crops. |
| DSL-84 | Saved-source dialog «Скачать», Claude Light 640: record exact anchor, foreground/background and winning declaration (`4.09:1` historical, threshold `4.5:1`), then preserve focus return. | Check [Learn's dialog](../../packages/learn/src/client/reading/step-source.tsx#L80-L100) and [link role](../../packages/learn/src/client/reading/lesson-styles.ts#L200-L206) before attributing to theme. Recheck only its affected consumers and the focused source-dialog seam. |
| DSL-85 | Claude Light program metrics at 300/480/1440, settled geometry (`4.49156242:1`, below `4.5:1`). Base Light TEXT-STEP 1440 outlines beside content: reuse the DSL-82 syntax check, not a second certification, retaining the two incomplete short-token nodes. TEXT-STEP 300/480 in Base Dark and Claude Light/Dark: identify the actual scrollport, its keyboard access, scrolling and continuity. | Check [program's metrics role](../../packages/learn/src/client/reading/program-style.ts#L17-L20). Do not equate scroll findings to the DSL-82 `<pre>` without observing the real node. The [mounted late-reply case](../../tests/client/step-material.test.tsx#L628-L658) is not an installed proof: earlier browser evidence proved cancellation only. Don't repeat its retained pairs. |

Use no rounded-up passes: at least `4.5:1` on normal text and `3:1` for meaningful focus, state,
input and track; use the actual composited backgrounds. Watch hierarchy, action/state, distinct
outline/material, semantic names and visible focus. Capture actual geometry and scroll before,
during and after a changed transition (short/long load, error/retry, competing action, reduced
motion where applicable). Keep focus, width, text, versions, native vs synthetic input, first fail,
targeted rerun and sanitized output separate; retain a full-height pair or short frame sequence
where pixels or movement matter. No duplicate audit on the same DSL-82/85 signature and cell.

## Paths, release gate and evidence limits

- **Early corrections are conditional, not scheduled.** First reproduce and identify a Learn-owned
  declaration, descriptor or container and its consumers. Anticipated narrow candidates are
  `reading/program-style.ts`, `reading/step-source.tsx`, `reading/lesson-styles.ts` and
  `client/index.ts`; these are source leads, **not approved edit paths**. Shared aliases in
  `library/panel-palette-styles.ts` have wider impact. Compare native colors, surfaces, accents,
  border and typography roles at their smallest proven Learn owner; assess fixed 2/4/8/12 px radii
  by meaning, not numeric equality. Preserve distinct functional font roles. No theme ID selectors,
  copied assets, vendor patches, private DOM hooks or overrides. Recheck touched legacy consumers
  only if a shared role eventually changes.
- **Disjointness gate.** Read-only branch sample `12@ade5edf6ac88272b0d5c4526ef1817865b76afd8`,
  `21@d415a6e217b04125cb901a3474e2dea3e65e3942`, `47@2757e9fb83ae549a3842599c9d00c54eea9d691d`.
  DSL-12 already changes `client/panel.tsx`, `library/window.ts`, `library/use-course-list.ts`,
  `client/host-types.ts`, `reading/api.ts`, `reading/index.ts` and mounted tests; its plan also
  reserves course cards, About, step material and lesson frame paths. DSL-21 had only its claim
  record on the sampled branch but explicitly reuses common loading/progress and panel contracts.
  DSL-47 is chat-facing but changes shared Host wiring and docs; both DSL-12/47 touch `host/index.ts`
  and `docs/ARCHITECTURE.md`. Before any edit name the exact production **and test** paths, refresh
  branch diffs and planned/in-flight paths with Dot, confirm no intersection, then recheck before
  integration. Ambiguous/shared paths remain read-only in the early lane. No parallel changes to
  shared files of DSL-12/21/47 to make matrix cases pass.
- **Evidence outcomes.** For each witness distinguish observed pass, demonstrated Learn defect,
  demonstrated SDK or theme defect, unresolved ownership and not run. Keep both attribution and
  impact on strict acceptance; a vendor defect or axe incomplete result is never a pass or an
  instruction to publish upstream. If a body font, link ink, scrollport or background winner is
  unknown, leave it unresolved. The [design gate](../../docs/agents/design-acceptance.md#steps)
  remains unchanged for significant findings. No early completion of a held cell.
- **Final lane.** Verify both DSL-12 and DSL-21 are actually merged and resolved on fresh
  `origin/main`; then integrate, add the held cases, check the actual packed integrated build and
  run the product and design acceptance. Early evidence is source/diagnostic input, not a pass on
  that build. Reuse applicable evidence only under the normal pinned-head rules. No other stage,
  exercise/media expansion, profile/contract changes, new task, or milestone acceptance here.
- **Preparation design readback.** Exact identities come from the tracked index and accepted
  source receipts. Live Penpot returned the DSH Learn page names; the direct C-13 PNG export
  (`e24280e9-9035-8039-8008-eaad05c12691`) timed out. A bounded identity read reported suspended
  heartbeat; after one reconnect it timed out. The editor was released. No fresh images were
  obtained or viewed. DSL-80 revision 2350 and DSL-11 revision 2351 are prior evidence, not current
  live visual readback. Do not use older library snapshots to certify the moved pager.
- **Missing originals, not a waiver.** Use the exact indexed `rootId` and source revision to
  reuse original PNGs already retained and verified. For example, DSL-11 records C-13 rev 2351,
  1200×2887, SHA-256 `9e302796a402b5764d6aadbfd69d4e976b5259566335e7eacb9ea48ad16fe05b`.
  Where an applicable original is actually missing, do not repeat the failed export route. Use
  the [recorded read-only same-origin batch from the authenticated editor](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#preparation)
  (desktop original receipt, lines 257–268; existing DSL-80 `run.py`/`browser.js`). Verify exact
  IDs, revision, archive membership, PNG dimensions and digest; never read auth data, secrets or
  any other profile. Do not export retained originals again or read another worktree. This route
  is recorded, not rerun here. If unavailable, restrict subsequent independent screen work to
  proven visual inputs and keep the remainder open for the final review. Dot may clear the separate
  specification step after reading this plan, without waiting for visuals of deferred screens.
  Fresh, verified visual evidence remains a prerequisite to changing any particular screen, and
  the final live comparison remains mandatory.

## Ticket groups and dependencies

**2026-12-30 11:03:54 UTC — Decided by Dot:** Eight local tickets and four groups deliver
[the accepted specification](spec.md) (`c0da2d9d40a994003f5e7f4805d9d855237f9a2a`). The
owner's limited parallel start at 13:26:54 MSK still applies. Independent means no dependency
on another ticket, not five parallel stand runs. Start no ticket until Dot has read the
published files and dispatched its step. The parent stays `claimed` and its `Blocked by` list
is unchanged. The planning base is fresh `origin/main` at `5cfbfdace7f059390b94c40eb14f8c448693a7e2`;
DSL-12 and DSL-21 are still unmerged. DSL-21 moved to `87f2f98025fd4b6547d5e56847ffcb0e02459699`
since the preparation sample. Neither sample is a path reservation.

| Group | Ticket | Entry edge and output |
| --- | --- | --- |
| G1 — independent audit | [01 Library and About](issues/01-audit-library-about.md) | None. Ready, loading, empty, retry and transition evidence for the changed library and About surfaces. |
| G1 | [02 Program and outline](issues/02-audit-program-outline.md) | None. Prepared navigation, outline recovery and DSL-85 program metrics. |
| G1 | [03 Text and saved sources](issues/03-audit-text-and-sources.md) | None. Current text states plus targeted DSL-82/84 and text-only DSL-85 witnesses. |
| G1 | [04 Study and progress](issues/04-audit-study-progress.md) | None. Native mark, status recovery and distinct progress/points. |
| G1 | [05 Launcher and open tab](issues/05-audit-sidebar-entry.md) | None. DSL-83 glyph, narrow entry, accessible names and focus. |
| G2 — additional themes | [06 Verify candidates and approval](issues/06-verify-extra-themes.md) | None; may progress beside G1. Verified exact release/source/licence and compatible candidates, then existing explicit owner approval if needed, or `not run`. Not on the Base/Claude path. |
| G3 — conditional correction | [07 Correct a proven Learn defect](issues/07-correct-proven-learn-defect.md) | 01–05 audit outcomes. One proven defect at its demonstrated disjoint owner, or a no-edit/deferred disposition. |
| G4 — held integrated lane | [08 Check the consolidated stage-2 build](issues/08-verify-integrated-stage-two.md) | 07 (and thus 01–05), plus actual DSL-12 **and** DSL-21 merges. Run Base/Claude independently of 06; the extra-theme acceptance criterion still needs compatible approved releases and the representative checks. |

### Shared run and evidence

- The coordinator owns **one** existing disposable installation, the Russian fixture and ordinary
  browser seam. A port is reserved by the existing rule only when the run is separately started.
  Read back the packed Learn revision and effective DSH/SDK/Better Sidebar/Claude versions once per
  actual combination; registry metadata is not installed evidence. Share the verified baseline
  receipt across 01–05. Reuse an ordinary route traversal and each matched capture or measurement;
  group by theme and width and serialize state-changing actions on that stand. Do not have tickets
  independently start the stand, switch the shared theme or overwrite the native mark baseline.
  Keep the existing native study witness separate from synthetic presentation data. No model calls.
- G1 delivers evidence and attribution only: complete an audit record with its verified cases and
  exact gaps, not a fictional pass. Every witness identifies the checked base/head, theme/mode,
  panel width, state and exact board `rootId` or named contract, native or synthetic input, first
  failure/scoped rerun, command and exit where applicable, sanitized artifact and outcome. Keep
  durable results in the ticket and long evidence under ignored `.local/task-runs/dsh-learn-roadmap-86/`.
  A shared audit cell is captured once, even if it satisfies two handoffs; a changed build must
  satisfy the applicable checks under the normal pinned-head reuse rule.
- Before any specific screen edit, obtain applicable verified originals by ID and revision. Dot
  is obtaining the exact existing DSL-80 Worker batch path; that does not block ticketing or
  other independent observations. Use its recorded read-only route only for genuinely missing
  originals once the path is verified. Do not repeat the Penpot timeout, copy auth data, read
  another worktree or waive a missing visual. Defer only affected cases. See the
  [existing design input receipt](#paths-release-gate-and-evidence-limits).
- G3 is not a refactor mandate. If more than one unrelated correction is proved, record separate
  narrow slices with their own paths and criteria before executing them; do not broaden 07.
  Refresh `main` and active DSL-12/21/47 production and test diffs plus planned/in-flight paths
  before an edit and refresh again before integration. Hold unknown or overlapping edits without
  holding ready observations. This is a technical check, not an owner approval gate.
- Read-only evidence tickets do not create an extra code integration or redundant check. Apply
  [the existing check and review gates](../../WORKFLOW.md#required-checks) to corrected code and the
  integrated candidate when applicable. [The official product and design check](../../WORKFLOW.md#product-check)
  is the final run for 08, not a second run required by the ticket. Open visual, SDK/theme, unresolved
  or not-run cases are not accepted by bookkeeping; retain the ordinary strict review gate.

### Not in this Task

- Implementing DSL-12/21 features, changes for DSL-47, new screens or review outside the stage-2
  delta (apart from touched legacy consumers), wider theme fixes or vendor workarounds.
- A new fixture system, browser driver, environment, package, model run, edit to a Penpot board,
  replay of the archived DSL-83/84/85 capture sets, owner-profile change or lasting-stand operation.
- Installing an unapproved theme, opening a second copy of this Task or changing its GitHub issue,
  dependencies, other cards, roadmap or rules. This plan is not a visual acceptance waiver.
