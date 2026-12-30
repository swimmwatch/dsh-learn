# DSL-86: Stage-2 panel theme acceptance

[Task](../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md) ·
[Approved preparation, sources and board roots](map.md).

Preparation accepted at `abe4b04f81726087f3a88b09cdc489db3819a6eb`. Specification base:
`origin/main` at `5cfbfdace7f059390b94c40eb14f8c448693a7e2`. This is a specification, not
runtime evidence, installation approval or acceptance.

## Problem Statement

The learner uses the same DSH Learn tab in several DSH themes and panel widths. A theme can
make the current lesson, selected controls, focus, progress or reading surfaces hard to tell
apart, even when the underlying course and actions still work. Earlier handoffs observed
specific failures or undecided cases; they do not establish which layer owns the failure or
whether the consolidated stage-2 build works. Saved-place and choice states are not yet on
the specification base.

## Solution

Review only the changed stage-2 Learn panel surfaces and their real interactions in Base and
Claude Style, Light and Dark. Keep meaning and accessible operation while using the native
theme's tones, typography and shape roles. Check the already shipped UI independently now in
the approved sequence of Task steps; fix a demonstrated Learn defect only at its smallest
eligible owner. Keep the DSL-12/21 states and the integrated product/design gate separate.
Check representative extra themes only under the existing source, compatibility and approval rule.

## User Stories

1. As a learner, I want to find and open the same recognizable Learn tab so that a theme does
   not hide the way into my courses.
2. As a keyboard user, I want the launcher and open tab to have clear names and visible focus
   so that I can tell what will open or close.
3. As a learner, I want the library's search, tabs, pager and cards to remain readable so that
   I can find courses and understand the selected list and its range.
4. As a learner, I want stable library geometry and distinct empty, loading and retry states so
   that a slow or failed page read does not look like the disappearance of courses.
5. As a learner, I want to read the course summary, full description and progress in their
   proper places so that the About page keeps its hierarchy when its theme changes.
6. As a learner, I want prepared and unprepared modules, lesson metrics and current selection
   to remain distinct so that I can select an available lesson and understand its state.
7. As a learner, I want retrying an outline failure to leave available step material in place
   so that I can keep reading while navigation recovers.
8. As a learner, I want the current step, its markers and the primary Next action to stay
   legible so that I can navigate without relying on one fixed accent colour.
9. As a learner, I want a new target's pending or failed read distinguished from rereading the
   same step so that outdated material is not shown as the new step.
10. As a learner, I want reading, outline, Markdown, code and source surfaces to remain
    distinct so that their roles survive each theme's colours and fonts.
11. As a keyboard user, I want horizontal code scrolling and focus to survive lazy highlighting
    so that I can read long lines without losing my place.
12. As a learner, I want slow and failed images to stay within their reading layout so that
    nearby text and Next remain reachable.
13. As a learner, I want to read and operate the saved-source download link and return focus
    to its opener so that the dialog does not interrupt access to the step.
14. As a learner, I want to distinguish available, saving, saved and failed study states so
    that I can tell whether I marked a step as studied.
15. As a learner, I want to check the status of an unknown study outcome without sending the
    mark again so that I can confirm the result of that action.
16. As a learner, I want clear progress scales and separate points so that studying theory
    does not appear to award points or change the meaning of formal course passage.
17. As a learner, I want visible hover, press, disabled and keyboard-focus states, with no
    spurious keyboard ring after a pointer click, so that controls respond predictably.
18. As a learner, I want navigation, Back, fast input and resizing to preserve the right
    context, scroll and focus so that an earlier action does not overtake a later one.
19. As a learner using reduced motion, I want the same actions and final states without the
    animation so that the panel remains usable with my preference.
20. As a returning learner, I want the saved place, draft and applicable outline preference to
    remain readable in their restored UI so that I can continue after DSL-12 has shipped.
21. As a learner doing single or multiple choice, I want to distinguish selection, submission,
    scoring, success and failure so that I can understand the result after DSL-21 has shipped.
22. As a learner recovering an exercise outcome, I want my retained choice and the status of
    that submission visible so that I do not confuse a technical failure with a wrong answer.
23. As a learner using a different palette, hard-edged or translucent theme, I want the same
    meaningful contrast and structure so that the theme does not block learning.

## Implementation Decisions

### D1 — Shipped UI and held integration

- Start with only the delta already available on fresh `origin/main`: the DSL-79–82 frame,
  library, About, program and material, DSL-83 glyph, DSL-84/85 motion and DSL-11 study/progress.
  Inspect and record independent evidence without waiting for DSL-12/21, an extra theme approval
  or edit-path clearance. Absence of proof for one cell does not hold a different ready cell.
- Keep `Blocked by` unchanged. The new DSL-12 Continue, restored-place and applicable draft
  states, and DSL-21 choice states are held until **both** Tasks are confirmed merged and
  resolved on fresh `origin/main`. Only then perform final integration and the product and
  design checks on the actual packed candidate. Early evidence is diagnostic, not a consolidated pass.
- Study, course progress, points, restored position, drafts, submission and scoring keep their
  existing contracts and owners. There is no new learner operation, storage, schema or route.

### D2 — Matrix and pinned inputs

- Pair Base Light with the exact Russian, same-state Penpot board at the same **panel** width,
  full content height, without focus or pointer; save focus/hover separately. Observe Base Dark
  and Claude Style Light/Dark in the installed build. Apply the established 300/480/640/1440 CSS px
  samples to applicable changed states, with 320 px only in the DSL-83 handoff. Samples are not
  layout breakpoints. Use the indexed state name, page and `rootId`; at widths without a board
  verify the behavior against its contract without inventing a visual pair.
- Metadata pins: Base DSH and public UI SDK `0.3.0-rc.4`, `dsh-better-sidebar@0.36.0` and
  `dsh-claude-style@0.24.0` as the newest applicable stable candidate. Base uses the native modes.
  Registry latest Claude Style `0.25.0` targets DSH/SDK `0.4.0-rc.2` or later. Treat `0.19.9`,
  `0.23.6` and the earlier `0.24.0` observations as history. Read back the actual packed Learn,
  DSH, SDK, Sidebar and Claude Style versions and selected modes when the permitted run occurs;
  metadata is not installation or compatibility evidence from this run. Do not copy vendor assets.
- Reuse the DSL-79 `russian-reading` fixture: «Python: от основ к практике», full description,
  13 courses with `5/5/3` pages, six modules (four prepared), lesson 2.1 with six markers, text,
  two code blocks and an image. Keep native reads, synthetic presentation values and Penpot
  references separately identified. A test projection is not a native progress result or proof
  of a confirmed mark, saved draft, resumed place or submission. Extend the existing fixture
  only for a merged in-scope state that it cannot already exercise.

### D3 — Learner-visible invariants

- Keep composition, hierarchy, details, meaningful accent and density. Distinguish the outline
  from reading material, current and selected items from other rows, and empty solid progress
  tracks from their fills. Use soft native borders for labelled buttons and cards. Assess the
  meaningful contrast against actual paint: at least `4.5:1` for the normal text witnesses and
  `3:1` for meaningful focus, state, inputs and scales. Do not round a failure up.
- Preserve known content during a same-target reread or an outline-only failure. A new target
  shows its own skeleton, then content or refusal; old material must not appear below its new
  heading and unavailable actions remain unavailable. A failed read has local retry and does not
  open the unknown-write dialog. Unknown study or submission outcomes are checked for the same
  operation; do not introduce a repeated action or a second loading indicator.
- Exercise the changed controls at rest, hover, keyboard focus, pressed, selected and disabled
  as applicable. Observe short and long loading, retry, competing inputs, Back, resize and
  reduced motion for changed transitions. Keep route context, surviving focus, shared region
  geometry, input and scroll under the existing interaction rules. Capture before/during/after
  geometry and a short sequence only where it proves a changed effect.

### D4 — Handoff witnesses, not repeated acceptance runs

- **DSL-82:** Base Light/Dark native syntax roles; match the SDK, actual code background, font
  size/weight, axe counts and measured short tokens (12 historical Light failures and two
  short-token witnesses below `4.5:1`). On Claude Light at 300, identify the actual scrollport and
  test Tab, ArrowRight/real horizontal movement and continuity across lazy highlighting. On
  Claude Light/Dark at 480, observe the clipped token before and after scroll, actual obstruction
  and visible paint; `elmPartiallyObscured` incomplete is not a pass.
- **DSL-83:** In Base/Claude Light/Dark at 320, establish the reachable launcher and width
  behavior; no inference from the wide case. Remeasure Claude Light open-tab ring at 320/640
  (historical `2.995346:1`) and launcher focus at 640 in all four mode cells. Revisit
  `nested-interactive` and `DSH Learn Close` vs visible `DSH Learn` in the eight observed open-tab
  cells, and `label-content-name-mismatch` in four 640 launcher cells. Recheck launcher
  `color-contrast` at 640 in Base Light and Claude Light. Attribute separately from the Learn
  decorative descriptor; do not rerun the 24 crops.
- **DSL-84:** Claude Light at 640, saved-source «Скачать»: exact anchor, effective ink and
  background, winning declaration, `4.5:1` threshold (historical `4.09:1`) and focus return.
  Do not decide ownership just because the ink matches the public link alias. No 22-capture replay.
- **DSL-85:** Claude Light program lesson metrics at 300/480/1440 in the settled state
  (historical `4.49156242:1`, below `4.5:1`); identify ink and background owners separately.
  TEXT-STEP with outline beside content at 1440 in Base Light: reuse the same DSL-82 syntax check
  and resolve the two incomplete short-token nodes separately. TEXT-STEP at 300/480 in Base Dark
  and Claude Light/Dark: identify the actual `scrollable-region-focusable` node and prove the
  keyboard path, scrolling and continuity. It is not necessarily the DSL-82 preformatted block.
  Preserve the distinction between mounted stale-reply suppression and installed cancellation.

### D5 — Visual and path gates for a correction

- Before **changing a specific screen**, verify current visual input for that state and width,
  reproduce on the applicable fresh baseline, and demonstrate that a concrete Learn role,
  declaration, descriptor or container causes the observed failure. Reuse an existing original
  when its exact ID and revision are verified as applicable. Use the existing Worker batch in
  the authorized editor for genuinely missing originals, verifying exact ID, revision, archive
  readback, dimensions and digest. Do not repeat the known timeout route, read authentication
  data or another profile, export previously verified originals again, or edit the designs.
  If still unavailable, defer only the affected cases; keep independent checks going. Do not
  replace the final visual comparison with an old or incomplete capture.
- Name the precise **production and test paths** and their affected consumers. Refresh actual
  `origin/main` and compare against the active DSL-12/21/47 branch diffs and planned/in-flight
  paths before editing. Refresh the heads again before integration and repeat the comparison
  if they moved. An absent diff alone is not proof of disjointness. This is the agent's
  technical check, not an additional owner approval
  or a prerequisite for read-only independent observations. A shared, overlapping or uncertain
  edit stays out of the early lane; do not work around the restriction with another file.
- Fix at the smallest common Learn owner only. Reuse the native semantic role for the same
  meaning, with distinct roles for distinct meanings, including typography. Assess fixed
  2/4/8/12 px radii individually; replace one only if a verified native token fits its role.
  Recheck touched legacy consumers only when their shared role changed. No vendor patch, private
  DOM integration, per-theme selector, copied asset, styling hack or overriding fallback.
- Keep distinct outcomes for observed pass, demonstrated Learn defect, demonstrated SDK or theme
  defect, unresolved ownership and not run. Record their effect on strict acceptance separately.
  Axe violations/incomplete results, missing evidence and external defects are never passes by
  classification. Do not impose vendor certification tests or publish findings upstream here.

### D6 — Additional themes are separately approved

The palette, hard-edge/border and glass/wallpaper types are represented only by approved compatible
releases. The candidates from preparation are `dsh-theme-gruvbox@0.2.0`,
`dsh-theme-brutal-garden@1.3.0` and `dsh-skin-liquid-pistachio@3.0.2`, not selections.
Verify exact source, applicable licence including assets, and compatibility before seeking approval.
Use a prior approval only for the same exact compatible release/source; otherwise the owner
approves the list explicitly before installation. If approval or compatibility is missing, record
not run. Check representative changed states only, including real composited contrast over the
approved background for glass. No install or lockfile change in specification.

## Acceptance Mapping

Numbers refer to [PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части).
Preservation applies only when an in-scope delta encounters the state; it is not a separate
full scenario replay or a transfer of product ownership.

| PRD scenarios | Stage-2 UI coverage and boundary | Stories and decisions |
| --- | --- | --- |
| 4 | Main: choose a prepared lesson through the changed program and outline without adding a prior completion gate; preserve course context and applicable availability. | 6–9, 18; D1–D3 |
| 5, 14 | Main: study status, progress scales and points remain distinguishable; real mark changes progress and not points. No new arithmetic, fake persistence, or result changes. | 6, 14–16; D1–D3 |
| 7; technical-failure part of 8 | Held: deterministic single/multiple choice results and technical versus incorrect outcomes with retained selection. No other exercise, agent grading or attempt-policy changes. | 21–22; D1–D3 |
| 10 | Main: preserve context during UI changes. Held: inspect DSL-12 Continue, restored place, draft and preference in the affected panel; no change to chat/workspace or persistence contracts. | 7, 9, 18, 20, 22; D1–D3 |
| 13 | Main: Better Sidebar launcher/tab plus altered library, program and material. Held: presentation of the shipped choice forms. No chat UI, automatic chat actions, creation, installation or diagnostic UI. | 1–13, 17–23; D1–D6 |
| 17 | Preservation only: distinct progress and points where already shown; no new threshold computation, formal-pass presentation or fixtures for new pass states. | 3, 5–6, 16; D1–D3 |
| 12, 19, 21 | Preservation only: keep the shown source/edition or its explicit unavailability legible in the changed material and saved-source UI. Do not change versions, attempts, judgments or transfer. | 9–13; D1, D3–D5 |
| 1–3, 6, 9, 11, 15–16, 18, 20, 22–30; limit-policy part of 8 | Outside the review delta: no implementation or new scenarios for course creation/preparation, onboarding, search tooling, grading policy, quotation, packages or execution environments. | Out of scope |

State names follow the [screen registry](../dsh-learn-roadmap/screens.md#screen-groups),
[component sheets](../dsh-learn-roadmap/screens.md#components) and approved [exact board matrix](map.md#matrix-and-fixture).
`…` stands for an indexed width or state suffix; it does not add a case.

| Group | Mapped states and boundaries | Stories and decisions |
| --- | --- | --- |
| `LIB-LIST` | `01 Normal / Courses …` All, InProgress, Completed and `Sidebar … / 01 library` / `S1 — Моё обучение`: affected cards, search, pager including page 2 and short last page. Empty is the applicable tab's runtime state. See approved pager placement. | 3–4, 16–18; D1–D3 |
| `LIB-LOAD`, `LIB-ERROR` | `Loading / library`, `all`, `inProgress`, `completed`; matching `Error / … / load` and `requested page2` where applicable. Keep known results on background reads; initial/target read has the correct skeleton. | 3–4, 17–19; D1–D3 |
| `LIB-ABOUT` | `01 Normal / Course … / About`, `Loading / about`, `Error / about / description`; title, summary, full description and retry. New Continue is held. | 5, 16–18, 20; D1–D3 |
| `NAV-PROGRAM`, `NAV-LOAD` | `Sidebar … / 02 syllabus`, `S2 — Программа курса`, `Program 2.1` and `Program 2.2`; `Loading / syllabus`. Program/outline composition, metrics and current row, not a new navigation tree. | 6–8, 16–19; D1–D5 |
| `NAV-ERROR`, `NAV-RESTORE` | `Error / syllabus / load` vs `Error / program21` or `program22 / navigation`; `Recovery / program21` or `program22 / navigation-restored` at 300/480/640. Outline Retry, not restored place. | 6–9, 18–19; D1–D3 |
| `TEXT-STEP` | `Sidebar … / 03 text` and `S3 — Текстовый шаг` including wide `Программа скрыта`; `Loading / text`, `Error / text / load` and `navigation-only` where indexed. Same-step reread, code, images and saved-source dialog are current runtime witnesses. | 7–13, 17–19; D1–D5 |
| `STUDIED`, `REQ-STATUS` | `Pending / mark-studied`, `Saved / material studied`, `Error / text / mark-failed`; `Overlay / Request status unavailable` at each indexed panel context (overlay widths 268/440). Keep title, accepted neutral wording, focus and explicit same-operation status action. | 14–17; D1–D3 |
| DSL-83 specimens (no board group), `C-01`, `C-02`, `C-05`, `C-06`, `C-10`, `C-11` | Open-book A launcher and open tab; affected button states, dialogs, search input, tabs and course navigation, with changed DSL-84/85 interactions. No unrelated sheet states. | 1–7, 13, 15, 17–19; D1–D5 |
| `C-04`, `C-07`, `C-14` | Affected code and inline code, source references and saved-source dialog, and Markdown body/hierarchy. No new attachment, editor or quotation workflow. | 8–13; D1–D5 |
| `C-13` | Main: affected progress, tracks and points; held: single/multiple choice result and feedback only. No attempt history, preparation cards or grading-policy UI. | 14–16, 21–22; D1–D3 |
| Restored place (no board), `C-12` | Held: Continue in corrected library/About and restored program/step; draft-save error fragment only where used. No new board or code editor. | 18, 20; D1–D3, D5 |
| `CHOICE`, `C-03`, `C-16` | Held: S5 one option and S6 several options, `Pending / task-fetch`, `Pending / grade-answer`, `Error / single` or `multiple`, `Recovery` for those types. Include actual draft, result, refusal and status recovery. Use C-03 controls and C-16 scoring/success row only. | 21–22; D1–D3, D5 |

## Testing Decisions

Reuse the existing mounted Learn `apply(ctx)` and disposable Playwright seams; no new seam,
driver, runtime hook or test environment. Test changed Learn obligations, not a dependency
against itself. Use independently expected names, actions and visible outcomes. A browser
result is required for actual paint, compositing, keyboard focus, scroll and movement; a
mounted test neither proves those nor substitutes for a native read or write.

| Obligation | Smallest existing witness and failure owner |
| --- | --- |
| D4/D5: launcher/token/source role wiring | Use the [mounted tab descriptor](../../tests/client/panel.test.tsx#L77-L98) if Learn's descriptor changes; the [source dialog test](../../tests/client/step-source-image.test.tsx#L203-L245) if its control or focus changes; and the [mounted program](../../tests/client/program-page.test.tsx) or [lesson frame](../../tests/client/lesson-frame.test.tsx) for affected Learn presentation/semantics. The owning Learn descriptor, dialog, program or outline changes only on a demonstrated owned failure. Measure real focus, names, computed contrast and cascade in Playwright. |
| D2/D3: ready, pending, failure and retry | Use the [DSL-79 fixture receipt](../dsh-learn-roadmap-79/issues/01-russian-reading-fixture.md#g1-completion-receipt) and existing [page-local read routing](../../tests/e2e/russian-reading-route.ts#L98-L152) for selected delay/failure or test-only visual values. Observe a real ordinary read; keep substituted responses separate. Failures belong to the changed Learn frame, list, outline or material; preserve known content and exact retry. |
| D3/D4: interaction and geometry | Reuse the [installed reading transition cases](../../tests/e2e/stand.spec.ts) for only the affected route/control and the [mounted latest-reply case](../../tests/client/step-material.test.tsx#L628-L658) where an owned stale-state path changes. On the real panel record the winning state, focus, position and scroll across the relevant transition, not just pointer input or a final screenshot. |
| D1/D3: study, and later restore/submission | Use the [actual DSL-11 mark and lost-ack seam](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#comments) to observe confirmed progress, unchanged points and same-operation retry/status. After the two merges, reuse the DSL-12/21 native witnesses and approved fixture for visible restored/draft/choice states; a synthetic visual response cannot pass those behaviors. |
| D2–D6: panel review | On the existing isolated product setup, use the four-mode matrix, targeted handoff cells and approved representative extras. Record actual loaded theme/SDK versions, panel width, state and exact board or contract, native vs synthetic input, geometry/contrast/axe verdict and attribution. Preserve the first failure and scoped rerun, not two copies of a previous run. |

For a changed behavior, name the exact owned failure file and smallest eligible test file in
the ticket; add an affected consumer witness only when the narrower check cannot prove the
contract. Retain sanitized output, board/root references, exact command and checked base/head,
first failure and rerun. No evidence is transferable as a pass to an untested build. Apply the
[project check gates](../../WORKFLOW.md#required-checks) and [design acceptance](../../docs/agents/design-acceptance.md#steps)
to the relevant later candidates; a focused result does not replace the required integration
or final check.

## Out of Scope

- Unchanged milestone-1 surfaces, except consumers of an actually changed shared Learn role;
  later exercise or media screens and any further milestone scope.
- New product behavior, source/lesson versions, scoring or persistence changes, a new fixture
  system, platform upgrades, theme creation, vendor hacks, Penpot edits and external reports.
- Adding packages, installing theme candidates, starting or reserving a stand, and implementing
  fixes in this specification step. The owner instance, other worktrees and the lasting stand
  are not working surfaces for the independent review.

## Further Notes

- The [accepted preparation](map.md#paths-release-gate-and-evidence-limits) records the current
  export gap and the alternate read-only Worker batch. Missing affected input stays explicit;
  the narrow deferral grants neither permission to edit that screen nor a pass.
- Keep the base/branch comparison current for future edits; the recorded sample is not a
  reservation of a production or test path. Stop only the affected correction if disjointness
  or attribution cannot be established. Observe the independently ready UI without a new approval.
- This specification gates ticket planning only. The Task stays `claimed` and its integrations,
  product run and acceptance remain blocked by the actual DSL-12 and DSL-21 merges.
  This Task does not replace the owner's milestone acceptance or the separate milestone refactoring.
