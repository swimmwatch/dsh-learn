# 05: Accept an explicit mark once and notify other readers

**What to build:** The owner can mark an eligible current theory step through the native RPC.
An acknowledged first mark returns the newly confirmed lesson and course values and signals
other readers exactly once. Repeating the operation keeps the first version and time even after
an edit, and returns today's lesson and metrics. Refusals and unknown outcomes never pretend to
be a confirmed mark.

**Blocked by:** 03 (actual current step/read contract and DTOs), 04 (confirmed result projection).

**Status:** resolved

## Inputs and scope

- [Spec D1/D2](../spec.md#L60-L109), [D4](../spec.md#L136-L154), [T1/T3](../spec.md#L243-L247),
  [RPC contract](../../../docs/contracts/reading.md#L815-L851),
  [order](../../../docs/contracts/conventions.md#L99-L117),
  [outcome](../../../docs/contracts/conventions.md#L199-L204), [ADR decision](../../../docs/adr/0001-course-storage-and-recovery.md#L7-L19).
- [Existing RPC delegate](../../../packages/learn/src/host/rpc.ts#L126-L168), the
  [ready assembly](../../../packages/learn/src/host/index.ts#L510-L550), and
  [existing event publish](../../../packages/learn/src/host/library/events/index.ts#L54-L69).
  Use the existing Course queue/acknowledgement point and register only the approved method.
  Do not reacquire the same queue to build the reply or let post-confirmation errors undo the mark.
- No visual changes; this implements the native operation behind the 06 `STUDIED` states.
  Plan ≈280–330 lines with table-driven site-specific cases and narrow RPC/ready wiring.
  Use the authorizing owner panel only. A fixture may supply `video` through the narrow port;
  no video storage/renderer or practice engine required here.

## Expected file writes

```text
packages/learn/src/host/reading/service/mark-studied.ts (new: order, stable repeat and reply)
packages/learn/src/host/reading/storage/studied-mark-write.ts (new: bind the existing fenced writer and addressed current facts)
packages/learn/src/host/reading/index.ts (public service/port binding only, after 04)
packages/learn/src/host/index.ts (ready mark service, native wiring and scoped post-ack event only)
packages/learn/src/host/rpc.ts (delegation and declared DTO/error mapping only)
tests/host/reading/mark-studied.test.ts (new: exact policy and refusal/ack witnesses)
tests/integration/library/native-rpc.test.ts (one real generated Client round trip, across owned reads/event)
```

Do not hand-edit generated files. Use the existing build for the generated contribution when
the group or the real adapter test needs it. DTO declarations are 03; program/score/agent
projections are 04. No new transport, manual token, provider setting, publishing topic or writer
exposed in agent tools. If composing a shared Host section touched since the base, coordinate
with Dot on fresh main before editing, not by opening another Task's branch.

## Acceptance criteria

- [ ] Native owner RPC accepts exactly the eligible current text/video action; normal authorized Client write persists the shown version/time, reads the correct `StudiedResult` and emits one scoped `progress` after acknowledgement and queue release. No change number, points or new confirmation.
- [ ] With competing refusals the current subject precedes repeat, and repeat precedes diagnostic/version. First write rejects invalid type or numeric version, missing/foreign/removed/unprepared step, invalid course, diagnostic wait, old version, exercise and incompatible record with the contracted codes/details. No write or event on a refusal.
- [ ] Repeating or racing the explicit request leaves one deciding mark; a later version, presentation correction or move never replaces the readable first mark/time. Return current lesson/metrics on a repeat and no second event; ordinary `getStep`, `getProgram`, `getCourse`, `listCourses` agree with the confirmed reply.
- [ ] Known rejection returns `write-failed` and keeps the previous state. Unknown acknowledgement is not proof of either result; no extra write/event without confirmed readback. A lost response or observer failure after durable acknowledgement does not undo the record.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-01/03/04/07/09/10/12/13; COURSE-28/31/83/99: mark-studied service and scope binding | Focused `tests/host/reading/mark-studied.test.ts` with the existing service/native store seam and a typed failure port. Assert literal versions, timestamps, error details and event/put call counts; 01 already proves the physical reopen/fence. |
| D1/D3/D4: Host registration, `rpc.ts` and post-ack publication | Extend the [native generated-Client round trip](../../../tests/integration/library/native-rpc.test.ts#L223-L307) once: one write, four real consumers and the event with course/step; repeat without a second event. Keep broad failure cases out of the expensive integration. |

## Comments

### Ticket self-check — 2026-12-29 UTC

Checked implementation `c49e223e59f898e7f80fa1e13819e9d38adfec88`, integration base
`8495f186d625fef7b8307ff186f3d3fd40c6aa41`. The latter was also the integration tip before the
focused run. Kept `ready-for-agent` for the coordinator. No Client source, storage generation,
stand state, tool registration, unrelated routes, generated sources or dependencies were changed.

| Rule / owner if it fails | Smallest independent evidence |
| --- | --- |
| D1, STUDY-01/09, VIDEO-04: only the explicit owner `markStudied` route; text/video accepted, exercise refused. [RPC](../../../packages/learn/src/host/rpc.ts), [mark service](../../../packages/learn/src/host/reading/service/mark-studied.ts) | [Native round trip](../../../tests/integration/library/native-rpc.test.ts) uses the generated Client on the owner peer; before the action the ordinary reads leave the mark absent. [Mark seam](../../../tests/host/reading/mark-studied.test.ts) tests the video-kind port with no native video format and an actual published exercise pointer. No agent writer/confirmation/unmark was introduced. |
| D1, input order, COURSE-83, STEP-31, STUDY-12/13: validate input, course, current exact step, repeat, diagnostic, shown version, then kind. Presentation-only correction is not a stale content version. [Host](../../../packages/learn/src/host/index.ts), [subject binder](../../../packages/learn/src/host/reading/storage/step-snapshot.ts), mark service | Native Client tests wrong field type, numeric 0 with exact field issue, missing/draft courses and stale version with exact details. [Mark seam](../../../tests/host/reading/mark-studied.test.ts) tests deletion/newer authority, foreign/removed/unprepared subjects, exercise plus competing diagnosis/version, and a successful shown version 2 with presentation revision 3. [Source adapter](../../../tests/host/library/rpc-errors.test.ts) checks literal RPC error details and validation before opening. The subject binder reuses the established publication and unfinished-preparation proof without running the read's early diagnostic gate or rendering a body. |
| D1/D2, STUDY-07/10/12/13, COURSE-28/31/79/99: course/step key, existing queue, first version/time, no write on repeat, even after version/move; removed step stays in history but is not current. Mark service and [fenced adapter](../../../packages/learn/src/host/reading/storage/studied-mark-write.ts) | Mark seam races two requests, checks exact first put and reply, moves the lesson and changes the version before a repeat despite diagnostic wait, and retains the removed mark untouched. The native Client repeat returns the same saved result and the exact native slot remains singular. [Program snapshot tests](../../../tests/host/reading/program-snapshot.test.ts) retain the separate read evidence for current composition, not history. |
| D2, ADR 0001, native write scope: one acknowledged deciding write; preservation first, retain record on refusal/unknown; newer and recovery-refused records never treated as writable. Fenced adapter and inherited `studied_marks` writer | Mark seam checks raw `set_aside_records` data before exactly one replacement, newer/recovery refusal, native `ERR_SQLITE_ERROR` versus `unknown-state`, and no second dispatch into an uncertain slot. [Storage generation tests](../../../tests/integration/storage-generation.test.ts) retain the actual reopen, quarantine and generation witnesses owned by 01. No new change number, confirmation, progress row or cleanup rule. |
| D3/T3, STUDY-03/04, PROG-01–08/11–17: current lesson/metrics use the canonical program and confirmed facts, with unchanged points, thresholds, preparation and course identity. Mark service and Host binding | Native Client checks exact `StudiedResult`, marker, course metrics, unchanged change number, score and section through `getStep`, `getProgram`, `getCourse` and `listCourses`. Mark seam checks separate 4/6 points and a weighted prepared/unprepared 70% result. Existing calculator/projection tests remain the numerical matrix and practice-fact evidence; no new calculator, store summary or Client arithmetic. |
| D4, ADR 0001, STEP-22: one scoped post-ack progress event after queue release; no event on repeat/refusal/unknown. A late caller, failed readback or observer cannot undo an acknowledged mark. Mark service and Host binding | Mark seam synchronously reenters the same queue via an async observer and checks one publication, known/unknown failures without publication, late cancellation, both refusal and exception during readback, and failed observer. The native stream receives exactly `progress` with course/step; an opening after retry proves no second cursor advance. Client window/reread behavior is outside 05. |

Focused commands ran in the ticket worktree with bundled DSH rc.4, Node 24.22.3 and pnpm 11.9.0.
Logs are separate `.stdout`, `.stderr`, `.exit` and `.meta` receipts beneath the ignored
`.local/task-runs/dsh-learn-roadmap-11/`, prefixed `05-`:

- `pnpm install --frozen-lockfile` and `pnpm run build`: exit 0. Existing build generated the
  addressed native contribution; no generated source was edited.
- `pnpm exec vitest run tests/host/reading/{mark-studied,step-snapshot,program-snapshot}.test.ts tests/host/library/{rpc-errors,course-agent-wiring}.test.ts tests/tooling/input-limits.test.ts tests/integration/{library/native-rpc,storage-generation}.test.ts`: 200 passed in 8 files (one real native generated-Client round trip, not skipped), exit 0.
- `pnpm exec vitest run tests/host/reading/{mark-studied,step-snapshot}.test.ts --coverage --coverage.include='packages/learn/src/host/reading/{service/mark-studied,storage/studied-mark-write,storage/step-snapshot}.ts' --coverage.reporter=text --coverage.reporter=lcov --coverage.reportsDirectory=.local/task-runs/dsh-learn-roadmap-11/05-coverage-checked`: 26 passed and 100% branches in the three Reading files, exit 0. The broader partial Host/source coverage sample passed 150 tests but exited 1 on the unchanged global floor (96.01% with only four suites); its LCOV covers all 53/53 branches on added/changed production lines, including Host and RPC. No aggregate ran here.
- `pnpm run typecheck`, `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check`
  (latter two scoped to the 11 edited TS files), `git diff --cached --check`, and one
  `pnpm run lint:commit` on the implementation message: exit 0.

First failures kept separately: service TDD red (`05-service-red`, exit 1, missing service);
generated Client red (`05-native-red`, build 0, test 1, missing registered method); first
implementation build (`05-native-first-build`, exit 1, last-place shape and missing typed errors);
first typecheck (`05-tsc-first`, exit 2, required mock, full native table type and literal code
union); first scoped lint (`05-lint-first`, exit 1, ownership, complexity, JSDoc and fixture);
temporary fixture parse/type failures and first unprepared-row mismatch (`05-service-third`,
`05-tsc-second`, `05-tsc-third`, `05-service-fourth`); later partial coverage and the final nested
matcher lint failure are preserved separately from the checked reruns. This receipt only changes
ticket Markdown relative to the checked implementation.

Activation interface changed: mounted Learn Host registration now exposes owner-only native
`dsh-learn/markStudied` alongside the existing stream. The coordinator owns activation after
integration; the prior stand reservation's cleanup is unverified and was not touched.

### Group 3 review correction — 2026-12-29 UTC

Checked implementation and regressions at `eaaeba8f85b231e75a16a136c52350564737ab77` against
review base `62a02dacd45f899ba8333586f4de48fcfb80f0ab`. Status remains `ready-for-agent`.
The earlier self-check remains the evidence for unchanged eligibility, repeat, storage and
projection rules. The changed contract is [the existing unknown-outcome row](../../../docs/contracts/conventions.md#L199-L204).

| Rule / owner if it fails | Smallest independent evidence |
| --- | --- |
| D2/D4, STUDY-06/07/13, ADR 0001: after a put is acknowledged, neither a failed canonical projection nor an exception can report that the write was refused. [Mark service](../../../packages/learn/src/host/reading/service/mark-studied.ts#L80-L117). | [Late cancellation and projection refusal](../../../tests/host/reading/mark-studied.test.ts#L198-L223) require `storage-unavailable` / `read-failed`, a repeat with the original version/time, one put and one scoped observer call. A refusal of a repeat's readback is still determinate; the repeat didn't write. [Typed exception at the bound native-store seam](../../../tests/host/reading/mark-studied.test.ts#L553-L572) independently checks the exact persisted envelope and one event despite that exception. The earlier queue-reentry test still proves publication after release. |
| Existing error details cross the wire; the Client only rechecks, it never turns this reply into a known failure. | [Source RPC adapter](../../../tests/host/library/rpc-errors.test.ts#L103-L170) checks literal `dsh-learn/storage-unavailable` with `{ reason: 'read-failed' }`; [mounted Client](../../../tests/client/mark-studied.test.tsx#L198-L234) checks the original unpinned address and one write whether the check finds a mark or not. The ordinary generated-Client round trip still proves actual registration and the stream path. |

First reds in `.local/task-runs/dsh-learn-roadmap-11/g3-corrections/`: `05-red-projection` and
`05-red-typed-projection` both exited 1 with `content-unavailable` / `record-newer` despite the
acknowledged put. `05-green-projection` first exposed a fixture that aborted without persisting;
`05-green-projection-rerun` passed after placing cancellation during projection. Each receipt
keeps command, revision, stdout, stderr and exit separately. The final rerun and focused LCOV
commands are listed in [06's correction receipt](06-mark-and-recheck-in-panel.md#group-3-review-correction--2026-12-29-utc).
The Host mark suite contains 15 passing cases; the service's focused LCOV has 100% branches,
including 8/8 on corrected lines. No RPC/Client mounting hunk, generation or protocol changed.
`LastPlaceService` composition remains unchanged: returning a separate workflow pair would
change the object consumed by the mounted Host, outside this correction.

Follow-up after the pinned-main merge: [the bound native-store witness](../../../tests/host/reading/mark-studied.test.ts#L553)
also exercises an unexpected eligibility error **before** the deciding write. It must remain an
exception rather than a definite refusal, with no put, projection or event. No Host production
change in this follow-up. Checked code `26243e0c7cbe4aa6a185e9865df92f61e6b6a081`; see the
[pinned-main evidence in 06](06-mark-and-recheck-in-panel.md#pinned-main-merge-and-final-precise-recheck--2026-12-29-utc).

- 2026-12-29 UTC — The first reviewed group check on `7794fc5ff03f5ead6e575b5f6de695443354843b`
  exited 1: the archive had the correct new descriptor, but the independent packed export
  expectation omitted `markStudied`. The remaining 3238 application tests passed (3 skipped).
  The only fix adds the method to both exact archive assertions (Client endpoint and unary
  Host invocation). The first isolated invocation via `pnpm exec vitest` lacked `npm_execpath`
  and exited 1; `pnpm run test --coverage.enabled=false tests/tooling/package.test.ts -t 'the archive has usable library exports'`
  passed the one selected case using the package script's normal environment. Both receipts
  and the full failure are under `.local/task-runs/dsh-learn-roadmap-11/group-3/`. No change
  to the packed product, test gates or mounted entry.

- 2026-12-29 UTC — Coordinator resolved 05 after the same reviewers accepted the post-ACK
  outcome distinction and the independent archive assertions. The first mark and exactly one
  scoped event remain decisive. See the [passing group gate](../map.md#group-3-receipt).

### Final review correction — 2026-12-30 UTC

Status remains `resolved`; earlier receipts are unchanged. Checked the product/test diff fingerprint
`9d5a63aa839d60519835cf3278752e77a0b7ec41` over published base
`40a4e639976666dec9f81f89515f83f9d48c28a0`, which contains pinned main `a0bac0ad`.

| Rule / owner if it fails | Independent evidence |
| --- | --- |
| D2 / COURSE-103: an owned canonical future `set_aside_records` slot blocks the first mark with `content-unavailable` / `record-newer`, not `storage-unavailable` / `not-open`. The [classified publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts) supplies the same preservation proof to startup recovery and to the Reading write fence. No public raw data, new generation, slot compatibility or opening rule. | [Bound mark service](../../../tests/host/reading/mark-studied.test.ts) seeds a future envelope in real native storage and derives eligibility by actual startup recovery. The owner's mark refuses without a put or event and leaves the envelope intact. A different course's future envelope does not block a mark on the addressed course. [Storage generation](../../../tests/integration/storage-generation.test.ts) and the existing [generated Client round trip](../../../tests/integration/library/native-rpc.test.ts) passed unchanged. |
| Narrow typed ports, no new binding boundary. [Reading entry](../../../packages/learn/src/host/reading/index.ts) and [write binding](../../../packages/learn/src/host/reading/storage/studied-mark-write.ts) name mark queue, service ports and storage ports. | Type check and the mounted native round trip passed. Host entry validation/topic wiring remains as reviewed: moving it would touch the excluded Host/RPC mounting boundary, not fix a behavior defect. No speculative diagnosis reread on repeat; D1 repeat order and the existing fence/reply contract remain unchanged. |

`red-preservation` exited 1 on the actual owner case (`not-open`, not `record-newer`). The final
`final-focused` run passed 273/273 across 11 selected suites, exit 0. `final-lcov` passed all
236 selected tests but exited 1 on the unchanged branch floor; both the mark service and its storage
adapter report 100% branches. Commands, diff identity, outputs and limits are in
[06's final-review receipt](06-mark-and-recheck-in-panel.md#final-review-correction--2026-12-30-utc).

### LastPlace compatibility after the final-review aggregate — 2026-12-30 UTC

Status remains `resolved`. The coordinator's aggregate on
`dc278040599b929483ea4d8aa08933fc43252052` failed (3252 passed, 2 failed, 3 skipped) after the shared
inventory incorrectly extended the future-preservation fence to LastPlace. The earlier focused
receipt still stands for its inputs; its broader placement of the guard is superseded here.
Checked source/test diff fingerprint `33d353beacaa9cc695fed4c2df635dd119825ba6` against that tip.

| Rule / owner if it fails | Independent evidence |
| --- | --- |
| D2 / COURSE-103: classify newer preserved originals for a first mark only. The [mark write adapter](../../../packages/learn/src/host/reading/storage/studied-mark-write.ts) reuses the established preservation classifier and typed course refusal. [Publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts) is restored byte-for-byte to the pre-final-review source, so LastPlace and Authoring keep their prior scopes and startup still classifies preservation rows. No raw public data or extra diagnostics. | [Native mark fixture](../../../tests/host/reading/mark-studied.test.ts) tests an owned future row present at startup or added later (exact refusal, no mark, no event) and an unaffected course whose mark succeeds. [Host-service](../../../tests/integration/host-service.test.ts) verifies the unchanged built/source LastPlace cases and native authored-publication drain/observe fixtures without weakening any expectation. |

Exact receipts are under `.local/task-runs/dsh-learn-roadmap-11/final-review-last-place/`:
`red-last-place` reproduced both failures; `red-mark` proved restoring the generic inventory alone
would regress the owned future-slot error (both exit 1). `exact-last-place` and `exact-authored`
each pass both selected Host-service cases, exit 0. `exact-mark-native` passes **20/20** tests
including the generated Client round trip, exit 0. `exact-lcov` passes **19/19**, exit 0, with
100% branches in the targeted files and **2/2** on modified production lines. Build, scoped lint,
formatting, type coverage, whitespace and commit-message checks passed. No second aggregate,
activation, stand or browser run; no storage generation, Host entry or RPC changes.
