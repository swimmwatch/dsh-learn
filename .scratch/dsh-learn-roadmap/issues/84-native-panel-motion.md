# 84: Use native DSH motion in lists, tabs and menus

**Stage:** Milestone 2: panel motion

**Blocked by:** 80, 81, 82

**Issue:** #142

**Status:** resolved

**Sources:** [Task 64: owner answers](64-accept-reading.md#owner-answers), [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance: transitions and response](../../../docs/agents/design-acceptance.md#transitions-and-response), [library and navigation](../../../docs/business-logic/library-and-navigation.md)

**Designs:** LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, C-02, C-05, C-10, C-11

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, C-02, C-05, C-10, C-11; rules LIB, ABOUT, NAV

**Tickets:** 2 in G1 ([map](../../dsh-learn-roadmap-84/map.md)).

## Context

At 19:44 MSK on 27 December 2026 the owner asked: «Попроси также ещё сделать отдельные задачи на добавление анимаций и переходов, которые поддерживаются в dsh sdk» ([Task 64: owner answers](64-accept-reading.md#owner-answers)). This Task covers native controls and rows, not motion between Learn views. Tasks 79–82 provide stable shared regions and restore the screens. Native effects should make a suitable row, tab or disclosure easier to follow without bringing back a jump or masking which result has arrived. A prior design sample or a component name alone does not establish a public export or behavior in the target SDK.

## Goal

The learner gets the same immediate, recognisable response from suitable list actions, tabs and menus as in the surrounding DSH interface, with or without animation.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — installed public contract.** Before code, inspect the installed SDK target `0.3.0-rc.4`, its README, public exports/declarations and the actual Client context. Record which Learn control/action can reuse what, and where the supported native behavior does not fit. Treat each name below as a candidate until verified for this use. No deep imports or software updates to obtain an effect.
- **Ticket 2 — suitable row changes.** Use `AnimatedRows` only if verified and suitable for identifiable rows that change after an existing action. Do not animate initial loading or the wholesale replacement of a list. A search or page change uses it only if the real operation qualifies without faking row identity or changing search/paging behavior; otherwise keep the existing presentation. Keep the confirmed list, controls and saved scroll where the library rules require them.
- **Ticket 3 — tabs, menus and disclosures.** Use the confirmed native motion of `SegmentedTabs` or `SegmentedControl` where that already fits the tab purpose; use the existing `DisclosureRow` in the course outline. Preserve tab selection, menu/outline keyboard and focus behavior and dependency contracts. Consider `Modal`, `HoverCard`, `StateDot` or `MarqueeText` only for an existing need served by that public component; no new dialog, status, disclosure or scrolling text solely to show motion.
- **Ticket 4 — test the Learn integration.** Verify that an action takes effect without waiting for motion, rapid actions end in the current state without replaying stale animation, and `prefers-reduced-motion` keeps the resulting state visible without motion. Do not layer a second effect on a native one. Preserve the frame, focus feedback and geometry when using the controls.

## Business logic

**Actors:** The learner switches tabs, uses a library control, or opens a module disclosure by mouse or keyboard. Motion reflects the existing action; it is not an extra state the user must wait for.

| Rules | What this Task does |
| --- | --- |
| LIB-24, LIB-28, LIB-30, LIB-36–LIB-38 | Preserve confirmed courses through an in-flight read, ignore obsolete replies and honor the approved search and pager rules. The optional row effect does not change the read or replace the list. |
| ABOUT-02–ABOUT-03 | Tab and button actions still lead to the same program; returning preserves the library context. Tab effect is local to the control, not a route transition. |
| NAV-25, NAV-27–NAV-28, NAV-40, NAV-46 | Local disclosure only changes visibility; the panel fits its available width, maintains context and has no loading indication for a local control. Each actual request has at most one indicator. |

Keep the existing navigation and Stepik differences. During rapid input or with reduced motion, show the current result immediately rather than requiring an animation-completion callback to settle state.

## Data

No stored data. Existing row identities, current tab and module disclosure state drive presentation. Effects use current view state, not synthetic identities or persistent animation flags.

## Contract

This Task owns no operation and changes no RPC, stream, endpoint, payload or write. The integration uses only confirmed public DSH controls in their installed Client context. It may attach native feedback to an existing Learn event; it does not add a remote request, debounce rule or polling.

## Dependencies

- [80: Stabilize library search, pages and cards](80-polish-course-library.md) provides the stable list and library controls.
- [81: Restore About and program composition](81-polish-about-program.md) provides the About tabs and program actions.
- [82: Restore the text lesson and outline composition](82-polish-text-lesson-outline.md) provides the lesson header and course outline controls.
- [Task 85](85-panel-transitions.md) owns motion between views and reading states, not the native response of their controls. Neither 84 nor 85 blocks Task 11.

## Acceptance Criteria

- [ ] Before changes, record the installed target, public exports and applicable Learn call sites, including why a candidate without a suitable current use is left out.
- [ ] Where suitable, after-action rows use the verified native response; a bare first load, full replacement, or unsuitable search/page change has no row animation. Existing query timing, visible rows and page behavior stay correct.
- [ ] Changed tabs, menus and outline disclosures respond through the selected public controls; two quick actions never leave a stale visual state, delay navigation or move shared regions/neighbours, and reduced motion still leaves a readable current state.
- [ ] Actual mouse and keyboard interaction shows visible, usable states and focus at board widths in base Light/Dark and `dsh-claude-style` Light/Dark, without degrading meaningful contrast or loading behavior.

## Testing

Use the [Task 79 fixture](79-stabilize-panel-loading.md), component tests for Learn's props, state and action timing, and a [disposable stand](../../../docs/TEST-STAND.md) for native integration. Measure neighbours, shared positions and scroll before, during and after; use real mouse, keyboard, rapid actions and reduced motion, and record short video or frames. Compare the indexed board composition, hierarchy, details and states in the DSH look at 300/480/640/1440 px. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Complete [design acceptance](../../../docs/agents/design-acceptance.md#transitions-and-response) on affected states and keep axe-core clean. Test what Learn supplies and does, not the vendor's implementation in isolation.

## Out of Scope

No SDK patch, vendor workaround, new animation library, surface redesign, new menu or state, or early implementation of other stage-2 Tasks. Task 85 adds route/content effects; Task 86 checks and refactors shared theme roles. No Penpot change.

## Preparation

Status: preparation accepted at `02060490e6e2545993d77b9f7826c9e5d35f8a6e`. The pager raster detail below is a scoped source limitation,
not an unresolved design or a gate on specification. No product change.

### Facts from the project

- **Rules.** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (lines 244–271) separates the chat and panel, keeps the
  header/rail/scroll stable, and requires short motion off with reduced motion. [LIB-24 and LIB-28](../../../docs/business-logic/library-and-navigation.md#L94-L98)
  keep confirmed results and reject obsolete replies; [LIB-30, LIB-36–38](../../../docs/business-logic/library-and-navigation.md#L124-L133)
  govern search and paging. [ABOUT-02–03](../../../docs/business-logic/library-and-navigation.md#L182-L183) make «Содержание»
  another entry to the Program page, with Back restoring the previous library context. [NAV-25–46](../../../docs/business-logic/library-and-navigation.md#L286-L296)
  distinguish local disclosure, responsive outline, step markers and request indicators. The [design package](../../design-remaining-2084/coding-agent-current/README.md#L5-L13),
  [colour delta](../../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#L20-L32) and [DESIGN](../../../DESIGN.md#L375-L390)
  do not set runtime animation or breakpoints from pixel samples. Preserve the four board widths, not four fixed breakpoints.
- **Installed Client.** DSH `0.3.0-rc.4`, `@deepseek-ai/dsh-client-ui-primitives` `0.3.0-rc.4`, Better Sidebar target
  `0.36.0` ([Learn manifest](../../../packages/learn/package.json#L8-L10), [stand pins](../../../scripts/stand/layout.ts#L4-L6),
  [Technical Design §4.2](../../dsh-learn/technical-design.md#42-проверенные-интерфейсы-harness-и-безопасность), lines 144–150).
  `import.meta.resolve` selected `lib/client.js` for `/client`; `cmp` matched the worktree install and worker release's
  `package.json`, `lib/client.js` and `lib/types/client/index.d.ts` byte for byte. The installed README at 36–38 and
  manifest at 13–35 distinguish the empty Host entry from the Browser module. Learn already externalizes that exact
  `/client` path in [the build](../../../scripts/build.ts#L14) and registers one localized tab from
  [the Client context](../../../packages/learn/src/client/index.ts#L43-L74). This is source/artifact evidence, not an installed-panel motion pass.

| Installed public contract (`0.3.0-rc.4`) | Existing Learn consumer and fit |
| --- | --- |
| `AnimatedRows` (README:65; public declarations:13–14; `src/client/AnimatedRows.tsx`:8–19, 53–91, 180–192). Unique DOM-order keys on actual `data-row-key` rows; both commits ready, unchanged reset key, changed membership/order, prior input **inside** the mounted list. It renders a `div` and inert exit layer and gates snapshots on reduced motion. | [Course items](../../../packages/learn/src/client/library/course-items.tsx#L211-L274) use stable `courseId`, with distinct recent, confirmed and unreadable lists. [List read states](../../../packages/learn/src/client/library/list-state.tsx#L130-L155) retain confirmed rows during replacement reads. Search, filters and pager replace query/page results, row actions open About, and background invalidation is [not a local list action](../../../packages/learn/src/client/library/window.ts#L878-L905). Even deletion reported through the watch is not a panel row action. There is no eligible change to animate at the current call sites. Do not wrap the lists or arm the primitive artificially. |
| `SegmentedTabs` and `SegmentedControl` (README:49,57,96–98; declarations:25–34; `src/client/SegmentedTabs.tsx`:41–95 and `SegmentedControl.tsx`:56–137). Both use controlled selection and real tab/panel IDs; only `SegmentedControl` offers optional disabled segments and whole-control disabling. Their CSS disables the sliding/colour transitions at `prefers-reduced-motion` (`SegmentedTabs.module.css`:66–71, `SegmentedControl.module.css`:76–81). | The [library rail](../../../packages/learn/src/client/library/views.tsx#L20-L65) is page navigation (`aria-current`), not a tablist. [About](../../../packages/learn/src/client/library/about-page.tsx#L202-L221) has a current-page label and a button that leaves the page for Program. No pair of existing local tabpanels to swap. Keep native buttons and current markers; C-10's Theory/Practice/Results samples do not add destinations. |
| `Menu` and `MenuItemButton` (README:54,145,158–160; declarations:38–42); motion phase in installed `src/client/Menu.tsx`:625–640 is for a **contextual** popup, and `MenuSurface.module.css`:53–69 turns that animation off in reduced motion. | The [outline menu trigger](../../../packages/learn/src/client/reading/lesson-frame.tsx#L164-L223) is a native Button controlling a persistent layout region, with existing Escape and focus return. It is not a contextual popup or a menu of commands. Keep `aria-expanded`/`aria-controls` and the existing narrow/adjacent behavior; do not install a popup or use contextual enter/exit to simulate it. |
| `DisclosureRow` (README:63,67; declarations:9–10; `src/client/DisclosureRow.tsx`:65–122; `DisclosureRow.module.css`:30–49,79–116). The SDK supplies accessible activation, chevrons, header colour and optional hover-preview fade. Its body appears immediately; shimmer is an explicit running-operation effect, not a local toggle. | [OutlineModule](../../../packages/learn/src/client/reading/outline.tsx#L79-L139) already uses it for prepared modules, with a persistent chevron, no hover-preview swap, and an independent selected lesson. Keep that contract and [its existing wrap, chevron and focus geometry](../../../packages/learn/src/client/reading/lesson-styles.ts#L258-L299); no height animation, shimmer, delayed focus or state callback. |
| `Button`, `Modal`, `HoverCard`, `StateDot`, `MarqueeText`, `Tooltip` (README:47,60–61,68–71; declarations:7–8,18–19,30–31,45–46,52,68). | Keep native buttons and the [existing source Modal](../../../packages/learn/src/client/reading/step-source.tsx#L274-L295), already using the SDK entry effect. Library [failure already uses a static `StateDot`](../../../packages/learn/src/client/library/list-state.tsx#L141-L155). No existing hover preview or scrolling label needs a new control; no new dialogue, loader, toast, tooltip or marquee just to show motion. |

- **What has no ready SDK component.** The installed public index and [DESIGN Components](../../../DESIGN.md#L296-L350)
  show no course tree/breadcrumb composition (`JsonTree` is a data inspector), generic Popover, course card, Learn pager,
  progress meter or matching full-panel read skeleton. [Panel platform](../map.md#L39-L57) assigns panel composition to Learn.
  Keep the existing semantic surfaces and controls; do not remove a board part for lack of a primitive, and do not create a replacement design system.

#### Board evidence and ownership

The [addressed index and capture paths](../screens.md#L5-L12) identify 66 product boards and four component sheets for this Task. The
2295 images below were opened and visually inspected at their actual addresses, not counted as current originals, runtime motion or contrast evidence.

| Group | 2295 PNGs inspected | What they show and who owns the remaining parts |
| --- | ---: | --- |
| LIB-LIST | 28/28 | Seven per width: My Learning p1/p2, All p1/p2, In Progress p1/p2 and Completed. Search, rail, card actions and numbered pager; the older lower pager is superseded on the [eight approved originals](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#answer). Confirmed completion/values: **11**; Continue, real recent activity/order/place: **12**; formal pass/threshold outcomes: **25**; any view/confirmation transition: **85**. Counts and 100% in the samples are not rules. |
| LIB-ABOUT | 11/12; one blank | Course header and current Description / Program entries; loading/error hold the frame; «В курс входят» and the separate wide summary. The 480 Ready PNG `6355b972-e08b-8059-8008-f104ef885052` has no usable text. Resume: **12**; live progress: **11**; actual module preparation and formal outcome: **18/25**; the Program route and skeleton-to-result effect: **85**. |
| NAV-PROGRAM | 10/10 | Four Program pages plus Program 2.1 / 2.2 outline samples at 300, 480 and 640. Program is a distinct page; outline shows current lesson, pin, module rows and progress. Progress/mark: **11**; persisted visibility/place: **12**; preparation: **18**; whole outline/route effect and progress paint: **85**. Only the local module disclosure is a DSL-84 control. |
| TEXT-STEP | 14/16 | Narrow common header, step markers, lesson counts, material and Next; wide open/hidden outline, material-load error and outline-only error with material retained. Mark and pending/saved/error: **11**; place/drafts: **12**; selection-to-chat quote: **41**; outcome/lesson/outline and visual progress motion: **85**. Prototype links are not controls. |
| C-02/C-05/C-10/C-11 | 4/4 | C-02 paints Button Default/Hover/PressedPointer/FocusKeyboard/Disabled, not the SDK version contract. C-05 contains dialog/hints and generic loading/retry/empty examples, not a mandate for a new popup; unknown mark outcome belongs to **11**, practice feedback to its exercise Tasks, including **21**. C-10 displays both segmented contracts and a practice form example (**23** for the shown fill-in-the-gaps); do not create Theory/Practice/Results destinations. C-11 shows wrap, focus, collapsed and selected examples; the product outline keeps modules and lessons and does not add a generic tree or breadcrumbs. |

- **Resolved differences, not questions.** The [conflict register](../../../docs/business-logic/library-and-navigation.md#L462-L478)
  settles «готовится» → «Не подготовлен», modules/lessons only in the outline (steps in the top strip), and the example title/percentage.
  [DSL-80's preparation](80-polish-course-library.md#preparation) and [the approved pager](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#answer)
  settle the outdated pager and the formally-passed incomplete case for the existing library. The missing full board for the latter is known
  and belongs to the threshold owner, not to DSL-84. No new in-scope design/PRD contradiction is proved by the available images.
- **Retained original handoff, 2026-12-29.** The prior live export timed out; its reconnect required sign-in. This continuation used only the
  shared read-only original handoff, not another live export. Matched the supplied DSL-79 `png-artifacts.tsv` SHA-256
  `4ebe3673dfd5a57157a23831a121033f3d68b93644bb896ec5b5487519ba6811` and reconciled its Viewer entries with `viewer-originals.tsv`.
  For each selected PNG matched exact board ID, width/height, byte count and SHA-256 and checked PNG chunk CRCs. The local receipt is
  `.local/task-runs/dsh-learn-roadmap-84/preparation/originals-addressed.tsv` (SHA-256 `9ab50fc5b6724dfb273e2a79e2c378778df8cdc709d1fb8a58a6d4ad2866996c`).
  This verifies the delivered originals against their manifests, not a new Penpot revision readback.
- **Opened 66/66 product originals and two transferred sheets.** LIB-LIST 28/28, LIB-ABOUT 12/12, NAV-PROGRAM 10/10,
  TEXT-STEP 16/16 and C-02/C-05. They include the now-readable Ready About 480 `6355b972-e08b-8059-8008-f104ef885052`,
  loading About 1440 `bb65c48f-7d07-8089-8008-f30e7f45a928`, and both text-loading 1440 variants
  `bb65c48f-7d07-8089-8008-f30e14cb564a` (outline open) and `bb65c48f-7d07-8089-8008-f30e1f6038e7` (hidden).
  The About heading and navigation and the lesson header/step markers are readable; the latter two references distinguish the outline from the material skeleton.
  The [eight approved DSL-80 revision 2350 originals](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#answer) replace the older
  versions by exact ID. Their `exports.tsv`, `geometry.tsv` and visible numbers/arrows agree: pager after search on Courses and after
  «Прохожу сейчас» on My Learning at 300, 480, 640 and 1440 px, before the first row. No archive unpack or copy.
- **Component sheets.** C-10 `e24280e9-9035-8039-8008-eaad03e5b2df` and C-11 `e24280e9-9035-8039-8008-eaad0591e88d` are not in the
  supplied original-only directories. The already inspected addressed 2295 files (1200×2000 and 1200×2628) are usable here:
  [DSL-81's exact-ID live check](81-polish-about-program.md#L91-L94) reports both PNG digests matched byte for byte, and
  [DSL-82](82-polish-text-lesson-outline.md#L178-L183) independently records C-11 parity. This reuses the established match rather than claiming
  a separate direct check of newly delivered bytes. No new exports of those sheets are needed.
- **Only remaining targeted raster gap:** My Learning page 2 at 300 px, `6694e711-09ae-8097-8008-f1aeeeb5a160`. The retained DSL-79 original
  (300×1789, SHA-256 `304aeca7baedd203beac13eccb55b6f42084fc66a1b925fd8bbb7600b7761166`) has the range and selected button fill,
  but omits pager digits and chevrons. The exact-ID 2295 copy shows `‹ 1 2 ›`, with page 2 current and Next unavailable;
  it supplies the visual detail, not current raster parity. DSL-80 confirmed the actual pager, and DSL-84 does not change pagination.
  Check the existing pager and absence of visual regression at the final relevant product/design step. If an exact text-complete original
  is truly needed then, Dot may retrieve just that board or pager section once through Viewer. No missing design, new product decision,
  repeat of the full export, new approval step or delay to specification.

### Decided by Dot

- Retain the current native controls where the export's role fits. Do not turn navigation into fake tabs or menus, animate query/page replacement,
  use a vendor workaround, or introduce a second effect. Verify the learner-facing behavior through existing mounted Learn tests and the DSL-79
  fixture on the reserved stand when authorized: normal/rapid pointer and keyboard input, state and focus at once, stable shared
  positions and scroll, reduced motion and four widths × base/Claude Style Light/Dark. Use the existing
  [library state seam](../../../tests/client/library/list-states.test.tsx#L293) and [outline seam](../../../tests/client/lesson-frame.test.tsx#L231);
  test the Learn integration, not the vendors in isolation. Static inspection is not the product or design-acceptance gate.
- Disjoint file plan to confirm with Dot before tickets: DSL-84 may verify native control call sites and own focused control coverage. No product file
  is assigned for change on present evidence. If a control-side change proves necessary, reserve only its local props/trigger and test with Dot;
  do not take shared `panel.tsx`, frame/transition CSS or progress presentation from **85**, or progress values, mark, storage, calculation or
  contracts from **11**. Coordinate before touching a shared file such as `outline.tsx`; merge sequentially without replaying another Task's behavior.
- Task **15** is chat only ([no screen groups](15-start-diagnostic.md#L11-L15)), without scores; no design work or provider-consent change belongs
  here. Do not add a consent step for the configured provider to DSL-15 or duplicate DSL-47's correction. No new domain vocabulary or
  hard-to-reverse tradeoff was identified: [Glossary](../../../GLOSSARY.md#language) and ADRs remain unchanged.
- **Decided by Dot, open to the owner — DSL-11 wording only.** For the [unknown-outcome overlay](11-mark-studied-progress.md#L29-L36),
  use neutral localized text: «Результат операции пока неизвестен. Проверьте статус этой же операции без повторной отправки.»
  English: “The outcome is not yet known. Check the status of the same operation without resubmitting.” The
  [unknown-outcome contract](../../../docs/contracts/conventions.md#повтор-и-неизвестный-исход) does not establish that the operation was saved or lost.
  Keep the existing title «Не удалось получить ответ», layout, «Проверить статус» button, Escape and focus return. It is not a read Retry.
  No board edit or approval gate; DSL-11 owns the copy and behavior. DSL-84 changes neither.

### Owner answers

- 2026-12-27 16:44 UTC — [Owner decision](64-accept-reading.md#owner-answers), line 97: use supported native DSH motion in Task 84;
  shared page/content motion is separately Task 85, and neither blocks Task 11. The 2026-12-29 16:28:30 UTC start decision is in the claim below.
- 2026-12-29 UTC — Temporary provider override retained. Ordinary `openai-codex/gpt-6.2-sol` high: claim readback confirmed.
  Complex `openai-codex/gpt-6.2-sol` xhigh: selection explicitly confirmed by the continuation handoff; no separate runtime readback reported here.
  Researcher `openai-codex/gpt-6.1-terra` medium explicitly requested for independent image inventory; reviewer and simple roles not launched.
  No new product decision requested in this turn.

## Comments

- 2026-12-29 — Claim on `task-dsh-learn-roadmap-84` from `2c30c40121aba3d483f36b43e3cb2fb568db666f`.
  The owner explicitly approved the four concurrent starts at 16:28:30 UTC (19:28:30 MSK):
  «Да, запускай все четыре». Disposable stand port: `43186`, reserved for DSL-84 only;
  no stand started. Dependencies 80, 81 and 82 are resolved. `pnpm install --frozen-lockfile` passed.
- 2026-12-29 — Owner's temporary provider override until GAT-1765 is usable; workflow defaults unchanged.
  Ordinary: `openai-codex/gpt-6.2-sol`, `high` (readback confirmed).
  Implementer: `openai-codex/gpt-6.2-sol`, `high`.
  Complex and reviewer: `openai-codex/gpt-6.2-sol`, `xhigh`.
  Researcher: `openai-codex/gpt-6.1-terra`, `medium`.
  Simple: `openai-codex/gpt-6-luna`, `low`.
- 2026-12-29 — Preparation record only on claim `20d763fa`, base `2c30c401`. Local link/range verification found 37 valid targets.
  `pnpm exec vitest run --project node tests/tooling/roadmap.test.ts` initially exited `1` because the tracker treated an SDK
  property as an operation name; plain prose fixed the citation without changing the rule. Focused rerun: 112 passed, exit `0`.
  `git diff --check` passed; split receipts are under `.local/task-runs/dsh-learn-roadmap-84/preparation/`.
  No stand, aggregate, code or design edits; Dot owns the transfer of the exact retained originals before preparation closes.
- 2026-12-29 — Resumed from `28841cc4`. The read-only handoff supplied all 66 addressed product originals, including eight approved pager
  boards and the four previously open About/lesson references. Reused the two component-sheet equivalence receipts; only the narrow My Learning
  page-2 pager raster remains partial. No browser, Penpot, stand, specification, product code or full check in this continuation.
- 2026-12-29 — Dot directly reviewed and accepted preparation at `02060490`. The [specification](../../dsh-learn-roadmap-84/spec.md)
  maps all 30 PRD §11 scenarios and all eight design groups/sheets. It reuses the mounted Client and DSL-79 disposable seams and assigns no
  production change absent an evidenced control gap. Complex `openai-codex/gpt-6.2-sol` xhigh confirmed; no subagents in this step.
  Next: Dot reads the exact committed specification for automatic approval, then plans tickets. No implementation started.
- 2026-12-29 — Dot read and automatically approved the exact specification at `d2787dce`. [G1 ticket plan](../../dsh-learn-roadmap-84/map.md):
  0/2, no blocking edges. Split only asynchronous library/return and local reading/outline control obligations; neither has a planned product
  diff. One later targeted installed check, not two copies of the same suite. Complex `openai-codex/gpt-6.2-sol` xhigh confirmed;
  no subagents, stand, browser or implementation started. Next: Dot approves the published ticket plan before G1 starts.
- 2026-12-29 — Dot approved parallel G1 at `9c808a5c`. [01](../../dsh-learn-roadmap-84/issues/01-verify-library-controls.md#comments) and
  [02](../../dsh-learn-roadmap-84/issues/02-verify-outline-controls.md#comments) ran 8 and 4 existing mounted cases after the documented
  build prerequisite (both first invocations failed during collection; both corrected focused invocations exited 0). No Learn defect
  reproduced at that seam; zero product/test changes. Group Standards and Spec raised only the overlapping ticket-01 evidence-precision
  findings on `18a71718`, both cleared on `c4bf4a45`. Ordinary `openai-codex/gpt-6.2-sol` high selection confirmed. No stand or product pass
  claimed; the group is confirmed only by its one corrected integration aggregate.
- 2026-12-29 — G1 confirmed, 2/2 verification tickets resolved. One corrected integration check on
  `40c98b553cf025305c48b68b77c40a9d9cdc87d6`, base `2c30c40121aba3d483f36b43e3cb2fb568db666f`:
  `VITEST_MAX_WORKERS=2 NO_COLOR=1` with the [shared check lock](../../../docs/agents/task-runs.md#full-local-check) and `pnpm run check`,
  exit 0. Typecheck/type floors, lint, formatting and build passed; 148 Node/Client files, 3,140 passed and 3 skipped,
  branch coverage 100% (9,981/9,981); 9 offline stand-helper files, 146 passed. No running stand or browser check.
  Raw split output and exit: `.local/task-runs/dsh-learn-roadmap-84/g1/aggregate-40c98b55/`. This receipt records the tested head
  without claiming that the follow-up documentation commit ran the aggregate. Whole-Task review follows; the installed witness is separate.
- 2026-12-29 — Whole-Task review clean on `815a0629a0c54fc895488d36c4d74f36677d953d` against fresh `origin/main`
  `2c30c40121aba3d483f36b43e3cb2fb568db666f`: Standards 0 and Spec 0 findings; checklist A–C clean where applicable, code-only items n/a.
  Standards checked 209 local links/ranges; Spec reconciled the exact mounted and aggregate receipts and the pending installed evidence.
  Only five tracker/specification Markdown files changed. No second aggregate, stand, browser or PR. Task stays claimed; next is the
  [single targeted installed-control witness](../../dsh-learn-roadmap-84/map.md#execution-and-evidence-after-approval), not another design export.
- 2026-12-29 — Step 6 **blocked before launch** on clean published `d313583779339eafccc7f355e86c8ec1034582eb`. Dot authorized one
  no-model installed witness on `43186` despite the documentation-only diff. That exact port had no listener and the canonical disposable
  stand did not exist. The [exact `LIST-MY-2` browser case](../../../tests/e2e/russian-design-ready.ts#L279-L357) requires the
  [Russian design batch port guard](../../../scripts/stand/browser-safety.ts#L29-L45). A standalone call to its selector with batch mode and
  `DSH_LEARN_RUSSIAN_DESIGN_PORT=43186` failed with `The Russian design batch port override must be exactly 43180`, exit 1.
  The batch otherwise defaults to `43182`. Retained preflight input, stdout, stderr and exit under
  `.local/task-runs/dsh-learn-roadmap-84/product-d3135837/`. No built/installed archive or runtime candidate in this step; no actual browser
  invocation, interaction, theme/contrast/axe result, new design comparison, reviewer, stand cleanup, PR or merge. Existing data untouched.
  No Learn control defect established. Next: Dot coordinates a supported exact binding on `43186` with the original ownership/loopback
  checks intact and a scoped theme path, then one joint installed witness and independent design review. No guard change, other port,
  substitute smoke test or new export was used.
- 2026-12-29 — Dot authorized the exact test-tool binding. Existing batch now admits `43186` only as a designated override
  ([guard](../../../scripts/stand/browser-safety.ts#L29-L69), [runner](../../../tests/e2e/stand.spec.ts#L337-L385)), at `248e0b56`.
  The selected port drives exact loopback listener/PID, state and launch argument checks; ownership/canonical cwd and private URL origin
  checks remain in place. The former override and default are unchanged. Existing [focused regression](../../../tests/stand/browser-safety.test.ts#L24-L95):
  RED 3 failed / exit 1, GREEN 3 passed / exit 0. Typecheck passed; initial formatting check failed, and scoped format/lint recheck passed.
  Correction-only Standards and Spec reviews: zero findings. No product, dependency, runner framework or legacy guard changes.
  Split receipts: `.local/task-runs/dsh-learn-roadmap-84/product-43186/`. Installed evidence follows separately; no full check repeated.
- 2026-12-29 — One installed attempt on `2d3164762541f67e49fac6e6a4f2e31ab21b315e`. No-model Russian fixture start on
  owned `127.0.0.1:43186` exited 0 (HTTP 401 before sign-in), `dsh-learn-01499ece4466.tgz`, SHA-256
  `01499ece4466f586f3ab38ba59d205d24844a37e2a3cca10a1d178c3cbfc9d39`, 22/22 installed files matched. Unchanged
  browser runner with `russian-design-batch`, exact override and 22 addressed board IDs: exit 1 (2 passed, 1 failed, 3 skipped,
  57.1 s). Ready library and About/program passed their selected phases. Outline/material failed with
  `Image scenario requires a file issued to the exact fixture course`. [The image-specific origin](../../../tests/e2e/russian-design-reading.ts#L46-L54)
  is fixed at `43182`; [the refusal](../../../tests/e2e/russian-design-reading.ts#L282-L292) comes after native decode on `43186`.
  No Learn image/control defect is established and no product patch, second browser run, export, PR or merge was made.
- 2026-12-29 — Independent design reviewer matched all 17 retained exact-width neutral pairs (14 native responses, 3 projected), out of 22
  requested, and found no material in-scope visual control defect in those frames. 6 library, 5 About, 1 Program and 5 text-step captures.
  The installed 300 px My Learning page 2 (`6694e711-09ae-8097-8008-f1aeeeb5a160`) shows real ‹ 1 2 › above the rows, current 2 and
  disabled Next; the board-matching My Learning data was projected. About 300 Retry has separate hover/pressed/focus/pending evidence and
  stable measured shared geometry; About Back 1440 and narrow reading marker focus have partial evidence. Base Light/Dark About and
  Program have scoped numeric/axe evidence, not a full theme or accessibility pass. Rapid competing input, reduced motion, real source dialog
  return and outstanding outline/scroll observations and Claude Style schemes were not established. The design gate remains incomplete.
  Blocked: `cce83b1c-a731-8066-8008-f1042ed7969b`, `6355b972-e08b-8059-8008-f104ef883fe0`, `6355b972-e08b-8059-8008-f104ef884da9`,
  `6355b972-e08b-8059-8008-f1051e8c06a6`, `56dfeee2-bda7-806c-8008-f105dc772764`.
- 2026-12-29 — Native `stand stop` exited 1: launcher stopped; home ownership could not be verified and state was preserved. Native
  status exited 0 but reported cleanup not verified; `43186` independently free. No reset, force or action on another stand.
  Separate start/browser/stop/status receipts, checksums and `capture-inventory.tsv` with exact original/candidate pairs are retained under
  `.local/task-runs/dsh-learn-roadmap-84/product-43186/`; local frames remain in the owned stand evidence directory. Next: Dot coordinates
  the remaining image-specific binding without weakening course/file ownership and the outstanding installed witnesses; do not reuse the
  retained home, repeat the completed captures, or open a PR on this partial result.
- 2026-12-29 — Dot authorized the image-origin continuation. At `9187f638`, both [existing image guards](../../../tests/e2e/russian-design-reading.ts#L171-L214)
  use the validated batch selector, as does the [existing unary reader](../../../tests/e2e/russian-reading-route.ts#L51-L58). Course prefix,
  file UUID, exact request identity and unmodified program assertions remain in place. The remaining literal `43182` browser checks belong
  to the separate Product 2 scenarios, not to this batch. [Focused regression](../../../tests/stand/browser-safety.test.ts#L97-L125): RED
  1 failed, returning the previous port; GREEN 4 passed, 20 filtered out. Initial format failed; its correction, scoped lint and TypeScript
  passed. Correction-only Standards and Spec reviews raised no findings. No product or dependency change.
- 2026-12-29 — A native read-only observation of the original retained home found zero exact matches but incomplete process visibility.
  Left it intact and started a clean detached DSL-84 worktree on the same exclusive `43186`, using the standard no-model fixture.
  Candidate `9187f6388cef072b49b5ee119fe58b2de595b95b`: frozen install and start exit 0, HTTP 401 before sign-in, same
  `dsh-learn-01499ece4466.tgz` SHA-256 `01499ece4466f586f3ab38ba59d205d24844a37e2a3cca10a1d178c3cbfc9d39`, 22/22 files matched.
  Once in the existing batch, selected the five previously blocked IDs and excluded the prior 17. Exit 0: outline/material passed, five
  unselected phases skipped. Captured all five (four native, one controlled refusal), no repeat of the 17 or the 300 px My Learning pager.
  The selected phase did not repeat the ready-material image Retry path; the corrected address has focused off-line evidence.
  Split receipts and exact five paths/widths/hashes: `.local/task-runs/dsh-learn-roadmap-84/product-image-43186/`.
- 2026-12-29 — The new owned launcher's native stop exited 1, same home-ownership refusal; native status reported cleanup unverified,
  and `43186` was independently free. Both homes and evidence remain preserved. No reset, force, other port, design export or PR.
- 2026-12-29 — A fresh design reviewer compared the five new exact neutral pairs and nine 640 Base Light input frames only. No material
  DSL-84 control regression: the outline preserves 2.1 at 300/480/640 and 2.2 at 480, with readable module wrapping and selected markers.
  The controlled 1440 outline-only refusal leaves material and Next available; native Retry acknowledged one outline read, no step read,
  and restored selection. Module/lesson/current-lesson hover, press and keyboard focus were distinct, with stable measured row geometry
  and passing scoped contrast (text ≥4.5:1, focus/triangle ≥3:1); pointer fold and keyboard Space reopen preserved selection.
  Total exact addressed pairs: 22/22 across two attempts, linked by the two capture inventories; no full design gate. Native source-dialog
  focus return, rapid competing actions/resize during loading, reduced motion, and the complete theme/accessibility matrix remain unrun
  by the scoped existing batch. Next: Dot targets only those remaining interactive witnesses, not another round of board captures.
- 2026-12-29 — The [existing guarded Playwright batch](../../../tests/e2e/stand.spec.ts#L2761-L2879) ran one board-free control witness on
  `219ba47a647d1a301027fc016b427722b5fceaa3`. Fresh detached disposable worktree on exact `43186`, no model or previous home reuse.
  The ordinary unqualified sample supplies the real pinned source. Native theme-only provisioning used the approved pinned public Claude Style
  `0.24.0` archive, no install scripts, only the new profile. Byte checks: Learn 22/22, same archive SHA-256
  `01499ece4466f586f3ab38ba59d205d24844a37e2a3cca10a1d178c3cbfc9d39`; Claude Style 130/130, SHA-256
  `e98ec4a9baf98aba7a8682a30cbc477a5b90551c799bf71db82678baa576f16e`. Isolated start exit 0, loopback HTTP 401 before sign-in.
  Focused formatter/lint/TypeScript checks and read-only scenario review completed. No product change, new test framework or aggregate.
- 2026-12-29 — All four 640 px source-dialog/control steps completed, native theme restored after checks. Named trigger and modal close
  received focus as expected; Escape in Light and Close in Dark restored focus to the exact opener. The selected Next request was held at the
  authenticated read boundary: with `prefers-reduced-motion` the pending skeleton did not animate, the newer return/reopen won, and the
  first-step marker, focus and measured shared geometry stayed unchanged after browser settlement. Do not claim that a cancelled old reply
  was delivered. Focused reading-control contrast checks passed, and Base Light/Dark and Claude Dark source-modal axe had no findings.
  In Claude Light axe found one `color-contrast` violation for the **saved file download** link: foreground `#bf6446` on white, **4.09:1**
  against **4.5:1**, no undecided findings. Browser exit 1, one failed and one skipped, zero recorded page and console errors, zero board
  captures. The 22 earlier reviewed pairs, pager, outline and Retry evidence were not repeated. The product gate is **not clean**.
- 2026-12-29 — The link is [ordinary Learn source markup](../../../packages/learn/src/client/reading/step-source.tsx#L80-L101) styled with
  the [primary label role](../../../packages/learn/src/client/reading/lesson-styles.ts#L200-L206). The effective failing ink matches Claude
  Light's public `--dsw-alias-link` value in the verified archive; this establishes a scoped theme/cascade finding, not the complete winning
  cascade or a focus/motion defect. Dot hands the exact source-dialog link case to [DSL-86's existing theme-role work](86-panel-theme-acceptance.md#scope)
  for ownership diagnosis. Fresh evidence review independently confirmed the exact failed node, the successful focus/geometry assertions,
  zero new captures, and the attribution limit. No product patch, vendor override, exemption, repeat, new design export or PR here.
- 2026-12-29 — Native stop exited 1 after the launcher stopped; native status reported cleanup unverified with state preserved. Port `43186`
  is free. This third disposable home remains retained alongside the other two; no reset, deletion, reuse or other stand operation. The exact
  candidate, command outputs, exit statuses, contrast failure and receipt digests are retained under
  `.local/task-runs/dsh-learn-roadmap-84/product-controls-43186/` and its own Playwright evidence directory.

## Outcome

- 2026-12-29 19:00:37 UTC (22:00:37 MSK) — Owner: «Да, принять и перенести». Accepted the scoped existing native controls on the evidence
  recorded at `4a48bcc7597461d54aace973de02be59f6bf1b8c`: 22/22 addressed design pairs, installed pager and outline/Retry, and the scoped
  focus, reduced-motion and competing-input checks. No change to learner-facing code. To see the existing response, open a prepared lesson,
  fold and reopen a module, then open a source and close the dialog to return focus to its source chip.
- The separate pre-existing **Claude Style 0.24.0 Light** saved-source download link finding, **4.09:1 against 4.5:1**, was transferred
  by the maintenance run to [DSL-86 / #144](https://github.com/swimmwatch/dsh-learn/issues/144#issuecomment-8196627895); verified that
  the comment names the exact finding and receipt. The recorded browser exit remains 1 for that finding; the owner accepted this specific disposition, not a clean theme result or a
  wider acceptance waiver. No theme workaround, repeated capture, or modification to DSL-86 by DSL-84.
- [PR #184](https://github.com/swimmwatch/dsh-learn/pull/184) merged 2026-12-29 19:02:19 UTC. Fetched and merged `origin/main`
  `062eef7b59015df4dcbaf0259d1b55f12d3729b4` without conflict or history rewrite. The base update affected documents only; plugin,
  tooling/test inputs and installed evidence were unchanged. Do not merge DSL-84 without Dot's approval and fresh CI. The three disposable
  homes and their evidence remain retained; the stop refusal and unverified cleanup are unchanged.
- [PR #186](https://github.com/swimmwatch/dsh-learn/pull/186) is in review on that base. The updated roadmap check passed; the earlier
  mounted 8+4 cases and G1 aggregate passed at their recorded heads, and the final G1 whole-Task Standards and Spec reviews were clean.
  The later exact browser-binding corrections received focused passing checks and clean reviews. The subsequent board-free evidence used the
  existing runner; it did not alter packaged code. Local integration and hosted receipts for the resolved head are tracked separately;
  the owner acceptance above is limited to the recorded contrast disposition. No merge or deployment was performed.
- The first exact resolved candidate `970e7bedaa03aba555354d1ad1e2066664a0dd19` failed its mandatory local aggregate at ESLint (exit 1):
  Promise callback naming, a void callback shorthand, missing appearance JSDoc, and phase callback complexity. GitHub Linux failed
  on the same candidate; package and commits passed, macOS and Windows were still pending when the fail-fast watch stopped.
  The correction is confined to the existing test runner: callback form, documentation and choosing the same phase handler outside the
  callback. The first focused lint correction also failed; the targeted correction recheck and TypeScript passed. Rerun the mandatory
  aggregate and hosted checks on the corrected head; do not relabel the first run or recapture the installed projection and design pairs.
