# 01: Restore the lesson strip and current marker

**What to build:** Make the learner's current step, peer controls, lesson name and metrics clear in
one distinct strip with the familiar return action, without changing where those actions lead.

**Blocked by:** None (can start immediately after plan approval).

**Status:** ready-for-agent

## Inputs

- [Spec D1, D3 and D6](../spec.md#L49-L82), especially [theme roles](../spec.md#L108-L116);
  [Task strip and response criteria](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L29-L35),
  [PRD §8.1](../../dsh-learn/prd.md#L267-L271), [NAV-14–NAV-18, NAV-27/28, NAV-45/46](../../../docs/business-logic/library-and-navigation.md#L271-L297)
  and [the exact-target read](../../../docs/contracts/reading.md#L614-L633).
- [Current marker and strip](../../../packages/learn/src/client/reading/lesson-frame.tsx#L79-L107),
  [strip and summary rendering](../../../packages/learn/src/client/reading/lesson-frame.tsx#L194-L264),
  [scoped styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L1-L69) and the
  [program return arrow, reference only](../../../packages/learn/src/client/reading/program-page.tsx#L223-L241).

## Boards and states

- `TEXT-STEP` ready, pending and target error at 300/480/640/1440, and wide outline open/hidden:
  use the exact [board IDs and `design/<ID>.png` paths](../map.md#text-step-originals). Include
  300 ready `cce83b1c-a731-8066-8008-f1042ed5eb60` and 1440 adjacent ready
  `56dfeee2-bda7-806c-8008-f105dc76d4eb`: full-width strip, current triangle, active peers,
  menu and left return, separate narrow marker row and a distinct title/metrics hierarchy.
- `C-11` `design/e24280e9-9035-8039-8008-eaad0591e88d.png` supplies response/selection specimens;
  no breadcrumb or extra step arrows. Standalone syllabus looks are reference only. The wide
  outline-only error uses the same strip; no correction to the outline's own error region here.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/lesson-frame.tsx`, `lesson-styles.ts` (strip and
  summary only), `tests/client/lesson-frame.test.tsx`, and the reading-only
  `tests/e2e/text-step-appearance.ts` if an installed-pane assertion needs extending. Leave the image,
  program and outline bodies and shared frame/read owners unchanged. Budget: about 200–260 lines in
  up to four files; scoped input excerpts rather than entire design sources.
- Use [the mounted marker case](../../../tests/client/lesson-frame.test.tsx#L164-L190) and
  [the exact-target mounted witness](../../../tests/client/step-window.test.tsx#L562-L625) via
  `apply(ctx)`. A failure in displayed marker name/selection or the dispatched address belongs to
  `lesson-frame.tsx`; assert literal name and intended identity, one read and no study write.
  Reuse the existing read regression rather than duplicate it. Use [installed-pane appearance](../../../tests/e2e/text-step-appearance.ts#L83-L131)
  and the [existing Russian capture](../../../tests/e2e/russian-design-reading.ts#L195-L226) for actual
  strip geometry, visible response and contrast with the six-marker fixture. A smaller appearance
  fixture alone is not proof of that fit; a paint/position failure belongs to `lesson-styles.ts`.

## Acceptance criteria

- [ ] The full-width strip stays distinct. At 300/480/640 menu and return precede the marker row; the lesson name precedes the shared «Шаги»/«Баллы» row. At 1440 the strip and the wide outline relationship stay intact. Six markers fit as on the boards without imposing a six-step limit.
- [ ] Exactly one current step has a visible triangle and the existing current semantics. Other available steps look actionable. Marker names preserve ordinal, count, kind and state.
- [ ] Pointer hover/press and keyboard focus are distinguishable, at least 3:1 where meaningful, without moving neighbours; the scoped design does not add a pointer-only keyboard ring.
- [ ] Selecting a marker uses the same exact target and cannot write progress. «Моё обучение» uses the program's existing left-arrow shape and return route, with no new step arrow.
- [ ] Pending/error of a new step retains the intended strip and metrics outside the material region; the existing ready and Retry contracts remain intact.

## Comments

- 2026-12-28 — Ticket 01 self-check. Source candidate `1553bb0edf12afd466ef736f511b410a89b6cd8f`;
  merged local integration base `96432bb0d7b86838ca7b866c9ad07633ed3dbbe6` (already up to date).
  The coordinator allowed the two lesson-only locale keys in `lesson-copy.ts` in addition to the planned
  files. Both layouts use the same compact localized totals; there is no duplicate copy for assistive
  technology. The wider board spells out the same totals. No change to outline, image, mount, shared
  palette, route/read lifecycle, or common test harness. Status is for the coordinator.

### Rule-to-test table

| Rule | Owner | Evidence and limits |
| --- | --- | --- |
| D1, D6, PRD §8.1: tonal full-width strip distinct from the material | [Strip surface](../../../packages/learn/src/client/reading/lesson-styles.ts#L9-L20) uses the existing theme strip role. | [Installed appearance](../../../tests/e2e/text-step-appearance.ts#L83-L122) compares strip and pane bounds. Distinct tone in each actual theme needs the product witness. |
| D1, NAV-27, NAV-45: 300/480/640 menu at left and Return at right precede one marker row; at 1440 markers stay beside the menu with either outline state | [Strip DOM](../../../packages/learn/src/client/reading/lesson-frame.tsx#L212-L246) and [pane-width grid](../../../packages/learn/src/client/reading/lesson-styles.ts#L87-L95). | [Mounted Return](../../../tests/client/lesson-frame.test.tsx#L195-L208) checks control order and the actual library destination. [Installed appearance](../../../tests/e2e/text-step-appearance.ts#L190-L210) checks row geometry with the wide outline closed and open; not run here. |
| D1: six markers fit at 300 without a six-step limit | [Wrapping marker row](../../../packages/learn/src/client/reading/lesson-styles.ts#L20-L30); [published steps](../../../packages/learn/src/client/reading/lesson-frame.tsx#L78-L106) are not truncated. | Smaller installed sample is not evidence of six-marker fit. Measure all six in the [Russian capture](../../../tests/e2e/russian-design-reading.ts#L195-L219). |
| D1, NAV-18, PRD §8.1: lesson name, then «Шаги» and «Баллы» on a shared narrow row; retain actual confirmed counts | [Summary hierarchy](../../../packages/learn/src/client/reading/lesson-styles.ts#L74-L95), [confirmed lesson projection](../../../packages/learn/src/client/reading/lesson-frame.tsx#L193-L199), [compact locale keys](../../../packages/learn/src/client/reading/lesson-copy.ts#L74-L85). | [Mounted marker case](../../../tests/client/lesson-frame.test.tsx#L164-L192) checks exact EN/RU totals from nonzero values; installed appearance checks rows, not their content origin. |
| D1, NAV-14–NAV-16: only step markers (no arrows or breadcrumb), one current step, kind/ordinal/count/state in the accessible name, visible current triangle | [Marker semantics](../../../packages/learn/src/client/reading/lesson-frame.tsx#L78-L106), [triangle](../../../packages/learn/src/client/reading/lesson-styles.ts#L31-L41). | Mounted marker case asserts the exact button inventory, literals, focus and `aria-current` after two selections. Installed appearance checks the triangular border; the existing contrast check samples that real ink against the marker. Live visual witness still due. |
| D6, C-11: enabled peers, distinguishable hover/press and keyboard focus, no movement or pointer keyboard ring | [Peer paint and response](../../../packages/learn/src/client/reading/lesson-styles.ts#L21-L65); existing focus-visible rule stays in its shared owner. | [Installed marker response](../../../tests/e2e/text-step-appearance.ts#L124-L158) checks distinct paint, bounds, focus modality and the existing 3:1 contrast sampler for current icon/focus. Peer icon contrast and all visible states in the Russian fixture remain for the installed comparison. |
| D1, PRD §8.1, NAV-45: named menu, unchanged «Моё обучение» route and same left-arrow shape as the program | [Lesson action](../../../packages/learn/src/client/reading/lesson-frame.tsx#L212-L243) mirrors the [program arrow](../../../packages/learn/src/client/reading/program-page.tsx#L223-L241). | Mounted Return and existing mounted outline cases cover the actions and menu accessible name. Compare shape and placement in the installed panes; no standalone program changes. |
| D1/D3, NAV-17, exact-target read: select the published address once, no study write or last-place effect from the strip itself; stale result cannot take over | [Marker dispatch](../../../packages/learn/src/client/reading/lesson-frame.tsx#L82-L103) still passes only `step.stepId` to the existing owner. | [Mounted exact-target case](../../../tests/client/step-window.test.tsx#L562-L622) asserts literal addresses, one read per selection and obsolete read cancellation. The mounted marker case adds no remote call with the read port absent; the diff adds no study action or write path. |
| D3, NAV-46, PRD §8.1: new target retains its strip/summary; short read has no flash, long read one indicator, failure is local and Retry reads the same target | [Strip and summary outside material](../../../packages/learn/src/client/reading/lesson-frame.tsx#L212-L259); shared failure handling untouched. | [Mounted failed selection and retry](../../../tests/client/step-window.test.tsx#L625-L725) checks that the prior material is gone, the intended marker and material region persist, the delayed skeleton and read addresses are exact, and ready removes the error. Visual stability through real delay/error needs the Russian capture. |
| D3, NAV-27/28: outline-only failure keeps material and results, Retry stays local; resize preserves meaningful selection/focus; same-step edition stays until explicit switch | [Frame boundary](../../../packages/learn/src/client/reading/lesson-frame.tsx#L247-L274) unchanged apart from line offsets. | [Mounted resize/outline recovery](../../../tests/client/lesson-frame.test.tsx#L262-L366), [local outline Retry](../../../tests/client/step-window.test.tsx#L488-L518) and [edition offer](../../../tests/client/step-window.test.tsx#L153-L190) passed. No change to the read owner's refusal, persistence, route, or other RPC contracts. |

### Evidence and receipts

Opened all fifteen exact `TEXT-STEP` ready/pending/target-error originals, the wide outline-only error,
and C-11 from the [map](../map.md#text-step-originals) before implementation. Compared the retained
DSL-79 baseline panels for 300 ready, 480 pending, 640 error and 1440 beside ready/pending and hidden
error: baseline markers shared the controls' row and wrapped at 300, carried an underline and grey peer
styling, and the verbose metrics wrapped; Return used a chevron. Wide hidden moved markers to the left.
The candidate triangle is at the lower edge **inside** the marker, not the board cutout below it;
the coordinator accepted this rendition for product comparison. No new product pair was captured.

Receipts are in the ticket worktree `ticket-dsh-learn-roadmap-82-01`, under the ignored
`.local/task-runs/dsh-learn-roadmap-82/ticket-01/`; each prefix has separate `.stdout`, `.stderr`, `.exit`.
Commands ran from that worktree with the worker's pnpm/DSH binaries on `PATH`.

| Receipt prefix | Exact command and scope | Actual exit |
| --- | --- | --- |
| `install` | `pnpm install --frozen-lockfile` at the integration base | 0 |
| `return-red` | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'narrow lesson strip offers'` before building generated imports | 1: unresolved `dsh-learn/remote`; retained separately |
| `build-prerequisite` | `pnpm run build` at the integration base to generate mounted-test inputs, no installation | 0 |
| `return-red-built`, `return-green` | Same narrow Return command, test-only base diff then strip change | 1: Return followed the markers; 0 after fix |
| `metrics-red`, `metrics-green` | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'lesson results and SVG markers'` after Return slice | 1: `Steps: 1/3` absent; 0 after fix |
| `mounted-first`, `mounted-final` | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-window.test.tsx`; first working diff and then source candidate above | 0, 0; 32 tests passed in both |
| `lint-first`, `lint-final`, `format-final` | `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check`, each scoped to `packages/learn/src/client/reading/lesson-copy.ts`, `packages/learn/src/client/reading/lesson-frame.tsx`, `packages/learn/src/client/reading/lesson-styles.ts`, `tests/client/lesson-frame.test.tsx`, `tests/e2e/text-step-appearance.ts` | 0, 0, 0 |
| `format-first` | `pnpm exec prettier --check packages/learn/src/client/reading/lesson-{copy,frame,styles}.t{s,sx} tests/client/lesson-frame.test.tsx tests/e2e/text-step-appearance.ts --ignore-unknown --no-error-on-unmatched-pattern` on the first working diff | 0 |
| `tsconfig`, `tsconfig.client`, `tsconfig-final`, `tsconfig.client-final` | `pnpm exec tsc -p tsconfig.json` and `pnpm exec tsc -p tsconfig.client.json` on working diff then source candidate, no aggregate | 0 each |
| `code-diff`, `code-commit-lint`, `merge` | `git diff --check`; source commit message via `pnpm run lint:commit`; `git merge --no-edit task-dsh-learn-roadmap-82` | 0 each |

The coordinator still needs exact installed Russian ready/pending/target-error board pairs at
300/480/640/1440, with beside/hidden wide and the retained wide outline-only error; verify all six
markers in one row on narrow widths, strip/metrics geometry during exact-target delay, refusal and
Retry, pointer hover/press and keyboard focus separately, and contrast in supported themes. No stand,
Playwright, new image pair, aggregate, or hosted gate was run in this ticket. The separate
[12-board current-structure and raster debt](../map.md#current-design-evidence-gate) is unchanged.
