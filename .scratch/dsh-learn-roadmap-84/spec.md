# DSL-84: Native control response in the Learn panel

**Status:** ready-for-agent — specification for Dot's readback and ticket planning only. [DSL-84 / #142](../dsh-learn-roadmap/issues/84-native-panel-motion.md) remains `claimed`. No ticket execution or implementation starts here.

**Authority:** [Task scope and acceptance](../dsh-learn-roadmap/issues/84-native-panel-motion.md#scope), [accepted preparation](../dsh-learn-roadmap/issues/84-native-panel-motion.md#preparation) at `02060490e6e2545993d77b9f7826c9e5d35f8a6e`, [PRD §8.1](../dsh-learn/prd.md#81-библиотека-и-беседа), [design response rules](../../docs/agents/design-acceptance.md#transitions-and-response), and the [project glossary](../../GLOSSARY.md#language). No new domain or architectural decision replaces these sources.

## Problem Statement

When I search, page through my courses, open the program or expand a module, I need to see what my action did without waiting for an effect. The right control should feel like the rest of DSH. It should not move the controls I am using, turn a page link into a tab or popup, or leave old results on top of the ones I just asked to see. With reduced motion I still need the same immediate, usable result.

## Solution

Verify the existing Learn controls in Better Sidebar against the installed public DSH SDK and the approved designs. Keep their native response, semantics and focus behavior where these already fit. Do not animate search or page replacement, add segmented navigation to distinct pages, or replace the course outline with a popup. Keep the existing module disclosure and source dialog. Verification and documentation suffice if the existing integration has no demonstrated gap; otherwise correct only the affected control locally.

## User Stories

1. **S01.** As a learner, I want to distinguish «Моё обучение», «Прохожу», «Завершены» and «Все курсы», so I know which view is current without changing the open chat.
2. **S02.** As a learner, I want title search to keep its focus, confirmed rows and existing submit timing, so I can keep reading while the latest request settles and never see an obsolete answer take over.
3. **S03.** As a learner, I want the pager, its current number and its unavailable arrows to stay clear and in their existing place, so I can page without triggering a request from a disabled control or seeing the entire list animate.
4. **S04.** As a learner, I want «О курсе» and Back to preserve the originating view, query, page, scroll and recoverable focus, so browsing one course does not lose my place in the library.
5. **S05.** As a learner, I want «Содержание», «Содержание курса» and «Подробная программа» to open the same Program page, so the description selection and its actions have a consistent meaning.
6. **S06.** As a learner, I want a prepared module to expand or collapse immediately by mouse or keyboard, with the current lesson still identified, so I can navigate the outline without a reload or an extra wait. An unprepared module does not gain a toggle.
7. **S07.** As a learner, I want the outline button, existing pin and Escape/focus rules to keep working in the narrow and adjacent layouts, so I can close, reopen or resize without losing the reading context.
8. **S08.** As a learner, I want quick successive actions to leave only the current selection or result, so motion never holds up the next eligible action or replays an obsolete state.
9. **S09.** As a learner using reduced motion, I want the same controls, focus and final state without animation, so I do not have to trade access for comfort.
10. **S10.** As a learner, I want rest, hover, keyboard focus, pressed, selected and disabled states to remain distinguishable in either approved theme family and at each board width, so I can use the controls without unexpected shifts or a keyboard ring caused by a mouse click.
11. **S11.** As a learner, I want loading, failure and Retry to remain local to the read, so an outline error does not hide readable material and a local toggle never creates a loading indicator.
12. **S12.** As a learner, I want navigation and control response to leave progress, points and formal passing unchanged, so moving through the library or outline does not record an outcome or conflate those values.
13. **S13.** As a learner, I want the existing source dialog to keep its native focus and close behavior, so I can inspect a source and return without a second effect or a new dialog.
14. **S14.** As a reviewer, I want the installed SDK contract and addressed control evidence separated from mockup and synthetic evidence, so I can recognize when the native integration already satisfies the scope and no product change is justified.

## Implementation Decisions

### D1 — Do not animate a replacement list

Keep the existing identities, list semantics, search timing, confirmed snapshot, pager, counts and retry. The installed `AnimatedRows` is for changes in the keyed membership or order of an already ready list after genuine local input in that list. First load, wholesale replacements, search, section changes and pagination are not that event. Opening About leaves the list; a background change notification is not a local list action. Do not arm the primitive synthetically, wrap the lists to force a transition or change identity to create an entry/exit. Preserve LIB-24, LIB-28, LIB-30 and LIB-36–38, including obsolete-reply rejection, no request on the current page or disabled arrows, and no pager when it is not needed.

### D2 — Preserve page navigation, not a tab or popup imitation

Keep the library navigation's current-page semantics and existing native buttons. About shows the current Description and actions that navigate to the separate Program page; there are no two local tabpanels to assign to `SegmentedTabs` or `SegmentedControl`. No separate tab state, keyboard model or fake panel IDs. Keep all existing Program entry points and the confirmed origin of Back (ABOUT-02–03). The outline button controls a layout region, not a contextual popup; keep its name, expanded state, controlled region, Escape and focus behavior without applying `Menu` or contextual popup phases.

### D3 — Keep the native disclosure and the existing source dialog

Keep the controlled `DisclosureRow` on prepared modules; the module header, persistent chevron, wrap, focus and expanded state must remain clear. A folded current module still identifies the current selection; no navigation or loader on a local fold. Do not animate the inline body height or add a hover-preview swap, shimmer or a completion callback. Preserve the existing source `Modal`, its focus entry/return and native response; do not wrap it in another fade or add a `HoverCard`, an active `StateDot`, scrolling text or another surface based on a gallery sample. Steps remain in the marker strip, not in the course outline. Follow NAV-25, NAV-27–28, NAV-40 and NAV-46.

### D4 — Acknowledge actions without blocking or owning the wider transition

The existing selection, navigation, focus and read rules take effect without waiting for motion. Two rapid actions, a superseded read or resize must not leave a stale visual state. Existing native motion stays short, interruptible, and off with `prefers-reduced-motion`; the resulting state remains readable. Keep shared geometry and the existing scroll anchors: revealing nested lessons changes local content in normal flow, but feedback itself does not move the common frame or adjacent controls. Preserve the existing distinct read results and one real indicator per request. DSL-85 alone owns motion between full views or content states, whole-outline layout transitions and visual progress motion; DSL-11 alone owns marking, persisted/aggregated progress, and the unknown-write-outcome dialog. Do not add a competing effect or state owner.

### D5 — Preserve design composition and control cues

Use the existing public `/client` primitives of DSH `0.3.0-rc.4` and the existing Better Sidebar `0.36.0` Client context as established in preparation. Preserve native theme roles, composition, placement, hierarchy and cues in base Light/Dark and approved `dsh-claude-style` Light/Dark at pane widths 300/480/640/1440 px, which are reference samples, not new breakpoints. Meaningful control boundaries, states and focus meet the applicable 3:1 design requirement without hardening soft button/card borders. Preserve existing Learn compositions where the public SDK has no course card, pager, outline tree, progress meter or matching skeleton; no redesign or duplicate component library.

### D6 — Verify first; change only an evidenced control defect

No product change is assigned on the preparation evidence. A passing integration can close with focused verification and documentation only. A reproducible Learn-side control defect may justify the smallest local correction, proved at the existing observable seam; a vendor behavior, separate roadmap task, or missing animation on a control with no appropriate native effect does not justify a patch. Agree any shared-file boundary with Dot before tickets and preserve both tasks' code on serialized merges. No manifest, dependency, transport, storage, retry policy or business-rule change.

### D7 — Use the approved board evidence without widening scope

All 66 addressed product originals, including the eight approved DSL-80 pager originals, were inspected and matched to exact IDs and digests. The 300 px «Моё обучение» page 2 original `6694e711-09ae-8097-8008-f1aeeeb5a160` lacks visible pager digits and chevrons. The same-board historical snapshot shows them, and DSL-80 confirmed the actual product pager. This is a scoped rendering limitation, not a missing design, unresolved PRD contradiction or requirement to change pagination. At final relevant product/design verification, inspect the real pager and check for visible regression. Only if the comparison truly needs a current raster of that detail does Dot obtain that exact board or section once through Viewer. Neither this spec nor ticket planning waits for an export or a new design decision.

## Acceptance Mapping

[PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) numbers are scenarios, not Task IDs. “Preserve” is a control-boundary assertion, not ownership or a rerun of the full scenario.

| PRD §11 | Disposition in DSL-84 | Stories / decisions |
| --- | --- | --- |
| 1 | Outside: building a personal plan from sources. | Boundary S01 / D2, D6 |
| 2 | Outside: no diagnostics in the panel; the chat-only, no-score flow remains DSL-15. | Boundary S01 / D2, D6 |
| 3 | Outside: plan approval and explicit preparation. Expanding a module starts no preparation. | Boundary S06 / D3, D6 |
| 4 | Preserve navigation to an already available lesson and independent outline disclosure; no access/order changes or completion prerequisite. | S05–S08 / D2–D4 |
| 5 | Preserve existing displayed distinctions; no studied write or points change on navigation. DSL-11 owns the action and confirmed update. | S12 / D4, D6 |
| 6 | Outside: help, solution and scoring policy. | No delivery / D6 |
| 7 | Outside: grading and chat score isolation; no grading action under a control. | Boundary S01, S12 / D2, D6 |
| 8 | Outside: attempt limits, history and technical failures of grading. Read Retry is not a submitted attempt. | Boundary S11–S12 / D4, D6 |
| 9 | Outside: preview, confirmation and change of threshold or result policy. | Boundary S12 / D4, D6 |
| 10 | Preserve the current library return and outline context, not durable place/drafts or workspace/chat lifecycle. Those are not added here. | S01, S04, S07 / D1–D4 |
| 11 | Outside: unread material choices and processing. | No delivery / D6 |
| 12 | Outside: source versioning and adaptation. Opening the existing source dialog does not change a version or result. | Boundary S13 / D3, D6 |
| 13 | In scope: verify and, only if justified, correct native control response on the existing library, About, Program and text-step/outline surfaces. Keep the chat separate; no new creation, install, diagnosis, practice or chat controls. | S01–S14 / D1–D7 |
| 14 | Preserve display of confirmed progress separately from points; no completion formula or rule change. | S12 / D4–D6 |
| 15 | Outside: recipient onboarding/diagnostics in chat and preserved material. No new panel form. | Boundary S01 / D2, D6 |
| 16 | Outside: export readiness and preparation of missing modules. An unprepared row remains a display state. | Boundary S06 / D3, D6 |
| 17 | Preserve the separate confirmed formal-pass status and material percentage where shown. No reclassification, inferred 100% or new threshold state. | S01, S12 / D1, D4–D6 |
| 18 | Outside: best/last result and history. No control response changes completion or erases a result. | Boundary S12 / D4, D6 |
| 19 | Outside: transfer defaults, package ownership and absent-source policy. Existing source presentation stays in place. | Boundary S13 / D3, D6 |
| 20 | Outside: quote-to-draft (DSL-41). Navigation sends no chat message and does not switch the chat. | Boundary S01, S04, S13 / D2–D3, D6 |
| 21 | Outside: revisions, rechecking and preservation of old attempts. No write from an outline or library control. | Boundary S12 / D4, D6 |
| 22 | Outside: opening provided links for research and external disclosure policy. | No delivery / D6 |
| 23 | Outside: execution-environment onboarding, installation and language probes. | No delivery / D6 |
| 24 | Outside: adding a language through chat. No panel management UI. | Boundary S01 / D2, D6 |
| 25 | Outside: language removal, confirmation and preservation of attempts. | No delivery / D6 |
| 26 | Outside: practice environment unavailability and attempt semantics. Existing local read errors are not that state. | Boundary S11 / D4, D6 |
| 27 | Outside: refusal of an environment and its effect on generated practice. | No delivery / D6 |
| 28 | Outside: executor-compatible tasks, control solutions and format tradeoffs. | No delivery / D6 |
| 29 | Outside: changing execution preferences or importing a dependent course. No new installation or consent. | No delivery / D6 |
| 30 | Outside: cross-platform installation and runtime management. The normal CI gates are not that scenario's evidence. | No delivery / D6 |

State names follow the [screen registry](../dsh-learn-roadmap/screens.md#L20-L65), the [indexed names](../design-preparation-2026-11-17/handoff-state-index.json) and the [board preparation](../dsh-learn-roadmap/issues/84-native-panel-motion.md#board-evidence-and-ownership). `<w>` means 300/480/640/1440 and `<n>` means 300/480/640. Brace alternatives name indexed variants, not new states.

| Group | Indexed names or component-sheet states | Stories / decisions |
| --- | --- | --- |
| `LIB-LIST` (28) | `01 Normal / Courses <w> / {All,InProgress,Completed} / Full content`; only All and InProgress also `/ course page 2`. «Моё обучение»: `01 Normal / Sidebar <n> / 01 library / Full content` and `01 Normal / S1 — Моё обучение / Full content` at 1440, both also `/ course page 2`. | S01–S04, S08–S10, S12, S14 / D1–D2, D4–D7 |
| `LIB-ABOUT` (12) | `01 Normal / Course <w> / About / Full content`, `Loading / about / <w> / page1`, `02 Errors / Error / about / description / <w> / Full content`. Keep the Description/current page while loading or showing a local error; Program stays a distinct destination. | S04–S05, S08–S11, S14 / D2, D4–D7 |
| `NAV-PROGRAM` (10) | `01 Normal / Sidebar <n> / {02 syllabus,Program 2.1,Program 2.2} / Full content` and `01 Normal / S2 — Программа курса / Full content` at 1440. The syllabus is the Program page; the 2.1 and 2.2 references show the course outline and its current lesson. | S05–S10, S12, S14 / D2–D7 |
| `TEXT-STEP` (16) | `01 Normal / Sidebar <n> / 03 text / Full content`; at 1440 `01 Normal / S3 — Текстовый шаг / Full content` and `01 Normal / S3 — Текстовый шаг — Программа скрыта / Full content`. `Loading / text / <w> / page1`, plus `Loading / text / 1440 / page1 / program hidden`. `02 Errors / Error / text / load / <w> / Full content`, plus `02 Errors / Error / text / load / 1440 / program hidden / Full content` and `02 Errors / Error / text / navigation-only / 1440 / Full content`. | S06–S14 / D3–D7 |
| `C-02` | `Button — State matrix`: Default, Hover, PressedPointer, FocusKeyboard, Disabled for Primary/Ghost/Outline/Toolbar, Md/Sm. Verify only applicable controls. | S01, S03–S05, S07, S10 / D2, D5–D6 |
| `C-05` | `Dialog, Tooltip, Popover и общие состояния`: `Tooltip · right/top/bottom/shortcut`, `HoverCard · preview/inline media/compact content`, `Recovery · technical failure`, `Empty · no lessons`, `Loading · checking answer` and dialog examples. Reference existing cues and source dialog only; the exercise and risk examples do not grant new flows. | S09–S11, S13–S14 / D3–D7 |
| `C-10` | `Tabs и переключатели разделов`: `Control · выбран первый/второй`, `Control · фокус`, `Control · опция недоступна`, `Tabs · выбран первый/второй`, `Tabs · наведение`, `Tabs · фокус`. State examples, not a request for Theory/Practice or Results destinations in Learn. | S01, S05, S09–S10, S14 / D2, D5–D7 |
| `C-11` | `Course navigation · component states`: `Module · expanded`, `Module · collapsed`, `Narrow labels · owner focus, hover and unavailable`, `Learn navigation · Pressed/Disabled`. Breadcrumbs and step-in-tree samples do not override NAV-40. | S06–S10, S12, S14 / D3–D7 |

## Testing Decisions

1. **Existing mounted Learn seam for a functional gap.** Reuse the [mounted Client harness](../../tests/client/mounted-panel.ts#L193-L243), [confirmed-list and pager cases](../../tests/client/library/list-states.test.tsx#L293-L358), [About origin/focus case](../../tests/client/library/about-navigation.test.tsx#L431-L546) and [outline control cases](../../tests/client/lesson-frame.test.tsx#L231-L345). Assert learner-visible state and focus, the current result across competing replies, and no owned read/write for a local disclosure. Keep existing tests that already prove the rule; add or change a focused assertion only if a distinct Learn obligation is not covered. Do not test DSH's generic animation engine, keyboard implementation or theme in isolation.
2. **Existing disposable product/design seam for real response.** Use the [DSL-79 fixture and design path](../dsh-learn-roadmap-79/spec.md), including the existing [ready library capture](../../tests/e2e/russian-design-ready.ts#L280-L340), [About/Program capture](../../tests/e2e/russian-design-about-program.ts#L1338) and [outline input witness](../../tests/e2e/russian-design-reading.ts#L1365-L1440). Observe normal and rapid real pointer/keyboard actions and reduced motion. For a held read or retry use the existing scoped fixture path only where needed; confirm the latest eligible action is available without waiting for motion. Sample shared positions and scroll before, during and after; distinguish actual focus, intended local reflow, one loading indicator and a normal request from stale motion. For the 300 px «Моё обучение» page 2 witness see D7: actual buttons, selection, boundary arrow and stable upper pager; no test of exact sample counts as policy. No new stand mode, test seam, probe service or unrelated scenario replay.
3. **Design and accessibility evidence.** Follow [design acceptance](../../docs/agents/design-acceptance.md#steps) for applicable states and widths: exact addressed same-width neutral Base Light pairs, with hover/focus evidence separately; Base Dark and approved Claude Style Light/Dark judged against the design roles, not a fabricated dark original. Keep meaningful contrast at least 3:1 and axe-core clean. Record short frames or video for motion and actual focus/reduced-motion behavior where static comparison cannot prove them. Distinguish the native path, synthetic fixture data and original design evidence. Reuse an existing review receipt only for the same candidate and proven obligation; never mark an unobserved matrix cell as passed.
4. **Cadence.** Per ticket and review correction, run only the focused evidence for its owned behavior. For each complete corrected and reviewed integration group run one full local aggregate under the [shared check lock](../../docs/agents/task-runs.md#full-local-check), then the applicable final review and merge gates under [Required checks](../../WORKFLOW.md#required-checks). Do not run that aggregate in the specification step or repeat it for a ticket handoff. If only tests/docs change, record the route's [product-check applicability](../../WORKFLOW.md#product-check) honestly; a targeted installed-control witness is not a claim of full product acceptance. Record command, actual exit, scope and exact candidate/base, retaining separate receipts for failures and reruns.

## Out of Scope

- No fresh animations merely to show SDK capabilities, custom motion layer, extra effect over a native one, dependencies, SDK patch, fake tabs, popups, hover previews, new controls, route or panel redesign.
- No changes to search or pagination behavior, read/return or focus ownership, progress/write/score rules (DSL-11), route/content or visual progress motion (DSL-85), stored place or drafts (DSL-12), practice, chat, source quoting, shared theme refactor or other tasks' files without coordination.
- No Penpot change or broad re-export, new approval step, stand or browser run in this specification turn, deployment or installation into the owner's DSH. No implementation until ticket planning and start are complete.

## Further Notes

- Dot reads this exact committed spec before the automatic specification approval is recorded. Ticket planning will name the exact witnesses and any assigned file only for a demonstrated DSL-84 obligation. There is no outstanding owner product decision in the accepted preparation.
