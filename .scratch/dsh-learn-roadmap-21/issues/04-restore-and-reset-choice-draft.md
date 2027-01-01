# 04: Restore and reset a choice draft

**What to build:** The learner can reopen the same exercise with the saved choice and order, or start over without changing past results. The native read returns only the options for that shown variant and never reveals the key or substitutes an answer from an older version.

**Blocked by:** 03, DSL-12.

**Status:** resolved

## Inputs and boards

- The B/C contracts are defined in the spec; the grader is not called by draft saving. Apply the [per-file DSL-47 rule](../map.md#gated-groups) where this ticket overlaps.
- [Spec D](../spec.md#L58-L63), [DSL-12's ownership](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L29-L41), [`saveDraft`](../../../docs/contracts/exercises.md#L20-L54), [`resetDraft`](../../../docs/contracts/exercises.md#L105-L151), [autosave](../../../docs/contracts/conventions.md#L468-L484), [record upgrades](../../../docs/contracts/entities/persistence.md#L135-L142) and [learning write order](../../../docs/contracts/entities/persistence.md#L186-L195).
- S5/S6 read and `selection-retained` receive data from this ticket. [Exact references](../map.md#design-evidence) include retained `6355b972-e08b-8059-8008-f1051e8aa63b` / `6355b972-e08b-8059-8008-f1051e8ac08f` and C-16. No visual or UI routing work here; missing desktop loading images belong to 07.

## Expected file writes after the gate

- Recheck and extend the DSL-12 `getStep`/choice content and draft owners. Known reconciliation paths: `packages/learn/src/host/reading/service/step.ts`, `packages/learn/src/host/reading/storage/step-content-record.ts`, the confirmed owner of `saveDraft`/`resetDraft`, and `packages/learn/src/host/{rpc.ts,types.ts}` only for required native registration/shape. No parallel draft store.
- Use one coordinated strict record inventory in existing storage. Confirm `packages/learn/src/host/storage/{native-domain.ts,record-formats.ts,generation-history.ts}` against both prerequisite results before edits there. Cover choice payload extensions and the Task's variant/submission/closed records with the confirmed version and generation rules; 05 consumes this inventory and owns the submission lifecycle. Names and generation of prerequisite-owned files are not fixed here.
- Use the native RPC seam in `tests/integration/library/native-rpc.test.ts` and the existing storage integration/tooling seam for the affected generation/record changes. Retain the current owner rather than creating duplicate scaffolding or altering shared Russian fixture/panel files. Pin the exact affected files to the resulting base before opening 04.

## Acceptance criteria

- [x] `getStep` reads the permitted version and returns the shown variant, public fields and order without key, notes or comments before a result. For shuffle/subset, first read creates the variant; fixed full lists use no variant record. With a draft, its variant wins.
- [x] The existing save path accepts and restores choice IDs including empty choice across reload/restart without spending an attempt. An unconfirmed save is not reported as saved, a stale revision cannot overwrite a newer draft, and a previous-version answer is not prefilled in the new form. Use the existing DSL-12 timing and conflict contract.
- [x] «Начать сначала» uses the read revision, resets only the form and keeps attempts and points. Where a variant is due, variant precedes the draft; interruption preserves the prior draft/order (or gives the new empty form without a draft), and repeating the revision returns the confirmed form rather than drawing again.
- [x] Choice record extensions follow the strict native generation/version fence without breaking the existing text kind or rewriting unreadable data. Distinguish unreadable draft/content and newer course as specified, and preserve native reset/diagnostic error behavior.

## Evidence

On the existing temporary-store and native RPC seams, witness public projection/order, confirmed read/save and reopen, stale two-window revision, repeated reset and interruption between its writes, unreadable records and newer format. Use the existing native generation witness only for changed inventory/shape. Panel evidence for in-memory input and recovery presentation stays with 06.

## Comments

### G2 implementation evidence

| Rule | Owner on failure | Focused witness |
| --- | --- | --- |
| Spec D / CHOICE-10/11/15/16: fixed authored order or issued order; projection excludes key and comments | `reading/storage/step-snapshot.ts`, `reading/storage/choice-variants.ts`, `reading/model/choice-exercise.ts` | [Native RPC](../../../tests/integration/library/native-rpc.test.ts) checks literal fixed order, shown IDs, stable order and no private fields. |
| Spec D / `getStep`: current or proved published edition; old answer separate, presentation edits retain the semantic edition | `reading/storage/step-snapshot.ts`, `reading/storage/step-edition.ts` | [Step snapshot](../../../tests/host/reading/step-snapshot.test.ts) covers both text and choice, invisible unpublished edition and earlier version without a current draft. |
| DSL-12 / `saveDraft`: whole choice including empty, unchanged repeat, stale revision, confirmed ACK | `reading/service/save-draft.ts`, `reading/storage/draft-write.ts`, `rpc.ts`, `types.ts` | [Native RPC](../../../tests/integration/library/native-rpc.test.ts), [save service](../../../tests/host/reading/save-draft.test.ts) and [SQLite reopen](../../../tests/integration/storage-generation.test.ts). |
| Reset and ADR 0001: existing guard, repeat, variant first and preserve prior draft on failed second write; no provisional ACK | `reading/service/save-draft.ts`, `reading/storage/choice-variants.ts`, `reading/storage/choice-submission-records.ts`, `storage/record-writer.ts`, `rpc.ts` | [Native RPC](../../../tests/integration/library/native-rpc.test.ts) covers refusal with active ID, lost ACK, retry, repeat and retained prior order after interruption; no separate injected no-draft second-write failure. |
| Strict generation and record preservation, including unreadable and newer data; no change to text, progress or attempts | `reading/storage` classifiers and inventory, `storage` domain, record formats, history and preservation | [Strict inventory](../../../tests/tooling/storage-generation.test.ts), [native storage](../../../tests/integration/storage-generation.test.ts), [snapshot](../../../tests/host/reading/step-snapshot.test.ts) and existing deletion regressions. |

- Implementation `41db8f5642dd64948c4a394abc8ae6618f075163`, task base `9df016f8f34745922c0fa5124989ee30ea5fe212`, main `8203b0bd9b9ee65e6e4b90066a23de04f0e34d87`. Generation 20 → 21, `step_contents` v3, `exercise_checks` and `drafts` v2, and the variant, submission and closed tables v1. No submission method, grade or recovery lifecycle.
- The pinned native/Host/tooling check ran 14 exact files, 407 passed in 4.34 seconds, exit 0. Exact command and checked results: `.local/task-runs/dsh-learn-roadmap-21/g2/04/head-native.{meta,stdout,stderr}`. The same head passed build, both type checks and coverage floors for types, and Markdown lint. Initial red and intermediate failures, scoped ESLint/format, Knip and commit evidence are retained separately in that directory. Ownership and all 36 paths are in `ownership.md` and `changes.txt` there.

### G2 first review and gate

- **Spec, major; also found by Standards:** a strictly decoded but semantically damaged draft read as `failed` then used its stored revision for save/reset. It could conflict with the fresh form or be replaced without confirmed preservation. Share the classification and retain the original value before acknowledged replacement.
- **Standards, major:** a malformed future condition-variant envelope on a canonical key could be admitted to deletion as an ordinary damaged record. Preserve future rows under the same ownership fence as draft/check records.
- **Spec, evidence gaps:** distinguish interruption before the first draft from interruption with a retained draft, and show unchanged version-20 legacy text/check/draft records after the native move to generation 21. **Spec, minor boundary:** G2 preserves result rows; projecting count/effective/`lastSubmission` with an existing formal result belongs to 05, not a second result mechanism in 04.
- First packed activation passed on `1f0c2917728d23d2b0d43d57c4973eb754efa810`, base `ebd2721644829b395023e1e80d2d972f12a66f0f`. The precheck before the ordinary main update refused before launching; the one actual start, status and stop on reserved 43180 exited 0. The archive was `dsh-learn-b0471a47ef93.tgz`; readiness reported HTTP 401. The independent unauthenticated status-only probe observed the same 401 but exited 1 by its non-2xx criterion. Post-stop status exited 0, with no listener. Retained sanitized `.local/task-runs/dsh-learn-roadmap-21/g2/activation/`; no model, fixture, browser or T5.
- First bounded, locked full check on the same head: exit 1. Types, lint, formatting and build passed; suite had 3,695 passed, 362 failed, 3 skipped. Repeated mounted failures trace to the shared test harness's exact generated-method list, and the archive check independently rejects the missing expected `resetDraft`. Native Host fixtures still use the old table list and use v3 content as a future format. Keep those contract expectations exact and the old failure evidence; offline stand helpers were not reached. Exact command and logs: `.local/task-runs/dsh-learn-roadmap-21/g2/aggregate-first.{meta,stdout,stderr,exit}`.

### G2 corrections at `c582ae53`

- Share semantic draft classification across native read/save/reset. Confirm archival of the exact old slot before replacing a failed draft, including a decoded choice that cannot match its published form. Native RPC witnesses valid save at revision 0, reset at revision 17, refused preservation, and preservation before replacement.
- Protect malformed future condition-variant records from deletion even on a canonical key. Native inventory tests check refusal and intact raw content. Other added witnesses cover second-write interruption before the first draft (latest confirmed condition remains readable, existing graded row unchanged) and a native generation 20 → 21 opening with byte-equivalent legacy text, check and draft rows.
- Kept exact generated Remote and packed API assertions and native inventory lists, and advanced only explicit future-record fixtures to v4. No panel production code, shared course fixture, thresholds or skipped checks changed. No entry, manifest or storage inventory registration changed since activation.
- On `c582ae53310ce9567b3ea75f6e750b84d1edbd0f`, `head-focused` built successfully and passed 168 Node cases in eight files and eight mounted Client cases in one file, exit 0. `head-static` passed both type coverage floors (99.84% and 100%) and scoped lint/format/whitespace checks, exit 0. The expected red defects and intermediate failed runs remain separate under `.local/task-runs/dsh-learn-roadmap-21/g2/corrections/` with exact commands and exits.
- The same Standards and Spec reviewers rechecked the delta from `1f0c2917` to `c582ae53`, without repeating the full review or running tests. Both closed their major findings and the missing interruption and legacy witnesses were confirmed. No new entry activation is needed for the correction. The nonblocking result projection is still 05's responsibility; its successful reset response must preserve the counted result and last submission, not just the stored rows.

### G2 corrected aggregate: branch coverage still open

- On `b3ced9af46b3a35d16a4291d58ebcb28ae666a86`, main `ebd2721644829b395023e1e80d2d972f12a66f0f`, the locked full check passed the build and all 4,058 Node/Client tests in 171 files (three skipped). It exited 1 solely at the unchanged branch floor: 15,556/15,734 (98.86% vs 100%). Offline stand helpers were not reached. Exact receipt: `.local/task-runs/dsh-learn-roadmap-21/g2/aggregate-corrected.{meta,stdout,stderr,exit}`.
- The saved LCOV and `coverage-misses.tsv` identify 177 misses in touched source files and one in the last-place preservation caller. Cover distinct owned behavior or remove redundant branches without weakening validation or the gate; prove the cause of the last-place miss before editing an unchanged caller. Ticket 04 remains unresolved.

### G2 coverage correction at `a59a3ea0`

- Share native draft admission, retain private key, edition and variant checks at the owning boundary, and keep reset/cancellation and preservation rules. The last-place caller is unchanged; the shared preservation code again consults its existing callback for an owned unreadable row while still refusing all newer data.
- Added distinct native witnesses for scope and answer refusals, condition custody and order, unknown acknowledgement, historic answer and active reset guard. The focused run on `a59a3ea0f54336932aa8c4f83eff649b026c4707` passed 188 cases and covered all 207 measured branches across the six selected source files (exit 0). The portable diagnostic without the installed-host path passed 187 cases (one skip) but exited 1 on its deliberately partial broader coverage scope. Its estimated residual of zero against the previous LCOV misses is a diagnostic only, not a gate pass. Exact commands and results are in `.local/task-runs/dsh-learn-roadmap-21/g2/coverage-corrections/`.
- The same reviewers confirmed the coverage correction leaves all major findings closed; no new critical or major findings. Standards noted that the existing pure preservation callback can calculate a time before a newer record is refused; no replacement is then allowed. Spec noted that the ordinary fixed choice still traverses the generated Remote, while the extended cases with a non-null variant use Host/SQLite. Neither limitation is a product or G3 result-projection pass. No repeat full review or entry activation.
- Resolved after the [locked group aggregate](../../dsh-learn-roadmap/issues/21-choice-exercises.md#g2-confirmed) on `a9cdc4ee4679d9cf6a8666a12e5eb35b88bdeb6f`, exit 0. No subsequent source, test or check configuration changes in the receipt commit.
