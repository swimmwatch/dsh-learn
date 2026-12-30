# 02: Continue to the confirmed target

**What to build:** «Продолжить» on an eligible library row, an existing recent card, or «О курсе» opens the real target from confirmed course facts. The learner sees the ordinary step or program with a reason where needed, a single foreground wait and the existing retry, not a new restoration screen. Recent cards can be supplied through the mounted seam here; real activity projection is 03.

**Blocked by:** [01 — Remember the step actually shown](01-remember-shown-step.md) (authoritative saved place and visible write boundary).

**Status:** resolved

## Inputs and states

- [Spec D1/D7](../spec.md#L45-L61), [presentation](../spec.md#L95-L99), [target contract](../../../docs/contracts/reading.md#L930-L970) and [eligibility](../../../docs/contracts/reading.md#L163-L177). Use [published composition proof](../../../packages/learn/src/host/reading/storage/step-snapshot.ts#L442-L475), the existing [program navigation owner](../../../packages/learn/src/client/library/window.ts#L726-L857) and [About summary](../../../packages/learn/src/client/library/about-content.tsx#L124-L161). Q3 is the reversible [placement decision](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L193-L197), not a new owner approval.
- **`LIB-PRIMARY`, `LIB-ELIGIBILITY`, `ABOUT`, `PROGRAM`, `READING`, C-02/C-05** use the exact [IDs and original paths](../map.md#existing-state-ids-and-original-paths). Preserve row/card order, the approved upper pager, the three program actions, the summary group at all widths, and the existing program/material wait and failure regions. No board for removal explanation or passed-with-material-left variant; use the existing regional message and row composition.

## Expected file writes

- Host: a small `packages/learn/src/host/reading/model/resume-target.ts` and existing `packages/learn/src/host/reading/storage/step-snapshot.ts` or a colocated `resume-target-snapshot.ts` for the shared confirmed target facts. `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts` and `packages/learn/src/host/types.ts` for thin typed read/binding only. Use one resolver for this actual route and 03's later activity projection; do not extend the storage record or fabricate a historical ancestor.
- Client: `packages/learn/src/client/library/window.ts` (one Continue intent), `packages/learn/src/client/panel.tsx`, `packages/learn/src/client/library/course-items.tsx`, `packages/learn/src/client/library/about-page.tsx`, `packages/learn/src/client/library/about-content.tsx` (existing action slots only), `packages/learn/src/client/host-types.ts`, `packages/learn/src/client/reading/api.ts` and localized labels in `packages/learn/src/client/library/course-items-copy.ts` or the existing About/reading copy owner where needed. No new page, skeleton style or visibility lifecycle.
- Focused witnesses: `tests/host/reading/resume-target.test.ts` (new cases at existing typed model/service seam), `tests/integration/library/native-rpc.test.ts`, `tests/client/step-window.test.tsx` and `tests/client/library/about-navigation.test.tsx`. Keep DTO, action forwarding and locale edits thin; target ≈310–360 changed lines, not parallel Host/Client half-tickets.

## Acceptance criteria

- [x] The actual lookup returns the first applicable reason/destination: `awaiting-diagnostic`, `nothing-prepared`, `first-step`, `last-place`, `step-removed`, `lesson-removed` or `module-removed`. Current moved/completed steps win by ID; a removed ancestor is proved by the last published composition. An unreadable place falls back without deletion; missing/deleting course returns to the library. Resolver reads never mutate state.
- [x] All eligible row/card and About actions share the same intent. A passed course with unfinished material remains eligible, a fully passed 100% course or waiting/unreadable course does not. About places the primary action before «Содержание курса» in «В курс входят» without replacing any program action. No chat switches, recreation or automatic preparation.
- [x] Program fallback and removal reason use existing regions; between lookup and `getStep` an invalidated target causes a fresh lookup for the current intent only. Superseded replies do not move focus, overwrite the new target or show prior material under the new header.
- [x] One visible wait for Continue across its required reads; failed material uses the ordinary exact-target retry, leaves the previous saved place untouched, and does not hide readable material for outline-only failure. Preserve applicable window/copy focus and no layout change beyond the owned action.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D1 / T1; Reading target resolver and confirmed history adapter | Table all seven exact reasons and destination IDs, including multiple removals, a moved step and no prepared module. Extra native fixture only if committed-history proof is not visible at the typed seam. |
| D1/D4 / T3; `host/rpc.ts` and owner read binding | Extend the same ordinary native flow from 01 to follow the saved slot. Assert type/operation refusal distinctions and no write on lookup. Do not fork the adapter test. |
| D1/D7 / T4; `client/library/window.ts`, course items and About group | Mounted routing and layout/focus: supplied eligibility, clicks from each actual slot, one held wait, exact retry, removal between reads and newer intent. Explicit method/target counts, no extra chat operation. |

## Comments

- Planned only. Real recent activity projection and its ordering remain 03; bootstrap and preference persistence remain 04.

### G2 implementation self-check — 2026-12-30

Reviewed the approved ticket and specification blobs (`abdc9b05b881401946a836fc04a2c2775a27b682`, `7f7f3e8031800a843e455ea4099fdfedbc801e46`) on integration base `96d5731e3d408caa005afadd67ccd823e02af13c`. The checked candidate is the product and test source in this commit. No activity projection, preference/bootstrap, preparation, chat action, additional write path, schema, dependencies, or entry lifecycle changed.

| Rule | Owner if it fails | Focused evidence |
| --- | --- | --- |
| D1/T1: diagnostic, no prepared module, first prepared step, saved stable ID, retained lesson, retained module, removed module | `host/reading/model/resume-target.ts` | `resume-target.test.ts` asserts all seven literal reasons and destinations; moved/completed identity wins over progress, moved lesson can survive its old module, and absence of an ancestor never licenses inventing one. |
| D1/T1: last actually published ancestry; missing, unproved, or unreadable place does not mutate | `host/reading/storage/step-snapshot.ts` | Native `expectResumeAfterMove` publishes a move and then removes the step, with an unreadable change slot beyond the committed number. `expectUnreadablePlaceFallback` checks `first-step` and the untouched occupied place before restoring the fixture; the existing reopen asserts the final saved record. |
| D4/T3: owner RPC, native shape decoding vs operation validation, typed course refusal, no write/invalidation | `host/index.ts`, `host/rpc.ts`, `host/types.ts` | The ordinary generated owner path in `native-rpc.test.ts` checks `gateway/input-invalid`, `dsh-learn/invalid-input` with the `courseId` path, `dsh-learn/course-not-found`, `first-step` before save and `last-place` after save. The existing progress cursor sequence and saved record readback remain exact. The existing archive assertion includes the new ordinary unary descriptor. |
| D1/D7/T4: eligible row, supplied recent card and About share one Continue; passed with material left remains eligible, complete/waiting/unreadable are not destinations | `client/library/window.ts`, `course-items.tsx`, `about-page.tsx`, `about-content.tsx` | Mounted `Continue keeps one wait…` clicks the eligible row; `recent and About Continue…` clicks both other slots, checks the passed, complete and waiting examples, the unchanged three program actions and zero axe violations on About. Unreadable records have no healthy row or summary action. |
| D1/D7/T4: one visible foreground wait, previous place untouched until display, exact Retry, current-only relookup, no stale focus or old material | `client/library/window.ts`, `client/panel.tsx` | Mounted `Continue keeps one wait…` observes the same status node across held lookup/material, then the addressed step and focus; `Continue relooks after active removal…` checks literal IDs, no save on failure and exact same-address Retry; `a late removed reply…` checks old signal abort, no relookup and focus owned by the newer panel. |
| D7/T4: program fallbacks, removal reason, material and outline recover independently | `client/reading/api.ts`, `lesson-copy.ts`, `lesson-frame.tsx`, `outline.tsx` | The actual ProgramPage is reached for no preparation and diagnostic waiting; the existing notice conveys the choice after removal. `Continue can display…` proves confirmed material and heading remain readable without guessed markers/counts, then Outline Retry makes only the one additional program call and never records a new opening. |

**Local design comparison (read-only originals, mounted slots and source, not a live pixel comparison).** Read the eight `LIB-PRIMARY` originals and 640 `LIB-ELIGIBILITY` examples; placed the row action in the existing action group (stacked at 300 and wide, beside About at 480/640), kept the upper pager and compact row action, and kept the recent area with the full-width CTA at 300/480/640 and compact CTA in the 1440 two-card layout. `ABOUT-READY` at all four widths keeps the inherited narrow stack / wide side summary; the Q3 native primary action precedes Contents in the summary, not in the rail or description. Compared the existing Program fallback, Program pending/refusal, material pending/refusal and outline-only refusal to their exact indexed originals and C-02/C-05. The foreground stays in the existing program wait until the lookup and required reads settle; settled material and Retry use the ordinary frame. `lesson-frame.tsx` and `outline.tsx` are the approved narrow exception: an initially refused outline cannot supply marker or result totals, but the addressed `getStep` proves the lesson heading and material. Existing measured layout/visibility owners remain in place. Remaining: real visual pairs, focus/transition geometry and meaningful contrast in Base and Claude Style Light/Dark at panel widths, plus the same-profile T5 scenario. No browser, test stand or working host started here.

**Focused evidence.** Every label below has separate `.stdout`, `.stderr`, and `.exit` under `.local/task-runs/dsh-learn-roadmap-12/g2-02/`. Commands use `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.

- `install`: `pnpm install --frozen-lockfile`, exit 0. `red-model` and `red-client-action`: the resolver module and mounted Continue control were absent respectively; both exit 1. Earlier mounted scaffold attempts needed an initial build and the expected new descriptor.
- `candidate-typecheck`: `pnpm run typecheck`. `candidate-format` and `candidate-lint`: `pnpm exec prettier --check "${files[@]}"` and `pnpm exec eslint --max-warnings 0 "${files[@]}"`, with `mapfile -t files < <(git ls-files -m -o --exclude-standard -- '*.ts' '*.tsx')`. `candidate-build`: `pnpm run build`.
- `candidate-node`: `pnpm exec vitest run --project node tests/integration/library/native-rpc.test.ts tests/host/reading/resume-target.test.ts tests/host/library/rpc-errors.test.ts tests/tooling/package.test.ts`, with `DSH_INSTALL_DIR=/opt/dsh-worker/current/app/node_modules/@deepseek-ai/dsh` and `npm_execpath=/home/harness/.local/lib/node_modules/pnpm/bin/pnpm.mjs`. First combined attempt (`native-final`) had 64 tests pass and exit 1 because direct `pnpm exec` supplied no `npm_execpath` to the archive test; `archive-final` passed after using the installed entry explicitly. `native-initial` used the install stage directory and skipped the native test; `native-pinned` used the correct package root and exercised it.
- `candidate-client`: `pnpm exec vitest run --project client tests/client/step-window.test.tsx tests/client/library/about-navigation.test.tsx tests/client/lesson-frame.test.tsx tests/client/library/course-items.test.tsx`.
- `coverage-model`: `pnpm exec vitest run --project node --coverage --coverage.include=packages/learn/src/host/reading/model/resume-target.ts --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-12/g2-02/coverage-model tests/host/reading/resume-target.test.ts`; 9 passed, statements/branches/functions/lines all 100%, exit 0.
- `coverage-client` and `coverage-client-candidate`: `pnpm exec vitest run --project client --coverage --coverage.include=packages/learn/src/client/library/window.ts --coverage.include=packages/learn/src/client/reading/api.ts --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-12/g2-02/coverage-client tests/client/step-window.test.tsx tests/client/library/about-navigation.test.tsx tests/client/library/window.test.tsx tests/client/lesson-frame.test.tsx`; 109 tests passed, composed branch floor did not pass (83.93% vs 100%; exit 1). These modules include existing decisions outside the selected tests; no threshold or exclusion changed. The aggregate and live checks were not run by the implementer.
- Final build, focused format, focused lint, and typecheck (99.82% Host/100% Client) exited 0; `candidate-node` 65/65 including native owner and packed archive, and `candidate-client` 77/77, both exit 0. `git diff --check` and `printf '%s\n' 'feat(reading): resume a course at the confirmed target' | pnpm run lint:commit` were checked before the local commit.

### G2 review corrections — 2026-12-30

Correction base: integrated `0690722ba98f598b7c9592621aa2cebefef4174c`. Checked candidate: the changed production and test sources in this commit. No changes to the DTO, entry registration, activation, stream topology, storage schema, progress/write projection, 03 or 04.

| Disposition / rule | Failure owner | Smallest observable evidence |
| --- | --- | --- |
| Fixed D1/D4/D7, T4: `course`, `lessons-opened` and a non-resumed baseline supersede the entire active Continue read, with no second foreground wait. | `client/library/window.ts` | Mounted `Continue does not display or save a result invalidated by…` holds lookup, step and outline in turn, delivers the relevant notice, verifies exact request/save counts and rejects the late result. Existing one-wait DOM and newer-intent witnesses also passed. |
| Fixed D1/D7, T4: a successful contradictory outline is not an outline failure. Only the current initial Continue may re-resolve; repeat contradiction opens the acknowledged program without stale material or save. | `client/library/window.ts` | Mounted `Continue checks its current target again…` for moved, removed and still inconsistent placement; `Continue keeps the existing diagnostic program…` for a closed lesson gate; all assert no obsolete save, plus exact destinations and counts. |
| Fixed D1/D7, T4: an outline-only Retry admits the changed outline without making another opening, including when its old reading target no longer exists. | `client/library/window.ts`, `client/reading/outline.tsx` | Mounted `Continue outline retry admits…` for same, moved and removed placement; observes outline rows, the original material node, the existing removal notice where applicable, one initial save and no new material read or opening. |
| Fixed T4: a mark acknowledged while Continue is returning to that step is not erased by its pre-acknowledgement read. | `client/library/window.ts` | Existing delayed-mark test `returning by %s…` now also returns via Continue without a progress event, asserts the confirmed disabled state, three addressed material reads and one mark call. Same reconciliation and read-context owner as ordinary navigation. |
| Fixed D1/D4, T1/T3, persistence §«Изменения и операции»: require contiguous confirmed predecessors only as far as necessary for the latest ancestry. A gap that could hide a newer placement is classified and diagnosed; no fallback past the gap, no repair or write. | `host/reading/storage/step-snapshot.ts`, `host/authoring/storage/course-inventory.ts` | Existing generated RPC `expectResumeAfterMove` removes the middle committed link and checks exact `content-unavailable`/`record-damaged`, untouched place and missing row. A gap below proved ancestry and junk above the course's bound do not block the valid result. The typed snapshot checks the exact private diagnostic for a missing newest link and proves a current step needs no history. |
| Fixed D7, T4: both reads refused uses only ordinary exact material Retry; lookup refusal uses the ordinary program region; withdrawn courses return focus only from the initiating copy's pending heading. | `client/panel.tsx`, `client/library/window.ts`, `client/reading/program-page.tsx`, `client/reading/api.ts` | Mounted `Continue shows only…`, `Continue retries a rejected lookup…`, and `Continue restores library focus only…`; preserve no old save, do not expose an empty lesson frame, and do not steal focus moved away during the pending read. |
| Resolved by Dot: D1/D2 in approved spec `55880c12`; a saved step/lesson disappeared but its prior module is still planned and no longer prepared. Return existing `dsh-learn/module-not-prepared` with `courseId`, `moduleId`; open existing Program with NAV-10 explanation. No jump to another module, reinterpretation of `nothing-prepared` / `module-removed`, new success literal or preparation. | `host/reading/model/resume-target.ts`, `host/reading/storage/step-snapshot.ts`, `host/rpc.ts`, `client/reading/api.ts`, `client/library/window.ts` | `resume proves the old module is still planned…` has another prepared module, asserts the exact addressed refusal and unchanged place; RPC seam checks exact wire details; mounted `Continue explains that the saved module needs preparation…` checks Program and no material read. |
| Fixed D4, T1/T3: operation validation precedes readiness/storage, with a thin existing Host binding; the resolver consumes explicit confirmed facts, not an I/O callback. | `host/rpc.ts`, `host/index.ts`, `host/reading/model/resume-target.ts`, `host/reading/storage/step-snapshot.ts` | `resume refuses a bad course address before consulting readiness` checks invalid format, cancellation, unchanged addressed refusal and no port call for invalid/cancelled inputs. The existing native test still distinguishes shape decoding and typed validation; resolver table checks all seven successful reason/destination literals. |
| Kept D7 composition and anchors: no compact-row CSS or slot changes in the correction. | `client/library/course-items-style.ts` (unchanged) | Read-only `LIB-PRIMARY` My Learning originals at 300/480/640/1440 show title → action → details at 300/480/640 and action beside details at 1440. The existing conditional grid reflects that approved order; the upper pager and recent/row/About slots remain as implemented. Mounted DOM, not browser geometry/contrast or live design acceptance. |

**Checks on the corrected sources.** Receipts (`.stdout`, `.stderr`, `.exit`, and LCOV reports) are under `.local/task-runs/dsh-learn-roadmap-12/g2-02-corrections/` in the 02 worktree. Commands use `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.

- **Red, exit 1 each:** `red-admission` (`step-window`, `-t 'invalidated by'`, 3 failures); `red-placement` (`step-window`, `-t 'checks its current target|outline retry admits'`, 5 failures, original same-placement case passed); `red-host` (native RPC and RPC errors, `-t 'generated Client receives|before consulting readiness'`, 2 failures); `red-regional` (material/focus assertions also failed; the first mark/copy assertions needed fixture corrections), and `red-mark-preparation` (corrected test selectors, the acknowledged mark and NAV-10 assertions still failed). These are separate from first candidate type/lint/build failures and the early Client run that raced generated artifact removal; none are counted as green.
- **Focused green, exit 0 each:** `green-client` (218 passed) and `green-host` (75 passed, native generated RPC executed, not skipped). `candidate-type` (99.82% Host / 100% Client), `candidate-lint`, `final-test-lint`, `final-format`, `candidate-build`, `final-message`, and `final-diff` also exited 0. `candidate-build` used the native `pnpm run build`; the last test-only additions did not alter its inputs.
- **Scoped LCOV, exit 1 each at unchanged global floors:** `lcov-client-final` had 218 tests pass, 96.37% branches across five selected owners; `lcov-host-final` had 75 tests pass, 85.13% branches across five selected owners (also below scoped statements/lines/functions floors). See `changed-lcov.stdout`: on the full G2 delta all 143 instrumented changed Window lines and 12/12 changed API branches have hits; new outline, Program region, contiguous history and resolver decisions have hits. Remaining zero-hit source entries include rejection of stale callers of Continue, inherited material callbacks moved intact, and no-place and diagnostic source branches. No-place/undecodable-place wire behavior is exercised on the built native path; native bundled execution is not merged into the source LCOV. No thresholds/exclusions changed. This does not pass the aggregate gate.
- **Not run:** another activation, aggregate/G1, browser, stand or T5. The existing no-model activation is of base `0690722b`, not this correction; transfer only for the correction recheck, not as evidence of live visual acceptance.

Focused command scopes (LCOV repeats the same tests with `--coverage --coverage.reporter=text --coverage.reporter=lcov`, one `--coverage.include=<owner>` per measured production file, and a separate `--coverage.reportsDirectory`):

```bash
pnpm exec vitest run --project client tests/client/step-window.test.tsx tests/client/mark-studied.test.tsx tests/client/library/about-navigation.test.tsx tests/client/library/window.test.tsx tests/client/program-refresh.test.tsx tests/client/lesson-frame.test.tsx tests/client/program-page.test.tsx
DSH_INSTALL_DIR=/opt/dsh-worker/current/app/node_modules/@deepseek-ai/dsh pnpm exec vitest run --project node tests/host/library/rpc-errors.test.ts tests/host/reading/resume-target.test.ts tests/host/reading/step-snapshot.test.ts tests/integration/library/native-rpc.test.ts tests/integration/course-metadata-publication.test.ts
pnpm run typecheck
pnpm exec eslint --max-warnings 0 "${changed_ts_tsx[@]}"
pnpm exec prettier --check "${changed_ts_tsx[@]}"
pnpm run build
printf '%s\n' 'fix(reading): admit only confirmed Continue arrivals' | pnpm run lint:commit
git diff --check
```

### G2 targeted follow-up — 2026-12-30

Base: `9e6df6a2d05d1921a61cb1929c1eba1d6b970478`. Checked candidate: the follow-up production and test sources in this commit. No other review finding reopened.

| Disposition / rule | Owner and evidence |
| --- | --- |
| Fixed D1/D4, T4: a scoped confirmed progress event invalidates a held Continue opening for the same course. It must not publish the old mark, old program totals or a second visible wait or opening. | `client/library/window.ts` reuses current carrier admission for external progress only. Mounted `Continue suppresses old material and totals after published progress during its wait` ignores a foreign course event, holds both old and fresh outlines, observes the same waiting node, the fresh disabled Studied control and the exact `1 of 2 steps completed`, two addressed read sets, no mark write and exactly one place save. The ordinary scoped/foreign filter and delayed local acknowledgement cases also pass. |
| Fixed D7, T4: exact material Retry after two refusals hands focus from the pending Program heading to the real lesson heading in the initiating visible copy only. | `client/panel.tsx` requests the focus handoff before the ordinary accepted step is published; its window-owned retry callback is cleared when navigation supersedes it. The extended mounted `Continue uses exact material Retry after both reads fail` covers focus retained and focus moved away, one Retry, the exact held step request, and one save only on success. |
| Checked residual entries in the earlier scoped LCOV; no new aggregate measurement. | For Window eligibility and stale list/About callbacks, use existing `recent and About Continue use supplied eligibility…` and new `a replaced row cannot start Continue…`. For focus/route admission, use the mounted invalidation, newer-Continue and withdrawal cases above. The nil/unmounted pane and absent-capability branches are defensive guards, not independent visible actions. Existing material cases cover exact loading Retry, Back to Program, successor/return, explicit replacement, source reread and removal overtaking it. For Host, new `a bound resume lookup returns Program for a course still awaiting diagnosis` exercises the composed ready binding and diagnostic gate; the previous native `expectResumeBeforePlace` and `expectUnreadablePlaceFallback` witnesses already assert absent and unreadable saved records. No extra native path or repeated unchanged native run. |

**Receipts:** `.local/task-runs/dsh-learn-roadmap-12/g2-02-followup/`. The `g2-02-corrections` receipts and their exit stages remain unchanged. `red` exited 1 (2 failures, including the focus case); `red-progress-ordered` exited 1 with the event drained before the obsolete reply. `green-first` and the earlier `green-client` exited 1 while correcting fixture delivery order and enabling mounted study controls for the mark assertion; neither counts as green. `green-client-final` exited 0 (37 tests passed; other tests filtered); `host-binding` exited 0 (3 tests passed). Typecheck, changed-file ESLint and Prettier, commit message and diff check exited 0 in separate receipts. No new build, native activation, scoped LCOV, full suite/gate, browser, stand or T5 in this follow-up; the previously measured scoped floors still are not gate evidence.

```bash
pnpm exec vitest run --project client tests/client/step-window.test.tsx -t 'after both reads fail|published progress during its wait'
pnpm exec vitest run --project client tests/client/step-window.test.tsx -t 'published progress during its wait'
pnpm exec vitest run --project client tests/client/step-window.test.tsx tests/client/mark-studied.test.tsx tests/client/step-material.test.tsx tests/client/step-source-image.test.tsx tests/client/library/window.test.tsx tests/client/library/about-navigation.test.tsx -t 'Continue|scoped confirmation|keeps a received mark|mounted material ignores|retry and Back|Next describes|explicit replacement|Back from a preparation|reread intent|rereads only the shown step|explains diagnosis'
pnpm exec vitest run --project node tests/host/library/rpc-errors.test.ts -t 'bound resume lookup|before consulting readiness|typed reading refusals'
pnpm exec eslint --max-warnings 0 "${changed_ts_tsx[@]}"
pnpm exec prettier --check "${changed_ts_tsx[@]}"
pnpm run typecheck
printf '%s\n' 'fix(reading): keep Continue fresh during progress updates' | pnpm run lint:commit
git diff --check
```

### G2 independent reviews and activation — 2026-12-30

- Start from the accepted G1 handoff `96d5731e3d408caa005afadd67ccd823e02af13c`. The fresh
  `origin/main` update to `6e768778237332b002b53be9e52ad3632b7439da` added separate Penpot
  tooling; none of its six changed paths overlap 02. DSL-21 at `14a9616e158299c94cf41e5cff2a078080658607`
  changes isolated choice-exercise seams. DSL-47 at `0d8c5af6e36f404ef3e6e43ac44081b198b47ab5`
  keeps a shared Host composition file, but its branch work does not change the Reading method
  wiring or current-step history used by 02. Neither Task branch was merged.
- **Standards:** original review on `96d5731e…0690722b`: three major and one minor. The review
  corrections `9e6df6a2` closed stale composition/baseline reads, authority for successful
  changed-outline reads, reuse of the confirmed study mark, and Host/model ownership. The final
  recheck closed the remaining external-progress case on `27c2f1f4`: old replies suppressed,
  same wait, fresh mark/progress and one place save. No blocker remains.
- **Spec:** original review on the same range: three major and three minor. Corrections proved the
  most recent published ancestor across contiguous history, admitted only current intent results,
  restored the outline, kept one Retry on dual failure, and restored library-return focus. Dot's
  narrow D1/D2 disposition applies existing `module-not-prepared` / NAV-10 to a saved module still
  in the plan but no longer prepared; no new success reason. Final recheck on `27c2f1f4` closed
  focus handoff after exact material Retry without taking focus back from the learner. No blocker.
- **Activation:** `0690722ba98f598b7c9592621aa2cebefef4174c`, archive `dsh-learn-aa1e75a6ba9c.tgz`,
  the reserved owned disposable port 43180. Ordinary no-model start/status and stop/status exited
  0; unauthenticated HTTP 401; no live processes or listener remained. Neither correction changed
  registration or stand inputs. This was an entry smoke, not a browser comparison or T5.
- Records are retained in the Task worktree under `.local/task-runs/dsh-learn-roadmap-12/g2/`:
  `activation`, `focused`, `corrections` and `followup`. Focused coverage exit 1 is not an
   aggregate pass. G1's full gate was not repeated for G1; G3 and T5 have not started.

### G2 locked-gate coverage correction — 2026-12-30

Base `2fa64088947142431d9a2a19e2353a1d50efb7b1`; the checked candidate is this commit's source and tests. The first locked gate ran 3439 tests successfully, skipped 3, then stopped at branches 99.91% / 100% (exit 1). The offline stand stage did not run. The locked `full.lcov` and earlier receipts are unchanged.

| Original locked miss | Disposition and focused witness |
| --- | --- |
| Panel `403:96/0` | Retained the real non-retryable outline refusal. `Continue shows a non-retryable outline refusal without losing its lesson` observes the alert, no Retry control, the same lesson heading and one read per address; final `404:96/0` has 9 hits. |
| Panel `543:117/0` | Retained the copy-detachment guard. `Continue arriving after its initiating copy unmounts does not move the other copy focus` unmounts only the invoking copy and observes arrival in the survivor without moving its focus to the new heading; final `545:114/0` has 1 hit. |
| Window `947:121/0` | Retained the owner eligibility guard. `Continue refuses a current row that is not eligible` uses the actual listed object and observes no lookup, arrival or route change; 1 hit. |
| Snapshot `214:22/0`, `215:23/0`, `221:24/1` | Retained the absent/unreadable distinction at the always-run step-snapshot seam. `resume starts at the first prepared step for an absent or unreadable place` proves the first destination, no record created or rewritten, and one diagnostic identifying the unreadable row only; 1, 1, 2 hits. No native adapter or environment change. |
| Panel `533:113/0`, `551:121/1` | Replaced the Retry guard with the actual prior focused element and derived the settled route from the accepted material; initial Program focus is requested by the same already-admitted Continue callback rather than a second UI condition. Existing mounted tests still prove retained/withdrawn focus, same wait and exact-target Retry. Both rewritten decisions have both outcomes hit. |
| Panel `705:146/1`, LessonFrame `144:10/1` | Material callbacks get course identity from their addressed step. The reading frame receives a confirmed lesson heading from the outline or material before render; the ordinary Program shell remains when neither supplies one. No fabricated course heading in LessonFrame. Existing markers-only capability is retained when the outline knows the lesson but no material port exists. Mounted lesson markers, material retry, Back and Next witnesses pass. |

**Receipts:** `.local/task-runs/dsh-learn-roadmap-12/g2-02-gate-fix/`. `client-before` retains focused branch red after adding witnesses (154 tests passed, exit 1 at the existing branch floor). The first invariant draft (`client-after`) failed 12 markers-only/ordinary frame checks, then `client-retained` passed all tests with that capability restored; its one newly unhit redundant nullish branch was removed by reusing the existing focus destination. Final focused green: `green-client` 36 tests, `green-host` 4 tests, both exit 0. Final LCOV: `final-client-coverage` 233 tests passed, 97.81% branches; `host-coverage` 59 passed, 92.54% branches; both exit 1 at the unchanged global branch floor on these reduced suites. `audit-final` exit 0: all ten original misses accounted for (six exercised, four removed or replaced), 20/20 reported branches on rewritten code hit, no owned residual. Every remaining focused-only missed branch is listed in the audit; this is not an aggregate pass. Changed-file lint and formatting, typecheck, commit-message check and diff check exited 0 in separate receipts. No new build, aggregate, activation, browser, stand or T5 in this correction.

```bash
# Client owner coverage used the following suite list; green used the same list with a name filter.
client=(tests/client/step-window.test.tsx tests/client/library/window.test.tsx tests/client/library/about-navigation.test.tsx tests/client/lesson-frame.test.tsx tests/client/step-material.test.tsx tests/client/mark-studied.test.tsx tests/client/program-refresh.test.tsx)
pnpm exec vitest run --project client "${client[@]}" -t 'Continue|outline retry|lesson results and SVG|material loading preserves|Next describes|explicit replacement'
pnpm exec vitest run --project client --coverage --coverage.reporter=lcov --coverage.reporter=text --coverage.include=packages/learn/src/client/panel.tsx --coverage.include=packages/learn/src/client/library/window.ts --coverage.include=packages/learn/src/client/reading/lesson-frame.tsx --coverage.reportsDirectory="$receipts/lcov-client-final" "${client[@]}"
host=(tests/host/reading/step-snapshot.test.ts tests/host/library/rpc-errors.test.ts)
pnpm exec vitest run --project node "${host[@]}" -t 'resume starts at the first|resume proves the old module|bound resume lookup|before consulting readiness'
pnpm exec vitest run --project node --coverage --coverage.reporter=lcov --coverage.reporter=text --coverage.include=packages/learn/src/host/reading/storage/step-snapshot.ts --coverage.reportsDirectory="$receipts/lcov-host" "${host[@]}"
```

### G2 final material guard — 2026-12-30

Base `ed0da35fb8c15de510be948b0ca6ff99fdc41e77`. The second locked gate at `9729625de806d85f08bc3490e0b84d0de68a32ba` ran 3443 tests successfully, skipped 3, and exited 1 at 99.99% branch coverage. The prior ten misses were gone; its only zero in `full-corrected.lcov` was `StepMaterial`'s null return (`517:43/0`). This full-gate red is separate from the focused checks below.

**D7/T4, material admission:** CodeGraph and an independent source-tree search identify the sole JSX use in `renderMaterial`, whose `step` argument is already non-null. The lesson path requires `step && renderMaterial(...)`; the Program shell calls it only in the truthy arm of `step ? … : undefined`. The canonical `StepReadState` contains only ready, loading and failed addressed states. The renderer now takes that type and omits only the unreachable null return. The upstream guards, markers-only lesson, and wire contract remain unchanged. No test creates an impossible call.

**Focused evidence:** `.local/task-runs/dsh-learn-roadmap-12/g2-02-final-guard/`. `mounted` exercised the existing markers-only lesson, ordinary material loading/refusal/recovery, Continue with outline refusal, and both exact Retry focus outcomes: six tests passed, exit 0. `type`, `lint`, `format`, `commit-message` and `diff` also exited 0 in separate receipts. No new LCOV measurement, aggregate, build, stand, browser or T5 in this correction.

```bash
pnpm exec vitest run --project client tests/client/lesson-frame.test.tsx tests/client/step-material.test.tsx tests/client/step-window.test.tsx -t 'lesson results and SVG|material loading preserves|keeps the centered material region|Continue uses exact material Retry|Continue shows a non-retryable'
pnpm run typecheck
pnpm exec eslint --max-warnings 0 packages/learn/src/client/reading/step-material.tsx
pnpm exec prettier --check packages/learn/src/client/reading/step-material.tsx
printf '%s\n' 'fix(reading): require an addressed material state' | pnpm run lint:commit
git diff --check
```

### G2 resolved — 2026-12-30

- Standards and Spec signed off after targeted rechecks, including the final unreachable branch
  on `15da51f9de59ad59b76d33695ce7fef10bd810c0`. The pre-review entry smoke on `0690722b` remains
  the only G2 live run: no model or browser, HTTP 401, clean stop. No activation input changed later.
- The coordinator ran the locked `pnpm run check` on integrated commit
  `f8a7b4604910b2515c7ff2a4c5c8a3c9bf9d15ce`, based on `6e768778237332b002b53be9e52ad3632b7439da`
  (13:50:47–13:54:27 UTC): exit 0. Typecheck, lint, formatting and build passed; 3,443 tests passed,
  three skipped; branch coverage 100% (11,377/11,377); 174 offline stand tests passed. The Task
  worktree retains stdout, stderr, exit, command and coverage for the two failed runs separately
  from the passing `aggregate/full-final.*` under `.local/task-runs/dsh-learn-roadmap-12/g2/`.
- Only closeout documentation follows the checked commit. Real recent projection, preferences,
  browser/visual acceptance and T5 are not part of this receipt. G3 and tickets 03–07 were not started.
