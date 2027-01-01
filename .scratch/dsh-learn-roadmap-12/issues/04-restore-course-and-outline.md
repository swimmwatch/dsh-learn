# 04: Restore the chosen course and outline

**What to build:** After a reload, Learn opens the last selected course through the ordinary Continue route, or «Моё обучение» if none is available. The beside-step outline has one durable profile preference, without letting a transient overlay or another window change the learner's current route.

**Blocked by:** [02 — Continue to the confirmed target](02-continue-to-confirmed-target.md) (reuse the existing completed intent and program fallback).

**Status:** resolved

## Inputs and states

- [Spec D3/D4](../spec.md#L69-L80), [preference contract](../../../docs/contracts/reading.md#L1076-L1156), [window/copy rules](../../../docs/contracts/conventions.md#L553-L576) and [NAV-25–28/43–46](../../../docs/business-logic/library-and-navigation.md#L285-L297). Reuse [profile ordering](../../../packages/learn/src/host/storage/course-write-queue.ts#L50-L65), [clear-last-selection effect](../../../packages/learn/src/host/index.ts#L246-L251), [mounted tab](../../../packages/learn/src/client/index.ts#L48-L69) and existing [outline width and focus](../../../packages/learn/src/client/reading/lesson-frame.tsx#L132-L167).
- **`OUTLINE`, `READING` (1440 shown/hidden), `LIB-PRIMARY` (`LIST-MY-1`) and C-11**: exact [IDs and original paths](../map.md#existing-state-ids-and-original-paths). Beside pin and menu agree; the narrow pin is not a persisted control. No focused interaction in another copy is taken over and no dedicated restored place board is added.

## Expected file writes

- Profile preference owner under existing Host storage (e.g. `packages/learn/src/host/storage/panel-preferences.ts`), `packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/storage/record-formats.ts`, `packages/learn/src/host/storage/profile-record-shapes.ts`, `packages/learn/src/host/storage/generation-history.ts` and targeted `profile-record-write.ts` / `set-aside-record.ts` wiring only where the existing preservation owner needs the new shape. No speculative next ordinal. Reuse existing `clearLastSelectionIf` with actual matching course proof; no new course deletion flow.
- `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts`, `packages/learn/src/host/library/events/index.ts` (only preference invalidation if its existing generic adapter needs it); `packages/learn/src/client/library/window.ts`, `packages/learn/src/client/watch-changes.ts`, `packages/learn/src/client/host-types.ts`, existing `packages/learn/src/client/reading/api.ts` and narrow locale/panel binding only if needed. No editing `host/library/model.ts`, `host/library/storage/course-list.ts`, Reading program snapshot or card/slot selectors.
- Owned evidence: `tests/integration/storage-generation.test.ts`, `tests/tooling/storage-generation.test.ts`, `tests/integration/library/native-rpc.test.ts`, `tests/client/lesson-frame.test.tsx` and `tests/client/library/window.test.tsx`. Target ≈290–350 changed lines with the existing guards; registration and schema entry changes are thin.

## Acceptance criteria

- [x] One typed initial preference read per loaded window, shared across copies. It opens the last available selected course through the 02 route, including an applicable program fallback. No available course opens «Моё обучение»; unreadable storage uses defaults without writing them back. Chat switch, native stream reconnect or a second visible copy does not bootstrap again or auto-open Learn.
- [x] Saving a valid course or the beside preference changes only the supplied fields, including independent concurrent edits. Reject a request with neither field supplied or with an invalid course before any partial write. Same values are no-ops; publish just `preferences` after confirmation, no values. Clear only a matching selection through existing course cleanup; damaged/newer/unknown states follow existing safeguards and failed write leaves shown choice with local feedback.
- [x] Beside menu and pin share the durable preference and restore it between courses/restart. Narrow overlay/menu, choosing a lesson, and resizing do not write it; course, input and eligible focus survive resizing. A different window takes the updated visibility only, not the saved last course or step.
- [x] A supported prior profile opens and can reopen with its course state unchanged, newly introduced preference state absent until written, and no new store/lock/lifecycle.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D3/D4 / T2–T3; profile preference owner, ready binding and existing deletion hook | Temporary-store partial/same/concurrent updates, invalid course, exact matching deletion and damaged/newer/unknown outcomes. One ordinary native write/readback and event with the existing reopen/generation witness; no tests of SQLite itself. |
| D1/D3 / T4; `client/library/window.ts` and existing outline owner | Mounted window records ordered initial calls, one read per window, no write on narrow/resize/defaults/reconnect, matching late invalidation and cross-window visibility without route changes. Reuse existing focus/select cases rather than replaying them. |

## Comments

- Planned only. May run with 03 in G3; this ticket owns shared Host/window/profile glue in that group.

### G3 implementation handoff — 2026-12-30

Implementation started at `0313603cdf9559bc216c4a5d33bbca106eb8a02d`. The 03 integration head is `36f376b11a9d16bfc8aa178fdcedeb3b2d26cd3e`. No change to Status, no generation reservation or stamp, no product activation. Do not mount or ship this intermediate candidate; apply the still-pending generation work after DSL-47 lands on main.

| Rule | Owner and witness |
| --- | --- |
| D1/D3, POS-13, LIB-05, NAV-26/37; once per loaded visible window, native opening first; no rebootstrap on reconnect or copies; defaults are not saved | `client/library/window.ts`; `window.test.tsx` verifies preference → target → Program, a second copy, replay and fresh baseline, late or refused bootstrap, and no new route from another window's course value. Ordinary addressed-step selection/retry is still owned and tested by G2. |
| D3/D4 and T2; exact profile slot, course proof before merge, supplied fields only, same-value replay, profile ordering and exact deletion | `storage/panel-preferences.ts` with the existing profile writer and delivery scope, and `host/index.ts` with the existing deletion effect. `storage-generation.test.ts` exercises independent edits, default/valid/unavailable readback, missing/draft/removing/unreadable refusals, replay counts, matching/nonmatching clear and disposal. |
| D4 and T2/T3; no write on foreign/newer/unknown, preserve confirmed owned damage before explicit replacement, no event on failure, no values in event | The same temporary SQLite suite injects native refusal, acknowledgement loss, and cancellation before and after preservation; it observes the unchanged original and event count. `native-rpc.test.ts` adds normal generated read/write/readback, native-vs-operation decoding, blank request and unproved course, stream cursor/event shape, and reopen of the one slot. The generated RPC and reopen path is pending the reconciled inventory. |
| D3/D7, NAV-25–28/43–46 and T4; only beside menu/pin persist; remote visibility only; selection, material and existing focus survive reflow; local write failure feedback | `client/panel.tsx`, `watch-changes.ts`, window; `lesson-frame.test.tsx` checks menu and pin against the same field, decorative narrow pin, transient overlay, resize/focus, inactive copy refusal, native topic through the mounted Client, refusal feedback and retained choice. `window.test.tsx` checks hidden invalidation, superseded reads and unloaded writes. |
| D4/T2; supported old profile and new empty table | Existing prior-profile fixture asserts `panel_preferences` is empty while course and preserved data are unchanged. Must rerun the real promotion/reopen after the ordinal is assigned. |
| D7 visual references | Opened existing 1440 shown and hidden text boards, 640 Program 2.1, 1440 My Learning and C-11; all mapped exact originals were present. Existing frame, menu, module disclosure, lesson indicators and layout remain, no new board. Mounted DOM behavior is not a screenshot comparison or theme/product acceptance; T5 and real installed layout/focus/contrast checks were not run. |

`tests/client/mounted-panel.ts` adds optional preference doubles and the generated descriptor assertion, preserving the previous seam without such doubles. `tests/tooling/package.test.ts` adds the two methods to the archive's explicit contract. These are consuming boundary changes only; 03 files are not changed by 04.

Receipts: `.local/task-runs/dsh-learn-roadmap-12/g3-04/` contains separate `.command`, `.stdout`, `.stderr`, `.exit` for each checked scope. At `f8b8c1217a17b68ea2b8dd546c57dde8c311694d` all of `post-merge-storage` (7 temporary SQLite cases and 100% coverage on the preference owner), `post-merge-client` (375 Client tests, 100% branches on the four included modules), `post-merge-types` (99.82% Node, 100% Client), `post-merge-lint` and `post-merge-format` (04 paths only) exit 0. `build-first` compiled Host, types and Web Client before the final test and integration edits; it is not activation evidence. Earlier missing behavior and lint/coverage failures have separate receipts; the later scoped runs above passed without changing floors.

The ledger run `ledger-blocked` exits 1 on live inventory and strict shape evidence; its published history check still passes. No generation history row/digest was changed. The coordinator must reconcile the final native inventory (`panel_preferences` v1, `set_aside_records` v5) and append the strict runtime and history digests after the new main, then finish the native RPC, promotion/reopen, archive and integrated checks.

### G3/04 independent review corrections

Correction base `34a264c1545942e65a2540c3487d2d844813fb09`; ticket 03 correction `ca171cac04223330b21d3824d9683248dc125a90` precedes this checked product/test change. Status and the approved scope are unchanged.

| Rule / owner if it fails | Focused evidence |
| --- | --- |
| D1/D3/D4, NAV-26/37/43 and window/copy rules: only the initial preference reply can admit bootstrap. A superseding event or fresh baseline retires its route authority, not the subsequent visibility read. An explicit local route or newer local beside intent wins over a late initial reply. | `client/library/window.ts` and `window.test.tsx`: held initial/refresh replies with distinct last courses, separate event and baseline cases, two reads, one library read and no Continue/save. The explicit local view observes its one intentional write and stays `all`; defaults do not write. The mounted frame additionally holds a preference read across a fresh baseline with distinct foreign courses; the selected course and marker stay local, and save count stays three. |
| D3/D7, NAV-25/28/43–46: remote visibility must neither change a route nor strand focus. | `client/reading/lesson-frame.tsx` and its `outline.tsx` ref contract: the same copy's menu receives focus only when that beside outline held the removed focus. The existing mounted frame case tests both lesson and pin, external focus, overlay, resize and selected marker. Existing design originals and appearance are unchanged; these are mounted behavior checks, not a browser or theme comparison. |
| D3/D4, T2: active and readable selected course, including diagnostic wait; no permission granted by unreadable authority or pending deletion. The course and profile queue order and native guards remain unchanged. | `host/index.ts`, `host/reading/storage/course-read-facts.ts` and `course-list-snapshot.test.ts`: after an unrelated mark's lost acknowledgement makes About refuse, preference read retains the same course and a valid edit still commits without reading marks. Pending deletion yields null on read and an exact typed refusal with no partial write; a readable diagnostic wait remains selectable, and a missing current plan is refused. |
| D4/T2–T3 and operation errors: canonical request validation before readiness, table access or queue permission, not a replacement for native decoding. | `host/storage/panel-preferences.ts`, with `host/index.ts` and `host/rpc.ts` applying and mapping the same rule. `storage-generation.test.ts` asserts both required paths, the invalid course format path, and zero profile row reads, address proofs or queue admissions for either invalid typed request. The earlier generated native case remains the transport/operation witness. |
| D3/D4, T2–T3: confirmed course deletion actually clears only its matching stored choice. | Prepared extension of `course-agent-host.test.ts`, existing `the mounted tools publish one decision, archive only the chosen chat, and preserve other data on withdrawal`. The fixture saves the exact selection through the mounted Host before ordinary approved deletion, observes it still present before the fixture's reopen, then checks the persisted null and unchanged outline after real startup cleanup. A projected null alone would not prove cleanup. This witness has not been executed: include it in the later ledger/native pass, together with the existing generated RPC and prior-profile promotion/reopen. |

Saved separate `.command`, `.stdout`, `.stderr`, `.exit` under `.local/task-runs/dsh-learn-roadmap-12/g3-corrections/`. The `04-red-bootstrap`, `04-red-focus`, `04-red-input` and `04-red-proof` runs each exited 1 on the named defect before its fix. `04-host-rerun` passed 9 scoped Node cases and `04-client-rerun` passed 52 Client cases; `04-client-focus-final` passed all 8 cases of the final focus owner (all exit 0). Early exact lint failures are retained as `lint-first` and `lint-second`; `format-final`, `lint-final`, `04-type-final` and `04-build-final` all exited 0. No activation, ledger/guard edit, stand, browser or aggregate gate in this correction.

### G3/04 published ledger join and native evidence

Published DSL-47 base `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862` (PR #197). Merge `a105d9ce7f23d9742118f7dc1c5cf106383f9864` has parents `6e6c31f7e9dfd1a059db5a1566c044ab64819559` and coordinator candidate `cc9a348098937b367ed471d3c52592ae7d0af0af`. Checked product and fixtures: `3368e90821ef4ffdc523e5ceae018192cddac08f`. The conflicts were `host/index.ts` (modern deletion retains both DSL-47 local execution retirement and G3 selection cleanup; legacy effects stay inert) and `tests/integration/storage-generation.test.ts` (preserved DSL-47 mark expectations plus the new empty preference slot). The eight overlapping paths were compared against both parents; the shared architecture sentence now states both effects. No product behavior from either parent was dropped. Status is unchanged.

| Rule / owner if it fails | Witness and result |
| --- | --- |
| D4/T2: register the exact inventory before writes, preserve published evidence and retain fence semantics. `host/storage/generation-history.ts`. | Inventory comparison found only `panel_preferences` absent → v1 and `set_aside_records` v4 → v5. Only generation 18 and its two digests were appended: runtime `523afd70451beb16ab2fb2dfdd1cb228a7164b2e47a3cc932e1934e0c83974d1`, chained history `764beb39cf76fa7645445bf3a2a0076e0cdd2559e2af90adc5669104c6f55cb7`. `ledger-final`: 15 passed, none skipped. Published rows and digests, the fence, historical index-retirement threshold and legacy fixture stamps are unchanged. |
| D4/T2: supported prior profile promotes and reopens without rewriting courses, marks or preserved originals; no preference until written. `tests/integration/storage-generation.test.ts`. | `generation-integration`: 46 passed, none skipped. The exact generation-17 fixture opens as 18 and a separate native reopen sees the unchanged course, mark and preserved original, and no preference record. Older supported promotions and newer/malformed refusals remain covered. |
| D3/D4 and T3: real generated decode, write/readback and value-free event; confirmed choice survives native reopen. `host/index.ts`, `host/rpc.ts`, `tests/integration/library/native-rpc.test.ts`. | `generated-rpc`: 1 passed, none skipped with the verified DSH `0.3.0-rc.4` installation. `archive` and `archive-consumer-final` verify the built package and generated endpoints (1 passed, 10 filtered). |
| D3/D4 and T2–T3: approved deletion clears the actual stored choice, without undoing outline visibility, and preserves DSL-47 guards. `host/index.ts`, `tests/integration/course-agent-host.test.ts`. | `host-deletion-final`: 1 passed, 4 filtered. A saved matching choice and the preference event precede ordinary approved deletion. The real Host startup cleanup clears the stored selection, preserves `outlineVisible: false` and does not repeat the archive. `deletion-guards`: 145 passed, none skipped; `material-draft-guards`: 10 passed, 62 filtered. Only literals denoting the live/future generation were moved to 18/19, not the tests' decisions or production guards. |

Receipts: `.local/task-runs/dsh-learn-roadmap-12/g3-ledger/` (`.command`, `.stdout`, `.stderr`, `.exit`). Before the append, `ledger-before` failed as expected on live inventory and strict shapes while published history passed; `history-before` failed only on the missing appended history digest. `fixtures-before` showed six failures from stale generation roles. First `host-deletion` failed at the next practice cursor after the new preference event; its downstream literal was advanced by one. First `archive-consumer` lacked `npm_execpath`; the rerun used the verified locked pnpm entry. All final receipts above passed, as did Node typecheck, scoped ESLint/Prettier, frozen offline install, package build and `git diff --check`. No stand, browser, full aggregate, independent G1/G2 replay or whole-file coverage run.

### G3/04 first locked check: fixture corrections

The coordinator's locked check on `1d78a17ec05fa433f6e1e789b5af421aea0a3c18` exited 1; receipts are in the Task's `g3/aggregate/full.*`. The correction fast-forwarded to that exact base. It changes only test fixtures and this comment.

| Rule / owner if it fails | Focused evidence |
| --- | --- |
| D4/T2: the ordinary native startup and unwind fixture expects the complete live inventory. `tests/integration/host-service.test.ts`. | Added the independent literal `panel_preferences` in its native inventory order. Its existing current and future stamp roles, and the future preservation version, already follow the current published inventory; those roles and all assertions after the table list passed unchanged. |
| D4/T2: refuse and retain a newer preservation record without weakening scope. `tests/integration/learner-record-generation.test.ts` and `tests/host/reading/mark-studied.test.ts`. | Moved only the future record samples and their exact expected version from 5 to 6. The profile proof, all three mark-scope variants, expected errors and unchanged rows remain independently asserted. Historical records, guards, production code and test thresholds are unchanged. |

Local receipts: `.local/task-runs/dsh-learn-roadmap-12/g3-gate-fix/` (`.command`, `.stdout`, `.stderr`, `.exit`). `fixtures-before` reproduced 23 failures, 3 passes and 79 filtered cases (exit 1); the identical `fixtures-final` selection passed all 26 (79 filtered, exit 0). Exact-file ESLint and Prettier both exited 0.

The locked check also timed out after 5 s in the unchanged DSL-47 case `fail a mixed payload that exceeds the REST ceiling only with its metadata`. `dsl47-differential` exercised only that case on the same base with ordinary settings: 1 passed in 2164 ms, 115 filtered, exit 0. No timeout or foreign test was changed. That is a scoped result, not evidence that the full check passes under load. The coordinator owns the next locked replay; no aggregate, stand or live check was run here.

### G3 locked replay — 2027-01-01

The authorized locked `pnpm run check` on `80c83d999ddc2ed0674b80692058aab54e063aba` against
`61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862` exited 1. All 3,855 executed tests passed (three skipped),
including the former timeout, but only 14,639 of 14,656 branches were reached (99.88% vs 100%).
Offline stand tests did not run. The Task worktree retains command, output, exit and LCOV in
`.local/task-runs/dsh-learn-roadmap-12/g3/aggregate/full-corrected.*`. This ticket and 03 remain open.
No additional aggregate, activation or work on a later group was started.

### G3/04 coverage recovery

Checked from `5894830d30f3074a0bd74c6dd36e664963becb60`; the 17 exact zero-count entries below come from the locked `full-corrected.lcov` on `80c83d999ddc2ed0674b80692058aab54e063aba` against main `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862`. Counts are from the same five source owners in the focused final run. All rows retain their base source anchors except the removed step-caption arm; its replacement is measured at `step-snapshot.ts:315–316`.

| Baseline BRDA (line:block/arm) | Owner, condition and independent observation | Result |
| --- | --- | --- |
| `host/index.ts` 783:10/0 | `apply()` preference save: an empty edit with `route-missing` returns the exact two input issues before readiness; a valid edit reports route unavailability. Mounted source in `rpc-errors.test.ts`. | 1 |
| `host/rpc.ts` 295:13/0 | Preference read without the optional port reports `not-open`. Existing direct mounted adapter fixture in `rpc-errors.test.ts`. | 1 |
| `host/rpc.ts` 295:13/1 | A configured port returns a typed result, as shown by native readback and by the mounted `route-missing` error. | 2 |
| `host/rpc.ts` 296:14/0 | Read success unwraps the exact explicitly saved choice before deletion in `course-agent-host.test.ts`. | 1 |
| `host/rpc.ts` 296:14/1 | Read refusal preserves the `route-missing` reason of the mounted opening in `rpc-errors.test.ts`. | 1 |
| `host/rpc.ts` 308:15/0 | Preference write without a port reports `not-open`, not a confirmed edit. Existing direct mounted adapter fixture. | 1 |
| `host/rpc.ts` 309:16/1 | Configured write refusal never unwraps a preference; mounted empty edit and valid edit without a route prove both refusals. | 2 |
| `host/rpc.ts` 310:17/0 | Empty edit maps the operation issues to the native invalid-input response without losing field order. | 1 |
| `host/rpc.ts` 310:17/1 | A valid edit still reports `route-missing` when its mounted route is unavailable, rather than an input error. | 1 |
| `host/reading/storage/agent-course-snapshot.ts` 220:18/0 | Unreadable course-owned preserved original is ignored in agent mark diagnostics. In the existing mounted studied-progress case the former future v5 now means the live profile format, which cannot prove course ownership; v6 restores the independently expected future input. Metadata-only output, progress and removed/foreign mark handling are still asserted. The production file is byte-identical to main. | 1 |
| `host/reading/storage/course-read-facts.ts` 122:8/0 | Panel admission refuses the exact newer course envelope in the native `course-list-snapshot.test.ts` fixture. | 1 |
| `host/reading/storage/course-read-facts.ts` 130:11/1 | The recipient's diagnostic wait remains selectable, but a newer related diagnostic is unreadable. The same native fixture asserts both facts. | 1 |
| `host/reading/storage/course-read-facts.ts` 134:12/0 | Failed native course row read becomes typed `storage-unavailable/read-failed`; not an absent course. | 1 |
| `host/reading/storage/course-read-facts.ts` 134:12/1 | Non-read faults coming from the existing deletion-status port propagate unchanged (plain error and typed non-read `StoreError`). | 2 |
| `host/reading/storage/course-read-facts.ts` 134:13/0 | The failed native read and typed wrong-operation fault are classified `StoreError`; the plain port error is checked alongside them. | 3 |
| `host/reading/storage/course-read-facts.ts` 134:13/1 | The typed read refusal and typed wrong-operation fault exercise opposite outcomes of the `StoreError` discriminator. | 2 |
| `host/reading/storage/step-snapshot.ts` 311:41/1 | A step result from `resolvePlace` always comes from these same captured modules: the saved current step was already found by `locateStep`, or a first step was taken directly from a prepared lesson/module. No intervening read or mutation changes the capture. The G3 current/fallback caption seam still verifies the same canonical lesson, counts and Continue target. | Removed unreachable fallback; assertion and return each reached 7 times. |

Receipts at `.local/task-runs/dsh-learn-roadmap-12/g3-coverage/`: `branch-audit-final` maps all 17 baseline entries with exact counts; the sole changed product region has no new instrumented decision, and all unchanged step-snapshot decisions have identical scoped counts before and after the edit. The adjacent caption/resume and preservation reports also show both relevant caller outcomes and future/known preservation classification. `final-check-cases` passed 8 cases (55 filtered, exit 0); Node typing, exact lint and final formatting passed. `scoped-first`, `scoped-final` and `adjacent-lcov` passed their selected assertions but exited 1 against unchanged whole-file floors on the deliberately filtered sets; the first format and audit-check failures are also retained. No threshold, suite exclusion, aggregate, activation or stand was changed or run here. Next: same-reviewer targeted rechecks and the one authorized locked recovery run, owned by the coordinator.

### G3 resolved — 2027-01-01

- The original Standards and Spec reviewers accepted only the recovery delta
  `5894830d…78c3281e`: 16 prior empty branch counters now had focused hits, and one impossible
  fallback was removed after proving that every step target belongs to the captured publication.
  The input to the affected DSL-47 test is future format v6; its production source is unchanged.
- The authorized locked `pnpm run check` on `78c3281e85ebe7038cfcea249fca299034564aa8`, against
  `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862` (02:33:25–02:37:45 UTC), exited 0. Typecheck, lint,
  format and build passed; 3,859 tests passed, three skipped; branch coverage 100% (14,654/14,654);
  174 offline stand tests passed. The separate receipt, stdout, stderr, exit and LCOV are in the
  Task worktree under `.local/task-runs/dsh-learn-roadmap-12/g3/aggregate/full-coverage-recovery.*`.
  Both failed receipts remain unchanged and separate.
- The accepted native preference read/write, delete/reopen, generation 17→18 and no-model entry
  activation were not repeated as separate checks. Generation history 1–17 is unchanged. Only
  closeout documentation follows the checked head. No G4, T5, DSL-21, deployment or Task merge.

### Final whole-Task review correction — 2027-01-01

| Rule / owner if it fails | Smallest observable evidence |
| --- | --- |
| P2, D1/D3/D4 and T4: a superseded initial response may not navigate, but the first accepted reply can still confirm its same selected course. `client/library/window.ts` saves only the first superseded course identity during the bootstrap, not its outline or route, and consumes restoration once on the fresh result. Deliberate route selection supersedes bootstrap; later external values update beside visibility only. | `library/window.test.tsx`, **restores a held bootstrap confirmed after preferences/baseline** checks no interim library or Continue read, then one exact Continue and Program request, accepted visibility without an overlay or write, and a later foreign event that changes visibility without routing. The original held bootstrap test still rejects divergent courses. A repeated invalidation after an unavailable initial read cannot create another window's selection. Independent default, explicit view, eligibility and mounted frame assertions are unchanged. |

`red-p2` exited 1 in both temporal cases: the superseded reply released the initial wait and started a list read. `green-p2` exited 0 on both, the original divergent cases and adjacent default/user-intent checks. Final commands, UTC, patch and exit codes are in [07's common correction receipt](07-preserve-draft-across-conflict-and-version.md#final-whole-task-review-corrections--2027-01-01). No change to preference RPC, host ordering, spec or Status.
