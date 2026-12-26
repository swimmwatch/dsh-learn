# 09: Show status in course rows and cards

**What to build:** On a successfully loaded list, the learner can read real course progress, points and formal passing at a glance, identify a course awaiting diagnosis or one that cannot be read, and see no action without a destination. «Моё обучение» can render the supplied recent-activity cards without hiding their courses in the list.

**Blocked by:** [08 — one live window](08-keep-one-window-live.md).

**Group:** 5

**Status:** ready-for-agent

## Inputs

- [Spec D4–D5/D8 and visual trace](../spec.md#implementation-decisions) (54–56, 62, 82, 132–145); [LIB rules and row data](../../../docs/business-logic/library-and-navigation.md#12-правила) (36–77, 101–118, 135–136); [PASS](../../../docs/business-logic/attempts-scores-progress.md#порог-и-формальное-прохождение) (187–190); [response](../../../docs/contracts/reading.md#listcourses) (161–184); [accepted row treatment](../../dsh-learn-roadmap/issues/05-course-library.md#decided-by-dot) (181–183). LIB-09/11/14–23/41/47–56, COURSE-101.
- [DESIGN](../../../DESIGN.md#components) (198–243, 296–307, 344–350, 375–377); [screen inventory](../map.md#light-state-inventory) (`LIB-LIST`); existing Client composition seam [test](../../../tests/integration/client-module.test.ts) (42–76, 103–129) and 08's completed render/state handoff.

**Design:** `LIB-LIST` row/card part at 300/480/640/1440. S1 `01 Normal / S1 — Моё обучение / Full content`: `V1440-01/56dfeee2-bda7-806c-8008-f105dc76d30c.png`; completed `01 Normal / Courses 640 / Completed / Full content`: `V640-01/6355b972-e08b-8059-8008-f1051e8c67be.png`. References C-01 `C-01/585ce1b5-f426-8075-8008-ea6578962a9c.png`, C-02 `C-02/e24280e9-9035-8039-8008-ea7c612156f9.png`, C-08 `C-08/e24280e9-9035-8039-8008-ea90718418f7.png`, and C-13 `C-13/e24280e9-9035-8039-8008-eaad05c12691.png` for status only. No full diagnostic-wait or partial-progress-passed board; use the approved existing-row treatment.

**Expected changes:** Client library row/card renderer and its co-located styling/copy under `packages/learn/src/client/library/`, and `tests/client/library/course-items.test.tsx`. Consume 08's native primitive import contract without changing its tooling. Do not edit the recovery renderer, its tests, view navigation, or state controller; parent integrates shared registration/dictionaries once if needed. Forecast: about 21 KB docs, 5–7 code inputs, about 280–320 changed lines in 5–6 files.

**Test seam:** Existing composed Client with typed list responses and real public DSH primitives; use our synthetic rows for nonzero metrics and cards, not fabricated production data or a new LastPlace writer.

## Acceptance criteria

- [ ] A row shows its title, fallback icon when absent, materials progress and points separately. The completed example below 100% still shows «Формально пройден»; a 100% row below threshold shows «Порог пока не достигнут» and the threshold. No color-only distinction or new status screen.
- [ ] A waiting recipient gets «Ждёт диагностики» and the LIB-56 chat instruction with the course name, but no diagnostic control or «Продолжить». No unsupported title/About/Continue control appears even if the terminal RPC item is eligible for a later action.
- [ ] A damaged/newer record is separately readable as «Курс не читается» or «Обновите DSH Learn» with any proven title, and is not actionable or counted as a normal item. The summary remains available even when no healthy matching course exists.
- [ ] The two or fewer supplied «Моё обучение» cards retain their matching list rows; missing lesson/activity facts stay absent. Layout uses host font, semantic tokens, SVG icons and Russian/English copy, with no draft, Help, or chat controls.
