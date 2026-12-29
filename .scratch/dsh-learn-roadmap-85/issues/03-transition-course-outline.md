# 03: Open, close and recover the outline

**What to build:** Give a short visual response when the learner uses the course outline. Opening,
closing or retrying it keeps the existing current step and focus rules; resizing or toggling again
leaves only the current outline state visible and usable.

**Blocked by:** [01 — Acknowledge a new panel destination](01-acknowledge-view-arrival.md) supplies the
shared region paint policy.

**Status:** resolved

## Inputs

- [Spec US08–US10, US15, US17 and US19–US20](../spec.md#L35-L47),
  [D3–D4](../spec.md#L73-L95) and [outline state mapping](../spec.md#L156-L162).
- [NAV-25–28, NAV-39–46](../../../docs/business-logic/library-and-navigation.md#L286-L296) and
  [NAV-31 and outline recovery](../../../docs/business-logic/library-and-navigation.md#L309-L324).
- [Width, visibility and focus](../../../packages/learn/src/client/reading/lesson-frame.tsx#L130-L192),
  [separate region wrappers](../../../packages/learn/src/client/reading/lesson-frame.tsx#L243-L275)
  and [existing outline failure/ready branch](../../../packages/learn/src/client/reading/outline.tsx#L147-L225)
  for context only. [DSL-84 native disclosure boundary](../../dsh-learn-roadmap/issues/84-native-panel-motion.md#L29-L35).

## Boards and states

- `NAV-PROGRAM`: six `Program 2.1 / Full content` and `Program 2.2 / Full content` overlay originals
  at 300/480/640. [Exact IDs and PNG roots](../map.md#board-paths-and-state-registry). For example,
  `A79/cce83b1c-a731-8066-8008-f1042ed7969b.png` shows the narrow overlay with the existing selected
  lesson. The standalone Program page is not the course outline.
- `NAV-ERROR` `program21 / navigation` and `program22 / navigation`, and `NAV-RESTORE`
  `program21 / navigation-restored` and `program22 / navigation-restored`, at 300/480/640. [Exact
  12 board IDs and paths](../map.md#board-paths-and-state-registry). `A82/6355b972-e08b-8059-8008-f1051e8c0808.png`
  shows 2.1 during refusal; `A82/6355b972-e08b-8059-8008-f1051e8c0757.png` restores the same
  selected lesson, not a saved place.
- `TEXT-STEP` wide beside / hidden / outline-only failure:
  `A79/56dfeee2-bda7-806c-8008-f105dc76d4eb.png`, `A79/56dfeee2-bda7-806c-8008-f105dc7728ee.png`
  and `A79/56dfeee2-bda7-806c-8008-f105dc772764.png`. Keep the strip, material and Next in their
  existing regions. C-11 `L2295/C-11/e24280e9-9035-8039-8008-eaad0591e88d.png` shows outline hierarchy
  and selection; no prototype step rows or breadcrumbs. [Sheet receipt and path legend](../map.md#board-paths-and-state-registry).

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/lesson-frame.tsx` (project the existing
  open/layout/outline-read state at the changed region; no control or preference changes),
  `tests/client/lesson-frame.test.tsx`, `tests/e2e/russian-design-reading.ts` only in outline
  toggle/refusal/Retry evidence, not the populated-scale witness owned by 04. About 150–225 lines
  in three files. Leave `outline.tsx`, native module disclosure, progress fills and read owners
  unchanged. Apply the shared policy without a second effect on a native control or track.
- The lesson-frame presentation owns a failure of focus, visibility or interruption. Extend the
  [mounted overlay resize and Retry cases](../../../tests/client/lesson-frame.test.tsx#L275-L449)
  only for the added transition, using existing visibility and focus checks; retain one exact
  same-course Retry and no `getStep` from the existing
  [material retention case](../../../tests/client/step-material.test.tsx#L765-L792). Do not test
  SDK disclosure internals or introduce a new preference seam.
- Use the [existing browser outline refusal/Retry witness](../../../tests/e2e/russian-design-reading.ts#L1757-L1867)
  and [current resize/input path](../../../tests/e2e/stand.spec.ts#L2424-L2531) for painted state,
  focus, positions and unchanged reading across rapid toggle and resizing. Measure within the
  existing layout, and allow its normal reflow when switching between overlay and beside. Attach
  an existing-run reduced-motion witness, not a new stand or phase.

## Acceptance criteria

- [ ] Narrow open/close is an immediate overlay toggle and returns to the same material; the adjacent outline retains its existing pin and pane-width behavior. Only the changed region can acknowledge the toggle, not the toggle/disclosure button or a lingering overlay.
- [ ] A local outline refusal keeps the current step and results. Retry reads the same course outline only, restores the same lesson, and does not add a wait indicator or disturb the material/Next.
- [ ] Rapid toggles, layout changes and new destinations cancel obsolete paint; the current course, step, input, focus and saved visibility preference follow the existing rules. No effect animates the responsive reflow.
- [ ] Reduced motion presents the identical outline, selection and actions immediately. Header, strip and unaffected material do not move because of motion.

## Comments

### G2 ticket self-check — 2026-12-29 UTC

Ticket 03 only. The [existing panel composition](../../../packages/learn/src/client/panel.tsx#L408-L415)
passes the shared motion policy into the lesson frame. No shared policy, read or preference owner,
application strings, native disclosure, progress, material read region, or browser registry changed.

| Rule / board detail | Owner if it fails | Smallest observable witness |
| --- | --- | --- |
| US08, NAV-25/44/45, D4, six NAV-PROGRAM overlays: explicit menu, same selected lesson, immediate close and restored material; no new preference write or outgoing surface | [LessonFrame visibility and paint](../../../packages/learn/src/client/reading/lesson-frame.tsx#L132-L211) | Mounted [opening the overlay](../../../tests/client/lesson-frame.test.tsx#L286-L358) checks a live outline-only paint, immediate removal and focus restoration on close, a fresh navigation on reopen, unchanged selected marker, and the original pin preference across layouts. The existing [Russian design scenario](../../../tests/e2e/russian-design-reading.ts#L1797-L1873) exercises trusted Enter/Escape and measures stable strip controls and returning material. Browser execution deferred. |
| US09–10/17, NAV-26–28/39/43, D4, TEXT-STEP wide beside and hidden: preserve pin/menu, shared strip, layout and focus without animating reflow | [LessonFrame layout and interruption](../../../packages/learn/src/client/reading/lesson-frame.tsx#L144-L211) | Mounted [adjacent outline](../../../tests/client/lesson-frame.test.tsx#L241-L282) retains pin/unpin and menu behavior and zero axe findings; [opening the overlay](../../../tests/client/lesson-frame.test.tsx#L286-L358) also verifies in-layout width cleanup, no effect at the responsive boundary, focus retention or fallback, and retirement on another lesson destination. The existing [native resize path](../../../tests/e2e/stand.spec.ts#L2426-L2459) checks the focused selected marker across the threshold. No new input or preference seam. |
| US15, NAV-31/46, D3–D4, TEXT-STEP navigation-only and six NAV-ERROR refusals: keep lesson, results and usable material/Next; failure is neither empty content nor a second wait | [LessonFrame outline body paint](../../../packages/learn/src/client/reading/lesson-frame.tsx#L180-L196) with unchanged [FailedOutline](../../../packages/learn/src/client/reading/outline.tsx#L28-L66) | Mounted [retry/recovery and failure focus](../../../tests/client/lesson-frame.test.tsx#L361-L496) check the error-body-only paint, hidden obsolete rows, surviving marker/points, Retry disabled during the actual outline pending projection, no status, and no Retry for unreadable/fatal failure. The [wide refusal capture](../../../tests/e2e/russian-design-reading.ts#L1960-L2008) records a real CSS start on the error body, confirms positions and waits for neutral paint before the pair; execution deferred. |
| US15/17, NAV-31/46, D3–D4, six NAV-RESTORE states: same course Retry only, no getStep, same lesson and focus, no saved place | [LessonFrame callback wiring](../../../packages/learn/src/client/reading/lesson-frame.tsx#L278-L289) | Mounted [retry and recovery](../../../tests/client/lesson-frame.test.tsx#L361-L422) checks the restored list-only paint, retained selection and focus. [Independent real mounted read](../../../tests/client/step-material.test.tsx#L882-L908) keeps the original material node and Next without adding a step request. The [existing held native Retry](../../../tests/e2e/russian-design-reading.ts#L1880-L1953) independently checks one exact same-course getProgram, zero getStep and retained Next; the capture checks one recovery-body paint. Browser execution deferred. |
| NAV-40, DSL-84, C-11: modules, selected lessons, keyboard focus and the progress presentation keep their owners; no extra disclosure effect, step rows, breadcrumbs or scoring | [LessonFrame pane composition](../../../packages/learn/src/client/reading/lesson-frame.tsx#L263-L293), unchanged [Outline](../../../packages/learn/src/client/reading/outline.tsx#L147-L225) | Mounted [adjacent outline](../../../tests/client/lesson-frame.test.tsx#L241-L282) verifies the existing native control, current-module state, absence of step rows and unchanged read calls. Scoped diff leaves the disclosure and track owners unchanged. |
| US19–20, D4, design acceptance: same visibility, selection and actions with motion reduced; no animated header, strip geometry or material | [Shared motion policy](../../../packages/learn/src/client/library/panel-motion.ts#L1-L15) and [LessonFrame region selection](../../../packages/learn/src/client/reading/lesson-frame.tsx#L180-L196) | The same existing [Russian toggle scenario](../../../tests/e2e/russian-design-reading.ts#L1797-L1873) asserts the selected state, focus, identical return geometry and no CSS animation with reduced motion. Paint is limited to the outline, not the current material, menu or native disclosure. Static collection only; real raster/input/theme acceptance deferred. |

Opened all 22 exact originals before edits: six ready overlays, six refusals and six recoveries at
300/480/640, three wide TEXT-STEP states and the archived C-11. The ready/recovered overlays retain
the same hierarchy and selected lesson; wide beside/hidden layout, strip and material remain
separate; refusal swaps only the outline body. Read the prior [DSL-82 exact 12-state observations](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#twelve-exact-narrow-outline-comparisons--revision-2346):
all six selected recoveries matched; the shared narrow refusal visual finding was on its
pre-correction build, not a DSL-85 comparison. No matching installed candidate pair was available
within this ticket's authorized evidence. No stand, browser execution, Penpot or aggregate ran.
The coordinator owns the installed motion, neutral pairs, themes and corrected group check.

#### Focused receipts

Checked code head `f55286aaf27b932182de50c87e0f12e1686d4163` after merging the local Task tip,
base `a8bc869eee370792ada9e4e4b4d9c668a37b7959`. Frozen lockfile, Node `24.22.3`, pnpm `11.9.0`.
Run from the ticket root with the worker's documented PATH. Separate sanitized stdout, stderr and
numeric exits: `.local/task-runs/dsh-learn-roadmap-85/ticket-03/<receipt>.{stdout,stderr,exit}`.

- `install`: `pnpm install --frozen-lockfile`, 0. `build-baseline`: `pnpm run build`, 0, on the pinned
  base for the mounted test dependencies (no installed activation).
- `toggle-red`: `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'opening the overlay'`,
  1, missing arrival on the opened navigation. `toggle-green`: same command after that slice, 0.
- `retry-red`: `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'outline retry and recovery'`,
  1, missing arrival on the local refusal. `retry-green`: `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-material.test.tsx`, 0, 31/31.
- `coverage-first`, `coverage-wiring`, `coverage-final`, `coverage-handoff`: the command below,
  each with its respective report directory; all exited 0, with 31/31 tests. The final rerun
  measured 66/66 branches and 100% in every measure for the owned frame, with unchanged floors.

```bash
pnpm exec vitest run --project client tests/client/{lesson-frame,step-material}.test.tsx \
  --coverage.enabled --coverage.include=packages/learn/src/client/reading/lesson-frame.tsx \
  --coverage.reporter=text --coverage.reporter=json \
  --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-85/ticket-03/coverage-handoff
```

- `lint-handoff` (`pnpm exec eslint --max-warnings 0`) and `format-handoff` (`pnpm exec prettier --check`)
  exited 0 on `packages/learn/src/client/{panel.tsx,reading/lesson-frame.tsx}`,
  `tests/client/lesson-frame.test.tsx` and `tests/e2e/russian-design-reading.ts` only.
  `lint-first` was 1 for the cross-feature import, optional chain and missing witness JSDoc;
  `lint-second` was 0 after using the existing composition boundary and documenting the witnesses.
  `format-first` was 0; `format-second` was 1 for the changed browser hunk, corrected in `format-final` (0).
  `lint-final` was 1 for the longer width-stub helper's missing JSDoc; corrected in `lint-handoff` (0).
- `typecheck-first` (`pnpm run typecheck`) was 2 for a fixture parameter property in erasable-only TS.
  `typecheck-rerun`, `typecheck-final` and `typecheck-handoff` were 0; final floors 99.81% / 100%.
- `browser-list-handoff`:
  `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'placeholder Russian design capture batch.*outline and material'`,
  0, one case listed. `browser-list-first` and `browser-list-final` also exited 0; no browser ran.
- `task-merge` and `task-merge-rerun` (`git merge --no-edit task-dsh-learn-roadmap-85`) both exited 0;
  the pinned base was still the Task tip. `whitespace-final` and `whitespace-handoff`
  (`git diff --check task-dsh-learn-roadmap-85...HEAD`) exited 0. `commit-product`
  (`pnpm run lint:commit`, input `feat(reading): acknowledge outline visibility and recovery`) was 0.

Next: the coordinator reviews and integrates the ticket, runs the corrected group checks, and
executes the existing installed Russian outline witness and comparisons on the authorized fixture.

### G2 independent review — 2026-12-29 UTC

Fixed point `a8bc869eee370792ada9e4e4b4d9c668a37b7959`, initial integrated review
`3e331f6333a0c2898e05f945a64da2cadec00b69`, correction `8aaaf8dc9c6cfbd3267b72afabd4a8e80219519f`.
Both reviewers found the same major hidden-copy issue. The same targeted rechecks closed it:
hiding a copy retires its paint, updates while hidden do not start an effect, and showing it does
not replay. Reading, focus and preference keep their owners. Matching mounted and static browser
evidence was used; no browser execution. Split receipts are retained under
`.local/task-runs/dsh-learn-roadmap-85/g2/ticket-03/` and `g2/correction/` in the Task worktree.

- 2026-12-29 UTC — Resolved with the [corrected G2 check](../map.md#group-two-check). Installed
  outline input, animation and neutral pairs remain for the separate product check.

### G2 review correction self-check — 2026-12-29 UTC

| Finding and rule | Owner and witness |
| --- | --- |
| Major, D1/D4 and US08–10/15/17/19: only the visible copy may start outline paint; hiding retires active paint, and a response observed while hidden is not replayed on show. | [Panel's existing visible-copy boundary](../../../packages/learn/src/client/panel.tsx#L523) withholds the callback; [LessonFrame](../../../packages/learn/src/client/reading/lesson-frame.tsx#L138-L198) still commits its outline observation and cleans up the outgoing effect. [Mounted Retry and recovery](../../../tests/client/lesson-frame.test.tsx#L421) hides an actively painted frame, verifies no effect on a hidden recovery with the restored tree mounted, then shows the same selected lesson without paint. |

No pin, disclosure, focus, route, material or read owner changed. The existing overlay/resize,
retained-material and outline Retry witnesses still apply as listed above. No new installed pairs.

**Correction receipts.** [Exact inputs, commands and complete shared check results](02-settle-read-region.md#g2-review-correction-self-check--2026-12-29-utc).
Split `.command`, `.stdout`, `.stderr`, `.exit` under `.local/task-runs/dsh-learn-roadmap-85/g2-correction/`
in the correction worktree over the merged Task `3e331f6333a0c2898e05f945a64da2cadec00b69`.
`03-outline-first`, `03-outline-green`: `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'outline retry and recovery'`, 1 (hidden refusal kept active paint), then 0.
`mounted-coverage-first`, 1 for the panel floor, outline 100%. `mounted-coverage-final`, 1: the
extracted outline helper measured 69/70 branches. Keeping region selection in the frame and tracking
the visible paint surface closes that seam without adding a non-panel harness or changing gates.
`mounted-coverage-handoff`, 0: 271/271 tests, 68/68 outline and 282/282 panel branches. Scoped
lint, format, typecheck and static browser collection passed on the handoff; no browser execution.
