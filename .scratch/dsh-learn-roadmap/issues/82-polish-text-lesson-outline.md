# 82: Restore the text lesson and outline composition

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 79

**Issue:** #140

**Status:** resolved

**Sources:** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа); [lesson and outline navigation](../../../docs/business-logic/library-and-navigation.md#33-правила-урока-шага-и-оглавления), [text-step rules](../../../docs/business-logic/lesson-steps.md#1-текстовый-шаг-и-общие-правила); [`getProgram`](../../../docs/contracts/reading.md#getprogram), [`getStep`](../../../docs/contracts/reading.md#getstep), [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile); [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance](../../../docs/agents/design-acceptance.md)

**Designs:** TEXT-STEP, NAV-PROGRAM, NAV-ERROR, NAV-RESTORE, C-04, C-07, C-11, C-13, C-14

**Owns:**

**Shares:** PRD §8.1; screens TEXT-STEP, NAV-PROGRAM, NAV-ERROR, NAV-RESTORE, C-04, C-07, C-11, C-13, C-14; rules NAV, STEP

**Tickets:** about 4.

## Context

The acceptance notes say «шапка должна остаться отдельной полосой, а текущий шаг и урок должны сразу бросаться в глаза» ([#100, C07](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120600)). The owner said «Вот эти линии, они должны были быть более плавными» ([C04](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122875445)); [C06](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120186) clarifies the muted filled tracks, [C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874) actual focus and response, and [C13](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123683581) the remaining composition findings. Archived evidence: [step 300](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/step-300.png), [step 640](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/step-640.png), [step 1440](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/step-1440.png), [outline 480](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/outline-480.png) and [outline 1440](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/outline-1440.png). The six-marker crowding estimate, missing hover and image shift are static/source hypotheses, not observed transitions from those captures.

## Goal

The learner can see where they are in a text lesson, move to another step, or open the outline without losing their place, and can read both prose and code on narrow or wide panels.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — lesson bar (S1, S3, S7–S9).** Restore a distinct, full-width strip and an accented current marker with the board's triangle. Other available marks read as active controls, not disabled. At 300/480/640 px markers get a row below menu and return; the lesson name has its own line, then «Шаги» and «Баллы» on the same line. Use the same «Моё обучение» arrow as the program; do not add step arrows.
- **Ticket 2 — outline (S2, S6, S10, T11).** Continue the strip's tonal surface into the outline, separate it from the material, accent the current lesson and indent lesson text farther than module text even with a chevron. Keep muted solid progress tracks for course and modules, the latter vertical. Check that the module row responds to pointer and keyboard; distinguish the static overlay pin from the working adjacent pin so the former is not presented as a control. Preserve the existing narrow overlay and wide outline behavior.
- **Ticket 3 — reading composition (S4, S5).** Give the material's title and subtitle the leading centred hierarchy; make the lesson name subordinate. Restore readable body and code sizes and remove unintended blank space. At 1440 px use one centred reading column for text and code; within it keep the prose line-length limit and allow appropriate wider content. Long code scrolls locally. Keep native, safe rendering for text, code, sources and media and preserve the lower «Следующий шаг» area.
- **Ticket 4 — image loading (T12).** With a slow or failed image, keep caption, alternative text and other material available. Reserve the known image area to avoid pushing later text. When dimensions are unknown, provide a bounded fallback and measure the actual behavior; do not promise exact final geometry without size information. Use Task 79's frame and read regions.

## Business logic

**Actors:** The learner reads theory, selects a step marker, opens or closes the outline, or follows the existing next/back action.

| Rules | What this Task does |
| --- | --- |
| NAV-14–NAV-20 | Keep the strip limited to step markers; retain their accessible names and existing navigation/metrics, the outline progress and visible current lesson. |
| NAV-25–NAV-28, NAV-39–NAV-40, NAV-44–NAV-45, NAV-50 | Retain outline navigation, labels, pin semantics, narrow overlay, width-independent selection and wrapping. The outline shows modules and lessons, not steps. |
| NAV-06, NAV-30–NAV-31, NAV-46 | Moving to a step does not mark it studied; failed reads keep their target; an outline error does not hide the material; a read has one indicator. |
| STEP-21, STEP-32–STEP-34 | Keep the rest of the text on a block failure, preserve code display and reasonable line lengths, and keep the existing Next treatment. |

NAV-51 remains the [existing decision boundary](../../../docs/business-logic/owner-questions.md#вопрос-50): do not add the two bottom outline icons or «Помощь». No new differences from Stepik; text steps retain the existing narrow outline entry. Changing width or an outline read does not change the open step; when a step does fail, retry requests that step, not a different one.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProgramView](../../../docs/contracts/entities/course.md#programview) | Ordered modules, lesson labels/progress, step markers and course metrics | Existing projection, shown without changing progress. |
| [StepView](../../../docs/contracts/entities/course.md#stepview) | `lesson`, `position`, `blocks`, sources and `next`; image availability and existing metadata where known | Existing projection and protected file access; sizing and selected styles are transient UI. |

## Contract

No owned operation and no change to file access, server data or preference storage.

- [`getProgram`](../../../docs/contracts/reading.md#getprogram) is the existing outline/marker read. Its errors and retry stay local, and successful rereads keep the open step.
- [`getStep`](../../../docs/contracts/reading.md#getstep) supplies the text blocks, sources and next target; existing [`getSource`](../../../docs/contracts/reading.md#getsource) and [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile) access restrictions stay in place. Rendering a delayed/missing image does not make the entire step unavailable.

## Dependencies

- [79: Stabilize the panel frame and loading](79-stabilize-panel-loading.md) provides the shared frame, stable reads, theme roles and Russian fixture. Tasks [07](07-course-program.md) and [08](08-text-step.md) keep ownership of navigation and text rendering contracts.

## Acceptance Criteria

- [ ] At all board widths the lesson strip stands apart and keeps an unmistakable current marker with a triangle, active peer markers and an agreed return arrow. At 300/480/640 px, a board-sized set of markers and the title/metrics occupy the intended separate rows (S1, S3, S7–S9).
- [ ] The outline continues the strip surface in both narrow overlay and wide adjacent views. Current lesson, module/lesson nesting, soft zero and nonzero tracks, module interaction and static versus working pin can be distinguished without losing the open step (S2, S6, S10, T11).
- [ ] Russian headings, body and code follow reading hierarchy; prose and code share a centred column on the wide board without stretching prose, and long code scrolls locally without shifting the panel. The bottom of the lesson, including «Следующий шаг», remains reachable (S4, S5).
- [ ] With delayed or failed images the rest of the material, sources and text alternatives remain readable; a known-size image does not shift later text when loaded, and the unknown-size fallback is tested as such (STEP-21; T12).
- [ ] Step markers in the lesson strip and lesson rows in the outline respond visibly to hover without moving neighbouring controls or rows ([C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874)).

## Testing

Use the [Task 79 fixture](79-stabilize-panel-loading.md) for all comparisons, including enough steps, long labels, full lesson, zero/filled progress, long code and slow/failed visible images. Use component checks and the [disposable stand](../../../docs/TEST-STAND.md) for outline open/closed, component responses, load/error/retry and fast navigation, with Playwright measurements of shared parts and content below the image. Compare base Light at 300/480/640/1440 px and exercise base Dark and `dsh-claude-style` Light/Dark. Layout follows panel width; composition, hierarchy, details and states follow the boards in DSH roles, without jumps and with one indicator per request. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Follow [design acceptance](../../../docs/agents/design-acceptance.md) and axe-core checks.

## Out of Scope

No early video (Task 10), study marks or progress writes (Task 11), saved place/outline changes (Task 12), exercises or their points (Task 21), or new quotation or file APIs. Do not remove safe blocks or add sidebar controls that have no action. No Penpot edits.

## Preparation

Preparation is sufficient for the [specification](../../dsh-learn-roadmap-82/spec.md). **Final design
evidence remains open for 12 current outline boards.** The exact DSL-79 originals and existing comparison
frames cover the other reading states; the five component PNGs are retained. This is not design acceptance.

### Facts from the project

- [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [NAV-14–NAV-51](../../../docs/business-logic/library-and-navigation.md#L275-L299)
  and [STEP rules](../../../docs/business-logic/lesson-steps.md#L24-L46) agree on a distinct strip with
  named step markers, course/module scales and one current lesson in the outline. The outline shows
  modules and lessons, not steps. It overlays on narrow widths and sits beside the material on wide
  widths. Only the adjacent pin is actionable. Resize preserves the selected step and preference;
  the board widths are not breakpoints. Reading or opening another step does not mark it studied.
- [Navigation states](../../../docs/business-logic/library-and-navigation.md#L305-L324), [step states](../../../docs/business-logic/lesson-steps.md#L48-L65)
  and [getProgram](../../../docs/contracts/reading.md#L388-L428) keep material on outline-only error;
  Retry there reads only the outline. A new target retains the frame and uses the existing pending/error
  region and exact-target Retry. [getStep](../../../docs/contracts/reading.md#L599-L633) keeps shown text
  on same-step reread and does not replace it without the edition action. [getSource](../../../docs/contracts/reading.md#L714-L741)
  stays versioned. [File reads](../../../docs/contracts/reading.md#L1195-L1227) use the issued protected URL.
  No new writes, payloads, endpoints or preference behavior. The [glossary](../../../GLOSSARY.md#language)
  and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L11-L15) already cover the model;
  no glossary or ADR amendment is warranted.
- **Base and fixture.** `779709de9d49b71c31171606154ed9b720e22c66` merged [PR #169](https://github.com/swimmwatch/dsh-learn/pull/169).
  Reuse [its Russian fixture](../../dsh-learn-roadmap-79/issues/01-russian-reading-fixture.md#L43-L48):
  six modules, four prepared, 18 lessons, 108 steps, six markers in lesson 2.1, two code blocks and
  Next. The [seed places the image last](../../../tests/fixtures/sample-course/reading-fixture.ts#L641-L661)
  with alt text, a caption and no sources. The previous synthetic progress was [list-only](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L121-L125),
  not filled outline data. The [same-step no-jump receipt](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L142-L147)
  is native evidence for the unchanged edition guard, not evidence for image loading or DSL-82 styling.
- **Boundaries.** DSL-82's owners are [marker and lesson frame](../../../packages/learn/src/client/reading/lesson-frame.tsx#L79-L107),
  [lesson styles](../../../packages/learn/src/client/reading/lesson-styles.ts), [outline rows and scales](../../../packages/learn/src/client/reading/outline.tsx#L54-L202),
  [material](../../../packages/learn/src/client/reading/step-material.tsx) and [image figure](../../../packages/learn/src/client/reading/step-image.tsx).
  The base marker accent [is an underline](../../../packages/learn/src/client/reading/lesson-styles.ts#L22-L39),
  not the board triangle. Preserve shared `panel.tsx`, palette, frame, read-delay, skeleton, route state
  and `SafeMarkdown`; the latter also renders About. [DSL-80](80-polish-course-library.md#L29-L36) owns
  library views, search, pager and cards; [DSL-81](81-polish-about-program.md#L29-L34) owns `about-*` and
  `program-page.tsx`/`program-style.ts`. Use its existing program return arrow as the reference without
  taking ownership of those files. Reuse mounted tests for the lesson frame, material and image and the
  existing Russian reading browser seam; there is no second frame or fixture infrastructure.
- **SDK and specimens.** The installed `@deepseek-ai/dsh-client-ui-primitives` `0.3.0-rc.4`,
  `src/client/index.ts:8–20,67–79,122–141`, exports `Button`, `DisclosureRow`, `StateDot`, `ReferenceChip`,
  `MarkdownText` and `CodeBlock`. No exported lesson strip/triangle marker, outline tree, progress
  scale or protected figure with reserved media area. Compose those in Learn with native roles and
  keep the existing safe renderers; a `ReferenceChip` is not a source viewer or quotation workflow.
  [DESIGN.md](../../../DESIGN.md#L323-L350) covers text, code, media, reference, navigation and progress;
  [the responsive rules](../../../DESIGN.md#L375-L383) and [design acceptance](../../../docs/agents/design-acceptance.md#L7-L31)
  keep the hierarchy and distinction of surfaces, with theme tones and measurable 3:1 contrast for
  meaningful states, tracks and focus; not hard borders around labelled buttons or cards.
- **Evidence provenance.** The [current package](../../design-remaining-2084/coding-agent-current/README.md#L5-L13)
  uses Light 2295 as an index, not a substitute for live boards. Opened all five historical pairs linked
  in Context after verifying their Git blobs at `0f966262a84b59b0da8252b3704068dd726227f2`. They show the
  separate strip, six-marker triangle, centred hierarchy, solid scales and nested selected row. The
  product half uses another course, and the wide pairs crop the lower material; the 640 comparison has
  a 647 px candidate. They do not prove a focus source, marker crowding, hover or image shift.
- **Live inventory and the reuse boundary.** The four named width pages matched all 42 IDs from
  [the screen map](../screens.md#L29-L36): 16 `TEXT-STEP`, 10 `NAV-PROGRAM`, 10 `NAV-ERROR`, six
  `NAV-RESTORE`. The eight standalone syllabus ready/error boards are arrow/region references, not
  DSL-82 composition. [DSL-79's committed receipt](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L114-L125)
  verifies originals for all 26 overlapping text/ready-navigation IDs, including the two wide hidden
  ready and target-error Viewer originals. The repository records provenance, not those PNG payloads.
  Reuse its exact addressed originals for those states; acquire only the new DSL-82 outline errors
  and recoveries (2.1/2.2 at each of 300/480/640). The 1440 outline-only error and open/hidden states
  are in `TEXT-STEP`; there is no separate wide recovery board. No unrelated DSL-79 captures are needed.

  | Live sheet opened | Exact board ID | Visible evidence and boundary |
  | --- | --- | --- |
  | C-04 | `e24280e9-9035-8039-8008-eaad04ad1a0b` | Read-only code, inline code, copy and width cases; practice execution/output stays with 32/57. |
  | C-07 | `e24280e9-9035-8039-8008-eaad05658600` | Source, older/unavailable version and native reference; file answers and quote draft belong to 28/41. |
  | C-11 | `e24280e9-9035-8039-8008-eaad0591e88d` | Expand/collapse, wrap, focus and press specimens; steps and prototype breadcrumbs are not outline controls. |
  | C-13 | `e24280e9-9035-8039-8008-eaad05c12691` | Solid empty and filled tracks; study writes 11, preparation 18, exercises/attempts 21–29 and feedback 58 remain separate. |
  | C-14 | `e24280e9-9035-8039-8008-eaad045a527f` | Prose hierarchy, wrapping, lists, table, inline code and attribution; the specimens are not a runtime test. |

  Five PNG previews were seen. C-11 lacked text on first export; the second had readable labels.
  No preview named a copyable original. The first attempted product export (wide ready with outline,
  `56dfeee2-bda7-806c-8008-f105dc76d4eb`) returned `plugin tab appears to be suspended`; the prescribed
  reconnect exited 1: `The browser profile is not signed in to Penpot: the owner has to sign in again.`
  The connector stopped normally. The wide ready original was later recovered from DSL-79 instead.

#### Read-only design handoff

- Reused **26 originals and 26 earlier product frames** from DSL-79's private evidence, including
  two authorized Viewer PNG 1× originals and nine preferred full-height candidate frames. Compared
  exact board IDs, states, original/candidate dimensions, SHA-256, byte counts where recorded and PNG
  CRCs against the [pinned registries](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L114-L125).
  No copies were written in the source worktrees. `design/dsl79-reused.tsv` records the unchanged copies
  under `.local/task-runs/dsh-learn-roadmap-82/`. All 26 originals were visually inspected: at narrow
  widths the material has two rows of strip controls, and the separate overlay highlights its lesson;
  at 1440 both visible/hidden outline states keep the strip and material region, and the outline-only
  error keeps the full lesson and its Next action. The prior product frames are a baseline, not a
  DSL-82 acceptance pass. In the 1440 ready frame, prose is left-aligned while code spans farther;
  the strip has an underline, and the existing outline already wraps long titles. The 1440 paired
  outline error keeps prose, both code blocks, image and Next. Static images do not verify hover,
  retry causality, motion, contrast in other themes or image reservation.
- The five live sheet PNGs were retained without another export. Local C-07, C-11 and C-13 are byte-
  identical to their readable live PNGs. C-04 and C-14 were recovered by exact tool-result image
  digests and dimensions; the archived C-04 lacks code glyphs, while the live C-14 PNG omits the
  first three heading labels visible in the older snapshot. Use the retained live sheet together
  with [the pinned typography source](../../../DESIGN.md#L245-L265) and complete lesson images,
  not the missing glyphs as a design instruction. `design/component-png.tsv` records the two origins.
- For all 16 remaining group IDs the local design package has real PNGs, not just metadata. Matched
  each exact board ID, state, dimensions, Light revision 2295 and SHA-256 to its sidecars; these are
  historical, not verified equivalent to the current file. The 12 historical outline images were
  inspected: error retains current-lesson context and offers local Retry; recovery restores the tree
  with the respective 2.1 or 2.2 selected. The four standalone syllabus errors are context for DSL-81,
  not export work for DSL-82. The exact unresolved DSL-82 list is in `design/missing-current-png.tsv`:

  | Width | Outline 2.1 error | Outline 2.2 error | Outline 2.1 recovered | Outline 2.2 recovered |
  | --- | --- | --- | --- | --- |
  | 300 | `cce83b1c-a731-8066-8008-f1042ed7ffa1` | `cce83b1c-a731-8066-8008-f1042ed7c141` | `cce83b1c-a731-8066-8008-f1042ed7fef0` | `cce83b1c-a731-8066-8008-f1042ed7c090` |
  | 480 | `6355b972-e08b-8059-8008-f104ef884d6b` | `6355b972-e08b-8059-8008-f104ef884f0b` | `6355b972-e08b-8059-8008-f104ef880091` | `6355b972-e08b-8059-8008-f104ef884e5a` |
  | 640 | `6355b972-e08b-8059-8008-f1051e8c0808` | `6355b972-e08b-8059-8008-f1051e8c660e` | `6355b972-e08b-8059-8008-f1051e8c0757` | `6355b972-e08b-8059-8008-f1051e8c655d` |

- **Viewer alternative.** The [prior handoff instructions](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L91-L97)
  and the [verified Viewer originals](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L114-L119)
  establish the read-only Inspect PNG 1× route from an existing authorized laptop session. Remote
  discovery returned `REMOTE_DISCOVERY_FAILED`, so current access to that session was not confirmed.
  No new editor, export request, authentication request or Penpot change. On availability, Dot can
  use Viewer for the 12 exact board IDs only, retaining the board-correlated downloads with readable
  text, native dimensions and SHA-256 before closing the visual handoff.

### Decided by Dot

- Follow [the already resolved source differences](../../../docs/business-logic/library-and-navigation.md#L460-L474):
  use the shared Russian title, wrap long outline titles rather than copying the wide board's clipping,
  and treat `NAV-RESTORE` as successful outline Retry, not restored place (12). Apply the recommendation
  in [Q50](../../../docs/business-logic/owner-questions.md#L271-L277) within this Task: no two bottom
  icons or «Помощь» without actions. Keep the question's project status unchanged. Do not add step
  arrows, prototype footer, video/formulas (10), study actions (11), exercises (21), or quotation (41).
- **T12 is a runtime witness, not a separate board.** `Loading / text` concerns `getStep`, not the image.
  [ImageBlockView](../../../docs/contracts/entities/course.md#L901-L915) has no dimensions, and
  [the current figure](../../../packages/learn/src/client/reading/step-image.tsx#L25-L64) hides the image
  until load. The fixture SVG's intrinsic size is not pre-load DTO metadata. Reserve exact geometry
  only when trusted dimensions are already available for that exact image; first load without them
  must have a bounded, measured fallback, not an exact-height promise. Do not add a file API, extra
  request or persistence. In the existing test-only read seam, provide zero/filled projections and
  a readable witness below the held/failed image with source and caption. Keep native reads separate
  from synthetic evidence; retain the shared frame and no-jump edition behavior.
- Keep the coordinator's aggregate lock and the exact hosted final Linux/macOS/Windows, package and
  commits gates after restoration lands on `main`. GitHub reported `check` active; this preparation
  did not change CI or run product checks. No disposable port, stand start or lasting update.
- Allow the specification now: the inventory confirms all 42 current IDs, and the 26 originals,
  five sheet PNGs, 12 inspected historical exact-ID PNGs and approved navigation/reading rules give
  sufficient input. The one narrow metadata attempt returned `No Penpot plugin instances are currently
  connected` before reading a board; the authorized laptop is offline. This supersedes the earlier
  conservative stop before the spec, not the [final structure and raster requirement](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt).
  Plan independent strip, established outline, material and image behavior separately. Block any
  state-specific correction that depends on a difference in one of the 12 narrow outline error/recovery
  boards until the current source is verified. No current parity claim, requirement waiver or new
  connector attempt. A genuine contradiction still goes to the owner before the affected work.

### Owner answers

- 2026-12-28 — Use the exact merged DSL-79 fixture and its pinned evidence, read only DSL-82
  states in Penpot, keep DSL-80/81 and the shared frame independent, and stop before specification
  or product code until preparation is ready. No new product decision was needed for the findings above.
- 2026-12-28 — Reuse the authorized private handoff and existing design package first, then use the
  already authorized laptop Viewer when available. Do not retry the shared plugin or request a new
  owner sign-in. Complete the independent preparation now; specification and implementation stay
  closed under that preparation decision; the later Dot decision above permits specification without
  waiving [Material](../../../docs/agents/design-acceptance.md#L33-L41) for final design acceptance.

## Comments

- 2026-12-28 — DSL-82 claim on `task-dsh-learn-roadmap-82` from `779709de9d49b71c31171606154ed9b720e22c66`.
  Issue #140 was in the queue. DSL-79 was resolved on `main` and its issue #137 was closed; no other
  blocker or `Starts when` condition applied. `pnpm install --frozen-lockfile` passed.
  - Ordinary: `openai-codex/gpt-6.2-sol`, `high` (confirmed for the claim).
  - Complex: `openai-codex/gpt-6.2-sol`, `xhigh` (not run).
  - Implementer: `openai-codex/gpt-6.2-sol`, `high` (not requested).
  - Researcher: `openai-codex/gpt-6.1-terra`, `medium` (not requested).
  - Reviewer: `openai-codex/gpt-6.2-sol`, `xhigh` (not requested).
  - Simple: `openai-codex/gpt-6-luna`, `low` (not requested).

  Pinned roles are from the approved workflow. Every child call must explicitly set `provider`, `model`,
  and `reasoning_effort`. No children were launched.

  Claim only: preparation, specification and implementation were not started. Next is workflow step 2
  when directed by Dot. Before the first disposable stand start, coordinate and record a free port; none
  was reserved and no stand was started. The lasting stand is deferred until the next acceptance.
  CI restoration is owner-approved and separate; apply its updated merge rules once it lands on `main`.

- 2026-12-28 — Recorded scoped preparation and the Penpot access blocker. Complex:
  `openai-codex/gpt-6.2-sol` `xhigh` (confirmed). Researchers: `openai-codex/gpt-6.1-terra`
  `medium` (requested ×2); reviewer: `openai-codex/gpt-6.2-sol` `xhigh` (requested ×1);
  simple and implementer: not requested. No specification, product, Glossary, ADR or Penpot changes.

- 2026-12-28 — Completed the independent preparation and narrow read-only handoff. Verified 26
  originals, 26 earlier product frames, five retained sheets and 16 historical PNGs in place. Simple
  `openai-codex/gpt-6-luna` `low` (requested ×3) inspected 300/480/640; coordinator inspected 1440.
  Twelve current outline PNGs remain. No stand, port, shared plugin call, credentials, spec or code.

- 2026-12-28 — [Specification](../../dsh-learn-roadmap-82/spec.md) published on the Task branch in
  `docs: specify dsh-learn-roadmap-82`. All PRD §11 scenarios and nine screen groups/sheets are mapped;
  existing mounted panel and disposable Playwright seams only. The 12 exact current-board evidence
  debts remain open. No open product question on the independent scope. Complex:
  `openai-codex/gpt-6.2-sol` `xhigh` (confirmed); no children. No code, tickets, Penpot or stand changes.

- 2026-12-29 — Reserved disposable stand port `43182` for DSL-82 before its first start, as directed
  for group 1. Verified no active reservation on `origin`, no TCP listener and no existing Task stand
  state. Use the existing Russian fixture without a model key for the installed strip and image
  witnesses. Keep the reservation until the end of the Task, including while stopped. Integrated
  current `main` `42d3c50653cdda8dabb4706650019987d09f81bd` (restored hosted CI); no overlap with the
  reviewed Group 1 code or test files. The lasting stand remains deferred.

- 2026-12-29 — First locked Group 1 aggregate on `9cc76d33e871a2c34e13a44842bd33af4dc776d4`
  exited 1 in the roadmap test: the Task record used line links to PRD and Glossary. The Node/client
  subtotal was 2,585 passed, one failed and three skipped; the offline stand stage did not run.
  Original split receipt: `.local/task-runs/dsh-learn-roadmap-82/g1-aggregate-9cc76d3/`. Replaced the
  two links with stable section links in this record; the focused roadmap rule passed (exit 0;
  `.local/task-runs/dsh-learn-roadmap-82/g1-roadmap-link-fix/`). No product, test or check configuration change.

- 2026-12-29 — [Group 1 resolved](../../dsh-learn-roadmap-82/map.md#groups-and-blocking-edges), **2/4**.
  Both review axes closed their critical/major scope. Corrected locked `pnpm run check` on
  `e99d098aa262fe8f69ee304b638a579f7d960f64` exited 0: 2,586 Node/client passes, three skips and
  141 offline stand passes (`.local/task-runs/dsh-learn-roadmap-82/g1-aggregate-e99d098/`). The installed
  Russian Base Light check captured 16/16 exact text cells and passed native local image refusal/Retry
  with the unknown-size fallback. No native advance-size, combined source/prose, or full-theme pass
  claimed. `stand stop` exited 1 (home ownership unverified), launcher stopped, listener absent,
  state preserved; `43182` stays reserved. Twelve current outline structures/rasters still gate final
  design acceptance. No PR or lasting-stand update. Ordinary Sol `high` confirmed; three implementer
  calls `openai-codex/gpt-6.2-sol` `high`, two reviewers on the same provider/model `xhigh` with targeted
  rechecks, and one simple browser executor `openai-codex/gpt-6-luna` `low` reused for scoped reruns.
  Next: 03 only when Dot directs group 2.

- 2026-12-29 — [Group 2 resolved](../../dsh-learn-roadmap-82/issues/03-center-reading-column.md), **3/4**.
  Both review axes rechecked the correction; no open critical/major. One locked `pnpm run check` on
  `d5a1a30c7ce54510cf1b5c7eb2f6dae6f9cae9ae`, base `42d3c50653cdda8dabb4706650019987d09f81bd`, exited 0:
  2,590 Node/client passes, three skips, 141 offline stand passes (`.local/task-runs/dsh-learn-roadmap-82/g2-aggregate-d5a1a30/`).
  No stand operation, PR, shared seam or other Task edit. The reserved `43182` home remains preserved;
  final Russian reading-column witnesses and all 12 current narrow outline structures/rasters remain
  mandatory as specified. Implementers: `openai-codex/gpt-6.2-sol` `high` ×2; reviewers: same provider
  and model `xhigh` ×2, reused for targeted rechecks; no researcher or simple-role child. Next: 04
  only when Dot directs group 3.

- 2026-12-29 — [Group 3 resolved](../../dsh-learn-roadmap-82/issues/04-restore-ready-outline.md), **4/4**
  implementation tickets. Group and final whole-Task Standards A–C/Spec rechecks found no open
  critical/major implementation issue. The corrected locked `pnpm run check` on
  `61a3eba7f6b767e13ed88034d93bdcefae94c270`, base `42d3c50653cdda8dabb4706650019987d09f81bd`,
  exited 0: 2,592 Node/client passes, three skips, 141 offline stand passes. Split receipt:
  `.local/task-runs/dsh-learn-roadmap-82/g3-aggregate-61a3eba/`. No stand or shared-owner operation.
  Final installed reading and outline checks, painted filled progress, the combined T12 source/prose
  witness and all 12 exact current outline structure/PNG comparisons remain mandatory. No PR or
  hosted final gate run. `43182` reservation and the preserved home are unchanged. Implementers:
  `openai-codex/gpt-6.2-sol` `high` ×3; reviewers: same provider/model `xhigh` ×4, reused for finding
  rechecks; no researcher or simple-role child. Next: Dot directs the final product check after
  confirming a safe owned stand route and the remaining evidence path.

### Product check — 2026-12-29 UTC, incomplete

- Tested published candidate `a6234d0836ed357fe06533f82c1eaa58a1df1e55`, base
  `42d3c50653cdda8dabb4706650019987d09f81bd`. The documented fresh detached-worktree route on the
  exclusive `43182` reservation used the native Russian fixture with no model or key. Frozen install
  and start exited 0, owned listener returned HTTP 401; all 18 installed files matched the archive
  (`bce69846a34fdea10efa2e2fbbdddcba7ebf3bb5c5550396229df904e081c6d5`). The managed stop exited 1:
  launcher stopped, listener absent, home ownership unverified. Both homes and all evidence were
  preserved. No reset, retry, credential read or lasting-stand operation; reservation stays with DSL-82.
- Run receipts: `.local/task-runs/dsh-learn-roadmap-82/product-a6234d08/`. The pre-existing Workspace
  bootstrap exited 0, not counted as coverage. The first browser invocation omitted the explicit ID
  filter and exited 0; it selected unrelated groups and emitted 17 scoped frames, four clipped. Only
  13 complete scoped rows are retained as comparison evidence. Exact initial stdout/stderr were not
  retained; `browser-receipts/recovered-run-receipt.txt` records the available execution summary.
  One targeted continuation with nine explicit missing/clipped IDs exited 0 (one reading phase passed,
  four skipped). Its command, stdout, stderr and exit are retained separately. The two runs together
  supply 22 exact full-height Base Light pairs: 16 text/step-read states and six ready outline overlays.
- The targeted test exercised width and ready/pending/error region geometry, native-zero outline
  tracks, module/lesson hover, press, keyboard focus and the selected-row contrast assertions, and
  wide local outline Retry with the same material and Next. The exact native file GET was refused
  and retried locally in T12; this is the unknown-size case with native theory and Next, not a
  combined source/prose case or proof of pre-load dimensions. No uncaught page errors; diagnostic
  includes one resource `ERR_FAILED` in the run with controlled image refusal. Do not equate this
  scoped successful test with fully checked themes, accessibility, or final design acceptance.
- Independent raster review covered all 22 actual pairs (exact IDs and original/candidate PNGs in
  `independent-visual-first.md`, SHA-256 `320a08257c637c104c88e92948c57431d7dc62d8140649e5d47dd9b8da8e8b26`).
  No critical raster finding; two open major findings: (A) at 1440 with the outline hidden, the lesson
  title/metrics sit noticeably left of the material column in ready, pending and error; (B) the
  material-error treatment differs at all four widths (a filled card and dot instead of the open
  error section and stronger icon; compressed message/action spacing). Retry remains visible. These
  are presentation corrections in existing owned reading surfaces, not permission to change shared
  routing or the 12 unverified variants. Intentional prose width and title wrapping are not findings.
- Open before PR: correct and recheck the two findings; verify local code scroll and the full theme,
  interaction and axe/contrast matrix on the actual changed candidate. The existing scoped batch
  does not measure that full matrix; the broad Russian scenario changes the fixture. The safe
  current read seam has no filled outline projection and the native image has no source or following
  authored prose; mounted synthetic evidence does not prove painted nonzero or combined T12. Dot
  must coordinate an approved existing-seam route for those witnesses before another product pass.
  All [12 current narrow outline structures, original PNGs and pairs](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt)
  remain mandatory; no current parity claimed, laptop offline, no Penpot/auth retry. No PR, hosted
  check or repeated full offline gate in this step. Researcher `openai-codex/gpt-6.1-terra` `medium` ×1,
  simple executor `openai-codex/gpt-6-luna` `low` ×1 reused, independent design reviewer
  `openai-codex/gpt-6.2-sol` `xhigh` ×1, no implementation child.

### Product correction — 2026-12-29 UTC

- Code `182040798f74341a009b88ec857a643259307880`, base of correction `1fa3f379` on
  `main` `42d3c50653cdda8dabb4706650019987d09f81bd`. A aligns the wide hidden-outline lesson title
  and metrics to the same local column/gutter as the material in ready, held and refused states.
  B opens the material error on its own surface, uses the native circled exclamation icon, restores
  heading and action spacing, and leaves exact-target Retry and return unchanged. See [01](../../dsh-learn-roadmap-82/issues/01-restore-lesson-strip.md)
  and [03](../../dsh-learn-roadmap-82/issues/03-center-reading-column.md) for rule-specific evidence.
  No shared frame, palette, route, fixture or narrow outline error/recovery change.
- The same independent reviewer rechecked only A/B and the changed lines at `bc1fc8ca`. No new
  critical/major code or scoped-check finding. The mounted red/green for the icon and the 76-test
  focused pass are recorded; type coverage 99.79%/100%, scoped lint/format and diff/commit checks
  passed. Browser collection is not execution. Full separate stdout/stderr/exit receipts are in
  `.local/task-runs/dsh-learn-roadmap-82/product-correction-focused-18204079/`. A/B remain open for
  installed visual confirmation on the corrected build. No stand action or repeated capture.
- After that recheck, one locked `pnpm run check` on `74d65de3a82630a47930def65e1126238a84c7a7`, base
  `42d3c50653cdda8dabb4706650019987d09f81bd`, exited 0: 2,592 Node/client passes, three skipped;
  141 offline stand tests passed. Exact context, separate stdout/stderr and exit are retained in
  `.local/task-runs/dsh-learn-roadmap-82/product-correction-aggregate-74d65de/`. Implementer
  `openai-codex/gpt-6.2-sol` `high` ×1; same independent reviewer `openai-codex/gpt-6.2-sol` `xhigh`
  ×1 for the targeted recheck; no new researcher or simple-role child.

#### Existing-seam plan for remaining witnesses

- **Painted nonzero progress:** retain the genuine zero Russian fixture read as its own receipt.
  [The guarded browser projection](../../../tests/e2e/russian-reading-route.ts#L422-L462) handles
  `listCourses` only, not the outline's `getProgram`. The existing [exact read guard](../../../tests/e2e/russian-reading-route.ts#L169-L219)
  holds or refuses an addressed reply, but cannot provide a filled outline projection. The reviewed
  mounted 23%/33%/0% projection proves display inputs, not painted widths. A later authorized route
  would need either an existing native disposable fixture with nonzero outline values or a separately
  approved test-only extension at the same guarded `getProgram` boundary: keep the exact course and
  correlated native envelope, separately measure nonzero horizontal and vertical fill and contrast,
  and label it synthetic. No usable mode was found that supplies that input today; no extension made.
- **Combined T12:** the [Russian step](../../../tests/fixtures/sample-course/reading-fixture.ts#L627-L661)
  ends with `waiting.svg` and has no image source or following prose. The existing scoped [image test](../../../tests/e2e/russian-design-reading.ts#L228-L281)
  and its Retry use that exact course and visible content. The [existing rich legacy lesson](../../../tests/fixtures/sample-course/reading-fixture.ts#L413-L445)
  already contains a genuine image with a source and following text, but no current approved run
  selects it with the native exact-GET failure/Retry witness. Prefer a separately authorized narrow
  selection of that existing lesson through the same mounted/browser path: first observe its unmodified
  issued GET, then hold/refuse only that URL and measure the visible source, following paragraph and
  Next across Retry. Do not copy fixture data, invent a source, relax the owned-page/request guard or
  change the shared registry. No combined live result, native known-size proof or new seam claimed.
- **Final gates still open:** all [12 current narrow outline structures, PNGs and pairs](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt),
  A/B corrected pairs and targeted same-reviewer visual recheck, actual local code scroll and focus,
  supported theme/axe/contrast and the unfinished product witnesses above. Port `43182` remains reserved;
  both homes remain untouched. No PR or hosted final gate run. Dot authorizes any subsequent installed
  route and the missing evidence input before a separate live recheck.

### Installed recheck — A/B closed, acceptance incomplete

- Tested the production source of `166a2bd454f7e5cf76bfaa6c7773a79ca4bdafbe`, unchanged by test-only
  commits through `20be38b6a2151ecac494870d34ebc1131dfc5572`, on two fresh detached disposable homes,
  sequentially on reserved `43182`, no model/key. Both starts returned HTTP 401; all 18 installed
  files matched their respective archives. Both managed stops exited 1: the launcher stopped and the
  listener disappeared, but the guard could not verify home ownership. Both previous homes and both
  new homes were preserved. No reset, force, credential operation or reuse of old homes.
- **A/B closed on the installed build.** The same independent reviewer visually confirmed all seven
  selected full Base Light pairs on `cf857de1`: 1440 hidden outline in ready, held and refused
  states, and material error at 300/480/640 plus 1440 in both layouts. The title/metrics align with
  the material. The error stays on the material surface with a readable icon and spaced actions.
  The earlier 22 pairs were not rerun. `ab-visual-recheck.md` lists exact board IDs and both PNGs;
  SHA-256 `93e93a33e554f7ce4ccd6bec29ab930985db945d7ab5040cc7d6209ab81622c1`.
- **Native zero and synthetic paint witnessed separately.** The first Russian phase exited 1 after
  the seven captures because the vertical midpoint hit the native splitter rather than the scale.
  On the same installed package, witness-only runner `1c673ade` proved actual RGB fill/track pixels
  and retained separate zero course/six-module metrics. At 640 px, a guarded same-course acknowledged
  `getProgram` projected course 5% and first module 50% without changing native progress: horizontal
  9.59375 × 4 px fill on 19.203125 × 4 px track; vertical 4 × 42 px fill on 4 × 84 px track. Both
  fill/track ratios were 4.36:1. The splitter received pointer hits over the noninteractive vertical
  scale but did not obscure the sampled paint. That run later exited 1 on an ambiguous code selector;
  no board pairs were recaptured and the two earlier errors remain in the full logs.
- **Local scroll confirmed; accessibility gate failed.** Scoped native-material runner `20be38b6`
  moved the real code fence horizontally by 209 px at panel width 300; the surrounding panel, pane,
  and prose did not move or overflow. This confirms the local scroll region, not keyboard discovery
  or scrollbar affordance. At 640, Base Light and Dark both passed the separate Next boundary,
  keyboard focus and current-step border contrast checks. Dark had no axe findings on that pane.
  Light failed (exit 1): one `color-contrast` rule with 12 affected syntax-highlighted nodes
  (3.17–4.41:1) and two unresolved short-text nodes. No uncaught page/console errors in that run.
  Claude Style Light/Dark were not run: no approved scoped route was established; no installation.
- **Combined T12 attempted, not witnessed.** The separate unqualified sample contains the genuine
  rich legacy lesson. Its existing `addWorkspace` path timed out at the English-only directory
  dialog check under `ru-RU`; the snapshot shows «Выбрать рабочую папку». Exit 1 before opening the
  lesson or observing an image GET. No retry, fabricated data or fixture change. The earlier native
  unknown-size refusal/Retry remains a separate pass and does not prove source/prose/caption/Next
  together. The next scoped attempt needs a locale-matched Workspace registration path.
- Exact heads, commands, stdout/stderr/exit, raster review, PNG and measurement receipts are in
  `.local/task-runs/dsh-learn-roadmap-82/product-ab-recheck/`. Focused typecheck, lint, formatting,
  guard/cleanup checks and collection passed. One locked aggregate at `20be38b6` exited 0:
  2,592 passed, three skipped; 141 offline stand tests passed. No repeated aggregate or hosted run.
- **Before PR:** address the Base Light code contrast and incomplete decisions; prove combined T12,
  code-scroll keyboard discoverability and remaining theme states without a wider or unsafe route.
  All [12 current narrow outline structures, original PNGs and pairs](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt)
  remain mandatory; no current parity asserted, no editor/auth retry or Penpot change. Dot coordinates
  scope and access. No PR. Implementer `openai-codex/gpt-6.2-sol` `high` ×1; researcher
  `openai-codex/gpt-6.1-terra` `medium` ×1; same independent reviewer `openai-codex/gpt-6.2-sol`
  `xhigh` ×1 and browser executor `openai-codex/gpt-6-luna` `low` ×1 reused.

### Base Light ownership diagnosis and T12 preparation

- Retained 640 px Base Light audit: `product-ab-recheck/russian/material-browser/run.stdout`. It
  records 12 violations and two `shortTextContent` incomplete results in the step material. The
  sanitizer grouped them by color and removed target selectors and markup; the accessibility
  snapshot shows the title, subtitle and both Python fences, but does not identify which inline
  nodes or exact computed font sizes produced the findings. The owned title and subtitle selectors
  target the first Markdown `h1/h2` and its following `h2/h3`, at 24–32 px and 18 px respectively
  plus the content-font delta. The owned `.dsh-learn-step-blocks .dsh-learn-safe-markdown pre`
  sets 14 px plus that delta and preserves columns. None of those owned rules sets these colors.
- The matching installed `0.3.0-rc.4` SDK path is `SafeMarkdown` → `MarkdownText` → `CodeBlock`
  → `pre.shiki > code > .line > span`. Host `dsh-client-ui-theme` `src/styles/shiki.css` defines the
  matching foreground values: keyword `#d6336c` (5 failures and 1 incomplete, 4.41:1), parameter
  `#e8590c` (1 at 3.42:1), comment `#868e96` (2 at 3.17:1), string-expression `#2b8a3e` (4 at 4.17:1),
  constant `#1c7ed6` (1 incomplete at 4.01:1). These are matches to the SDK roles, not retained DOM
  classifications for each node. SDK `CodeBlock.module.css` paints the code surface via
  `--dsw-alias-markdown-code-block`, which resolves to the Light neutral-bluish-50 `#f9fafb` under
  the transparent token spans. The panel backdrop is `#fff`, not the measured code background.
- **Disposition:** no corroborated project-owned contrast defect. Do not recolor the lesson, shadow
  SDK tokens, suppress axe, or replace `renderCode` (which would alter native code/math/diff paths).
  Minimal owner proposal: ask the host theme owner to adjust the affected semantic syntax roles
  against the existing Light code-block surface, including the two incomplete roles, then recheck
  the exact pane with the ordinary audit. If attribution still needs individual nodes, collect only
  sanitized element kind/role, computed font size/weight, foreground and resolved background—not
  full selectors or user text. No theme or vendor changes in DSL-82 in this step.
- **Keyboard:** the audited highlighted branch already exposes a native `pre` with `tabIndex=0`,
  `overflow-x: auto` and the host focus treatment. The prior 209 px result used programmatic scroll,
  not Tab or arrow keys. There is no confirmed keyboard defect on that fence, so no additional
  focus stop, handler or role was introduced. On the next authorized scoped run, Tab from that
  fence's Copy action, verify visible focus and that ArrowRight moves only the code region, then
  verify that Tab leaves normally. Plain/diff branches are separate SDK branches, not evidence
  of a missing focus stop on the audited Python fence.
- **T12 preparation:** test-only `f8ab813e6e0db450771aaca0613ea2a2dce86e68` selects `en-US` for
  `legacy-image` alone so the exact English Workspace picker can register the fresh directory.
  The ordinary Russian phases keep `ru-RU`; the source-bearing legacy fixture content stays
  Russian. The lesson/image/source selectors and exact guarded GET, Retry, cleanup, no-change and
  no-board gates are unchanged. Frozen offline install, scoped lint/format and Playwright collection
  passed; separate command, stdout/stderr and exit receipts are in
  `.local/task-runs/dsh-learn-roadmap-82/legacy-locale-focused-f8ab813e/`. Collection is not execution.
  Next live route, once Dot coordinates it: fresh unqualified `--with-sample-course` on verified
  exclusive `43182`, no model/key; then existing `stand:browser` in `russian-design-batch` with
  `DSH_LEARN_DESIGN_READING_WITNESS=legacy-image`, no explicit board IDs or sample-change flag. Do not
  retry a Workspace mutation with unknown outcome. The source/prose/caption/Next witness is open.
- The same independent reviewer spot-checked the locale-only diff and the ownership diagnosis;
  no new critical or major finding in the preparation. No production change, new stand, repeat
  aggregate, repeated A/B/paint checks, or PR. Claude Style and all 12 exact current narrow
  structures/PNG pairs remain unresolved. Dot coordinates the host theme proposal and the next
  live check; no Penpot or authentication retry.

### Remaining installed witnesses on `5f7fcba9`

- **Combined T12 passed.** Fresh unqualified sample stand on exclusive `43182`, no model/key,
  English Workspace and unchanged rich legacy lesson. At 640 px the normal exact issued GET first
  returned and decoded the native 120 × 80 SVG before interception. The guarded same-page GET was
  then held/refused; keyboard Retry loaded the same image. The visible source, caption, alt,
  following authored prose, theory and enabled Next remained present. Exactly two controlled GETs,
  zero outline/step/source rereads during Retry. The reserved height was 96 px; the figure's outer
  height changed from 184 to 160 px on decode; downstream source, prose, theory and Next moved by
  that same −24 px with unchanged outer horizontal/vertical scroll. Natural dimensions before load
  were not witnessed. Browser exit 0 (one scoped pass, one skipped); no page error, one expected
  failed-resource diagnostic from the refusal. No board assignment or follow-up capture.
- Legacy evidence: `.local/task-runs/dsh-learn-roadmap-82/final-live-5f7fcba9/legacy/browser/`, with
  exact head, command, full stdout, stderr, exit, diagnostics and geometry. JSON SHA-256
  `33cd74eaef4e33c09826df4fc931e6448fbd098d36c5b9864b700b013daf0849`. The initial incorrect
  working-directory reference stopped at preflight before any browser operation; only the
  verified canonical path was used after that. No Workspace mutation repeated.
- **Keyboard path passed.** Fresh named Russian sample, same installed product as the legacy run,
  test-only runner `814faa80224930a758aecb134880b5b64bda8a36`. In the exact synchronous Python fence
  at 300 px, Tab from Copy focused the native scrollport with visible 2 px outline. ArrowRight moved
  the inner scroll from 0 to 34 px (209 px available), while the enclosing geometry and both scroll
  axes stayed unchanged. Next Tab left normally to the following Copy action; ordinary vertical
  reveal on focus exit is not ArrowRight movement. No Copy activation or clipboard event. Bounded
  keyboard JSON SHA-256 `edce19387277933c6239bd03ac75097b8787e8f1af386d671d81c1b9f20d0593`.
- **Base Light still fails.** At 640 px, exactly 12 axe violations and two `shortTextContent`
  incomplete results, all code tokens at computed 14 px / weight 400 on `#f9fafb`, no heading
  among them. Foregrounds: `#d6336c` (5 at 4.417:1), `#e8590c` (1 at 3.426:1), `#868e96` (2 at
  3.178:1), `#2b8a3e` (4 at 4.180:1). Both incomplete nodes also fail a separate normal-text 4.5:1
  comparison (`#1c7ed6` 4.015:1; `#d6336c` 4.417:1). Dark had no violations/incomplete; boundary,
  focus and current-step border contrast passed in both. The strict browser test exited 1 because
  of Light; keyboard evidence is independently passing. No rule relaxation or vendor/theme edit.
  The bounded JSON contains role/typography/color/ratio only (no node text, selector or URL), SHA-256
  `5dd9a04e4e9498f97c59c2fda5c372cacee9599d02dd8093dbca2586d6e2d500`.
- Stored exact runner, archive validation (18/18 per stand), commands, separate streams, exits and
  browser evidence in `.local/task-runs/dsh-learn-roadmap-82/final-live-5f7fcba9/`. The scoped runner
  changes only diagnostics and user-input measurement in two browser files; focused typecheck,
  lint/format and test collection passed. No package changes, aggregate repetition, board pairs,
  or zero/filled witness repetition. Both new managed stops exited 1: the listener disappeared but
  the guard could not verify home ownership. Both new and all four previous homes preserved; no
  credentials, reset or force. `43182` remains exclusive and free.
- Unfiled upstream reproduction: `upstream-syntax-contrast-draft.md` in that run directory. Claude
  Style remains untested: available docs establish only the historic laptop artifact and switching
  a preinstalled disabled skin, not a compatible approved artifact/installation with a scoped
  browser route for this disposable home. No global, owner or DSL-81 profile access. All [12 current
  narrow structure/PNG pairs](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt) remain
  mandatory; laptop offline, no Penpot/auth retry. Dot coordinates upstream contrast, theme access
  and current originals before another acceptance decision. No PR.

### Native Claude Style 0.24.0 check — failed strict gate

- On published `be9abb0457275e1f1ca67f61efd7172c42b04722`, `origin/main` `42d3c506`, verified free
  exclusive `43182`, then used the [published DSL-81 native recipe](https://github.com/swimmwatch/dsh-learn/blob/193ab68a42bc4e66f4061389d94a0ee50df3db1f/.scratch/dsh-learn-roadmap-81/map.md#proven-native-claude-provisioning-recipe-for-dsl-82-only)
  in a new canonical private detached worktree, without reading or copying any other Task's home.
  The [npm version record](https://registry.npmjs.org/dsh-claude-style/0.24.0), archive and
  [provenance statement](https://registry.npmjs.org/-/npm/v1/attestations/dsh-claude-style@0.24.0)
  matched SHA-512
  `6bbf81451e43145f03193a7e4150311f9919b644beefeb0061fdfed7b22f2d0565e2982f74d2fdee9d02faeaee7d8541b1bee8b60581d6399368785b96bf8d20`
  and provenance source `c904b4bd5053e1f748b4a2df04bb91fc95cedbf2`; signature chain not independently
  verified. The exact manifest declares web and DSH `>=0.2.2-rc.3`. Native Harness `0.3.0-rc.4`
  `plugin add --ignore-scripts` and the one no-model start exited 0; verified 130/130 skin and 18/18
  Learn archive files and HTTP 401 on the owned listener. No provider keys were provisioned or read.
  The first post-start probe incorrectly expected no credentials file after native Web login
  initialization. Source confirms Web creates its own local signing record; only file metadata was
  checked, and package/ownership verification then passed without any restart. Standalone peer
  probes did not prove every peer resolution; the installed SDK primitives and Schemastery versions
  matched, and native compatibility/activation was observed through the effective browser marker.
- **One actual Playwright invocation, exit 1** (one scoped failure, one skipped placeholder), with
  local test-only runner `6dce37ff88fc2bdd397ee7550c6e6a2dd4548ebb`. Effective native skin marker was
  stable and Light/Dark markers and pane paint changed (`#fff` / `#191919`); no page/console errors.
  In each scheme: ready material at 300/480/640/1440, overlay outline at 640, beside outline at 1440,
  and exact local step refusal/keyboard Retry at 640. Ready fit, disclosure, Escape/Unpin focus
  restoration, and Retry returning to the same step completed. No Base runs, board pairs, projection,
  T12, code-scroll replay, or aggregate. The witness used the real native outline tracks, with no
  filled-state claim. Focused typecheck, lint/format and test collection passed. Runner stays local;
  its exact diff, focused receipts, browser commands/streams/exits and 52 scoped artifacts are in
  `.local/task-runs/dsh-learn-roadmap-82/claude-style-be9abb04/`.

| State | Light axe | Dark axe |
| --- | --- | --- |
| Ready 300 | Scrollable region not focusable | Same rule |
| Ready 480 | Same rule; 5 syntax-token contrast findings; 2 incomplete | Same rule; 1 incomplete |
| Ready 640 and 1440 (each) | 7 syntax-token contrast findings; 1 incomplete | Clean |
| Outline 640 overlay | Clean | Clean |
| Outline 1440 beside | 7 findings and 1 incomplete, all from code in the material | Clean |
| Material refusal 640 | Clean | Clean |

- **Findings and ownership.** Ready 300/480 has `scrollable-region-focusable` in the Learn material
  surface, but the sanitized report does not identify the exact DOM owner; do not infer that the
  prior Base keyboard test or a project CSS change settles it. Light findings are 15 px, weight 500
  code tokens using SDK colors on white, not headings or outline labels. The orange, gray and green
  values remain below 4.5:1; the short blue token is 4.19:1. One incomplete at 480 in each scheme is
  `elmPartiallyObscured`, with no proven background or ratio. Keep all incompletes open. The Base SDK
  draft remains unpublished; no vendor edit or rule suppression.
- **Control paint.** Outline purposes (selected label, indication and focus) and native horizontal
  and vertical tracks cleared their thresholds at 640 overlay and 1440 beside in both schemes;
  track/surface ratios 3.08:1 Light and 3.29:1 Dark. Ready Next and focus passed. The material Retry
  probe reported 1:1 for the transparent fill versus its surroundings, not the physical border.
  Four verified samples along the actual top edge in each neutral 640 refusal PNG showed 1.558:1
  Light (`#cfcfcf` on white) and 2.711:1 Dark (`#5e5e5e` on `#191919`), below the 3:1 check. This is
  the native outline-variant button in the material failure, not the outline failure Retry. Label
  and focus contrast pass; the independent reviewer identified no new critical or major Learn
  defect based solely on a soft border on a readable button. The strict gate is still failed.
- One native guarded stop exited 1: the launcher stopped, listener absent, ownership unverified,
  state preserved. Kept the new home and all six earlier homes. No reset, force or other profile
  operation. `43182` remains reserved and free. Dot coordinates the exact scroll-target and
  obscuration follow-up and decides the Retry-border criterion; [12 current narrow originals and
  matching comparisons](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt) remain
  mandatory, laptop offline. No Penpot/auth retry, issue publication or PR.

### Claude narrow audit targets and Retry disposition

- Dot confirmed the owner's [contrast rule](../../../docs/agents/design-acceptance.md#what-has-to-match):
  a button with a readable label keeps its soft DSH frame. **The material Retry border is not a
  defect.** Preserve the prior 1.558:1 Light and 2.711:1 Dark raster measurements and the passing
  label, focus and action. The existing Learn-owned local runner dropped only its mistaken 3:1
  assertion comparing the transparent Retry fill with its surrounding surface. It still checks
  the label, explanation, keyboard focus, enabled action and actual Retry response. Neither the
  application nor the native button/skin changed. No refusal view was rerun for this correction.
- **Only four ready states audited.** The installed candidate was published
  `b5ef91531d309de01773c329ec978dd09b94741d`, test-only local runner
  `3c7b5f280037d7374f5f4f926ccb291cc8b4ef07`. The [pinned recipe](https://github.com/swimmwatch/dsh-learn/blob/193ab68a42bc4e66f4061389d94a0ee50df3db1f/.scratch/dsh-learn-roadmap-81/map.md#proven-native-claude-provisioning-recipe-for-dsl-82-only)
  ran on a fresh canonical detached no-model home with exclusive `43182`, not any previously
  used home. Reverified public tarball, SHA-512 and manifest; native `--ignore-scripts` install
  and start exited 0, 130/130 skin and 18/18 Learn files matched. Effective Claude Style Light and
  Dark were observed at 300 and 480. Playwright exited 1 (one scoped failure, one skipped); no
  console/page errors, no boards, Base, progress, T12 or broad 14-state rerun.
- **300 Light:** `scrollable-region-focusable` resolved to the second SDK CodeBlock's plain
  `.md-code-block pre`, not an application scroll container. This exact node had no `tabindex`,
  reflected `-1`, no focus candidates within it, `overflow-x:auto`, 266 px client width / 527 px
  scroll width and no vertical overflow. Its own Copy action received focus; the exact audit node
  then disappeared before the post-Tab sample. That matches the SDK's viewport-triggered switch
  from plain `pre` to highlighted markup. Final focus and keyboard movement of the replacement were
  not proved; do not report a permanent tab-order failure. Dark 300 was clean. Neither 480 state
  returned the scrollable-region rule in this bounded run; that does not waive the earlier result.
- **480 both schemes:** axe `elmPartiallyObscured` resolved to the same token of the first highlighted
  fence (zero-based fence/line/token `0/3/13`), a `span` at 15 px, weight 500. Its range extends
  47.11 px past its own `pre` right clip edge; six in-clip hit samples reached the token, with no
  overlapping sibling observed. Outside the viewport it did not hit. The flat CSS ancestry gives
  gray `#868e96` on white (3.32:1 Light) and `#adb5bd` on the code surface `#212121` (7.76:1 Dark).
  This is not a raster or proof of the hidden segment's paint. Both axe findings remain incomplete;
  no independent overlay defect was confirmed. Light 480 also had five syntax contrast violations
  and one additional short-token incomplete, all in code. The run did not retest the Base palette.
- The same reviewer independently checked the bound audit targets and owner rule. The focus
  markup belongs to SDK `CodeBlock` before lazy highlighting, and the 480 clip is the native local
  code scrollport, not evidence of an overlay owned by Learn. No confirmed owned production defect;
  no product/vendor patch or corrected-group aggregate. Exact runner patch, scoped checks (types,
  lint, format, collection), command and separate full streams/exits, all 16 JSONs and redacted
  `upstream-codeblock-accessibility-draft.md` are in `.local/task-runs/dsh-learn-roadmap-82/claude-targets-b5ef9153/`.
  Neither that draft nor the earlier Base Light palette draft was posted. No audit suppression.
- The one guarded stop exited 1 after the launcher stopped; listener absent, ownership unverified,
  state preserved. Kept the new home and all seven older homes; no force, reset or credential
  read. `43182` remains exclusive and free. Dot coordinates upstream permission and the SDK
  focus/contrast disposition. All [12 current narrow originals and matching pairs](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt)
  remain mandatory; laptop offline, no Penpot/auth retry or PR.

### Twelve exact narrow outline comparisons — revision 2346

- The exact [12 source IDs](../../dsh-learn-roadmap-82/spec.md#current-design-evidence-debt) now have
  current structure and native sequential PNG export receipts for DSH Learn revision `2346`. All
  exported hashes match the corresponding archived bytes; local copies match the live attachment
  hashes, not an assumption of unchanged history. Source receipt/structural record:
  `.local/task-runs/dsh-learn-roadmap-82/design/current-2346/`. No Penpot access in the comparison step.
- No exact candidate had been captured in 15 retained owned manifests. Integrated fresh
  `origin/main` `0bfa5cd81b8bea6dcf7239ea14776e7016e6dd90` at `8850ee1da2b085d2996d6ec72d19376314ae2443`.
  Kept both Tasks' behavior when reconciling two E2E conflicts: exact lesson-prefix selection now
  accepts the DSL-81 metric suffix; Russian native Workspace and legacy English flow retain their
  own guards. One fresh isolated no-model `43182` start, HTTP 401, 18/18 exact archive files verified.
- One existing scoped Playwright invocation with runner `67802a6c743a0c498e9839dca15b710074a1a5ce`
  selected only the 12 IDs; exit 0, one phase passed and four skipped. All 12 candidate PNGs were
  full height, exact dimensions, Russian Base Light, and matched verified board ID and source SHA.
  Six exact `getProgram` refusals kept the addressed native lesson and step; six same-course Retry
  recoveries used the held successful native read with zero `getStep` calls, no synthetic progress.
  The earlier ID-count shell check failed before browser startup; no actual exposure or capture was
  repeated. Exact stages, split streams/exits and `browser/verified-pairs.tsv` are retained in
  `.local/task-runs/dsh-learn-roadmap-82/current-narrow-comparison/`.
- The same reviewer inspected both PNGs of every pair (`independent-review.md`). All six recovered
  outlines retained the correct 2.1/2.2 selection, hierarchy, scale and wrapping. One Learn-owned
  Major covered all six narrow refusals: separate filled card instead of the open outline surface,
  weak dot and compressed hierarchy, title hanging under the dot at 300, and no explanation that
  closing the menu returns to the retained step. Retry still worked. Real 0% vs demo 16%, localized
  title/theme, and absent prototype controls are not defects. No other approved pairs or SDK tests
  were repeated. One managed stop exited 1 after the launcher stopped; listener disappeared,
  ownership unverified and all homes preserved. No force/reset. Port `43182` remains reserved/free.
- The [04 correction](../../dsh-learn-roadmap-82/issues/04-restore-ready-outline.md) at `d67677e7`
  opens only the narrow refusal surface, uses the native warning icon and hanging heading, restores
  spacing and adds an EN/RU sentence about closing the menu to return to the step. No changes to
  recovery, wide outline, material, Retry address or read/metric ownership. Focused red/green and
  30 final mounted cases passed; TypeScript, lint/format and Playwright collection passed. This is
  source evidence, not an installed correction capture. The narrow unreadable variant retains its
  separate text and no-Retry behavior; the six targeted refusal PNGs do not prove that variant.
- The same reviewer confirmed the source correction and caught a test-only barrier to a six-error
  recheck. `fc916141` allows exactly the original 12 or all six exact error IDs, keeping same-step
  Retry and native restoration assertions either way, with no restored PNG in the error-only mode.
  The six and twelve selections each collected one case; neither was executed on the corrected
  build. The six pictured restorations already have their own acceptance evidence and were not
  changed. Dot can authorize an exact installed rerun of only the six changed error views later.
  Full stdout/stderr/exit/HEAD for the scoped corrections are retained with the comparison receipts.
- `main` advanced to `c49fb601b79e0eca414c21bc1f1efa5894e8156b` (PR #173, cleanup documentation
  only) after the scoped live comparison; merged it without code/test changes beyond the already
  reviewed Task correction. This active and unmerged Task is not eligible for final cleanup.
- After the same reviewer's two targeted checks, the single locked aggregate on
  `65d0f0113972ef423d77acc6dd56413e86d835a9`, base `c49fb601b79e0eca414c21bc1f1efa5894e8156b`,
  exited 0: 2,592 Node/client passed, three skipped; 146 offline stand checks passed. Exact
  command, separate stdout/stderr and exit are retained in
  `.local/task-runs/dsh-learn-roadmap-82/current-narrow-comparison/aggregate-65d0f011/`. This source
  check does not stand in for the installed correction or hosted gates.
- **Before PR/merge:** installed confirmation of the six corrected error views is pending. Dot
  also needs the owner's explicit disposition of the still-failing SDK syntax contrast and the
  native pre-highlight scroll focus / clipped-token axe results; neither was waived or repeated.
  Retained redacted drafts: `final-live-5f7fcba9/upstream-syntax-contrast-draft.md` and
  `claude-targets-b5ef9153/upstream-codeblock-accessibility-draft.md` under the Task's local receipts.
  Do not post without approval; no vendor edit. No PR, no hosted Linux/macOS/Windows/package/commits
  results on a resolved head. Require that exact five-gate pass after a fresh main check and actual
  owner disposition before a merge. The owner deferred the lasting stand. No auth retry or cleanup
  of preserved homes.

### Owner acceptance and SDK handoff

- 29 December 2026, 11:15:02 MSK (08:15:02 UTC): the owner chose **«Да, принять и перенести»**
  on accepting the Learn implementation after the 6/6 installed recheck and transferring the
  external SDK observations to [Task 86 / #144](86-panel-theme-acceptance.md#task-82-sdk-accessibility-handoff).
  This is acceptance of Learn, not a passed SDK audit, authorization to start 86, patch a theme,
  or publish the upstream drafts.
- Installed `36415275a1a76431ee9ec631d121343ffdd9535b`: one no-model stand, 18/18 archive files
  matched, one targeted browser case passed (exit 0), six exact full-height error frames at
  300/480/640 px × lessons 2.1/2.2 paired against source revision 2346. The same reviewer closed
  the shared Major in all six; no new Critical or Major. Previously accepted recovery captures
  and other product scenarios were not repeated. The existing runner verified the retained step
  and native Retry without rereading it; no page or console errors. The stop returned 1 for
  unverified home ownership; owned processes and listener were absent. Home and state preserved.
  Durable receipt `dsl82-narrow-error-36415275-S81Mxi`: `run-receipt.md`, `verified-pairs.tsv`,
  `independent-recheck.md` and the selected PNG pairs and sanitized streams.
- The external observations remain open: Base Light syntax contrast (12 axe violations plus
  two separately measured short tokens below 4.5:1); Claude Style Light 300 px pre-highlight
  scroll focus not established; Claude Style 480 px in both schemes an incomplete axe finding
  at the SDK code scrollport, not a confirmed overlay defect. The two redacted drafts were not
  published and SDK/theme code was not changed.
- Merged `origin/main` `e005069bf82f4c12e8fabde5dedb0e49057b8aea` (PR #174) into the Task branch;
  the delta from the prior base is confined to the workflow and larger-task instructions. The
  accepted product, test and package inputs are unchanged. Cleanup and DT Gateway primary /
  same-role OpenAI Codex fallback rules are retained. The final hosted gate remains separate.
- Resolution recorded for [PR #175](https://github.com/swimmwatch/dsh-learn/pull/175): all four
  implementation tickets resolved, owner accepted the scoped installed Learn result, and the same
  independent reviewer closed the last Learn-owned Major. See the run and review receipts above
  and the PR check receipt for the exact five hosted results on the resolved candidate.
