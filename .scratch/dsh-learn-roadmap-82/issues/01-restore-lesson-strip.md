# 01: Restore the lesson strip and current marker

**What to build:** Make the learner's current step, peer controls, lesson name and metrics clear in
one distinct strip with the familiar return action, without changing where those actions lead.

**Blocked by:** None (can start immediately after plan approval).

**Status:** resolved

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

### Group 1 review correction

- Code commits `772e3ee69a17b2094723984eefe8f8398095839d` and `35739a1` on Task base
  `6721fe8bdfd15220e057844adee2f1f713185ff7`; the focused handoff ran on merged code
  `95c60195d408366ed6394acb6ee0ef8b2be98133`. The local Task tip was already an ancestor.
  This section corrects the earlier statement that both locales will use compact totals.

| Affected rule | Owner and witness |
| --- | --- |
| D1, NAV-18, PRD §8.1: preserve exact English labels and the approved compact Russian totals | `lesson-copy.ts` keeps `{done} of {total} steps completed` and `{score} of {max} points earned` verbatim, but keeps «Шаги»/«Баллы» in Russian. The owned mounted lesson-frame assertions verify nonzero literals in both languages and the preserved English score on outline failure. The unchanged pending/error/Retry mounted consumer passes; the exact shared stand assertion is unchanged and was not executed. The narrow `lesson-styles.ts` grid keeps the two metrics in the same row even when a longer English label wraps inside its cell. |
| D1/D3: six actual markers and title/metrics hierarchy without disturbing native ready/held/refused states | [Existing Russian phase](../../../tests/e2e/russian-design-reading.ts#L396-L428) uses [the owned geometry check](../../../tests/e2e/text-step-appearance.ts#L84-L140) at each selected 300/480/640 ready, held and refused board; report `russian-strip-<state>-<width>` includes complete marker positions and title/metrics offsets. It checks row fit and non-overlap, not just count. Mounted exact-target Retry recovers the intended material; installed geometry not run. |
| D6, C-11: keyboard ring paints, is distinct from pointer press, and does not displace a peer | [Installed appearance](../../../tests/e2e/text-step-appearance.ts#L145-L203) checks zero pointer outline, then peer computed outline style, width, color and offset against the preceding marker's validated outside ring on the same backdrop (existing contrast math and 3:1 floor). The Russian ready phase records the focused peer separately and checks unchanged strip geometry. Browser paint, clipping, screenshot and theme results remain unmeasured here. |
| D1, NAV-45: return glyph and previous route | Retained the existing exact lesson arrow. The pinned public interface has a chevron, not the matching left arrow; extracting the shared glyph would alter the protected standalone DSL-81 page. Keeping the two existing SVG definitions preserves the approved shape and ownership. No route or read lifecycle edit. |

Receipts: ignored `.local/task-runs/dsh-learn-roadmap-82/g1-correction/` in
`review-dsh-learn-roadmap-82-g1`, with `.command`, `.stdout`, `.stderr`, `.exit` and checked `.head`
(the base install and index receipts predate source edits). Worker pnpm/DSH binaries were on `PATH`.

| Receipt prefix | Exact scope and actual result |
| --- | --- |
| `install`, `codegraph`, `build` | `pnpm install --frozen-lockfile`, `codegraph init . </dev/null`, `pnpm run build`: each 0, at the base; build only prepared generated mounted-test inputs. |
| `english-red`, `english-green` | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-material.test.tsx -t 'lesson results and SVG markers\|material loading preserves lesson controls'`: 1 (both exact English expectations failed before restoring the labels), then 0 (both passed). |
| `lesson-frame-source`, `handoff-mounted` | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-source-image.test.tsx`: 1 (one more owned outline-recovery expectation still used compact English), then 0 after correcting that assertion; 28 passed on handoff. |
| `handoff-material-retry`, `handoff-marker-retry` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'material loading preserves lesson controls'` and `pnpm exec vitest run --project client tests/client/step-window.test.tsx -t 'a failed marker selection keeps lesson navigation'`: 0 and 0, one case each. |
| `handoff-lint`, `handoff-format`, `handoff-types-node`, `handoff-types-client` | ESLint `--max-warnings 0` and Prettier `--check` on the six changed source/test files; `pnpm exec tsc -p tsconfig.json` and `pnpm exec tsc -p tsconfig.client.json`: all 0. File list in `.command`. |
| `strip-commitlint`, `strip-outline-commitlint`, `handoff-whitespace`, `merge` | `pnpm run lint:commit` on each complete message, `git diff --check 6721fe8…HEAD`, and local `git merge --no-edit task-dsh-learn-roadmap-82`: all 0. |
| `handoff-browser-collection` | `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'outline and material'`: 0, one collected test; no browser, stand or product activation. |

Context7 returned a quota error; new assertions use existing APIs and the pinned local Playwright
1.66.1 declarations. Coordinator: recheck the finding, then execute the existing product capture for
all selected widths and themes. No product or aggregate result is claimed, and the 12-board debt remains.

### Integrated review and installed strip witness

- 2026-12-29 — Two independent axes reviewed `96432bb...6721fe8` and the same reviewers rechecked
  `01d61dc`. Spec: major English literal regression closed by restoring the original English copy;
  Russian compact labels stay. The narrow six-marker geometry checks were added and run below.
  Standards: missing peer ring paint witness corrected. Kept the exact return SVG as a documented
  minor tradeoff, not a blocking finding, rather than edit the standalone DSL-81 page. No open
  critical/major. Fresh `main` `42d3c50653cdda8dabb4706650019987d09f81bd` did not alter reviewed product.
- Installed source `d7777fcd3d066303a6908a651f1925ec1e800ff0`: exact Russian reading batch on owned
  `43182`, Base Light only, passed (one scoped phase, four skipped, exit 0). All 16 `TEXT-STEP`
  cells captured at exact widths with no panel overflow. Six-marker row and title/metric bounds
  passed at 300/480/640 in ready, held and refused cells. Separate peer keyboard focus PNGs and
  current hover at 640 are retained. The candidate uses native tones, six native fixture text-step
  markers and a triangle inside the lower marker edge; original sample marker kinds and progress
  are not copied as data. Reading hierarchy and ready-outline composition still belong to 03/04.
- Receipts: `.local/task-runs/dsh-learn-roadmap-82/g1-stand-43182/` holds `browser-first` (exit 1,
  unindexed selection), `browser-comma-rerun` (exit 1, fresh Workspace not registered),
  `browser-workspace-setup` (exit 0; prerequisite only), and `browser-after-workspace` (exit 0).
  Exact command and selection are in `browser-after-workspace/receipt.txt`; PNG/JSON pairs are
  under `.local/stand/evidence/playwright-DfGi0h/`. Full theme/press/contrast and final design
  acceptance are not implied by Base Light captures. The 12-board debt remains unchanged.

- 2026-12-29 — Resolved with group 1 on reviewed and checked candidate
  `e99d098aa262fe8f69ee304b638a579f7d960f64` against `42d3c50653cdda8dabb4706650019987d09f81bd`.
  The required locked `pnpm run check` rerun after the Task-record link fix exited 0:
  2,586 passed / three skipped in Node/client and 141 offline stand tests passed. Split receipt:
  `.local/task-runs/dsh-learn-roadmap-82/g1-aggregate-e99d098/`. Installed code matches this candidate;
  remaining whole-Task theme/current-board evidence is for product and final design acceptance.

### Product correction: Major A — 2026-12-29 UTC

| Affected rule | Owner and witness |
| --- | --- |
| D1/D4, NAV-18/27: the wide hidden-outline title and metrics start with the material column, without narrowing the summary surface | [Reading CSS](../../../packages/learn/src/client/reading/lesson-styles.ts#L87-L114) shares the pane-local width and gutter between the summary's leading inset and the unchanged material box. The existing wide container rule applies, not a 1440-specific breakpoint. The [Russian reading helper](../../../tests/e2e/russian-design-reading.ts#L755-L813) checks the title against the material leading edge in ready/held/refused cells and retains the per-layout stability comparison. Geometry is not executed in this correction. |
| D1/D3, NAV-14–18/27/28/45/46: keep confirmed metrics, markers, actions and layout control; do not make a separate alignment state for a refusal | No summary markup, beside sizing, narrow row, notice, focus or read behavior changed. The [mounted lesson-frame cases](../../../tests/client/lesson-frame.test.tsx#L164-L209) retain independent results and marker literals and the Return action; the [mounted resize case](../../../tests/client/lesson-frame.test.tsx#L276-L324) retains outline visibility, context and focus. The mounted exact-target Retry case still passes. |

Compared the retained `a6234d08` ready, held and refused 1440 hidden PNG pairs and the adjacent held
and refused neighbors before changing the stripe. The hidden alignment was substantially different;
adjacent geometry was a separate minor observation and is not changed here. The exact board IDs and
the split red/green, type, lint, formatting, collection and whitespace receipts are in
[Ticket 03's product correction](03-center-reading-column.md#product-correction-majors-a-and-b--2026-12-29-utc).
The coordinator and same reviewer still need new installed 1440 hidden ready/held/refused pairs and an
adjacent guard on the authorized candidate. No status change or change to the 12-board evidence debt.
