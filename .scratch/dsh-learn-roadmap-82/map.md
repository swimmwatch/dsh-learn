# DSL-82 implementation map

**Plan:** Dot accepted [the complete specification](spec.md) at `74222eb0bbc3144cf1a30fa10fa791d3ff8f3763`
with automatic specification approval: 30 PRD scenarios and nine screen groups/sheets mapped. Dot
accepted the existing mounted and disposable browser seams. [DSL-82 / #140](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md)
stays `claimed`, **4/4** implementation tickets resolved. Planning base: `779709de9d49b71c31171606154ed9b720e22c66`.
All three groups verified on `main` `42d3c50653cdda8dabb4706650019987d09f81bd`. No PR/merge until
the separately authorized final product and current design checks pass on the applicable candidate.
Complex model: `openai-codex/gpt-6.2-sol`, `xhigh` confirmed; no children used for ticket planning.

## Groups and blocking edges

| Group | Ticket | Direct blockers | Complete learner outcome | Planned changed files / lines |
| --- | --- | --- | --- | --- |
| 1 — parallel | [01 — Restore the lesson strip and current marker](issues/01-restore-lesson-strip.md) | None | **Resolved** — distinct strip, usable current/peer markers, narrow rows and the existing return. | Up to 4 / about 200–260 |
| 1 — parallel | [02 — Keep reading stable while an image loads or fails](issues/02-stabilize-lesson-image.md) | None | **Resolved** — bounded, independently recoverable figure without losing neighboring material. | Up to 3 / about 220–290 |
| 2 | [03 — Restore the centered reading column](issues/03-center-reading-column.md) | 01 resolved | **Resolved** — centered headings, readable prose and code with local overflow, untouched sources and Next. | Up to 4 / about 180–250 |
| 3 | [04 — Restore ready outline hierarchy and response](issues/04-restore-ready-outline.md) | 02 and 03 resolved | **Resolved** — outline surface, recognizable selection, solid tracks, working disclosure and preserved local read/Retry. | Up to 4 / about 220–295 |

- 01 and 02 have disjoint write sets. 01 owns the strip and summary in the lesson stylesheet and
  marker tests; 02 owns the image slot in its figure and the reading-only Russian browser helper.
  The image witness measures relative positions in the currently rendered pane; it needs neither
  the strip change nor the eventual centered column. Do not move image rules into a shared file to
  make either group appear parallel. If a necessary edit crosses a reserved boundary, stop that
  edit and update the grouping before starting it.
- 03 follows 01 because they both write the lesson stylesheet and installed text-step appearance
  checks, not because the prose behavior needs a new marker. 04 follows 03 for the same stylesheet
  and follows 02 for the Russian browser helper; it inherits 01 through 03, also covering the shared
  mounted lesson-frame tests. Review and integrate each group in order, even when siblings are independent.
- Shared with other Tasks means **read-only here**: the panel frame, palette, load/pending, route/read
  owners and `SafeMarkdown`; DSL-80's library/search/pager and DSL-81's About/program surfaces; the
  common browser entry, design capture registry and library/reading RPC interceptor. Use only the
  reading-specific checks listed in the tickets. No edits to CI, shared fixture data, or last-place
  or score/storage contracts. A narrow, page-local witness in an existing test is not a new driver.
- The coordinator integrates and reviews each corrected group and runs the existing locked aggregate
  once per corrected group. Use [What to test](../../AGENTS.md#L68-L76) and
  [verification rules](../../WORKFLOW.md#L155-L160): focused owned behavior and exact receipts, no
  vendor-only or duplicate tests, and exact final hosted gates once the restored CI rules land on `main`.
  No stand start or reservation in ticketing. Coordinate and record the free port
  [before the first authorized start](../../docs/agents/task-runs.md#disposable-stand). The lasting
  stand stays deferred to the next acceptance.

**Group 1 complete.** The two review axes rechecked the corrections with no open critical/major
finding. The installed Russian Base Light run captured all 16 text states and passed the scoped image
witness; see the linked tickets for evidence and limits. The locked aggregate passed on `e99d098`
after a documentation-link-only correction, with the first failure preserved. Disposable `43182`
remains reserved: the launcher stopped and the listener disappeared, but the managed stop exited 1
because home ownership could not be verified. Preserve that state; do not reset it or reuse it against
the guard. The next group is ticket 03 only after Dot's instruction.

**Group 2 complete.** The same reviewers rechecked the correction; no open critical/major finding.
The single locked aggregate on `d5a1a30` passed: 2,590 Node/client tests, three skipped, and 141
offline stand tests. No stand action. Group 1's 16 installed states are pre-03 evidence; the final
installed reading-column checks and the separate 12 current narrow outline structures/rasters
remain open. Next is ticket 04 only when Dot directs group 3.

**Group 3 and final implementation review complete.** The whole-Task Standards A–C/Spec review on
fresh `origin/main` closed its material-region jump and test-locator findings. The single locked check
on `61a3eba` passed: 2,592 Node/client tests, three skipped, and 141 offline stand tests. See [04](issues/04-restore-ready-outline.md#integrated-group-and-whole-task-reviews--2026-12-29-utc).
No stand activation or port/home change. Final product evidence includes an authorized witness of
painted nonzero progress and the combined T12 source/prose case, not just another native-zero run.
All 12 exact current structures and PNG comparisons remain mandatory. Dot directs the final product
step only after a safe owned stand route is established; do not reset or bypass the preserved home.

**Installed product check incomplete.** See the [latest outcome](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#installed-recheck--ab-closed-acceptance-incomplete).
The same reviewer closed both corrections against the seven exact installed Base Light pairs. The
zero native outline and separately projected, raster-measured nonzero progress were witnessed.
One locked aggregate on `20be38b6` passed. The [subsequent scoped run](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#remaining-installed-witnesses-on-5f7fcba9)
passed local 300 px keyboard scroll and combined native T12. Base Light still fails SDK syntax
contrast, including both manually assessed short tokens; scoped Dark passed. Claude Style and
12 current narrow outline structures and PNG comparisons remain open. The two latest managed stops
exited 1, with no listener and unverified home ownership; preserve all homes. No PR.

**Ownership follow-up.** The [retained audit diagnosis](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#base-light-ownership-diagnosis-and-t12-preparation)
attributes the observed Base Light colors to the SDK syntax palette. The latest audit confirmed the
affected node role, weight and size, without storing selectors or text. The upstream report remains
a local draft. No project CSS or keyboard behavior changed.

**Claude Style 0.24.0 native check ran; strict gate failed.** See the [outcome](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#native-claude-style-0240-check--failed-strict-gate).
Light and Dark were both observed on the installed reading pane. Owned focus/disclosure/Retry
actions completed, but axe still reports narrow material scrollability and selected syntax-token
findings. The Retry fill and actual border measurements are separate; the labels and focus passed.
No Base replay, rerun or aggregate. The new home is preserved and the reserved port is free.
The 12 current narrow originals and the unpublished Base Light SDK report are still pending. No PR.

**Narrow Claude audit localized.** See [the four-state outcome](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#claude-narrow-audit-targets-and-retry-disposition).
The 300 Light target is the native pre-highlight SDK code scrollport; after Tab the exact node was
gone, not a proof of final keyboard behavior. At 480, the same code token clips at its own
scrollport; no separate overlapping element was established. Strict axe remains failed. The soft
Retry border is not a defect; only the local test assertion was narrowed. No Learn source patch or
aggregate; unfiled drafts and all eight homes preserved. Access to the 12 current originals and
upstream publication approval remain required. No PR.

## Boards and evidence paths

In the coordinator's DSL-82 worktree, `design/` below means `.local/task-runs/dsh-learn-roadmap-82/design/`.
A retained original or C-sheet with exact board ID `X` is `design/X.png`. Resolve entries via
`design/dsl79-reused.tsv` and `design/component-png.tsv`, not a candidate or another worktree. The prior
fixture frames in `design/dsl79-candidates/` are baseline only. Use board widths as samples, not CSS
thresholds. A PNG does not prove a transition, request or focus modality.

### Text step originals

| Width and state | Ready | New step pending | New step error |
| --- | --- | --- | --- |
| 300, `Sidebar 300 / 03 text` | `cce83b1c-a731-8066-8008-f1042ed5eb60` | `f66d7d1d-7e5f-802a-8008-f30928bc066f` | `cce83b1c-a731-8066-8008-f1042ed63c64` |
| 480, `Sidebar 480 / 03 text` | `6355b972-e08b-8059-8008-f104ef87953d` | `f66d7d1d-7e5f-802a-8008-f30a31ab2cbc` | `6355b972-e08b-8059-8008-f104ef8795a5` |
| 640, `Sidebar 640 / 03 text` | `6355b972-e08b-8059-8008-f1051e88fbad` | `f66d7d1d-7e5f-802a-8008-f30aee942922` | `6355b972-e08b-8059-8008-f1051e895be4` |
| 1440, `S3 — Текстовый шаг`, outline beside | `56dfeee2-bda7-806c-8008-f105dc76d4eb` | `bb65c48f-7d07-8089-8008-f30e14cb564a` | `56dfeee2-bda7-806c-8008-f105dc7727fd` |
| 1440, `S3 — Текстовый шаг — Программа скрыта` | `56dfeee2-bda7-806c-8008-f105dc7728ee` | `bb65c48f-7d07-8089-8008-f30e1f6038e7` | `56dfeee2-bda7-806c-8008-f105dc774eba` |

Pending names are `Loading / text / … / page1`, with `program hidden` in the last row. Error names
are `02 Errors / Error / text / load / … / Full content`, with `program hidden` in the last row.
The separate 1440 outline-only error, `02 Errors / Error / text / navigation-only / 1440 / Full content`,
is `design/56dfeee2-bda7-806c-8008-f105dc772764.png`. It retains the full reading region and Next.

### Ready outline originals and sheets

| Width and state | `Program 2.1 / Full content` | `Program 2.2 / Full content` |
| --- | --- | --- |
| 300 overlay | `cce83b1c-a731-8066-8008-f1042ed7969b` | `cce83b1c-a731-8066-8008-f1042ed7ffdf` |
| 480 overlay | `6355b972-e08b-8059-8008-f104ef883fe0` | `6355b972-e08b-8059-8008-f104ef884da9` |
| 640 overlay | `6355b972-e08b-8059-8008-f1051e8c06a6` | `6355b972-e08b-8059-8008-f1051e8c0846` |

The 1440 adjacent ready outline is in the `TEXT-STEP` beside original, not another board. Component
IDs: C-04 `e24280e9-9035-8039-8008-eaad04ad1a0b`, C-07 `e24280e9-9035-8039-8008-eaad05658600`,
C-11 `e24280e9-9035-8039-8008-eaad0591e88d`, C-13 `e24280e9-9035-8039-8008-eaad05c12691`,
C-14 `e24280e9-9035-8039-8008-eaad045a527f`. C-14's missing preview glyphs are not a deletion;
read the retained lesson hierarchy and the typography source. Four standalone program ready/error
widths are reference only; the ready originals are in `design/dsl79-reused.tsv`, the historical error
inventory in `design/syllabus-context-only.tsv`. Preserve the program Return route as-is.

## Current design evidence gate

The [12 exact IDs and state names](spec.md#L221-L243) are six narrow `NAV-ERROR` and six `NAV-RESTORE`
boards. `design/light-2295-reference.tsv` gives the real historical PNG paths and digests;
`design/missing-current-png.tsv` records the former acquisition gap. Current structures and
native exports for all 12 are now verified at revision `2346` in `design/current-2346/`. The matching
historic hashes corroborate, rather than replace, the new native export evidence.

- The tickets above can implement their established behavior and preserve the narrow outline's
  local Retry and retained context without a new visual assumption. A **specific correction depending
  on a difference** in any of the 12 stays blocked until that board's current structure is verified.
  A real contradiction goes to the owner before changing it. Keep any necessary subsequent outline
  correction attached to 04; do not create a speculative behavior ticket.
- Dot obtains the exact live structure and current board-correlated PNGs via an available authorized
  read-only route, and the final design reviewer compares all 12 with the installed Russian panel at
  the corresponding width and state. Capture only the scoped states, not all DSL-79 boards. If the
  existing reading browser capture cannot select one of these later confirmed states without changing
  a shared adapter, report the exact gap before altering the seam. Do not mark the visual gate passed
  on historical pixels, a similar ready board, a mounted test or a metadata-only match. This gates
  final design acceptance and PR/merge, not today's ready tickets.

**Compared 12/12.** The [comparison outcome](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#twelve-exact-narrow-outline-comparisons--revision-2346)
records six recoveries without a new finding and one shared Major in the six narrow refusal views.
The Learn correction is confined to the refusal overlay in 04. Its six installed pairs still need
targeted confirmation; the compared PNGs predate the correction. No further source exports or
replay of unchanged views. The open SDK palette and lazy-code/audit disposition is separate;
no suppression, waiver or merge without Dot's real decision and the five checks on exact fresh main.

## Not in this Task

- Shared DSL-79 frame, palette, skeleton, delay, read/route lifecycle, storage and fixture seed;
  DSL-80 library/pager and DSL-81 About/standalone program; broader motion (84/85), all-screen theme
  acceptance (86), CI restoration and the lasting stand. Do not test these as new work.
- New step types, study writes, durable place/outline preferences, practice execution, scoring,
  quotation, course-file/source API changes, inert prototype controls and Penpot changes.
- The 12-board evidence acquisition and general exporter diagnosis are not implementation tickets.
  The [evidence gate](#current-design-evidence-gate) is still a DSL-82 acceptance obligation.
