# 01: Preserve the first studied mark in durable storage

**What to build:** On the ready profile opening, the Reading repository stores the first
explicit mark at its stable address and can read it after a reopen. An unreadable original is
not counted and is kept intact unless the learner's explicit replacement can preserve it first.
Prove this at the owned native store boundary before exposing the action to the panel.

**Blocked by:** None (can start immediately after Dot starts group 1).

**Status:** resolved

## Inputs and scope

- [Spec D2](../spec.md#L84-L109), [T2](../spec.md#L245-L246);
  [record identity](../../../docs/contracts/entities/course.md#L315-L333) and
  [persistence fence and damage](../../../docs/contracts/entities/persistence.md#L45-L108),
  [order](../../../docs/contracts/entities/persistence.md#L186-L195),
  [native write scope](../../../docs/ARCHITECTURE.md#L184-L188).
- [Registered tables](../../../packages/learn/src/host/storage/native-domain.ts#L22-L47),
  [slot keys](../../../packages/learn/src/host/storage/record-formats.ts#L58-L105),
  [pending/unknown and writer](../../../packages/learn/src/host/storage/record-writer.ts#L148-L181),
  [preservation](../../../packages/learn/src/host/storage/set-aside-record.ts#L23-L83), and
  [Reading/classified inventory](../../../packages/learn/src/host/reading/storage/course-inventory.ts#L10-L75).
  The existing [publication inventory consumer](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L17-L55)
  already uses Reading's registry. Prove inventory coverage there without changing authoring behavior.
- No screen ID in this storage slice (`STUDIED` belongs to 06). This is the real persisted
  contract and reopen/guard witness, not a registered mark RPC, projection or provisional UI.
  Plan ≈300–340 lines including tests; native tables/key/registry/history edits are small
  declarative sites. Keep storage rules in their owner, not Host composition.

## Expected file writes

```text
packages/learn/src/host/reading/storage/studied-mark-record.ts (new: strict contract, classified read and narrow put entry)
packages/learn/src/host/reading/storage/course-inventory.ts (registered Reading record only)
packages/learn/src/host/storage/native-domain.ts (new table and applicable preservation record version)
packages/learn/src/host/storage/record-formats.ts (stable composite slot and owner derivation)
packages/learn/src/host/storage/set-aside-record.ts (mark preservation, version compatibility and exact owner)
packages/learn/src/host/storage/record-writer.ts (exact mark slot observation and preservation handoff only)
packages/learn/src/host/storage/generation-history.ts (append only)
tests/integration/storage-generation.test.ts (mark-specific native boundary cases)
tests/tooling/storage-generation.test.ts (append actual generation evidence only)
```

Existing table/key/observation fences are reused; verify the ordinary deletion inventory covers
the marked slot and its preserved originals by registration. Do not change prior proof, layouts,
shared recovery ordering or cleanup policy. Agree the next ordinal with Dot after refreshing
main and any preceding generation merge. No copy of schema/history from an active branch.

## Acceptance criteria

- [ ] A supported prior profile opens with courses unchanged and no marks. One strict record at `courseId/stepId` preserves the first shown version and timestamp on real close/reopen; malformed or foreign rows are not counted as readable.
- [ ] An explicitly replaceable damaged mark stays put until its opaque source has been durably preserved in `set_aside_records`; if preservation fails or is uncertain, no replacement follows. Existing preservation versions and ownership checks retain their behavior.
- [ ] Unknown acknowledgement is neither a mark success nor absence; the same opening does not use or replace a provisional slot. Known failure leaves the prior state. Unknown/newer generation is not stamped or cleaned; newer records cannot be overwritten.
- [ ] Mark and preservation slots are covered by the existing course ownership/deletion inventory, without taking another course's data; the checked generation inventory is append-only.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-07/12; COURSE-101/103: studied-mark-record, record-writer, set-aside-record | [Locked native SQLite tests](../../../tests/integration/storage-generation.test.ts#L154-L269), using the existing disposable store fixture; assert stable key, exact raw bytes retained as a stored value, failure before replace and later confirmed reopen. |
| Native table and ownership generation: native-domain, record-formats, course-inventory, generation-history | Existing [generation inventory gate](../../../tests/tooling/storage-generation.test.ts#L211-L225) for the actual schema and immutable history; use the same reopen test for real recognized ownership. No vendor SQLite test or repetition of the mark service's public validation tests. |

## Comments

- 2026-12-29 UTC — Implementer self-check. Storage/test head
  `75806a2314b161dd799dfa947b7123849c9017e1`, on Task base
  `e608a7091ca6b8c25528d9b08182d72bab60c77c`; that Task tip is already an ancestor.
  Independent `git fetch origin main` before allocation and again at handoff returned
  `ef766324556b6718b5d2270994fd380f1a80a8a4`. The actual shared inventory, keys, parsers,
  history, and native fixture matched the previous check. Generation 11 appends
  `studied_marks` v1 and `set_aside_records` v4; prior inventory and digest data remain intact.
  The approved boundary addition is only `preservedAddress` in course deletion inventory.
  Neighboring fixtures move only their live/future generation or future preservation literals:
  [deletion inventory](../../../tests/integration/course-deletion-inventory.test.ts),
  [deletion decision](../../../tests/integration/course-deletion-decision.test.ts),
  [deletion recovery](../../../tests/integration/course-deletion-recovery.test.ts),
  [draft publication](../../../tests/integration/course-draft-publication.test.ts),
  [transcript recovery](../../../tests/integration/material-transcript-recovery.test.ts), and
  [learner-record generation](../../../tests/integration/learner-record-generation.test.ts).
  The old-generation proof cases still use their original generations.

| Rule | Owner if it fails | Smallest observable evidence |
| --- | --- | --- |
| D2/T2, STUDY-07/12, record identity: the exact course/step key holds the shown version and first timestamp; known write failure and repeat do not replace it; no auxiliary deciding record. | [Mark repository](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L28-L103), [record writer](../../../packages/learn/src/host/storage/record-writer.ts#L321-L349). | [First mark after native reopen](../../../tests/integration/storage-generation.test.ts#L571): real SQLite, independent literal address, failed put and retry, later version/time, rejection of a versioned alias, and exact persisted and classified values. |
| COURSE-101, persistence damage: strict data and exact key/owner; absent, damaged and newer do not become confirmed marks. Explicitly conflicting ownership is not repairable. | [Mark contract](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L28-L59), [native key formats](../../../packages/learn/src/host/storage/record-formats.ts#L58-L85). | [Strict classifier cases](../../../tests/integration/storage-generation.test.ts#L768): coercion, extra field, wrong step, foreign envelope and opaque future version; refused rows and originals remain untouched. |
| D2/T2, persistence and native write scope: preserve the entire opaque source first, acknowledge it before overwrite, do not overwrite on known preservation failure, and do not roll back an acknowledged preservation when cancellation blocks the mark. | [Preservation owner](../../../packages/learn/src/host/storage/set-aside-record.ts#L71-L96), [mark write scope](../../../packages/learn/src/host/storage/record-writer.ts#L281-L304). | [Opaque native preservation](../../../tests/integration/storage-generation.test.ts#L603) tests order after the actual preserve put and compares exact stored JSON after reopen, including its own `__proto__`; [late cancellation](../../../tests/integration/storage-generation.test.ts#L681) leaves both the original and the acknowledged preserve. The stored `problem: 'damaged'` remains available to the later agent projection. |
| D2/T2, native acknowledgement: no provisional read or same-opening retry when the mark put or preservation is unsettled; a different step remains readable; deletion cannot prove the unsettled slot. | [Acknowledgement observer](../../../packages/learn/src/host/storage/record-writer.ts#L153-L179), [point read](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L78-L84). | [Quarantine before and after acknowledgement loss](../../../tests/integration/storage-generation.test.ts#L710): pending and then unknown; mark put applied/not applied, preservation applied, actual authoritative read after reopening. |
| COURSE-103, generation fence: old profiles keep courses and preserved rows, newer/unknown stamps are neither cleaned nor restamped, and a newer mark fences its course. | [Native tables](../../../packages/learn/src/host/storage/native-domain.ts#L22-L47), [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts#L224-L258). | [Locked predecessor opens](../../../tests/integration/storage-generation.test.ts#L159) seed actual generation 8 and 10 layouts; [unknown-stamp cases](../../../tests/integration/storage-generation.test.ts#L256) preserve store stamp, mark, course and future table; [newer mark](../../../tests/integration/storage-generation.test.ts#L768) also refuses a write to a different step of its course. |
| D2, COURSE-103: ordinary existing deletion inventory includes the mark and its exact v4 preserve, not a different course; malformed and foreign preserve ownership deny proof. Legacy preservation and proof are unchanged. | [Reading registration](../../../packages/learn/src/host/reading/storage/course-inventory.ts#L69-L77), [v4 address recognition](../../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts#L88-L98). | [Native preservation and capture](../../../tests/integration/storage-generation.test.ts#L603) observes exactly two owned rows with a foreign mark present; wrong owner and noncanonical preserve key refuse. The legacy witnesses below cover preserved v1–3, future v5, locked generation 7 and exact generation 9-to-10 proof. |
| COURSE-103: generation history and shape evidence are append-only; no new cleanup reason or layout beyond these entries. | [History](../../../packages/learn/src/host/storage/generation-history.ts#L116-L134), [live inventory and digest gate](../../../tests/tooling/storage-generation.test.ts#L213-L225). | Live table versions, runtime parser schemas and history prefix pass the existing gate. Only the two generation 11 digest entries were appended to the test evidence. |
| D2 exclusions: current-version eligibility, program/agent projections and event publication belong to later tickets; no new RPC, UI, score, course change, queue or cleanup effects here. | [Native mark repository](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L67-L103); [delivery map](../map.md#groups-and-blocking-edges). | Scope/diff readback: only the named persistence families, their registration and approved preservation recognition change. No screen or design verification applies. |

Focused receipts use `PATH=$HOME/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.
Sanitized stdout, stderr and actual exit files are retained in the ticket worktree under
`.local/task-runs/dsh-learn-roadmap-11/`, with the `01-` prefix.

- `pnpm install --frozen-lockfile` — exit 0 (`install`). `codegraph init . </dev/null` — exit 0;
  required local index, 742 files, unrelated archived invalid-Python fixture warning.
- Red/green commands used `pnpm exec vitest run --project node tests/integration/storage-generation.test.ts -t <filter>`:
  `'admits a generation 8 profile'` missing registry 1→0;
  `'preserves the first studied mark'` overwritten time/version 1→0;
  `'replaces a damaged studied mark'` refused explicit preservation 1→0;
  `'quarantines the exact mark'` unsafe pending preservation read (2 passed, 1 failed) 1→0 (3 passed).
  The predecessor fixture was then tightened to create each real prior table layout:
  `pnpm exec vitest run --project node tests/integration/storage-generation.test.ts -t 'admits a generation'` — exit 0, 2 passed.
- First combined native/gate command below (`red-gate`) — exit 1, 5 failures: missing v4 deletion
  recognition and generation 11 evidence. Then `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts -t 'keeps published generation entries append-only'`
  (`red-history`) — exit 1 with the new history digest until it was appended. No prior digest was changed.
- Initial `pnpm exec tsc -p tsconfig.json` — exit 2 (untyped facility read); scoped ESLint — exit 1
  (four findings). The tightened predecessor fixture had a second type failure (exit 2,
  `final-types`, table key narrowed to the overridden table); the typed table map fixes it.
  Initial scoped Knip (`unused-exports`) exited 1: the persisted parser is discovered dynamically.
  The independent versioned-alias assertion now also exercises that export directly.

```bash
pnpm exec vitest run --project node tests/integration/storage-generation.test.ts tests/tooling/storage-generation.test.ts
pnpm exec vitest run --project node tests/integration/{course-deletion-inventory,course-deletion-decision,course-deletion-recovery,course-draft-publication,material-transcript-recovery,learner-record-generation,profile-record-preservation}.test.ts \
  -t 'captures one native snapshot|requires known generation|distinguishes proved damaged authority|only the separate acknowledged damaged record|locked Host continues|promotion to generation 10|recovery does not grant effects|recovered confirmation during|a lost relink result acknowledgement|keeps a future preservation|keeps strict historical forms|reads versioned profile preserves|preserves the exact profile original'
pnpm exec tsc -p tsconfig.json
mapfile -d '' paths < <(git diff --name-only -z e608a7091ca6b8c25528d9b08182d72bab60c77c HEAD -- '*.ts')
pnpm exec eslint --max-warnings 0 "${paths[@]}"
pnpm exec knip --workspace packages/learn --include exports,types --no-progress
pnpm exec prettier --check "${paths[@]}"
git diff --check e608a7091ca6b8c25528d9b08182d72bab60c77c HEAD
```

At the checked code/test head: `verified-core` exit 0 (45 passed: 30 native, 15 tooling);
`verified-legacy` exit 0 (31 passed, 214 filtered out); `verified-types`, `verified-lint`,
`verified-unused-exports`, `verified-format` and `verified-diff` exit 0.
No ticket aggregate or stand was run. Status remains `ready-for-agent`
pending coordinator integration and review.

- 2026-12-29 UTC — Review correction self-check. Checked the Group 1 review base
  `3e72b5047b6a45ae382e9a8efddc0bd0c65aab1e` with the correction commit's code and test changes
  applied (the TS/TSX diff's Git blob ID is `298b47a1a237d1c9c7392e79bd5c4e0905e9a5c2`).
  The original generation, legacy ownership, inventory and exclusion rows above still apply.

| Rule / finding | Owner and focused evidence |
| --- | --- |
| Architecture 14–15/103/186, D2/T2, STUDY-07/12: Reading decides a first-mark repeat from the settled prior slot under the existing course write scope. | [Reading decision](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L102-L130) receives the prior value inside [common admission](../../../packages/learn/src/host/storage/record-writer.ts#L249-L266); it has no native mutation access. The [first mark and reopen](../../../tests/integration/storage-generation.test.ts#L575-L606) still checks exact original time/version, a refused native put, repeat and no versioned alias. |
| COURSE-103, D2: classify a proved newer envelope without reading its payload as v1; reject the affected course's writes with `record-newer`. | [Reading ownership](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L53-L66) leaves key/outer owner validation to the existing envelope path. [Literal table cases](../../../tests/integration/storage-generation.test.ts#L800-L857) include v2 with an object-valued `stepId`, a foreign owner and a malformed envelope; the owned v2 refuses both addressed and other-step writes, and none of these writes replaces the original. |
| COURSE-101, D2: a supported envelope and matching course claims establish course ownership, not a valid or replaceable mark at a contradictory step address. | [Classification](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L53-L66) and [the write decision](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L118-L127) preserve the distinction. The [two-course case](../../../tests/integration/storage-generation.test.ts#L713-L740) refuses A/S, saves B/S, sees only an unreadable A/S, and finds the original unchanged with no preservation put. The literal table also keeps contradictory v1 course and envelope owners damaged. |
| T2 and native write scopes: preserve before replace, keep the known/unknown outcomes and honour cancellation while the slot is observed. | [Acknowledged preservation and mark dispatch](../../../packages/learn/src/host/storage/record-writer.ts#L288-L309) are unchanged. Existing [preservation](../../../tests/integration/storage-generation.test.ts#L608-L684), [late cancellation](../../../tests/integration/storage-generation.test.ts#L686-L711) and [pending/unknown quarantine](../../../tests/integration/storage-generation.test.ts#L743-L799) cases pass at the native opening boundary. The combined run also rechecks predecessor/unknown generations and the append-only inventory. |
| DRY, no legacy deletion proof change. | [Common own-field reader](../../../packages/learn/src/host/storage/record-envelope.ts#L17-L19) has the old own-data-property behavior; [Authoring](../../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts#L14-L19) only switches the import. The [existing deletion inventory suite](../../../tests/integration/course-deletion-inventory.test.ts) passes. No layout, version, cleanup order, new public entry or storage registration change. |

Commands below used the same `PATH` as the implementation. Separate stdout, stderr and exit files
are retained under `.local/task-runs/dsl-11-g1-review-fixes/` in the correction worktree.

```bash
pnpm exec vitest run --project node tests/integration/storage-generation.test.ts -t 'strictly classifies a stored mark'
pnpm exec vitest run --project node tests/integration/storage-generation.test.ts -t 'refuses the mismatched step slot'
pnpm exec vitest run --project node tests/integration/storage-generation.test.ts tests/tooling/storage-generation.test.ts
pnpm exec vitest run --project node tests/integration/course-deletion-inventory.test.ts
pnpm exec tsc -p tsconfig.json
mapfile -d '' storage < <(git diff --name-only -z -- '*.ts')
pnpm exec eslint --max-warnings 0 "${storage[@]}"
pnpm exec prettier --check "${storage[@]}"
pnpm exec knip --workspace packages/learn --include exports,types --no-progress
```

- `01-future-red` exit 1: the owned future field returned `damaged` (1 failed, 6 passed).
  `01-future-green` exit 0: 7 passed. `01-owner-red` exit 1: B/S was globally refused (1 failed).
- `01-core-final` exit 0: 49 passed (34 native, 15 tooling). `01-deletion-final` exit 0: 19 passed.
- Initial `01-lint` and `01-format` exited 1 (owner-check complexity, a nested lookup and import
  wrapping). `01-types-final`, `01-lint-final`, `01-format-final` and `01-unused-final` exited 0.
- `git diff --check` over this ticket's six paths and `pnpm run lint:commit` on the correction
  message exited 0 (`01-diff`, `commit-message`).
- No aggregate, stand, browser or real model. Status stays `ready-for-agent`.

- 2026-12-29 UTC — The first corrected group aggregate on `65544b0d7c12cc9fa171fe565179a607c8f36a96`
  reached tests, exit 1. Its nineteen Host startup variants all had one stale independent
  [table inventory expectation](../../../tests/integration/host-service.test.ts#L909-L941).
  Appended `studied_marks` in the expected native order; product schema and generation stayed
  unchanged. The roadmap test's stable-section citations were fixed in the parent Task only.
  With `VITEST_MAX_WORKERS=2`, the targeted command below passed (23 tests, 144 filtered, exit 0).
  The first full result and targeted stdout/stderr/exit are retained separately in the Task
  worktree under `.local/task-runs/dsh-learn-roadmap-11/group-1/`.

```bash
pnpm exec vitest run --project node tests/integration/host-service.test.ts tests/tooling/roadmap.test.ts \
  -t 'Host activates private tables or unwinds startup|documents that still change are cited by section'
```

- 2026-12-29 UTC — Focused coverage correction self-check. The coordinator's second aggregate on
  `6fba40ff2bf87b58f59fd3cbb75664dc55469abd` passed all 3,156 executed tests (3 skipped) but
  failed the 100% branch gate (99.97%); stand not reached. Checked that base with the correction
  commit's TS diff applied (Git blob ID `46b54c2ebb04777adc8f51ea1fe9471a05177140`).

| Rule / gap | Owner, evidence and exact focused LCOV result |
| --- | --- |
| D2/T2, COURSE-101: a noncanonical mark address cannot establish ownership. | [Reading slot classifier](../../../packages/learn/src/host/reading/storage/studied-mark-record.ts#L48-L66): the [native versioned alias](../../../tests/integration/storage-generation.test.ts#L608-L627) looks owned in its envelope but is unreadable with no owner. The canonical slot stays absent and the alias untouched. `BRDA:52,3,1,1`. |
| Native write scope, D2/T2: pre-abort dispatches neither preservation nor replacement. | [Mark dispatch guard](../../../packages/learn/src/host/storage/record-writer.ts#L288-L308): the [pre-aborted native replacement](../../../tests/integration/storage-generation.test.ts#L707-L718) returns false, retains the opaque original and leaves the preservation table empty. `BRDA:294,33,0,1`. |
| COURSE-103: strict v3 profile preservation and v1/v2 history remain readable only with their existing proof. | [Preservation transition](../../../packages/learn/src/host/storage/set-aside-record.ts#L65-L101): v1/v2 translations already check the unchanged course forms, and actual v3 must pass `profileOwner`, which validates the exact preserve ID, singleton table/key and profile owner. The v3-to-v4 step need not parse their already-checked bytes again; the final parser and schema stay unchanged. `DA:87,3`, no `BRDA:87` remains. [Historical and ownership cases](../../../tests/integration/learner-record-generation.test.ts#L40-L94), the native profile original case and the generation gate passed. |

```bash
logs=.local/task-runs/dsl-11-g1-review-fixes/coverage
pnpm exec vitest run --project node tests/integration/{storage-generation,learner-record-generation,profile-record-preservation}.test.ts \
  -t 'does not recognize a versioned alias|pre-aborted replacement|reads versioned profile preserves|keeps strict historical forms|preserves the exact profile original' \
  --coverage.enabled --coverage.include 'packages/learn/src/host/{reading/storage/studied-mark-record,storage/record-writer,storage/set-aside-record}.ts' \
  --coverage.reporter=lcov --coverage.reporter=text-summary --coverage.reportsDirectory "$logs/lcov"
pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts
pnpm exec tsc -p tsconfig.json
files=(packages/learn/src/host/storage/set-aside-record.ts tests/integration/storage-generation.test.ts)
pnpm exec eslint --max-warnings 0 "${files[@]}"
pnpm exec prettier --check "${files[@]}"
git diff --check
```

`focused-lcov` exited 1 solely on the unchanged global floors for the partial selection; all five
selected cases passed (80 filtered). The report is `lcov/lcov.info` under `$logs`; `branch-readback`
verified the two hits and the removed branch and exited 0. `generation-gate`: 15 passed, exit 0.
`types`, `lint`, `format` and diff check exited 0. Separate stdout, stderr and exit receipts are under
`$logs`. No aggregate or stand rerun; status remains `ready-for-agent` for the coordinator.

- 2026-12-29 UTC — Coordinator resolved this ticket in Group 1 after the same reviewers
  closed the Reading ownership, future envelope, damaged-scope and duplication findings.
  The coverage correction changes no generation history or legacy schema. The final locked
  aggregate passed on `130661f7d60e5fc71ac637350ef4f046ec2b8de6` with 100% branch coverage.
  See the [group receipt](../map.md#group-1-receipt) for the exact command and prior failed results.
