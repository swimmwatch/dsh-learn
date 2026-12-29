# 02: Keep reading stable while an image loads or fails

**What to build:** Keep the learner's caption, alternative, source, surrounding text and Next usable
when a protected lesson image is delayed or fails. Keep any layout effect local to the figure.

**Blocked by:** None (can start immediately after plan approval).

**Status:** resolved

## Inputs

- [Spec D5](../spec.md#L94-L106) and [fixture/browser scope](../spec.md#L187-L199),
  [Task T12 and acceptance](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L68-L78),
  [STEP-18/25](../../../docs/business-logic/lesson-steps.md#L40-L46), [STEP-21](../../../docs/business-logic/lesson-steps.md#L60-L65),
  [image view](../../../docs/contracts/entities/course.md#L901-L918) and [protected file response](../../../docs/contracts/reading.md#L1195-L1227).
- [Existing figure](../../../packages/learn/src/client/reading/step-image.tsx#L20-L79), [material source association](../../../packages/learn/src/client/reading/step-material.tsx#L126-L166),
  [real SVG/caption seed](../../../tests/fixtures/sample-course/reading-fixture.ts#L629-L661) and
  [issued image failure/omission assertions](../../../tests/client/step-source-image.test.tsx#L344-L462).

## Boards and states

- `TEXT-STEP` ready is the material context, not a held-image board. Use, for example,
  `design/6355b972-e08b-8059-8008-f1051e88fbad.png` (`Sidebar 640 / 03 text`) and
  `design/56dfeee2-bda7-806c-8008-f105dc7728ee.png` (1440 hidden outline), through the bottom of the
  [ready lesson](../map.md#text-step-originals). Their code/text hierarchy is not a new requirement for this ticket.
- `C-07` `design/e24280e9-9035-8039-8008-eaad05658600.png` is the available/earlier/unavailable
  source context. **T12** is a runtime witness: real issued image, known-size pending → loaded where
  known, unknown-size pending → loaded, local failure → Retry, and absent without fetch. `Loading / text`
  and `Error / text / load` are step reads, not media boards. No invented Penpot state.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/step-image.tsx`,
  `tests/client/step-source-image.test.tsx` and `tests/e2e/russian-design-reading.ts` only. Keep the
  figure slot and computed dimensions local to `StepImage`; no shared lesson stylesheet, material
  wrapper or seed change in parallel with 01. If an owned slot cannot be finished without a shared
  edit, replan that file before work, not a duplicate frame or style owner. Budget: about 220–290
  lines in three files; no generalized interceptor.
- Mounted `apply(ctx)` owns the alt, Retry, focus and issued-address cases. Extend the existing
  [exact image retry test](../../../tests/client/step-source-image.test.tsx#L344-L436) only where
  the new slot changes an observable result; a failure points to `step-image.tsx`. Keep native
  source safety and omitted/unavailable coverage separate; do not retest browser loading.
- In the [existing Russian reading page](../../../tests/e2e/russian-design-reading.ts#L92-L123),
  use its owned page-local control boundary for only the exact, already issued image GET. Verify an
  ordinary native load, then hold/refuse only the matched response and clean up its handler. On the
  same fixture use test-local presentation data for a visible text witness below the image and a
  source association where the original seed lacks them. Do not change the seed, DTO or common unary
  interceptor. Measure offsets of figure, following text, Next and shared edges before/during/after
  against the current pane, independent of ticket 01/03 geometry. An incorrect Learn displacement
  points to the figure. If the existing page boundary cannot prove the required case, report that
  exact witness gap before claiming completion; no new test seam or mount-only substitute for pixels.

## Acceptance criteria

- [ ] Pending and failed image states preserve surrounding prose, caption, visible alt and source association; a local failure does not replace the step. The accessible alternative is not duplicated after loading.
- [ ] Local Retry uses only the same authorized image address, with sensible focus and no step reread. Omitted/unavailable files keep their distinct explanation and do not fetch or expose an invalid action.
- [ ] With trusted dimensions known in advance for that exact image, its slot is reserved before load and later text does not shift. Do not invent dimensions in the DTO or count the decoded/fixture SVG size as pre-load evidence.
- [ ] Without known dimensions, the local fallback is bounded and the resulting movement is measured, not declared zero. Keep actual file access, retention, layout measurements and synthetic display values separate in the receipt.

## Comments

- 2026-12-28 — Implementer self-check on `0389db3540af66b7d6cf49f835a437c647a45e2a`, with
  `task-dsh-learn-roadmap-82` merged (already up to date at `96432bb0d7b86838ca7b866c9ad07633ed3dbbe6`).
  The only behavior owner changed is [StepImage](../../../packages/learn/src/client/reading/step-image.tsx#L11-L74).
  The mounted seam supplies independent literal names and paths, visible DOM and focus, and counts
  RPCs; it cannot measure pixels. The scoped [Russian browser scenario](../../../tests/e2e/russian-design-reading.ts#L348-L440)
  supplies measurements on the installed panel; collection alone does not run it.

| Rule / design detail | Owner and behavior | Smallest witness and result |
| --- | --- | --- |
| D5; STEP-18/25: keep caption and visible alternative in pending/error/Retry | `StepImage`: caption and text remain outside the media slot | [`retries one authorized image`](../../../tests/client/step-source-image.test.tsx#L344-L449) checks visible replacement text, caption identity and alert/status locality. Installed visibility in `retainedImageContext` is not run. |
| STEP-25: one accessible alternative after load | `StepImage`: image supplies its accessible name; visible description is excluded from the accessible caption | Same mounted case verifies exact named image and `aria-hidden` on the retained description; axe result is empty there. |
| STEP-21; T12: local failure retains the step, neighboring content and Next | `StepImage` is inside the existing [block presentation](../../../packages/learn/src/client/reading/step-material.tsx#L145-L165); no material or navigation replacement | Mounted case keeps the neighboring image and text. `retainedImageContext` checks ready prose, a following paragraph, source, enabled Next and no step failure; live witness not run. |
| STEP-18; C-07 available source: image error does not remove opening its source | Unchanged block presentation and [source controls](../../../packages/learn/src/client/reading/step-source.tsx#L25-L56), independent of the figure | Mounted image case opens the image's pinned source after another image error; exactly one source read. The live test uses a display-only source and does not claim a native source read. |
| C-07 earlier version: preserve the pinned source and its label | Unchanged source controls; no URL or version derived from image state | [`reads the exact pinned reference`](../../../tests/client/step-source-image.test.tsx#L204-L245) proves version, source action and focus on return. |
| C-07 unavailable: display association without inventing an action or another version | Existing non-actionable source chip; synthetic Russian source is explicitly unavailable | Mounted [`keeps unavailable chips`](../../../tests/client/step-source-image.test.tsx#L741-L777) preserves explanation and rejects invalid actions. Browser display-only check is not run. |
| D5; ImageBlockView: distinguish omission, unavailable file and invalid/foreign address | `StepImage` retains independent unavailable and omitted branches; uses unmodified `stepFileUrl` | Mounted [`shows an unavailable image`](../../../tests/client/step-source-image.test.tsx#L452-L480) has no emitted image or Retry, and the mounted retry case separately includes omitted and non-issued input. No live omitted GET witness from this seed. |
| D5; protected file read: use the same genuine issued link and keep GET scoped to exact course/file | `StepImage` remounts only the failed image and reuses the issued `src`, with no new request API, schema, persisted data, cache key or step read | Mounted image case asserts exact address, untouched neighbor and one total step request. Browser normal render permits no file interception; scenario only controls that same absolute URL's GETs on the authenticated disposable page/main frame, no redirects into the handler, and removes that handler in `finally`. Actual protected file response not run here. |
| STEP-18; Retry transition and keyboard focus | `StepImage` transfers focus to its figure without scrolling before removing the button; pending state exposes status | Mounted case checks figure focus, status and media slot reuse. Browser presses Enter, samples scroll before/after, and expects exactly two selected file GETs across the refusal and local Retry; not run. |
| D5; known dimensions: reserve genuine same-file dimensions if already held, no later-text shift | Neither the current `ImageBlockView` nor the issued `FileLink` or the displayed fixture carries pre-load dimensions. No new size data, trusted-size branch or simulated native proof was added | Input contract inspection. A decoded SVG is not a known-size-before-load witness. This case is not witnessed; obtain genuinely available advance dimensions before claiming it. |
| D5; unknown dimensions: restrained fallback inside figure, no asserted zero displacement | `StepImage` reserves `6rem` for feedback, lets legible content exceed it if necessary and returns loaded image to its intrinsic layout | Mounted red/green proves the CSS input only. Browser records actual reserved size, pane/strip/summary/prose edges, figure, source, following paragraph, Next and scroll at pending, failed, retry-pending and loaded; checks resulting displacement is local. No browser measurements yet. |
| Fixture/browser scope; acknowledged ordinary file versus synthetic presentation | `russian-design-reading.ts` only: one exact correlated native fixture `getStep` success is projected for following prose and a display-only source, after the unmodified figure loads; no seed, DTO, shared helper or source read change | [Scenario implementation](../../../tests/e2e/russian-design-reading.ts#L146-L282) and test collection. The `russian-image-t12` attachment separates file access, the synthetic context and positions; not collected live. |
| Ready `TEXT-STEP` composition, hierarchy and density at 640 and 1440 hidden outline | No change to prose, code, theory or Primary Next. Retain the real diagram and its caption although neither ready original depicts a held image or the fixture's diagram | Compared retained board and DSL-79 candidate PNGs for `6355b972-e08b-8059-8008-f1051e88fbad` and `56dfeee2-bda7-806c-8008-f105dc7728ee`: originals show the full lesson and footer; baselines show the SVG/caption/text alternative above theory and Next. No new pair or theme observation. |
| C-07 details; T12 accents/states/controls | Available, earlier, and unavailable reference variants stay with their existing owner. The local status, alert and native outline Retry remain separate from page skeleton/error; no animation or new control | Inspected retained C-07 `e24280e9-9035-8039-8008-eaad05658600`; no matching prior product PNG present. Mounted checks above cover meaningful source states and focus. Installed light/dark, focus, hover/pressed, contrast, axe, and live transition checks remain product work. |
| Design evidence boundary | T12 is runtime only; no fabricated Loading/Error image board; 12 outline board evidence debt unchanged | [Map](../map.md#current-design-evidence-gate); two ready pairs are historical inputs, not new acceptance evidence. |

Receipts are in the ticket worktree's ignored `.local/task-runs/dsh-learn-roadmap-82/`; each stem has
separate `.stdout`, `.stderr`, and `.exit`. Node `24.22.3`, pnpm `11.9.0`. The pre-fix checks were
at base `96432bb0d7b86838ca7b866c9ad07633ed3dbbe6` (red checks add only the mounted test); final
checks used the merged code revision above. The later Comments commit changes no checked code.

| Command and scope | Receipt stem / actual exit and result |
| --- | --- |
| `codegraph init . </dev/null`; `pnpm install --frozen-lockfile` in this worktree | `codegraph` 0, `install` 0 |
| `pnpm exec vitest run --project client tests/client/step-source-image.test.tsx -t 'retries one authorized image'` | `mounted-red` 1 (fresh-worktree `dsh-learn/remote` not yet built); after `pnpm run build` (`prerequisite-build` 0), `mounted-red-after-build` 1 for missing `6rem` reserve |
| `pnpm exec vitest run --project client tests/client/step-source-image.test.tsx` | `mounted-green` 0 and integrated `final-mounted` 0, 21 tests each |
| `pnpm exec tsc -p tsconfig.json && pnpm exec tsc -p tsconfig.client.json` | `types-first` 2 (initial type import); `types-second` and `final-types` 0 |
| `pnpm exec eslint --max-warnings 0 packages/learn/src/client/reading/step-image.tsx tests/client/step-source-image.test.tsx tests/e2e/russian-design-reading.ts` | `lint-first` 1 (complexity, void arrows and JSDoc); `lint-second` and `final-lint` 0 |
| `pnpm exec prettier --check packages/learn/src/client/reading/step-image.tsx tests/client/step-source-image.test.tsx tests/e2e/russian-design-reading.ts` | `final-format` 0 |
| `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'outline and material'` | `final-browser-collect` 0, one collected test; no browser, stand or geometry run |
| `git diff --check task-dsh-learn-roadmap-82...HEAD` and `git diff --name-status task-dsh-learn-roadmap-82...HEAD` | `final-diff` 0, three authorized code files; `code-commit-lint` 0 for the implementation subject |

Context7 was quota-limited; the Playwright route, frame, response and cleanup APIs were checked in
the installed Playwright `1.66.1` declarations and the existing owned read helper. No stand, Penpot,
aggregate or owner-app check ran. Coordinator: select the exact 640 ready cell in the existing
Russian `outline and material` phase on the owned disposable build to run T12 and retain the
attachment, then do remaining product/design checks. Native known-size and live omission are not
proved by that input; no new board, DTO or route is approved to manufacture them.

### Group 1 review correction

- Code commit and checked merged candidate `95c60195d408366ed6394acb6ee0ef8b2be98133` on Task base
  `6721fe8bdfd15220e057844adee2f1f713185ff7`; local Task tip already an ancestor. This section
  supersedes the earlier browser rows about synthetic following prose/source and a projected `getStep`.

| Affected rule | Owner and witness |
| --- | --- |
| D5/T12, `getCourseFile`: exact issued native address and safe scope/lifetime | [Russian file handler](../../../tests/e2e/russian-design-reading.ts#L136-L212) accepts only the observed course/file address, same authenticated disposable page/main-frame image GET, no redirect or service worker. It refuses the first, permits the second unchanged, releases both pending decisions and drains active handlers before unregistering the exact route; sanitizes registration, delivery and cleanup errors. Removed the second protected unary interceptor entirely. No common router, fixture, seed, DTO or production transport changes. Ordinary decoded image and controlled file response are separate observations; live execution not run. |
| STEP-18/25, STEP-21, C-07: caption/alternative, source and other content survive failure/Retry; local Retry does not reread the step | [Mounted image case](../../../tests/client/step-source-image.test.tsx#L344-L463) now locates the source in the figure's block, puts distinct prose after it, verifies ordering and retains the same caption, source and following prose across failure and Retry. Existing exact file address, neighbor, accessible alt, focus, source action, one step read, omitted/unavailable and axe checks stay. Mounted synthetic input is not a native source/geometry witness. |
| D5/T12: measure the real content below an unknown-size image without replacing the step | [Runtime measurement](../../../tests/e2e/russian-design-reading.ts#L216-L386) retains real caption/alt, earlier material, theory and enabled Next and records shared edges, figure, theory and Next offsets and scroll at ordinary load, held load, refusal, Retry hold and loaded Retry. The `russian-image-t12` attachment separates decoded sizes from pre-load knowledge and reports actual lower displacement. The native fixture has neither an image source nor following authored prose; no combined live evidence for them is claimed. |
| `ImageBlockView` and D5 pre-load dimensions/absence; unchanged 12-board debt | No image carries trusted advance dimensions in this fixture; the decoded SVG is not pre-load evidence. Live known-size, live omission and combined source evidence remain absent. No new board, material metadata, alternate read transport or synthetic native claim. |

Receipts: ignored `.local/task-runs/dsh-learn-roadmap-82/g1-correction/` in
`review-dsh-learn-roadmap-82-g1`; separate `.command`, `.stdout`, `.stderr`, `.exit`, and `.head`
for the focused runs (base install and index predate source edits).

| Receipt prefix | Exact scope and actual result |
| --- | --- |
| `install`, `codegraph`, `build` | `pnpm install --frozen-lockfile`, `codegraph init . </dev/null`, `pnpm run build`: each 0, at the base. |
| `image-mounted-first` | `pnpm exec vitest run --project client tests/client/step-source-image.test.tsx -t 'retries one authorized image'`: 0, one case. Source/prose assertions supplement the existing seam, not a new production behavior. |
| `lesson-frame-source`, `handoff-mounted` | `pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-source-image.test.tsx`: first 1 for the remaining Ticket 01 English expectation (all image/source cases passed); handoff 0, 28 tests including 21 image/source suite cases. |
| `handoff-lint`, `handoff-format`, `handoff-types-node`, `handoff-types-client` | ESLint `--max-warnings 0` and Prettier `--check` on the six changed source/test files; `pnpm exec tsc -p tsconfig.json` and `pnpm exec tsc -p tsconfig.client.json`: all 0. File list in `.command`. |
| `image-commitlint`, `handoff-whitespace`, `merge` | `pnpm run lint:commit` on the complete commit message, `git diff --check 6721fe8…HEAD`, and local `git merge --no-edit task-dsh-learn-roadmap-82`: all 0. |
| `handoff-browser-collection` | `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'outline and material'`: 0, one collected test; no runtime observations. |

Context7 returned a quota error; checked the pinned Playwright 1.66.1 local declarations. Coordinator:
recheck the correction and run the existing Russian phase on the exact 640 ready cell to collect
native T12 geometry. Record the missing combined live source/prose, known-size and omission witnesses
as gaps, not passes. No stand, browser or aggregate check was executed in this correction.

### Integrated review and installed image witness

- 2026-12-29 — Standards major for the duplicate unary interceptor closed on the same reviewer's
  recheck of `01d61dc`: exact authorized image GET only, in-flight handlers drained before removal,
  fixed diagnostics. Spec recheck confirms the scope and native/controlled distinction. No open
  critical/major. The approved mounted source/prose witness passed on corrected code.
- Installed source `d7777fcd3d066303a6908a651f1925ec1e800ff0`, base `42d3c50653cdda8dabb4706650019987d09f81bd`:
  existing Playwright reading batch passed on the owned Russian fixture (exit 0), including the exact
  ready 640 cell `6355b972-e08b-8059-8008-f1051e88fbad` and its [T12 runtime assertions](../../../tests/e2e/russian-design-reading.ts#L293-L381).
  Observed ordinary native decoding, one matched refusal and an exact successful GET on local Retry.
  The pending reserve met the tested 48–160 CSS px bound; shared edges stayed fixed and theory/Next
  displacement followed the figure's size change within 1 px. The diagnostic has no page errors and
  one resource `ERR_FAILED` in the scoped intentional image failure. The list reporter did not save
  the in-memory T12 attachment as a separate JSON, so no exact displacement number is claimed.
- Full command and result: `.local/task-runs/dsh-learn-roadmap-82/g1-stand-43182/browser-after-workspace/`;
  prior failed attempts/bootstrap are preserved beside it, and the ready pair is under
  `.local/stand/evidence/playwright-DfGi0h/`. The native Russian step has theory and Next below the
  figure, but not following authored prose or an image source; combined source/prose, omission and
  pre-load known-size are not claimed as live evidence. Source retention and omission are scoped
  mounted witnesses. This is Group 1 implementation evidence, not final theme/design acceptance.

- 2026-12-29 — Resolved with group 1 on reviewed and checked candidate
  `e99d098aa262fe8f69ee304b638a579f7d960f64` against `42d3c50653cdda8dabb4706650019987d09f81bd`.
  The required locked `pnpm run check` rerun after the Task-record link fix exited 0:
  2,586 passed / three skipped in Node/client and 141 offline stand tests passed. Split receipt:
  `.local/task-runs/dsh-learn-roadmap-82/g1-aggregate-e99d098/`. The scoped runtime image witness passed
  without claiming advance dimensions, a combined live source/prose case, or final design acceptance.
