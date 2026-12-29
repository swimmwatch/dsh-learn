# 06: Admit one durable local build

**What to build:** Start or explicitly continue the shown local build once, get a durable `running` operation, and know whether a repeated or interrupted start already took effect.

**Blocked by:** 05.

**Status:** ready-for-agent

**Scope:** D4–D6, US-01/05/06/21, T2; `learn_work_start:knowledge-base`. The accepted start binds actual eligible fragments and records; no worker executes them in this ticket. 14 consumes the same admission for the initial draft flow without a second learner request.

**Screen/state IDs and boards:** None. Chat/API no operation, `running`, replay, stale preview and refused start. No panel or boards.

## Inputs

- [Spec admission/publication](../spec.md#d5-operation-interface-and-stopresume) 129–134, 162–172, 183–194; [start contract](../../../docs/contracts/creation-materials.md#learn_work_startknowledge-base) 2167–2204; [operation record and start history](../../../docs/contracts/entities/changes.md#operationrecord) 254–329, 344–368; [part/base records](../../../docs/contracts/entities/materials.md#processingpartrecord) 252–302, 485–529; [deciding order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда) 204–211.
- [Native inventory](../../../packages/learn/src/host/storage/native-domain.ts#L22-L47) 22–47; [generation history](../../../packages/learn/src/host/storage/generation-history.ts#L1-L5) 1–5, 88–123; [native row keys](../../../packages/learn/src/host/storage/record-formats.ts#L58-L85) 58–85; [observed writes](../../../packages/learn/src/host/storage/record-writer.ts#L13-L64) 13–64, 97–111; [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes) 184–188. [Generation gate](../../../tests/tooling/storage-generation.test.ts#L213-L225) 213–225; [native proving pattern](../../../tests/integration/course-draft-publication.test.ts#L154-L259) 154–259.
- [05 preview](05-preview-a-local-build.md) and [04 eligible snapshot](04-search-eligible-read-material-by-words.md); re-read their accepted symbol ranges. `operations`, `processing_parts`, `knowledge_bases` are not live tables at the planning base.

## Expected files

- Behavior owners, planned new: `packages/learn/src/host/materials/storage/knowledge-base-records.ts` (strict schemas, scoped record binding) and `packages/learn/src/host/materials/service/start-knowledge-base.ts` (admission/replay). Extend 05's request and preview owners; add the small start branch in the [native registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts) through 05's ready composition. Add native admission cases in 05's planned `tests/integration/knowledge-base-preview.test.ts` or a sibling `knowledge-base-start.test.ts`, not both.
- The mandatory joint inventory edit for this one publication is [native-domain](../../../packages/learn/src/host/storage/native-domain.ts), [record-formats](../../../packages/learn/src/host/storage/record-formats.ts), [generation-history](../../../packages/learn/src/host/storage/generation-history.ts) and [record-writer](../../../packages/learn/src/host/storage/record-writer.ts). Reuse acknowledgement and unknown-write fences; register only records used by the start and its recovery. The coordinator verifies the deletion/ownership inventory does not assume the previous table set; any corresponding classifier integration needed to preserve existing deletion belongs to the same acknowledged inventory change, with deferred derived-index cleanup in 13.
- Estimate: about 280–320 behavior/test lines in the record and start owners, existing preview/request and test plus acknowledgement fence. Native dispatch, table/key registration and the inventory entry are small mechanical wiring. This is one vertical publication: do not land a schema-only generation, speculative other operation kinds, or separate migrations for the three records.

## Acceptance criteria

- [ ] Through native `learn_work_start:knowledge-base`, valid addressed local preview admits only the approved scope and one live build; returns `applied` with `confirmationId: null`, with no new learner consent or active process from the plugin.
- [ ] After a confirming `operations` acknowledgement, the existing operation is returned as `already-applied` on repeat, concurrent start or lost reply/reopen as contracted. Another chat may request a new current preview for an explicit resume; it cannot start the original chat's preview or bypass access. Preserve confirmed prior portions.
- [ ] Exact stale/foreign preview, failed precondition, unavailable pair and unknown-write outcomes are observable. Serialize admissions in the existing course write queue. A dependent pending write or unknown deciding result is not success, a second build or permission to clean up.
- [ ] Store actual operation, base identity/source counts, planned `search-data` part range and durable start history under strict scoped contracts. Use the existing generation inventory, preserve older/unreadable/foreign rows, and do not invent paid/cloud fields or migrate DSL-48 proof data.

**Smallest check:** extend the native temporary-store workflow once for preview/start/duplicate/reopen and independent write refusal; run existing generation and ownership gates affected by the new records. Use synthetic data and controlled commands, not a loaded model.

## Comments

- 2026-12-29 — Ticket self-check against published Task `8d838f34932daef0e3bd862bb88c5f9b27d38c77`.
  Status unchanged for review. The admitted material and model pins come from the G3/G4 owners;
  this slice does not add a producer, a second consent check, installation, or local execution.

| Rule | Owner and smallest focused evidence |
| --- | --- |
| AC 1 / D4–D5 / US-01/05/06 / start contract: closed `kind`, course and preview only; exact approved current local scope, `applied` with `confirmationId: null`, no event, approval, launch or course-number change | [Request and native frame](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) and [registry](../../../packages/learn/src/host/library/tools/register-course-tools.ts). [Start fixture](../../../tests/integration/knowledge-base-start.test.ts) `refuses a preview with unmet local conditions without writing` checks closed input, undiscovered caller and independent failed checks; `admits one verified numbered build ...` checks the native reply and all three committed record kinds, with unchanged confirmation and change tables. Ticket 14 still owns the draft trigger; no automatic start or second request is introduced here. |
| AC 2 / D5 / US-21 / OperationRequest: one live operation; scoped replay before reading changed material or requiring an observation; durable history survives an opening; other chat can use its own current preview | [Admission](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) and [retention](../../../packages/learn/src/host/materials/service/preview-knowledge-base.ts). `admits one verified numbered build ...` checks simultaneous native starts, the foreign ID, second chat's own display, and same-Session-ID replay after an actual native store reopen. `continues exact remaining numbered work ...` seeds a confirmed portion and stopped authority, then checks one appended start, stable numbered slots, preserved portion and exact remaining count. Stop and startup transition are 08; this ticket only replays the acknowledged state. |
| AC 3 / D5–D6 / T2 / observed-write and Native write scopes: match the live conversation, expiry and exact current G3 basis; recheck independent readiness; queue admission; no success or cleanup from unknown prerequisites/decider | [Admission](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) shares G3's [in-scope reader and placement guard](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) and the existing [observed writer](../../../packages/learn/src/host/storage/record-writer.ts). `refuses unmatched, expired, changed and no-longer-observed previews` checks literal preview and pair refusals. `does not replay unknown ... writes` holds each native put acknowledgement, checks that the deletion proof and concurrent admission cannot advance, and distinguishes committed versus absent deciding history at reopen. `does not decide a start on ...` checks expiry after prerequisites, known rejection/retry and resolved native put without confirming readback. |
| AC 4 / D6 / entity contracts and deciding order: local `operations` after numbered `processing_parts` and the new `knowledge_bases` record; exact course/base/operation, result pins and range/count join; no text, vectors or paid/unknown-send state | [Feature record contracts](../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts) and [local build facts](../../../packages/learn/src/host/materials/model/knowledge-base.ts). The native fixture checks `p0001`, `p0002`, inclusive bounds `0–63` and `64–64`, result 1, empty sends, null charge, stable confirmed parts, and rejection of malformed or contradictory scoped rows. Remainder is recomputed from settled `read` parts, not an extrapolation from base counters. Changed-source reconciliation belongs to 11, different-model replacement to 12, and derived index cleanup to 13. |
| AC 4 / native keys, inventory and generation: preserve previous rows and unknown or foreign scope, including operations whose opaque key is not a course ID | [Native domain](../../../packages/learn/src/host/storage/native-domain.ts), [record key formats](../../../packages/learn/src/host/storage/record-formats.ts), existing [publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts), [deletion proof](../../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts) and [generation history](../../../packages/learn/src/host/storage/generation-history.ts). `deletion captures all owned build kinds ...` independently selects the three literal owned slots, excludes a foreign record, and preserves a cross-course part and newer envelope. The locked generation, record-shape and ordinary ownership suites keep predecessor proof and damaged-newer handling intact. |

Concurrent storage allocation: the provisional generation 11 extends `origin/main` generation 10 at
`50196545de7e403dd5360505c9137aab79cf42d7`. DSL-11 has separately allocated a local generation 11
for `studied_marks` at `576ac03f`, not merged at assignment. That branch and its files were not read,
fetched or used. Whichever Task lands second must preserve the first published generation and its
history digests, then add a cumulative generation (likely 12 if main is otherwise unchanged) in a
non-rewriting merge. The coordinator owns sequencing and freshness.

Focused receipts are in this worktree's `.local/task-runs/dsh-learn-roadmap-47/`: each stem has
separate `.stdout`, `.stderr`, and `.exit`. The checked product/fixture tree was
`8bfa696b92b30abe8bc95cd9d55113793ee17c27` before recording these receipt rows. Commands use
`PATH=/home/harness/.local/bin:$PATH` (the locked install also added the installed DSH bin). The
native registration reuses the existing installed public DSH 0.3.0-rc.4 tool path; no new native
SDK API, tool producer, provider call or lifecycle facility was introduced.

| Exact command and scope | Observed outcome and receipt stem |
| --- | --- |
| `pnpm install --frozen-lockfile` at published base; Node `24.22.3`, pnpm `11.9.0` | Locked dependencies installed, exit 0 `06-install`. |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-start.test.ts` | Tracer red `06-red` (missing native start, returned `UNKNOWN_TOOL`), exit 1; `06-refusal-green`, exit 0. Positive tracer filtered with `-t 'admits one verified'` was red before durable admission, exit 1 `06-admission-red`; `06-admission-first`, exit 0. Expanded first native ACK suite 7 passed, exit 0 `06-ack-first`. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{model/knowledge-base,service/start-knowledge-base,storage/knowledge-base-records}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/06-coverage-corrected-report tests/integration/knowledge-base-start.test.ts tests/integration/storage-generation.test.ts tests/integration/course-deletion-{inventory,decision,recovery}.test.ts tests/integration/course-draft-publication.test.ts tests/integration/material-transcript-recovery.test.ts tests/tooling/storage-generation.test.ts` | 246 passed in 8 files, including 15 start cases; 138/138 branches and 249/249 lines measured in the three new owners, exit 0 `06-owned-corrected`. Earlier partial-coverage red measurements `06-coverage`, `06-coverage-followup` and `06-coverage-final` exited 1 before the final cases; unchanged floors. |
| `pnpm run build`, then `pnpm exec vitest run --project node tests/integration/course-agent-host.test.ts tests/integration/host-service.test.ts -t "$selection"` (selector below) | Build succeeded, and the two exact tool/table inventory consumers passed (56 out of scope), both exit 0 `06-build-corrected`, `06-native-inventories-corrected`. Initial native assertion ran before build (`06-native-inventories`, exit 1); a later build caught the analysis target's lack of `toSorted` (`06-build-receipt`, exit 1), fixed with a copied array and ordinary sort. |
| `pnpm exec tsc -p tsconfig.json`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`, where `paths` is `git diff HEAD --name-only -- '*.ts'` before commit | All exit 0 on the checked tree: `06-types-corrected`, `06-lint-corrected`, `06-format-corrected`. Initial types, focused lint and format corrections are retained under the earlier `06-types-*`, `06-lint-*`, and `06-format-*` stems. |
| `pnpm exec markdownlint-cli2 README.md docs/ARCHITECTURE.md .scratch/dsh-learn-roadmap-47/issues/06-admit-a-durable-local-build.md`; `git diff --cached --check` | 64 Markdown files, zero issues; staged whitespace check passes. |

```bash
selection='the mounted tools publish one decision, archive only the chosen chat, and preserve other data on withdrawal|Host activates private tables or unwinds startup \(built: false, incompatible: false, stop: undefined, stamp: undefined, numbered: undefined'
```

The first ownership rerun exposed predecessor fixture stamps still asserting live 10 (`06-storage-first`,
exit 1). The next exposed the not-yet-appended generation digests and a grouped-fragment fixture
(`06-owned-second`, exit 1). The generation history diagnostic supplied the new append-only digest
(`06-history-digest`, exit 1 by design); no published row or archived digest changed. The `06-shared`
diagnostic ran only selected tests against broader shared files and exited 1 on the unchanged branch
floor; those shared files include earlier behavior not rerun here. This is not aggregate evidence.
No G4 suite, stand, live model, vendor, actual observation producer, or aggregate check ran here.
The coordinator owns integrated review and the single corrected aggregate.
