# DSL-82: Restore the text lesson and outline composition

**Status:** ready-for-agent

**Authority:** [Task DSL-82, Issue #140](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#preparation),
the merged DSL-79 frame and fixture at `779709de9d49b71c31171606154ed9b720e22c66`, and the documented
[Dot decision](../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#decided-by-dot).
The Task remains `claimed`. This publishes the specification, not the ticket plan, a visual pass,
or permission to start implementation before the workflow's specification and ticket-plan review.

## Problem Statement

While reading a text lesson, the learner should immediately see the current step and lesson, tell
what can be selected, and open the course outline without losing their place. The strip, outline,
prose and code do not yet have the intended hierarchy. A slow or failed image should not obscure
the material that is already available. Historical captures show composition differences, not proof
of a live hover, focus, retry or layout shift.

## Solution

Restore the distinct lesson strip, tonal outline and centred reading composition inside the existing
Better Sidebar panel. Keep its confirmed routes, reads, progress, sources and Next action. Give media
a local, bounded pending/failure region, using exact reservation only when the image's dimensions
are genuinely known. Use the existing DSL-79 frame, Russian fixture and native DSH theme roles.

## User Stories

1. **US01.** As a learner, I want a distinct full-width lesson strip, so that I can find the lesson controls without confusing them with the material.
2. **US02.** As a learner, I want the current marker accented with a triangle and other available markers visibly active, so that I know where I am and what I can open.
3. **US03.** As a learner using a pointer or keyboard, I want named markers with visible response and stable geometry, so that I can select an exact step without counting navigation as study.
4. **US04.** As a learner on a narrow panel, I want the menu and return action, the markers, the lesson name and the two metrics in their intended rows, so that each group remains readable.
5. **US05.** As a learner, I want the familiar «Моё обучение» arrow, so that I can return through the existing route without mistaking it for a step arrow.
6. **US06.** As a learner, I want the outline surface to continue the strip and the current lesson and nested rows to stand out, so that I can orient myself among modules and lessons.
7. **US07.** As a learner, I want readable course and module progress tracks, so that zero and filled progress are distinct without confusing progress, points or formal passage.
8. **US08.** As a learner, I want module rows to expand or collapse by pointer and keyboard and lesson rows to respond visibly, so that I can choose a prepared lesson independently of earlier ones.
9. **US09.** As a learner, I want the narrow outline to be a temporary overlay and the wide outline to have an actionable pin, so that I can resize or toggle it without moving to another step.
10. **US10.** As a learner, I want an outline failure to leave my current reading and results intact, so that Retry reads only the outline and restores the same selected lesson.
11. **US11.** As a learner, I want a failed new step to show its own error and Retry, so that I can recover the intended target without seeing the old material under a new header.
12. **US12.** As a learner, I want a reread to retain the shown edition until I explicitly accept a newer one, so that I can keep reading without a jump or changed results.
13. **US13.** As a learner, I want the material title and subtitle above readable prose and code, so that the lesson name does not compete with the material hierarchy.
14. **US14.** As a learner, I want prose and code in one centred reading column, with prose width limited and long code scrolling locally, so that the panel remains readable and does not scroll sideways.
15. **US15.** As a learner, I want an intact source and «Следующий шаг» area, so that attribution and the existing next action remain accessible after a long lesson.
16. **US16.** As a learner, I want a slow image whose dimensions are known to occupy its final area, so that text below it does not move on load.
17. **US17.** As a learner, I want a bounded fallback when dimensions are unknown and local recovery when an image fails, so that the caption, text alternative, source and other material remain readable.
18. **US18.** As a learner, I want these states distinguishable with the supported DSH themes and keyboard settings, so that selection, focus and response remain clear without moving neighbouring controls.

## Implementation Decisions

### D1 — Lesson strip and return

Use the existing lesson controls and metrics. The top strip covers the panel width and is separate
from the material. The current marker keeps its accessible kind, ordinal, count and state, uses the
current-step semantics and has the visible triangle rather than the old underline. Available peer
markers are not styled as disabled. Each marker keeps its published exact target. At 300/480/640 px
menu and return share the first row, markers have their own row, and the lesson name stands above
«Шаги» and «Баллы» on a shared row. Keep long content usable rather than assuming six steps is a
limit. At 1440 px the strip retains its wide composition. Match the program's existing left-arrow
shape and «Моё обучение» route; do not copy the prototype's variable return label or add step arrows.

### D2 — Outline and control semantics

Continue the strip tone into the outline and distinguish it from the material. Keep the current
lesson accented, long module and lesson names wrapped, and lesson text indented beyond module text
even with a chevron. Preserve module disclosure and prepared-lesson selection, not the component
sheet's illustrative step rows or breadcrumbs. Keep course progress horizontal and each module's
track vertical, with solid muted tracks and accent fill where present. Show existing metrics; neither
derive scores nor count navigation as study. Use the actual pane width, not viewport width or fixed
board-width breakpoints. The narrow outline overlays the step only when opened; selecting a lesson
closes the overlay without changing the saved visibility preference. Its pin is static and not a
control; the adjacent pin remains functional. Resize and toggling preserve course, step and meaningful
focus. No new preference or durable position write.

### D3 — Preserve the read boundaries

Reuse the same prepared-course `getProgram` and addressed `getStep` reads. An outline-only failure
uses the local outline region; retain the shown material and confirmed results, and retry only
`getProgram`. Success restores the outline with the same current lesson, not a restored last place.
A different step uses the existing material region: no flash for quick reads, one indicator for a
long read, and a local error and exact-target Retry on failure. Do not mount the previous material
as the new step or add mark or quote actions. Keep the same-step edition offer, the explicit switch
and rejection of late responses to an older target. No route, stream, storage, chat or RPC contract
changes.

### D4 — Reading column and native rendering

Centre the leading material title and subtitle and keep the lesson name subordinate. Restore readable
prose and code spacing and remove unintended blank space. At 1440 px use one centred reading column
for prose and code. Within it constrain prose line length while allowing code, tables and appropriate
media more room. Long code overflows inside its existing scroll area, not the panel. Keep native safe
Markdown and code rendering, copy and existing syntax fallback, protected source links and their pinned
versions, attribution, and the lower theory and Primary Next area. Do not turn a read-only block into a
code runner, replace safe rendering, or imitate the prototype footer or its nonfunctional controls.

### D5 — Image reservation and block-local failure

Leave safe surrounding content, caption, text alternative and any source association available during
pending, failure and retry. Keep the existing unavailable/omitted distinctions and course-scoped issued
file URL; an image error is not a step error. Where trustworthy dimensions are already available for
the same image, reserve its area before paint so later content does not move when it loads. The existing
image view and file-link contracts do not send dimensions; the fixture SVG's intrinsic size is not
known before loading merely because it is in the fixture. Use a bounded, measured fallback for a first
load without dimensions, without promising zero shift or fabricating metadata. Do not add a request,
unscoped URL handling, schema, persistence or a new file API. Test known-size and unknown-size inputs
as different cases, not by treating the test asset name or eventual decoded size as pre-load evidence.
If the live input has no known dimensions, classify that observation as unknown-size; an invented
field in a test response is not a native known-size witness.

### D6 — Themed feedback and ownership

Use native buttons, disclosure, Markdown, code and safe source presentation; compose the strip, marker
triangle, outline hierarchy and scales in the Learn reading view where the SDK has no equivalent.
Meaningful states, scales and focus meet contrast of at least 3:1. Distinguish adjoining surfaces by
tone, not harsh outlines; keep the soft DSH borders for labelled actions and cards. Preserve a clear
pointer, keyboard focus, pressed, selected and disabled response without moving neighbours; respect
reduced motion. Keep the shared frame, palette, delay, skeleton and read lifecycle from DSL-79, the
library and pager from DSL-80, and About and the standalone program from DSL-81 unchanged.

### D7 — Evidence boundary and order

The 42 current board IDs were inventoried. For composition, planning uses 26 preserved originals,
five retained sheet PNGs, the approved rules and 12 visibly inspected historical exact-ID PNGs
(Light 2295). The preserved prior product frames are a baseline, not a DSL-82 comparison pass.
The later narrow attempt returned no connected plugin before the 12 current structures could be read;
the authorized laptop is offline. Dot permits specification and independent work on established
requirements after normal ticket approval, not current source parity or final acceptance.

- **Independent:** D1, D4 and D5; the ready-outline composition and surface, scale, selection,
  pin, wrap and input rules in D2/D6 that are established by current ready boards and accepted rules;
  preserving D3's existing request, error and recovery behavior. The wide outline-only error has a
  retained exact original. The historical narrow boards illustrate, but do not newly define, that behavior.
- **Blocked until verified against current source:** any correction specific to the 12 narrow outline
  error/recovery variants that depends on a difference from the historical reference, such as a changed
  region, placement, copy, control, hierarchy or selection treatment. Do not invent it, lift geometry
  from the historical PNG, or assume a change. Compare the exact state first; if a real contradiction
  with approved requirements remains, obtain the owner's decision before the affected work. Whether
  or not a correction is needed, close the [fresh structure and raster debt](#current-design-evidence-debt)
  before final design acceptance and PR/merge.

## Acceptance Mapping

All numbers refer to [PRD §11](../dsh-learn/prd.md#L429-L462). Coverage marked as preservation is not
new functionality or authority to rewrite the owning Task's behavior.

| PRD scenarios | DSL-82 coverage | Stories and decisions |
| --- | --- | --- |
| 4 | Choose a prepared lesson in an available module without a previous completion gate; select its markers in published order. Preserve existing diagnostic restrictions. | US02, US03, US06, US08; D1–D3 |
| 5 | Reading, navigating and retrying do not mark theory or change points. Show the existing metrics without adding a study write or action. | US03, US04, US07; D1–D3 |
| 10 | Keep the current course and step in the reading UI through outline/resize/read actions; no change to workspace/chat independence or to durable place and draft restoration. | US05, US09, US10, US12; D1–D3 |
| 12, 21 | Preserve reading of the shown edition and pinned source; explicit replacement only. Adaptation, publication, grading, results and version writes are not built here. | US12, US15; D3–D4 |
| 13 | Better Sidebar is the existing reading surface. No chat switching/sending, authoring, installation, diagnostic forms or practice work. | US01–US18; D1–D7 |
| 14, 17 | Show the existing progress and points distinctly; no new arithmetic, completion test, formal pass indicator or threshold comparison. | US04, US07; D1–D2, D6 |
| 15 | Preserve the existing diagnostic refusal on a step; no diagnostic behavior or UI added. | US08, US11; D2–D3 |
| 19 | Preserve readable attribution and explicit unavailable/omitted source or media states; do not change transfer or package behavior. | US15, US17; D4–D5 |
| 20 | Do not add quoting or chat actions, especially while material is pending or unavailable. The quotation workflow remains with DSL-41. | US11, US15; D3–D4 |
| 1–3, 6–9, 11, 16, 18, 22–30 | Outside scope: course construction and preparation, ingestion and search, practice/grading and attempts, policy writes, packaging and execution environments. No new implementation or tests of those flows. | Out of scope |

State names follow the [screen registry](../dsh-learn-roadmap/screens.md#L22-L36) and
[component sheets](../dsh-learn-roadmap/screens.md#L49-L67). `…` substitutes the exact registered width
or suffix; it does not name a new state.

| Group | Mapped states and boundary | Stories and decisions |
| --- | --- | --- |
| `TEXT-STEP` | Ready: `01 Normal / Sidebar … / 03 text / Full content` at 300/480/640; `01 Normal / S3 — Текстовый шаг / Full content` and `… — Программа скрыта / Full content` at 1440. | US01–US05, US09, US13–US18; D1–D6 |
| `TEXT-STEP` | `Loading / text / … / page1`, with `program hidden` at 1440; `02 Errors / Error / text / load / …`, including hidden outline at 1440. These are step reads, not image loads. | US01–US05, US11, US12, US18; D1, D3, D6 |
| `TEXT-STEP` | `02 Errors / Error / text / navigation-only / 1440 / Full content`: adjacent outline fails while material and Next remain visible. T12 is a separate runtime media witness, not a design board. | US09, US10, US15–US18; D2–D7 |
| `NAV-PROGRAM` | `01 Normal / Sidebar … / Program 2.1` and `Program 2.2` at 300/480/640: overlay. Wide ready outline is part of `TEXT-STEP`. `Sidebar … / 02 syllabus` and `S2 — Программа курса` are return/region references only. | US05–US09, US18; D1–D2, D6 |
| `NAV-ERROR` | `02 Errors / Error / program21 / navigation` and `program22 / navigation` at 300/480/640: local Retry, same lesson. `Error / syllabus / load` is standalone program context only. | US06, US09, US10, US18; D2–D3, D6–D7 |
| `NAV-RESTORE` | `03 Recovery / Recovery / program21 / navigation-restored` and `program22 / navigation-restored` at 300/480/640: successful outline Retry, not restored place. No separate 1440 board. | US06–US10, US18; D2–D3, D6–D7 |
| `C-04` | `CodeBlock и inline code`: normal, inline, syntax and unknown-language text, copy and local overflow; no execution or editor. | US13–US15; D4, D6 |
| `C-07` | `ReferenceChip, вложения и источники`: available, earlier and unavailable source; no new attachment or quote workflow. | US12, US15, US17; D3–D5 |
| `C-11` | `Навигация курса, Tree и breadcrumbs`: expanded/collapsed module, current row, long labels and control response; no step rows or breadcrumbs added. | US02, US03, US06, US08–US10, US18; D1–D3, D6 |
| `C-13` | `Прогресс, баллы, попытки и feedback`: empty and filled solid scales and distinction of displayed metrics; no attempts, feedback or scoring. | US04, US07, US18; D1–D2, D6 |
| `C-14` | `Текст и Markdown урока`: hierarchy, long text, inline code, lists, table and attribution. Use the verified lesson and typography source where the live sheet omits heading glyphs. | US13–US15; D4, D6 |

## Testing Decisions

Use the agreed mounted `apply(ctx)` and disposable Playwright seams. Test Learn's visible state,
geometry, accessible actions and exact requests, not SDK, browser or test double behavior. Derive
expected results independently. Keep native ordinary reads distinct from controlled and synthetic
cases. No new production hook, general-purpose driver, or test infrastructure.

| Obligation | Smallest existing witness and failure owner |
| --- | --- |
| D1–D2, D6: markers, selected lesson, nesting, module and pin semantics | Mounted [lesson frame suite](../../tests/client/lesson-frame.test.tsx#L164-L293) for exposed names, selection, pointer/keyboard actions and no extra writes. A functional failure belongs to the lesson frame or outline. Geometry and paint use the existing installed-panel appearance check, not component snapshots. |
| D3: exact new-step retry, outline-only retry and retained material; deliberate edition change | [Mounted step window](../../tests/client/step-window.test.tsx#L488-L625) and [material retry](../../tests/client/step-material.test.tsx#L597-L647). Keep existing covered read rules; add focused cases only for changed behavior. A regression in region placement belongs to the material or outline view, not a new route owner. |
| D4: document semantics, safe code and source, reachable Next | [Mounted step material](../../tests/client/step-material.test.tsx#L145-L235) for native projection and safe links; [existing browser appearance](../../tests/e2e/text-step-appearance.ts#L21-L73) for centre line, prose limit, local scroll and full lower content with the Russian fixture. Failures belong to the material view or its scoped lesson styles. |
| D5: image locality and geometry | [Mounted image and source checks](../../tests/client/step-source-image.test.tsx#L344-L462) prove exact authorized Retry and retained alt, caption, source and surrounding text; figure and lesson styles own failures. On the existing disposable browser page, measure the figure, text below it, Next, shared edges and scroll before, during and after a held or failed image load. For known dimensions show no displacement on load; for an unknown size record the actual shift and bounded fallback, not an exact-height assertion. |

Reuse the [Russian fixture from DSL-79](../dsh-learn-roadmap-79/issues/01-russian-reading-fixture.md#L43-L48)
with six markers, full Russian prose, two code blocks and the image. Keep the real zero state;
use the existing [scoped browser read-control boundary](../../tests/e2e/russian-reading-route.ts#L86-L173)
for exact delayed/failed outline and step reads and test-only zero/filled projections. Prior synthetic
progress was list-only. Provide a real visible witness below the held/failed image and its source
through the same fixture/test boundary, not a new learner record or a change to `getStep` output.
Use existing image load/error control in the mounted suite and the same page-local browser boundary
for the exact, already issued image read. The existing unary RPC helper does not intercept that file
response. If the required browser evidence cannot be obtained within those existing boundaries,
report the exact missing witness before approving an implementation ticket; do not substitute a
mounted check for the geometry gate or add an unapproved seam.

At product check, compare exact same-width, same-state Russian base Light pairs at 300/480/640/1440
and exercise base Dark and approved `dsh-claude-style` Light/Dark on the installed build. Keep separate
hover, keyboard focus and pressed observations, with geometry before/during/after and one indicator
per read. Exercise fast clicks, Back, resize and reduced motion; record actual axe and contrast results.
Record an unavailable theme or board as unavailable, not passed. A change-specific geometry check is
not a repeated vendor or DSL-79 acceptance run. Apply the [project verification rules](../../WORKFLOW.md#required-checks)
and [design acceptance](../../docs/agents/design-acceptance.md#steps), keeping the aggregate lock and
the exact hosted final gates once the restored CI rules land on `main`.

## Out of Scope

- Shared frame, shared loading/route changes, library and pager (80), About and standalone program
  composition (81), broader motion (84/85) and all-screen theme acceptance (86).
- Video/formulas (10), study writes (11), durable continuation/preferences (12), practice and scoring
  (21 and later), quotes (41), new file/source API or new renderers. No inert controls, prototype
  footer, two bottom outline icons or «Помощь»; the [NAV-51 recommendation](../../docs/business-logic/owner-questions.md#вопрос-50)
  applies to this Task without changing the project question's status.
- No changes to Penpot, the fixture's production equivalents, real learner data or the lasting stand.
  No stand start, reservation or product test is part of publishing this specification.

## Current Design Evidence Debt

Dot and the final design reviewer must verify the live identities, widths, structure and relevant
states, retain current board-correlated PNGs and compare with the actual installed candidate for
**all 12**. The historical references are not accepted as current pixels even if the state names
match. No new Penpot access attempt is part of this step. There is no open product question on the
independent scope; the unresolved item is current evidence. A genuine contradiction goes to the
owner before implementing the affected correction.

| Width | Exact indexed state | Board ID |
| --- | --- | --- |
| 300 | `02 Errors / Error / program21 / navigation / 300 / Full content` | `cce83b1c-a731-8066-8008-f1042ed7ffa1` |
| 300 | `02 Errors / Error / program22 / navigation / 300 / Full content` | `cce83b1c-a731-8066-8008-f1042ed7c141` |
| 300 | `03 Recovery / Recovery / program21 / navigation-restored / 300 / Full content` | `cce83b1c-a731-8066-8008-f1042ed7fef0` |
| 300 | `03 Recovery / Recovery / program22 / navigation-restored / 300 / Full content` | `cce83b1c-a731-8066-8008-f1042ed7c090` |
| 480 | `02 Errors / Error / program21 / navigation / 480 / Full content` | `6355b972-e08b-8059-8008-f104ef884d6b` |
| 480 | `02 Errors / Error / program22 / navigation / 480 / Full content` | `6355b972-e08b-8059-8008-f104ef884f0b` |
| 480 | `03 Recovery / Recovery / program21 / navigation-restored / 480 / Full content` | `6355b972-e08b-8059-8008-f104ef880091` |
| 480 | `03 Recovery / Recovery / program22 / navigation-restored / 480 / Full content` | `6355b972-e08b-8059-8008-f104ef884e5a` |
| 640 | `02 Errors / Error / program21 / navigation / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e8c0808` |
| 640 | `02 Errors / Error / program22 / navigation / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e8c660e` |
| 640 | `03 Recovery / Recovery / program21 / navigation-restored / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e8c0757` |
| 640 | `03 Recovery / Recovery / program22 / navigation-restored / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e8c655d` |
