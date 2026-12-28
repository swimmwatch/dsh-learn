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
- The four independent native PNG reads stopped at the first export with `REQUEST_TIMEOUT`, across 300 `cce83b1c-a731-8066-8008-f1042ed81b2c`, 480 `f66d7d1d-7e5f-802a-8008-f30a2e9ecafc`, 640 `f66d7d1d-7e5f-802a-8008-f30ae83bb01b` and 1440 `bb65c48f-7d07-8089-8008-f30e74737b69`. After the parallel reads ended, one previously unattempted 300 text-step pending board (`f66d7d1d-7e5f-802a-8008-f30928bc066f`) failed on the same native route with HTTP 500, `ResourceRequest timed out`. No new images were inspected and the already inspected boards were not repeated. The editor was released without changes. Full visual preparation and PNG handoff remain required before specification.
- Export diagnosis: the isolated single-board request returned a structured response from the server with no `filePath`, so the prior filesystem `EACCES` and a client transport timeout alone do not account for it. In [upstream Penpot](https://github.com/penpot/penpot/blob/develop/exporter/src/app/browser.cljs), the exact [pool error](https://github.com/coopernurse/node-pool/blob/master/lib/ResourceRequest.js) is propagated when acquiring the renderer's Chromium, before the per-board render callback. This is the best-supported failure point; the deployed version and why no browser was handed out are not verified. The connector was stopped after, not during, the observed single failure. A later local resource snapshot showed no cgroup OOM or CPU throttling, but cannot rule out renderer resource contention in the failure window.
- No service or permission correction was made. Dot needs the deployed exporter version and sanitized exporter pool/Chromium create, validate, acquire and render-start events plus exporter cgroup OOM/CPU/restart data for 2026-12-27 23:06–23:13 UTC. This separates exhausted or held slots from slow/failed starts; frontend/backend fetch logs are useful if a browser was acquired and render started. After recovery, export one previously unviewed board normally, then continue one at a time without `filePath` and copy the original named by the response into this Task's evidence directory. If no accessible file is named, the PNG handoff remains blocked even if the image is visible. No new export was attempted during diagnosis.
- Client-only PNG is not usable as evidence on the available facts. The [Penpot 2.19.1 tag](https://github.com/penpot/penpot/blob/2.19.1/frontend/src/app/main/data/exports/assets.cljs#L273-L334) shows a conditional client route: `render-wasm/v1` is already active and `wasm.api/export-target` returns `:client` for PNG. This is not a readback of the deployed version, an active authorized editor connection, or the effective PNG target of this file. The editor was last released; no comparable original live PNG is available in the Task evidence directory. Previews and the historical pairs are not a baseline for scale, dimensions, theme and font comparison, and SVG/PDF cannot replace PNG. Stopped before export; no editor, settings, account or service changes. Coverage and the owner gate are unchanged.
- For future authorized server diagnosis, the [2.19.1 exporter source](https://github.com/penpot/penpot/blob/2.19.1/exporter/src/app/browser.cljs#L118-L199) shows `acquireTimeoutMillis: 10000`, browser factory `create`/`destroy`/`validate` and `exec:handle:start` after a browser is acquired and its context opens. Use these as candidate sanitized log markers for the failure window, not as evidence of the deployed tag or configuration.
- The approved infrastructure baseline documents the provisioned guest SSH account and public-key access, not an available console login. Using the existing pinned Proxmox SSH route, verified the Penpot target and attached to its standard serial console once. The guest displayed `login:`; no guest credentials were used, and the console detached normally (exit 0). The previous direct guest SSH refusal was not retried. No alternate authorized guest shell was identified in the approved configuration or configured access variables. The hypervisor reported a running VM, 4 vCPUs, memory 10,644,742,144 of 10,737,418,240 bytes and VM uptime 348,036 s. These were VM counters at console readback, not guest available memory or historical exporter CPU/OOM/restart evidence. This route did not read the deployed exporter version or its pool state.
- Independent guest evidence supplied by an authorized operator: the deployed exporter is **2.19.5**; container restart count was `0` and `OOMKilled=false`. The matching [release source](https://github.com/penpot/penpot/blob/2.19.5/exporter/src/app/browser.cljs) has a 10 s acquire deadline and a default pool maximum of 5; the effective pool limit was not read back. On 2026-12-27 UTC, B22–B25 reported `handle:start` at 23:11:08–09. The timeout at 23:11:50 produced four matching log rows, not necessarily four requests. B24, B23 and B25 ended at 23:11:54.627, 23:11:56.708 and 23:11:57.729 respectively, so at least those three were still busy at the timeout. No end was seen for B22; it was destroyed at 23:11:51.096. B26 creation succeeded at 23:11:54.207, with no evidence of when the launch began. The selected window had 26 `create`, 27 `validate`, 27 `start`, 26 `end` and 26 `destroy` rows; trace completeness is unknown. The evidence supports an acquisition timeout under overlapping work, but does not prove a full pool or distinguish that from a slow or failed Chromium launch.
- Single-export checkpoint, 2026-12-28: the existing editor readback for the unchecked 300 px program loading board `f66d7d1d-7e5f-802a-8008-f3092c1dc11d` was bounded by 08:46:17.931–08:46:29.176 UTC. It returned `No Penpot plugin instances are currently connected.` The export was not sent, no second check or reconnect was attempted, and nothing was changed. No new PNG exists and coverage remains 18/98 product boards and 3/3 sheets. Once the authorized editor is available, Dot can release one normal PNG export without `filePath`; the full preparation gate remains in force.
- After one normal connector open on 2026-12-28, exactly one live `export_shape` call without `filePath` succeeded for `f66d7d1d-7e5f-802a-8008-f3092c1dc11d` (`Loading / syllabus / 300 / page1`). The call was bracketed by 08:50:03.741–08:51:47.131 UTC; this is the observation window, not exporter latency. Visually inspected the returned 300×791 PNG preview, SHA-256 `77ab8ec62a18b991eab8fa5563e086e084d02ed8d30eeac9bfcfc1121408dfef`: return action, course heading and metrics stay above the program heading and three placeholder groups; the prototype footer is not product UI. The tool named no accessible original file, and no original PNG is in the evidence directory. Visual coverage is now 19/98 product boards and 3/3 sheets; 79 product boards remain, and the original-PNG handoff is not passed. The editor was released without changes. No second export was made; Dot reviews this result before continuation.
- Later board parts: [80](80-polish-course-library.md#L29-L36) owns placement/approval of the pager, live search and card/activity composition; [81](81-polish-about-program.md#L29-L34) owns About summary and tabs, wide rail details, program tiles and section rhythm; [82](82-polish-text-lesson-outline.md#L29-L35) owns strip/marker/outline composition, the reading column and image reservation. The available controls do not make those compositions native components. [83](83-better-sidebar-tab-icon.md) owns the sidebar tab glyph; [84](84-native-panel-motion.md) and [85](85-panel-transitions.md) own other native/control and page/content transitions; [86](86-panel-theme-acceptance.md) owns all-screen theme acceptance. Marks (11), continuation (12), media (10), exercises and points (21), and quote behavior (41) are not brought forward. Prototype-only links and approved exclusions are not implemented.

### Sequential visual receipts

Each row records a visually inspected live PNG preview, not a local original or a runtime test. The [project route](../../../docs/agents/design-acceptance.md#L33-L39) copies an original only when the response names a reachable file. The [known connector boundary](../../design-workflow-2026-11-12/spec.md#L38-L40) puts a `filePath` write on the connector filesystem. No documented writable path shared with this worktree was confirmed; the old `EACCES` destination was not retried. The previews below came with no original file path. Original-PNG handoff remains open.

**2026-12-28, batch 1, 08:56:17–09:09:20 UTC:** 9 new boards, 28/98 product boards viewed, 70 remaining; 3/3 sheets unchanged.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `cce83b1c-a731-8066-8008-f1042ed81b2c` | About ready | 300×2602 | `9aa0eb6c8c51c1bfda2ec3dca22a89ca4dbe7049c097e8cf145b83b104236865` | Title, tabs and summary precede the full description and topics. |
| `cce83b1c-a731-8066-8008-f1042ed81b6e` | About description error | 300×900 | `bf3d562e68ecd2af13b12ba95928a40550ba3b85afc9d12986013529c17242c1` | Same summary remains; error and retry occupy the description region. |
| `f66d7d1d-7e5f-802a-8008-f3095a3fd23a` | About pending | 300×871 | `b9a342210aa492e9427ce098ff260b8b2a02e74bc93c6c9850e55f5cf77cd22a` | Same title and tabs; legacy placeholder omits the known summary, overridden by the reading contract. |
| `6694e711-09ae-8097-8008-f1aeeeb5a160` | My learning page 2 | 300×1789 | `304aeca7baedd203beac13eccb55b6f42084fc66a1b925fd8bbb7600b7761166` | Two activity cards stay above the current courses; footer range is visible, button labels are absent in this preview. |
| `6694e711-09ae-8097-8008-f1af12b1f288` | In progress page 2 | 300×2268 | `6aaf6371d8a06cf4568bfa892d88cd9037535d86007c2802a4795fc9c8855b41` | Search and tabs stay above five cards; the empty track is a solid muted fill. |
| `6694e711-09ae-8097-8008-f1af1fc3ac26` | All page 2 | 300×2485 | `d9a27bd83e41566745d8a4d68d022419ccdc1b5c776a456c1153bd22c72a351d` | Same start edge; six cards include zero and complete progress. |
| `cce83b1c-a731-8066-8008-f1042ed5ea7f` | My learning page 1 | 300×1745 | `26feecb9dc1350ebce529be7e91d60275dc402d9450552b7222ecd35b010f666` | Same two activity cards and list start as page 2. |
| `cce83b1c-a731-8066-8008-f1042ed7c17f` | In progress page 1 | 300×2228 | `008483b6fced06609eee3b8e5ab39f79786a34998791649686399a95815c9278` | The header and stacked search precede the cards; page 1 is selected. |
| `cce83b1c-a731-8066-8008-f1042ed81b95` | Completed | 300×912 | `23139ee83a6a9e61ed03b4e202cdfee1c56fab91a3d887c04cfbe1cd4b7378bb` | Same header and search; two full tracks and no pager. |

**2026-12-28, batch 2, 09:10:41–09:22:24 UTC:** 9 new boards, 37/98 viewed, 61 remaining; 3/3 sheets unchanged. The page-2 boards show older placeholder examples; [LIB-24](../../../docs/business-logic/library-and-navigation.md#L79-L98) keeps a confirmed list during navigation.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `f66d7d1d-7e5f-802a-8008-f307f7cc23e8` | My learning pending, page 1 | 300×704 | `6e3f6c0024d475584377480bbfb4f4a80ac6f18b0560a7129d48e79dbe677bb5` | Top menu and title remain, three placeholder groups below. |
| `f66d7d1d-7e5f-802a-8008-f309319e83b8` | In progress pending, page 1 | 300×876 | `1056f921f311cd3cf7450f8a14bf4136c85389f826f9946495f8055c19cd53e4` | Section, count, input and button remain above the placeholders. |
| `f66d7d1d-7e5f-802a-8008-f3095dd38259` | Completed pending | 300×876 | `f899e5947d45fb71cd5ba5e68a68658eb8f17d422a6480986d59bad3b57c94be` | Shows the completed count and selected tab in the same frame. |
| `f66d7d1d-7e5f-802a-8008-f30961994569` | All pending, page 1 | 300×876 | `75a0eedfa0f406ed289c9da3ffe9d0f52f269144d9b61db5ad620f32943a2cb2` | Shows the All count and selected tab in the same frame. |
| `f66d7d1d-7e5f-802a-8008-f30965efc7ac` | My learning pending, page 2 | 300×704 | `62d125f1ce2e620e1c6eedcee330de79a6dfc9a5afbc0d8b6538e617feaffb0e` | Page-2 status takes the former list-label position; header stays put. |
| `f66d7d1d-7e5f-802a-8008-f3098971ddbf` | In progress pending, page 2 | 300×876 | `1d6630b9a9ec520d254173b8517d8a2f0e95e57688c5faa6461887496382caee` | Preserves search and count; page-2 label above the placeholder. |
| `f66d7d1d-7e5f-802a-8008-f3098decd1dd` | All pending, page 2 | 300×876 | `84c61715bd58955dbc1b376cedf79ee3f427668d7a2c36dcb18537649e22782b` | Same structure as page 1, with page-2 label. |
| `cce83b1c-a731-8066-8008-f1042ed63cac` | Program ready | 300×2999 | `891cd634fdad02e0f91dec1fcfe08f5c40ca41956237694e28ac568230a430eb` | Same return and course metrics as pending; module and lesson rows replace the placeholder. |
| `cce83b1c-a731-8066-8008-f1042ed7969b` | Outline, lesson 2.1 | 300×1256 | `b5dd6d1cc542af2aa7a8b1a993192025b3b3d4259d779e0a1a672cdf7d3b5033` | Full-width dark outline, visible course progress and highlighted current lesson. |

**2026-12-28, batch 3, 09:23:43–09:36:00 UTC:** 9 new boards, 46/98 viewed, 52 remaining; all 24 boards at 300 px viewed. The single sequential text-pending export succeeded on the board that had returned HTTP 500 after overlapping requests; this does not establish a renderer configuration change or root cause.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `cce83b1c-a731-8066-8008-f1042ed7ffdf` | Outline, lesson 2.2 | 300×1256 | `1664bcc3dbdca03e7c492dbd4cb418a9ddbac378419a753da70b7f36b053be01` | Same outline and progress frame; the selection moves to lesson 2.2. |
| `cce83b1c-a731-8066-8008-f1042ed5eb60` | Text step ready | 300×4170 | `ec845b8086e3d0cc6e3f67600a2065a75870fa85ac1263894d0c14540a765d3e` | Header and six markers precede full prose and code; bottom shows mark and Next. |
| `cce83b1c-a731-8066-8008-f1042ed63c64` | Text step load error | 300×900 | `cc4f01cec0ba3118340e9f4e55f6fd4f7c6e4f0905255e0db997aecb5ba78696` | Header, selection and metrics remain; only target error and retry replace material. |
| `f66d7d1d-7e5f-802a-8008-f30928bc066f` | Text step pending | 300×738 | `0fa38aadf8266ff6827490d58d54e1e6a28b9562cf1dafcdea3b7a0bc69401ff` | Same lesson header; placeholder only in the material region. |
| `6355b972-e08b-8059-8008-f104ef885052` | About ready | 480×2033 | `79bbe5a3d153c47acaaa8f80da6ca0932aceb13add8b913c747d5a128fb6edf1` | Full Russian description below tabs and summary; no side column. |
| `6355b972-e08b-8059-8008-f104ef885094` | About description error | 480×900 | `bb717cff8d480464c29d0d53f42e6f96f9d51dc26c91fb67deea236ca834f3af` | Retains the same summary and access to program; local error and retry below. |
| `f66d7d1d-7e5f-802a-8008-f30a5755283b` | About pending | 480×762 | `8f29a7bac5ec2d8f4a1b3aa5823a54e1a622602f427dc344a6f6b5fdc1fee0b0` | Header and tabs retained; legacy placeholders do not reserve the known summary. |
| `6355b972-e08b-8059-8008-f104ef876b9c` | My learning page 1 | 480×1575 | `a0ad0921ef0f231e17f8bfcbbc5be6597904938154cfaf0654bb38836a1f52ee` | Activity cards precede the current list; list start and pager are visible. |
| `6355b972-e08b-8059-8008-f104ef884f49` | In progress page 1 | 480×1818 | `7bda39a61755d5f97d2857e2afa71d87987c34564b471a8e67b599c25a102240` | Side-by-side search and actions, aligned card start and solid progress tracks. |

**2026-12-28, batch 4, 09:37:17–09:50:27 UTC:** 9 new boards, 55/98 viewed, 43 remaining; 3/3 sheets unchanged.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `6355b972-e08b-8059-8008-f104ef88ad46` | Completed | 480×900 | `b637774148a8d81532b849bbf66ad5b45c2ad58eb72a88afe2fae517b0005eab` | Same header and search as In progress; two courses and no pager. |
| `6355b972-e08b-8059-8008-f104ef88ada5` | All page 1 | 480×2102 | `28eb6a98e99eb3fe2024394b9fabebfff04c1d49516c327fe226573a5c12f6d8` | Six cards, one search row and the first page indicated at foot. |
| `6694e711-09ae-8097-8008-f1a9e3a2ed3e` | My learning page 2 | 480×1619 | `9578680179a95bb6e67a75179abe0e259bfb24233f39e2ce0fe9e9239bc78622` | Activity cards remain above the changed list; page 2 selected. |
| `6694e711-09ae-8097-8008-f1ab77f6a6d7` | In progress page 2 | 480×1818 | `13dedbb424ac1d9aadaac546d8badbc16f47f68bab0658abb5fe3eff8b63b1b1` | Same card start as page 1; shows both empty and filled solid tracks. |
| `6694e711-09ae-8097-8008-f1abe89e8394` | All page 2 | 480×2102 | `7c8ee9a1d99c422e760d83d604d4d3f59875cc1a08c3256491833c6d09ffd7ae` | Zero and completed progress in the same list frame as page 1. |
| `f66d7d1d-7e5f-802a-8008-f30a2e9ecafc` | My learning pending, page 1 | 480×652 | `5b6ca8af5057e394b2dbb5f81d658e3a0b33276e382e2fc1b22b435070882bde` | Menu and heading remain; placeholder below the list label. |
| `f66d7d1d-7e5f-802a-8008-f30a54399102` | In progress pending, page 1 | 480×770 | `6bd863d639829209b09db5cf4a3f3335acacad528ec034cf64fd3b642dc603d5` | Active section, count and side-by-side search above a list-region skeleton. |
| `f66d7d1d-7e5f-802a-8008-f30a5a1c981a` | Completed pending | 480×770 | `448756a2b3f7a9159fc83fd5a59e835bc47c0c0e7a2e87dae2071f3779acc072` | Same pending frame with completed count and selected tab. |
| `f66d7d1d-7e5f-802a-8008-f30a5cce316c` | All pending, page 1 | 480×770 | `bf5a61f01167640b478d1f0f92c7bb96557f9620ce589d4c42aae220531fa618` | Same pending frame with total count and selected All tab. |

**2026-12-28, batch 5, 09:51:43–10:05:31 UTC:** 9 new boards, 64/98 viewed, 34 remaining; all 24 boards at 480 px viewed.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `f66d7d1d-7e5f-802a-8008-f30a7f6bd0de` | My learning pending, page 2 | 480×652 | `be7e1038ebb0d57842fcae97a7d31fa0a3c5a4cfddb461fb9afd368db274c15b` | The page-2 label sits above the same three groups seen on page 1. |
| `f66d7d1d-7e5f-802a-8008-f30a82be8dfe` | In progress pending, page 2 | 480×770 | `60c4d3f1a6d5b28411bb7238ed2d3f7df9a17f2d975b086b58f6d5b0e3fa1049` | Count, selected tab and search stay above the placeholder. |
| `f66d7d1d-7e5f-802a-8008-f30a865a59f0` | All pending, page 2 | 480×770 | `1bfdaab49aff086775175213f2c5727e2ef6ee8b3044388602f067f155fbc8d6` | All count and search stay, with page-2 feedback in the list region. |
| `f66d7d1d-7e5f-802a-8008-f30a345d7c73` | Program pending | 480×739 | `aeead55e8991e70cfe94c9b7698e607c2aae016aa29ad3acde7cee01df8b9b0a` | Return, course and metrics stay above the program structure placeholder. |
| `6355b972-e08b-8059-8008-f104ef8795ed` | Program ready | 480×2917 | `d8c70c9ed9e1cbd877e9df808c49c1114b7b576a2bfeed9a1cc0314d9ab55851` | The same header precedes the prepared lessons and two unprepared modules. |
| `6355b972-e08b-8059-8008-f104ef883fe0` | Outline, lesson 2.1 | 480×1249 | `cf3efa8b84af34799eff707f5be517f6fb07cc3b7ee676335b487120e8ff13eb` | Dark outline fills the width; course progress and the 2.1 selection are visible. |
| `6355b972-e08b-8059-8008-f104ef884da9` | Outline, lesson 2.2 | 480×1249 | `241589411980b1d18364ff62c99520b42d57c264be0bebc576bf674ab7c50f9f` | Same outline and progress frame with the 2.2 selection. |
| `6355b972-e08b-8059-8008-f104ef8795a5` | Text step load error | 480×900 | `42de9fe8f443e5258767209ae63e63e9904b4cb50666c89d6b0f0aa25a57e42d` | Lesson header, markers and metrics remain; target error and retry occupy the material region. |
| `f66d7d1d-7e5f-802a-8008-f30a31ab2cbc` | Text step pending | 480×686 | `b2112caa1fb8b79beaf0dc2ba9883ed2910de869ab9d963db9eab8feccf453af` | Same lesson frame; only the material region shows the skeleton. |

**2026-12-28, batch 6, 10:06:49–10:23:07 UTC:** 9 new boards, 73/98 viewed, 25 remaining; 3/3 sheets unchanged.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `6355b972-e08b-8059-8008-f1051e8c6797` | About description error | 640×900 | `c74bf00dd848f11bd71c2e4512fb5d50df78edd2f9ca414304bad7683c0be6d2` | Known summary and access to program remain, local error and retry below. |
| `f66d7d1d-7e5f-802a-8008-f30b265b4dc2` | About pending | 640×736 | `94cf86517f5115124b430f95e82a70f97f1fa7b90555c911fd6571aa1284ac43` | Title and tabs stay; older screenshot lacks the known summary during pending. |
| `6355b972-e08b-8059-8008-f1051e88aca7` | My learning page 1 | 640×1506 | `e962a84a347c1d6f8e6f9a55957e2900c849802685929ca2868b811c071bed72` | Two full-width activity cards above the current list; footer shows the range but pager labels are blank in the preview. |
| `6355b972-e08b-8059-8008-f1051e8c664c` | In progress page 1 | 640×1818 | `5085081248d7e525ee25c0f497916e967e5329d3fd6c441ed701d4d3bd9cad7b` | Search across one row; aligned five-card list and pager. |
| `6355b972-e08b-8059-8008-f1051e8c67be` | Completed | 640×900 | `2b2ab71a9ba167e4fd17c96c333a4c8a6702ba714ef4577c01692ee9f37f096b` | Same card start edge, two complete tracks and no pager. |
| `6355b972-e08b-8059-8008-f1051e8ca6d6` | All page 1 | 640×2102 | `b35a51845966d51cd0cfe93635574f3200bfa2161af5b9f787a87aa445d31101` | Same search and list edges; six cards and first page selected. |
| `6694e711-09ae-8097-8008-f1a7cbc29649` | My learning page 2 | 640×1506 | `57b96db7aac1a7ad31ec603527556599c597cb1ff0ec657da24439394576c9e5` | Activity cards stay while the list contents change; page 2 is visible. |
| `6694e711-09ae-8097-8008-f1a97744a6a6` | In progress page 2 | 640×1818 | `07bf1a622f033e4464271a1745a22ecc8a4443ae02ff7932ce0e3f29b6acb1f0` | Same card start and shape; includes a solid zero-progress track. |
| `6694e711-09ae-8097-8008-f1a994c094d2` | All page 2 | 640×2102 | `fa5915bc1c591519bf26aa3db17b229252475afabdfd7263a8ade6191f5349dc` | Same geometry as page 1; shows both empty and full tracks. |

**2026-12-28, batch 7, 10:24:21–10:39:28 UTC:** 9 new boards, 82/98 viewed, 16 remaining; 3/3 sheets unchanged.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `f66d7d1d-7e5f-802a-8008-f30ae83bb01b` | My learning pending, page 1 | 640×652 | `c7ea08ffe576f878d3ccaeedbcef54ec34040ec163f20626a9be48929875baf0` | Header remains above the list slot and three placeholder groups. |
| `f66d7d1d-7e5f-802a-8008-f30b1f341290` | In progress pending, page 1 | 640×770 | `4bc1b233c2890c9b65beb12aa06fdc6d888456cf842f9f363c15c085e2576674` | Preserves current section, count and wide search row. |
| `f66d7d1d-7e5f-802a-8008-f30b2c8a8114` | Completed pending | 640×770 | `c0896df40cd77f05eab9ce9ad46715d1bc6eea6aff71bbc65698d154bb9f3589` | Same placeholder geometry while the completed count remains visible. |
| `f66d7d1d-7e5f-802a-8008-f30b326058ba` | All pending, page 1 | 640×770 | `de666241245b18dd19bea0c92105c603adaa1cbf042cec6e9dd8f0d8397d77c2` | Same search and list start with All selected. |
| `f66d7d1d-7e5f-802a-8008-f30b5d31d25b` | My learning pending, page 2 | 640×652 | `dddacbc9cb17569004ff6b848d7869649fc8389db47d10b6c0c3aada92cb492d` | Page-2 status replaces the list label; the menu and title remain. |
| `f66d7d1d-7e5f-802a-8008-f30b641fd880` | In progress pending, page 2 | 640×770 | `f15836c90ab36f9bff738f5beaab6e5637bf8250ab783101e73cc52a1636134e` | Page-2 status below the unchanged count and search. |
| `f66d7d1d-7e5f-802a-8008-f30b6ade5e0b` | All pending, page 2 | 640×770 | `30138ecff82e653b7aad1d6b5d6c8393ba30faff1800994d4a44eb2bd195a66b` | Page-2 status in the same list position, with All selected. |
| `6355b972-e08b-8059-8008-f1051e895c2c` | Program ready | 640×2917 | `2c83cb252fa8e1b6ccfe29256630e59f00dab1c763ec72082bb3c5305e9fa44a` | Return and metrics align with the pending board; completed and unprepared rows visible. |
| `6355b972-e08b-8059-8008-f1051e8c06a6` | Outline, lesson 2.1 | 640×1249 | `5c9cc78cb4913e00c09f1448bce558c4fbf82f03071dade53ca83bb79e180776` | Full-width dark outline, distinct progress tones and selected lesson 2.1. |

**2026-12-28, batch 8, 10:41:16–10:53:30 UTC:** 6 new boards, 88/98 viewed; all 24 boards at 640 px viewed. The 10 remaining product boards are at 1440 px; 3/3 sheets remain viewed.

| Board ID | State | Preview | SHA-256 | Observed |
| --- | --- | --- | --- | --- |
| `6355b972-e08b-8059-8008-f1051e8c0846` | Outline, lesson 2.2 | 640×1249 | `e2534805dfbaac0bf1283eaa4a2a3c43a9c0be7fc9ee3eb863c81e4c33cfce6b` | Same full-width outline and progress frame with lesson 2.2 selected. |
| `6355b972-e08b-8059-8008-f1051e88fbad` | Text step ready | 640×2448 | `543064508df41a6cedaf0d479275e8f65b5f9594fa683e406ae1eea563b0f894` | Header and markers precede full prose and code; mark and Next at foot. |
| `6355b972-e08b-8059-8008-f1051e895be4` | Text step load error | 640×900 | `16497bc3cda17897837b82c4d89448f20c06618f0207626ae44417df8eaa1cd8` | Same header and metrics; retry appears only in the material region. |
| `f66d7d1d-7e5f-802a-8008-f30aee942922` | Text step pending | 640×686 | `f0ee0ff2e0b000e2984ca7004b09d3ad01fac20d21ee7e85f030bf41096006ff` | Skeleton replaces only the material; the selected marker and metrics are unchanged. |
| `53b4c305-be1e-8076-8008-f1b318097208` | My learning page 2 | 1440×901 | `4592ba74ab95d8193afc0800d19109311494290770f9f5ad4764717354ecc3f8` | The activity cards sit side by side; rail and list share the wide frame. |
| `56dfeee2-bda7-806c-8008-f105dc76d30c` | My learning page 1 | 1440×901 | `5faab77f085ce39b8c975e7bf10e33ffc39786f91bfee65d95dd7e9367991295` | Same wide rail, card region and list start as page 2. |

Stopped on the first failure of this pass: `f8154918-27cf-80ee-8008-f1980f3efb7d` (`Courses 1440 / InProgress`, page 1) returned `REQUEST_TIMEOUT: Request timed out` on the one sequential native `export_shape` request without `filePath`, bounded by 10:51:12.899–10:53:30.440 UTC. This was the MCP error, not a received exporter HTTP response; no image was returned or counted. No retry or another board was requested. The editor was released normally. The 69 added previews came with no reachable original file; the independent original-PNG handoff and preparation gate remain open. The next run would resume from the 10 unchecked 1440 px entries only after the connector is confirmed ready.

**2026-12-28, resumed pass.** The normal connector opened successfully at 10:57:25.952 UTC. One short readback confirmed page `06 Desktop — 1440` and the previously unattempted `Courses 1440 / Completed` board `f8154918-27cf-80ee-8008-f1980f3efd4f`. Its one sequential `export_shape` call without `filePath`, bounded by 10:57:46.558–11:00:02.008 UTC (135.450 s wall-clock bracket), again returned `REQUEST_TIMEOUT: Request timed out`. No upstream HTTP response or PNG was received. This reproduces the MCP export timeout on a different board after a successful metadata read; it does not reproduce or explain the earlier exporter HTTP 500. No retry or further board was requested, including the deferred InProgress board. The editor was released normally.

Coverage stayed 88/98 and 3/3 sheets. The timed-out attempts named no file. The recovered artifacts and the remaining gap are recorded below.

**2026-12-28, local connector and artifact readback.** The installed DSH 0.3.0-rc.4 bridge passes `toolCallTimeoutMs` to the MCP SDK's `tools/call` request; `REQUEST_TIMEOUT` maps to `MCP_TIMEOUT` before DSH receives a result and admits its image (`dsh-mcp-client/src/tools.ts:226–254,483–503,626–644`; `src/diagnostic.ts:91–126`). The package default is 60 s (`src/config.ts:16–17,60,78`); the effective connector value was not read. The `penpot-connect` time limits cover editor startup/registration, not a later export tool call. Neither wall-clock bracket establishes the effective deadline. This locates who reports the timeout, not whether the browser/plugin, exporter HTTP, or delivery of the response consumed the budget. Attachment normalization after a successful MCP result is not the source of this error. Keep the two 1440 px timeout windows for the independent exporter-log correlation; do not infer a large-image failure from dimensions alone.

Successful `export_shape` results enter DSH as MCP image blocks. The installed attachment store keeps a digest-addressed image and can return it through its normal attachment loader or ZIP log export; these return the stored representation, not a second copy of the input. Its normalizer passes suitable PNG bytes through unchanged; when re-encoding is needed it emits JPEG or WebP, not PNG (`dsh-attachment-local/src/store.ts:44–52,98–121`; `src/normalization.ts:98–125`; `src/encoding.ts:11–36`). Read only the known digest objects for this Task. Copied **88/88 viewed product PNGs and 3/3 sheet PNGs** unchanged to the ignored `design/<board ID>.png` evidence directory. Every copy is PNG and matches the observed digest and dimensions; `design/png-artifacts.tsv` records exact board ID, state, dimensions, SHA-256 and byte count. These are the unchanged PNG payloads retained from the connector, not resized model previews. There is no separate renderer-side checksum to establish equivalence to a different export path. No new export, profile or service change, or editor access was needed; the editor remains released. Only the ten unchecked product boards lack both visual and PNG evidence.

Preparation notes from the verified states: the three narrow widths keep a shared header above the material or list slot; the two inspected wide My Learning pages retain the same rail, activity-card region and list start. At every inspected width, a new target's pending/error state replaces only its material, whereas the wide outline-only error leaves the material readable. For the disposable Russian fixture use the worked Python example, its complete About content and prepared/unprepared rows; use the confirmed paging contract rather than copying the board counts as a default. Legacy pending-page skeletons and the omitted About summary are visual references only, not overrides of the already approved retention rules. Static images do not verify scroll, focus or animation. Preparation and specification gates stay open until the remaining ten boards are verified.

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
- 2026-12-27 23:14:58 UTC — The owner requested diagnosis and completion of the full design preparation,
  without narrowing it. Recorded the likely exporter pool failure and the missing server evidence.
- 2026-12-28 — Checked client-only PNG prerequisites from existing evidence; did not export. The
  console access request for server diagnosis and full design preparation remain open.
- 2026-12-28 08:13:38 UTC — The owner authorized normal read-only console diagnosis. Serial access
  worked, but the guest requires a separate login. The 18/98 visual coverage and preparation gate remain.
- 2026-12-28 — Recorded the independent guest readback and stopped before the single export: no existing
  editor connection was visible. No images, code or specification were added.
- 2026-12-28 — The supported connector opened the existing editor. One 300 px program loading board was
  exported and visually inspected. No original file was returned; preparation and specification gates remain.
- 2026-12-28 — Visual pass advanced by 69 boards to 88/98. Stopped on the recorded single-request timeout;
  no retry, local original, design edit, spec or implementation. The editor was released.
- 2026-12-28 — Confirmed the reopened connector by exact readback. A different unchecked 1440 px board reproduced
  the MCP timeout. Stopped without a retry and released the editor; coverage and original-PNG gate are unchanged.
- 2026-12-28 — Recovered 91 retained PNG artifacts without re-export. Recorded the MCP request deadline boundary;
  the last ten boards and independent timeout correlation remain open.
