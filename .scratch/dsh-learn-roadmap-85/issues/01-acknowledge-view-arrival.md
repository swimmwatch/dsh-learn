# 01: Acknowledge a new panel destination

**What to build:** When the learner moves between the library, «О курсе», the program and a text
lesson, acknowledge the changed region without delaying the destination, focus, scroll restoration
or the next eligible action. Back and cross-lesson Next use the same presentation rule.

**Blocked by:** None (can start immediately).

**Status:** resolved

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
  presentation at the current composition only), `packages/learn/src/client/library/panel-motion.ts`
  (new, small shared region-effect policy), `tests/client/library/about-navigation.test.tsx` and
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

## Comments

### Implementer self-check — 2026-12-29 UTC

Scope: G1 ticket 01 only. Checked source and witness commit `e3684bcbb3e1be658fe79e262c4a22eac9fb9540`
on integration base `04170b0c598bba7dcbbdd9281829c9b734cf6466`, with frozen dependencies. The status
and acceptance boxes are unchanged; the coordinator owns review, the corrected group pass and the
installed check. No stand, browser execution, Penpot, or aggregate ran here.

| Rule | Owner if it fails | Smallest witness and what it proves |
| --- | --- | --- |
| D1, US19–20, DESIGN motion, verified theme roles: one brief Learn-owned paint; no copied duration, row/menu effect, or second platform owner | [`panel-motion.ts`](../../../packages/learn/src/client/library/panel-motion.ts#L1-L42) | Source and type/lint pass: one CSS background keyframe reads inherited DSH timing and targets the existing region. The [installed arrival witness](../../../tests/e2e/russian-design-about-program.ts#L961-L1062) samples non-neutral paint and computed timing on the restored list; runtime **deferred**. |
| D2, US01–02, ABOUT-03: enter About, then return to the exact library view, query, canonical page, scroll and usable row without remounting it for motion | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L76-L125), [arrival placement](../../../packages/learn/src/client/panel.tsx#L306-L314) | Mounted [copy-local back](../../../tests/client/library/about-navigation.test.tsx#L430-L570) checks immediate paint placement, retained search DOM, exact page and restored offsets. Mounted [superseded-query return](../../../tests/client/library/about-navigation.test.tsx#L336-L428) keeps the actual retained row and request; no additional list-read case. |
| US03–04, D2: eligible About actions go to standalone Program, eligible lesson opens immediately under existing reads, and returning restores Program scroll and opener (or its existing fallback) | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L290-L355) | Mounted [`About Content opens one pending program`](../../../tests/client/program-page.test.tsx#L141-L179), [prepared lesson](../../../tests/client/program-page.test.tsx#L217-L249), and [material retry and Back](../../../tests/client/step-material.test.tsx#L395-L459) check the existing address, immediately eligible controls, and restored origin. Shared rail and scroll geometry in the [installed Program witness](../../../tests/e2e/russian-design-about-program.ts#L1150-L1180) is **deferred**. |
| US05, NAV-06 and NAV-21–22: marker/intra-lesson Next remain navigation only; cross-lesson Next uses the committed lesson arrival, no stale pending destination and no progress write | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L135-L156), [existing Next and marker wiring](../../../packages/learn/src/client/panel.tsx#L420-L452) | Mounted [Next crosses the lesson](../../../tests/client/step-window.test.tsx#L383-L435), [skips and Program return](../../../tests/client/step-material.test.tsx#L464-L486), and the unchanged material interface. Reuse the [installed held-Next control](../../../tests/e2e/russian-reading-route.ts#L242-L312) for runtime; no new native control, write, progress markup or derived metrics. |
| LIB-24/28, D2/D4, US17: leave retained results/read delays with the read owner and retire obsolete paint on a new view, step, competing list input, layout width change or hidden copy | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L306-L314), [`panel-motion.ts`](../../../packages/learn/src/client/library/panel-motion.ts#L17-L70) | Mounted [superseded-query return](../../../tests/client/library/about-navigation.test.tsx#L336-L428) and [copy-local Back with competing search](../../../tests/client/library/about-navigation.test.tsx#L430-L570); new search cancels the just-returned list paint and keeps focus. Same-node replacement and resize cleanup are inspected in source; installed animation/layout evidence is **deferred**. |
| US06–07, D2/D4: pointer and keyboard keep the current focus rules, with no keyboard ring after a pointer return, no delayed refocus, and an eligible next action during paint | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L263-L314) | Mounted [copy-local back](../../../tests/client/library/about-navigation.test.tsx#L430-L570) and [keyboard Program](../../../tests/client/program-page.test.tsx#L181-L216) cover the existing focus ownership and no theft. The [existing return witness plus real Enter during paint](../../../tests/e2e/russian-design-about-program.ts#L1040-L1138) tests real modality and input without awaiting animation; **deferred**. |
| D4, US19: prefer no motion before entry or while one is already active; keep the same destination, focus, scroll and input, with no replay on enabling motion | [`panel-motion.ts`](../../../packages/learn/src/client/library/panel-motion.ts#L6-L15), [preference and cleanup](../../../packages/learn/src/client/library/panel-motion.ts#L28-L70) | [Installed return witness](../../../tests/e2e/russian-design-about-program.ts#L1040-L1065) switches the live preference during About arrival, takes keyboard Back with motion off, and checks geometry and no reactivation. Static validation **passed**; installed execution **deferred**. No vendor-only animation test. |
| US21, ABOUT-04, SDK boundary: keep chat untouched; no host DOM, mount, routing or SDK changes | [`panel.tsx`](../../../packages/learn/src/client/panel.tsx#L483-L533) | Scoped diff leaves plugin registration and chat untouched; mounted [copy-local Back](../../../tests/client/library/about-navigation.test.tsx#L450-L527) keeps the external Chat button's focus across hide/return. The fixture does not establish a running chat/draft result. |

#### Board/change boundary

Opened all 41 exact ready originals in the task inventory before edits: `LIB-LIST` (28, rows 15–42),
`LIB-ABOUT` (4, rows 3/6/9/12), standalone `NAV-PROGRAM` (4, rows 85/88/91/94) and `TEXT-STEP` (5,
rows 101/104/107/110/111). Source comparison preserves these observable boundaries:

| Board detail or controls | Comparison with this patch |
| --- | --- |
| Library rail/tabs, title/search; approved pager before rows; existing cards, rows, scales and About opener | Library heading/search and navigation stay outside the painted list; the pager and rows keep order and the controls keep their own paint and geometry. Historical page-2 footer positions are not copied. The mounted exact-origin cases exercise Back and the competing search. |
| About course rail/Back and course heading, selected Description/Content action, known summary and description/topics | Only the body backdrop paints; rail, action, summary and heading are unchanged. The existing wide Base appearance and rail witness plus its arrival extension are the installed comparison points. |
| Standalone Program identity, Back and heading; module/lesson rows and counts | Only the structure backdrop paints. Module order, row eligibility and metrics stay with the unchanged Program owner. Existing Program return checks compare common positions with About. |
| Lesson strip and markers, progress and optional adjacent outline, text/code and Next/Back | Only material background can acknowledge a cross-lesson change; strip, outline, headings, Next/Back controls and confirmed progress keep their owners. No intra-lesson arrival was added. |

Historical DSL-81 [About/Program comparison and rail receipts](../../dsh-learn-roadmap-81/map.md#first-product-recheck--accessibility-still-open)
are useful context for the settled composition, not the G1 candidate; no matching installed G1 pair
was available in the approved evidence. Board stills cannot establish timing, true hit testing,
motion preference, contrast or focus. The coordinator must capture the installed frames and neutral
pairs, and compare the affected widths and themes before claiming an installed pass.

#### Focused receipts

All retained stdout, stderr and numeric exits are under this ticket worktree's ignored
`.local/task-runs/dsh-learn-roadmap-85/` as `<receipt>.stdout`, `<receipt>.stderr`, and `<receipt>.status`.
Commands below ran in the ticket root; file paths are relative to that root.

- `install`: `pnpm install --frozen-lockfile`, 0 on the integration base. `arrival-red` and
  `arrival-red-after-prepare`: `pnpm exec vitest run --project client tests/client/library/about-navigation.test.tsx -t 'preserves the filtered page'`,
  both 1 before test collection (missing `dsh-learn/remote`); `prepare-rpc` (`pnpm run prepare:rpc-protocol`, 0)
  alone was insufficient. `build-baseline` (`pnpm run build`, 0) supplied the generated test dependency.
- `arrival-red-built`: the same mounted command on the built base plus test assertion, 1 because the
  committed About body had no arrival paint marker. `competing-search-red`: the same command after
  the initial paint implementation plus competing-input assertion, 1 because list paint survived the
  new search. Both now pass in `mounted-navigation-final`.
- `mounted-navigation-final`:
  `pnpm exec vitest run --project client tests/client/library/about-navigation.test.tsx tests/client/step-material.test.tsx tests/client/step-window.test.tsx tests/client/program-page.test.tsx`,
  0, 77/77. These are mounted Learn witnesses, not installed-browser checks.
- `typecheck` (`pnpm run typecheck`) and `lint-focused` (`pnpm exec eslint --max-warnings 0` on the four
  code/test files) first exited 2 and 1 for browser witness types and local lint respectively. The
  checked patch passed both `*-rerun` receipts: static browser module validation and type coverage
  99.81% / 100%; scoped ESLint 0 warnings. `format-focused-rerun` (`pnpm exec prettier --check` on the
  same four files) and `build-candidate` (`pnpm run build`) exited 0.
- `git diff --check` and the staged whitespace check passed. `commit-check-product` (`pnpm run lint:commit`
  with `feat: acknowledge Learn panel route arrivals` on stdin) exited 0.

Next: the coordinator reviews and integrates the ticket, runs the corrected G1 aggregate, and schedules
the installed arrival/return, current-lesson Next, reduced-motion and design checks on the authorized fixture.

### G1 review correction and self-check — 2026-12-29 UTC

Ticket 01 only, on published integration `ae8352008f8eca17d8958b5c72cfb7e4df8bf5b1`.
The local Task tip was already integrated. This table supplements the original acceptance and board
rows above; no status, acceptance box, board composition, theme role, read delay, route, scroll or
focus owner changed. The single additional mounted consumer is `tests/client/step-material.test.tsx`,
which uses the existing typed Program/Step fixtures and mounted panel to observe the material region.

| Review rule | Owner if it fails | Smallest witness and independent outcome |
| --- | --- | --- |
| D2/D4, LIB-24/28, ABOUT-03: same-address accepted projections and competing input retire paint without replay | [`usePanelArrival`](../../../packages/learn/src/client/panel.tsx#L159) | [About changed facts](../../../tests/client/library/about-navigation.test.tsx#L84) observes the confirmed title in the same body with no arrival marker. [Program/material arrival](../../../tests/client/step-material.test.tsx#L463) observes the Program structure and material painting at entry, and no paint as their accepted content replaces the pending projection. The existing filtered return still checks exact page, query, row, focus, scroll and competing search. The displayed list result and rows use their existing snapshot identities; no read changes. |
| D2, US03–05, NAV-06/21/22: the Program structure and material, not their surrounding controls, own entry paint. Within-lesson Next has no arrival; cross-lesson Next paints the new destination | [`usePanelArrival`](../../../packages/learn/src/client/panel.tsx#L159) | The same mounted case checks the selected second marker without paint, then keyboard Next to `Advanced concurrency` with new paint on the very same material element. Older text is absent and the new confirmed excerpt appears. The existing Program and material cases still check immediate eligibility and Program return to the opener; no study or outline changes. |
| D4, NAV-27/28, DESIGN: retire active paint when the scrollport changes width while material stays capped | [`watchArrivalWidth`](../../../packages/learn/src/client/library/panel-motion.ts#L34) | The same mounted case sends a scrollport-only resize (1440→1280, material stays 760) while cross-lesson paint is active. The paint retires before the step reply. The heading keeps focus and scroll stays 137; the confirmed new excerpt arrives on the same element without replay. This simulates the width notification at the mounted seam, not installed layout. |
| D4, US19: toggling reduced motion stops an active arrival, enabling motion on the same About does not replay, and Back under reduced motion still restores the original library | [`panel-motion.ts`](../../../packages/learn/src/client/library/panel-motion.ts#L31), [installed return witness](../../../tests/e2e/russian-design-about-program.ts#L1003) | Uses the same trusted Enter and existing native read hold so a newly accepted About reply cannot mask broken cleanup. Before releasing the hold, verify no paint on the same About after restoring motion, the same focused Back and unchanged scroll. Then release the exact read, turn reduced motion back on and use keyboard Back separately; the original return geometry and focus assertions remain. Static compile only; runtime deferred. |
| D1 and standards: identify the transient paint and cancellation mechanism without assigning it navigation, reads, scroll or focus | [Shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms) | The review recorded the owner in one row (now `client/library/panel-motion.ts`); no other architecture or registration changes. No new export, dependency, wait, DSL-84 control changes or G2 behavior. |

#### Correction receipts

The focused checks used the installed locked dependencies and the six-file correction against
the integration above (binary diff hash `01300e51441dce5126aa9cdc71c88790e29f1d58`, excludes this
comment). Split stdout, stderr and numeric exits are under the ticket worktree's ignored
`.local/task-runs/dsh-learn-roadmap-85/g1-correction/` as `<receipt>.stdout`, `<receipt>.stderr`
and `<receipt>.status`. All commands ran from the ticket root; original receipts were not changed.

- `local-integration`: `git -c core.hooksPath=/dev/null merge --no-edit refs/heads/task-dsh-learn-roadmap-85`,
  0 (already up to date).
- `projection-red`: `pnpm exec vitest run --project client tests/client/library/about-navigation.test.tsx tests/client/step-material.test.tsx -t 'one addressed read|paints Program'`,
  1: obsolete About and Program markers remained after acceptance. `projection-green` first exited 1
  because the test had not flushed asynchronous Next admission; `projection-rerun` exited 0 (2/2).
  `capped-resize-red` and `capped-resize-green`: `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'paints Program'`,
  1 (material marker survived the pane resize) then 0 (1/1).
- `mounted-final`: `pnpm exec vitest run --project client tests/client/library/about-navigation.test.tsx tests/client/step-material.test.tsx tests/client/program-page.test.tsx tests/client/lesson-frame.test.tsx`,
  0, 61/61.
- `static-browser-final` (`pnpm exec tsc -p tsconfig.json`, includes the installed witness) and
  `static-client-final` (`pnpm exec tsc -p tsconfig.client.json`), both 0. First `static-client` exited
  2 for a fixture parameter property; `static-client-rerun` passed after using erasable syntax.
- `lint-focused-final` (`pnpm exec eslint --max-warnings 0`) and `format-focused-final`
  (`pnpm exec prettier --check`) on `packages/learn/src/client/{panel.tsx,panel-motion.ts}`,
  `tests/client/{library/about-navigation.test.tsx,step-material.test.tsx}` and
  `tests/e2e/russian-design-about-program.ts`, both 0. First `lint-focused` exited 1 at the existing
  Panel complexity budget; extracting its arrival effect fixed that. `lint-focused-rerun` exited 1
  on JSDoc for destructured location; the final run passed after moving destructuring into the body.
- `architecture-markdown` (`pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md`), `whitespace`
  (`git diff --check`) and `commit-message` (`pnpm run lint:commit` on `fix: retire superseded Learn panel arrivals`),
  all 0.

No aggregate, build, browser, stand or Penpot ran in this correction. The installed witness proves
neither real paint nor focus/geometry until it runs. The coordinator owns integration and the
corrected aggregate after the review recheck, and the authorized installed/design acceptance.

### Independent G1 review — 2026-12-29 UTC

- Fixed point `04170b0c598bba7dcbbdd9281829c9b734cf6466`, published initial candidate
  `ae8352008f8eca17d8958b5c72cfb7e4df8bf5b1`, corrected candidate
  `4e9856b1548bb53bc290507e3e0c2607a280f9e9`. Two fresh reviewers and the same targeted rechecks
  used `openai-codex/gpt-6.2-sol` / `xhigh` (requested). The implementation and fresh correction
  used `openai-codex/gpt-6.2-sol` / `high` (requested); no route switch.
- **Standards: three major, one minor on the initial candidate; none open after the recheck.** The
  pane-only resize, discriminating Program/material and cross-lesson Next witness, and same-About
  reduced-motion no-replay witness were corrected in the owned sites. The shared-mechanism owner
  was recorded in Architecture as the minor correction.
- **Spec: two major, one minor on the initial candidate; none open after the recheck.** An accepted
  same-address projection and a resize of the capped material's scrollport now retire paint without
  replay. The reduced-motion witness stays on the same About before Back; the related mounted
  Program/cross-lesson evidence gap was closed without changing navigation semantics.
- Both reviewers used matching correction evidence (61 mounted passes and static browser/client
  validation); they did not repeat the aggregate or run the browser. Actual installed paint,
  keyboard/pointer, cross-lesson Next, active resize, and neutral pairs in the required themes remain
  product-check evidence, not an installed pass. The original and correction receipts are retained
  in the Task worktree under `.local/task-runs/dsh-learn-roadmap-85/g1/ticket-01-focused/` and
  `.local/task-runs/dsh-learn-roadmap-85/g1/ticket-01-correction/`.

### G1 integrated gate correction — 2026-12-29 UTC

On integrated `f761838e22b4a5311d3f13378d9a9fa38acb9c63`, the coordinator's locked
aggregate exited 1 at `tests/tooling/source-folders.test.ts:55–57`: the only misplaced source
was `client/panel-motion.ts` (3140 passed, 3 skipped); the offline stage was not reached. The local
integration ref already matched that SHA when verified from this ticket worktree. The module moved
unchanged into `client/library/`, alongside the shared panel styles and read skeleton. The panel
import, architecture, map and ticket path references follow it. Ticket 04's only change is the
path of its planned CSS edit. The approved spec blob remains `359a72ad864ff96141e422a88c64382f03a36bbb`.

| Rule | Owner if it fails | Focused evidence |
| --- | --- | --- |
| Source folders and architecture: put presentation in the existing client owner, no gate change | [`panel-motion.ts`](../../../packages/learn/src/client/library/panel-motion.ts), [import](../../../packages/learn/src/client/panel.tsx#L10-L14), [Shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms) | Unmodified source-folder test reproduces the exact failure before the rename and passes after it; the moved module has the same Git blob. |
| D1/D2, LIB-24/28, ABOUT-03, NAV-06/21/22: paint only a new visible, mounted route; preserve original read, focus, scroll and Next owners | [`usePanelArrival`](../../../packages/learn/src/client/panel.tsx#L166-L188) | One early guard keeps the existing fail-closed check for a missing scrollport. Mounted copy-local Back and Program/lesson cases retain the exact origin, accepted projections and the cross-lesson distinction. No host lookup, casts, scripted focus or new route. |
| D4, US17/19 and DESIGN: stop paint on a reduced-motion change, do not replay, and keep navigation available when a browser capability is missing | [`panel-motion.ts`](../../../packages/learn/src/client/library/panel-motion.ts) | [Mounted About](../../../tests/client/library/about-navigation.test.tsx#L84-L231) checks addressed read and return without a preference query, live preference cancellation, no replay, Back under reduced motion, and that only the matching canceled animation clears paint without moving focus or scroll. Native signals are substituted; no vendor animation is exercised. |
| D4, NAV-27/28: keep current paint through a same-width notice; cancel on changed pane width without disturbing material, scroll or focus | [`watchArrivalWidth`](../../../packages/learn/src/client/library/panel-motion.ts#L34-L44) | [Mounted material](../../../tests/client/step-material.test.tsx#L513-L554) checks both outcomes on the same capped region. Installed geometry and paint remain separate product evidence. |

Receipts (`.stdout`, `.stderr`, `.status`, with recorded heads and coverage JSON) are under the
ticket worktree's ignored `.local/task-runs/dsh-learn-roadmap-85/g1-gate-correction/`. Commands ran
from the ticket root with the installed locked dependencies. Final checks used
`f761838e22b4a5311d3f13378d9a9fa38acb9c63` plus the scoped Client patch
`4ee73538d2378b01b5c39120dd9da56189377be5` (hash of the Client binary diff).

- `source-folders-red` and `source-folders-green`: `pnpm exec vitest run --project node tests/tooling/source-folders.test.ts`.
  The original `4e9856b1548bb53bc290507e3e0c2607a280f9e9` reproduced the single misplaced path
  (exit 1, 1/2); the rename on the reviewed integration passed (exit 0, 2/2).
- The targeted coverage command below was identical for `coverage-probe`, `coverage-rerun` and
  `coverage-final` except for each receipt's report directory. The first run passed 199/199 tests
  but exited 1 at 96.76% branches; the second passed 200/200 tests but exited 1 at 99.59% with only
  the missing preference-query case uncovered. The final rerun exited 0 with 200/200 and 100% in
  all four coverage measures for both owned files. Existing jsdom canvas diagnostics appear in
  stderr; no test failed on them. Context7 returned a quota error; flag syntax was checked against
  the [official Vitest 5.1.2 coverage CLI reference](https://vitest.dev/config/coverage).

```bash
pnpm exec vitest run --project client \
  tests/client/{panel,program-page,program-refresh,lesson-frame,step-material,step-window,step-source-image}.test.tsx \
  tests/client/library/{about-actions,about-content,about-navigation,about-read-states,list-states,views}.test.tsx \
  --coverage.enabled --coverage.include=packages/learn/src/client/library/panel-motion.ts \
  --coverage.include=packages/learn/src/client/panel.tsx --coverage.reporter=text \
  --coverage.reporter=json \
  --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-85/g1-gate-correction/coverage-final
```

- `mounted-witnesses`: `pnpm exec vitest run --project client tests/client/library/about-navigation.test.tsx tests/client/step-material.test.tsx -t 'retires arrival paint|paints Program'`, exit 0 (2 matched tests).
- `pnpm exec tsc -p tsconfig.client.json` first exited 2 because an optional lookup did not narrow
  the scrollport; both the consolidated-guard rerun and the final check exited 0. `pnpm exec eslint
  --max-warnings 0` first exited 1 for the new fixture's promise types and callbacks; the final rerun
  exited 0. `pnpm exec prettier --check` exited 0 on both runs. Lint and format used exactly
  `packages/learn/src/client/{library/panel-motion.ts,panel.tsx}` and
  `tests/client/{library/about-navigation,step-material}.test.tsx`.
- `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md`, `git diff --check` and `pnpm run lint:commit`
  (stdin `fix(library): place panel arrival motion with its owner`) exited 0.

Ticket 01 remains `ready-for-agent`; the prior rule and board comparisons stand. No new export,
dependency, workflow, coverage configuration, G2 scope or installed behavior was added. No broad
suite, aggregate, offline stand, browser or Penpot ran here. The coordinator owns the integration
recheck, locked aggregate and installed/design acceptance.

The coordinator retained the first locked failure as
`.local/task-runs/dsh-learn-roadmap-85/g1/aggregate-f761838e/` (actual exit 1), separate from
`.local/task-runs/dsh-learn-roadmap-85/g1/ticket-01-gate-correction/` (focused 2/2 on placement,
200/200 and 100% branches on the two owned Client files). A fresh `openai-codex/gpt-6.2-sol` / `high`
implementer corrected the gate finding. The same Standards and Spec reviewers checked only
`f761838e22b4a5311d3f13378d9a9fa38acb9c63...a982cec66ecb7194d9c0014a622a1a55437c4f78`:
proper documented placement, byte-identical relocated module, equivalent guard, and independent
mounted lifecycle evidence. No finding reopened and no new finding remains in that diff. The
read-only rechecks did not run the installed browser or substitute for the corrected aggregate.

### G1 resolved — 2026-12-29 UTC

- Dot approved the exact G1 ticket plan at `04170b0c598bba7dcbbdd9281829c9b734cf6466`. Only 01
  was implemented. The final Standards and Spec rechecks left no open finding.
- The corrected integrated group check ran at `4c2399bdf28b56b524036b02946676b4dc06fe95` against
  base `2c30c40121aba3d483f36b43e3cb2fb568db666f`: `VITEST_MAX_WORKERS=2` and
  `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`, exit 0.
  Type checking, lint, formatting and build passed; 3,142 Node/Client tests passed, 3 skipped,
  branch coverage 100% (10,027/10,027); 146 offline stand tests passed. Exact command, head, base,
  stdout, stderr and exit are retained in `.local/task-runs/dsh-learn-roadmap-85/g1/aggregate-4c2399bd/`.
  The earlier source-folder failure remains separately recorded; no gate or threshold changed.
- This resolution record is documentation only on the checked candidate. No installed-browser
  result was claimed or stand started for this group; plugin mount did not change. Actual
  painted transitions, input, active resize, theme and neutral board/panel pairs remain for the
  authorized product check. No code work on 02–04 started.

### Final whole-Task review correction — 2026-12-29 UTC

| Rule and review finding | Owner and witness |
| --- | --- |
| D2/D4, US06/17/19 and ABOUT-03: turn motion off during an active About arrival without moving focus or scroll, do not replay on the same About, and check Back under reduced motion separately. | The [existing installed witness](../../../tests/e2e/russian-design-about-program.ts#L1039-L1084) holds the same native reply and pauses browser timers **before** trusted Enter. Neither delayed skeleton nor reply acceptance can retire the paused paint before the preference switch. It checks the active paint immediately before switching, checks no replay on the same held About, then turns motion off again, releases the reply, resumes time, and checks keyboard Back and return geometry. [Clock setup](../../../tests/e2e/stand.spec.ts#L2825-L2828) runs before page scripts, only in the same About/Program case. |
| D1 and standards: explain the ordering for a reused region. | [The comment](../../../packages/learn/src/client/library/panel-motion.ts#L28-L36) now describes the first animation query flushing previously removed styling, not running cleanup itself. The motion module's behavior and 04's CSS are unchanged. |

The About board still separates the heading, Back and description; no markup, route, timing role,
read delay, focus or scroll owner changed. The [mounted preference witness](../../../tests/client/library/about-navigation.test.tsx#L147)
remains green in the focused Client coverage. Static collection found the original About/Program
case; there is no installed red/green run. The browser-only red is the reviewed race: a held reply
alone let the 180 ms skeleton retire paint before the preference assertions. Clock API checked
against [Playwright's Clock reference](https://playwright.dev/docs/api/class-clock) and the locked
1.66.1 declarations after Context7 quota exhaustion. The [shared correction receipts](02-settle-read-region.md#final-whole-task-review-correction--2026-12-29-utc)
record the base, exact scope and actual exits. Browser/stand, design comparison of the installed
candidate, and aggregate remain with the coordinator.
