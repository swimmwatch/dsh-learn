# 12: Switch bases after confirmed model replacement

**What to build:** Rebuild with the selected model identity without averaging or mixing vectors; keep the earlier usable base until the replacement publication is confirmed.

**Blocked by:** 11.

**Status:** ready-for-agent

**Scope:** D2/D3/D6, US-23/26, T2; KB-05/07/08. No new processor setting or supported vendor; use the existing model/basis concept and controlled alternate identity.

**Screen/state IDs and boards:** None. Chat `outdated` with an earlier answering base, final `ready`/`partly-ready`, word fallback when earlier model cannot answer. No boards.

## Inputs

- [Spec model identity and publication](../spec.md#d6-durable-publication-recovery-and-cleanup) 91–99, 135–141, 185–216; [base selection and model identity](../../../docs/contracts/entities/materials.md#knowledgebaserecord) 489–543; [Qdrant collections/replacement](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3407–3428, 3451–3460; [finishing record](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда) 209–211.
- Accepted [09 deciding part](09-publish-a-confirmed-local-portion.md), [10 answering-base read](10-search-meaning-in-the-published-base.md) and [11 reconciliation](11-reconcile-current-index-coverage.md) ranges. This behavior changes their common publisher/index basis, not the approved native request signatures.

## Expected files

- Edit 06's `knowledge-base-records.ts`, 09's `publish-knowledge-base-portion.ts`, 10's `knowledge-base-view.ts` and local `resolve-indexed-hits.ts`, and `tests/integration/knowledge-base-publication.test.ts` for the replacement path. Use 11's supported reconcile boundary where relevant. Estimate: 5 files, about 200–270 lines. No model selection endpoint or extra real-model fixture.

## Acceptance criteria

- [ ] A changed model/preparation identity produces a distinct replacement base. The last confirmed usable model/base serves only still-eligible current passages during replacement; if it cannot answer, report word fallback and name why. No query or rank compares different model bases.
- [ ] A failed, stopped, incomplete or unknown replacement cannot take over. Finishing the confirmed base is the switch point; terminate the operation and retire only proven superseded owned data, without losing the source or old links. At most an answering base and a replacement are active for the course.
- [ ] Under a write interruption verify independently which exact collection/model can answer before and after the acknowledgement, and prove no other course or published lesson/plan/quote is rewritten.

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
