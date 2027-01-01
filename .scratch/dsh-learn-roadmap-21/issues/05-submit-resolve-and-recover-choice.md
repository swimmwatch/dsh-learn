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
