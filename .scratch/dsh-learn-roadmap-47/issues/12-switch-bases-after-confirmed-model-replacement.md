# 12: Switch bases after confirmed model replacement

**What to build:** Rebuild with the selected model identity without averaging or mixing vectors; keep the earlier usable base until the replacement publication is confirmed.

**Blocked by:** 11.

**Status:** resolved

**Scope:** D2/D3/D6, US-23/26, T2; KB-05/07/08. No new processor setting or supported vendor; use the existing model/basis concept and controlled alternate identity.

**Screen/state IDs and boards:** None. Chat `outdated` with an earlier answering base, final `ready`/`partly-ready`, word fallback when earlier model cannot answer. No boards.

## Inputs

- [Spec model identity and publication](../spec.md#d6-durable-publication-recovery-and-cleanup) 91–99, 135–141, 185–216; [base selection and model identity](../../../docs/contracts/entities/materials.md#knowledgebaserecord) 489–543; [Qdrant collections/replacement](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3407–3428, 3451–3460; [finishing record](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда) 209–211.
- Accepted [09 deciding part](09-publish-a-confirmed-local-portion.md), [10 answering-base read](10-search-meaning-in-the-published-base.md) and [11 reconciliation](11-reconcile-current-index-coverage.md) ranges. This behavior changes their common publisher/index basis, not the approved native request signatures.

## Expected files

- Edit 06's `knowledge-base-records.ts`, 09's `publish-knowledge-base-portion.ts`, 10's `knowledge-base-view.ts` and local `resolve-indexed-hits.ts`, and `tests/integration/knowledge-base-publication.test.ts` for the replacement path. Use 11's supported reconcile boundary where relevant. Estimate: 5 files, about 200–270 lines. No model selection endpoint or extra real-model fixture.

## Acceptance criteria

- [x] A changed model/preparation identity produces a distinct replacement base. The last confirmed usable model/base serves only still-eligible current passages during replacement; if it cannot answer, report word fallback and name why. No query or rank compares different model bases.
- [x] A failed, stopped, incomplete or unknown replacement cannot take over. Finishing the confirmed base is the switch point; terminate the operation and retire only proven superseded owned data, without losing the source or old links. At most an answering base and a replacement are active for the course.
- [x] Under a write interruption verify independently which exact collection/model can answer before and after the acknowledgement, and prove no other course or published lesson/plan/quote is rewritten.

**Smallest check:** controlled two-model identities and deciding outcomes through the existing temporary-store publisher/search fixture. Test Learn selection and exact published basis, not comparative vendor embedding speed or quality.

## Comments

- 2026-12-30 — G11 implementation self-check, based on `bd066151137fb831eeb93981164350f5ab411fd8`.
  The existing native integration is `knowledge-base-native-command.test.ts`; the originally
  planned `knowledge-base-publication.test.ts` does not exist on this base. No public tool request,
  Host entry, environment, package, client, or vendor change. This does not resolve the ticket.

| Rule | Owner and smallest evidence |
| --- | --- |
| AC 24 / D2 91–99 / KB-05/07 / `SearchModel` 534–543: exact model/preparation identity, separate collection and no reuse or comparison across the two | [Admission](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) allocates only a distinct, new numbered slot and keeps same-base reconciliation separate. [Native start](../../../tests/integration/knowledge-base-start.test.ts), `starts a new model base and resumes only that target after a stop`: exact stored and requested aliases, own slot 2, same-target operation ID on resume, and distinct competing intent denied without touching history or consuming a third ordinal. [Answering-base tests](../../../tests/host/materials/answering-base-search.test.ts), `prepares coverage only with the earlier exact model while the replacement is %s`: only the exact old collection answers before publication; only the new one can answer afterward. |
| AC 24 / D3 and D4 135–141 / §515–517 / US-23: earlier usable answer only on current eligible results; words with a reason otherwise | [View](../../../packages/learn/src/host/materials/model/knowledge-base-view.ts) selects one answered identity; existing indexed lookup checks current result pins before native ranking. The `%s` tests above exercise running/stopped/failed replacement, distinct qualifications and stale result pins. [Native fixture](../../../tests/integration/knowledge-base-native-command.test.ts) checks literal old-model words reason with only the new alias qualified and the new exact collection following confirmation. Existing `meaning search after publication` still checks actual grouped rank and word results. |
| AC 25/26 / D6 185–202 and 203–216 / §209–211 / tickets 09–11: one deciding base acknowledgement after the part, no take-over by stopped, incomplete, failed or unknown work, technical mark does not undo the switch | [Acknowledged join and write fence](../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts) preserve prior known search history only during its unsettled exact write. The original publisher still orders part → base → technical `done`. Native cases `answer with the old model after an unknown deciding acknowledgement`, `keep the answering model when the unknown deciding acknowledgement had no effect` and `answer with the new model after an unknown terminal mark` separate visible bytes, acknowledged choice and authoritative reopen. Existing operations tests keep the late stop, exact portion and technical-mark neighbors. |
| AC 25/26 / D6 / §3407–3428, 3451–3460 / KB-07: retire only proved superseded course/base/store data, no blind DELETE or stamp | [Native retirement](../../../packages/learn/src/host/materials/tools/native-base-retirement.ts) accepts the bounded exact point identities and the unfiltered exact count before one acknowledged `attempted` mark and DELETE. Separate same-lease `exists: false` alone confirms absence. Native cases `retire only the superseded model after switching`, `refuse superseded cleanup when an unowned point remains`, `refuse superseded cleanup after an unknown retirement mark` and `do not repeat a superseded DELETE after reopen` check the exact command, bounds of ownership and absence of unauthorized effects. [Generation tests](../../../tests/tooling/storage-generation.test.ts) cover the append-only generation 17 receipt without changes to 1–16. |
| AC 25/26 / D6 / KB-08 / US-26: preserve history, results and versioned links; no effect on another course or foreign points | Native model replacement checks stored courses, plans, compositions, lesson contents/quotes and material version/results before and after the switch, plus the old operation record. Only the exact old collection is exposed for retirement. [Course deletion](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts) inherits only approved absence and keeps attempted/unproved receipts pending. [Recovery tests](../../../tests/integration/course-deletion-recovery.test.ts), `does not issue a course DELETE for a superseded %s receipt` and `keeps a confirmed course hidden until its exact answering and replacement collections are independently absent`, distinguish exact absence (also after losing the old row removal acknowledgement), unproved absence, attempted effects and unchanged peer course/index rows. |

The optional G11 receipt follows the pinned Task decision. Retired base rows remain as dormant
history with the original model and pins. A possible native effect with a lost store lease stays
pending; neither reopening nor the original listener address supplies a new authorization. The
native collection checks and delete are not atomic against external administration. T4, stand,
live Host and aggregate checks are outside this ticket handoff.

Focused receipts are in the isolated ticket worktree under `.local/task-runs/dsh-learn-roadmap-47/`.
Each directory contains `context` (exact command, base/head and input diff or final tree), separate
`stdout` and `stderr`, and `exit`. Earlier failures are retained separately, not counted as passes.

- `12-materials-final-1`: four relevant Materials test files, 168 passed, exit 0. The later added
  cases and changed inputs were checked by `12-materials-final-2` (9 passed) and
  `12-native-retirement-close` (10 passed), both exit 0.
- `12-storage-final-2`: 126 passed for generation tooling and course-deletion inventory/recovery.
  `12-storage-safety-final`: four affected inherited retirement cases passed after the exact
  successor check; `12-existing-native-deletion`: two existing native cases passed. All exit 0.
- The earlier broader storage run (`12-storage-final-1`) also passed its deletion-decision, draft
  publication and generation integration files. Its separate fixture failures were fixed and
  rerun in `12-storage-recheck` and `12-storage-final-2`. `12-transcript-fence` (3 passed, exit 0)
  checks the affected existing generation-fence fixture. The `12-shape-final-input` RED captured
  the newly authorized schema digest; the tooling pass checks the resulting generation 17 only.
- `12-lint-close`, `12-format-close`, `12-type-close`, `12-type-coverage-close` and `12-build-close`:
  scoped ESLint/Prettier, Host TypeScript, coverage floor and package build all exited 0.
  Actual Host type coverage was 99.83% at the unchanged 99.74% floor.

### G11 correction self-check — 2026-12-30

Correction parent: `2e624dbed76393dd7303f911e64f7acc0497d2eb`. This entry does not resolve the ticket.

| Rule or review finding | Owner and smallest evidence |
| --- | --- |
| Standards 1 / D6 / KB-07: no repeat DELETE for the addressed `attempted` or `absent` slot after a reopen. No other course, arbitrary Bash, credential persistence, or store sweep. | [Native retirement](../../../packages/learn/src/host/materials/tools/native-base-retirement.ts) recognizes the exact managed collection slot even without an armed work item. The strict stored receipt is denial-only and grants neither a listener match nor absence. [Native command cases](../../../tests/integration/knowledge-base-native-command.test.ts) `do not repeat a superseded DELETE after reopen` and `retire only the superseded model after switching` check the original direct request before and after new qualification, pass through the peer's and unrelated addresses, and refuse a replay of an already-absent target. |
| Standards 2 / D6 / Task 60: abort after inherited absence ACK stops file/record removal without discarding the committed proof. | [Deletion cleanup](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts) rechecks the active signal before effects. The [temporary native deletion case](../../../tests/integration/course-deletion-recovery.test.ts) `cancelled during adoption` aborts after the real deciding-row put: proof, original file bytes, metadata and base row remain; a fresh opening removes them with their retained proof. |
| Spec / AC24, AC26 / D2, D3 / KB-05, KB-07 / US-23 / 09–11: exact earlier model, current saved result, one collection per query and no cross-model comparison. | [Native qualification](../../../packages/learn/src/host/materials/tools/native-local-search.ts) uses the same isolated probe recipe for the exact already-answering supported preparation, separately from the build's captured pair. [Materials composition](../../../packages/learn/src/host/materials/index.ts) binds its course, answering slot, live turn, workspace and source authority; the original query adapter still verifies points, batch counts, exact grouped query and saved citation. `qualify and query the exact prior model during a replacement` uses real native observations for `/1` and a test-only alternate selected alias; deciding ACK-loss cases repeat the exact old and correct recovered paths. The unsupported synthetic `/0` stays word-only without a probe. No new public request, model setting, vendor or preparation recipe. |
| Spec / AC25 / D6 / §209–211: independently prove the completing successor rather than inheriting absence from its pointer. | [Strict build records](../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts) reuse the operation/parts join for the owned successor and original deciding operation. [Deletion cases](../../../tests/integration/course-deletion-recovery.test.ts) keep missing, malformed, foreign, incomplete and wrong-successor evidence pending without offering another DELETE. A valid persisted successor supplies absence; already-adopted G9 proof survives losing the old row removal ACK. |
| Spec / AC25 / D6 / §209–211: a confirmed replacement decides publication before technical `done`; ordinary recovery settles only its exact existing operation. | [Recovery](../../../packages/learn/src/host/materials/service/stop-knowledge-base.ts) keeps synthetic `done` separate from stopping a genuinely interrupted executor. Native terminal scenarios prove raw `running` for no effect and raw `done` for an applied unknown ACK, and after reopen require `done` with the original outcome and no stop/closure. Existing first-build/reconciliation tests still pass. |
| Spec / KB-07 / §3456: when A1 → B2 → A3 returns to A's alias, retire A1 only after exact B2 supersession, without mistaking A3 for A1. | [Native retirement](../../../packages/learn/src/host/materials/tools/native-base-retirement.ts) separates the exact earlier completed successor from the current answering lease. `retire an original model slot after returning to its alias` verifies A3's separate publication, A1's owned points and exact DELETE, and the persisted B2 slot/operation identity. |
| Spec / AC26 / US-26 / KB-08: a switch and both deciding-ACK interruptions leave other courses and published history unchanged. | The [native replacement fixture](../../../tests/integration/knowledge-base-native-command.test.ts) reuses the established published course fixture, gives its real plan and lesson the exact versioned source reference, reads the actual Markdown quote and citation through the existing published-step API, and compares nonempty original rows on switch and reopen. Independent exact old/new native queries use the saved passage and literal preparation text. |
| T2 / generation and release boundaries: same temporary native/tool route, immutable generation 1–16 and unchanged approved 17 receipt shape; no T4, stand, gate changes or aggregate claim. | The selected [generation tests](../../../tests/tooling/storage-generation.test.ts) pass on the unchanged record schemas; lint, format, type checking and build use the existing commands. [Onboarding guidance](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#search-the-answering-base) reuses the original readiness sequence and forbids starting a service for the historical probe. |

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/group-11/review-fixes/` in the correction
worktree. Each command receipt records the exact command, input patch and parent in `context`,
with separate `stdout`, `stderr` and `exit`. The install was frozen and offline, exit 0.

- `01-delete-red`, `02-cancel-red`, `03-historic-red`, `04-successor-red`, `05-terminal-red` and
  `06-alias-red`: exit 1. Named failures respectively showed actual native dispatch after reopen,
  premature file loss, no prior-model native probe, cleanup granted for missing/incomplete
  successor facts, raw `running` after terminal no-effect recovery, and only B2 offered after the
  third slot. `04-successor-red` also exposed invalid fixture setup for malformed/foreign rows;
  those now exercise changes after a real approval. The corresponding green receipts exited 0.
- `publication-fourth`: three native published-history/switch cases passed, exit 0. The preceding
  `07-publication-first`, `07-publication-second` and `publication-third` fixture failures are
  retained separately. Final `native-final`: 214 passed across seven files, exit 0;
  `storage-boundaries`: 118 passed across three files (including generation tooling), exit 0.
- `lint-final`, `unused-checked`, `markdown-checked`, `format-checked`, `type-final` and `build-final`:
  exit 0. Unchanged Host and Client type coverage floors passed at 99.83% and 100.00% respectively.
  `build-final` preceded a test-only edit; the package build inputs did not change.
- `coverage-focused`: all 188 tests passed in the two selected files; this run **failed** the
  unchanged global coverage floors (exit 1): statements 41.73%, branches 30.96%, functions 44.60%,
  lines 44.91%. It is a selected diagnostic run, not the coordinator's aggregate coverage gate.

### G11 targeted Spec correction — 2026-12-30

Correction parent: `61c7caa0aad2334143cb5546f614a34fc90f575c`. Ticket status remains unchanged.

| Rule or review finding | Owner and smallest evidence |
| --- | --- |
| KB-07 / D6 / AC25: unproved A1 must not starve independently provable B2 after A1 → B2 → A3. | [Native retirement](../../../packages/learn/src/host/materials/tools/native-base-retirement.ts) remembers one deferred ordinal per Session and checks one candidate per explicit search, continuing past the deferred slot in the same or next turn. It may retry earlier candidates on a later turn, but writes no receipt or absence for a failed proof. The separate positive proof path is unchanged. |
| Native owner and absence fences: a missing collection, contradictory exact count or unavailable saved pin authorizes no deletion. | Three [native rotation cases](../../../tests/integration/knowledge-base-native-command.test.ts) publish all three slots through actual native handoffs. A1 is compared byte-for-byte, its exact stale DELETE is refused, B2 uses its actual owned points and exact count before one attempted DELETE and independent absence, and A3's row is unchanged. Retained neighbors cover attempted/absent replay, a foreign point and unknown receipt ACK. |

`08-retirement-rotation-red`: all three new cases failed at the missing or wrong B2 handoff,
exit 1. `08-retirement-green-final`: 8 passed, 82 outside the selection, exit 0. `08-lint-final`,
`08-format-final`, `08-type-final` (Host 99.83%, Client 100.00%) and `08-build-final`: exit 0.
The initial lint failure is retained in `08-retirement-lint`. Exact commands, input patches,
stdout, stderr and exits are under the same private `group-11/review-fixes` receipt directory.
Unchanged checks and the aggregate were not repeated.

### G11 integrated coverage correction — 2026-12-30

Correction parent: `0368b17a9f0ada7e099114cabf91f89c6b77bb48`. Ticket status remains unchanged.
The coordinator's aggregate on that parent ran 3,646 tests successfully (3 skipped) but failed the
unchanged branch gate at 13,662/13,713. The 51 exact original LCOV dispositions and amended receipts
are in private `group-11/review-fixes/09-branch-disposition.md` and `09-coverage-final/`.

| Rule group | Boundary and verification |
| --- | --- |
| D6 / KB-07: custody and liveness are required at every native retirement step | Existing [retirement owner](../../../packages/learn/src/host/materials/tools/native-base-retirement.ts) and [typed protocol witnesses](../../../tests/host/materials/answering-base-search.test.ts) exercise pinned-source loss, duplicate points, multiple windows, changed answering ordinal, competing captures and queue revocation. Native readback refuses a still-present slot. The acknowledged dispatch and positive count imply the readback receipt and witness respectively; assertions keep those invariants fail closed. |
| D6 / AC25: accept only the complete exact successor; no cleanup after an ownership change | [Native storage cases](../../../tests/integration/knowledge-base-operations.test.ts) reject missing, unfinished, equal-model or mismatched successors, stale marks and stopped/same-slot recovery outcomes. [Deletion recovery](../../../tests/integration/course-deletion-recovery.test.ts) tests approval-file metadata change during the actual absence ACK, separate from signal cancellation. [Cleanup](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts) still verifies before and after the ACK; a contradictory reread of the approved checksum now refuses the whole cleanup proof instead of offering a fresh target. |
| D2, D3 / AC24: exact qualification identity, workspace, lease and bounded fallback | [Native search](../../../tests/integration/knowledge-base-native-command.test.ts) covers resumed prior probes, workspace loss, expiry and a native retirement supplement that cannot fit beside the whole canonical word hit. [Materials composition](../../../packages/learn/src/host/materials/index.ts) uses one bounded append and fallback for both supplements; retirement release still follows a fitting frame. [Start](../../../tests/integration/knowledge-base-start.test.ts) refuses a different exact identity when an existing operation is running. |

`09-coverage-final`: 25 files, 811 passed, exit 0. V8 with `--coverage.include` for the eight
affected owners: branches 1,480/1,480 (100%), statements 99.31%, functions 97.07%, lines 99.43%;
zero unexecuted `BRDA` entries. Other denominators differ from the package-wide run because this
was a focused selection. `09-lint-checked`, `09-format-checked`, `09-types-final`, `09-build-final`
and `09-commit-message` retain the selected tool results. The aggregate, vendor and stand were
not rerun. No threshold, timeout or record shape changed.
Only the fixture clock's lint-only declaration placement changed after the selected report;
`09-start-lint-only-rerun` verifies that exact final new test separately.

### G11 resolution

- The native route answers from the confirmed collection and matches its exact supported preparation
  identity before ranking current eligible passages. The replacement cannot answer before its
  deciding acknowledgement. If the earlier exact pair cannot answer, the result tells why it fell
  back to words. No model selection or vendor was added.
- An unknown deciding effect does not authorize retirement; recovery preserves the exact published
  pointer and settles a missing technical completion mark only from that evidence. Superseded
  collections are retired only after their separate owned proof. An unproved A1 does not block a
  separately provable B2. Retained attempts never grant a second DELETE after reopening.
- Both independent review axes and targeted rechecks are closed. Native interrupted-publication
  tests retain the nonempty published plan, lesson, quote, versioned reference and other course.
  The [full locked group gate](../map.md#group-11-check-receipts) passed at `70800ea4`: 3,678 tests
  passed, 3 skipped, 13,699/13,699 branches, and 174 offline stand tests passed. No live vendor,
  activation, G12, T4 or Astra check was performed for this ticket.
