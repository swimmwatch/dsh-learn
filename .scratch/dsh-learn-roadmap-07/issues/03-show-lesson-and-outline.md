# 03: Show the lesson frame, markers and outline

**What to build:** On selecting a prepared lesson, show its header and step markers and let the learner navigate the course via a responsive outline. The reading frame stays present when navigation fails; only the outline contains its error and retry.

**Blocked by:** [02 — program page and reading selection](02-open-course-program.md), for the real selected lesson, window intents and panel route.

**Status:** ready-for-agent

## Inputs

- [Specification D4/D6 and stories 10–16, 19, 23](../spec.md#L46-L48) (26–32, 35, 39, 46, 48); [Task UI scope and criteria](../../dsh-learn-roadmap/issues/07-course-program.md#L29-L39) (29–39, 54–68, 128–140); [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (251–267).
- [NAV lesson, outline and responsive rules](../../../docs/business-logic/library-and-navigation.md#L271-L299), [outline error/retry and current step](../../../docs/business-logic/library-and-navigation.md#L305-L326), [marker completion](../../../docs/business-logic/library-and-navigation.md#L355-L363), [lesson/marker DTO](../../../docs/contracts/entities/course.md#L750-L779).
- [Design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) (5–13); [DESIGN navigation and progress](../../../DESIGN.md#navigation) (198–237, 335–350, 375–377); [handoff on input, contrast and focus](../../design-workflow-2026-11-12/final-handoff.md#L259-L272); [approved snapshot decisions](../spec.md#L54-L78).
- Existing [panel](../../../packages/learn/src/client/panel.tsx#L29-L109), [locale](../../../packages/learn/src/client/locale.ts#L1-L26), [window snapshot/subscription](../../../packages/learn/src/client/library/window.ts#L85-L164), [mounted-panel test seam](../../../tests/client/mounted-panel.ts#L121-L155), [axe helper](../../../tests/client/axe.ts#L8-L12); consume 02's real route and intents. Use the existing components and layout tokens, not a second UI kit.

## Screens and snapshot paths

Paths are relative to the read-only [Light 2295 root](../../dsh-learn-roadmap/screens.md#where-the-designs-are) (7–12). Use the [canonical state names](../spec.md#scenario-and-design-coverage) (54–60).

| State | 300 px | 480 px | 640 px | 1440 px |
| --- | --- | --- | --- | --- |
| `NAV-PROGRAM`: `Program 2.1` | `V300-03/cce83b1c-a731-8066-8008-f1042ed7969b.png` | `V480-03/6355b972-e08b-8059-8008-f104ef883fe0.png` | `V640-03/6355b972-e08b-8059-8008-f1051e8c06a6.png` | Use wide frame geometry below and tree shape from 640 |
| `NAV-PROGRAM`: `Program 2.2` | `V300-03/cce83b1c-a731-8066-8008-f1042ed7ffdf.png` | `V480-03/6355b972-e08b-8059-8008-f104ef884da9.png` | `V640-03/6355b972-e08b-8059-8008-f1051e8c0846.png` | Same wide layout with 2.2 current |
| `NAV-ERROR`: `program21 / navigation` | `V300-04/cce83b1c-a731-8066-8008-f1042ed7ffa1.png` | `V480-04/6355b972-e08b-8059-8008-f104ef884d6b.png` | `V640-05/6355b972-e08b-8059-8008-f1051e8c0808.png` | `V1440-06/56dfeee2-bda7-806c-8008-f105dc772764.png`: `text / navigation-only / 1440`, outline/error and lesson chrome only |
| `NAV-ERROR`: `program22 / navigation` | `V300-05/cce83b1c-a731-8066-8008-f1042ed7c141.png` | `V480-04/6355b972-e08b-8059-8008-f104ef884f0b.png` | `V640-06/6355b972-e08b-8059-8008-f1051e8c660e.png` | Same wide layout with 2.2 current |
| `NAV-RESTORE`: `program21 / navigation-restored` | `V300-05/cce83b1c-a731-8066-8008-f1042ed7fef0.png` | `V480-05/6355b972-e08b-8059-8008-f104ef880091.png` | `V640-07/6355b972-e08b-8059-8008-f1051e8c0757.png` | No board: wide frame plus recovered 640 tree |
| `NAV-RESTORE`: `program22 / navigation-restored` | `V300-06/cce83b1c-a731-8066-8008-f1042ed7c090.png` | `V480-05/6355b972-e08b-8059-8008-f104ef884e5a.png` | `V640-07/6355b972-e08b-8059-8008-f1051e8c655d.png` | No board: wide frame plus recovered 640 tree |

`C-11` states `Module · expanded`, `Module · collapsed`, selection and narrow keyboard focus use `C-11/e24280e9-9035-8039-8008-eaad0591e88d.png` (no breadcrumbs or step rows). C-13 `C-13/e24280e9-9035-8039-8008-eaad05c12691.png` informs progress, not new actions. Treat Dark as a semantic role comparison, not a complete captured state set.

## Expected files

Under `packages/learn/src/client/`: `reading/lesson-frame.tsx`, `reading/outline.tsx`, `reading/lesson-copy.ts`, with small changes to `panel.tsx` and `locale.ts`; test in `tests/client/lesson-frame.test.tsx`. Keep layout and DOM focus in the reading view; retain the window inputs/commands from 02 and do not edit the activity stream or window read controller. Plan about 25–32 KB of document inputs, six code inputs and about 300–340 changed lines across six files.

## Acceptance criteria

- [ ] Render real lesson title, completion count and earned points, and only SVG step markers in the bar; the current marker is apparent, completed markers show a check but retain kind in the accessible name, and every marker selects its own stable step ID by keyboard or pointer without a write.
- [ ] The outline shows the course title, pin, segmented progress and module side indicators. Show modules and lessons, highlight the current lesson and identify its collapsed module, expand modules initially, and show unprepared captions without lessons; no step rows, breadcrumbs, inert footer icons or prototype controls. Long titles wrap.
- [ ] Use panel width, not monitor width. The beside-step menu and pin reflect and change the same in-memory preference; the overlay never opens on its own, opens from the named menu, closes on lesson choice and leaves that preference unchanged. Resize preserves IDs, input and focus; return from the overlay lands at the relevant control. «Моё обучение» remains reachable at the right of the lesson bar.
- [ ] Render a local outline error with retry when the window reports it; preserve the lesson header/markers/current frame. Recovery renders the same current lesson, not a last place. Keep keyboard focus, accessible names and semantic colors; no duplicate spinner for a local control. The mocked stream scenario triggering these states is exercised in 04 after group integration.
- [ ] Through `apply(ctx)` with supplied `ProgramView` values, check the header, completion/partial progress, marker intent, outline structure and keyboard behavior. Markup, sizing or marker failures change `reading/lesson-frame.tsx`; outline/pin/focus failures change `reading/outline.tsx` or `panel.tsx`; label failures change `reading/lesson-copy.ts`. Later use actual browser widths and theme roles; do not infer runtime parity from PNGs.
