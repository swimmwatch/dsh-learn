# 04: Restore ready outline hierarchy and response

**What to build:** Keep the learner oriented in a distinct ready outline with readable hierarchy,
focused controls, solid progress tracks and the same open step through local failure and Retry.

**Blocked by:** [02 — Keep reading stable while an image loads or fails](02-stabilize-lesson-image.md)
(shared reading-browser helper) and [03 — Restore the centered reading column](03-center-reading-column.md)
(shared lesson stylesheet; 01 is transitive, including the mounted lesson-frame tests).

**Status:** resolved

## Inputs

- [Spec D2–D3](../spec.md#L60-L82), [D6–D7](../spec.md#L108-L137),
  [Task S2/S6/S10/T11](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L29-L48),
  [NAV-19/20, NAV-25–28, NAV-39–40 and NAV-44–51](../../../docs/business-logic/library-and-navigation.md#L275-L299),
  [outline failure and Retry](../../../docs/business-logic/library-and-navigation.md#L305-L324), and
  [getProgram snapshot and retry](../../../docs/contracts/reading.md#L388-L428).
- [Existing outline](../../../packages/learn/src/client/reading/outline.tsx#L29-L202), [outline style rules](../../../packages/learn/src/client/reading/lesson-styles.ts#L141-L212)
  and [layout/visibility owner, read only](../../../packages/learn/src/client/reading/lesson-frame.tsx#L131-L193).

## Boards and states

- `NAV-PROGRAM` ready overlay for `Program 2.1` and `Program 2.2` at 300/480/640: all six exact
  [originals and paths](../map.md#ready-outline-originals-and-sheets). `TEXT-STEP` adjacent ready
  `design/56dfeee2-bda7-806c-8008-f105dc76d4eb.png` and outline-only error
  `design/56dfeee2-bda7-806c-8008-f105dc772764.png` show the continuous tone, selection and local Retry
  with retained material. Wide outline is part of the text-step board, not the standalone program.
- `C-11` `design/e24280e9-9035-8039-8008-eaad0591e88d.png` (disclosure, wrapping, response) and
  `C-13` `design/e24280e9-9035-8039-8008-eaad05c12691.png` (empty/filled track and separate metrics).
- Narrow `NAV-ERROR`/`NAV-RESTORE` for 2.1/2.2: [12 exact IDs](../spec.md#L221-L243) and historical
  paths in `design/light-2295-reference.tsv`. They inform context only. Preserve existing behavior;
  any narrow state-specific correction relying on a difference waits for verified current structure.
  **No fresh raster/structure parity or final acceptance is implied by resolving ready work.**

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/outline.tsx`, `lesson-styles.ts` (outline rules
  and its link to the strip tone only), `tests/client/lesson-frame.test.tsx` and
  `tests/e2e/russian-design-reading.ts`. Use the existing page-local read boundary for filled display
  values in this reading helper; the real ordinary fixture keeps its true zero state. Do not write to
  the seed, common browser router/registry or shared palette, program, lesson window, preferences
  or read lifecycle. Budget: about 220–295 lines in four files.
- Use the [mounted lesson-frame outline cases](../../../tests/client/lesson-frame.test.tsx#L191-L348)
  for exact current selection, action/non-action semantics, disclosure and local Retry. Failures belong
  to `outline.tsx` for projection/controls or its scoped lesson styles for the presentation. Reuse
  [the retained material witness](../../../tests/client/step-material.test.tsx#L597-L647); no duplicate
  window-lifecycle or vendor disclosure tests.
- Use the [existing Russian ready-outline capture](../../../tests/e2e/russian-design-reading.ts#L175-L194)
  and [wide outline-only Retry](../../../tests/e2e/russian-design-reading.ts#L268-L365). Verify genuine
  normal reads first; a test-only filled projection is visual evidence, not native progress. Measure
  indentation/wrapping and geometry, hover/press and keyboard focus, track orientation and contrast,
  selected lesson and retained material; an adornment failure belongs to `lesson-styles.ts`.
  Keep the [final raster gate](../map.md#current-design-evidence-gate) separate from the ready tests.

## Acceptance criteria

- [ ] Ready overlays and the beside outline continue the strip tone, distinguish the material, accent the current lesson and wrap long titles. Lesson text is indented beyond its module even when a chevron is visible.
- [ ] Course tracks are muted and solid, with visible zero and filled states; module tracks are vertical. Meaningful states, scales and focus reach 3:1 without changing the existing metrics or scoring.
- [ ] Expandable modules respond to pointer and keyboard; lesson rows respond visibly without shifting siblings. No steps are inserted into the outline tree and unprepared modules are not made actionable.
- [ ] The overlay pin is static; the adjacent pin is actionable. Resize, toggling and overlay close preserve the existing focus, visibility preference and current target, except when the learner expressly chooses another lesson.
- [ ] A local outline Retry reads only the outline while keeping the open step and confirmed results; recovery selects the same lesson. Preserve the existing narrow error/recovery presentation where current source is unverified and carry its exact evidence debt forward.

## Comments

### Implementer self-check

| Rule | Owner and smallest seam | Witness and limits |
| --- | --- | --- |
| D2 / NAV-19 / S2: course heading, pin, progress copy and scale before the modules; outline continues the strip tone, separate from the material at both layouts | [Outline heading and scale](../../../packages/learn/src/client/reading/outline.tsx#L161-L185), [outline surfaces](../../../packages/learn/src/client/reading/lesson-styles.ts#L202-L225); mounted navigation region and actual installed pane | Mounted `the beside-step outline exposes its heading…` observes the heading by role. `recordReadyOutline` records the related paints for the exact ready board pairs, not from mount or a constant. Current installed pairs and tone are pending. |
| NAV-20 / D2 / S6: one current lesson, accented row and inward triangle | [Lesson action](../../../packages/learn/src/client/reading/outline.tsx#L102-L116), [selected indicator](../../../packages/learn/src/client/reading/lesson-styles.ts#L283-L292); mounted loaded and recovered outline | `the beside-step outline exposes its heading…` selects 1.2 and preserves current-module indication when folded. Each installed ready capture independently checks the exact 2.1 or 2.2 `aria-current`, checks selected paint/label contrast and preserves its board pair; installed paint pending. |
| NAV-50 / D2 / C-11: real wrapping, lesson text farther in than module text with the chevron present | [Outline module row](../../../packages/learn/src/client/reading/outline.tsx#L85-L99), [row styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L238-L281); installed pane only | `recordReadyOutline` measures text fragments, left edges, wrapper overflow and actual row rectangles against the six overlays and the beside-ready board. It expects wrap for the long fixture labels at 300 and in the beside rail. The wide board's ellipses do not override NAV-50. Installed geometry pending. |
| NAV-19 / D2 / D6 / C-13: solid muted zero track, distinct fill, horizontal course segments and vertical module tracks; existing progress, steps and points are independent, meaning ≥3:1 | [Scale projection](../../../packages/learn/src/client/reading/outline.tsx#L76-L84), [scale paint](../../../packages/learn/src/client/reading/lesson-styles.ts#L202-L235); mounted program input and installed zero fixture | Mounted `outline progress displays the supplied filled and empty course segments and module scales` checks independent 23%, 33% and 0% labels/values and fill dimensions. It is a non-network synthetic projection, **not** fill geometry or paint evidence. `recordReadyOutline` checks the native zero copy, zero dimensions and track orientation/contrast in the installed pane; its comparison of configured fill to track at zero is not a painted filled witness. |
| D2 / D6 / C-11 / Task hover criterion: pointer and keyboard disclosure; hover, pressed and focus response without sibling movement or a mouse focus ring; no new motion | [Disclosure](../../../packages/learn/src/client/reading/outline.tsx#L64-L124), [feedback paint](../../../packages/learn/src/client/reading/lesson-styles.ts#L238-L292); mounted navigation and installed inputs | The mounted beside test exercises keyboard folding, focus, selection, no extra reads on folding and axe. The call log is not write evidence. `checkOutlineInput` uses real pointer states on module/current/other lessons and keyboard activation plus pre/during/post row boxes; see the correction below for its contrast scope. Inputs, reduced motion and paint are pending browser evidence. |
| NAV-08/09/13/40/51 / D2 / C-11: modules and prepared lessons only, no step rows, breadcrumbs, inert footer icons or help; no preparation on click | [Outline rows](../../../packages/learn/src/client/reading/outline.tsx#L64-L124); mounted navigation | The beside test checks non-actionable unprepared module and no step buttons, successful prepared-lesson selection and unchanged current title after collapse. Diff inspection: no additional links, actions or study writes. Lesson selection still delegates to the existing first-step owner. |
| NAV-25/26/27/28/39/44/45 / D2 / S10: static overlay pin, working adjacent pin, pane-width behavior, focus and target through overlay close, resize and explicit lesson select; no change to preference ownership | [Pin projection](../../../packages/learn/src/client/reading/outline.tsx#L161-L171), [unchanged frame](../../../packages/learn/src/client/reading/lesson-frame.tsx#L130-L192) | Mounted `opening the overlay, resizing and selecting another lesson…` uses pane width, menu, Escape and focus; beside test unpins and reopens. `recordReadyOutline` checks the pin kind on each assigned installed ready board. Native preference persistence and restart were not changed or repeated. |
| NAV-31/46 / T11 / D3 / §3.4: outline-only refusal is not an empty program; same retained open material and confirmed metrics; one exact `getProgram` Retry, no `getStep` or separate indicator, same selection on recovery | [Failure and dispatch](../../../packages/learn/src/client/reading/outline.tsx#L28-L52), [wide failure style](../../../packages/learn/src/client/reading/lesson-styles.ts#L292-L304); independently controlled mounted reads, existing guarded native retry | Mounted `outline retry and recovery keep the selected marker…` checks retryable vs non-retryable failures, disabled Retry while pending, no duplicate indicator, same marker and points, and focus. Reused `outline retry keeps the independent step body and controls` verifies the same material node and no extra step request. `captureNavigationError`/`retryOutline` preserve the genuine material, capture only the exact 1440 outline refusal, hold the exact successful Retry, and count one program request and zero step requests. Installed evidence pending. |
| D3 / NAV-30/47/48/49 / `getProgram` snapshot and retry: retain exact step-error target and edition rules, diagnostic refusal, course/error classification and request/version ordering; no contract or storage writes | Unchanged frame/window/Host; only [Outline](../../../packages/learn/src/client/reading/outline.tsx#L131-L202) projects the same read state | Scope inspection: no transport, route, stream, persistence, refusal codes or late-acceptance logic changed. The mounted material suite covers loading/retry/Back, diagnostic refusal and explicit edition replacement. Specialized pre-existing [stale snapshot](../../../tests/client/program-refresh.test.tsx#L262) and [edition ordering](../../../tests/client/step-window.test.tsx#L520) tests were not repeated as ticket 04 behavior. |
| D7 / NAV-ERROR / NAV-RESTORE: narrow error/recovery is preserved, not reinterpreted from historical evidence | Existing narrow refusal, controls and tone remain; the recovered ready tree shares the established ready composition | No narrow-specific correction. All [12 exact current structures and rasters](../spec.md#L221-L243) remain open for the authorized Dot/final design-review route. Existing mounted Retry is not raster evidence. |

**Design inputs.** Visually inspected the six [exact ready originals](../map.md#ready-outline-originals-and-sheets) and matched each by ID to the prior `design/dsl79-candidates/` frame in the Task worktree. The older frames retain the lesson selection and triangle but give the module label more inset than its lessons and separate the strip and outline surfaces more strongly; they are true zero, not the originals' nonzero state. Viewed both exact 1440 `TEXT-STEP` originals and both sets of prior frames, `design/dsl79-candidates/<ID>.png` and the Group 1 `design-<ID>.png` frames in `playwright-DfGi0h/stand-placeholder-Russian--1cb73--batch-outline-and-material/`: the wide original carries the same tonal hierarchy and a local, prominent Retry alongside uninterrupted material; unlike the reference, use wrapped titles per NAV-50 and no inert bottom controls per NAV-51. Viewed exact C-11 and C-13: use native disclosure, short stable state response and separate progress scales; do not copy the illustrative steps, breadcrumbs or scoring controls. All comparisons here are **baseline only**.

**Filled browser boundary.** The installed helper currently exposes only one held or refused exact read via [the guarded design seam](../../../tests/e2e/russian-reading-route.ts#L161-L199). The only projected response helper is [list-only](../../../tests/e2e/russian-reading-route.ts#L415-L462). Creating a filled outline projection would cross the router boundary, so it was reported before implementation and left untouched. Live filled geometry/contrast needs a separately authorized guarded witness; it must not replace the ordinary native zero pass. No browser, Penpot, stand, profile or credentials were accessed in this handoff. Current candidate pairs, live input/geometry/contrast and the four-theme axe/appearance evidence remain to run on the coordinator's authorized installed build.

**API source.** Local locked `@deepseek-ai/dsh-client-ui-primitives` `0.3.0-rc.4`, `lib/types/client/DisclosureRow.d.ts:3–29` exposes `leadingClassName` and row activation; `src/client/DisclosureRow.tsx:65–122` confirms the decorative slot, controlled disclosure and non-expandable non-actionable row; `src/client/DisclosureRow.module.css:30–73` confirms the leading flex slot and native sizing. `src/client/Button.tsx:28–33` and `Button.module.css:36–53` confirm the native buttons' type and ghost/primary behavior. Context7 returned a quota error for Playwright; this change uses the installed 1.66.1 types and existing in-project APIs, not unverified hosted docs.

**Focused receipts.** Worktree `ticket-dsh-learn-roadmap-82-04`, implementation `9bb4dc68bddfebdbd893b7c0ab0c47231f3ec295`, integration base `ce4b380cf372f7583555bf4314c1dfab75ce67f8`, local `origin/main` `42d3c50653cdda8dabb4706650019987d09f81bd`. Node `v24.22.3`, locked pnpm `11.9.0`. The local merge of `task-dsh-learn-roadmap-82` into this ticket branch reported `Already up to date`. Receipts are in the ticket worktree under `.local/task-runs/dsh-learn-roadmap-82/ticket-04/` as separate `<name>.head`, `<name>.stdout`, `<name>.stderr` and `<name>.exit` files. No aggregate was run.

| Receipt and checked scope | Command | Actual exit / result |
| --- | --- | --- |
| `install`, integration base | `pnpm install --frozen-lockfile` | 0, lockfile resolution unchanged |
| `mounted-red`, integration base plus new heading assertion | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'beside-step outline'` | 1, missing generated `dsh-learn/remote` on fresh checkout |
| `build-prerequisite`, same input | `pnpm run build` | 0, generated Host, declarations and Web client for tests; not installed |
| `mounted-red-after-build`, same test input | Same focused Vitest command | 1, expected missing accessible course heading |
| `mounted-green-heading`, integration base plus first production correction | Same focused Vitest command | 0, 1 passed (6 outside filter) |
| `format-first`, `eslint-first`, before formatting/JSDoc correction | `pnpm exec prettier --check` and `pnpm exec eslint --max-warnings 0` on the four owned code files | 1 and 1, reading helper formatting and missing JSDoc `@returns`; retained separately |
| `mounted-final`, implementation | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-material.test.tsx` | 0, 29 passed in 2 files (includes mounted axe) |
| `typecheck-final`, implementation | `pnpm run typecheck` | 0, TypeScript and existing floors; 99.78% / 100.00% |
| `format-final`, `eslint-final`, implementation | Same four-file Prettier and ESLint commands | 0 and 0 |
| `diff-final`, integration-to-implementation scope | `git diff --check ce4b380cf372f7583555bf4314c1dfab75ce67f8..HEAD` | 0 |

### Group 3 correction self-check

| Rule / review finding | Owner and existing seam | Corrected witness and limit |
| --- | --- | --- |
| D6 / C-11 / Task hover: distinguish rest, hover and press; readable foreground and ≥3:1 focus/meaningful indicators, no mouse focus frame or moving neighbours | [Outline row styling](../../../packages/learn/src/client/reading/lesson-styles.ts#L239-L292); [Russian installed input check](../../../tests/e2e/russian-design-reading.ts#L531-L696) | The actual disclosure, peer 2.2 and selected 2.1 receive real hover, held press and keyboard focus at 640 px. The scoped flat-paint probe resolves and composites the actual CSS paint stack; distinct sRGB row swatches track pointer feedback, not a 3:1 gap between subtle backgrounds. Each label is checked at 4.5:1; the selection triangle and each keyboard ring are checked at 3:1 against their backing. Row and outline bounds are compared, and each state has a separate frame. Shared `checkContrast` still covers current highlight, focus and scales in ready captures; its closed selector set cannot measure these other states. Installed runs and raster review pending. |
| D2 / NAV-50 / S2/S6: indent and wrap readable labels without clipping | [Outline row styling](../../../packages/learn/src/client/reading/lesson-styles.ts#L239-L281); [Russian ready geometry](../../../tests/e2e/russian-design-reading.ts#L390-L523) | Counts text-only Range fragments and checks each against the actual row and its nested label box, including both axes within 1 CSS px. Counts alone and an outline scroll-width check are not accepted as fit. The seven exact ready captures and their geometry checks remain to run. |
| D3 / NAV-31/46 / T11 / `getProgram`: retained material, confirmed metrics and working Next during outline Retry | Unchanged [material/Next projection](../../../packages/learn/src/client/reading/step-material.tsx#L233-L245); [Russian held outline Retry](../../../tests/e2e/russian-design-reading.ts#L885-L959) | The exact same Next DOM node must be visible and enabled before Retry, while the sole exact `getProgram` reply is held, and after the same selection recovers. The original material node, unchanged metrics, disabled pending Retry, one program request and zero `getStep` calls are still checked. Installed witness pending; mounted material tests are independent, not browser evidence. |
| D7 / NAV-ERROR / NAV-RESTORE: preserve narrow baseline; no unverified narrow variant changes | [Course title projection](../../../packages/learn/src/client/reading/outline.tsx#L132-L174) and [heading and pin styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L202-L218); [mounted outline failure](../../../tests/client/lesson-frame.test.tsx#L380-L427) | At 300 px a failed overlay renders the original `strong`, static decorative pin and enabled Retry. The old title style is restored; only the heading used in ready or beside layout prevents pin shrink. The failure surface, progress fallback, request and focus owners remain unchanged. DOM red/green verified; no claim of current narrow structure or raster parity. |
| D2 / NAV-25/40: disclosure read isolation | Unchanged [disclosure action](../../../packages/learn/src/client/reading/outline.tsx#L85-L101); [mounted beside case](../../../tests/client/lesson-frame.test.tsx#L230-L273) | Snapshot the call log immediately before the action; folding must not add a recorded read. This asserts neither a particular bootstrap sequence nor absence of writes. Other rule witnesses above are unchanged. |

**Remaining product witness.** On the authorized installed build, the existing Russian base Light
batch must include 640 `Program 2.1` (`6355b972-e08b-8059-8008-f1051e8c06a6`) for the three
input rows and 1440 `navigation-only` (`56dfeee2-bda7-806c-8008-f105dc772764`) for the held Retry
and retained Next, as well as the exact ready pairs. Compare the frames for actual raster response
and measure the remaining supported theme states and reduced-motion behavior at product check. Native
zero track evidence stays separate from the synthetic mounted filled values. A rendered nonzero
course segment and a rendered vertical module fill against their tracks still need an authorized,
same-outline installed witness; no new shared router, projection, or fixture was introduced.
All [12 current narrow variants](../spec.md#L221-L243) remain open for exact current structure, PNG
and installed comparison. No stand, browser, reconciliation, port 43182 or Penpot access; no aggregate.

**Correction receipts.** Scoped worktree `review-dsh-learn-roadmap-82-g3`, base and unchanged Task
head `b1c0328b6d0e56b1d2aabca21c180e8196a45ecb`, local `origin/main`
`42d3c50653cdda8dabb4706650019987d09f81bd`. The corrected code tested in the worktree is committed
at `8adf0fb52a7a84c9b66ccfff9a660402211f3bc4`. Node `v24.22.3`, pnpm `11.9.0`;
`pnpm install --frozen-lockfile` exited 0 without resolution changes, own CodeGraph index initialized.
`git merge --no-edit task-dsh-learn-roadmap-82` on the correction branch: 0, `Already up to date`.
Receipts are under `.local/task-runs/dsh-learn-roadmap-82/group-3-correction/` in the correction
worktree, with separate `<name>.head`, `<name>.stdout`, `<name>.stderr` and `<name>.exit` files
for focused runs. In the table, `<owned files>` is the four changed code files in ticket 04 scope.

| Receipt / checked input | Command | Actual exit / result |
| --- | --- | --- |
| `build-prerequisite`, base plus mounted assertion | `pnpm run build` | 0, built Host, types and Web client for tests, not installed |
| `mounted-red`, base plus mounted assertion | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'outline failure keeps focus'` | 1, expected `STRONG`, received `H2`; 7 skipped |
| `mounted-green`, narrow headline/pin correction | Same focused Vitest command | 0, 1 passed, 7 skipped |
| `eslint-first`, first browser assertion edit | `pnpm exec eslint --max-warnings 0 <owned files>` | 1, missing JSDoc and complexity 11; corrected |
| `mounted-final`, corrected code | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-material.test.tsx` | 0, 29 passed in 2 files |
| `typecheck-final`, corrected code | `pnpm run typecheck` | 0, 99.79% and 100.00% |
| `eslint-final`, `format-final`, corrected code | `pnpm exec eslint --max-warnings 0 <owned files>`; `pnpm exec prettier --check <owned files>` | 0, no lint output; 0, all matched files formatted |
| Correction commit and scope checks | `pnpm run lint:commit` on correction message; `git diff --check`; `git diff --cached --check` | 0, 0, 0 |

### Final review correction — 2026-12-29 UTC

| Rule / finding | Owner and witness |
| --- | --- |
| NAV-50 / D2: measure the intended wrapping rows | [Outline geometry](../../../tests/e2e/russian-design-reading.ts#L394-L470) now matches the exact published labels «2. Основы асинхронного программирования» and «2.5 Когда асинхронность не помогает», verified in [the Russian curriculum fixture](../../../tests/fixtures/sample-course/russian-reading-data.ts#L47-L60). The lesson is scoped to the named module. Existing fragment bounds and wrapping checks, actual read readiness and current-lesson ARIA checks remain. No production outline markup or styles changed. Installed measurement not run. |
| D3 / D7: do not infer narrow outline failure or recovery | All [12 exact variants](../spec.md#L221-L243) still require current structure, exact PNGs and installed comparisons. No narrow outline error styling, read guard or registry change. |

**Scope decision for standards observations (02/04).** Keep the [exact issued image GET guard](../../../tests/e2e/russian-design-reading.ts#L138-L201)
independent of the [exact RPC boundary](../../../tests/e2e/russian-reading-route.ts#L161-L199): the
former scopes an issued file URL, method and request context, and rechecks after held delivery;
the latter scopes a typed operation/envelope and address. Sharing a predicate would obscure those
separate obligations. Keep state assertions with their existing capture phase; there is no new
lifecycle or distinct shared owner to justify extraction or indirection solely for file length.

**Open installed witnesses (coordinator, separately authorized final product check).** A painted
nonzero course segment and vertical module fill against their tracks must both be observed. Genuine
native zero and the mounted filled projection do not prove that paint. The combined T12 witness of
authored prose following the image and its source remaining available during the same failure and
Retry is also pending: [ticket 02](02-stabilize-lesson-image.md#integrated-review-and-installed-image-witness)
separates native file evidence from mounted prose/source evidence. No workaround or changes to the
shared adapter, registry or fixture. See [ticket 03](03-center-reading-column.md#final-review-correction--2026-12-29-utc)
for the exact code head and scoped check receipts, including first lint and formatting failures.

**Final finding recheck.** The [outline input check](../../../tests/e2e/russian-design-reading.ts#L689-L708)
matches the exact module title inside the disclosure row with `role="button"`. Folding adds
«Содержит текущий урок» to the row's accessible name without changing the title. The locator now
continues to target that row for the existing expanded-state, focus and keyboard checks; captions
outside it cannot match. No production changes. At code head `def646de3b22f23ff23f0261d8c6aafe9cbdf997`,
the Russian design batch's `outline and material` case collected exactly once with `playwright test
--list`; scoped ESLint and Prettier, root TypeScript and diff checks all exited 0. Separate command,
head, stdout, stderr and exit receipts are in `.local/task-runs/dsh-learn-roadmap-82/final-locator-followup/`.
Collection is not execution; installed input and paint remain for the coordinator's authorized check.

### Integrated group and whole-Task reviews — 2026-12-29 UTC

- Group axes reviewed `ce4b380c...b1c0328b` and rechecked `dd2bbd2f`. Standards: all three minor
  findings closed (narrow failure markup, clipped-fragment detection, read deltas). Spec: the major
  contrast-assertion and minor retained-Next gaps were corrected in the test as written, not claimed
  as executed on the installed build. No open critical/major group finding.
- Whole-Task axes used fresh `origin/main` `42d3c50653cdda8dabb4706650019987d09f81bd` and reviewed
  through `dd2bbd2f`, then affected findings through `e2841ebe`. Standards A–C: A1/A4 clean (reading
  ownership and native boundary), A2 n/a, A3/A5 documented cohesion tradeoff; B6/B8/B10/B11/B13 and
  B42 clean (unchanged workflow owners, narrow native reuse, no new abstraction, used helpers,
  documented exact-arrow choice), B7/B9 documented GET/RPC guard tradeoff, B12 n/a; C14/C15 and
  C17–C19 clean (local state, scoped I/O, guard/geometry readability and invariants), C16 fixed by
  addressing the exact outline rows. Both tradeoffs were accepted without shared-owner edits.
- Whole-Task Spec: the major material-region jump is corrected in [03](03-center-reading-column.md#final-review-correction--2026-12-29-utc);
  the later stateful collapse locator regression was corrected and the same reviewer closed it.
  The compact list item that shares its prose with a wide block still has no separate measurable
  text box; retain the documented D4 limitation without changing the native renderer. No open
  critical/major implementation finding. Actual installed product evidence is still required:
  12 exact current outline structures/PNG pairs, four theme modes and geometry/input/axe, painted
  nonzero and the combined source/prose T12 case. Native zero and mounted filled evidence are not
  merged into a live claim. The scoped final receipt tree is `.local/task-runs/dsh-learn-roadmap-82/g3-focused/`.

- 2026-12-29 — Group 3 resolved. The single corrected locked `pnpm run check` on
  `61a3eba7f6b767e13ed88034d93bdcefae94c270`, base `42d3c50653cdda8dabb4706650019987d09f81bd`,
  exited 0: 2,592 Node/client passes, three skipped; 141 offline stand passes. Exact command and
  split receipt: `.local/task-runs/dsh-learn-roadmap-82/g3-aggregate-61a3eba/`. No stand operation
  or current design recheck in this group. Closing the implementation ticket does not close
  the installed-witness and current-design requirements above.

### Current narrow outline refusal correction — 2026-12-29 UTC

The coordinator supplied the revision 2346 originals and twelve exact installed comparison pairs
(`design/current-2346/receipt.tsv` and `current-narrow-comparison/browser/verified-pairs.tsv` in
the Task run). For this correction, inspected the actual source and candidate PNGs for 300 px
`cce83b1c-a731-8066-8008-f1042ed7ffa1` and 640 px `6355b972-e08b-8059-8008-f1051e8c0808`.
Both showed the same finding: a separate filled patch and dot instead of open copy and a circled
warning, condensed spacing, and missing return-to-step guidance. At 300 the heading wrapped under
the dot. These are pre-correction pairs; the six restored boards did not require a change.

| Rule / finding | Owner and witness |
| --- | --- |
| D6/D7: open overlay error on the outline surface, recognizable warning, hanging title and spaced Retry | [Failure markup](../../../packages/learn/src/client/reading/outline.tsx#L30-L66) reuses the native material warning icon, decorative inside the alert; [outline-local styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L312-L339) remove the filled patch and keep the heading's line starts beside the icon. [The exact narrow error capture](../../../tests/e2e/russian-design-reading.ts#L1905-L1949) checks open paint, icon, text fragments and relative gaps before the pre-existing restore; browser assertions collected, not executed. |
| D2 / NAV-19/25/44/45/51: existing course heading, progress and static pin; existing menu closes to the same step, no prototype action | [The mounted lesson](../../../tests/client/lesson-frame.test.tsx#L381-L450) checks exact EN/RU return-to-step guidance, its absence beside the step, decorative pin/icon, Retry as the sole outline button, and Escape from Retry returning focus to the existing menu and preserving the selected marker. Existing narrow browser read counts and step/progress checks are retained. |
| D3 / NAV-31/46 / T11 / `getProgram`: refusal remains local; typed unreadable and Retry behavior, accepted material and focused recovery unchanged | [Mounted Retry and recovery](../../../tests/client/lesson-frame.test.tsx#L326-L377) and [independent material and controls](../../../tests/client/step-material.test.tsx#L765-L790) pass unchanged; the overlay message adds one localized sentence only. The existing exact browser hold and Retry still checks one program read, no step read and the same lesson. No ready, restored, beside, material, frame, palette, route or registry changes. |

Focused receipts: isolated branch `review-dsl82-narrow-correction`, parent
`67802a6c743a0c498e9839dca15b710074a1a5ce`, main `0bfa5cd81b8bea6dcf7239ea14776e7016e6dd90`.
Receipt stems below name split `.command`, `.head`, `.stdout`, `.stderr`, `.exit` and, for changed
inputs, `.diff` files in `.local/task-runs/dsh-learn-roadmap-82/current-narrow-correction/`.
The focused checks record that parent and the checked working diff.

| Check | Command and actual result |
| --- | --- |
| `install`, `build-prerequisite` | `pnpm install --frozen-lockfile`; `pnpm run build`: both 0, build generated the mounted test prerequisites only. |
| `mounted-red`, `mounted-green` | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx -t 'outline failure keeps focus'`: 1 (missing expected EN guidance), then 0 (one pass, seven outside filter). |
| `format-first`, `format-write`, `format-final`, `format-rerun` | Scoped `pnpm exec prettier --check`: 1 (three changed files needed formatting); formatted only those three; both later scoped checks 0. |
| `typecheck-final`, `typecheck-rerun` | `pnpm run typecheck`: 2 on two mounted role-locator options, then 0 after using anchored role names; type coverage 99.79% / 100%. |
| `eslint-rerun`, `mounted-rerun` | `pnpm exec eslint --max-warnings 0` on five code files: 0; `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-material.test.tsx`: 0, 30 passes. |
| `collection` | `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'placeholder Russian design capture batch.*outline and material'`: 0, one case listed. No browser execution. |
| `commitlint` | `pnpm run lint:commit` on the correction message: 0. |

The correction is scoped to the six refusal overlays at 300/480/640 for 2.1/2.2. The authorized
native stand had already stopped. No corrected package was installed and no browser or stand was
run for this correction; the same reviewer rechecks the affected lines and the existing design
finding. The coordinator owns the aggregate and the acceptance decision.
