# 86: Accept the panel in DSH Claude Style and other themes

**Stage:** Milestone 2: cross-theme design acceptance

**Blocked by:** 11, 12, 21, 79, 80, 81, 82, 83, 84, 85

**Issue:** #144

**Status:** needs-triage

**Sources:** [Task 64: owner answers](64-accept-reading.md#owner-answers), [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance: what has to match](../../../docs/agents/design-acceptance.md#what-has-to-match) and [transitions and response](../../../docs/agents/design-acceptance.md#transitions-and-response), [historical Claude Style licenses, assets and theme roles](../../../docs/design/penpot/research/theme-compatibility.md#L7-L21), [historical target matrix](../../../docs/design/penpot/design-decisions.md#L11)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ERROR, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE, TEXT-STEP, STUDIED, REQ-STATUS, CHOICE; related component sheets and the approved Task 83 icon examples. Compare the actual end-of-stage-2 panel, not future exercise or media screens.

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-LOAD, LIB-ERROR, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE, TEXT-STEP, STUDIED, REQ-STATUS, CHOICE; rules LIB, ABOUT, NAV, STEP, STUDY, POS, EX

**Tickets:** about 5.

## Context

At 19:46 MSK on 27 December 2026 the owner asked: «Ещё добавь отдельную задачу на рефакторинг и приёмку дизайна вместе с плагином DSH Claude Style. Нужно чтобы дизайн нашего плагина выглядел нормально с другими плагинами темами для DSH» ([Task 64: owner answers](64-accept-reading.md#owner-answers)). In the [pinned 1440 px Claude Style Light lesson capture](https://github.com/swimmwatch/dsh-learn/blob/d3024f1721217809cf435d48135c89b5f14170ea/acceptance-1/themes/claude-light-step-1440.png), Dot observed an orange menu/current step marker versus a black selected lesson, mixed serif/sans-serif typography and an outline background that merges with the reading area. This is evidence from one capture, not a diagnosis of the CSS cascade or proof for Dark, other widths or other themes. The owner reported Claude Style `0.23.6`. The [earlier research](../../../docs/design/penpot/research/theme-compatibility.md#L7-L21) describes `0.19.9`, including its licensing and typography roles; the [light/dark matrix](../../../docs/design/penpot/design-decisions.md#L11) is a target, not a runtime test. Neither source establishes the latest compatible release or the version actually loaded by the later stand; verify both in this Task.

## Goal

The learner can use every panel screen available at the end of stage 2 in base DSH, DSH Claude Style, and representative different DSH themes without losing readability, state, meaningful accent or stable layout.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — actual baselines and coverage.** With the packed Learn candidate on an isolated disposable stand, record the effective Host/SDK and Claude Style versions actually loaded. Find the latest applicable Claude Style release compatible with DSH `0.3.0-rc.4`, explain any gap against the owner's reported `0.23.6` and the old `0.19.9` research, and record versions and configuration for repeatability. Plan the full end-of-stage-2 panel screen/state matrix at 300, 480, 640 and 1440 px in both base and Claude Style, Light and Dark. Reuse Task 79's board-matching Russian fixture, extended by the finished stage-2 Tasks for their real states.
- **Ticket 2 — shared Learn theme roles.** Refactor shared `--dsw-*` colors, surfaces, accents, visible borders and radii at their smallest common Learn owner. Use one semantic role for the same meaning, not one role per screen or a fixed color/radius. Ensure selected/current lesson, marker and related navigation controls are coherent in role and legible, the outline remains a distinct surface, and typography inherits the actual DSH/theme roles without a Learn-only split. A theme may intentionally use a different family per role; do not make all text one font to conceal mismatch. Examine fixed 2/4/8/12 px radii individually; replace one with a verified native token when the native role fits. Never match against a theme identifier or add theme-specific selectors, asset copies, CSS hacks or fallbacks that override another plugin.
- **Ticket 3 — additional theme selection and approval.** Research three distinct additional theme types: a different palette, hard angles with bold borders, and glass/translucency with wallpaper. Initial candidates `dsh-theme-gruvbox`, `dsh-theme-brutal-garden` and `dsh-skin-liquid-pistachio` are unverified, not recommendations or an install list. Verify DSH `0.3.0-rc.4` compatibility, exact version, upstream source and license (including any relevant assets), and that the release represents the intended type. Present the exact proposed list with that evidence to the owner and wait for explicit approval **before any of those installs**. If incompatible, absent, restricted or declined, record why and obtain approval of any verified replacement; do not install a substitute on assumption.
- **Ticket 4 — theme and interaction review.** Install only approved additional themes in an isolated disposable DSH with no keys, never in the owner's DSH. Exercise the same Learn states in representative conditions for all three types, including contrast against the actual background for glass. Run full base and Claude Style design acceptance across all four widths, including start/open-tab icon, library and About/program, text lesson/outline, studied and continuation states, and single/multiple choice. Observe hover, keyboard focus, pressed/disabled, selected, loading, empty, error/retry and rapid transitions; retain the route, focus and known content rules under theme/width changes. Check the packed build running in the host, not just generated CSS or static boards.
- **Ticket 5 — resolve, recheck and record.** Correct common Learn role, composition and interaction defects and repeat the affected cases. If behavior is attributable to a third-party theme, record the precise version, reproduction, observed result and effect on acceptance, and report it as a vendor defect; do not bypass it with special Learn CSS or silently pass that case. Use the existing [review and severity rules](../../../docs/agents/design-acceptance.md#steps).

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

## Acceptance Criteria

- [ ] Record the latest applicable compatible Claude Style version and the version that actually loads, with the exact base/Claude matrix and fixture. The historical version reports and one archived light capture are not substituted for runtime evidence.
- [ ] Learn uses common semantic roles for colors, surfaces, accents, visible borders and radii, with deliberate decisions about fixed 2/4/8/12 px radii. Its accent/state, text and boundaries remain readable and conform to the theme without targeted selectors or workarounds.
- [ ] The actual complete end-of-stage-2 Learn panel passes design acceptance in base and Claude Style Light/Dark at 300/480/640/1440 px, including normal, loading, empty/error/retry, focus and pressed states and rapid real transitions; the shared frame and scroll do not jump.
- [ ] The owner approved the exact list of additional theme versions after compatibility, source and license checks and before installation on the no-keys stand. The three distinct types were exercised for readability, surfaces, accent/state and stable layout; vendor defects and any not-run cases are recorded separately and are not a pass.

## Testing

Use the [disposable stand](../../../docs/TEST-STAND.md) and the [Task 79 fixture](79-stabilize-panel-loading.md) extended by the completed milestone Tasks. Use focused component tests for the Learn theme-role wiring and Playwright for actual state/focus, width and transition geometry before, during and after; retain screenshots, short video/frames, contrast readings and the first failure and rerun. Pair base Light against the exact indexed boards; review base Dark and Claude Style Light/Dark in the real host, and compare the old Claude capture without treating it as the intended palette. Maintain readable text and the DSH look. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Apply [full design acceptance](../../../docs/agents/design-acceptance.md) and axe-core checks, correcting and rechecking before reporting release of the gate. Test Learn output, not the themes' internals.

## Out of Scope

No Penpot edits, new themes, patches or workarounds for theme plugins, changes to the learner's profile, use of model keys, or feature expansion beyond the end of stage 2. This does not replace the owner's milestone acceptance or the separate milestone refactoring Task.
