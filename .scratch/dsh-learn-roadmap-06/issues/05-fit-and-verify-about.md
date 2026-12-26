# 05: Fit the page and use only available destinations

**What to build:** On narrow and wide panels the learner can read About, use its keyboard-accessible controls, and return without losing focus, scroll or selection. The existing disposable product scenario opens the same installed page and observes one confirmed update while it is open.

**Blocked by:** [03 — Read the description and topics safely](03-read-description-and-topics.md) and [04 — Keep About current and recover from read failures](04-keep-about-current.md).

**Group:** 4

**Status:** ready-for-agent

## Inputs

- [Spec D4/D7, AC3/AC10/AC11](../spec.md#implementation-decisions) (51, 66, 74, 81–82) and [screen trace](../spec.md#lib-about-screen-trace) (142–161); [Task scope and testing](../../dsh-learn-roadmap/issues/06-course-about.md#scope) (31–38, 127–139); ABOUT-01–03/11, LIB-20/56, NAV-46. [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (251–267) and [§11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (scenario 13; 441).
- [Task 07 entry](../../dsh-learn-roadmap/issues/07-course-program.md#scope) (37–39), [Task 12 continuation](../../dsh-learn-roadmap/issues/12-continue-where-left.md#scope) (31–36), [window/copy scope](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно) (550–574), [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) (5–13, 17–24) and [DESIGN](../../../DESIGN.md#components) (225–243, 296–325, 344–350, 375–377). Use the current semantic host theme roles and public primitives: Button, SegmentedTabs, Tag, StateDot and MarkdownText where applicable; keep existing library Input and never add a form to About. Add only scoped layout and pieces not supplied by the SDK.
- [Normal stand](../../../README.md#test-stand) (75–103, 105–118), [Task 60 specimen](../../dsh-learn-roadmap/issues/60-write-and-recover.md#scope) (34–37), [existing update and theme flow](../../../tests/e2e/stand.spec.ts#L316-L416) and [one owned fixture command](../../../tests/e2e/library-fixture-change.ts#L38-L68). Keep the existing normal Playwright mode and real installed panel. Do not send the fixture command twice or add another live route to observe it.

## LIB-ABOUT design

Final placement across all states, reusing 01–04's content and state treatments. The narrower layouts stack; the wide layout puts navigation on the left and summary beside description/error. The capture root is [Light 2295](../../dsh-learn-roadmap/screens.md#where-the-designs-are). No prototype strip, fixed board-height viewport, or separate Dark layout.

| State | Board ID | Snapshot path |
| --- | --- | --- |
| `01 Normal / Course 300 / About / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `V300-01/cce83b1c-a731-8066-8008-f1042ed81b2c.png` |
| `Loading / about / 300 / page1` | `f66d7d1d-7e5f-802a-8008-f3095a3fd23a` | `V300-11/f66d7d1d-7e5f-802a-8008-f3095a3fd23a.png` |
| `02 Errors / Error / about / description / 300 / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b6e` | `V300-03/cce83b1c-a731-8066-8008-f1042ed81b6e.png` |
| `01 Normal / Course 480 / About / Full content` | `6355b972-e08b-8059-8008-f104ef885052` | `V480-01/6355b972-e08b-8059-8008-f104ef885052.png` (geometry; text from 640) |
| `Loading / about / 480 / page1` | `f66d7d1d-7e5f-802a-8008-f30a5755283b` | `V480-05/f66d7d1d-7e5f-802a-8008-f30a5755283b.png` |
| `02 Errors / Error / about / description / 480 / Full content` | `6355b972-e08b-8059-8008-f104ef885094` | `V480-03/6355b972-e08b-8059-8008-f104ef885094.png` |
| `01 Normal / Course 640 / About / Full content` | `6355b972-e08b-8059-8008-f1051e8c6755` | `V640-01/6355b972-e08b-8059-8008-f1051e8c6755.png` (text reference) |
| `Loading / about / 640 / page1` | `f66d7d1d-7e5f-802a-8008-f30b265b4dc2` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b265b4dc2.png` |
| `02 Errors / Error / about / description / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e8c6797` | `V640-03/6355b972-e08b-8059-8008-f1051e8c6797.png` |
| `01 Normal / Course 1440 / About / Full content` | `f8154918-27cf-80ee-8008-f1980f3efcbe` | `V1440-01/f8154918-27cf-80ee-8008-f1980f3efcbe.png` |
| `Loading / about / 1440 / page1` | `bb65c48f-7d07-8089-8008-f30e7f45a928` | No capture. [Indexed](../../design-preparation-2026-11-17/handoff-state-index.json#L86101-L86108): wide header and closest captured skeleton, not a pixel match. |
| `02 Errors / Error / about / description / 1440 / Full content` | `f8154918-27cf-80ee-8008-f1980f3efd14` | `V1440-03/f8154918-27cf-80ee-8008-f1980f3efd14.png` |

**Expected changes:** `packages/learn/src/client/library/{about-page.tsx,about-content.tsx,about-content-copy.ts,about-styles.ts}` and `packages/learn/src/client/panel.tsx` only for shell placement, actual action wiring if present, and local layout. `tests/client/library/about-actions.test.tsx`, `tests/e2e/stand.spec.ts`, and a scoped appearance section in `tests/e2e/about-appearance.ts` if needed; reuse the current owned update helper. No Host/read-contract or fixture mutation. Forecast: about 24–32 KB of document inputs, 7–9 code inputs and about 250–330 changed lines in 6–8 files. Do not add a stylesheet or helper just to meet a size count.

**Test seams and failure owners:** In `apply(ctx)`, substitute target availability, assert the three program actions reach one same-course destination, and assert absence when unavailable; test Continue eligibility separately. Wrong gates/control dispatch → `packages/learn/src/client/library/about-page.tsx` or `packages/learn/src/client/library/about-content.tsx`. In the later authorized ordinary Playwright scenario, real responsive arrangement, width, focus, contrast or scroll failures change `packages/learn/src/client/library/about-styles.ts` or `packages/learn/src/client/panel.tsx`; failed confirmed updates change the existing request/event owners, `packages/learn/src/client/library/window.ts` or `packages/learn/src/client/watch-changes.ts`. Observe only the matching normal `getCourse` reply and allowlisted response facts. Do not log request metadata, add a test-only API, or send an extra RPC merely to prove the update. Run no stand in planning; implementer checks the scenario in the offline workflow, the real product run belongs to step 6.

## Acceptance criteria

- [ ] Keep the title opening About regardless of order with 07. When the actual program destination is present, «Содержание», «Содержание курса» and «Подробная программа» all target that same course program where their region is shown. Otherwise offer no program control, disabled placeholder or misleading error hint.
- [ ] «Продолжить» appears only if 12's action actually exists and the course can continue; never for a course awaiting diagnosis. Available controls work with keyboard and focus semantics. No action mutates chat, course or last place merely by opening About.
- [ ] Show the stacked and wide layouts according to actual panel width at the four design samples, with wrapping of long titles/topics and scroll to the full description. Resize neither remounts the selected course nor loses existing focus or scroll. Preserve the region and action differences between ready, loading and error; omit the prototype strip.
- [ ] The assembled page uses semantic host style in base and `dsh-claude-style` Light/Dark, with visible keyboard focus, at least 3:1 essential border/focus contrast and no axe-core violation. Compare with the 11 available Light captures within their documented limits; claim no raster parity for 1440 loading or Dark.
- [ ] Extend the existing normal product scenario: open the Task 60 sample through the installed About entry, observe the initial public `changeNumber`, perform the existing one fixture change while About is open, and observe a fresh same-course reply with the new number without reload. Return to the preserved library. The fixture changes lesson text, so do not assert a changed About label; retain library and theme coverage, without another fixture write, a model or owner data.
