# 79: Stabilize the panel frame and loading

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 64, 71

**Issue:** #137

**Status:** claimed

**Sources:** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа); [library loading](../../../docs/business-logic/library-and-navigation.md#13-состояния-и-переходы), [About loading](../../../docs/business-logic/library-and-navigation.md#23-состояния-и-переходы), [navigation and loading](../../../docs/business-logic/library-and-navigation.md#34-состояния-и-переходы); [reading contracts](../../../docs/contracts/reading.md#панель-библиотека-и-курс); [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance](../../../docs/agents/design-acceptance.md)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, TEXT-STEP, C-01, C-02, C-05

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-LOAD, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, TEXT-STEP, C-01, C-02, C-05; rules LIB, ABOUT, NAV, STEP

**Tickets:** about 4.

## Context

The owner reported: «При любом переключении и переходе по ссылкам у нас дергаются экраны, дергается верстка» ([#100, C03](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122540964)); «Вот эти линии, они должны были быть более плавными» ([C04](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122875445)); «Нужно, чтобы весь UI загружался с помощью скелетон-лоудера и эффекта шиммера» ([C09](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121100)). The [transition notes C06](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120186), [response and Russian content C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874), [loader details C12](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123167004) and [full review C13](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123683581) separate source hypotheses from interaction evidence. The archived [library](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/library-all-1440.png), [About](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/about-1440.png) and [program](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/program-1440.png) pairs show different static layouts, not jumps, scrollbar effects, pressed behavior or the input that produced a focus ring.

## Goal

The learner can move between reading screens and retry reads without losing orientation or seeing shared parts of the panel jump or flash.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — shared fixture, before panel code.** Create one reproducible Russian fixture for the disposable stand, using the current live Penpot boards. Match course, module, lesson and step titles and full descriptions, counts and displayed states; include enough courses for page 2 and a short last page, synthetic activity, zero and populated progress and prepared/unprepared material. Include a text lesson with enough steps to exercise the board layout, short and long code, a harmless image, and content through «Следующий шаг». Make the same fixture available to Tasks 80–82; compare with the boards, not a different course in English. Use existing fixture seams, not product defaults or the acceptance stand's saved data.
- **Ticket 2 — shared frame and navigation (T3, T6, T8).** Use one shared geometry for menu and content edges, including at 1440 px, for library, About and program. Manage scroll by destination: entering a new page starts at its intended position; returning restores the originating list or lesson row where it still exists. Keep focus meaningful without dragging scroll; only correct a pointer-induced focus ring if reproduced. Check scrollbars that reserve space and those that overlay; fix sideways movement if reproduced.
- **Ticket 3 — reading regions and pending states (T1, T4, T5).** Keep common regions in place and reserve space for status rather than inserting a notice above the lesson. Keep displayed material for a reread of the same open step or an error confined to its outline (STEP-20, NAV-31). A request for a new step or course, including Next or retry of that target, puts a skeleton in the material region while pending and shows the requested step's error on failure (NAV-30). Never put the old material under the new header or act against the old step; marking and quoting are unavailable in step pending/error states (STEP-19). About reserves its summary and uses row data immediately where available. There is no exported universal skeleton in the target SDK: use its `--dsw-alias-bg-skeleton` role in Light and Dark with one Learn component and distinct library, About, program and text-step shapes. `DetailDocument` pulse and `TextShimmer` are native reference patterns, not components to install for this screen; the owner prefers shimmer. Fast responses do not flash; a long request has one softly animated placeholder in the area that is actually waiting, without motion under `prefers-reduced-motion` or an added framework.
- **Ticket 4 — theme roles and control response (T5, T10).** Reuse DSH semantic roles for distinct surfaces, muted solid progress tracks with fill over them, and soft button/card borders. Check the common assignments early in base and the available Claude Style on the isolated standard stand in Light and Dark; do not install a theme if the needed approval is absent. Verify actual control states, including press versus hover; address gaps in Learn only, without overriding the SDK globally. Keep any motion short, consistent and interruptible. The screen Tasks apply these shared parts without a second frame or loader; the all-screen theme acceptance belongs to Task 86.

## Business logic

**Actors:** The learner switches routes or retries a read with the mouse or keyboard. The chat and profile's courses stay independent.

| Rules | What this Task does |
| --- | --- |
| NAV-27–NAV-28, NAV-42 | Fit the available panel width and keep selection, input, focus and outline preference on resize. |
| NAV-46 | Leave local toggles immediate and show at most one waiting indicator per request; do not stack a loading line and skeleton for the same read. |
| LIB-24, ABOUT-03 | Keep known parts in place and restore the previous library view, query, page and usable row position on return. |
| NAV-30–NAV-31 | A failed transition shows the requested step's error; retry reads the same target. An outline read error alone does not hide the already loaded material of the open step. |
| STEP-19–STEP-20 | A new target uses the material skeleton while pending and cannot mark or quote while pending or in error. A reread of the same shown step keeps its material and offers a newer version rather than replacing it during reading. |
| LIB-04–LIB-05, NAV-37 | A route transition does not switch chat; changing chat does not replace the open course or step. |

Short pending → success without placeholder; long pending → screen-shaped placeholder in the reserved region; error → the same region with retry. An older response after Back or a subsequent navigation must not reopen an obsolete target. Use [the existing states](../../../docs/business-logic/library-and-navigation.md#34-состояния-и-переходы); no new Stepik differences.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseListPage](../../../docs/contracts/entities/course.md#courselistpage), [CourseView](../../../docs/contracts/entities/course.md#courseview) | The opening row's `title`, `shortDescription`, `counts`, `metrics` and the confirmed description | Existing reads; keep known values until the current response. |
| [ProgramView](../../../docs/contracts/entities/course.md#programview), [StepView](../../../docs/contracts/entities/course.md#stepview) | Course, selected lesson/step and already shown material | Existing reads; no new stored record. |
| Frame state | Origin, scroll anchor, visible pending region and focus target | Derived client state; no persisted route or focus schema. |
| Representative fixture | Board-matching Russian text, progress, activity and page-2 rows | Synthetic test data only. |

## Contract

No owned operation, payload, stream or durable write is added.

- [`listCourses`](../../../docs/contracts/reading.md#listcourses) and [`getCourse`](../../../docs/contracts/reading.md#getcourse): use already returned row facts when About opens from the library, then show the current description when available. The [About states](../../../docs/contracts/reading.md#состояния-страницы-о-курсе) do not imply a separate description request.
- [`getProgram`](../../../docs/contracts/reading.md#getprogram), [`getStep`](../../../docs/contracts/reading.md#getstep) and [`watchChanges`](../../../docs/contracts/reading.md#watchchanges): keep displayed material on an outline reread/error or a reread of the same open step; if the same step has new content, follow [the existing version rule](../../../docs/contracts/reading.md#открытый-шаг-после-изменения-курса). Loading a different target is a separate material state, not a reread of the displayed one. Error and retry stay in the target's region. This changes neither events nor when navigation counts as study.

## Dependencies

- [64: Accept milestone 1: open and read a course](64-accept-reading.md) must close before this Task starts; its confirmed corrections and review evidence are the input.
- [71: Refactor the project after milestone 1](71-refactor-milestone-1.md) provides the accepted refactored starting point for the second milestone.
- Tasks [80](80-polish-course-library.md), [81](81-polish-about-program.md) and [82](82-polish-text-lesson-outline.md) consume the frame, fixture and shared roles. [83](83-better-sidebar-tab-icon.md) does not depend on them.

## Acceptance Criteria

- [ ] Before panel changes, the disposable fixture reproduces the Russian titles, full descriptions, populated and zero progress, prepared and unprepared content and a real second page from the board scenarios. Tasks 80–82 can use it without editing learner data.
- [ ] Through library → About → program → lesson, back to a scrolled origin, Next, retry, a change event and a course switch, position measurements show no unintended movement of common parts; at 1440 px the library, About and program use the same wide edge (T1, T3, T6, T8).
- [ ] Opening About under delay keeps its known summary and the place for missing content; in the four screen shapes a quick reply does not flash, a long reply has one distinguishable skeleton using the native role in Light and Dark with soft shimmer, and error/retry does not reflow the frame (LIB-24, NAV-46; T1, T4, T5).
- [ ] A same-step reread or outline-only failure keeps the shown material. Delayed navigation to a new step or course shows a skeleton in the material region, and a failed transition shows the requested target's error and retries that target. Neither state shows old material, enables a mark or quote, or moves common regions (STEP-19–STEP-20, NAV-30–NAV-31).
- [ ] DSH-themed surfaces and solid progress tracks remain discernible. Pointer, keyboard, selected, disabled and pressed states keep geometry; meaningful keyboard focus is visible without a mouse-only focus ring; reduced motion is static (T5, T10).

## Testing

Use component tests and delayed, reordered and failed reads on the [disposable stand](../../../docs/TEST-STAND.md). Playwright records header, rail, content edge and scroll before, during and after; use fast double actions, Back while pending, resize and actual keyboard/pointer interactions. Record short video or frames for perceptual cases; do not treat predicted pixel shifts or screenshots alone as runtime proof. Pair base Light at 300, 480, 640 and 1440 px; exercise base Dark and `dsh-claude-style` Light/Dark. Keep the indexed composition, hierarchy, details and states in the DSH look. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Complete [design acceptance](../../../docs/agents/design-acceptance.md), with focus and hover captured separately and no axe-core violations.

## Out of Scope

No screen-specific library search, paging or card changes (80), About/program or lesson/outline composition changes (81/82), glyph (83), new content types, learner data changes, or Penpot edits. This Task does not implement marks, continuation or exercise behavior.

## Preparation

### Facts from the project

- The [accepted corrections](64-accept-reading.md#owner-answers) and [C03/C04/C06/C09/C11/C12/C13 mapping](../../dsh-learn-roadmap-64/acceptance-sort.md#L29-L45) separate the owner's observations from proposed causes. The three pinned 1440 images above were opened: the old library has a different start edge and outlined empty tracks; About and program start at different edges and show a sparse, different course. A ring is visible in the old About/program pictures, but the input modality is not. These images do not prove a jump, scrollbar effect, press state or mouse-focus bug.
- [PRD §8.1](../../dsh-learn/prd.md#L242-L251) and [technical design §4.1](../../dsh-learn/technical-design.md#L127-L142) keep the selected reading route separate from the DSH chat. [The panel platform](../map.md#L37-L55) uses Better Sidebar 0.36.0 and DSH 0.3.0-rc.4. Copies share window route and one stream, not local focus/scroll. [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L11-L15) makes the stream a read invalidation, not another stored projection. No change to public RPC, storage, last-place writes or progress accounting is needed. The [glossary](../../../GLOSSARY.md#L15-L21) already distinguishes the program page, the outline and the step markers; a new version of [a step](../../../GLOSSARY.md#L75-L89) is not a new step. No Glossary or ADR edit is warranted.
- [Library states](../../../docs/business-logic/library-and-navigation.md#L79-L98) keep the confirmed list during a reread; only first load with a long wait uses the list skeleton. The current request owns its response and retry; old responses must not replace it. [About](../../../docs/contracts/reading.md#L306-L319) uses the opening row's `title`, `shortDescription`, `counts` and `metrics` or the already confirmed course view. Reserve the summary position and load unknown content in place. `getCourse` reads one record, not a second description endpoint. `ABOUT-03` and Task 79 require returning to the former view, query, page and usable row.
- [Navigation](../../../docs/business-logic/library-and-navigation.md#L271-L326), [step states](../../../docs/business-logic/lesson-steps.md#L48-L65) and [reading](../../../docs/contracts/reading.md#L599-L633) distinguish three cases: outline-only failure leaves the shown material and retries the outline; rereading the same shown step keeps its material and offers any new edition; a different step/course (including Next and a retry of the new target) reserves its material region, shows a skeleton only after a long wait, and shows that target's error on failure. Never draw the old material under the new header or expose mark/quote against a pending or failed target. Back or a later navigation invalidates the older response. Local toggles do not wait; one request has at most one waiting indicator. [Program](../../../docs/contracts/reading.md#L388-L428) keeps confirmed data on reread and does not replace the open step; [`watchChanges`](../../../docs/contracts/reading.md#L19-L45) keeps the existing scope.
- The base already distinguishes target loading and same-step rereading in [the window](../../../packages/learn/src/client/library/window.ts#L504-L519) and [step read](../../../packages/learn/src/client/reading/step-read.ts#L23-L85); [material](../../../packages/learn/src/client/reading/step-material.tsx#L249-L278) mounts neither ready content nor its actions for target loading/error. The known gaps read in [the panel](../../../packages/learn/src/client/panel.tsx#L45-L66) are route-dependent styles and About's row summary only in the error path. Its [focus and scroll code](../../../packages/learn/src/client/panel.tsx#L117-L163) restores library scroll after About and focuses the opener without scrolling, but not a general return anchor; it also calls plain heading focus. Its [pending presentation](../../../packages/learn/src/client/panel.tsx#L177-L222) reuses the list skeleton in material/program or inserts a status line. These are source findings, not reproduced runtime faults. Do not change the pager or search behavior here; Task 80 composes with the shared region.
- Start with one reproducible Russian fixture, before panel code. Use the existing [disposable opt-in](../../../scripts/stand/sample-course.ts#L18-L31) and [owned fixture seeding](../../../tests/fixtures/sample-course/reading-fixture.ts#L413-L477), not product defaults or existing learner data. The current seed has four steps and no full description. Live boards show «Python: от основ к практике», a complete Russian description through «Темы курса», six modules (four prepared), 18 prepared lessons and 108 steps, 60/100 threshold, 16% material and 18 points; lesson 2.1 has six step markers and a long text with two code blocks through «Следующий шаг». Library boards show 12 named courses across two All pages, completed/in-progress/zero and nonzero tracks. Use real synthetic rows, activity and progress through the product's reads, including a short last page and a harmless image; 80–82 reuse the same data. The [list contract](../../../docs/contracts/reading.md#L108-L156) governs page size, totals and order; example board pagination is not a product default.
- [Design package](../../design-remaining-2084/coding-agent-current/README.md#L7-L13), [colour delta](../../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#L20-L32) and [DESIGN.md](../../../DESIGN.md#L296-L350) distinguish source roles, typography and specimen variants. The live C-01 sheet shows a transparent ghost without a border; C-02 separates keyboard focus from hover and press across four variants and two sizes, without making the illustrated outline a runtime contract; C-05 depicts separate empty, loading and retry states, not one overlay for every read. [Responsive rules](../../../DESIGN.md#L375-L383) use available panel width, not viewport width or fixed design-derived breakpoints. [Design acceptance](../../../docs/agents/design-acceptance.md#L9-L31) keeps surface kind, hierarchy, details and states; theme tones win over literal colours. Contrast for meaningful states, tracks, input and focus; soft borders for labelled actions and cards.
- The installed `@deepseek-ai/dsh-client-ui-primitives` 0.3.0-rc.4 public `lib/types/client/index.d.ts:7–71,106–125` exposes the buttons, input, menus/tabs, disclosure rows, state dots, modal, tooltip, toast, Markdown and code primitives. It does not expose a screen skeleton, complete progress track, course card, course tree or Learn page frame. Use Learn's shared composition and `--dsw-alias-bg-skeleton` for four contextual shapes, not a new library or copied vendor UI. `TextShimmer` and `DetailDocument` are references, not this skeleton. Reuse primitives where they fit; make the solid muted track and distinct rail/summary/status regions from native semantic roles. Use base and available Claude Style in Light/Dark on the disposable stand, without theme-specific overrides or unapproved installation.
- The live Penpot page index confirmed all 98 group board names (300/480/640/1440: 24/24/24/26) and three component sheets against [the screen map](../screens.md#L20-L57). The actual PNG exports viewed during preparation, keyed by source board ID, were:

  | Group | Boards visually inspected |
  | --- | --- |
  | LIB-LIST | All 300 `cce83b1c-a731-8066-8008-f1042ed81bf4`; All 1440 `f8154918-27cf-80ee-8008-f1980f3efdee`, page 2 `53b4c305-be1e-8076-8008-f1b359addf02`; InProgress 1440 page 2 `53b4c305-be1e-8076-8008-f1b342e4be99` |
  | LIB-LOAD | My learning 1440 `bb65c48f-7d07-8089-8008-f30e0abfd841` |
  | LIB-ABOUT | Ready 640 `6355b972-e08b-8059-8008-f1051e8c6755`; ready, pending and error 1440 `f8154918-27cf-80ee-8008-f1980f3efcbe`, `bb65c48f-7d07-8089-8008-f30e7f45a928`, `f8154918-27cf-80ee-8008-f1980f3efd14` |
  | NAV-PROGRAM | Ready 1440 `56dfeee2-bda7-806c-8008-f105dc774f0a` |
  | NAV-LOAD | 640 `f66d7d1d-7e5f-802a-8008-f30af4742a3a`; 1440 `bb65c48f-7d07-8089-8008-f30e2987e6ec` |
  | TEXT-STEP | Ready 480 `6355b972-e08b-8059-8008-f104ef87953d`; ready, pending, hidden-outline pending, outline-only error and target error at 1440 `56dfeee2-bda7-806c-8008-f105dc76d4eb`, `bb65c48f-7d07-8089-8008-f30e14cb564a`, `bb65c48f-7d07-8089-8008-f30e1f6038e7`, `56dfeee2-bda7-806c-8008-f105dc772764`, `56dfeee2-bda7-806c-8008-f105dc7727fd` |
  | C-01 / C-02 / C-05 | `585ce1b5-f426-8075-8008-ea6578962a9c`, `e24280e9-9035-8039-8008-ea7c612156f9`, `e24280e9-9035-8039-8008-eaad05365601` |

- These are 18/98 product PNGs and 3/3 sheets, not a full visual pass. The three pinned historical pairs are in the ignored `acceptance-1/` evidence directory for this Task. The live PNG previews did not come with a copyable file path. No local original live PNG artifact was delivered; the earlier `EACCES` write was not retried. No archive has a verified current revision for these remaining boards, so no archival or generated image was substituted.
- The ignored `.local/task-runs/dsh-learn-roadmap-79/design/board-index.tsv` records the exact group, width, board ID, name and previous visual coverage for 98 unique boards. The 80 unchecked rows matched the live index: 23 at 300, 23 at 480, 22 at 640 and 12 at 1440. None of those 80 has a PNG export preset, so the built-in selection batch cannot be used without editing the design.
- The four independent native PNG reads stopped at the first export with `REQUEST_TIMEOUT`, across 300 `cce83b1c-a731-8066-8008-f1042ed81b2c`, 480 `f66d7d1d-7e5f-802a-8008-f30a2e9ecafc`, 640 `f66d7d1d-7e5f-802a-8008-f30ae83bb01b` and 1440 `bb65c48f-7d07-8089-8008-f30e74737b69`. After the parallel reads ended, one previously unattempted 300 text-step pending board (`f66d7d1d-7e5f-802a-8008-f30928bc066f`) failed on the same native route with HTTP 500, `ResourceRequest timed out`. No new images were inspected and the already inspected boards were not repeated. The editor was released without changes. Dot must review the gap; resume the remaining visual reads and PNG handoff once export is available, or record a narrower approved preparation scope before specification.
- Later board parts: [80](80-polish-course-library.md#L29-L36) owns placement/approval of the pager, live search and card/activity composition; [81](81-polish-about-program.md#L29-L34) owns About summary and tabs, wide rail details, program tiles and section rhythm; [82](82-polish-text-lesson-outline.md#L29-L35) owns strip/marker/outline composition, the reading column and image reservation. The available controls do not make those compositions native components. [83](83-better-sidebar-tab-icon.md) owns the sidebar tab glyph; [84](84-native-panel-motion.md) and [85](85-panel-transitions.md) own other native/control and page/content transitions; [86](86-panel-theme-acceptance.md) owns all-screen theme acceptance. Marks (11), continuation (12), media (10), exercises and points (21), and quote behavior (41) are not brought forward. Prototype-only links and approved exclusions are not implemented.

### Decided by Dot

- Keep already approved rules where the board is older: the About loading board omits the known summary, but the reading contract preserves it; the program loading board and ready program have different wide insets, but Task 79 requires one shared edge. Use board shapes for composition, not uncorrected pending geometry. Preserve the existing new-edition offer ([material](../../../packages/learn/src/client/reading/step-material.tsx#L192-L215)); there is no separate newer-version board and no new surface to decide for this Task.
- Use one canonical course title across routes, «Python: от основ к практике»; «Практический Python» is the acknowledged example inconsistency. Call untouched modules «не подготовлен», not «готовится». Use the current paging contract to derive ranges rather than copying the different board sample limits. These are applications of [the resolved source differences](../../../docs/business-logic/library-and-navigation.md#L460-L478), not new product decisions. Do not start the approved eight-board pager edit in Task 79.
- Check only Learn: delayed/reordered/failed own reads and route state, reservation of the shared regions and actual keyboard/pointer behavior through our controls. Keep the 300/480/640/1440 base Light comparisons, base Dark and available Claude Style checks, and the fresh design-to-code reviewer at the end. Use positions and scroll through the transitions plus frames for perceptual cases; do not turn the older images into runtime evidence, retest the vendor, or split a cohesive file to satisfy a soft size guide.

### Owner answers

- 2026-12-27 UTC — [Task 64](64-accept-reading.md#L89-L99) records approval of the corrections, one shared Russian fixture from the current boards before panel code, later ownership of pager edits and motion, and separate all-screen Claude Style acceptance. The later waiver concerned closure of Task 64 only.
- 2026-12-27 UTC — The owner confirmed this Task's C03/C04/C06/C09/C11/C12/C13 inputs, exact pending distinction, native Light/Dark and Claude Style scope, no real learner data or Penpot edits and a fresh reviewer at the end. No additional material owner decision was found in the inspected scope; the incomplete export is a technical evidence issue.

## Comments

- 2026-12-27 — Claimed on `task-dsh-learn-roadmap-79` from `bb0b42191fd10191d8ac6c5db49563fc12194e18`.
  Reserved disposable stand port `43182`. Ordinary: `openai-codex/gpt-6.2-sol`, `high`
  (confirmed in the supplied readback). No subagents started.
- 2026-12-27 — Recorded preparation; live-board export and local evidence handoff remain open.
  Researcher: `openai-codex/gpt-6.1-terra`, `medium` (requested). No code, tests or stand changes.
- 2026-12-27 — Dot approved the settled preparation decisions, not the image handoff. Recorded the exact
  remaining index and native exporter timeout. Preparation remains open; no specification was started.
