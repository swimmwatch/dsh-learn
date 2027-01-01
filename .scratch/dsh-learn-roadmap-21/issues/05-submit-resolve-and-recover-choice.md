# 05: Submit, resolve and recover one choice result

**What to build:** Sending a choice has one native outcome even if the request repeats, its response is lost, or DSH restarts. A confirmed formal result creates one attempt; a refusal or technical failure does not.

**Blocked by:** 02, 04, DSL-12.

**Status:** ready-for-agent

## Inputs and boards

- Apply the [per-file DSL-47 rule](../map.md#gated-groups) where this ticket overlaps.
- [Spec E](../spec.md#L65-L70), [choice contract and events](../../dsh-learn-roadmap/issues/21-choice-exercises.md#L121-L153), [refusal and result](../../../docs/contracts/exercises.md#L279-L347), [resolve](../../../docs/contracts/exercises.md#L515-L538), [learning records](../../../docs/contracts/entities/persistence.md#L186-L195) and [confirmed-write ADR](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L11).
- No owned screen. Feeds C-13 and `grade-answer`, `incorrect`, `check-failed` and the existing status overlay; compare [exact S5/S6 sources](../map.md#design-evidence) only in 06/07. Key and correctness positions remain Host-only.

## Expected file writes after the gate

- Own only the practice feature's choice submission service and submission/closed record access under `packages/learn/src/host/practice/{service,storage}/`, consuming the 04 inventory and existing course write scope. The exact leaf paths depend on the confirmed practice/draft owners; confirm at dispatch rather than adding a parallel lifecycle or another generation bump.
- Native dispatch, result and boot composition through the existing `packages/learn/src/host/{rpc.ts,types.ts,index.ts}` where needed; reuse native event and recovery owners. `host/index.ts` and any other actual DSL-47 overlap wait for its confirmed result, not for an unrelated part of that Task.
- Witness through the owned practice service/temporary store and existing native/boot integration seams, including `tests/integration/library/native-rpc.test.ts` for affected transport. Do not edit the panel or shared fixture in this ticket.

## Acceptance criteria

- [ ] Native submit confirms one immutable snapshot with version, shown order, key version and answer. Repeat returns the reached state even with another payload, or repeats the first refusal. Preserve typed `SubmissionView` refusal versus error and the choice refusal order (`not-found`, `variant-unknown`, `step-version-outdated`, `answer-empty`, `answer-format`, `already-checking`). One check per exercise version; a second window keeps its draft and sees the active ID.
- [ ] Resolve reads any found state without starting/rechecking or applying admission checks. An absent ID is durably closed before `rejected/not-found`, so a late submit cannot begin; unavailable storage/unconfirmed close leaves it unknown; damaged data is neither overwritten nor mistaken for absent data. Keep the specified diagnostic gate on submit.
- [ ] Only one confirmed `graded` write adds the formal result and numbered attempt; retain the earlier effective result until then. `failed` has no attempt and is not retryable as the same formal check. No graded outcome or event before confirmation; recover accepted/checking snapshots at boot, and drop late or deleted-course results as prescribed.
- [ ] Derive effective results, progress and points from confirmed records; zero-point success completes without changing sum or threshold. Unreadable submissions count neither as graded nor active and cannot duplicate the next number. Publish native ordered invalidations only when required; key, notes and comments are absent before result, and the stream does not carry learner content or the key.

## Evidence

Use the existing temporary-store service seam for the refusal order and compound cases, same/different payload repeat, resolve before/during/after, late request, unknown write and confirmed retry, unreadable/newer records and true restart between acceptance and result. Keep the native RPC/boot witness for the actual result shape, non-disclosure and recovery; do not claim a fake transport proves real boot.

## Comments

### G3 implementation evidence

| Rule (Spec E, native exercise contracts and persistence) | Owner on failure | Focused witness |
| --- | --- | --- |
| Store one immutable acceptance with the seen edition, key revision and shown order. Repeat the reached outcome or first refusal, including a different payload. Keep refusal precedence and one active check. | `practice/service/choice-submissions.ts`, `practice/storage/choice-submission-records.ts`, `reading/storage/step-snapshot.ts`, native `rpc.ts` and `types.ts` | [Workflow cases](../../../tests/host/practice/choice-submissions.test.ts) and [generated Remote](../../../tests/integration/library/native-rpc.test.ts) assert native shape, exact error/refusal boundary and stored pins, changed payload, diagnostic gate, per-version active ID and separate draft. |
| Resolve found state without readmission. A missing ID closes through confirmed storage before rejection; unknown, damaged and newer rows remain protected. | The submission service, native record access and `storage/record-writer.ts` | [Native round trip](../../../tests/integration/library/native-rpc.test.ts) checks known close failure, lost ACK without a replacement closure, reopening an actual SQLite profile, and exact opaque-row preservation. |
| Only the confirmed formal result write increments the attempt; one retry of the same proposal after a definite refusal, failure adds no attempt. Recover accepted/checking snapshots at actual boot, drop late results after deletion. | Host entry, submission service and guarded record writer | [Workflow](../../../tests/host/practice/choice-submissions.test.ts) checks known refusal and deletion; two [fresh Host starts](../../../tests/integration/library/native-rpc.test.ts) recover the accepted and checking snapshots from SQLite and grade each once. |
| Confirmed results drive exercise, reset, Program, About and points; zero-point success completes without raising points or threshold. Ordered events carry no learner content or private key. | `practice/model/choice-study.ts`, `reading/storage/published-study.ts`, step/program projections and the existing course list | [Native wire](../../../tests/integration/library/native-rpc.test.ts) checks projection consistency including successful reset, exact public events, and the zero-point completion case. [Workflow](../../../tests/host/practice/choice-submissions.test.ts) checks best/last, part points and no event on replay or failure. |

- Implementation `839f1a39a3dd0624c4d1cc0147f86a1e43442823` from `5fa6967318c600e3b7eccab910de36469c09dc93`, main `ebd2721644829b395023e1e80d2d972f12a66f0f`; generation remains 21. Host entry changed; activation is required. No panel or shared fixture change.
- Initial focused evidence: 577 tests passed; the build, type checks, scoped lint, whitespace and commit checks passed. The focused run with coverage exited 1 (1,116/1,258 branches in the selected scope, 273/332 on changed lines). Preserve missing-branch evidence for the corrected group; the focused result does not pass the full gate. The full rule table, exact commands, outputs and exits are under `.local/task-runs/dsh-learn-roadmap-21/g3/05/`.

### G3 review corrections

| Rule | Owner on failure | Focused witness |
| --- | --- | --- |
| Spec E and `submitAnswer`: validate the address and native transport; a known same-owner UUID replays even with different version scalars, and a fresh ID reports exact field errors. | Host entry, choice submission service | `native-rpc.test.ts` uses the generated Remote with version 0 and presentation revision −1 for known and fresh IDs. `choice-submissions.test.ts` checks non-integer/unsafe fresh scalars and replay of a closure. |
| Spec E and persistence: an occupied UUID cannot be both an outcome and a closure; conflicting rows are opaque, not counted or active, and neither row is changed. | Choice submission records, whose shared scan feeds reading, course metrics, reset, admission and boot | `native-rpc.test.ts` opens both strict collisions in actual SQLite, checks direct errors and exact raw preservation, reopens, checks exercise budget and score, resets, and assigns the next confirmed attempt number 3. |
| Spec E, ADR 0001 and `resolveSubmission`: unknown ACKs give no outcome and do not authorize a retry or deletion. Unrelated closure uncertainty cannot strand an already accepted check; uncertainty in the same step still fences its transitions. | Choice submission service, native record writer and access | `native-rpc.test.ts` injects ACK loss on a sibling-step resolve and on a fresh edition of the same step; it verifies allowed or withheld progress respectively, exact numbering, unknown-ID refusal, and recovery after reopen. The existing unknown-result case also verifies initial provisional admission is not visible. |
| `getStep` previous-version contract and `resolveSubmission`: old semantic history retains budget/effective but hides the last submission and send warning. Addressed resolve still returns the old attempt. | Step snapshot and choice result projection | `native-rpc.test.ts` publishes semantic version 2, using the last-result rule to make a leaked warning observable. It reads version 1 and resolves the matching old UUID. Current graded projections receive confirmed metrics, not a storage callback in the model. |
| `CheckResult.comment` and server-only notes: only selected wrong notes, then the general comment. No key, notes or comments before results. | Choice submission service | `choice-submissions.test.ts` checks single, multiple, unselected and correctly selected note cases and a null comment; generated RPC and boot retain their result and key/stream checks. |
| Native panel binding: generated descriptors register submit and resolve without changing production panel behavior. | Mounted test descriptor expectation | `step-material.test.tsx` mounts the client with the exact two added descriptors. |

- EX-37 stays with Task 30 (Task 21's business-rule allocation). Choice recovery still uses the exact stored check version; the original accepted/checking boot witness retains the same assertions. No schema, generation, stand, shared fixture or panel production changes.
- First failures preserved: `red-replay`, `red-feedback`, `red-history`, `red-collision` and `red-fence` exited 1 on their expected assertions. `green-refined-first` also failed because the test attempted a variant-aware `getStep` while its course queue was held; the test now observes the program snapshot and addressed status without waiting on that queue. `green-refined-rerun` exited 0.
- Scoped V8 diagnostic `coverage-refined` ran 348 passed, 1 skipped; exit 1 against unchanged repository-wide floors on the deliberately focused inputs. It measured 28/28 branches on correction lines against `6d15cfe1` and 277/326 on the G3 implementation against `5fa69673`; omissions on the wider scope remain listed in `coverage-refined.changed-branches`. No aggregate was run in the correction worktree.
- Final focused checks on the corrections over `6d15cfe1`, main `ebd27216`: `pnpm run build`, four Node test files including the generated Remote and SQLite boot (50 passed), mounted `step-material.test.tsx` (24 passed), `pnpm run typecheck`, changed-file ESLint and Prettier, `git diff --check`, and `pnpm run lint:commit` all exited 0. Exact commands, timings and separate outputs/exits are retained in `.local/task-runs/dsh-learn-roadmap-21/g3-corrections/`.
