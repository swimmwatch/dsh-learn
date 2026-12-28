# 01: Seed the shared Russian reading fixture

**Status:** ready-for-agent

**Blocked by:** none within this Task. Group 1; resolve before any panel code.

## Inputs and ownership

- [Spec D1, S1 and verification point 1](../spec.md#L24-L29), [Task scope and criterion](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L29-L35), [fixture verification](../spec.md#L81-L84).
- [List data and paging](../../../docs/contracts/reading.md#L108-L175), [About data](../../../docs/contracts/reading.md#L274-L295), [program structure](../../../docs/contracts/reading.md#L388-L412) and [ABOUT-12](../../../docs/business-logic/library-and-navigation.md#L181-L194).
- [Stand opt-in](../../../scripts/stand/sample-course.ts#L18-L31), [guarded fixture entry](../../../tests/fixtures/sample-course/index.ts#L20-L65), [Russian baseline samples](../../../tests/fixtures/sample-course/sample.ts#L106-L162), [owned seed](../../../tests/fixtures/sample-course/reading-fixture.ts#L438-L550). Preserve legacy fixtures used by existing checks.

| Rule | Work |
| --- | --- |
| D1, LIB-39 | One deterministic opt-in fixture for 79–82. Include actual multi-page list and a short last page from the current contract, not one exact mock response per board. |
| ABOUT-06–08, ABOUT-12 | Board-matching Russian full About plus confirmed counts; unstarted is not in preparation. |
| NAV-19–21, PRD §11.4/14/17 | Maintain separate seeded activity, progress, points and readiness; real structure and full lesson. No scoring or learner-data changes. |

## States and board files

Resolve paths as [the map](../map.md#evidence-paths-and-board-ownership) defines. Inspect `LIB-LIST` `Courses 1440 / All` and its page 2 (`f8154918-27cf-80ee-8008-f1980f3efdee`, `53b4c305-be1e-8076-8008-f1b359addf02`), `S1 — Моё обучение` (`56dfeee2-bda7-806c-8008-f105dc76d30c`), `LIB-ABOUT` full description (`f8154918-27cf-80ee-8008-f1980f3efcbe`), `NAV-PROGRAM` full course (`56dfeee2-bda7-806c-8008-f105dc774f0a`) and `TEXT-STEP` full text (`56dfeee2-bda7-806c-8008-f105dc76d4eb`). These provide rows/activity, the full About text, prepared/unprepared modules and lesson 2.1 through Next. No deferment of these inputs; the missing wide variants remain a final-review debt, not grounds to invent fixture details.

## Expected files and checks

Own only the disposable sample under `tests/fixtures/sample-course/`: expect `sample.ts`, `reading-fixture.ts`, an adjacent fixture data file if justified, `publication.ts` or `index.ts` only if needed for existing opt-in composition, and the [existing fixture integration](../../../tests/integration/reading/sample-course.test.ts#L175-L213). Keep shared read API, production defaults, activation guards and schema untouched. One independent ordinary readback through initialized fixture ports covers counts, text, ready/unready and the list range; use existing guard cases rather than duplicating storage or provider behavior. The coordinator verifies the already loaded data on disposable port `43182`; implementer starts no stand. Large board text is data, not a reason to split one behavior or compress code to the size guide.

## Acceptance criteria

- [ ] One opt-in seed is reusable by 79–82; default production/other stand paths and existing fixtures keep their behavior.
- [ ] Using normal list reads, exercise in-progress and completed categories, synthetic recent activity, zero and nonzero tracks, a real second page and a short last page. Totals/order and progress/points follow the contract rather than a board page size.
- [ ] The single course title and full About text match the inspected Russian course; the native read exposes six modules, four prepared, 18 prepared lessons, 108 steps, 60/100 threshold, 16% material and 18 points in their separate fields.
- [ ] Lesson 2.1 has six step markers and full readable material through Next, including short and long code and a harmless synthetic image. Seed remains isolated and changes no learner data.
- [ ] Record one fixture-only readback with owned files and independent expected literals. Resolve 01 before any panel code.
