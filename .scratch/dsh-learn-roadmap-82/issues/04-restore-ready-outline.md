# 04: Restore ready outline hierarchy and response

**What to build:** Keep the learner oriented in a distinct ready outline with readable hierarchy,
focused controls, solid progress tracks and the same open step through local failure and Retry.

**Blocked by:** [02 — Keep reading stable while an image loads or fails](02-stabilize-lesson-image.md)
(shared reading-browser helper) and [03 — Restore the centered reading column](03-center-reading-column.md)
(shared lesson stylesheet; 01 is transitive, including the mounted lesson-frame tests).

**Status:** ready-for-agent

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
| D2 / D6 / C-11 / Task hover criterion: pointer and keyboard disclosure; hover, pressed and focus response without sibling movement or a mouse focus ring; no new motion | [Disclosure](../../../packages/learn/src/client/reading/outline.tsx#L64-L124), [feedback paint](../../../packages/learn/src/client/reading/lesson-styles.ts#L238-L292); mounted navigation and installed inputs | The mounted beside test exercises keyboard folding, focus, selection, no extra reads/writes on folding and axe. `checkOutlineInput` uses real pointer states on module/current/other lessons and keyboard activation plus pre/during/post row boxes; the focused installed appearance seam samples actual contrast. Inputs, reduced-motion and paint are pending browser evidence. |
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
