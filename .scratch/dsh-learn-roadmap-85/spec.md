# DSL-85: Smooth transitions between panel pages and content

**Status:** ready-for-agent

**Authority:** [Task DSL-85, issue #143](../dsh-learn-roadmap/issues/85-panel-transitions.md#preparation),
accepted preparation `5f8521f97994bed5413f0738444e9912572c449f`, and
[design motion rules](../../DESIGN.md#responsive-behavior). The Task remains `claimed`. This is the
specification for Dot's automatic review after reading the exact file; it is not the ticket plan,
implementation authorization or visual acceptance.

## Problem Statement

When a learner moves from the library to a course, reads successive steps or retries a failed read,
they need to tell what changed without losing their place. Motion that hides confirmed material,
moves stable panel regions or delays a click makes the panel harder to use. The outcome must be just
as clear for learners who turn motion off.

## Solution

Give existing view, material and outline changes brief, consistent visual feedback in the DSH Learn
tab. Use the same theme motion roles in a small shared presentation layer. The destination, focus,
scroll outcome and eligible actions are available immediately under the current navigation rules.
Only the fill of an existing progress track moves when its confirmed value changes; labels, geometry
and learning results remain independent of motion.

## User Stories

1. **US01.** As a learner, I want the change from the library to «О курсе» to be clear while the common panel edges stay in place, so that I can tell which course I opened.
2. **US02.** As a learner, I want Back from «О курсе» to restore my previous view, query, page and usable row, so that I can resume browsing where I left off.
3. **US03.** As a learner, I want the program to open from the existing «О курсе» actions without waiting for motion, so that I can choose a prepared lesson as soon as it is available.
4. **US04.** As a learner, I want to open an eligible prepared lesson and return through the existing program route and anchor, so that the motion does not change where I may read or where I return.
5. **US05.** As a learner, I want a step marker or «Следующий шаг» to select its existing target immediately without marking a step studied, so that I can navigate separately from progress.
6. **US06.** As a learner using a keyboard, I want focus to move or stay exactly as the existing route requires, so that I can continue from the destination or restored opener without scrolling unexpectedly.
7. **US07.** As a learner using a pointer, I want a click to remain effective during a transition without a spurious keyboard focus ring, so that I can keep using the panel at my own speed.
8. **US08.** As a learner on a narrow panel, I want to open and close the course outline as a temporary overlay, so that closing immediately returns me to the same material without changing the saved visibility preference.
9. **US09.** As a learner with room beside the lesson, I want to show or hide the adjacent outline without waiting, so that its motion does not displace or interrupt the current material beyond the existing layout change.
10. **US10.** As a learner who resizes the panel, I want the current course, step, input, focus and outline preference preserved by the existing layout rules, so that I can keep reading while the pane changes width.
11. **US11.** As a learner whose read finishes quickly, I want the destination without a skeleton flash, so that an already available result does not appear slower.
12. **US12.** As a learner waiting for a long first read or new target, I want one existing indicator in the missing region and one clear change to its result, so that I can tell what is waiting without losing known context.
13. **US13.** As a learner who searches, pages or rereads within the same library view, I want confirmed rows to stay available where the current read rules retain them, so that motion does not replace them with a second wait or replay a superseded result.
14. **US14.** As a learner whose description, program or requested step fails to load, I want local failure and Retry for that same address, so that I can recover without mistaking failure for empty content or acting on an older target.
15. **US15.** As a learner whose outline fails, I want the current lesson and results kept and only the outline retried, so that recovery restores the same outline selection, not another step or a saved place.
16. **US16.** As a learner rereading an open step or seeing a local block failure, I want the shown edition and unaffected material to stay readable, so that a refresh does not take my place away.
17. **US17.** As a learner using Back, Next or the outline toggle quickly, I want obsolete replies and effects to stop affecting what I see, so that only my current destination is visible and usable.
18. **US18.** As a learner whose confirmed progress changes, I want the existing track's fill to acknowledge the new value without moving labels or controls, so that I can see the change without confusing it with points or formal passing.
19. **US19.** As a learner using reduced motion, I want the same destination, progress, focus and actions without any Learn-owned motion or extra wait, so that I can use the panel comfortably.
20. **US20.** As a learner using a supported DSH theme, I want regions, states, scales and focus to remain distinct while transitions are brief, so that motion is not the only signal of a change.
21. **US21.** As a learner using the reading panel and chat together, I want panel motion to leave my selected chat and its draft alone, so that reading never starts or redirects a conversation.

## Implementation Decisions

### D1 — One presentation owner and the verified theme roles

Put the visual policy at the existing Learn frame boundary inside Better Sidebar `0.36.0`. Share it
with the existing view, content and outline regions; do not introduce a second router, loading state,
UI kit, dependency or host DOM integration. On DSH `0.3.0-rc.4`, preparation verified the shipped
theme defaults: `--ds-transition-duration` is `0.2s`, `--ds-transition-duration-fast` is `0.1s`,
`--ds-transition-duration-slow` is `0.3s`, and `--ds-ease-in-out` is
`cubic-bezier(0.4, 0, 0.2, 1)`. Consume the inherited public roles, not a local set of copied
durations, and verify their use in the mounted panel later. Do not repurpose row or menu effects as a
page transition. If motion styling does not apply, the view and action remain available.

### D2 — View changes, focus and scroll

The existing route commits first. A brief paint-only effect can acknowledge the newly selected
region or confirmed destination; it does not animate the shared header, rails, scroll container,
geometry, or native controls. Do not keep a second outgoing view or re-key existing interactive
owners to restart motion. Do not hide confirmed material or disable input for the effect. Existing
anchors and focus rules still govern arrival, Back, library return and program return, including
when a former opener no longer exists. Keep the approved pager
above its list and leave search, selection, keyboard behavior and the current chat unchanged.

### D3 — Read regions and exact retry

Preserve `LIB-24`, `LIB-28`, `ABOUT-03`, `NAV-30–31`, `NAV-46` and `STEP-19–21`. The existing read
owner retains confirmed same-view list rows, known About/Program context, and currently shown
material for a same-step reread or an outline or block failure. Keep the edition offer and explicit
replacement rule; do not automatically swap an edition while it is being read. Old material is
never shown under a new target's heading. Keep the existing 180 ms skeleton delay and its single
announcement owner: a fast result does not flash, a long missing region shows its one skeleton,
then the accepted content or its local error. Retry uses the existing operation and address; an
outline retry does not fetch the material. No new timer for product waits, loading indication,
request, write, stream, or check-status dialog. Neither a read nor an interaction waits for an
animation callback.

### D4 — Outline, interruption and reduced motion

The outline is not the program page or the strip of step markers. Preserve `NAV-25`, `NAV-27–28`
and the existing narrow-overlay and beside-step behaviors. Open/close updates visibility and
focus immediately; any effect belongs to the changed region, not to the toggle button, the module
disclosure or a lingering overlay. Do not animate an existing responsive reflow. A newer route or
accepted read, Back while pending, repeated Next/toggle, competing clicks or a layout change
supersedes the affected older effect. Only the current state may paint or receive input. Disable
all DSL-85 motion under `prefers-reduced-motion`, including an effect already in flight if the
preference changes. Keep the shipped reduced-motion handling for the existing skeleton.

### D5 — Confirmed progress fill only

Only indicate a change in an already-present fill for the same track: the library course track,
horizontal outline segments and vertical module fills already receive their confirmed values.
Use those values directly, including zero, full or a lower value if the existing owner supplies it.
Use the existing dimensions, module weights and track colors. A label, accessible meter value,
selected step and points reflect the current projection immediately; no interpolation feeds them or
changes track geometry. Presentation does not mark a step, decide whether it is complete, update
scores, derive progress, change passing thresholds, or cause a read. DSL-11 owns mark and refresh
behavior; its separate `REQ-STATUS` copy decision in preparation is not a DSL-85 change or gate.

### D6 — Preserve the finished design and ownership

Use only current Learn compositions and semantic theme roles. Keep the approved composition,
hierarchy, details, density and states; preserve solid muted tracks and accent fill, tonal surface
distinctions and soft borders. Do not add a visible action solely for motion. DSL-84 owns native
response of rows, tabs, menus and module disclosure; DSL-86 owns the all-screen theme-role refactor
and later theme acceptance. This Task checks only its affected routes and regions. Existing
eligibility, state labels and UI for other Tasks are inputs, not new requirements to build.

## Acceptance Mapping

### PRD scenarios

Numbers refer to [PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части)
(lines 429–462 on the reviewed base). Preservation means no new product operation or test campaign
for the owning Task. Outside scope means no DSL-85 story delivers that feature.

| PRD scenarios | DSL-85 coverage | Stories and decisions |
| --- | --- | --- |
| 1–3 | Outside scope: course construction, diagnosis in chat and starting preparation; no related panel action. | Out of scope |
| 4 | Preserve access and order rules for prepared lessons; movement acknowledges only the accepted existing destination. | US03–US05, US17; D2–D4 |
| 5 | Visual fill from the confirmed value only. A navigation, refusal or animation never records a mark or changes points. | US05, US18–US19; D3–D5 |
| 6–9 | Outside scope: solution, grading, attempts and limits, and threshold/result policy changes. | Out of scope |
| 10 | Preserve navigation origin and in-panel context; no change to workspace/chat independence or to durable place/draft behavior. | US02, US04, US06, US08–US10, US21; D2, D4 |
| 11 | Outside scope: decisions about unread sources. | Out of scope |
| 12 | Preserve the shown edition on a reread; source adaptation, publication and attempt history are untouched. | US16–US17; D3–D4 |
| 13 | Only the existing library and reading surface in Better Sidebar; no chat switching, sending, configuration, creation or installation UI. Existing practice/history behavior is unchanged. | US01–US21; D1–D6 |
| 14 | An existing fill follows confirmed progress; no change to weighting, the completion rule or arithmetic. | US18–US20; D5–D6 |
| 15–16 | Outside scope: onboarding/diagnostic flow and readiness for export. Preserve existing availability and refusal where shown; add no diagnostic or export UI. | US03–US04, US14, US21 (preservation only); D2–D3, D6 |
| 17 | Keep material progress, points and formal passing distinct. Do not calculate or animate the threshold or status. | US18, US20; D5–D6 |
| 18 | Outside scope: best/last outcome policy and attempt history. The supplied fill value can change in either direction without changing this policy. | US18 (presentation only); D5 |
| 19 | Outside scope: transferring courses, changing defaults, and source availability rules. | Out of scope |
| 20 | Preserve existing material eligibility and chat isolation; no quotation implementation, especially no action against pending or failed material. | US05, US14, US16, US21 (preservation only); D2–D3 |
| 21 | Preserve the current reading edition and explicit replacement. Corrections, grading and version writes are untouched. | US16 (preservation only); D3 |
| 22–30 | Outside scope: external research, execution environments, their consent/installation/removal, failure policy, data preservation across environment changes, and cross-platform lifecycle acceptance. | Out of scope |

### Screen groups

Exact templates below use `<w>` for the registered width and list variants separately. Unless noted,
the widths are 300, 480, 640 and 1440 px. Counts total 114 distinct product boards and three sheets.
The [screen registry](../dsh-learn-roadmap/screens.md#screen-groups), [component registry](../dsh-learn-roadmap/screens.md#components)
and accepted preparation provide the exact IDs and original receipts. A prototype footer is not UI.

| Group | Mapped original states and visual boundary | Stories and decisions |
| --- | --- | --- |
| `LIB-LIST` (28) | `01 Normal / Courses <w> / All / Full content`, `InProgress` and `Completed` in the same position; `All` and `InProgress` also have ` / course page 2`. «Моё обучение»: `01 Normal / Sidebar <w> / 01 library / Full content` at 300/480/640, `01 Normal / S1 — Моё обучение / Full content` at 1440, and each ` / course page 2`. Keep the library frame, origin and eight approved top pagers. For progress feedback, animate only an existing course fill. | US01–US02, US06–US07, US13, US17–US21; D1–D3, D5–D6 |
| `LIB-LOAD` (28) | `Loading / library / <w> / page1`, and the same pattern for `all`, `inProgress`, `completed`; `page2` for `library`, `all` and `inProgress` only. References for missing first results, not permission to hide confirmed page rows; the wide `all` pair has identical pixels, not evidence of a separate loader. | US11–US13, US17, US19–US20; D1–D4, D6 |
| `LIB-ABOUT` (12) | `01 Normal / Course <w> / About / Full content`, `Loading / about / <w> / page1`, `02 Errors / Error / about / description / <w> / Full content`. Keep the rail, known summary and actions; feedback is local to the description except on actual route arrival. | US01–US03, US06–US07, US11–US12, US14, US19–US21; D1–D4, D6 |
| `NAV-PROGRAM` (10) | `01 Normal / Sidebar <w> / 02 syllabus / Full content` at 300/480/640, `01 Normal / S2 — Программа курса / Full content` at 1440. `01 Normal / Sidebar <w> / Program 2.1 / Full content` and `Program 2.2` at 300/480/640 are ready outlines, not program navigation; wide beside state is in `TEXT-STEP`. | US03–US04, US06–US10, US17–US20; D1–D2, D4–D6 |
| `NAV-LOAD` (4) | `Loading / syllabus / <w> / page1`. The missing structure can show its existing skeleton; confirmed course facts remain. | US03–US04, US11–US12, US14, US19–US20; D1–D4, D6 |
| `NAV-ERROR` (10) | `02 Errors / Error / syllabus / load / <w> / Full content`; `02 Errors / Error / program21 / navigation / <w> / Full content` and `program22` at 300/480/640. Standalone Program error and narrow outline refusal retry their own region, not the step. | US14–US15, US17, US19–US20; D1, D3–D4, D6 |
| `TEXT-STEP` (16) | `01 Normal / Sidebar <w> / 03 text / Full content` at 300/480/640; `01 Normal / S3 — Текстовый шаг / Full content` and `01 Normal / S3 — Текстовый шаг — Программа скрыта / Full content` at 1440. `Loading / text / <w> / page1` and `02 Errors / Error / text / load / <w> / Full content`, plus `Loading / text / 1440 / page1 / program hidden` and `02 Errors / Error / text / load / 1440 / program hidden / Full content`. `02 Errors / Error / text / navigation-only / 1440 / Full content` retains material and Next while only the outline fails. | US04–US12, US14–US21; D1–D6 |
| `NAV-RESTORE` (6) | `03 Recovery / Recovery / program21 / navigation-restored / <w> / Full content` and `program22` at 300/480/640 only. The same highlighted lesson returns after outline Retry, not a restored last place. | US08, US15, US17, US19–US20; D2–D4, D6 |
| `C-05` | `Dialog, Tooltip, Popover и общие состояния`: inline loading, empty and local recovery reference. No new popover, toast, practice confirmation or `REQ-STATUS`. | US11–US15, US19–US20; D1, D3, D6 |
| `C-11` | `Навигация курса, Tree и breadcrumbs`: outline hierarchy and state examples. Not permission to add breadcrumb/step rows or animate native disclosure. | US04, US08–US10, US15, US17, US20; D2, D4, D6 |
| `C-13` | `Прогресс, баллы, попытки и feedback`: muted solid empty/full track, accent fill and separate figures. Not permission to build scoring, attempts, passing logic or feedback. | US18–US20; D5–D6 |

## Testing Decisions

- **Mounted Learn seam.** Use the existing `apply(ctx)` client tests and typed held, failed and
  reordered responses. Reuse the [library origin/focus](../../tests/client/library/about-navigation.test.tsx#L340-L535),
  [Program retry](../../tests/client/program-page.test.tsx#L290-L372),
  [material and Next](../../tests/client/step-material.test.tsx#L369-L572) and
  [outline and resize](../../tests/client/lesson-frame.test.tsx#L275-L319) checks. Assert visible
  destination, route eligibility, restored origin, focus, exact read addresses and counts, confirmed
  material, one visible wait/announcement and current values independently of animation completion.
  Use the existing course/outline projection with controlled confirmed values to check fill wiring;
  do not need a real mark write, grading or a new fixture feed for this Task. Test exposed behavior,
  not private transition state, vendor components or CSS timing arithmetic in isolation.
- **Existing disposable-stand browser seam.** Use the [DSL-79 Russian fixture](../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#scope)
  and [the existing Playwright held/refused read path](../../tests/e2e/russian-reading-route.ts).
  Exercise ordinary destinations and Back, exact Retry, successful and failed same-region reads,
  short and long delays, same-step reread, late responses, rapid Next/click/toggle, Back during a
  read and resize. Measure common edges, heading/rail positions and scroll before, during and after
  where they should be stable, distinguishing deliberate destination/width changes from added motion.
  Use actual pointer and keyboard, including focus and disabled response, and short frames or
  video for visible effects and interruption. Repeat affected interactions with reduced motion:
  destination, settled state, accessible labels/values and eligibility match without animation.
- **Scoped visual verification.** Use matching-width full-height neutral Base Light pairs for the
  affected states, and check Base Dark and `dsh-claude-style` Light/Dark at 300/480/640/1440 px. Use
  actual computed motion roles and paint in Learn, not a separate SDK test. Check meaningful state,
  scale, input and focus contrast at least 3:1, the existing tonal surfaces and clean axe-core results.
  [Design acceptance](../../docs/agents/design-acceptance.md#transitions-and-response) requires
  real interaction; the original PNGs are evidence of composition, not timing or accessibility.
- **Check cadence.** Keep focused checks in each ticket and use one required aggregate on each
  corrected integrated group, with targeted rechecks rather than redundant runs. Follow the
  [workflow](../../WORKFLOW.md#required-checks) for the final candidate and receipts. The spec
  introduces no new seam, stand, external service, model check or test dependency.

## Out of Scope

- Native row, tab, menu, button or module disclosure effects (DSL-84); changes to progress semantics,
  writes or reads, the study action and the unknown-outcome dialog (DSL-11).
- New navigation routes, saved-place behavior (DSL-12), read or retry semantics, chat, learning
  content, practice, scoring, authoring, storage and transport.
- Screen redesign, Penpot edits, new theme or motion library, vendor code, additional motions for
  specimens or controls, and the broader theme-role refactor or milestone acceptance (DSL-86).

## Further Notes

- **Exact ownership handoff for tickets.** Keep transition wiring to the [existing frame/course boundary](../../packages/learn/src/client/panel.tsx#L357-L465)
  and [material/outline region boundary](../../packages/learn/src/client/reading/lesson-frame.tsx#L243-L275),
  and the style changes to the existing [course fill](../../packages/learn/src/client/library/course-items.tsx#L146-L163)
  and [outline fill regions](../../packages/learn/src/client/reading/lesson-styles.ts#L235-L257).
  Reserve neither the adjoining native-control rules, markup and handlers for DSL-84 nor the
  progress data, announcements and actions under DSL-11. Before edits, name exact owned regions in
  the tickets, compare overlaps with Dot and sequence any shared-region changes. Do not move files
  to make concurrent changes appear disjoint; serialize merges.
- **Originals.** The accepted preparation verifies 114/114 product boards and C-05. C-11
  `e24280e9-9035-8039-8008-eaad0591e88d` and C-13 `e24280e9-9035-8039-8008-eaad05c12691` were
  visibly inspected by exact ID. Their historic SHA-256 values are respectively
  `e3648cdbb93123f0b46068bfe0f791099238c9f83b1ecc0717813e51eb53b7d9` and
  `0f62ca635579cc83149d7ad2613953b312e72c618658e7887fde085e01008188`;
  [DSL-82 records byte identity](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#read-only-design-handoff)
  with the readable live originals. Only the two source receipt rows remain pending; keep the final
  record accurate when Dot forwards them. This is not a missing design, a re-export request, a pause
  for specification or a claim that the source rows have already been checked.
