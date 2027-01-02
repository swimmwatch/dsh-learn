# 86: Accept the panel in DSH Claude Style and other themes

**Stage:** Milestone 2: cross-theme design acceptance

**Blocked by:** 11, 12, 21, 79, 80, 81, 82, 83, 84, 85

**Issue:** #144

**Status:** claimed

**Sources:** [Task 64: owner answers](64-accept-reading.md#owner-answers), [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance: what has to match](../../../docs/agents/design-acceptance.md#what-has-to-match) and [transitions and response](../../../docs/agents/design-acceptance.md#transitions-and-response), [historical Claude Style licenses, assets and theme roles](../../../docs/design/penpot/research/theme-compatibility.md#L7-L21), [historical target matrix](../../../docs/design/penpot/design-decisions.md#L11)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ERROR, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE, TEXT-STEP, STUDIED, REQ-STATUS, CHOICE; affected parts of C-01–C-07, C-10–C-14 and C-16; approved Task 83 icon examples. Check only the states introduced or changed in milestone 2.

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-LOAD, LIB-ERROR, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE, TEXT-STEP, STUDIED, REQ-STATUS, CHOICE, C-01, C-02, C-03, C-04, C-05, C-06, C-07, C-10, C-11, C-12, C-13, C-14, C-16; rules LIB, ABOUT, NAV, STEP, STUDY, POS, EX

**Tickets:** about 5.

## Context

At 19:46 MSK on 27 December 2026 the owner asked: «Ещё добавь отдельную задачу на рефакторинг и приёмку дизайна вместе с плагином DSH Claude Style. Нужно чтобы дизайн нашего плагина выглядел нормально с другими плагинами темами для DSH» ([Task 64: owner answers](64-accept-reading.md#owner-answers)). In the [pinned 1440 px Claude Style Light lesson capture](https://github.com/swimmwatch/dsh-learn/blob/d3024f1721217809cf435d48135c89b5f14170ea/acceptance-1/themes/claude-light-step-1440.png), Dot observed an orange menu/current step marker versus a black selected lesson, mixed serif/sans-serif typography and an outline background that merges with the reading area. This is evidence from one capture, not a diagnosis of the CSS cascade or proof for Dark, other widths or other themes. The owner reported Claude Style `0.23.6`. The [earlier research](../../../docs/design/penpot/research/theme-compatibility.md#L7-L21) describes `0.19.9`, including its licensing and typography roles; the [light/dark matrix](../../../docs/design/penpot/design-decisions.md#L11) is a target, not a runtime test. Neither source establishes the latest compatible release or the version actually loaded by the later stand; verify both in this Task.

## Goal

The learner can use the screens and UI states that milestone 2 added or changed in Base, Claude Style and representative approved DSH themes without losing readability, state, meaningful accent or stable layout.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — actual baselines and coverage.** Follow the [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review) and the scope below, as corrected by the owner on 29 December 2026 at 21:22:36 MSK. Find the latest applicable Claude Style release compatible with DSH `0.3.0-rc.4`, explain the gap to historical versions and record what actually loads. Plan the affected panel states at 300, 480, 640 and 1440 px in Base and Claude Style Light/Dark, plus the specific handoff widths below. Extend Task 79's board-matching Russian fixture only for the affected states.
- **Ticket 2 — shared Learn theme roles.** Refactor shared `--dsw-*` colors, surfaces, accents, visible borders and radii at their smallest common Learn owner. Use one semantic role for the same meaning, not one role per screen or a fixed color/radius. Ensure selected/current lesson, marker and related navigation controls are coherent in role and legible, the outline remains a distinct surface, and typography inherits the actual DSH/theme roles without a Learn-only split. A theme may intentionally use a different family per role; do not make all text one font to conceal mismatch. Examine fixed 2/4/8/12 px radii individually; replace one with a verified native token when the native role fits. Never match against a theme identifier or add theme-specific selectors, asset copies, CSS hacks or fallbacks that override another plugin.
- **Ticket 3 — additional theme selection and approval.** Apply the shared approval and reuse rule. Initial candidates `dsh-theme-gruvbox`, `dsh-theme-brutal-garden` and `dsh-skin-liquid-pistachio` are unverified, not recommendations or an install list.
- **Ticket 4 — theme and interaction review.** Use the exact scope below and the shared role, interaction and contrast checks. In representative conditions across the approved extra themes include contrast against the actual background for glass. Retain the route, focus and known content under theme/width changes.
- **Ticket 5 — resolve, recheck and record.** Correct common Learn role, composition and interaction defects and repeat the affected cases. If behavior is attributable to a third-party theme, record the precise version, reproduction, observed result and effect on acceptance, and report it as a vendor defect; do not bypass it with special Learn CSS or silently pass that case. Use the existing [review and severity rules](../../../docs/agents/design-acceptance.md#steps).

| Source Tasks | Affected screens and states |
| --- | --- |
| 79, 80 | LIB-LIST, LIB-LOAD, LIB-ERROR, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD and TEXT-STEP: revised frame and loading; library search, tabs, pager, cards and their empty, failure and retry states. |
| 81, 82 | LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE and TEXT-STEP: changed composition, outline, Markdown, code/focus and affected recovery; slow/failed images, reserved space for known size and bounded layout for unknown size. NAV-RESTORE is recovery from a program load failure. |
| 83–85 | The approved Better Sidebar launcher and tab glyph (no Penpot group); changed control motion and route/region transitions in the library, About, program and lesson. |
| 11, 12 | STUDIED, REQ-STATUS and C-13: marking, request outcome, progress, and the changed progress displays; the new Continue/restored-place states on library, About, program and step surfaces, including the draft-error fragment of C-12 where used. No new board for the restored place. |
| 21 | CHOICE and C-03/C-13: single and multiple choice, scoring and feedback, save/submit, pending, failure and recovery. C-16 is a reference for the scoring/success row only, not a new exercise in scope. |

## Business logic

**Actors:** The learner uses the same course and controls under changing themes. The owner approves the exact extra-theme list; a fresh design reviewer verifies the actual consolidated milestone build.

| Rules | What this Task does |
| --- | --- |
| LIB-24, LIB-59 | Known course data remains visible where required; DSH/theme supplies font family, while hierarchy remains recognisable in Learn. |
| NAV-19–NAV-20, NAV-27–NAV-28, NAV-46 | The course, lesson, scales, state and focus stay legible in each theme; keep context and width-dependent layout, and show one waiting indicator per request. |
| STEP-33, STEP-34 | Material stays readable and Next stays visibly primary without forcing one hard-coded theme color. |

Study, progress, continuation and choice behavior are unchanged. Use actual visual evidence for readable text, separate material/outline surfaces, consistent accents and visible controls; theme differences in hue, typography, borders or geometry of individual controls are permissible only within the underlying composition, semantics and contrast rules.

## Data

No new learner record, preference or migration. Learn consumes the effective native theme roles of the current host. The fixture and review artifacts record test data, packed build, approved theme list, effective version/configuration, widths and states; they contain no credentials.

## Contract

This Task owns no operation and changes no endpoint, stream, storage, course or exercise contract. Learn uses the native public theme roles in its shared styling from the active Host. It does not negotiate themes through a new service, inspect another plugin's private DOM, or write host/theme configuration in runtime code.

## Dependencies

- [11: Mark theory as studied and see progress](11-mark-studied-progress.md), [12: Continue where the learner left off](12-continue-where-left.md) and [21: Answer single and multiple choice exercises](21-choice-exercises.md) provide the stage-2 learner states to verify together.
- [79: Stabilize the panel frame and loading](79-stabilize-panel-loading.md) provides the shared frame and fixture; [80: Stabilize library search, pages and cards](80-polish-course-library.md), [81: Restore About and program composition](81-polish-about-program.md) and [82: Restore the text lesson and outline composition](82-polish-text-lesson-outline.md) provide corrected screens.
- [83: Give DSH Learn a sidebar tab icon](83-better-sidebar-tab-icon.md) supplies the approved glyph and specimens; [84: Use native DSH motion in lists, tabs and menus](84-native-panel-motion.md) and [85: Smooth transitions between panel pages and content](85-panel-transitions.md) supply the two sets of interactions to review.

## Task 83 native sidebar handoff

The owner accepted only Learn's open-book A and chose «Да, принять и перенести замечания» at 13:07:35 MSK (10:07:35 UTC) on 2026-12-28. See the [Task 83 decision](83-better-sidebar-tab-icon.md#acceptance-criteria) and [sanitized installed matrix and frame identifiers](../../dsh-learn-roadmap-83/issues/03-approved-tab-glyph.md#installed-evidence), pinned to [the reviewed source](https://github.com/swimmwatch/dsh-learn/commit/12b1ec89f0c8dacbd89a01fad0fa1991e0022e1a) and [the installed run record](https://github.com/swimmwatch/dsh-learn/commit/49b5a8d46b215ae0a45808c6cc6f41979b7e808b). Reuse those 24 original crops as historical evidence, not as the later stage-2 run. The handoff adds no dependency, order, additional theme or implementation work before Task 86 is claimed.

- **Ticket 1 / 4 — narrow launcher:** on the actual stage-2 build, revisit Base Light, Base Dark, Claude Light and Claude Dark at the previously sampled **320 CSS px** in addition to the task's established width matrix. The DSH Learn entry was not observed on the visible guide in any of these four cells. Record the actual reachable native entry and width-dependent behavior; do not infer a passed cell from the wide case.
- **Ticket 4 / 5 — focus contrast:** remeasure the Claude Light open tab at **320 and 640 CSS px** (both 2.995346:1, below 3:1 without rounding), and the **640 CSS px** launcher in Base Light/Dark (1.453402:1 / 1.917032:1) and Claude Light/Dark (1.453402:1 / 1.904867:1).
- **Ticket 4 / 5 — semantics and axe:** revisit `nested-interactive` on all eight observed open-tab cells and the computed `DSH Learn Close` name against the visible/DOM `DSH Learn` title. Revisit `label-content-name-mismatch` on all four 640 px launcher cells, and `color-contrast` on the **Base Light and Claude Light** 640 px launcher cells. The findings were scoped to the real Learn surfaces, not attributed to a Learn defect or to a vendor; they do not represent a screen-reader speech test.

Compare Learn's descriptor/output and the actual native surfaces to locate ownership on the end-of-stage-2 build. Fix owned Learn integration only when demonstrated; if the host or a theme owns the behavior, record the observed evidence and disposition separately. No vendor CSS, private overrides, or third-party tests beyond observing Learn's real integration. This handoff is not a pass and does not replace the rest of the stage-2 acceptance plan.

## Task 82 SDK accessibility handoff

At 11:15:02 MSK (08:15:02 UTC) on 29 December 2026 the owner chose **«Да, принять и перенести»**
after the same reviewer accepted the six installed Learn corrections. See the
[Task 82 decision and receipts](82-polish-text-lesson-outline.md#owner-acceptance-and-sdk-handoff) and
[source audit record](82-polish-text-lesson-outline.md#claude-narrow-audit-targets-and-retry-disposition).
This carries evidence into the existing acceptance run only; no new blocker, theme, or early work.

- **Base Light, native syntax colors:** on SDK `0.3.0-rc.4`, axe found 12 `color-contrast`
  violations in 14 px / 400 code tokens on `#f9fafb`; two short tokens also measured below 4.5:1
  individually (overall observed 3.178–4.417:1). The corresponding scoped Base Dark audit had
  no violations or incomplete results. On the actual stage-2 build, record effective SDK/theme
  versions and rerun the same affected native code-token roles in both schemes. Record computed
  foreground/background, font size/weight, axe counts and individually measure short tokens.
  Normal-sized text passes only at 4.5:1 or above; do not round a failing value up.
- **Claude Style `0.24.0` Light, 300 px, lazy code focus:** axe targeted the second native plain
  `<pre>` before highlighting (`clientWidth` 266 px, `scrollWidth` 527 px, no `tabindex`). It was
  replaced after Tab; final focus and ArrowRight on that target were not established. Recheck
  native Tab reachability, actual horizontal scroll by keyboard and focus continuity before and
  after lazy highlighting; distinguish the actual scrollport from the replaced node.
- **Claude Style `0.24.0`, 480 px, Light and Dark, clipped token:** `elmPartiallyObscured` remained
  incomplete in both schemes. One token extended 47.11 px beyond its own `<pre>` clip; in-clip hit
  samples did not show an external overlap. Check the same token before and after native horizontal
  scrolling and compare visible paint and contrast; record whether the full token becomes readable
  and whether any other element occludes it. The prior 3.32:1 Light and 7.76:1 Dark were computed
  from flat CSS ancestry in the clip, not evidence of paint outside it.

Retain the exact version, scoped axe output, focus/scroll and token evidence, and separate SDK/theme
findings from Learn-owned defects. The sanitized historical receipt is `dsl82-narrow-error-36415275-S81Mxi`
(`sdk/upstream-syntax-contrast-draft.md` and `sdk/upstream-codeblock-accessibility-draft.md`, both
unpublished). No SDK fix, override, pass, or permission to post upstream is implied.

## Task 84 saved-source link handoff

The owner chose «Да, принять и перенести» on 29 December 2026 at 22:00:37 MSK. The [tracker handoff](https://github.com/swimmwatch/dsh-learn/issues/144#issuecomment-8196627895) links the [exact Task 84 receipt](https://github.com/swimmwatch/dsh-learn/commit/4a48bcc7597461d54aace973de02be59f6bf1b8c). That run retained 22/22 reviewed captures; the separate 640 px control witness passed focus return, competing navigation and reduced motion. In Claude Style `0.24.0` Light the saved-source dialog's «Скачать» link measured **4.09:1** (`#bf6446` on white), below **4.5:1**. The ink matches the public link alias; the winning declaration and ownership are not established.

**Tickets 4 and 5 — scoped check:** On the actual milestone build, start with this dialog at 640 CSS px in Claude Style Light. Record loaded versions, the winning declaration and effective foreground/background, and measure that same link against **4.5:1** without rounding. Fix a demonstrated Learn-owned cause at its semantic role and preserve focus return; if a shared role changes, recheck only its affected consumers. Record any external or unresolved failure separately, not as a pass. No vendor override or repeat of the 22 captures.

## Task 85 transition acceptance handoff

At **01:47:56 MSK on 30 December 2026** the owner chose **«Да, принять и перенести в DSL-86»** for
the [verified DSL-85 transitions](../../dsh-learn-roadmap-85/map.md#remaining-step-6-witnesses) on
[receipt `334457ce`](https://github.com/swimmwatch/dsh-learn/blob/334457ce8f980f6d745c7d791031deff186e97bf/.scratch/dsh-learn-roadmap-85/map.md#remaining-step-6-witnesses).
The [owner's limitation](../../dsh-learn-roadmap-85/map.md#owner-acceptance-of-the-verified-transition-scope)
does not pass the strict audit or change this Task's stage-2 screen-only scope. The
[passed mounted stale-reply test](../../../tests/client/step-material.test.tsx#L628-L658) offered
a late result after newer input and Back; the corresponding installed browser proved only
cancellation. Keep this distinct from the theme findings:

| State and existing evidence | Tickets 4 and 5: required diagnosis |
| --- | --- |
| NAV-PROGRAM, Claude Style `0.24.0` Light, **300/480/1440 CSS px**: 14 px / 400 lesson metrics `#70696b` on `#ebebeb`, **4.49156242:1** vs **4.5:1**. `browser-04` reproduced it at all three widths; `browser-05` at 300 showed the same result with `arrival:false`. The [existing metrics style](../../../packages/learn/src/client/reading/program-style.ts#L17-L20) was unchanged from the checked base. | Find the winning ink/background and state on the actual milestone build; measure without rounding. The settled observation excludes arrival paint at 300, not all other causes or Learn ownership. |
| TEXT-STEP, Base Light **1440 CSS px**, outline beside material: `browser-03` found the [DSL-82 native syntax signature](#task-82-sdk-accessibility-handoff), **12** contrast violations and **2** `shortTextContent` incomplete results on `#f9fafb`. | Match the loaded SDK and actual code-token roles to the existing DSL-82 evidence; retain the strict outcome and resolve the two incomplete nodes separately. Do not treat the passing outline audit as a passing whole-pane audit. |
| TEXT-STEP, material at **300/480 CSS px**, **Base Dark and Claude Light/Dark**: `browser-03` reported `scrollable-region-focusable`. Exact node, baseline and ownership are not established. | Identify the real scrollport and its keyboard path; test focus, scrolling and continuity in the actual state. Do not assume it is the previously observed Claude 300 `<pre>` or a vendor defect. |

Fix only demonstrated Learn-owned causes at their shared semantic or surface owner, then
recheck the affected consumers. Document native, vendor and unresolved outcomes separately,
including their effect on strict acceptance; no vendor patch, theme-specific workaround, waived
result, broader screen matrix, or replay of the retained DSL-85 pairs. The DSL-84 saved-source
link remains a separate handoff above.

## DSL-21 CHOICE visual handoff

2027-01-02 11:32:47 MSK (08:32:47 UTC) — **«Да, принять и перенести».** The [DSL-21 disposition](21-choice-exercises.md#t5-owner-disposition) assigns all exact CHOICE visual pairs and theme, contrast and focus verification to this existing Task without a pass, waiver or start. Dot reviews this handoff before the separate DSL-21 PR phase. Keep the indexed states and widths, Base Light/Dark and Claude Style Light/Dark, semantic 3:1 contrast, keyboard focus, axe and page-error requirements. Use actual matched state and data, not a cosmetic mock. The [design matrix](../../dsh-learn-roadmap-21/map.md#design-evidence) names all other pairs and references. No new Task, status change, or execution is implied.

| Reference group | Exact board IDs | Evidence and what remains |
| --- | --- | --- |
| 640 px S5 normal and S6 normal | `6355b972-e08b-8059-8008-f1051e895cfc`, `6355b972-e08b-8059-8008-f1051e8aa8c4` | The merged handoff mentions 2/6 and 4/6; the [T5 matching record](21-choice-exercises.md#t5-current-main-verification-and-exact-visual-constraint) reports 2/6 for all four 640 references, each with one completed marker. Neither statement is an agreed visual baseline. S6's async third choice differs from the verified blocking-option fixture. Reconcile both discrepancies with the exact originals and agreed synthetic input; do not falsify totals or change grading. |
| 640 px S5 loading and S6 loading | `bb65c48f-7d07-8089-8008-f32faaa62303`, `bb65c48f-7d07-8089-8008-f32fa9bf3e0e` | Same completion/count discrepancy. The verified native client delivery diagnostic has no paired image; it is not these visual comparisons. |
| 1440 px S5 loading, outline shown and hidden | `78092807-2bb1-80e8-8008-f34737c9fbe3`, `78092807-2bb1-80e8-8008-f34739555629` | Originals unverified; prior export outcomes unknown. Do not retry without reliable reconciliation, and do not substitute. |
| 1440 px S6 loading, outline shown and hidden | `78092807-2bb1-80e8-8008-f347352f1985`, `78092807-2bb1-80e8-8008-f34736c24aad` | Same limitation; across both 1440 groups, 0/4 originals verified. |

DSL-21's live grading, lost reply, Base library accessibility and client loading evidence retains its original scope. Unverified native restart, formal failure, server checking and unsent draft/order persistence are limitations in DSL-21, not functional work assigned here. No foreign or retained profile is part of this visual handoff.

## Acceptance Criteria

- [ ] Record the latest applicable compatible Claude Style version and the version that actually loads, with the exact base/Claude matrix and fixture. The historical version reports and one archived light capture are not substituted for runtime evidence.
- [ ] Learn uses common semantic roles for colors, surfaces, accents, visible borders and radii, with deliberate decisions about fixed 2/4/8/12 px radii. Its accent/state, text and boundaries remain readable and conform to the theme without targeted selectors or workarounds.
- [ ] The affected milestone 2 surfaces pass in Base and Claude Style Light/Dark at the applicable widths and handoff conditions, including the saved-source link's 4.5:1 check and the [three Task 85 findings](#task-85-transition-acceptance-handoff). Check normal, loading, empty/error/retry, focus, pressed and rapid transition states where applicable. Only prior consumers of changed shared styles get regression checks.
- [ ] The exact approved additional versions and sources were recorded and exercised as specified by the shared theme review. Vendor defects and any not-run cases are recorded separately and are not a pass.

## Testing

Use the [disposable stand](../../../docs/TEST-STAND.md) and the [Task 79 fixture](79-stabilize-panel-loading.md) extended by the completed milestone Tasks. Use focused component tests for the Learn theme-role wiring and Playwright for actual state/focus, width and transition geometry before, during and after; retain screenshots, short video/frames, contrast readings and the first failure and rerun. Pair base Light against the exact indexed boards; review base Dark and Claude Style Light/Dark in the real host, and compare the old Claude capture without treating it as the intended palette. Maintain readable text and the DSH look. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Apply [full design acceptance](../../../docs/agents/design-acceptance.md) and axe-core checks, correcting and rechecking before reporting release of the gate. Test Learn output, not the themes' internals.

## Out of Scope

No unchanged milestone 1 surfaces except affected shared-style consumers, later exercise/media screens, Penpot edits, new themes, vendor patches or workarounds, learner profile changes, or model keys. This does not replace the owner's milestone acceptance or the separate milestone refactoring Task.

## Preparation

### Facts from the project

- Fresh `origin/main` is `5cfbfdace7f059390b94c40eb14f8c448693a7e2`; DSL-11 and DSL-79–85
  are resolved there, DSL-12 and DSL-21 are not. The [stage-2 matrix and evidence plan](../../dsh-learn-roadmap-86/map.md)
  separates the shipped delta, the four handoffs, the disjoint-path gate and the held integrated lane.
  It identifies the original board roots without treating an indexed state as a runtime result.
- [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [responsive DESIGN](../../../DESIGN.md#responsive-behavior)
  and the [panel platform](../map.md#panel-platform) keep this a theme/interaction review of Learn
  output. No change to a learner operation, score, storage, route contract, vendor or host profile.
  `NAV-RESTORE` is outline retry; DSL-12's saved-place restoration has no own board, per the
  [existing source resolution](../../../docs/business-logic/library-and-navigation.md#6-противоречия-источников).
- The [DSL-79 fixture receipt](../../dsh-learn-roadmap-79/issues/01-russian-reading-fixture.md#g1-completion-receipt)
  separates the Russian native seed from controlled visual values. Reuse its input and changed
  consumers; the DSL-11 mark and lost-ack path are native evidence, not synthetic response proof.
- [Pinned sources and versions](../../dsh-learn-roadmap-86/map.md#baselines-and-approval):
  Base DSH and public UI SDK `0.3.0-rc.4`, Better Sidebar `0.36.0`, Claude Style `0.24.0` as the
  highest applicable stable candidate (registry latest `0.25.0` targets DSH/SDK `0.4.0-rc.2` or later).
  Loaded versions and extra-theme compatibility are not confirmed in this Task. No extras approved.
- [Handoff witnesses](../../dsh-learn-roadmap-86/map.md#existing-handoffs-and-attribution) keep
  native rendering, theme and Learn attribution separate. No cause or new fix is declared on the
  historical reports alone. Branch and path samples are in the [disjointness gate](../../dsh-learn-roadmap-86/map.md#paths-release-gate-and-evidence-limits).
- [Live design input](../../../docs/agents/design-acceptance.md#material): the Penpot page list
  answered, the C-13 PNG export timed out, and a bounded identity read after one reconnect timed
  out. No fresh boards were visually inspected; the editor was released. The previous approved
  pager and study receipts are usable as recorded evidence, not new live readback or acceptance.

### Decided by Dot

- No new product or domain decision taken. Existing requirements set the panel widths, evidence
  rules, owner-only extra-theme approval and gates for replacement themes. No Glossary or ADR change.
- 2026-12-30 10:50:10 UTC — **Decided by Dot, open to the owner:** apply the owner's 13:26:54 MSK
  direction to start only independent work. Missing fresh images of deferred screens do not stop
  preparation or the separate specification step after Dot reads the published plan. They do not
  release any screen change or acceptance. Before a screen ticket changes anything, require fresh,
  verified visual input for that concrete screen. Reuse originals by exact ID and revision;
  export only missing originals by the documented alternate read-only route, not another identical
  timeout. If that is unavailable, work only on independently verified screens and keep the rest
  open for final review. See the [design evidence plan](../../dsh-learn-roadmap-86/map.md#paths-release-gate-and-evidence-limits).
- The plan and evidence are for Dot's readback, not a specification. No implementation, product
  checks, port allocation, theme installation or stand work in step 2.

### Owner answers

- 2026-12-30 10:26:54 UTC (13:26:54 MSK) — «Да, давай запусти, начни делать то, что ты можешь делать».
  Apply only the independent lane recorded under Comments. Wait for actual merges of DSL-12 and
  DSL-21 for their new states and consolidated integration, product check and acceptance.
- No extra theme approval has been recorded. The procedural decision about missing originals is
  recorded under Decided by Dot; it does not waive the owner's visual acceptance.

## Specification

- [Stage-2 panel theme acceptance](../../dsh-learn-roadmap-86/spec.md) maps the applicable
  PRD scenarios, exact design groups and handoff witnesses to the independently auditable UI on
  current `main` and the held DSL-12/21 states. Both actual merges are still required for final
  integration, product checks and acceptance. No extra or substitute screen case is authorized.
- Before a particular screen change, the agent verifies current visual input, a demonstrated
  Learn-owned cause and disjoint production and test paths against fresh `main` and active
  DSL-12/21/47. This is a technical check, not an additional owner approval and not a gate on
  independent read-only checks. Missing originals use the accepted Worker batch only for the
  affected cases. Extra themes still require exact candidate verification and the existing owner
  approval before installation.

## Comments

- 2026-12-30 10:26:54 UTC (13:26:54 MSK) — The owner confirmed starting both tasks in parallel,
  with only dependent tickets held: «Да, давай запусти, начни делать то, что ты можешь делать».
  For DSL-86 this is a one-time exception to starting with incomplete inputs, not removal of
  dependencies or wider authorization. Readiness is limited to the independent work below.
- 2026-12-30 10:32:22 UTC — Claim `task-dsh-learn-roadmap-86` from
  `5cfbfdace7f059390b94c40eb14f8c448693a7e2`. Tasks 11 and 79–85 are resolved on `origin/main`;
  Tasks 12 and 21 are not merged. The `Blocked by` list stays unchanged.
  - Independent: prepare the stage-2 theme matrix and verify only screens and states already
    available on current `main`, using the existing handoffs from Tasks 82–85. Correct only
    demonstrated Learn-owned defects in non-overlapping paths. Do not edit shared files being
    changed by Tasks 12, 21 or 47. Do not expand the matrix beyond stage 2.
  - Held until both Tasks 12 and 21 have actually merged: new screens and states, final integration,
    the product run and acceptance. Early evidence is not a pass for the consolidated build.
  - Native `ordinary`: `openai-codex/gpt-6.2-sol`, `high`, confirmed. The owner's temporary route
    override applies until actual DT Gateway availability windows; `WORKFLOW.md` is unchanged.
    The other roles are unchanged and were not launched on claim: `complex` and `reviewer`
    `gpt-6.2-sol` / `xhigh`, `implementer` `gpt-6.2-sol` / `high`, `researcher`
    `gpt-6.1-terra` / `medium`, `simple` `gpt-6-luna` / `low`.
  - Claim only: no implementation or stand start. No disposable port reserved.
- 2026-12-30 UTC — Step 2 preparation plan on the fresh claim base, limited as above. Native
  `complex` `openai-codex/gpt-6.2-sol` / `xhigh` confirmed; two read-only researcher calls requested
  as `openai-codex/gpt-6.1-terra` / `medium`. No implementer or reviewer called. Live board input
  incomplete; see the documented decision under Preparation. Dot reads the pushed plan before
  dispatching the separate `/to-spec` step. No change to blockers or acceptance criteria.
- 2026-12-30 UTC — Dot accepted the full Preparation and matrix at
  `abe4b04f81726087f3a88b09cdc489db3819a6eb`. Step 3 specifies the scope and existing seams on
  refreshed base `5cfbfdace7f059390b94c40eb14f8c448693a7e2`. Native `complex`
  `openai-codex/gpt-6.2-sol` / `xhigh` confirmed. No new seam, implementation, theme installation,
  port allocation or stand operation. Next: separate ticket planning after Dot reads the spec.
- 2026-12-30 UTC — Dot accepted the [four groups and eight tickets](../../dsh-learn-roadmap-86/map.md#ticket-groups-and-dependencies)
  at `5e365bbe1d5564b99bc85b52ed0c886e1d4b5d4c` and dispatched read-only G1/01–05 and
  source-only G2/06. **Decided by Dot:** the Task's disposable root is absent, so start its
  single canonical stand with the existing `russian-reading` fixture and no model. **Disposable
  stand reservation: `43186` for DSL-86.** No listener and no other active reservation on
  this port; exclude `43180` and `43184` (active Tasks) and `43182` (retained reservation and
  unverified cleanup). Preserve other homes and keep this reservation when stopped. No change
  to the final dependencies, visuals gate, or owner profile.
- 2026-12-30 UTC — **G1 blocked at first start; 01–05 not run in the browser.** Checked head
  `bb1461b3ebfaade05336b76720da058d6ea31c80`, base `5cfbfdace7f059390b94c40eb14f8c448693a7e2`;
  Node `24.22.3`, pnpm `11.9.0`, DSH CLI `0.3.0-rc.4`. No product or test changes against that
  base. Native Claude Style `0.24.0` provisioning with scripts ignored exited `0`; 130/130
  installed files matched its archive (SHA-256
  `e98ec4a9baf98aba7a8682a30cbc477a5b90551c799bf71db82678baa576f16e`). This is installed-file
  evidence only; a peer warning was retained and no active Client skin was observed.
  - The sole `pnpm run stand start --port 43186 --with-sample-course=russian-reading` exited `1`:
    `stand home is not a fresh or verified retired PID namespace; refusing to reuse it`.
    The historical provisioning procedure creates stand data directories before the current
    [namespace guard](../../../scripts/stand.ts#L930-L950), which refuses unrecorded non-fresh data
    before packing or launch. No current Learn archive or loaded SDK/Better Sidebar/Claude receipt;
    zero product observations or matching captures. The guarded status exited `0` with `stopped`,
    `stand processes: none`; no TCP listener on `43186`. No stop, reset, retry or workaround.
    Provisioned state, evidence and reservation retained. No model call.
  - Evidence in `.local/task-runs/dsh-learn-roadmap-86/`: `g1-browser.md` (SHA-256
    `2933716e1c316cd0d520e16358a58f64fc82edccabf71b4e47a429344028526c`),
    `g1-browser/{provision,start,status}.{log,exit}`, `g1-handoff-index.md` and `g1-visual-inputs.md`.
    The visual inventory identified and hashed 126 indexed Light 2295 PNGs and 10 component sheets
    by permitted path. It does not establish a current comparison. Exact permitted paths were not
    established for the eight rev 2350 pager files, five rev 2351 desktop study/status files, or
    C-13 rev 2351. No Penpot export or visual waiver. Ticket comments retain the missed observations
    without clearing historical contrast, axe or ownership findings.
  - [G2/06](../../dsh-learn-roadmap-86/issues/06-verify-extra-themes.md#comments) is source-only:
    the three recorded releases match the pinned loader's declared range semantics, but archive
    parity, runtime load/effect, applicable asset rights and exact approval are open. All three are
    `not run`; no extras installed or approval requested. See `g2-source-research.md`.
  - Next: Dot coordinates a supported provisioning path compatible with the current namespace
    lifecycle and existing guarded browser routes before authorizing any follow-up, and obtains
    exact existing visual inputs for the affected pairs. No 07 or 08 execution. DSL-12 and DSL-21
    merges and the final product/design check still gate 08; parent and blocker list unchanged.
- 2026-12-30 UTC — **Decided by Dot:** one corrected G1 attempt, same reserved `43186`, sole
  canonical stand and named `russian-reading` fixture; initialize before provisioning Claude.
  The first root was proved owned, unused and unlaunched (guarded status `0`, no process or
  listener; same owner/device and no reference to data outside it). It was renamed atomically
  without replacement to `g1-browser/failed-first-stand` in the ignored Task evidence directory;
  the first receipt, logs and archive hashes remained unchanged. No reset or second active home.
  - At `7d35cb77006d910f19575266b116305ddf013045` (same product/test files as the first attempt),
    the one corrected start exited `0`, HTTP `401` on the owned port. The retained Learn archive
    SHA-256 is `f114f76a3916fe39a2a0de02f84934ff01ee83e3aff02719ea9b3b4e7b78a571`. Post-start
    native CLI install and file verification for the same Claude Style `0.24.0` pin both exited `0`
    (130/130 files; peer warning retained). Effective Client theme/versions were not witnessed.
  - One serial existing `russian-design-batch` / `dsl84-native-controls` pass exited `1`:
    one failed, one skipped. `openReadingSample` timed out after 12 s waiting for the exact
    «Маршрут по кварталу» button. [The runner](../../../tests/e2e/text-step-appearance.ts#L5-L13)
    expects the legacy course and [the fixture](../../../tests/fixtures/sample-course/reading-fixture.ts#L883-L904)
    seeds that course only for the unqualified sample, not the named Russian variant. The prior
    [DSL-84 witness](84-native-panel-motion.md#comments) used that unqualified sample. This accounts
    for the setup mismatch, not a confirmed product defect or reproduction of the historical link
    finding. No required 01–05 cell completed; no new width, contrast, axe, source or focus result.
  - Guarded stop and post-stop port check exited `0`; no surviving stand process or listener.
    Both states and receipts are preserved; reservation stays with DSL-86. No other launch,
    browser rerun, model call, extra-theme install or code change. See `g1-retry.md` (SHA-256
    `fa60583616736cd5223d8a50fea08108784afa74b1cc2f7ae9128d53598d4fec`) and `g1-retry/` under the
    same evidence directory for separate sanitized logs, exits and move proof.
  - Next: Dot decides whether to dispatch a scoped witness with a runner and fixture known to
    match, before any new stand action. G2 and the outstanding visual input gaps are unchanged;
    no 07 or 08, no change to Task status or blockers.
- 2026-12-30 UTC — **G1 compatible fixture: one partial browser witness; strict check failed.**
  Dot directed the existing DSL-84 scenario and its unqualified fixture, no product or runner
  changes. On `4a6d44008e570dc3d7441658ddcfc77092294ceb` (base `5cfbfdace7f059390b94c40eb14f8c448693a7e2`),
  verified that the required legacy course would be displaced by newer rows in the retained
  Russian design profile. Positively retired state was preserved whole under the ignored
  `g1-compatible-fixture/retired-before-unqualified`. One start in the same canonical slot on
  reserved `43186` with `--with-sample-course` exited `0`, HTTP `401`; Learn archive SHA-256
  `f114f76a3916fe39a2a0de02f84934ff01ee83e3aff02719ea9b3b4e7b78a571`. The initial theme CLI call
  exited `127` before pnpm, and a wrapper correction failed before DSH. The scoped CLI install
  and 130-file verification then both exited `0` with the same Claude Style `0.24.0` pin. The
  browser observed activation and restoration; no separate loaded SDK/Better Sidebar readback.
  - One serial existing `russian-design-batch` / `dsl84-native-controls` pass, exit `1` (one failed,
    one skipped; log sanitizer exit `0`). At actual width 640, all four Base/Claude Light/Dark
    source-dialog close and focus-return checks completed. The reduced-motion held/released-read
    step preserved the newer selection, focus and measured geometry after release; it does not
    prove that a stale reply was applied. The only reported strict axe failure was Claude Light:
    one saved-source download link at `4.09:1` as reported by axe (`#bf6446` on `#fff`, no incomplete
    results). The recorded colors give `4.096297269479:1` by WCAG relative luminance, below `4.5:1`.
    This reproduces the DSL-84 signature, not the winning CSS declaration, exact Russian accessible
    name or defect owner. [03](../../dsh-learn-roadmap-86/issues/03-audit-text-and-sources.md#comments)
    is partial/failed; 01 library/About, 02 program/outline, 04 native study/status and 05 native
    launcher/tab still lack the required observations. No design capture or replay.
  - Guarded stop and post-stop port check both exited `0`; no process or listener remains.
    The reservation and all evidence are retained: `g1-compatible-fixture.md` (SHA-256
    `535dfd4d59ab5d90d13cf1ba3266925e4227060b7d6782eff75aea608f51715e`) and the separate command
    logs and exits in `g1-compatible-fixture/`. No other launch, browser replay, model call,
    extra-theme installation or change to the product, tests or specification.
  - `origin/main` advanced to `6e768778237332b002b53be9e52ad3632b7439da` with PR #195 only after the
    checked base. DSL-12 and DSL-21 are still unmerged; dependent screens and final acceptance
    remain held. Dot directed the canonical export route at the next ordinary main integration,
    only for still-missing originals. No merge or export in this scoped run. G2 unchanged;
    07 and 08 not started. Next: Dot coordinates the remaining independent witnesses and exact
    design inputs without replaying the completed 640 controls.
- 2026-12-30 UTC — **Remaining G1 dispatch: image check passed; G1 stays open.** Head
  `d3105a56b40afbdf5567e38edb499ca5afaaf37b`, same packed Learn SHA-256
  `f114f76a3916fe39a2a0de02f84934ff01ee83e3aff02719ea9b3b4e7b78a571`. Reused the verified retired
  `.local/stand` on `43186` with the unqualified sample. The existing pinned Claude Style `0.24.0`
  manifest was present; no installation. One standard start, one serial `russian-design-batch` /
  `legacy-image` browser invocation and one guarded stop all exited `0`; one browser test passed,
  one unrelated smoke test skipped. No remaining process or port listener. No reset, model call,
  visual export, board replay or repeat of the 640 source-dialog case.

| G1 | Passed, failed or pending |
| --- | --- |
| [01](../../dsh-learn-roadmap-86/issues/01-audit-library-about.md) | **Pending independently.** Current named-fixture list/About paging, loading/empty/refusal/Retry, Back and focus/geometry were not exercised on the retained legacy profile. The ordinary named-fixture product runner is port-bound to `43182`; indexed phases need matching fixture data and exact visual inputs for pairs. |
| [02](../../dsh-learn-roadmap-86/issues/02-audit-program-outline.md) | **Pending independently.** Program/outline state, retained-step Retry and transitions not witnessed. Exact narrow recovery and settled Claude Light metrics rails are not available on the reserved `43186`; no historical measurement carried forward as a pass. |
| [03](../../dsh-learn-roadmap-86/issues/03-audit-text-and-sources.md#comments) | **Partial, strict failure retained.** Passed one 640 CSS px light-scheme legacy image case: ordinary native GET and decoded 120×80 image, then controlled refusal/Retry with stable shared geometry. Skin identity not asserted; not a Base Light pair or contrast pass. Prior four-mode 640 dialog focus checks stand; Claude Light download-link contrast remains `4.09:1` against `4.5:1`. Syntax, short nodes, lazy scrolling, clipping, scroll-focus and other material states remain open. |
| [04](../../dsh-learn-roadmap-86/issues/04-audit-study-progress.md) | **Pending independently.** No genuine native mark/progress or lost acknowledgement/status observation. Historical dedicated runner stayed local; the mounted contract is not an installed write or recovery witness. |
| [05](../../dsh-learn-roadmap-86/issues/05-audit-sidebar-entry.md) | **Pending independently.** No native launcher/tab reachability, names, focus or axe at 320/640; the dedicated observation is bound to `43184` and does not provide the full sweep. |

- The source-only cascade audit identifies a concrete theme candidate: Claude Style's global
  plain-anchor `color: var(--dsw-alias-link)` selector is more specific than the Learn link rule if
  both match. Learn supplies the anchor and requests primary label ink; the SDK modal owns the body
  portal and consumes `--dsw-alias-bg-layer-2` for the card. The exact Claude Light palette provides
  `#bf6446` link ink and a white layer. The browser receipt contains computed colors, not the matched
  winning declarations or exact Russian accessible name. **Runtime owner unresolved; theme is the
  strongest candidate.** No proven Learn/SDK defect, CSS change or vendor workaround.
- Separate dependency hold: **DSL-12** new Continue, saved place/restore and draft states;
  **DSL-21** choice selection/draft/submit/checking/feedback/recovery. The above shipped screens are
  not held by either Task. Both merges remain necessary for new states and integrated acceptance.
  No G2 change or 07/08 start. `origin/main` remains `6e768778237332b002b53be9e52ad3632b7439da`;
  no ordinary main integration or export during this dispatch.
- Task-local evidence: `g1-remaining.md` (SHA-256
  `3f080beaa9d024be6c1df374c401d578d160ba38ac298dc32719dc236026dbd3`), stage logs/exits and
  `legacy-image-t12.json` in `g1-remaining/`, and `g1-remaining-source-audit.md` (SHA-256
  `81665728846b9453a2ff2f0be391b864900a1f37cca004d4fef43e9a211e49a7`). All five tickets remain
  open. Next: Dot coordinates compatible guarded routes and still-missing exact originals, without
  replaying the completed cases; capture matched-rule evidence only if a later scope calls for it.
- 2026-12-30 UTC — **Operational G1 audit, first pass.** Dot approved narrowly scoped Playwright
  scenarios for the remaining shipped screens on the existing `43186` stand. Base `5cfbfdace`,
  head `f8371938` plus the exact test diff `g1-operational-tested.diff` (SHA-256
  `cc4160b0168144875b22f1c2d561537f573b003a200b05239e66f4475d8881ad`). No production, design,
  stand lifecycle or safety guard change. One ordinary start with named `russian-reading` on the
  retained profile added the supported courses without removing the bare fixture; HTTP `401`,
  start exit `0`. The already installed Claude Style `0.24.0` pin was not reinstalled.
  - One stock `stand:browser` invocation with the `dsl86-g1-operational` witness finished
    **5 passed, 2 failed, 1 skipped**, exit `1`: 640 px Base Light paging/search, About/Back and
    Program/outline Retry passed; Claude Light Program metrics passed on white at 300/480/1440
    (not the historical off-white cell). One exact native study POST was acknowledged and fresh
    reads confirmed the same studied edition, `1%` progress and `0` points. Do not replay that
    write. See [01](../../dsh-learn-roadmap-86/issues/01-audit-library-about.md#comments),
    [02](../../dsh-learn-roadmap-86/issues/02-audit-program-outline.md#comments) and
    [04](../../dsh-learn-roadmap-86/issues/04-audit-study-progress.md#comments) for scope limits.
  - [03](../../dsh-learn-roadmap-86/issues/03-audit-text-and-sources.md#comments): exact Russian
    `Скачать: field-notes.pdf` at Claude Light 640, transparent anchor above the painted white
    card, `#bf6446` on `#fff`, unrounded `4.0962972694792:1` below `4.5:1`. A matched rule from the
    identified Claude stylesheet resolves to this ink and outranks the Learn primary-label
    candidate, but two same-ranked protocol records and an unsupported background competitor left
    both emitted winners null. [05](../../dsh-learn-roadmap-86/issues/05-audit-sidebar-entry.md#comments)
    first failed on its incorrectly nested relative locator; no product finding on launcher or tab.
  - All seven theme lifecycle receipts show restoration; no page/console errors. Guarded stop and
    post-stop listener check exited `0`. `g1-operational.md` (SHA-256
    `7a5f4adc0f252f8a5de6d292cf93fe421c2d1f2b7f81016f71c7212c7cada90f`) records the 35 retained
    JSON files and separate sanitized commands/results. Locked offline `pnpm run check` on this
    test diff exited `0`: 3333 passed, three skipped, 174 stand checks passed. No approved original
    recaptured, no visual pair accepted, no extra theme or model calls. All tickets stay open;
    dependent DSL-12/21 states and G2/G3/G4 are outside this run. Follow-up is limited to 03/05.
- 2026-12-30 UTC — The corrected `dsl86-g1-unresolved` witness registers only 03/05. Its first
  standard start with the named sample exited `1`: `unhealthy start: a DSH entry did not activate`.
  Browser not run; guarded stop and post-stop port check both exited `0`. No new browser result.
  See `g1-operational-followup.md` (SHA-256
  `8d251789945c1f7de72dd0fd83ced6462903d2b9e2c6dc611e00d10fc453324a`). The sanitized startup message
  did not name the failing entry. The confirmed Python mark persists outside the named seed's
  exact expected inventory: the [fixture revalidates every occupied slot](../../../tests/fixtures/sample-course/reading-fixture.ts#L508-L535)
  under each named course and rejects additional records. This is a concrete fixture conflict
  after a native write, not proof of a Learn startup defect. Next method: use only the ordinary
  unqualified fixture for the two remaining witnesses on the same retired profile; preserve the
  existing mark and all named records, and do not register or rerun 04.
- 2026-12-30 14:39 UTC (17:39 MSK) — **Paused by the owner** for HomeLab Worker shutdown; not
  cancelled or resolved. Starting checkpoint `f8371938677f7b292e8d27405633ec4380402664` on
  `task-dsh-learn-roadmap-86`; retain only the audited test changes and these evidence records.
  The current files are `tests/e2e/stand.spec.ts` (SHA-256
  `90b5bb718c6ec3630a076de95e1fabb9febd355e8484c99e352c59dec152e2f3`) and
  `tests/e2e/dsl86-g1-audit.ts` (SHA-256
  `589af9bf99ae348e9285fd01a81236575c11fa2676f0b4136e052149d9767b1a`). The earlier exact diff and
  operational receipts remain separate. No ticket is resolved (0/8): 01/02/04 have passing
  subsets; 03 has a confirmed contrast failure and incomplete CSS attribution; 05 has an
  unverified runtime result after the locator correction. The single study write was acknowledged
  and read back; do not repeat it or reset the profile. No product, design, blocker or criterion
  change. DSL-12/21-dependent states, exact visual gaps, G2, correction and final acceptance remain
  open. At the next explicit owner instruction, verify the retained stand and evidence first;
  continue only the incomplete 03/05 witness on reserved `43186`, using the bare fixture if it
  has not produced a terminal result, without recapture, new environment, repeat of 04 or merge.
  Shutdown confirmation: the executor had not started the bare follow-up or its browser check.
  The last guarded stop and listener check both exited `0`; no stand process or `43186` listener
  remained. Retain the canonical profile, previous failed startup receipt, and all prior evidence.
  The bounded pre-push message check timed out, so keep this checkpoint local; no push began.
- 2026-12-30 18:54 UTC (21:54 MSK) — **Resumed** on the owner's explicit instruction from local
  `e2942fc69c687deb46996fe9519b77cc1c8016df`. The task branch on `origin` is still at `f8371938`;
  there is no open Task PR or branch CI record. `origin/main` is `6e768778`; DSL-12 and DSL-21
  have not merged. The reviewed witness file hashes and prior receipts match; no bare follow-up
  result exists. Continue only the first unrun 03/05 witness in the retained canonical `43186`
  stand with the unqualified sample. Preserve the native 04 mark and all prior results, with no
  replay, test expansion, extra theme, model call, reset, merge or dependent acceptance.
- 2026-12-30 UTC — **First unrun 03/05 follow-up executed; strict check failed.** Tested head
  `5bcf4cb9e0f7868d7aac7194cb3f7f61aaa32859` on the same retained `43186` profile, with the
  reviewed test hashes unchanged. One start with the unqualified sample passed its health check
  (exit `0`). The stock `dsl86-g1-unresolved` selection exited `1`: two failed, one stock skip.
  It did not register 01/02/04. No second study write or replay of accepted witnesses.
  - [03](../../dsh-learn-roadmap-86/issues/03-audit-text-and-sources.md#comments): Claude Style's
    installed Light plain-anchor rule is the winning ink declaration; the native card's winning
    background consumes the layer-2 alias, and its stylesheet package owner was not read back.
    The Russian link remains below threshold (`4.0962972694792:1` vs `4.5:1`). No Learn fix.
  - [05](../../dsh-learn-roadmap-86/issues/05-audit-sidebar-entry.md#comments): actual glyph and
    wide reopening witnessed, but scoped tab name/axe, launcher name/focus, Claude Light tab focus
    and narrow Guide/More reachability failed; exact counts, paint and closed widths recorded in
    the ticket. No Learn-owned cause established from the native rendered specimens.
  - Guarded stop and post-stop `43186` listener check exited `0`; no surviving process or listener.
    `g1-operational-followup-bare.md` (SHA-256
    `b8457fd7f38932ee22861f025537eb19ea7db16822e492fc1c744fe4b2d5f03e`) records separate sanitized
    command receipts and 29 scoped JSON files; prior evidence and profile are retained. No test,
    source or design changes, extra theme, model call, reset or merge in this dispatch.
  - Progress stays `0/8`: passing subsets of 01/02/04 stand, 03/05 have open failures, and no new
    visual pairs are accepted. Next: route the demonstrated contrast and native sidebar findings
    for ownership/disposition, without another identical run or an external patch. Further
    dependent work and final acceptance remain gated by both DSL-12 and DSL-21 merges.
- 2026-12-30 UTC — Read-only disposition from `ac9d707a`; results stay failed, progress `0/8`.
  Added unpublished English drafts for [Claude Style](../../dsh-learn-roadmap-86/issues/03-audit-text-and-sources.md#draft-vendor-report--claude-style)
  and [native sidebar triage](../../dsh-learn-roadmap-86/issues/05-audit-sidebar-entry.md#draft-native-sidebar-triage-report).
  The winning download-link ink belongs to Claude Style. For the sidebar, source owners of the
  descriptor, guide button/layout/focus declaration and native tab/close structure are identified;
  exact runtime causes of the axe/paint/narrow-entry failures are not assigned to a package.
  [06](../../dsh-learn-roadmap-86/issues/06-verify-extra-themes.md#conditional-minimum-shortlist-for-an-owner-decision)
  records the exact source candidates and conditional minimum shortlist. None is eligible for
  installation or 08; only engine-range admission was established. No external report submitted,
  no browser/04 replay, extra theme installed, visual original needed for this read-only step or
  export performed. No 07/08 or DSL-12/21 integration. Next: owner decides whether to send the drafts;
  seek an exact theme choice only after the remaining D6 checks.
- 2026-12-30 UTC — [G2/06 exact archive audit](../../dsh-learn-roadmap-86/issues/06-verify-extra-themes.md#exact-archive-verification-for-the-two-shortlisted-releases):
  Gruvbox `0.2.0` matched `15/15` files and Brutal Garden `1.3.0` matched `26/26` against their
  registry source revisions, with matching registry SHA-512 integrity. Static engine/dependency
  contracts and applicable code/ported-material MIT notices were checked. Actual load and effects
  and individual bundled image rights remain unverified. Proposed one ready 640 px cell per
  candidate: Gruvbox Dark Medium All Courses first; Brutal Garden Light Python Program only to
  cover the distinct geometry case. Both remain `not run`, with no install, package execution,
  choice requested, or 08 handoff. Liquid Pistachio was not accessed. Exact read-only receipt:
  `g2-archive-verification.md` (SHA-256
  `db15c826facd1f53eac0644b1da6a3357b8a27548132cb449f31f058505809d7`) and `g2-archive/`.
  No draft sent, browser/04 replay, external change, merge, or progress/status change; DSL-12/21
  still gate dependent work and final acceptance.
- 2026-12-30 21:59:08 and 21:59:34 UTC (2026-12-31 00:59:08 and 00:59:34 MSK) — **Owner approved**
  one independent Gruvbox check on the existing Task-owned disposable `43186` stand:
  «Ну да, в чём проблема? Именно в чём блокер?» / «Ну да, давай, я же говорил тебе не останавливаться.»
  Scope: only the byte-verified npm `dsh-theme-gruvbox@0.2.0` archive from source
  `a7935b9ed50a4b2e9e1bc0ec4e255dbdddb487f1` (15/15, matching registry SHA-512), Dark Medium,
  ready All Courses, actual Learn pane 640 CSS px. Verify activation, list/pager readability and
  geometry, retain safe panel evidence, and restore only the Task-owned state. This is permission
  for that single check, not an installed verdict or a visual waiver. No Brutal Garden, Liquid
  Pistachio, vendor assets, model, external submission, 04 replay or integrated acceptance.
- 2026-12-30 UTC — [One approved Gruvbox attempt](../../dsh-learn-roadmap-86/issues/06-verify-extra-themes.md#approved-gruvbox-attempt--failed-before-activation):
  on `e255af7486eb033478e82beb887a9fb18118648b` plus the exact opt-in test changes, the verified
  archived package installed (exit `0`; 15/15 files matched). The sole bare start reported ready,
  with HTTP `401` and the owned `43186` listener verified. The command's exit is unrecorded; a
  capture-shell error exited `127` after launch. Browser exit `1`: one failed, one stock skip.
  The modal mask blocked opening the sidebar before theme activation or list/pager measurements.
  No theme setting was changed; no panel screenshot was produced. Do not assign this setup
  failure to Learn, Gruvbox or the SDK without evidence. The exact focused test files were
  `tests/e2e/stand.spec.ts` (SHA-256 `2cd568eae04d47439eddd7d3beb8ea56c6e5e59d841666710e70a52664abc14e`)
  and `tests/e2e/dsl86-g1-audit.ts` (SHA-256
  `0588d196737c3922185e530c567e1e6614980640ab70cebe5433e727f6a463de`). Focused format, lint,
  typecheck and opt-in collection passed; no new aggregate or browser-pass claim.
  Scoped removal and guarded stop exited `0`; Gruvbox was verified absent and `43186` free.
  Receipt `g2-gruvbox-640.md` (SHA-256
  `466a5a4527c486e378254064da9d5c8534a6786a4aacb864a5d2aa6d89015aca`) and sanitized logs are retained.
  Next: resume at the modal/sidebar setup only in a later scoped check, not an identical rerun.
  The single attempt is spent, 06 remains open, 03/05 failures and the one native 04 mark stand.
  Other themes, dependent DSL-12/21 integration, 08 and final acceptance remain held.
- 2026-12-30 UTC — [Gruvbox Dark Medium actual result](../../dsh-learn-roadmap-86/issues/06-verify-extra-themes.md#dark-medium-result-at-640-css-px):
  the known onboarding Close cleared the modal. The first corrected run then failed before
  activation on the test-only System palette parse assumption; see `g2-gruvbox-640-onboarding.md`
  (SHA-256 `fba600d7a602ad4211cfe8ae83f35180d506d021f28fc90a2eedbd6d43f5f6d3`). The next scoped
  run on `f0227bc3` plus those test-only corrections reached the approved cell once.
  Start and exact pinned install exited `0`; installed files matched 15/15. Active Dark Medium,
  actual 640 CSS px ready All Courses, pages `1 → 2 → 1`, stable measured geometry and the five
  scoped contrast samples were witnessed. Browser still exited `1` on the synthetic-content
  screenshot guard: no PNG; no separate axe evidence retained. No capture bypass or replay.
  System restored; native removal of only Gruvbox and guarded stop exited `0`; `43186` free.
  Receipt `g2-gruvbox-640-system.md` (SHA-256
  `49004f1ca6b8e4a77e7901d2e2f47c87491a7e738aa86d4b673ca270eb8f0520`) includes the safe JSON and
  test hashes. No product, external theme, native 04 mark, or dependent changes. 06 remains open;
  no new theme or duplicate witness. Exact safe visual evidence remains pending; DSL-12/21
  still gate 08 and final acceptance.
- 2026-12-30 UTC — [G2/06 capture disposition](../../dsh-learn-roadmap-86/issues/06-verify-extra-themes.md#capture-refusal-disposition-and-08-handoff):
  safe retained metadata proves rejection before `screenshot`, not which individual guard failed.
  No exact ownership of the historical crop could be confirmed. Screenshot and standalone axe
  evidence are not separate 06 criteria; no new run, guard change, image or unknown-content read.
  Hand off the exact approved Gruvbox Dark Medium ready All Courses 640 cell and its verified
  functional subset for later 08, with the original exit `1` and visual/accessibility gaps intact.
  Only the approval/disposition criterion is checked; 06 and the Task stay open. Brutal Garden
  remains not run; Liquid Pistachio remains deferred. No theme or profile change, and no 08 work
  before both DSL-12 and DSL-21 actually merge.
- 2027-01-01 14:19:53 UTC (17:19:53 MSK) — **DSL-12 owner handoff:** «Да, принять и перенести
  визуальную проверку». Under [Reconciling the open Tasks](../../../WORKFLOW.md#reconciling-the-open-tasks),
  carry this forward as input to the existing [08 held states](../../dsh-learn-roadmap-86/issues/08-verify-integrated-stage-two.md#inputs-and-exact-held-states).
  It adds neither a ticket nor an early check, and changes no status, requirement, fixture,
  safeguard, review gate or blocker. The owner accepted DSL-12's native Archive limitation;
  Archive did not prove deletion. **Deletion is not transferred as a DSL-86 feature.**
  - **Historical DSL-12 evidence only:** the published [Step 6 record](https://github.com/swimmwatch/dsh-learn/blob/ddc7f44648ec39d1c25aefd3be10825d5c4e3a29/.scratch/dsh-learn-roadmap/issues/12-continue-where-left.md#L263-L270)
    identifies the passing authentic restore witness on `a87d51c6228a159687bfeb977579897b389703fd`
    (native draft acknowledgement, same-profile restart, exact restore and unchanged learning
    measures), and the separate strict Base Light/Dark pass on `5ea44856349ad296f4989d035b37e70ce4fed3df`
    (actual pane 647 × 862). The guarded candidate `2834564cbf1234e7c233d94068190c745da6cb46`
    passed the locked gate on historical base `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862`:
    **3,989 passed**, three skipped, **100% branches**, 181 offline stand checks passed.
    None of these receipts proves the consolidated stage-2 build.
  - **Transferred visual matrix — 0 passed, 0 failed, 16 not run.** The guarded browser command
    itself exited `1` at native sign-in: the fresh context tried `native-session-create` and the
    guard stopped the request before dispatch. No painted theme, Claude Style `0.24.0` activation, or
    visual comparison was verified. Verified package presence alone is not activation.

    | Mode | 300 CSS px | 480 CSS px | 640 CSS px | 1440 CSS px |
    | --- | --- | --- | --- | --- |
    | Base Light | Unverified | Unverified | Unverified | Unverified |
    | Base Dark | Unverified | Unverified | Unverified | Unverified |
    | Claude Style Light | Unverified | Unverified | Unverified | Unverified |
    | Claude Style Dark | Unverified | Unverified | Unverified | Unverified |

  - **States and fixture:** the [pinned witness's matrix inventory](https://github.com/swimmwatch/dsh-learn/blob/2834564cbf1234e7c233d94068190c745da6cb46/tests/e2e/stand.spec.ts#L3785-L3816)
    lists My Learning and All Courses (including Continue), About and Program ready/pending/refusal,
    reading with the exact restored step/draft, and outline where applicable. None of its 160
    planned surface observations ran. Its [wide outline guard](https://github.com/swimmwatch/dsh-learn/blob/2834564cbf1234e7c233d94068190c745da6cb46/tests/e2e/stand.spec.ts#L3921-L3936)
    would leave the 1440 outline unopened rather than change the saved preference. Retain the
    existing DSL-12 draft-error scope (C-12 save-error fragment only) in 08 as unverified, not as
    an additional executed cell. Use the existing approved Russian reading fixture and retained
    synthetic conversation with the saved Python exercise and draft, following the [pinned route](https://github.com/swimmwatch/dsh-learn/blob/2834564cbf1234e7c233d94068190c745da6cb46/tests/e2e/stand.spec.ts#L3647-L3760)
    and the existing [board/contract mapping](../../dsh-learn-roadmap-86/map.md#matrix-and-fixture).
    Base Light comparisons still need exact same-state originals; restored place has no separate
    board. Keep the existing no-create guard; do not copy private profile state or borrow a port.
  - **Receipt boundary:** the published source names `t5/outcome.md`,
    `t5/compact-continue-method/`, `t5/remaining-matrix/guarded-live/`, and
    `t5/remaining-matrix-preflight.md` under DSL-12's ignored Task evidence. Those exact sanitized
    run artifacts are not available in this checkout. Through Dot, request the sanitized guarded
    matrix receipt and the verified retained-conversation entry/fixture reference for 08; do not
    open another worktree or infer successful admission. No test, stand, theme install, model or
    merge ran for this handoff. Consolidated verification waits for both actual DSL-12/DSL-21
    merges on `main` and their verified lasting integration.
- 2027-01-02 08:32:47 UTC (11:32:47 MSK) — **DSL-21 owner handoff:** «Да, принять и перенести»
  applies to DSL-21. Under [Reconciling the open Tasks](../../../WORKFLOW.md#reconciling-the-open-tasks),
  carry only the outstanding exact CHOICE visual work into the existing
  [08 held states](../../dsh-learn-roadmap-86/issues/08-verify-integrated-stage-two.md#inputs-and-exact-held-states).
  The owner accepted DSL-21's demonstrated functionality with its explicit unverified live
  limits, not the visuals. The [published T5 record](https://github.com/swimmwatch/dsh-learn/blob/36f4fea5ae5a4899b803d1ea15d713f0936c53e9/.scratch/dsh-learn-roadmap/issues/21-choice-exercises.md#t5-evidence-boundary--waiting-for-the-owner)
  is the prior evidence boundary, not a consolidated stage-2 pass or a transfer of those limits.
  - **Entire transferred CHOICE visual matrix — unverified.** Use the [pinned indexed design evidence](https://github.com/swimmwatch/dsh-learn/blob/36f4fea5ae5a4899b803d1ea15d713f0936c53e9/.scratch/dsh-learn-roadmap-21/map.md#design-evidence)
    and the existing [DSL-86 state mapping](../../dsh-learn-roadmap-86/spec.md#acceptance-mapping).
    The source records 34 inspected Light originals and four outstanding loading roots; original
    inspection is not an installed comparison. For S5 single and S6 multiple choice at applicable
    300/480/640/1440 CSS px, keep every indexed same-state pair and all four installed modes: Base
    Light/Dark and Claude Style Light/Dark, including keyboard focus, contrast and scoped axe.
    Carry normal/ready, selected and saved draft, required feedback, submit/checking, graded
    feedback and scoring (incorrect, partial, correct and zero-point), load/check pending,
    save/submit refusal, check failure, retained selection and recovery as applicable. Preserve
    the indexed outline shown/hidden variants and the existing component/contract references
    for states without a full board; do not invent pairs. No CHOICE visual or theme case is accepted.
  - **Four inspected 640 px originals are not a matching reference.** They show 2/6 completions
    but only one completed marker; the S6 original's third option is correct/async, while the
    verified two-part/two-point native fixture uses a blocking third option. See the [published
    reference discrepancy](https://github.com/swimmwatch/dsh-learn/blob/36f4fea5ae5a4899b803d1ea15d713f0936c53e9/.scratch/dsh-learn-roadmap/issues/21-choice-exercises.md#t5-current-main-verification-and-exact-visual-constraint)
    and its Task-local `t5/matching-native-640.md` receipt. Through Dot, confirm the authoritative
    agreed original and matching approved real synthetic fixture before any comparison. Do not
    simulate progress, relabel the option or change the confirmed grading rule to force a match.
  - **Separate four 1440 px `Pending / task-fetch` originals — 0/4 verified**, all on page
    `6355b972-e08b-8059-8008-f10543f0f470`. Prior export outcomes remain unknown. Reconcile the
    exact saved manifest/request receipts through Dot before considering any export: no blind
    retry, substitute width or inferred successful export.

    | Outline | S5 single root | S6 multiple root |
    | --- | --- | --- |
    | Shown | `78092807-2bb1-80e8-8008-f34737c9fbe3` | `78092807-2bb1-80e8-8008-f347352f1985` |
    | Hidden | `78092807-2bb1-80e8-8008-f34739555629` | `78092807-2bb1-80e8-8008-f34736c24aad` |

  - **Live limits remain in DSL-21, accepted as unverified, not transferred:** restart during
    confirmed checking, genuine terminal failure without spending an attempt, short/long server
    checking and retry/retained choice and Next, and unsent choice/order persistence across live
    reload or restart. The earlier held client reads do not measure server checking. No new
    functional scope, waiver, or acceptance is inferred from this handoff.
  - For later 08, request through Dot the sanitized 640 matching receipt and original IDs,
    the 1440 export outcome/manifest for those exact roots, and the agreed native fixture
    reference. The source also names `design/prepare-originals.tsv` for original dimensions and
    digests. The referenced Task-local artifacts were not accessed here. Use neutral labels,
    relative paths and synthetic data; do not copy any profile or private data. This entry leaves
    the DSL-12 handoff, statuses, dependencies and criteria unchanged. No check, export, stand,
    install, new task or merge. 08 remains held until both actual merges and verified lasting
    integration, including DSL-21.
- 2027-01-02 UTC — **Current-main reconciliation; proceed with G1 first.** Both dependency Tasks
  are `resolved` on `origin/main` `cda513409a890bb879fa325cafbda5077962b369`: [DSL-12 PR #200](https://github.com/swimmwatch/dsh-learn/pull/200)
  merged as `8203b0bd9b9ee65e6e4b90066a23de04f0e34d87`; [DSL-21 PR #202](https://github.com/swimmwatch/dsh-learn/pull/202)
  merged at current main. Both exact PR heads had CI 5/5; the checked DSL-21 head
  `f7e40ba4d719b92d405645939cf0cf7f129f2fd0` and current main have no file differences.
  Dot supplied the verified lasting receipts (DSL-12 previously; DSL-21 update and status exit
  `0`, 30.938 s update, `dsh-learn-006e0d4d6ab8.tgz`, HTTP `401`). No lasting operation here.
  - Main integrated into the own branch at `ee3a544b06792b152cefdaad50ff94d90a6d8580`. Both sides
    of the `tests/e2e/stand.spec.ts` conflict were preserved: separate DSL-86/Gruvbox and native
    reading/choice registrations, with all opt-out conditions retained. Product, scripts,
    package and lockfile match main. No Task status, ownership, prior receipt or blocker list
    changed. Typecheck, scoped ESLint/format, and default, DSL-86 03/05-only, Gruvbox-only and
    DSL-21 transition collection succeeded without browser execution. Exact logs and exits:
    `.local/task-runs/dsh-learn-roadmap-86/main-cda51340/`. These are integration checks, not
    installed product results. Progress remains **0/8** (G1 0/5, 06–08 each open).
  - **First unfinished:** reconcile the existing 01 ready list/About evidence against changed
    consumers on this base, starting with the existing focused mounted read states. Only an
    affected, eligible current native read witness may follow; do not replay 04's real mark or
    substitute the historical 17-course profile for an exact matching visual fixture. Keep
    02/04's previous passed subsets, 03/05's failures, and Gruvbox's verified functional subset
    as historical receipts. No new theme approval or repeat merely for a screenshot.
  - `main-cda51340/design-inputs.md` reconciles the known references. Exact pager rev 2350 and
    study/status and C-13 rev 2351 originals still need permitted copies or sanitized manifests
    through Dot. For the later CHOICE check, request the authoritative 640 reference and matching
    synthetic fixture plus ID-specific earlier export dispositions for the four 1440 roots;
    outcomes are still unknown, 0/4 originals verified, so no export. Keep the 16 unrun DSL-12
    visual cells and all unverified CHOICE pairs separate from native historical evidence.
  - **07 before 08:** no patch for the identified Claude-owned link ink or unresolved native
    sidebar findings. A correction requires a current Learn-owned failure, matching input and
    disjoint paths. 06's exact Gruvbox approval/disposition stands; other candidates are not
    approved or executed. The dependency merges remove only that prerequisite: do not enter 08
    until G1/07 and the affected evidence gates are addressed. No PR or merge of DSL-86 to main.
  - **Current 01 checkpoint:** the first mounted read-state command ran against stale generated
    Remote descriptors and exited `1` (7 passed, 19 failed in fixture registration). The ordinary
    current build regenerated those descriptors without a tracked edit; rerunning the same two
    files exited `0`, 26/26. This is a mounted test/fixture recovery, not a visual pass or a Learn
    defect. Preserve both exact outputs and exits under `main-cda51340/` as
    `g1-01-mounted.*`, `build-current.*`, and `g1-01-mounted-rebuilt.*`.
  - **Current installed witness boundary:** `main-cda51340/g1-delta.md` identifies the existing
    board-free `native-material-only` rail for a missing 03 observation, not an 04 replay or a
    visual pair. The strict 43186 binding does not prove a named seed is required: the bare and
    named options use the same Web arguments; their seed selection differs separately. However,
    current storage moves from generation `11` to `21` and a supported older-profile open can
    recover records and write a new stamp. Do not treat this as read-only use of the retained
    historical stand or risk the confirmed mark. Prove a safe supported current-build fixture and
    ordinary lifecycle before a live run; no reset, cross-port launch, new environment, synthetic
    write or guard weakening was used here.
  - **Integration check and review:** the locked `pnpm run check` completed on the merged code,
    exit `0` (4,187 Node/Client passed, 3 skipped, 16,551/16,551 branches, 184 offline stand
    helpers passed). `main-cda51340/locked-aggregate.{stdout,stderr,exit}` preserves the result.
    Independent review approved the conflict resolution and confirmed that the generation-11
    profile cannot be opened on 21 without recovery and the stamp write. Neither the review nor
    offline green covers an installed audit, 06 evidence, or consolidated stage 2. For the next
    authorized live step, recommend the stock runner with the approved current Russian fixture
    in a fresh DSL-86-owned disposable profile on its reserved port, preserving the old profile
    and native mark untouched. Dot must confirm a supported placement that does not reset or
    reuse the retained profile. The 640 CHOICE count disagreement is recorded above without
    choosing a value; it remains a separate future comparison input.
- 2027-01-02 UTC — **G1 clean placement accepted and exercised.** In the same Task, Dot approved
  a separate exact-source worktree `dsl86-g1-current-audit` at `f2409e4334fe12fc90ca3b29f6eda9ac9f816d57`.
  Its initial `.local/stand` was absent, and the reserved 43186 had no listener. The original
  generation-11 profile, native mark and receipts were not opened, moved, copied or upgraded.
  Frozen install passed. Stock `stand start --port 43186 --with-sample-course=russian-reading`
  exited `0` in 32.47 s; owned status exited `0`, unauthenticated loopback returned HTTP `401`.
  DSH/SDK `0.3.0-rc.4`, stock Better Sidebar `0.36.0` pin; Learn archive
  `dsh-learn-006e0d4d6ab8.tgz` SHA-256 `006e0d4d6ab87c4199f4ac7b4919903d68f4b7b9a0ac82aa14100d4c4b66a77b`
  matches the checked product. No model or credential import. This establishes server setup,
  not visual matches or a total-course observation.
  - The existing G1 native toggle requires Claude even for the Base witnesses. Only the exact
    previously approved Claude Style `0.24.0` archive was admitted (SHA-256
    `e98ec4a9baf98aba7a8682a30cbc477a5b90551c799bf71db82678baa576f16e`, 130/130 matched).
    The first isolation call exited `1` before the installer (missing forbidden-root argument);
    the corrected isolated add with scripts ignored exited `0`. Package presence is not paint.
  - Chromium 146, stock sandbox and capture settings. Only 01 About/Back and 02 Program/outline
    were selected. The first command exited `1`: both cases stopped at the inert Russian workspace
    chooser before opening Learn, with no page or console errors. No read witness or 04 run.
    Full first stdout/stderr were lost to runner output-directory cleanup; preserve the exit,
    time, diagnostic files and sanitized summary separately. The narrowly reviewed correction
    reuses DSL-21's existing exact native Preview acknowledgement ahead of the same workspace
    picker. No change to a product, fixture, guard, capture or test selection.
  - **One corrected run, exit `0`, 2/2 (09:42:38–09:43:11 UTC).** Actual Base Light 640:
    **01** exact synthetic Python search and native About, six topics; Back retained query and
    opener focus, scroll `0 → 0`; controlled description wait/refusal and exact native Retry.
    **02** six modules, 18 lessons; controlled Program wait/refusal and outline-only Retry
    retained the selected lesson and the same material node, with zero extra step reads in that
    recovery window. Both diagnostic lists empty and both native theme lifecycle receipts show
    restoration to initially enabled Claude. These are functional no-capture checks; no new
    Claude contrast/layout result. Opening material may save place in the fresh fixture, but
    neither selected scenario invokes a study mark. No DSL-12 restore or DSL-21 Choice case ran.
    Reference `g1-f2409e43/` and `corrected-run-094238/` in the preserved auxiliary worktree;
    the separate `browser-corrected/` logs and test-owned JSON are retained. The test-only
    correction passed types, format, scoped ESLint and independent review.
  - **Unrun boundaries:** the fresh named fixture is specified as 13 courses; the existing 01
    paging test requires the mixed set of 17 and `5/5/5/2`. It was not invoked. Do not mask the
    mismatch or infer an observed total. The board-free 03 stock scene opens displayed material
    but requires zero non-read operations; current Learn can persist `saveLastPlace` on that
    opening. Do not override that observer. The historical 03 saved-link/05 entry findings are
    retained; their Learn entry/link sources did not change and neither case was repeated here.
  - Exact pager rev 2350 and study/status/C-13 rev 2351 originals or sanitized manifests still
    needed via Dot. No substitution, matching visual credit, or export. Future CHOICE 640 still
    needs the agreed source and fixture, and four 1440 requests still need exact prior outcome
    receipts (0/4 originals verified). No 06 reopening, 07 edit, 08 run, PR or merge. Ordinary
    `stand stop` and `status` exited `0`; status reported stopped, and separate TCP/UDP check
    confirmed 43186 free. Both profiles and evidence are retained. Count unchanged: **0/8**
    (G1 0/5; 06 disposition only; 07 and 08 not started).
- 2027-01-02 UTC — **G1 source and next-witness reconciliation.** Checked `main` `cda51340`
  and the published current witness `0752867051caf5ed195317706d35dedf0e8b998b`; both refs were
  unchanged, port 43186 was free. The earlier product base was `5cfbfdace`. Since then Learn's
  list/About, Program/outline, material, and study-write owners changed; the pager component,
  Program metric stylesheet, source dialog/link stylesheet and Learn sidebar descriptor did not.
  The DSL-86 diff against current main remains test/record only. The first browser setup failure
  and corrected 2/2 result remain separate; neither is an exact visual comparison.

  | Ticket | Verified or attributed | Remaining G1 evidence |
  | --- | --- | --- |
  | [01 Library/About](../../dsh-learn-roadmap-86/issues/01-audit-library-about.md) | Current mounted 26/26 and installed Base Light 640 search, six-topic About, wait/refusal, Retry and opener focus. The `0 → 0` scroll and old mixed-17 pagination do not prove current named paging. | Exact 13 IDs, `5/5/3` and terminal Next, actual pager/row geometry, scrolled Back, affected focus/contrast/axe, and the revision-2350 exact comparisons. |
  | [02 Program/outline](../../dsh-learn-roadmap-86/issues/02-audit-program-outline.md) | Current Base Light 640 Program had six modules and 18 lessons; controlled failure/Retry retained material and selection with no extra step reads in recovery. | The existing settled [Program metrics probe](../../../tests/e2e/dsl86-g1-audit.ts#L1001-L1042) can observe the changed Program on a supported stock start, without opening material. Current Claude Light 300/480/1440 paint and backdrop attribution, other affected transitions/focus and exact pairs still open. Historical `4.49156242:1` on `#ebebeb` and `5.354566:1` on white remain different specimens; neither supersedes the other. |
  | [03 Text and saved sources](../../dsh-learn-roadmap-86/issues/03-audit-text-and-sources.md) | Historical Claude Light 640 link `4.0962972694792:1` against `4.5:1`; winning ink attributed to Claude Style. Learn's link and source dialog paths did not change. No current vendor replay. | Changed material and overflow, short-token contrast/axe, lazy focus/scroll and outline-beside-material witnesses. The board-free rail's [zero non-read check](../../../tests/e2e/stand.spec.ts#L4490-L4520) is incompatible with a planned `saveLastPlace` observation unless an existing admitted witness is shown. Do not waive that check or use a pure read to claim the write was verified. |
  | [04 Study/progress](../../dsh-learn-roadmap-86/issues/04-audit-study-progress.md) | Historical one acknowledged mark, 1% progress, zero points. The mark service/write inputs changed on main; the retained receipt does not prove a current mark, and its real effect must never be replayed. | Pending/refusal, same-operation lost-ack status, visible focus, solid-track and metric paint, and exact study/status/C-13 inputs. None was inferred from the current Program reply. |
  | [05 Native entry](../../dsh-learn-roadmap-86/issues/05-audit-sidebar-entry.md) | Historical glyph present on selected tab and wide launcher; native naming, axe and focus failed, narrow route unresolved. Learn's descriptor and package pins are unchanged. No current vendor retest and no demonstrated Learn defect. | Carry the exact native/unknown attribution and failure limits. Affected Learn evidence would first require an owned change or new, bounded evidence identifying its role; no external report or package change here. |

  - **First next, conditional on supported placement: named 13 paging alone.** The current
    [named fixture entry](../../../tests/fixtures/sample-course/reading-fixture.ts#L1115-L1133)
    seeds Map plus Python and 11 companions. The existing
    [ordinary paging helper](../../../tests/e2e/stand.spec.ts#L1740-L1818) independently asserts
    offsets `0/5/10`, limit `5`, counts `5/5/3`, total `13`, `hasMore` true/true/false and 13 distinct
    rows. It is not a standalone board-free DSL-86 selection; the mixed `auditPaging` still
    expects 17 exact rows. Reuse the guarded G1 route for an explicit named-only case when the
    placement is available: assert the 13 fixed fixture IDs, exact addresses and selected page,
    distinguish the local hold/refusal from native Retry, measure actual pager/first-row order
    and focus, and make no study write or capture. Leave the mixed-17 case intact. This is native
    functional evidence only; it is not the Board's sample data or a visual match.
  - **No safe stock run admitted on the preserved profiles in this step.** The original stays
    untouched. On the newer stopped profile, Program has already opened material. Current Learn
    can [persist a last place](../../../packages/learn/src/client/library/window.ts#L756-L769)
    on display; an acknowledgement was not recorded by the prior narrow audit. Named startup's
    [repeat inventory check](../../../tests/fixtures/sample-course/reading-fixture.ts#L582-L609)
    refuses extra course records, including a confirmed last place. A no-sample restart, in turn,
    does not meet the [existing 43186 sample-run guard](../../../tests/e2e/stand.spec.ts#L378-L417).
    Do not delete place/draft rows, reseed to normalize, switch ports, or weaken either guard.
    Prefer the next approved ordinary fresh named placement with paging selected **before**
    opening material. No new placement or run attempted here; no failure at restart is claimed.
  - **Exact input handoffs pending through Dot:** the [DSL-80 r2350 table](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#L41-L58)
    identifies the eight approved Courses/My Learning originals and their digests/dimensions;
    obtain the exact eight PNGs or the retained `DSL-80-Penpot-2350-PNGs.zip` with `exports.tsv`
    and `geometry.tsv`. Library overview images are not originals. For [DSL-11 r2351](11-mark-studied-progress.md#L250-L297),
    obtain the five exact study/status PNGs and `desktop-originals.tsv`, plus the exact C-13 sheet
    `e24280e9-9035-8039-8008-eaad05c12691` and sanitized `verified.jsonl:24` (SHA-256
    `9e302796a402b5764d6aadbfd69d4e976b5259566335e7eacb9ea48ad16fe05b`). Match state and data as
    well as width; do not treat archived 2295 sheets as these revisions. No re-export, substitute or
    comparison. DSL-21's 640 contradiction and four unknown 1440 requests remain future handoff
    only, 0/4 originals verified. No browser, test, theme, profile access or product change in this
    source-only step. **0/8**; 01–05 open, 06 disposition only, 07/08 not entered.
- 2027-01-02 UTC — **Named G1 placement and exact original handoff.** The authorized auxiliary
  `dsl86-g1-named-paging` checkout started from `394c2c9475fca25c3d44fe8c718a2f6c627a8fcb` on main
  `cda513409a890bb879fa325cafbda5077962b369`. Its canonical `.local/stand` was absent and 43186
  free. The stock `stand start --port 43186 --with-sample-course=russian-reading` exited `0`
  in 33.46 s; status `0` and anonymous HTTP `401`. Learn was the exact same archive
  `dsh-learn-006e0d4d6ab8.tgz` (SHA-256 `006e0d4d6ab87c4199f4ac7b4919903d68f4b7b9a0ac82aa14100d4c4b66a77b`).
  Only approved Claude `0.24.0` was installed (130/130 byte-equal, scripts ignored); old profiles
  were not opened, copied or changed. No key import or model call.
  - **14/14 exact original identities verified:** all eight pager r2350 PNGs against the
    [approval table](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#L41-L58)
    and only the `after` rows of `exports.tsv`; five r2351 study/status PNGs against the
    [DSL-11 receipt](11-mark-studied-progress.md#L250-L297) and external `verified.jsonl`; C-13 r2351
    `e24280e9-9035-8039-8008-eaad05c12691`, 1200×2887, against `verified.jsonl:24` and SHA-256
    `9e302796a402b5764d6aadbfd69d4e976b5259566335e7eacb9ea48ad16fe05b`. The exact archived files
    matched their digest, byte count and dimensions. No other input, re-export, substitute or copy
    of archived images needed; inherited r2295 references remain distinct. See auxiliary
    `g1-named-paging/originals.md` for the identity ledger. The five study/status originals and
    C-13 were identity-checked, not compared or reopened visually in this step.
  - **Bounded original inspection, not an installed pair:** Courses and My Learning r2350 at
    640/1440 show the pager above the list. Courses sample `1–6 of 12`, My Learning `1–5 of 10`
    plus two separate cards. The retained `geometry.tsv` reports +100 px displaced rows and no
    invariant errors across eight; four originals were visually inspected here. Native 13/5/5/3
    is not these sample counts or same-state content. Do not compare screenshots merely because
    width and pager order match. Visual pairing remains open; 04 and future exact CHOICE were
    not exercised and no 1440 CHOICE export was requested.
  - **02 did not qualify as non-mutating.** The existing Claude Light metric route selects About
    and then a ready Program. Current Learn sets `courseToSave` and persists the chosen course
    through `savePanelPreferences` on [About ready](../../../packages/learn/src/client/library/window.ts#L1019-L1027)
    or [Program ready](../../../packages/learn/src/client/library/window.ts#L1894-L1913), before
    entering material. It is not a study mark or a last-place write, but it is a native write.
    No 02 browser retry or read-only exception was admitted here. The exact 300/480/1440 metrics
    remain unrun on the current fixture; use the existing path only when an ordinary isolated
    preference write is in scope, or when an existing non-mutating path with equivalent input is
    proved. For the same reason a new scrolled About/Back run was not added to the paging case.
  - **01 named-13 paging passed on Base Light, actual 640 CSS px.** The stock Playwright selection
    `dsl86-g1-named-paging` ran exactly one case (first run, exit `0`, 10:01:54–10:02:11 UTC).
    Exact native course identities: 13; offsets `0/5/10`, limit `5`, counts `5/5/3`, `hasMore`
    `true/true/false`. All three visible range captions and the sole selected page matched.
    Next was enabled on pages 1/2 and disabled on 3. The held initial reply was native; the
    page-2 refusal was local, and Retry returned the native offset-5 reply. On all three pages
    the pager bottom was y=`360.6875` and first row top y=`384.6875`: 24 px clearance.
    Keyboard focus samples: first-page Next `8.6406996779:1`, page-2 Retry `8.70917431095:1`,
    terminal Previous `8.70917431095:1` (unrounded receipts, all above `3:1`). This is native
    functional/paint evidence, not a screenshot or a full accessibility or visual pass.
  - The observer passed with zero unexpected Learn operations and zero material reads; the
    application-level preference read was admitted only by the exact unary read guard. Zero
    diagnostic console/page errors; native theme lifecycle restored initially enabled Claude.
    Retained suite stdout/stderr/exit/time under `g1-named-paging/browser-first/`, per-case JSON
    under `run-100154/`; the auxiliary checkout and all three stopped profiles are preserved.
    Initial scoped ESLint failed on destructured JSDoc; corrected focused type, lint/format and
    named/older collection checks passed, and independent review cleared the two test files.
    The historical mixed-17 case was not replayed; no product/fixture change. Stand stop and
    status exited `0`, status `stopped`, independent TCP/UDP check confirmed 43186 free.
  - **0/8:** 01 gained this subset; 02 remains as above. 03/05 historical attribution unchanged,
    no 04 mark replay, 06 remains disposition only, 07/08 not entered. Next independent candidate
    is the exact settled Program metric check after confirming a permitted isolated
    `lastCourseId` preference write or an equivalent existing no-write entry. Exact visual
    comparisons still need matching data and states, not another export. No PR or merge.
- 2027-01-02 UTC — **02 current settled Program metric witness.** Dot approved only the normal
  synthetic `savePanelPreferences({ lastCourseId })` effect of entering the exact Python course.
  The latest `dsl86-g1-named-paging` profile was reused, not either older profile. On base
  `79e27e65aec5ab085221821c65401d47bf6f5529` / main `cda51340`, the existing named inventory gate
  passed: stock start on 43186 exit `0` in 30.66 s, status exit `0`, anonymous HTTP `401`.
  Learn archive remains `dsh-learn-006e0d4d6ab8.tgz`; the existing Claude Style `0.24.0` matched
  the previously approved archive (130/130), with no reinstall, profile edit, reset, imported
  credentials, other listener or model call. Setup receipt: `g1-program-metrics/readiness.md`.
  The 01 zero-write case and its receipts remain independent and were not replayed.
  - The dedicated `dsl86-g1-program-metrics` selection registers only 02, with the established
    port/listener, sample and capture guards. The proposed one-shot admission checks the owned
    main frame, exact native unary address, and known Python `lastCourseId` as the sole payload
    field. It forwards the actual browser request once, with redirects and retries disabled;
    only a correlated successful native acknowledgement carrying the same course can pass.
    Material reads, extra Learn writes, native create and default-workspace initialization
    are not allowed by this scope. No manual preference call, screenshot, product change,
    theme toggle or 04 selector. Existing test guards were not relaxed.
  - **First and only browser attempt exited `1`** (`10:19:38–10:19:58 UTC`): the fresh context
    tried native session creation twice during entry. Both requests were stopped before dispatch.
    Exact receipt: `admitted=0`, `acknowledged=false`, `blocked=2`, `blockedNativeSessionCreate=2`,
    `blockedDefaultWorkspace=0`, `materialReads=0`, `contextClosed=true`. The four recorded
    state dimensions remain separate: preference not admitted, no material read, metrics not
    reached, and browser context closed. Page errors were empty; the two console diagnostic
    entries were sanitized. There is no 300/480/1440 label, geometry, paint, contrast or cascade
    receipt and no visual comparison; do not infer a preference write or active Claude paint.
    Runner logs and exact first result are retained in `g1-program-metrics/browser-first/`,
    structured receipt in `run-101938/` in the auxiliary checkout. No retry.
  - Scoped format, ESLint, TypeScript and one-case collection passed after the test-only repairs;
    the older selectors also collected independently. The attempted test diff remains local,
    unmerged and unshipped (`g1-program-metrics/metrics-browser.patch`, SHA-256
    `fb83c35082ce4fb6e3f8ebc9dac2edcc4bd1aaa17f7032391471496c3ffa6ff3`). Independent review
    confirmed the exact typed write, no redirects/retries, material block and close-with-guard
    path; it did not prove full transport-envelope closure, active workspace identity beyond the
    existing named selection, or the winning background declaration. Only this record and 02's
    audit note are published. Ordinary stand stop and status exited `0`, status `stopped`, and
    TCP/UDP 43186 is free. No old profile was touched and the reused profile is preserved.
  - **Next technical prerequisite:** prove an existing supported entry into an already-selected
    owned synthetic conversation without a fresh native session-create POST. Do not widen the
    existing admission, copy a profile, or retry the same fresh-context method. This is separate
    from the already settled permission for the `lastCourseId` effect. The historical white and
    off-white contrast specimens retain their old scopes. **0/8:** 01 native paging/About evidence
    retained, exact pairs and scrolled Back open; 02 current metrics unrun; 03 material and
    focus/scroll open with historical link attribution unchanged; 04 old mark preserved without
    replay; 05 native failures and attribution limits unchanged. 06 disposition only; 07 and 08
    not entered. The verified 14 original identities are unchanged; no export, PR or merge.
- 2027-01-02 UTC — **02 split setup and measured scope.** Dot approved ordinary stock
  synthetic conversation preparation on the already owned 43186 stand, expressly outside the
  strict measured scope. This does not reclassify the prior fresh-context failure or authorize
  weakening that guard. On `f7e97bdacce5c3cb1514585019ea3bea347f2d47` / main `cda51340`, the
  same latest owned profile passed stock named restart (exit `0`, 31.98 s), status `0` and
  anonymous HTTP `401`. Learn archive `006e0d4d6ab8` and installed Claude Style `0.24.0`
  (130/130 byte-equal) match the prior approved artifacts; no new install, model, key import,
  reset, other profile or stand. Initial receipt: `g1-program-metrics-split/readiness.md`.
  - The candidate added a distinct `dsl86-g1-program-metrics-prepared` selection around the
    ordinary `signInForProgramMetrics` setup in `tests/e2e/stand.spec.ts`. The private setup
    candidate in `tests/e2e/dsl86-program-setup.ts` checks the canonical workspace and selected
    synthetic conversation against stock workspace readback. It allows at most one exact
    own native create/reuse request during setup, no retry/redirect, and correlates its result
    without recording opaque identities. A native create/reuse acknowledgement would not prove
    a newly allocated record. It seals creation before admitting the unchanged strict measured
    guard in the same context and before opening Learn. The original fresh-context guard and its
    first failure are intact. Scoped format, ESLint, TypeScript, one-case collection and
    independent review passed; these are not installed outcomes.
  - **First split-context run exited `1`** (`10:38:51–10:39:13 UTC`). Setup finished at
    `exact-workspace-or-chat-not-proved`: `createAttempts=0`, `createAdmitted=0`,
    `createAcknowledged=0`; workspace/chat proof and sealing all false. The setup guard
    refused 12 requests as `unplanned-native-operation`. That category is the fallback for
    owned-origin HTTP traffic outside the recognized stock read and named operation branches;
    it does not identify the operations, show whether they were reads or writes, or establish that
    any particular request was required. No create was attempted or sent in this run. Context
    closed; no page errors, 12 sanitized console diagnostics. No broadening or retry.
  - **Measured phase not entered.** No measured conversation-ownership or preference receipt,
    no material or study action, no 300/480/1440 metrics, paint, focus, geometry or capture.
    This is distinct from the original fresh-context failure, which saw two create attempts
    blocked by the measured guard. Do not equate either failure with a Learn/Claude defect or
    a successful guarded 02. First split stdout/stderr/exit/time and `run-103851/` setup JSON
    retained in `g1-program-metrics-split/` in the preserved auxiliary. Candidate stays local;
    tracked patch SHA-256 `0c3c8d3ff69a5a434794b550151d5751179cbdeb89e02f6eee27a602fe425869`,
    setup helper SHA-256 `696088cb1a2fe082b2020c9c91547c5f0965dc5dd6c055daf3ecf073d849531c`.
  - **Next technical prerequisite:** identify which exact stock bootstrap operations were refused
    and prove their pinned read/write contract, then prove the canonical workspace and selected
    synthetic conversation without widening the measured guard. The retained category-only
    receipt is insufficient to change the setup allowance; no guessed routes, raw browser
    context or general allowance. A separately reviewed diagnostic would retain fixed operation
    categories only and stop before any unknown request dispatch. The existing permission for
    setup and the exact `lastCourseId` is unchanged. Normal stop/status exit `0`, status
    `stopped`, independent TCP/UDP 43186 free. Older and current profiles preserved. **0/8**;
    02 open, 04 not replayed, no 07/08, new theme, export, PR or merge.
- 2027-01-02 UTC — **Source-only method change after the split setup refusal.** The 12 fallback
  refusals remain unnamed: no refused request's method, endpoint or intent can be recovered
  from that receipt. The earlier G1 ordinary entry
  [signed in, dismissed Preview and selected the workspace before opening Learn](../../../tests/e2e/stand.spec.ts#L4279-L4293).
  The passing [DSL-21 T5 receipt](21-choice-exercises.md#L273-L278) confirms the same ordinary
  Preview/workspace path; neither receipt is a native bootstrap wire inventory or proof of
  zero-create at entry. Neither failed method was retried.
  - **Pinned stock contracts, not observed rejected requests.** In installed DSH `0.3.0-rc.4`,
    package-relative `dsh-client-connection/src/client/rpc.ts:31–75` distinguishes unary POST
    transport from streams. `dsh-api-workspace-controller/src/client/index.ts:48–56,79–95`
    supplies `workspace/follow` as a mux read subscription; it is not an HTTP fallback request.
    `dsh-client-ui-workspace/src/client/navigation.ts:474–537` waits for both workspace and
    session snapshots, then restores an existing selection directly where eligible, reconnects
    the recent workspace, or calls default initialization only with an empty registry.

    | Named operation | Pinned intent and boundary |
    | --- | --- |
    | POST `session/list`, `session/projections` | Reads of summaries and projections (`dsh-api-session-controller/src/index.ts:207–216,428–436`); already in the setup's fixed read set. Not proven among the denials. |
    | POST `session/create` | Native create or reuse, not a read (`dsh-api-session-controller/src/index.ts:233–241`). Stock blank restoration may send recorded `agentPreset` as well as `workspaceId`/`sessionId` (`dsh-client-ui-workspace/src/client/navigation.ts:250–305`); that shape is not the previous candidate's minimal admission, and this source fact authorizes no change. Observed zero attempts in the split run. |
    | POST `workspace/initializeDefault` | First-use durable workspace initialization/reuse, not a read and not Session creation (`dsh-api-workspace-controller/src/index.ts:97–113`). The candidate has a distinct denial for this operation. |
    | POST `directoryPicker/list`, `workspace/create`, `directoryPicker/createDirectory` | Ordinary picker path when invoked: directory read; durable workspace registration or reuse; directory creation, respectively (`dsh-api-workspace-controller/src/directory-picker.ts:45–100`, `src/commands.ts:46–59`; client `navigation.ts:450–463`). The prepared attempt does not establish that the picker path ran. |

  - The retained setup candidate's `dsl86-program-setup.ts:5–18,192–200,253–267` accepts
    local GET/HEAD and six fixed POST reads; a method, exact URL or redirect mismatch can also
    enter the fallback, so the 12 counts need not represent 12 distinct endpoint names. None
    of the source-confirmed operations is asserted to be one of the denials. **No static basis
    for an allowance change or a new runtime attempt.**
  - **Diagnostic review only.** An independent reviewer confirmed that a future classification
    could remain fail-closed if it only annotates the existing HTTP denial: a synchronous,
    bounded match to fixed source-proven categories, unknown/ambiguous/redirected otherwise,
    then the same one-shot `route.abort()`, even if classification fails. No request-derived
    strings, raw paths, payloads, headers, IDs, exception text or I/O in the diagnostic. An
    abort failure is a failed check, never `continue`, fallback, fetch or retry. Keep the
    existing denied count and ownership/seal gating, and the measured guard byte-for-byte;
    close the context with the guards still active. This does not cover messages on the
    stock native mux or earlier unobserved redirect hops. No diagnostic implemented or run.
  - **Independent exact originals.** Reconciled the four 1440 CHOICE `Pending / task-fetch`
    roots in the [DSL-21 manifest](../../dsh-learn-roadmap-21/map.md#L67-L76), page
    `6355b972-e08b-8059-8008-f10543f0f470`: S5 outline shown
    `78092807-2bb1-80e8-8008-f34737c9fbe3`, hidden `78092807-2bb1-80e8-8008-f34739555629`;
    S6 shown `78092807-2bb1-80e8-8008-f347352f1985`, hidden
    `78092807-2bb1-80e8-8008-f34736c24aad`. All four are 1440 wide in the
    [index](../../design-preparation-2026-11-17/handoff-state-index.json#L1-L10). Its source graph
    revision 2066 and receipt revisions 2076/2084 are not an export revision for any missing PNG.
    The [prior request reconciliation](../../dsh-learn-roadmap-21/issues/07-verify-choice-on-the-shared-fixture.md#L35-L38)
    still says 0/4 originals verified, 4/4 request outcomes unknown. Require the exact prior
    result/non-submission evidence by root or a revision-verified original and ledger. Per
    [export rules](../../../docs/agents/design-acceptance.md#export-board-originals), no export,
    retry, alternate width or substitute. The verified 14 other originals are unchanged.
  - **Independent G1 source disposition.** The existing 01 All Courses capture explicitly
    [labels the 13/5 vs 12/6 mismatch partial](../../../tests/e2e/russian-design-ready.ts#L132-L164).
    The sanctioned [library projection](../../../tests/e2e/russian-reading-route.ts#L982-L1028)
    only handles recent/section reads, not rewriting the native All Courses sample to close
    the visual gap. Source check of mounted Back in
    [about-navigation.test.tsx](../../../tests/client/library/about-navigation.test.tsx#L723-L738)
    confirms the test asserts copy-local nonzero scroll, search and page; it is not installed
    evidence and wasn't rerun. Actual scrolled Back needs its isolated safe About flow; two
    stored offsets cannot be inferred from native `0 → 0`. Keep 03's material write barrier,
    the old 04 mark and 05 attribution untouched. No independent new installed pass found.
    Next: reconcile authorized safe bootstrap metadata by fixed operation category, and obtain
    the exact prior original-export results through Dot. No owner decision is needed for this
    source checkpoint. **0/8**, 02 remains open; 07/08 not entered. No fixtures, guards, test
    code, profiles, browser, stand, exports, PR or merge changed in this step.
- 2027-01-02 UTC — **G1/02 denial diagnostic, separate from the measured case.** The diagnostic
  annotates only the existing `unplanned-native-operation` denial, with four exact local unary
  POST labels and `unknown`. The three picker/workspace labels are named in pinned DSH
  `0.3.0-rc.4` package `dsh-api-workspace-controller/lib/typert.remote-client.d.ts:32–37,55–60`.
  The stock startup lead `models/catalog` is requested by
  `dsh-client-ui-model-selection/src/client/service.ts:44–50` and `src/client/catalog.ts:48–57`,
  and served by `dsh-api-settings-controller/src/models.ts:139–146`. It requests catalog metadata,
  not inference. `dsh-client-connection/src/client/rpc.ts:31–75` maps unary calls to HTTP POST.
  No named category becomes an allowance. No claim about native mux or unobserved redirect hops.
  - **Independent review before any browser:** Sol `xhigh` confirmed the unchanged setup
    admission, ownership and seal, and byte-identical measured guard and suite. Classification
    never reads headers or body, records no request-derived strings, and still calls the same
    single `abort()` in `finally`; an abort failure cannot continue or retry. Four deterministic
    tests exercised the registered callback against exact and ambiguous requests, exceptions
    and abort failure. Final focused `vitest --project stand` selection of
    `dsl86-program-setup.test.ts` and `browser-safety.test.ts`: **33 passed, exit `0`**. Scoped
    types, ESLint, format and exact one-case collection passed. An initial hash preflight stopped
    before browser execution; independent review rechecked the tightened final test assertions,
    with both runtime source hashes unchanged.
  - **One diagnostic-only attempt, exit `1`, 11:01:02–11:01:24 UTC.** The preserved own
    `dsl86-g1-named-paging` fixture on 43186 ran through stock named startup (30.18 s, exit `0`,
    status `0`, HTTP `401`) on the same Learn archive `006e0d4d6ab8`. The existing refusal
    stopped all 12 classified requests: **`models/catalog`: 2; `unknown`: 10**;
    `directoryPicker/list`, `workspace/create` and `directoryPicker/createDirectory`: `0` each.
    These counts belong to this invocation, not the earlier split attempt. Setup create
    attempts/admissions/acknowledgements `0/0/0`; exact workspace and conversation unproved;
    no seal; context closed with the guard active. No measurement, Learn opening, preference
    write, material read or study action. No raw request data was recorded by the diagnostic.
  - The first result and prior failures are retained; stdout/stderr/exit/time and `run-110102/`
    fixed-count JSON are in the owned auxiliary checkout under the `g1-setup-denial-diagnostic`
    receipt. Reviewed diagnostic code and tests remain local; no unverified setup candidate
    is published. Stop and status exited `0`, status `stopped`, TCP/UDP 43186 free. No new or
    foreign profile, model, export, PR or merge. **0/8**, 02 open; 04 not replayed; 07/08 not entered.
  - **Next:** the exact catalog call explains two new refusals, not the remaining ten, and
    does not establish that forwarding it is necessary or allowed. Keep both guards and the
    fixture unchanged. Reconcile startup's remaining named operations from pinned source or
    already-authorized sanitized evidence before proposing a different setup. No added admission,
    repeated diagnostic, or measured run on this evidence alone.
- 2027-01-02 UTC — **Independent G1/01 Back evidence, mounted only.** Checked Task head
  `c1c1ea71295e4cfacaf0c6afa73037787d0d3af5` against unchanged main `cda51340`. Source review found
  no existing ready-About installed route eligible under the no-additional-native-write boundary:
  [ready About saves the selected course](../../../packages/learn/src/client/library/window.ts#L1019-L1027)
  via [the normal `lastCourseId` preference](../../../packages/learn/src/client/library/window.ts#L1894-L1932).
  The earlier native `0 → 0` observation is not scrolled Back. The existing
  [nonzero native sequence](../../../tests/e2e/stand.spec.ts#L1918-L1958) opens ready About and
  continues into Program/reading; it is not an isolated no-write case. A refused or held About
  could avoid readiness but is not the required ready-About state. No browser or stand started.
  - **5 focused cases passed, 12 excluded by the filter, exit `0`** in the existing client
    `about-navigation.test.tsx` (Vitest 5.1.2, 2.89 s). Both late-reply variants preserve the
    retained query and selected page (1 or 2), reselect the opener and restore the two assigned
    offsets `137/68`; only the invalidated Page 2 requests the exact refresh. The copy-local
    case preserves Page 2 and search without new list reads and verifies the separate pointer
    and keyboard focus rules. On replacement of the opener after a list failure, the component
    restores focus and computes scroll `186` from the mocked rectangles; DOM order remains
    Back → title → description → navigation. Reduced-motion and canceled-animation cases
    preserve focus and assigned scroll `137` without replay. Evidence and exact filter in
    `.local/task-runs/dsh-learn-roadmap-86/g1-mounted-back-c1c1ea71/`. No rerun of the 26 prior
    read-state cases and no test or product changes.
  - Independent Sol `xhigh` reviewed the [mounted interaction](../../../tests/client/library/about-navigation.test.tsx#L641-L769)
    and [replacement anchor](../../../tests/client/library/about-navigation.test.tsx#L867-L953).
    Assigned `scrollTop`, mocked rectangles, fake Host responses, and DOM order are evidence of
    Learn behavior in jsdom, not actual installed scroll range or before/after geometry, theme
    paint, focus ring, axe or a width/state pair. The current action grid can change the real
    opener position. Keep the approved r2350 pager references distinct from the native 13-course
    data and C-13/study r2351 distinct from inherited r2295. No matching visual comparison ran.
  - **Separate CHOICE handoff:** Dot relayed the closed DSL-21 read-only `prepare-originals.tsv`
    rows 39–42: all four indexed 1440 `task-fetch` roots are still missing exact originals;
    the prior request outcomes remain unknown. No original export revision, digest or PNG
    dimensions were established; index dimensions are source-board geometry only. Do not retry,
    export or substitute anything. The 640 source/fixture discrepancy remains unchanged.
  - **0/8.** 01 gained mounted evidence only and still needs an independently eligible installed
    About-only path with actual nonzero scroll, search/page, before/after geometry and focus;
    do not broaden the existing write scope. 02 remains open with both prior failure receipts
    and diagnostic unchanged; no new run without a verified method. 03/04/05 limits unchanged,
    no mark replay, 06 disposition only, 07/08 not entered. 43186 confirmed free; no run needed
    cleanup. Scheduled maintenance is downstream of actual DSL-86 completion, not a waiver.
    No criteria, profiles, guards, exports, PR or merge changed in this step.
- 2027-01-02 UTC — **Isolated 01 About-only preflight: blocked before launch.** Dot approved
  only the one normal `savePanelPreferences({lastCourseId})` for the selected course on the
  already owned synthetic fixture, not a bootstrap, workspace, Session, theme or material
  effect. Independently traced the existing stock entry on `98f069c4`:
  - The [43186 ordinary route](../../../tests/e2e/stand.spec.ts#L4279-L4294) signs in,
    closes Preview and selects the workspace before opening Learn. Its named-paging
    [request observer](../../../tests/e2e/stand.spec.ts#L810-L825) counts Learn POST requests;
    it cannot deny an outgoing request or account for stock DSH mutations. At this port,
    [workspace selection](../../../tests/e2e/stand.spec.ts#L2849-L2859) calls `addWorkspace`
    with reuse; the [picker fallback](../../../tests/e2e/stand.spec.ts#L347-L367) can still
    register a workspace. Earlier paging did not certify this bootstrap as read-only, and
    its theme lifecycle is not part of this approval.
  - The [existing retained pre-navigation guard](../../../tests/e2e/russian-design-reading.ts#L1032-L1066)
    is bound to 43180, not to the named fixture. Neither moving to it nor transplanting its
    admission is an eligible method. The failed strict and prepared 02 paths and their
    separate diagnostic remain unchanged and were not repeated. The selected-course
    preference approval does not change any of those startup constraints.
  - **Expected, not observed:** ready About in the same authenticated pane; an actually
    positive Library scroll with a visible opener; same settled search and page after
    keyboard Back; matching scroll and opener position relative to the pane, restored
    keyboard focus; separately one exact acknowledged preference and no other effects.
    The [existing About audit](../../../tests/e2e/dsl86-g1-audit.ts#L352-L386) uses an
    [exact-title search with one result](../../../tests/e2e/dsl86-g1-audit.ts#L88-L109),
    reached `0 → 0` earlier, and does not prove a nonzero scroll range. The existing
    nonzero observation code is still part of the Program/material route, not a runnable
    About-only witness. No new test or browser receipt, no preference sent, no material or
    study action; the earlier five mounted passes are unchanged and are not installed evidence.
  - Next prerequisite is a proven stock bootstrap for this exact fixture under the current
    admission boundary, independent of the 02 attempts. Only then check an actual nonzero
    scroll range and visible opener on the unchanged fixture before entering ready About.
    A short filtered page may not overflow; otherwise report that as a fixture limitation,
    not a pass or grounds to alter the fixture. No additional approval is inferred.
    The four exact 1440 CHOICE originals remain unverified; no retry/export/substitution.
    **0/8**, 01 and 02 open; 04 not replayed; 07/08 gated. Stand remained stopped, 43186
    independently free, no running process to clean up. No code change, PR or merge.
- 2027-01-02 UTC — **G1 remaining-evidence inventory and next route.** Reconciled the
  [01–08 map](../../dsh-learn-roadmap-86/map.md), the
  [unchanged acceptance rules](../../dsh-learn-roadmap-86/spec.md#L92-L183), and the actual
  receipts below. Entries describe verified layers and gaps, not completed tickets.

  | Ticket | Verified evidence and layer | What remains, and what can establish it |
  | --- | --- | --- |
  | [01 Library / About](../../dsh-learn-roadmap-86/issues/01-audit-library-about.md) | Named fixture: installed Base Light 640 paging `13`, `5/5/3`, exact Retry, 24 px pager gap and sampled focus. Earlier About 640: six topics, read states and opener focus, but `0 → 0`. Mounted: 26 read-state and five Back passes, with assigned/mocked geometry. Eight r2350 source originals verified, not paired. | Nonzero installed Back (actual overflow, query/page, visible opener positions and focus) needs a proven safe stock entry on the same fixture and separately acknowledged single preference. Other affected list/About states and transitions, applicable four-mode/width paint, focus, axe and exact Base Light pairs still needed. The named `13/5` and archived `12/6` ready specimens are not a pair. |
  | [02 Program / outline](../../dsh-learn-roadmap-86/issues/02-audit-program-outline.md) | Narrow installed Base Light 640 subset: six modules/18 lessons and outline-only Retry retained the material node without another step read. Earlier Claude metrics are distinct specimens, not current ownership. Strict/prepared attempts and diagnostic did not reach measurement. | Current exact Claude Light 300/480/1440 settled boxes, ink/background winners, `4.5:1`, plus outstanding states, transition geometry, outline-only loss and exact pairs at applicable widths/modes. A different, verified safe installed method is needed; no retry or expanded allowance. |
  | [03 Text and sources](../../dsh-learn-roadmap-86/issues/03-audit-text-and-sources.md) | Earlier installed 640 image recovery and scoped dialog/focus witnesses; Russian Claude Light 640 download ink was attributed to Claude Style and failed `4.0962972694792:1`; modal background package owner unproved. Mounted stale-reply suppression is not installed. | Current text/image/local recovery and outline state/width/mode pairs; Base Light/Dark syntax and both incomplete short tokens; Claude Light 300 lazy scroll and 480 Light/Dark clipping; six 300/480 scroll-focus cells; exact current source focus/paint/axe, not a vendor replay. Installed material needed; no material action under this step. |
  | [04 Study / progress](../../dsh-learn-roadmap-86/issues/04-audit-study-progress.md) | One confirmed installed mark, `0/6 → 1/6`, `1%`, points `0`. Five study/status originals and C-13 r2351 verified by identity. | Pending/refusal, lost acknowledgement and same-operation keyboard status without resend, progress/track/overlay paint and matching pairs. The real mark is sealed against replay; mounted/synthetic or historical DSL-11 is not a native outcome. |
  | [05 Native entry](../../dsh-learn-roadmap-86/issues/05-audit-sidebar-entry.md) | Approved Learn descriptor already asserted in DSL-83; glyph present in eight native selected-tab and four wide-launcher specimens. Historical tab/launcher name, axe and focus failures; narrow path not reached. | Actual four-mode reachability at 320 (requested width is not proof), 640 launcher and eight tab name/axe/focus cells, exact paint/ownership on installed native UI. No Penpot substitute, vendor test or fix; another mounted glyph assertion would not resolve them. |
  | [06 Extra themes](../../dsh-learn-roadmap-86/issues/06-verify-extra-themes.md) | Exact Gruvbox and Brutal Garden archive/source matches; only Gruvbox approved. Dark Medium 640 activation, paging and sampled contrast verified on legacy 17; command failed on the capture precheck, no PNG or separate axe. | Eligible exact Gruvbox representative handoff only after the gate. Brutal Garden not run and Liquid Pistachio deferred: applicability/asset and actual glass-background evidence not established; no new install or decision request now. Not a blocker for Base/Claude. |
  | [07 Learn correction](../../dsh-learn-roadmap-86/issues/07-correct-proven-learn-defect.md) | No current qualifying Learn-owned defect demonstrated. | Gated by 01–05. A correction still needs a reproduced owned cause, matching visual/native input and exact disjoint paths. If no eligible cause at disposition, record no edit without converting failures into passes. |
  | [08 Integrated stage two](../../dsh-learn-roadmap-86/issues/08-verify-integrated-stage-two.md) | DSL-12 and DSL-21 merges are confirmed; their own witnesses are not this integrated pass. | Still gated by 07. Exact packed/loaded versions, integrated Continue/restore/draft and CHOICE behavior, four-mode states and affected widths, DSL-12's 16 unrun visual cells and the unverified CHOICE pairs remain. No replay or implied acceptance. |

  - **No new independent test selected.** The current merged-code aggregate passed 4,187
    Node/Client cases and 184 offline helpers, and the five new mounted Back cases already
    cover the component return. The [existing source-dialog test](../../../tests/client/step-source-image.test.tsx#L203-L244)
    uses a substitute service; it cannot measure native ink, clipping or scroll. Entering the
    installed material route can also write last place. The approved
    [descriptor assertion](../../../tests/client/panel.test.tsx#L76-L108) was already checked;
    it cannot establish native launcher or tab behavior. No permitted existing offline or
    independent installed check was found that adds a remaining criterion without replaying
    a success or requiring out-of-scope effects. Independent Sol `xhigh` review agreed; even
    owner-assisted observation requires a separately verified safe entry and exact effect
    boundary on the same fixture. No test, stand or browser started.
  - **One next route: reconcile authoritative retained reference evidence, offline.** If the
    owner has it, request the four existing exact 1440 CHOICE `task-fetch` PNGs with file/page/root,
    original export revision, dimensions, SHA-256 and verified export ledger binding each PNG
    to its root; alternatively a reliable prior non-submission receipt can resolve only that
    request's unknown outcome, not supply an original or authorize an export here. Use the already
    [indexed S5/S6 shown/hidden roots](../../dsh-learn-roadmap-21/map.md#L67-L76). Separately, for the
    conflicting 640 CHOICE specimens, the owner can identify the authoritative exact same-state
    reference and its approved fixture for S5/S6 or confirm none matches. The known discrepancies are
    the `2/6` display with only one completed marker and S6's async option vs the verified blocking
    fixture. Do not select one by visual resemblance, change the fixture or reopen DSL-21.
    The Library `12/6` vs `13/5` reference mismatch is independent and still unpaired.
  - **Cost/effect:** once evidence is supplied, at most 20 min for a single offline reconciliation
    of four root/ledger/digest/dimension rows and the exact 640 reference disposition; zero
    browser calls or writes to the stand, zero new exports. If any attachment or provenance is
    missing, leave the affected row unverified. Exact originals would unblock only preparation
    of those visual pairs, not the G1 guarded installed path, theme/axe/contrast, native outcomes,
    or 07/08. No general approval or criteria waiver is sought.
  - **0/8, G1 0/5.** Prior first failures and evidence are unchanged; 01/02 not retried, 04 not
    replayed, no 07/08, no runtime, guard, fixture, profile, export, PR or merge change.
- 2027-01-02 UTC — **Current Penpot reference inventory; export blocked before submit.**
  The owner approved a fresh current snapshot, not replay of uncertain old requests. Through
  the authorized editor, the Plugin API read **DSH Learn, revision 2351**. The indexed page/root,
  board names and canvas widths/heights were checked live for the export candidates. This is
  current source metadata, not an exporter baseline/readback token or a verified raster.

  | Reference scope | Result of the current inventory | Export disposition |
  | --- | --- | --- |
  | Approved r2350 pager and r2351 study/status + C-13 | 14 exact old originals retained, with their original revision, hash and raster sizes. Live Courses ready 640/1440 still says `1–6 из 12`; My Learning says `1–5 из 10`. | No duplicate; the Library specimen is still not the named `13 / 5/5/3` fixture. |
  | Four 1440 CHOICE task-fetch, S5/S6 × outline shown/hidden | Current names/dimensions match the [indexed roots](../../dsh-learn-roadmap-21/map.md#L67-L76). All four are the **same root IDs** as the uncertain historic requests; canvas `1440×1390` shown and `1440×1036` hidden. | Still **0/4 originals, 4/4 old outcomes unknown**. Keep the four IDs excluded. A new output directory or snapshot label cannot distinguish a new POST for those IDs: the runner does not submit a revision. |
  | Four disputed 640 CHOICE normal/task-fetch originals | Same indexed roots. All four live boards display `Шаги: 2/6` and `Баллы: 4/6`. Normal S6 still contains the async option, not the verified blocking-option text; pending boards contain no option text. The one-marker disagreement remains historical evidence, not a new raster observation. | No exact fixture pair established; no duplicate, substitute or artificial matching state. |
  | Independent missing 1440 Library/About/Program/Text originals | 14 distinct live root boards: seven Library loading, three requested-page-2 errors, About loading, syllabus loading and two Text loading (outline shown/hidden). The existing indexed milestone groups total 195 states: 23 had no designated r2295 archive raster; five of those already have verified r2351 originals, four are the excluded CHOICE roots, and 14 are these independent candidates. | Offline plan passed, batches `4/4/4/2` on the desktop page. **0/14 exported** because the same revision preflight is required for every batch. Other r2295 material stays historical; no blanket claim of staleness or current parity. |

  - The unchanged [exporter route guard](../../../scripts/penpot-export/browser.js#L23-L39)
    refused the standard editor context (`editor-origin-file-guard`): the open authorized tab
    lacked the required workspace hash route. The read-only revision check stopped before its
    HTTP request; there is no verified runner token. No documented alternate normal opening
    route was found. Did not rewrite the URL, change the guard, use a fallback exporter or
    invoke `run`. The [existing runner](../../../scripts/penpot-export/run.py#L225-L281)
    unit suite passed **17/17** offline. There were **zero new export requests, ZIPs, PNGs or
    verified ledgers**; nothing new to inspect visually. Prior ledgers remain intact.
  - Private evidence in `g1-current-references/`: `scope.tsv` maps exact root/state/geometry,
    `boards.json` retains the 14 candidate rows and 22 exclusions, `plan.stdout` and
    `preflight.md` preserve the verdict. The owned connector returned `stopped`; no stand run.
    Next: prove a normal supported editor context for the unchanged runner before any submit
    for those 14 independent roots. The four 1440 CHOICE rows still need their exact prior
    outcome or an independently identified authoritative distinct root. The 640 CHOICE and
    Library mismatches need matching approved input, not a new capture of the same content.
    No installed or visual acceptance credit. **0/8**, 01/02 gaps unchanged, 04 not replayed,
    07/08 gated. No design, fixture, guard, repository exporter, PR or merge change.
- 2027-01-02 UTC — **Normal editor re-entry checked; no export submitted.** The kit
  documents opening the required file in the existing editor and keeping its tab open;
  it does not prescribe a legacy hash route. The historical [DSL-11 r2351 success](11-mark-studied-progress.md#L257-L268)
  proves the runner worked in that session, not that today's ordinary file opening produces
  the same route. The independent review confirmed the unchanged [route and revision guard](../../../scripts/penpot-export/browser.js#L23-L50).
  - The owned connector was inactive before normal startup. In the exact DSH Learn context,
    the Penpot logo opened Recent in the same browser. The executor distinguished the exact
    DSH Learn tile from its copy. Ordinary activation of the tile and its heading was refused
    by the browser's target-coverage check; focus and Enter did not navigate. No force click,
    different file, handcrafted URL, login, account operation or guard change. A successful
    normal re-entry was not established; the starting context still lacked the required hash.
    No repeat revision request or new runner token. Source revision 2351 is from the prior
    Plugin API readback, not a new token. The owned connector was stopped.
  - **Corrected the 14-row inventory without changing the saved plan.** The earlier plan
    checked absence in the designated r2295 archive; it did not cover later Task receipts.
    All seven Library loading and three requested-page-2 candidates match the
    [DSL-80 address register](../../dsh-learn-roadmap-80/map.md#L55-L76) and
    [complete retained r2351 original registry](../../dsh-learn-roadmap-80/issues/03-stabilize-pager-and-activity.md#L45-L50):
    **10/14 already have r2351 originals recorded**. The four About/Program/Text loading roots
    also have exact retained originals documented in the [DSL-79 verification](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L114-L119),
    [DSL-81 rail receipt](../../dsh-learn-roadmap-81/issues/03-about-and-program-course-rails.md#L17-L22)
    and [DSL-82 retained material receipt](../../dsh-learn-roadmap-82/issues/03-center-reading-column.md#L177-L182).
    They were not verified here as r2351 bytes or shown stale; request their exact revision and
    immutable original receipts before treating any as a new export. No other worktree or
    its PNGs were opened. The corrected per-root disposition is in private
    `g1-current-references/normal-entry-reconciliation.tsv`.
  - The unchanged offline plan still parses (`14`, four batches `4/4/4/2`), but is **retired
    as a submission plan**. Keep the four uncertain CHOICE roots excluded, and the 14 previous
    approved originals untouched. Actual new requests / ZIPs / verified PNGs: **0 / 0 / 0**.
    Next: collect the sanctioned original/ledger handoff for those exact retained roots;
    submit only any proved residual, and only through a naturally accepted ordinary editor
    context after runner revision verification. The existing runner compares its own revision
    token after each batch; a separate API preflight does not pin the revision in the POST.
    No need to recapture same-state mismatches.
    Stand untouched, 43186 free. **0/8**; 01/02 installed gaps separate, 04 not replayed,
    07/08 gated. No new acceptance, PR or merge.
- 2027-01-02 UTC — **Retained 1440 originals reconciled in the Task-owned evidence.**
  Read only the 14 named PNGs from the approved handoffs. Independently checked PNG structure
  and chunk CRCs, dimensions, byte counts and SHA-256; exclusive private copies read back
  byte-for-byte. Opened all 14 for state inspection. The earlier 14 approved pager/study/C-13
  originals and their receipts were not changed. No editor, export job or product stand ran.

  | Reference group | Retained here | Revision provenance |
  | --- | ---: | --- |
  | DSL-80 Library, My Learning initial loading | 1 | The owner-provided exact r2351 source attestation, `1440×850`, 27,654 bytes and SHA-256 all match the delivered PNG. This is not a local read of the original exporter ledger. |
  | Remaining DSL-80 Library: six loading and three requested-page-2 failures | 9 | The source-owning Session reports exact matches in the prior r2351 registers. The named handoff contains the PNGs but no per-root source registry surfaced there; local hashes and dimensions establish the copies, not an independent match to r2351. |
  | DSL-79 About, Program and Text loading with outline shown/hidden | 4 | All fields match the approved `png-artifacts.tsv` rows 43–46. Their export revision is unrecorded; neither the later live file's r2351 nor a need to re-export follows from these rows. |
  | Four 1440 CHOICE task-fetch, S5/S6 × outline shown/hidden | 0 | All four historic submit outcomes remain unknown. Keep their existing exclusions. |

  - Visual readback shows seven Library placeholders and three distinct errors with the page-2
    notice and Retry. The two My Learning loading renders both show «Курсы»; their pixels do
    not identify page 2. About and Program loading are distinct; both Text renders retain lesson
    2.1, with the outline visible in only one. Sample counts and prototype controls do not
    establish a same-state product pair. No installed evidence or visual acceptance added.
  - Independent Sol `xhigh` review checked the source boundary. Private evidence:
    `g1-current-references/retained-originals-20270102/{inventory.tsv,visual-review.md}` and
    the 14 exact PNGs in that directory. No files are missing from the former 14-row plan;
    it remains retired. The only r2351 follow-up for the nine is a sanctioned extract from the
    existing source verification: exact file/page/revision plus the nine root-to-SHA-256
    mappings and verification status. For the other four, retain revision unknown unless
    an actual source receipt is found; no staleness has been established. No new export request.
    The 640 CHOICE and Library fixture mismatches, installed 01/02 gaps, and 04 no-replay
    remain separate. **0/8**, 07/08 gated. No design, guard, PR or merge change.
- 2027-01-02 UTC — **Library r2351 provenance reconciled.** The DSL-80 source owner supplied
  a compact extract attesting the exact file/page and nine root-to-SHA-256 pairs from both
  verified r2351 registers. Recomputed SHA-256 from the Task's own retained PNGs: **9/9 exact
  full-root and digest matches**, with dimensions and byte counts agreeing with the private
  inventory. No direct read of the source registers by Dot or this Task. With the earlier
  independently matched initial My Learning frame, **10/10 retained Library originals** now
  have r2351 provenance by source attestation plus local byte verification. The nine exact
  rows are in `g1-current-references/retained-originals-20270102/library-r2351-reconciliation.tsv`;
  the initial inventory was not rewritten. The independent Sol `xhigh` reviewer separately
  recomputed all nine local PNG hashes and confirmed the distinction between matched bytes
  and source-attested revision.
  - The four retained About/Program/Text originals still have unrecorded export revision;
    no staleness has been established. No remaining Library original request from the former
    14-row plan; it stays retired. Of the separate four missing 1440 CHOICE originals, none is
    verified and all four old requests remain excluded pending original evidence or reliable
    reconciliation; no retry or substitute. The prior 14 pager/study/C-13 originals are unchanged.
  - No editor, export, fixture, runtime or stand operation. The 640/Library data mismatch and
    installed 01/02 gaps remain separate; 04 not replayed, **0/8**, 07/08 gated. No new visual
    acceptance, PR or merge.
- 2027-01-02 UTC — **Exporter route diagnosis, source only; no correction authorized yet.**
  The existing [editor check](../../../scripts/penpot-export/browser.js#L23-L50) requires a
  top-level document, the expected HTTP(S) origin, exactly one matching query file identity,
  and the workspace hash. Revision reads also require a sole valid team identity. The
  [browser transport](../../../scripts/penpot-export/browser.js#L232-L251) keeps requests
  same-origin and refuses redirects. The prior approved connector exposed the exact design and
  Plugin API r2351, but did not satisfy the workspace hash check. The ordinary Recent-to-file
  attempt did not reopen the file. This proves an observed guard refusal, not whether the
  legitimate current editing route is unsupported or the active context was ineligible.
  - The [pinned 2.19.5 references](../../../docs/agents/design-acceptance.md#L43-L56) are for
    the exporter service protocol; the [earlier successful editor batches](11-mark-studied-progress.md#L257-L268)
    are historical. Neither identifies the currently deployed frontend build, canonical
    route parser, or normal file-opening link for the observed context. The
    [repository fixture](../../../tests/tooling/penpot-export-browser.test.ts#L7-L22) models the
    old accepted route; it is not vendor source. **No authoritative equivalent current route
    established from the allowed evidence.** Do not diagnose a stale verifier or broaden it
    on the strength of the absent hash alone. No editor, network probe, credential or config read.
  - **Conditional correction, not an implementation:** if the exact deployed frontend and its
    normal editor route/identity contract are proved, change only that route check. Require an
    exact documented editor form, top-level and exact approved origin/file, unambiguous identity
    fields in their documented locations, retained team validation and exclusion of dashboard/
    viewer contexts and redirects. Keep the approved editor and manifest ownership proof outside
    the parser. The existing runner scopes page/root from the manifest and checks ZIP membership;
    it does not verify the open page or that the board belongs to it. Preserve manifest scope,
    same-origin transport and the existing
    [revision/readback and ledger sequence](../../../scripts/penpot-export/run.py#L225-L281).
    That sequence compares the runner's baseline after each batch; neither a Plugin API read
    nor the existing POST pins a revision. Do not silently add an alternate parser or loosen
    identity to make a positive case pass.
  - A later approved change belongs in `scripts/penpot-export/browser.js`, with the existing
    deterministic browser-payload harness. Test one exact documented positive route; reject
    wrong origin/file, missing or duplicate/conflicting file/team
    identity, wrong route including dashboard/viewer, child frame and ambiguous parsing with
    no fetch. Preserve redirect rejection and separately assert no redirected follow-up.
    Independent Sol `xhigh` review found that two existing
    [file-identity negatives](../../../tests/tooling/penpot-export-browser.test.ts#L134-L147)
    also omit the workspace hash; isolate one invalid predicate per case in a future change.
    The team check is currently a revision-read requirement, not a match to a separately pinned
    team. No proposed route may rely on broader or ambiguous identity lookup. Existing mocks
    are not proof of the deployed route. No code or test changed or run in this source-only step.
  - **References and mismatches:** the [retained DSL-21 reconciliation](../../dsh-learn-roadmap-21/issues/07-verify-choice-on-the-shared-fixture.md#L35-L38)
    still supplies no reliable old submit outcome or original for any of the four 1440 CHOICE
    roots. Keep **0/4** and all exclusions. Only an exact retained original and verified receipt
    supplies a raster; reliable old request reconciliation or an independently authoritative
    distinct root may establish a different future export disposition. A tool correction would
    not change this. At 640, preserve the approved S5/S6 fixture and scoring: the CHOICE source
    has the completion-marker discrepancy and ready S6 async vs blocking. In Library preserve
    actual `13 / 5/5/3` versus ready `12/6` (`10/5` for My Learning in the reference). Mark each
    pair unverified unless an authoritative exact same-state reference and corresponding
    approved input are identified; do not synthesize totals, score, options or rows.
  - **Next for Dot:** obtain a sanitized frontend version/build identity and its matching
    official route source or documented editor-open contract; an owner-assisted normal opening
    in the existing authorized editor could later supply independent route/identity predicates
    without sharing a URL or granting a submit. Verify a concrete proposal before code. The
    old 14-row plan stays retired: 10 Library r2351 confirmed, four retained with unrecorded
    revision and no demonstrated staleness. No new independent G1 run justified; 01/02 were
    not retried, 04 not replayed, **0/8**, 07/08 gated. No PR, merge or visual acceptance.
- 2027-01-02 UTC — **Primary-source follow-up: Penpot's tagged frontend supports query routing.**
  Dot verified the [2.19.5 router](https://github.com/penpot/penpot/blob/2.19.5/frontend/src/app/main/router.cljs#L23-L53)
  and [location handling](https://github.com/penpot/penpot/blob/2.19.5/frontend/src/app/main/router.cljs#L78-L92),
  also present at the pinned release commit: the `screen` query selects the route, and the
  application base is checked by exact origin and pathname, not necessarily `/`.
  [Registered screens](https://github.com/penpot/penpot/blob/2.19.5/frontend/src/app/main/ui/routes.cljs#L31-L75)
  include `workspace`. The [legacy migration](https://github.com/penpot/penpot/blob/2.19.5/frontend/src/app/main/ui/routes.cljs#L229-L272)
  replaces recognized hash URLs with query routing; absence of the old hash is not an error on
  that frontend. The [dashboard file action](https://github.com/penpot/penpot/blob/2.19.5/frontend/src/app/main/ui/dashboard/grid.cljs#L309-L315)
  uses [workspace navigation](https://github.com/penpot/penpot/blob/2.19.5/frontend/src/app/main/data/common.cljs#L505-L523),
  which passes file, team and page identity when available. It can derive a page from current
  state or the first file page and omits unset values. Parameter order and the existence of
  every identity field are not guarantees of the upstream parser. The earlier exporter-server
  version report is separate from the current frontend identity.
  - **Review boundary:** upstream's duplicate handling is not the exporter's contract.
    Any later proposal must bind one documented editor base and top-level approved origin,
    one workspace screen, the exact approved file, and unambiguous team/page identities for
    the approved case. Wait for the loaded workspace: upstream may supply a default page
    after the first navigation, and a workspace route may still be read-only. Reject missing,
    duplicated (even equal), conflicting or misplaced
    identity fields, legacy/query collisions, dashboard/viewer, foreign origins/files and
    child frames before fetch. Do not equate the active editor page with every manifest batch;
    each intended page/root must independently be approved. Independent Sol `xhigh` review
    found that today's runner supplies expected origin/file and manifest target pages, not an
    independent expected team or allowed active-editor page set. Syntax alone does not prove
    those identities, and reading expected values from the same URL is not independent proof.
    Keep exact manifest scope,
    same-origin transport with redirect refusal, and existing revision/readback and ledger
    behavior. Test the one proved canonical route and single-fault negative cases using the
    existing deterministic payload harness, plus refusal to follow redirects or retry a submit.
    None of those tests could prove the deployed frontend version or a legitimate file opening.
  - **One read-only observation of the normal connector-opened tab:** top-level, expected
    origin, deployment base predicate, exactly one `screen=workspace` and one matching file
    identity all true. One syntactically valid team UUID and one page UUID, no duplicate
    identity query or conflicting hash. The page did **not** match the approved indexed set;
    independent intended-team equality was not established. The visible editor check did not
    establish a loaded editor, and no frontend build/version label was found. Initial
    Navigation Timing reported zero redirects; it cannot prove the full chain. No navigation,
    runner revision request, other probe, credential/config access or export; the connector
    was inactive before opening and the executor stopped only the one opened here.
  - **Decision: no change.** The observed query form is consistent with the tagged contract,
    not proof of the deployed build or the authorized loaded editor/page. Dot needs a
    trusted sanitized frontend build/version attestation and a normal fully loaded opening
    of the exact approved file/page with independently scoped team identity. Only then review
    a precise change. No exporter, test, design or guard edits; no stand or native retries.
    Ten Library r2351 originals and four of unrecorded revision retained without re-export;
    the four 1440 CHOICE requests remain excluded and the former plan retired. **0/8**;
    no material access, 04 replay, 07/08, visual acceptance, PR or merge.
- 2027-01-02 UTC — **Exact Desktop editor context check.** The expected DSH Learn file
  comes from the [DSL-80 live design receipt](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#L41-L47);
  the target `06 Desktop — 1440` comes from the [independent page register](../../dsh-learn-roadmap-80/map.md#L33-L38).
  The page register supplies a design identity, not team membership, editor authority or
  deployed frontend build. Source review found no independent team binding or trusted
  frontend build identity in the permitted receipts. Server version, source-file revision
  and the already observed query form cannot substitute for either.
  - The documented Plugin API `penpot.version` in the active app reports **2.19.5**. This
    is the app's own current version, not an inference from the export server. No independent
    build digest or deployment-to-upstream commit binding was available. Plugin API
    `currentFile` matched the expected file and listed the approved Desktop page; an
    active page root was exposed. The first read was before selecting Desktop, so it
    establishes file/page membership only, not the active Desktop context.
  - The operator selected `06 Desktop — 1440` once via the visible editor page list. The
    click command timed out; the subsequent read-only route predicates matched the expected
    origin, file and indexed page, without a second click. An intermediate Plugin API read
    reported a suspended tab, but the post-selection read in the ordinarily focused tab
    then confirmed exact `currentFile` and `currentPage`, the active canvas root and both
    approved Desktop board anchors. Source revision was **2351**, not a runner revision token.
    No dashboard, forced action, route rewrite, credential/config read or extra network probe.
    The operator stopped only the connector opened for this check; stop returned `stopped`.
  - The documented File/Page metadata used for this check does not attest effective edit
    rights or return a team binding. Readable canvas data do not establish edit authority;
    no trial write is appropriate. Independent review kept the exporter no-go unless team
    and effective editor scope are independently established. The prior route proposal
    remains conditional, with no change to identity, redirects, manifest, revision or ledger.
  - **Next for Dot:** obtain a sanitized authoritative team/project-to-file binding and effective
    editor-access attestation, and a deployment build receipt if exact equivalence with the
    upstream router is required. No owner-assisted page click is needed: the normal page
    selection already succeeded. Do not retry navigation or infer authority from its success.
    No code, design, export, stand or runner operation. Ten Library r2351 originals and four of
    unrecorded revision retained, no documented staleness; the four uncertain CHOICE requests
    remain excluded. **0/8**, installed gaps unchanged, 04 not replayed, 07/08 gated. No visual
    acceptance, PR or merge.
- 2027-01-02 UTC — **Project exporter route correction; deterministic scope only.**
  The prior ordinary navigation established the intended file/page and the current app's
  declared version 2.19.5. The tagged frontend sources above establish query `workspace`
  routing; no deployment image or commit equality is asserted. The owner's exact read-only
  export scope does not confer editor or sharing privileges. Independent expected team/page
  identities are not introduced by deriving them from the observed URL; the server remains
  authoritative and the operator's approved manifest still supplies exact target pages/roots.
  - [`browser.js`](../../../scripts/penpot-export/browser.js#L23-L62) now admits the documented
    query workspace form on the observed root base. It requires the existing top-level,
    exact HTTP(S) origin and exact single file identity, a single `screen=workspace`, single
    valid team and page UUIDs, only the four scoped query keys, and no fragment. Canonical
    legacy `#/workspace` remains supported without a query screen; ambiguous legacy tails,
    extra fields and non-root contexts are rejected. No prior supported noncanonical legacy
    variant was established. Active-page identity is not substituted for the manifest page.
    Team/page syntax is not an entitlement claim. The transport, revision lookup and result
    handling after the route check, Python runner, manifest, readback and ledger are unchanged.
  - [Deterministic payload checks](../../../tests/tooling/penpot-export-browser.test.ts#L64-L186)
    exercise both valid routes, exact manifest wire values and refusal before fetch for
    foreign context, invalid or ambiguous identity, dashboard/viewer and legacy/query
    collision. The modern revision case uses the unchanged team lookup. A synthetic HTTP 401
    returns only status, and a [simulated redirect rejection](../../../tests/tooling/penpot-export-browser.test.ts#L390-L411)
    returns a controlled error after one attempt, with no follow-up or retry. This is a mock of
    the project payload boundary, not a browser or server permission test.
  - The implementer's red checks first showed one rejected valid query case, then nine missing
    validation cases. The final focused `vitest run --project node --reporter=dot` payload
    suite passed **72/72**; unchanged Python runner checks **17/17**. `node --check`, scoped
    ESLint/Prettier and `git diff --check` passed. The added mock initially failed lint on an
    unnecessary `async`; after correction the focused checks passed. Private stdout/stderr,
    exit status and baseline checks are in `g1-query-exporter-correction/`. No aggregate claimed.
    Independent Sol `xhigh` review cleared the final route and test diff after verification
    of the simulated redirect refusal and the final lint-only adjustment. No live authority
    or compatibility beyond the documented, observed route is asserted.
  - No editor, live export, stand or product runtime check. The four unresolved old CHOICE
    requests stay excluded. Ten Library r2351 and four historical originals are retained;
    the retired 14-row plan was not reopened. Await Dot's separate decision only if ledger
    reconciliation establishes a genuine residual. **0/8**, installed gaps unchanged;
    no material access, 04 replay, 07/08, visual acceptance, PR or merge.
- 2027-01-02 UTC — **Four current CHOICE originals: offline admission refused, no submit.**
  The owner explicitly requested a fresh current snapshot, not a reconstruction of the old
  jobs. The four exact 1440 S5/S6 loading roots, with outline shown/hidden, were put in a separate
  prospective private plan. All four are also in the unchanged historical unknown-outcome set.
  Under the [export contract](../../../docs/agents/design-acceptance.md#L43-L52), the prospective
  plan retained all 22 exclusions. The unmodified [offline validator](../../../scripts/penpot-export/run.py#L70-L89)
  exited `1`: `Duplicate or previously addressed board`. Independent Sol `xhigh` review
  confirmed the exclusion applies before browser or output initialization. The remote
  [request body](../../../scripts/penpot-export/browser.js#L76-L97) has no revision or snapshot
  selector, so a new output directory or the corrected editor-route validator cannot make these
  same file/page/root addresses distinct. No exclusion was dropped and no old record was changed.
  - **For each of the four roots:** this new operation was not submitted; the historical
    outcome remains unknown; **0/4 originals verified**. No revision request, connector, runner
    `run`, ZIP, PNG or output directory. Owner intent, rejected private plan, old manifest digest
    and offline exit/stdout/stderr are in `g1-current-references/choice-current-admission-20270102/`.
    Next: obtain an exact verified retained original or reliable reconciliation of the previous
    request for the affected root; a genuinely distinct authoritative root would need its own
    reviewed scope. Do not retry or use a substitute to clear the exclusion.
  - No change to prior originals, 640/Library mismatches, installed 01/02 gaps or guards.
    Stand untouched, **0/8**, no material, 04 replay, 07/08, visual acceptance, PR or merge.
- 2027-01-02 UTC — **Deliberate current-snapshot export correction, offline only.** At
  15:19:43 and 15:20:04 MSK the owner explicitly requested adapting the project exporter after
  Dot explained why accidental repeats after an uncertain submission are blocked. The exact
  wording is in private `g1-deliberate-current-export/scope.md`. The approval covers one
  separately intended current operation for the exact four scoped CHOICE roots after Dot
  verifies the published code, not resuming a historic job or changing a past outcome. The
  first offline refusal and existing query-route correction remain unchanged as evidence.
  - The historical evidence is the original saved exclusion manifest and its existing
    `scope.tsv` rows for the four unknown outcomes, not recreated job messages. The planned
    scope is one exact page-scoped batch. A current runner revision token must be matched
    before the one possible POST and checked again after the ZIP; neither this token nor
    the separate local operation identity selects a snapshot in the server request body.
  - The [deliberate mode](../../../docs/agents/design-acceptance.md#deliberate-current-originals)
    requires a separate approval that binds exact manifest bytes, historic bytes and typed
    unknown rows, revision token and fixed private output. Ordinary mode still rejects the
    same exclusions. Offline `plan` only validates; `run` rechecks under the fixed receipt
    directory lock, creates one exclusive receipt and syncs its file and enclosing directories
    before the browser step. A consumed operation ID or any overlapping root for the same
    origin/file blocks a second admission in the designated checkout, even under a new ID,
    output name or altered page. A failed or uncertain run does not release the receipt.
    Inconsistent receipts fail closed. This is local operator/evidence trust, not server
    authorization or a distributed registry. Route, same-origin and redirect protections,
    normal revision/readback, PNG/ZIP verification and ledger rules are unchanged.
  - Independent Sol `xhigh` review cleared the final diff after red/green corrections for
    exact historic status, overlapping scope, durable directory sync and inconsistent
    receipts. Lead and reviewer each verified **34/34** offline Python runner cases;
    unchanged browser payload **72/72**. The scoped Markdown lint and whitespace checks
    passed. Exact commands, sanitized outputs and scoped evidence are in
    `g1-deliberate-current-export/`. No aggregate or live export is claimed.
  - No actual approval artifact, claim, editor, export, stand or product runtime was created.
    The four old CHOICE outcomes remain unknown, and all prior originals stay untouched.
    After Dot verifies the exact published diff, the next authorized step is to read the
    complete live revision token for the exact loaded file/page, bind only the agreed four
    roots to one private approval, confirm the offline plan, and run once if every check
    passes. On mismatch or uncertainty, stop with the receipts; no repeat under a new ID.
    **0/8**, installed gaps and 640/Library mismatches separate, no material action, 04 replay,
    07/08, visual acceptance, PR or merge.
- 2027-01-02 UTC — **Four current CHOICE originals: stopped at revision preflight; no submit.**
  On Dot-verified `af9efa4e`, the sole owned Penpot connector loaded the exact DSH Learn file.
  One normal page-selection action timed out, but subsequent exact route predicates and
  Plugin API readback confirmed the approved Desktop page; no second click. The app reported
  2.19.5 and file revision 2351. All four expected top-level CHOICE loading roots matched
  the indexed names and canvas sizes (`1440×1390` shown, `1440×1036` hidden).
  - The single published-runner read-only revision acquisition failed. Only the sanitized
    `read_only_revision_failed` category was retained; HTTP, timeout, guard and response
    validation causes cannot be distinguished. No complete revision token was written, and
    the Plugin API revision does not replace it. Before/after runner revision equality was
    not measured. No approval was created, the deliberate offline plan was not invoked,
    and no runner `run`, claim, submit intent, export POST, ZIP or output directory followed.
    The owned connector stop returned `stopped`; no retry.
  - **For all four roots:** confirmed non-submission for this operation and **0/4** new PNGs;
    earlier outcomes remain unknown. The exact candidate manifest and byte-checked historic
    copies were retained without changing the prior files or exclusions. Sanitized receipt:
    `g1-current-references/choice-deliberate-live/disposition.md`. Next for Dot: establish a
    supported source for the full runner revision token and a safe precise refusal category
    before considering another action; do not infer the cause or repeat this preflight here.
  - Prior Library originals and CHOICE/Library fixture mismatches remain separate from this
    check. No installed 01/02 completion, design edit, stand, material action or 04 replay.
    **0/8**, no 07/08, visual acceptance, PR or merge.
- 2027-01-02 UTC — **Revision preflight diagnosis; offline correction only.** The preserved
  report contains only the outer `read_only_revision_failed` category. Before this correction,
  the Python bridge also collapsed structured browser errors without HTTP status into one
  generic error. These two loss points explain why no precise diagnostic survived; they do
  not identify the original runtime failure. No response body or private browser data was
  recovered, and the original preflight was not retried.
  - Source review identified a separate compatibility risk: standard Transit JSON can cache
    keys, while the existing browser parser only recognizes literal metadata keys. This is
    reproducible offline with a synthetic compact response and an exact later file row:
    `revision-schema`, while the same row with literal keys succeeds. It is not evidence
    of what happened in the earlier tab. No decoder or metadata route was changed.
  - The [tagged team-recent method](https://github.com/penpot/penpot/blob/eaac3f58c42a56943c9e8e2ed4aedf580d4542dd/backend/src/app/rpc/commands/files.clj#L776-L818)
    is an authorized read and returns file ID, project ID, revision and modification instant.
    It is limited to ten recent rows per project and need not include the expected file.
    The [existing project read](https://github.com/penpot/penpot/blob/eaac3f58c42a56943c9e8e2ed4aedf580d4542dd/backend/src/app/rpc/commands/files.clj#L273-L313)
    requires a known project and project read permission; it is not discovery or a fallback.
    The [tagged Plugin API File](https://github.com/penpot/penpot/blob/eaac3f58c42a56943c9e8e2ed4aedf580d4542dd/plugins/libs/plugin-types/index.d.ts#L1618-L1695)
    exposes the design revision, not the project and modification fields of the full token.
  - [`revision MANIFEST NEW_TOKEN_FILE`](../../../docs/agents/design-acceptance.md#deliberate-current-originals)
    uses one guarded same-origin GET through the existing authorized editor. It has no export
    admission or submit path. It writes only the four validated revision fields to a new private
    file on success. Failure reports the CLI stage, an allowlisted browser code (e.g. editor,
    request, transport, Transit or revision schema), a valid HTTP status, or a fixed invalid
    result category. No raw response, credentials, URL or unrecognized exception text.
  - Focused offline checks on the final candidate: Python runner **42/42**, browser-payload
    suite **72/72**, scoped ESLint, Prettier, Markdown lint and whitespace checks passed.
    Independent Sol `xhigh` review reproduced both suites and found no blocking issue in
    error handling or the read-only CLI path. Actual test streams and source provenance
    are in `g1-revision-diagnostics/`.
  - After Dot checks this publication, the supported next action is the read-only `revision`
    command on the exact authorized open context, retaining only its safe category on refusal.
    Stop on access refusal, missing file or invalid metadata; do not use partial tokens,
    alternative routes or a POST. No editor, new live preflight, approval, claim or export ran
    during this correction. Earlier outcomes and prior originals are unchanged; **0/8**, no
    stand, material action, 04 replay, 07/08, visual acceptance, PR or merge.
- 2027-01-02 UTC — **Four current CHOICE originals verified, one deliberate export.** On
  Dot-verified `e33a6733`, the standard connector opened the exact DSH Learn file and selected
  `06 Desktop — 1440` through the page list. The one selection timed out but subsequent route
  and Plugin API checks confirmed it without a second click. Penpot 2.19.5, source revision
  **2351**, and the exact names, canvas sizes and top-level membership of all four scoped
  CHOICE loading roots matched. The one corrected `revision` command exited `0`; the complete
  four-field result stayed private and matched the live design revision. This success does
  not diagnose the earlier failed read.
  - The offline plan exited `0`: four boards, one page-scoped batch, unspent approval, all
    historical exclusions unchanged. The one `run` exited `0`: one durable reservation, one
    submit intent and accepted job, one ZIP and one verified batch for four PNGs. The full
    pre-submit runner metadata matched the approval; the post-ZIP readback matched the full
    baseline before PNG certification. The operator stopped the owned connector; no repeat.
  - Independently checked the ZIP member set, byte-for-byte match of the four extracted files,
    PNG dimensions and SHA-256 against the complete register. ZIP: 223925 bytes, SHA-256
    `9e760199375bbe9e0b12e900d5f54c333ea54e53d3fe79aebd3530cbdc3eb896`.

  | CHOICE loading, 1440 | Dimensions | Bytes | SHA-256 |
  | --- | --- | ---: | --- |
  | S5, outline shown | 1440×1390 | 100704 | `cd109bb04a26db8a34679dc33768d938cb8d97db6d35af3d05c5244e7f3dd74a` |
  | S5, outline hidden | 1440×1036 | 29480 | `e90df8982872dd5c7b44c83d5c2d4d6d7ab8539525eedb4478e2a0b2a0415abe` |
  | S6, outline shown | 1440×1390 | 100654 | `9d561b0e980285ce0421ecb3d1e9b1bbcb5a06e152add8159f0adb5d44d15f9b` |
  | S6, outline hidden | 1440×1036 | 29474 | `7c6c7909074a38511792ee57aac933ae00eb84d3bfa9b7d0f00e8615c26b4577` |

  - Inspected each original: correct active-step variants, outline present or absent as
    indexed, and loading skeleton with lesson header. Prototype action strip remains in
    each full original; it is not an implemented-product requirement. The separate operation
    holds the original ZIP/PNGs and verified register; sanitized checks are retained in
    `g1-current-references/choice-corrected-preflight/`. The four historical request outcomes
    remain unknown; historical evidence and previously retained originals are unchanged.
  - This fills the four-original reference gap only. At 640, the CHOICE fixture's one marker
    and blocking load do not pair with the indexed 2/6 and asynchronous S6 states.
    Library 12/6 and My Learning 10/5 plus cards still do not pair with the named 13-course
    fixture. No unexpected roots, stand, design edits, material action, 04 replay, 07/08,
    visual acceptance, PR or merge. Installed 01/02 gaps are unchanged; **0/8**.
- 2027-01-02 UTC — **Current CHOICE reference pairing and independent G1 trial.** On
  `fdb5f35c` (recorded integrated base `cda51340`), the four r2351 originals above were
  independently inspected. S5 and S6 are the third and fourth active markers respectively,
  not the fifth and sixth markers. Both outline variants keep the Russian lesson header
  and task-loading skeleton; the ready options are not in these four PNGs. Each shows
  `2/6` steps and `4/6` points with only one completed marker. The authoritative
  [PROG/SCORE reconciliation](../../../docs/business-logic/attempts-scores-progress.md#L447-L456)
  already classifies those figures as illustrative, not product inputs. At 640, the same
  progress mismatch and the ready S6 async-vs-blocking option difference remain separate.
  Do not seed false completion, substitute a ready board, or change scoring or Penpot.
  - The [existing Russian fixture](../../../tests/fixtures/sample-course/russian-reading-data.ts#L193-L299)
    has the matching lesson and native S5/S6 positions. It has two text markers, not
    text plus video, and a five-point maximum in that lesson (two two-point CHOICE steps,
    one [one-point text exercise](../../../tests/fixtures/sample-course/russian-reading-data.ts#L156-L164)
    and one zero-point exercise). One confirmed correct opposite CHOICE would yield `1/6`
    and `2/5` for this fixture, not the board's values. That is a source-derived example,
    not a seeded or observed result. The shown-outline originals also have a different course
    title. Thus even a matching loading/outline geometry witness would not be an exact pair.
    The existing [installed transition witness](../../../tests/e2e/stand.spec.ts#L4362-L4423)
    uses a 640 CSS px client-delivery hold on its own isolated setup; the
    [historical run](21-choice-exercises.md#L281-L287) observed 292 and 2,066 ms. It is not a
    1440 installed comparison or a no-write guard. Normal rendering or entry can save last
    place, course and outline preference; the retained named audit is paging only.
    No reviewed exact 1440, four-state, no-write route is established. Changing the port or
    using another profile, forcing data in the UI or claiming the historical hold as a current
    capture would not close it. **0/4** exact installed 1440 pairs: no new product screenshot,
    focus, contrast or axe result for any of the four states.
  - Library remains separate: the [approved DSL-80 rule](80-polish-course-library.md#L109-L119)
    puts current PRD/LIB over legacy row counts. The named native fixture stays 13 courses
    (`5/5/3`); the 12/6 All Courses and 10/5 plus cards My Learning originals are not exact
    native product pairs. The [existing My Learning visual projection](../../../tests/fixtures/sample-course/russian-reading-visual.ts#L29-L85)
    can supply 10 in-progress and two independent recent cards as synthetic inputs only.
    It does not cover All Courses or prove native progress/Continue. Neither it nor the
    original exports changes native counts or paging requirements.
  - Independent no-write 05 trial: `pnpm run build` exited `0` in 17.37 s; the existing
    [built-client descriptor case](../../../tests/client/panel.test.tsx#L76-L112) ran alone
    under Vitest's Client project in 2.64 s (1 passed, 7 not selected, exit `0`). It verified
    localized labels and a decorative, non-focusable glyph in a mounted adapter, not native
    tab naming, focus contrast or axe. The separate [mounted lesson-marker case](../../../tests/client/lesson-frame.test.tsx#L178-L208)
    also passed (1 passed, 7 not selected, exit `0`, 2.82 s), checking current/completed labels,
    Russian counters and local selection without another read or write. Its three-step test
    input is not the six-marker CHOICE specimen. No estimate for a full native matrix is
    justified from these trials while the supported route and 07/08 gates remain closed.
    Exact commands and independent source review are in `g1-current-reference-pairing/`.
  - Next for Dot: keep the exact-source pairing gaps explicit. After the established gates,
    use a reviewed owned fixture and read-only route with measured panel width, no fake
    progress and separately scoped focus/contrast/axe. A geometry-only witness can exclude
    the settled sample figures but cannot count as a full exact-state pair. No Learn-owned
    defect was proved by these mismatches, so no product correction was made. No stand or
    retained profile reopened, no 01/02 replay, no new export, no 04/07/08 or acceptance.
    Installed 01–05 gaps remain open, **0/8**; no PR or merge.
- 2027-01-02 UTC — **Partial visual comparison, with sample data excluded.** On `4784081e`,
  an offline raw-pixel measurement rechecked the four verified r2351 PNG hashes. S5 and S6
  have identical geometry within each outline mode: three groups of three 14 px bars at
  `y=202/224/246`, `308/330/352`, `414/436/458`, widths `989/831/593` px. The bar left edge
  is `x=338` with the 240 px outline and `x=218` without it. Flat pixels are `#ebeef2` on
  `#ffffff`; this is reference paint, not a product contrast or focus measurement. Report
  geometry without requiring the illustrative titles, progress or scoring to match.
  - Independent source review: [Learn skeleton declarations](../../../packages/learn/src/client/library/read-skeleton.tsx#L13-L35)
    agree on 14 px bars, 8 px row gaps and 48 px group gaps, but cap the middle group's last
    bar at `56%` for material instead of the board's approximately `60%`. That is a real
    Learn-owned decorative declaration difference, not a demonstrated product defect.
    [Lesson layout styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L68-L111)
    use a 240 px outline and center the material; this predicts the direction and half-width
    shift, not exact installed coordinates. Semantic theme layers and the reduced-motion rule
    stay in force; do not make a sampled flat reference color into a hardcoded product value.
    The full PNG heights include a prototype footer, not a required product control or height.
  - Independent installed-route review found no ready supported native four-state seam.
    The historical [CHOICE client-delivery witness](../../../tests/e2e/stand.spec.ts#L4362-L4423)
    is bound to another Task's approved 640-only route and forbids a port override; no
    port transplant or retained-profile reuse. The Task's existing 43186 suite does not
    admit those four CHOICE cells, and its general selection includes the forbidden 04
    replay. Ordinary setup writes may be allowed in a reviewed new owned synthetic run,
    but do not grant an unreviewed route. No unchanged no-write observer was rerun or weakened.
  - Library remains a separate comparison. The ten retained r2351 cases are loading and
    requested-page-2 failure, not the eight r2350 ready pager originals. The retained r2351
    All Courses page-2 drawing shows skeleton bars; the accepted [DSL-80 rule](80-polish-course-library.md#L109-L119)
    keeps confirmed rows and the pager during an in-flight later page. Its skeleton is not
    the product target. The earlier installed Base Light 640 named check (above, 24 px
    pager clearance and three focus samples above 3:1) was kept as historical evidence,
    not replayed; 13 courses and `5/5/3` remain the native input without projection.
  - The private mounted probe held the existing scoped step read on all four S5/S6 ×
    shown/hidden 1440 inputs. It exercised the Learn Client with a fake host, the Russian
    fixture's six steps and five-point maximum, and no fabricated completed step or points:
    `0/6` and `0/5`, not the sample `2/6` and `4/6`. It observed the correct current marker
    (3 or 4), heading, one decorative 3×3 skeleton, one live loading announcement and no
    stale answer form. The menu and outline state agreed with the shown/hidden cell. Only
    the ordinary preference write hit the in-memory stub; no durable fixture was created.
    The shown CSS branch uses a 240 px grid rail and the hidden branch flex; the region keeps
    its declared 1056 px maximum and 22 rem minimum block size while unsettled. Mocked width
    selects the React branch, not physical coordinates; jsdom does not resolve the container
    query or perform native paint, typography or contrast. The first probe failed due to a
    test-only `rem` versus `px` representation assertion; no product file changed.
  - Final probe: **4/4** mounted (S5 shown/hidden, S6 shown/hidden), exit `0`, 3.95 s wall;
    zero local axe violations with `color-contrast` disabled. Learn's loading label is
    `Загрузка материала…`; the reference caption is `Задание`. These are different surface
    copy, not a reason to require the sample text or infer an accessibility failure. The
    180 ms transition uses a fake clock and is not elapsed installed or server time. The
    lead reran the final mounted probe: **4/4**, exit `0`; independent Sol `xhigh` review
    verified the scope, retained first failure and evidence distinctions without a live rerun.
  - Existing local cases also passed: **5** adjacent lesson/step cases, **1** 640 overlay
    focus/selection case with mocked width, and **6** Library cases (initial wait/retry,
    confirmed-page retention, next-page failure/exact Retry, pager, recent cards and
    structural axe). The 640 test uses a three-step lesson, not a CHOICE pixel pair. The
    Library checks use mounted synthetic reads, not a new installed 13-course run. Commands,
    first failure and final outputs are retained in `g1-geometry-mounted/receipt.md`; source
    pixel measurements are in `g1-geometry-comparison/reference-geometry.stdout`.
  - **0/4 installed/pixel pairs; 0/8 acceptance.** No new native CSS rectangles, theme/contrast,
    keyboard or installed axe claims. No stand, browser or durable fixture was created;
    prior profiles and evidence stay preserved. No new export, design edit, 01/02 replay,
    material action, 04/07/08, PR or merge. Next for Dot: after the existing gates, establish
    a reviewed ordinary owned fixture route and measure real panel width, layout, paint and
    focus without forcing example counters. No remaining owner decision on those counters.
- 2027-01-02 UTC — **A dedicated native CHOICE route, with lifecycle still gated.** On
  `c385a27b`, the Task's reserved port 43186 had no listener. A metadata-only check found
  the canonical stand directory, home, workspace and run directories still present. No
  profile, launcher or credential content was read. The [stock layout](../../../scripts/stand/layout.ts#L42-L52)
  fixes the disposable root per checkout, and [the startup CLI](../../../scripts/stand.ts#L1738-L1773)
  does not accept a replacement root or profile. Under the [preservation rule](../../../README.md#L123-L132),
  no retained home was restarted, moved, copied or reset. A free port is not a fresh fixture.
  The distinct normal run needs an explicitly assigned fresh Task-owned canonical lifecycle;
  this test seam does not provide one or prove a successful native bootstrap.
  - Independent source review confirmed the ordinary lesson action calls
    [the first-marker resolver](../../../packages/learn/src/client/library/window.ts#L476-L496)
    and [opens that step before other lesson markers are available](../../../packages/learn/src/client/library/window.ts#L1160-L1207).
    The first marker is text. The owner clarified that rendering it normally on the new
    isolated synthetic fixture, then selecting real marker 3/4, is allowed, as are the ordinary
    last-place and outline-preference effects in that fixture. It does not mark the text
    studied or submit an answer. No fabricated resume, private route or forced input is needed.
    The logical `getStep` read uses the normal unary POST; the scoped test is to hold the
    genuine addressed reply, not send an answer or change the HTTP method.
  - The private test-only candidate isolated S5/S6 and the two outline modes from 04. Review
    found that its traffic observer checked unexpected writes only after the requests had
    gone to the Host. It did not prevent extra/unknown writes or verify the allowed preference
    and last-place acknowledgements before measurement. A strict one-shot hold for the exact
    CHOICE reply does not solve that separate problem. The [existing retained-route guard](../../../tests/e2e/russian-reading-route.ts#L54-L120)
    is bound to the old 43180 scope and has a different operation set; it was not copied,
    relaxed or port-transplanted. Only a fresh owned fixture with an independently reviewed
    entry and pre-forward scope can support this test. The scope must allow only the proven
    necessary synthetic navigation effects, deny unexpected writes before forwarding, and
    hold one correlated native CHOICE reply without substitution or retry. Independent
    Sol `xhigh` review after the navigation clarification kept both the lifecycle and
    traffic gates closed. The future check must verify the exact owned launch and that
    no model was configured; the sample web arguments alone do not prove that condition.
  - The candidate was not integrated. Its private offline trial listed just the selected
    case in each of four invocations and rejected a mixed selector. 31 focused offline tests
    passed, but scoped lint on the rejected draft still reported complexity. After restoring
    all six draft paths, the existing browser-safety suite passed 29/29 and the baseline
    placeholder selection still listed one case. Those are offline checks, not a native trial.
    No stand, browser or mounted rerun; historical profiles and 43182 selection unchanged.
- 2027-01-02 UTC — **Native seam recovery, lifecycle surveyed separately.** The stock
  per-checkout stand root cannot be moved or overridden. A fresh private worktree of this
  same Task is nevertheless a supported placement: the stock README covers it, and the
  earlier clean-placement receipt above records a successful launch with the same reserved
  port without touching the old profile. The proposed auxiliary worktree name was absent
  below the owned canonical parent, and 43186 had no listener. No worktree was created and
  no port, profile or runtime changed. Before use, pin the reviewed source there, record
  the auxiliary ownership and serialize the existing port reservation through Dot, check
  that the new stand root is absent, and recheck isolation and the port at launch. This
  is a technical placement decision, not a second Task or a new product requirement.
  - The launch is not yet demonstrated offline. The stock path builds/packs Learn, then
    [adds the pinned Sidebar, local Learn archive and fixture](../../../scripts/stand.ts#L304-L331)
    without an offline switch, in an [isolated home/cache](../../../scripts/stand/layout.ts#L168-L222).
    A local Learn archive does not prove that the sidebar and transitive dependencies are
    available there without network. The owner clarified that the ordinary pinned Sidebar
    acquisition documented in the [stock stand setup](../../../README.md#L105-L109) is allowed
    from the verified official source during provisioning; prefer the authorized cached
    artifact if available. Preserve the exact version and record integrity and loaded
    identity. That permission is not a native product network route, model access, an
    alternate downloader, or a reason to copy a saved profile. No install or probe ran.
  - The reviewed [test-only pre-admission adapter](../../../tests/e2e/russian-reading-route.ts#L350-L544)
    is for one exact 43186 page/frame action supplied by its caller: `getStep`, `saveLastPlace`,
    or one-field `savePanelPreferences`. It claims before forwarding, requires synchronous
    caller proof before forwarding and before releasing a correlated genuine acknowledgement,
    and refuses mismatches, duplicates or a closed scope without fallback, redirect or retry.
    A cleanup fault after delivery cannot cause a second settlement. It does not register
    routes, perform sign-in, prove the fixture actor by itself, or guard unrelated traffic.
    The historical 43180/43182 paths and existing Playwright selection are unchanged.
  - Eleven deterministic [adapter cases](../../../tests/stand/browser-safety.test.ts#L261-L463)
    cover admission, denial, overlapping requests, response proof and cleanup. The lead ran
    `pnpm run test:stand`: **195/195**, 9 files, 3.17 s wall, exit `0`; the focused browser-safety
    file had **40/40**. Scoped ESLint, Prettier and whitespace passed; the implementer's full
    typecheck passed. Independent Sol `xhigh` review cleared the two-file diff for offline
    integration only after the cleanup regression passed. Actual streams retained in
    `g1-native-choice-seam/`. No aggregate or native result is claimed.
  - **No native launch or held-case replay.** There is no reviewed 43186 consumer that
    registers the scope before the browser actions, proves the real owned actor/workspace,
    accounts for normal synthetic bootstrap, and denies unexpected writes through teardown.
    The next technical step for Dot is to review that specific wiring against the proposed
    auxiliary lifecycle and verified artifact source. Only then run one S5 shown trial and
    use actual timing to scope any remaining cases. No owner decision is needed on routine
    dependency acquisition or normal text entry. Prior originals/profiles preserved;
    **0/4** installed CHOICE comparisons, **0/8** acceptance, no 04/07/08, PR or merge.
- 2027-01-02 UTC — **Consumer admission on `1aa1a779`, before any native trial.** The proposed
  same-Task auxiliary placement is still absent and the existing 43186 reservation has no
  listener. No lifecycle was started. The [stock process assertion](../../../tests/e2e/stand.spec.ts#L384-L418)
  can verify the exact sample runner, listener child and filesystem workspace; it does not
  attest the active browser Workspace or chat. The [existing chat relation probe](../../../tests/e2e/stand.spec.ts#L1003-L1048)
  checks the pane against an already visible chat, not the creation or workspace ancestry
  of that chat. Neither substitutes for the consumer's fail-closed ownership predicate.
  - The [normal workspace helper](../../../tests/e2e/stand.spec.ts#L2813-L2863) can register
    the directory when the workspace does not exist. The earlier guarded bootstrap still
    left ten requests unclassified and never obtained a workspace/session create receipt.
    Exact known native operations are not evidence that these ten were those operations.
    Neither a page-local Learn unary guard nor post-dispatch traffic counts cover the native
    workspace/session bootstrap or mux subscription. The missing gate is the exact supported
    bootstrap and actor/workspace proof with a pre-forward scope from sign-in through teardown.
  - Independent review of the pinned DSH 0.3.0-rc.4 workspace navigation found that an empty
    native registry triggers `initializeDefault` and may then create a session. The default
    service chooses a Documents-based path; its no-address request does not bind it to the
    stand listener's working directory. Reusing an already visible chat does not prove a fresh
    actor. The [named fixture only seeds a native actor in a separate mode](../../../tests/fixtures/sample-course/reading-fixture.ts#L1115-L1133),
    and that mode is bound to the historical 43180 witness; it is not a stock 43186 seed.
    There is no reviewed ready-made actor for the proposed fresh placement.
  - A future scope needs either an already supported, independently verified synthetic
    actor/workspace preparation or a separately reviewed, exact bootstrap within the new
    owned fixture. Bind any necessary workspace registration to the canonical synthetic
    directory and the session to its acknowledged workspace. Do not approve the no-address
    default or the ten unknowns by name or by omission. The context-level scope must start
    before the ordinary sign-in, cover the pinned native mux as well as HTTP, and last through
    context close. Only then can it host one genuine selected CHOICE response hold. The
    existing stock `withModel=false` branch remains the intended launch; it was not run and
    does not establish a loaded identity or an observed no-model result.
  - **Independent Sol `xhigh` verdict: no consumer or trial on this evidence.** The
    implementer stopped at the source gate; no test-only or product code changed and no
    new test was run. The next decision is whether to use an already verified and supported
    synthetic actor, or to explicitly scope one ordinary `workspace/create` at the canonical
    owned path and one `session/create` bound to its acknowledged workspace. Neither is
    implied by permission to render text on an already owned fixture. Before a live attempt,
    review that exact setup and its readback, the full context fence and denial cases offline.
    No worktree creation, install, sign-in or browser launch. Prior 195/195 stays an offline
    result of the preceding revision; no rerun. No profile or original changed; **0/4**
    installed pairs, **0/8** acceptance, no material mutation, 04/07/08, PR or merge.
- 2027-01-02 UTC — **One-time synthetic bootstrap authorization clarified.** The owner
  confirmed that a normal documented one-time creation of a fresh owned Workspace and
  session is in scope. This resolves the permission choice above, not the proof of the
  actual request, destination, response and live actor. It is separate from the previous
  no-write audit. An acknowledged exact path is required for Workspace creation; a returned
  session ID alone does not prove workspace membership, effective directory or Learn pane
  ownership. An uncertain reply or an attach failure is not proof of non-creation and is
  not a reason to repeat. The deny-by-default boundary remains in force.
  - Pinned UI source shows that the ordinary picker calls `workspace/create` for the
    selected path and proceeds to session opening as soon as the Workspace reply returns.
    A future reviewed consumer must bind and arm the one exact session allowance after
    validating the Workspace reply, before releasing that unchanged reply to the UI.
    A delayed observer cannot establish the boundary. The source also exposes a handled
    default-initialization refusal branch; that is a candidate for scoped review, not a
    runtime observation or permission to forward an unaddressed default operation.
  - The pinned workspace controller's public `documentsDirectory` setting selects a parent
    under which the service makes its own default workspace, not the exact fixture directory.
    The stock stand CLI does not expose that setting or an arbitrary patch; the fixture enable
    patch only enables the fixture. The source-supported narrow route would leave the default
    request unforwarded and use the exact-path picker. Require a genuine fresh Workspace reply
    with the canonical path and no pre-existing sessions, then one native session create for
    that acknowledged workspace. Verify membership, effective directory and pane ownership
    separately. No fake response, custom request or altered stock auth/redirect is allowed.
  - A separate transport gate remains: stock Session follow requests `activate:true` and
    `assistantStream:true`. In the pinned Host, follow may promote a prepared session before
    it returns the first snapshot. A genuine fresh create acknowledgement shows a live
    session at creation, not the observation source of a later follow. The exposed stream
    does not attest that precondition through context close; wrapping every stream as a read
    or rewriting the activation flag would change the contract. The WebSocket routing API
    by itself also lacks the initiating frame evidence of the HTTP Request API.
  - **Independent Sol `xhigh` verdict after the clarification: no consumer diff or trial.**
    The scoped HTTP plan is viable from source only; neither its browser entry nor its
    native acknowledgement chain was exercised. The next technical gate is supported proof
    that each admitted follow belongs to the single freshly acknowledged, live synthetic
    actor and cannot promote another session, or an explicitly scoped review of the exact
    stock activation for that actor. Independently bind the WebSocket to the isolated
    document and refuse foreign or unknown traffic before forwarding. Do not infer this
    proof from the route, port, lagging snapshot or an unchanged `verify()` callback.
  - No worktree, install, sign-in, test, profile change, native request or stand launch.
    The previous offline 195/195 and no-write audit are unchanged, not new runtime evidence.
    Exact pinned-source notes are retained in `g1-native-choice-bootstrap/source-evidence.md`.
    Port 43186 remained free at the metadata checkpoint; **0/4** installed CHOICE comparisons,
    **0/8** acceptance, no material mutation, 04/07/08, PR or merge.
- 2027-01-02 UTC — **Stock activation authorization, exact actor and document scope.**
  The ordinary activation of the single genuinely acknowledged fresh synthetic session is
  in scope. This resolves the activation permission choice without changing stock flags or
  approving any other actor, model or write. The remaining admission is technical: prove
  the exact Workspace/session relationship and the initiating browser document before
  forwarding follow. The proposed auxiliary worktree is still absent and the Task port has
  no listener; no launch or install was attempted.
  - The pinned Playwright 1.66.1 public WebSocket route exposes page/context selection and
    a URL/message channel, not the initiating frame or document. Page scope can still match
    a subframe of that page. The passive WebSocket observer only counts events. The existing
    [isolated browser configuration](../../../playwright.config.ts#L11-L36) uses a worker
    block only for a different retained scenario; even that setting does not prove which
    frame or document within a page initiated the route. An exact native follow address
    identifies its destination session, not the browser document that sent it.
  - The [reviewed HTTP adapter](../../../tests/e2e/russian-reading-route.ts#L428-L541) only
    handles one supplied request. It cannot fence sign-in or mux traffic, verify a fresh
    browser actor by itself, or turn a late page event into a pre-forward proof. Ordinary
    no-model setup on the owned synthetic fixture still requires its own effective install
    and isolation evidence; a port, process argument or visible pane is not enough.
  - Independent G1 alternative, not run: Base Light launcher with the native sidebar at
    **actual 320 CSS px after Learn closes**. The [existing splitter helper](../../../tests/e2e/dsl86-g1-audit.ts#L64-L70)
    supports the closed sidebar, whereas the [earlier witness](../../../tests/e2e/dsl86-g1-audit.ts#L1633-L1651)
    resized the open pane and only recorded the closed width (321 px in the retained result).
    A separately verified no-model entry could check Guide/More and keyboard reopen at
    exact closed width without entering lesson material. A wide fallback is not the case.
    This avoids the CHOICE action and 04, but does not waive safe ownership at startup.
  - **Independent Sol `xhigh` review agrees: no supported stock consumer established.**
    The pinned public CDP network event has an optional initiator and a network request ID,
    but the Playwright route does not expose a matching ID at its pre-forward decision.
    Worker-wide egress is not proved by the frame routing shim. A later DOM/snapshot check,
    known destination session, or network event cannot authorize forwarding. A future
    attempt needs supported pre-connect document attribution or verified isolation excluding
    other documents and workers before scripts run and until close. Do not patch stock flags,
    use private browser hooks, or admit unknown/foreign mux traffic. No consumer was added.
  - Independent G1/03 local work: one existing [exact source-pin recovery test](../../../tests/client/step-source-image.test.tsx#L533-L584)
    passed (`pnpm exec vitest run --project client` with the exact file and name filter,
    1 passed, 20 not selected, exit `0`, 2.91 s wall). It verifies rejection of a stale
    closed-source reply and an incorrect locator, exact-pin Retry with a new signal,
    restored focus and no second material read, against mounted substitutes only. This is
    neither the native contrast result nor a new source/material mutation. Evidence is in
    `g1-choice-actor-isolation/`. No fresh native timing forecast can be based on that test.
  - **No native trial**: no worktree creation, install, sign-in or browser launch. The
    previous offline adapter and no-write audit are unchanged, as are retained originals
    and profiles. **0/4** installed CHOICE comparisons, **0/8** acceptance, no 04/07/08,
    PR or merge. No further owner decision about ordinary Workspace/session creation
    or exact stock activation is needed; the remaining issue is document attribution.
- 2027-01-02 UTC — **Stock context and fixture isolation, independent G1 checks.** Changed
  method on `be24a7a4`: check the documented lifetime and ownership of the disposable stand,
  browser context and synthetic actor; no second investigation of WebSocket routing internals.
  Two distinct, existing mounted cases ran with one focused Vitest Client invocation:
  the [02 confirmed-counter refresh](../../../tests/client/program-page.test.tsx#L216-L286)
  retains the prepared lesson row and focus while the course material percentage and step
  count update without changing confirmed points; the [03 prose/code measure](../../../tests/client/step-material.test.tsx#L2749-L2770)
  caps ordinary prose without capping the containing fenced code item. **2/2 passed**, 118 not
  selected, exit `0`, 3.01 s wall. These do not repeat the prior source-pin or CHOICE probes,
  and do not establish native `getProgram`, text paint, scroll, axe or contrast. Exact outputs
  and exit are retained in `g1-stock-isolation/`.
  - The fresh independent Sol `xhigh` review checked the stock [disposable isolation rules](../../../README.md#L123-L134),
    [namespace launcher](../../../scripts/stand/disposable-namespace.ts#L21-L48) and
    [browser configuration](../../../playwright.config.ts#L11-L36). The fresh homes,
    loopback, PID namespace, Chromium sandbox and local single-use context separate this
    stand from other data and runs. One Playwright worker is runner concurrency, not one
    initiating document. The established configuration does not prevent child/new/replaced
    documents or all browser workers before scripts and through context close; sign-in
    checks and events after dispatch are not that guarantee. No alternate private adapter
    or guard relaxation was proposed.
  - The [normal Russian sample](../../../tests/fixtures/sample-course/index.ts#L67-L89)
    does not create a native actor. The [special seed](../../../tests/fixtures/sample-course/reading-fixture.ts#L1015-L1060)
    intentionally contains two workspace/session pairs and is not an exclusive 43186 actor.
    Ordinary creation and activation of the exact one acknowledged actor are authorized,
    but the stock fixture provides neither document exclusion nor proof that only that
    actor is reachable. The no-model launch option does not change those facts.
  - One additional [unavailable-image case](../../../tests/client/step-source-image.test.tsx#L468-L499)
    passed alone, exit `0`, 3.04 s wall (20 not selected): no image or Retry, preserved alt,
    caption, source and neighboring text, and no source fetch. This is a separate mounted
    `fileUnavailable` branch, not the earlier failed fetch/retry or exact-pin witness.
  - **No supported stock isolation for the required native gate; stop this investigation.**
    Keep the four CHOICE cells and independent closed-sidebar 320 px cell explicitly unrun
    for disposition. For a future native check, use a supported owned fixture that excludes
    other documents and workers from first script to close and binds its sole acknowledged
    Workspace/session; or run the separate launcher case once legitimate isolated entry is
    established. No further question about ordinary setup or activation. No candidate code,
    auxiliary worktree, stand, browser or native trial. Preserve prior evidence and profiles;
    **0/4** installed CHOICE comparisons, **0/8** acceptance, no material mutation, 04/07/08,
    PR or merge. No native time forecast from the short local cases.
- 2027-01-02 18:23:41 MSK — Owner: «Давай не делать лишнего, господи, я уже тебе говорил это сто раз. Не надо лишнего усложнять. Давай доделаем задачу и делай только то, что нужно. Не нужно лишние какие-то проверки делать».
  Dot distinguished normal visual acceptance in the stock owned disposable fixture from the
  earlier test-specific no-write admission. Normal following of the selected synthetic chat
  is not a DSH Learn visual criterion. The historic refusals and guards remain unchanged;
  they are not proof of unsafe ordinary operation. Use only a separate fresh same-Task checkout
  and its canonical stock no-model stand on reserved 43186. No protected profile, extra traffic
  investigation, interception, or repeat of 04. Start with one previously unverified G1 cell;
  later groups remain behind their existing gates.
  - Fresh Task-owned auxiliary checkout, exact source `d8205914`: frozen install passed,
    no prior stand root; stock `stand start --port 43186 --with-sample-course=russian-reading`
    without model exited `0` in 33.28 s. Readiness reported loopback 43186 and an unauthenticated
    `401`. The stock status port caption uses the default value; the actual one loopback
    listener on 43186 and the owned archive were confirmed. Packed Learn archive SHA-256
    `006e0d4d6ab87c4199f4ac7b4919903d68f4b7b9a0ac82aa14100d4c4b66a77b`.
  - First ordinary visual trial: stock exact-ID All Courses requested-page-2 refusal,
    **1 passed / 5 skipped**, exit `0`, 10.6 s case / 13.4 s suite. The installed Learn
    panel was Russian Base Light at **1440×900**, scroll origin zero, no overflow or focus
    in the pane and pointer outside. The existing fixture injects only the read refusal for
    offset 5; Retry reached the genuine correlated native offset-5 reply and ready page.
    No projected Library rows; page and console error arrays empty. The trial is an
    actual installed product case, not a pass of the earlier no-write audit.
  - Compared the captured panel (SHA-256
    `e092fba06ff825b8d11c7ef76d4ce3412273d2d1cefb790cc143227cfa59702f`) with the exact
    r2351 retained original (SHA-256
    `8934b278b58a30531775c8ac9bb4882ee5ce5b0dc6fdc839bd0bf455ec44a6b4`). Search row and
    content-column placement are close, the page-2 notice, selected filter and Retry remain
    visible and the pager is absent as expected. The rail items are higher in Learn, the
    error block begins lower, and the wording and button outline differ. Separate actual
    state and geometry evidence, not pixel equality, new contrast/axe or a full 01 pass.
    The historical 13-course fixture and its ready-page evidence are unchanged.
  - **05 Base Light closed sidebar: failed at exactly 320 CSS px.** The independently reviewed
    one-case selector used the stock fixture ownership check before sign-in, ordinary navigation,
    and resized the sidebar after closing Learn. The retained measurement is `320`, with neither
    the direct Guide nor the More route reaching Learn (`route: null`); exit `1`, 14.459 s wall.
    No wide fallback or replay; keyboard reopen and its focus paint not reached. This reproduces
    the narrower reachability failure on the real surface, not a universal launcher claim or
    evidence of a Learn-owned defect. The test-only diff passed one-case listing, scoped lint,
    format, both project typechecks and coverage floors (99.85% and 100%).
  - **About and Program loading: two new partial visual pairs, phase failed.** The installed
    Russian Base Light panel captured genuine `getCourse` and `getProgram` replies held by the
    existing stock fixture. About was 1440×900, SHA-256
    `f29c682a546566611c28bcc2b529095d55669c39df0f1eac9d7806616476b1dc`; Program was
    1440×850, SHA-256 `745491634b5a9e6e85fbea7d3af1ed91134f329802836b2d1674dbc092b149c7`.
    Both were neutral captures at scroll origin, with the exact original hashes verified;
    those originals' export revision remains unrecorded. About preserves the heading, rail
    and loading region, with a retained course summary and Continue rather than the sample's
    wider skeleton. Program preserves the rail and skeleton grouping, but its title, return
    label, metrics and content insets differ. Prototype controls are not product requirements.
    Neither pair is pixel-identical. The suite exited `1` in 18.535 s: the stock phase's final
    `unexpectedOperations === 0` assertion failed after the captures; the sanitized output
    does not identify the operation. Empty page/console error arrays do not resolve that
    failure. The assertion remained unchanged, and the phase was not retried. No scrolled
    About Back proof or settled Claude Program metrics claim follows from these images.
  - Kept the scoped captures and first failures. The owned stand stopped normally; status
    reported no remaining stand process, and 43186 was released. The auxiliary run and older
    profiles were retained, not reset. No CHOICE, new export, model, material write or 04;
    07/08 remain gated, **0/4** installed CHOICE comparisons, **0/8** acceptance, no PR/merge.
    Private evidence: `g1-stock-visual/disposition.md` and `g1-stock-visual/native-captures/`.
    Next G1 work is to resolve the actual About/Program harness assertion using the retained
    case and to triage the observed narrow entry at its owner, without repeating today's
    passed Library case or adding checks for internal DSH traffic.
