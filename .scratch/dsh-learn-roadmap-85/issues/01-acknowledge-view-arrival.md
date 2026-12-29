# 01: Acknowledge a new panel destination

**What to build:** When the learner moves between the library, «О курсе», the program and a text
lesson, acknowledge the changed region without delaying the destination, focus, scroll restoration
or the next eligible action. Back and cross-lesson Next use the same presentation rule.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

## Inputs

- [Spec US01–US07, US17 and US19–US21](../spec.md#L28-L48), [D1–D2](../spec.md#L52-L71) and
  [interruption/reduced motion](../spec.md#L86-L95); [verified theme roles and SDK boundaries](../../dsh-learn-roadmap/issues/85-panel-transitions.md#L83-L87).
- [LIB-24/LIB-28](../../../docs/business-logic/library-and-navigation.md#L79-L98),
  [ABOUT-03](../../../docs/business-logic/library-and-navigation.md#L177-L184),
  [NAV-06](../../../docs/business-logic/library-and-navigation.md#L249-L258),
  [NAV-21–22](../../../docs/business-logic/library-and-navigation.md#L275-L289) and
  [motion rules](../../../DESIGN.md#L375-L383).
- [Existing route keys, return anchors and focus](../../../packages/learn/src/client/panel.tsx#L30-L148),
  [lesson/Program/About composition](../../../packages/learn/src/client/panel.tsx#L355-L491) and
  [shared scrollport/view composition](../../../packages/learn/src/client/panel.tsx#L492-L573).

## Boards and states

- `LIB-LIST`: `LIST-ALL-1`, `LIST-MY-1` and the `LIST-*-2` return contexts, plus the same registered
  ready list families at each width. [All 28 IDs and PNG roots](../map.md#board-paths-and-state-registry).
  For example, `A80/cce83b1c-a731-8066-8008-f1042ed81bf4.png` is the approved 300 All-first-page
  original: shared header/search and pager above rows. Do not copy the prototype footer or change the
  origin on Back.
- `LIB-ABOUT` ready `01 Normal / Course <w> / About / Full content` and `NAV-PROGRAM` ready standalone
  `01 Normal / Sidebar <w> / 02 syllabus / Full content`, or `01 Normal / S2 — Программа курса / Full content`
  at 1440. [All exact About/Program IDs and paths](../map.md#board-paths-and-state-registry);
  `A79/f8154918-27cf-80ee-8008-f1980f3efcbe.png` and
  `A79/56dfeee2-bda7-806c-8008-f105dc774f0a.png` show the wide rail separated from description/summary
  or program structure. Retain the shipped destination layouts and known context.
- `TEXT-STEP` ready `01 Normal / Sidebar <w> / 03 text / Full content` at 300/480/640 and the two
  1440 `S3 — Текстовый шаг` originals (with and without outline). [Exact states and paths](../map.md#board-paths-and-state-registry).
  `A79/56dfeee2-bda7-806c-8008-f105dc76d4eb.png` shows the lesson strip and separate material area;
  this slice owns arrival, not opening the outline or material readiness within the lesson.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/panel.tsx` (import/style mount and view-arrival
  presentation at the current composition only), `packages/learn/src/client/panel-motion.ts` (new,
  small shared region-effect policy), `tests/client/library/about-navigation.test.tsx` and
  `tests/e2e/russian-design-about-program.ts` (arrival/return witness only). About 170–240 changed
  lines in four files. The shared policy is the reusable output for 02–04. Keep current
  selection/anchor/read owners; no route, wait state or native-control styles.
- If route/input/focus behavior fails, the owned boundary is `panel.tsx`. Extend the existing
  [mounted return and copy-local focus case](../../../tests/client/library/about-navigation.test.tsx#L340-L535)
  only for a changed behavior not already witnessed: same addressed origin and current destination,
  immediate eligibility, and no focus theft after a competing action. Reuse mounted [material
  Next/return](../../../tests/client/step-material.test.tsx#L395-L455) and the existing delayed Next
  witness rather than duplicating their rules.
- If presentation fails, `panel-motion.ts` owns it. Extend the existing
  [About/Program return geometry witness](../../../tests/e2e/russian-design-about-program.ts#L965-L1080)
  as needed on the installed fixture to compare common positions and scroll before, during and after
  a route change, with actual pointer/keyboard and an immediate next input. Observe brief paint
  and reduced motion in the panel, not native theme CSS in isolation. Keep installed execution for
  the authorized coordinator check; no ticket stand start or vendor-only test.

## Acceptance criteria

- [ ] One small Learn-owned policy uses the verified DSH duration and easing roles. Paint is limited to the changed view region; no second router, hidden interactive copy, remount solely for motion, or added waiting/geometry.
- [ ] Library ↔ About ↔ program ↔ lesson and the existing Back and cross-lesson Next logic commit immediately. Common rails, heading areas and scrollport do not move because of motion; the existing return restores its view, query, page and usable row.
- [ ] Keyboard and pointer keep the existing modality, focused destination/opener and immediate action eligibility. Leaving or rapidly replacing a view cannot restore it, steal focus or continue its effect.
- [ ] Reduced motion shows the same destination, input and scroll/focus outcome immediately, including when reduced motion takes effect during a transition. The existing chat remains untouched.
