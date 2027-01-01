# 06: Admit one durable local build

**What to build:** Start or explicitly continue the shown local build once, get a durable `running` operation, and know whether a repeated or interrupted start already took effect.

**Blocked by:** 05.

**Status:** resolved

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

### G5 review corrections

- 2026-12-29 — Corrected all six findings for 06; status unchanged. Checked source and fixture
  commit `c5263939d2c861312e029488cb8e7dc127056265`, based on stable Task tip
  `85440e38aba622f10b6a67508380a38696e2a583` (`g5-stable-merge`, already up to date).
  The original matrix above covers unchanged requirements. No stored shape or generation delta,
  new transport, local command, producer (09), stop/recovery transition (08), or index cleanup.

| Rule and owner | Smallest observable evidence |
| --- | --- |
| AC 4 / D6 / [native row keys](../../../packages/learn/src/host/storage/record-formats.ts#L70): both the canonical portion slot's parent and the payload operation identify ownership, before any deletion proof in [inventory](../../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts). | The [native start fixture](../../../tests/integration/knowledge-base-start.test.ts) seeds a real foreign operation and puts its wholly foreign portion payload at the addressed operation's slot. `deletion captures all owned build kinds …` requires `record-damaged` from preview and capture, refusal during prior inventory proof, and original bytes unchanged. The separate single-side, alias and newer cases remain. |
| AC 2–3 / [DSL54 acknowledging cancellation](../../dsh-learn-roadmap-54/spec.md#native-evidence-and-decision): [record ACK](../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts) and [admission](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) must not report a confirmed deciding write as aborted. | `returns the confirmed deciding acknowledgement despite cancellation after dispatch` holds only the native `operations.put`, cancels after entry, and releases a real committing put. The mounted Learn tool body returns `applied`; ordinary native dispatch after reopening replays `already-applied` at the same slot. Pre-dispatch cancellation writes nothing; separate held unknown-write cases still refuse. The owned body result is observed before native batch delivery, which may independently return `ABORTED`; DSH delivery is unchanged. |
| AC 2/4 / [source counts and recovery](../../../docs/contracts/entities/materials.md#knowledgebasesource) / [publication order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда): the [build repository](../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts) checks coverage by exact pins, ordinals and disjoint ranges, then confirms only a required base repair before the resumed operation. | `resumes exact remaining work only after a … base repair` starts at 65 fragments with 64 durably read and stored count 0. The deciding dispatch sees 64, preserves both previous portions, and a later current continuation writes no identical base. With an unknown repair ACK, the decision is not dispatched and retries are fenced. `preserves occupied noncanonical …` also verifies refusal and preservation for an extra overlapping range. |
| AC 2 / D5 / [append-only start history](../../../docs/contracts/entities/changes.md#operationrequest): the [remaining work](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) must identify the operation, attempt, state and portions. | The same independent stopped seed shows a sibling's running display can read `already-applied` without history; after stop that display cannot restart even with identical pending parts. An older stopped display cannot start the next stopped attempt either; a new display can. Original admitted IDs still replay. |
| AC 3 / D4–D6: the [start composition](../../../packages/learn/src/host/materials/index.ts) and [admission](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) refresh scoped evidence after preparation, then recheck authority, queue lifetime, conversation and expiry before dispatch. | `refuses a replaced readiness receipt before deciding the build` replaces only the receipt during a held base ACK. It returns `processor-unavailable` (`vector-store`), with neither an operation write nor additional preparation, including on repeat. Existing late-expiry, lost-liveness and material-placement cases remain. |
| AC 3 / 05 seam: remove the test-only lookup on [preview retention](../../../packages/learn/src/host/materials/service/preview-knowledge-base.ts). | [Preview tests](../../../tests/integration/knowledge-base-preview.test.ts) assert the production `match` outcomes and retained failed checks, including invalidation and refusal to replace the last valid bounded display. |

Receipts remain under `.local/task-runs/dsh-learn-roadmap-47/`, with independent `.stdout`,
`.stderr`, and `.exit`. The commands below use the repository's pinned tools after the locked
install (`deps`, exit 0), with `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.

| Exact command and scope | Observed outcome and receipt stem |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-start.test.ts -t '…'` | Each initial case reproduced its finding (exit 1): `g5-01-red` `deletion captures all owned`, `g5-02-red` `deciding acknowledgement despite`, `g5-03-red` and `g5-04-red` `continues exact remaining`, `g5-05-red` `replaced readiness receipt`. The corresponding `g5-01-green` through `g5-05-green` receipts passed after the slices. |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-{start,preview}.test.ts tests/integration/course-deletion-{inventory,decision,recovery}.test.ts tests/integration/storage-generation.test.ts tests/tooling/storage-generation.test.ts` | `g5-focused-final`, 182 passed in 7 files, exit 0. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{model/knowledge-base,service/start-knowledge-base,service/preview-knowledge-base,storage/knowledge-base-records}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g5-coverage-final-report tests/integration/knowledge-base-{start,preview}.test.ts` | `g5-coverage-final`, 23 passed, 199/199 branches, 325/325 lines, exit 0. Initial `g5-coverage` exited 1 at 199/200 branches; the additional owned range-overlap case covers the extra-row refusal. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/authoring/storage/course-deletion-inventory.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g5-inventory-coverage-report tests/integration/knowledge-base-start.test.ts tests/integration/course-deletion-{inventory,decision,recovery}.test.ts tests/integration/storage-generation.test.ts` | `g5-inventory-coverage`, 162 passed, 270/270 branches, 265/267 lines, exit 0. The earlier `g5-shared-coverage` used these tests with include `packages/learn/src/host/{authoring/storage/course-deletion-inventory,materials/index}.ts` and its own report directory. It exited 1 at 279/307 branches; all missing branches were in unchanged composition paths, and its LCOV covers the changed observation getter (43 visits). No claim of whole-composition coverage. |
| `pnpm exec tsc -p tsconfig.json`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`, with the seven changed TS paths; `git diff --check` and `git diff --cached --check` | `g5-types-final`, `g5-lint-final`, `g5-format-final`, `g5-source-diff`, `g5-source-staged`, all exit 0. Earlier `g5-lint` exited 1 on complexity and unused spies; corrected without changing the gates. |

No stand, vendor, actual observation producer or aggregate ran. The coordinator integrates the
correction, sends the same reviewers the focused evidence, and owns the corrected aggregate.

- 2026-12-29 — Standards and Spec reviewed `8d838f34..85440e38`; the same reviewers rechecked
  only `85440e38..a7aade14`. Standards closed the mixed ownership, deciding ACK and base-counter
  majors and the test-only lookup minor. Spec closed the stale-preview, mixed ownership,
  base-counter and refreshed-readiness findings. No open findings. The matching focused receipts
  report 182 passes, 199/199 measured knowledge-base branches and 270/270 inventory branches.
  Activation passed before review; the correction did not change the Host entry, patch or
  dependencies. No sibling Task branch was fetched or read; the provisional allocation remains
  generation 11 over main `50196545` (generation 10).

### G5 aggregate repair: precondition diagnostics

- 2026-12-29 — The coordinator's locked `pnpm run check` at
  `a536a4a92c2c233dbb5c10c7f6f6b5bd0c95a782` passed types, lint and build, then stopped at
  3187 tests passed, 1 failed, 3 skipped, exit 1. The failing case was `gives task-specific next
  steps with only allowlisted details`; no coverage report was produced. Original receipts:
  coordinator's `group-5/aggregate.{stdout,stderr,exit,meta}`. This exact Task tip was merged
  before repair (`g5-aggregate-stable-merge`, exit 0). Checked correction code and fixtures:
  `49231d1891e384298c8bd3e27c0867eb14d2f8c4`. Status and generation unchanged.

| Rule and owner | Smallest observable evidence |
| --- | --- |
| AC 3 / D5 / [tool error contract](../../../docs/contracts/tools.md#ошибка-инструмента): the [shared error adapter](../../../packages/learn/src/host/library/tools/course-tool-error.ts) classifies by canonical check code, not a supplied `detail`, and keeps existing main-conversation and in-force-plan guidance. | The original [error test](../../../tests/host/library/course-tool-answer.test.ts) injects hostile details into both legacy outcomes and asserts exact legacy guidance and safe details. No course diagnostic or deletion code changed. |
| AC 3 / [knowledge-base start refusal](../../../docs/contracts/creation-materials.md#learn_work_startknowledge-base): [canonical checks](../../../packages/learn/src/shared/knowledge-base-checks.ts) rebuild a fixed-order, bounded list with known text and empty references, shared with the existing preview projection. | `maps knowledge-base prerequisite failures to fixed allowlisted details` supplies hostile text, references and an extra field, with a duplicate and an unrelated legacy code. It asserts exact safe output and no echoed payload. The [native start](../../../tests/integration/knowledge-base-start.test.ts) still returns the exact precondition code and both failed check codes. |

Commands below use the same pinned tools and receipt directory as above. Coverage ran without
changing thresholds or configuration. The coordinator owns the next locked aggregate.

| Exact command and scope | Observed outcome and receipt stem |
| --- | --- |
| `pnpm exec vitest run --project node tests/host/library/course-tool-answer.test.ts -t 'gives task-specific next steps with only allowlisted details\|maps knowledge-base prerequisite failures'` | `g5-error-red`, both failed before repair, exit 1. |
| `pnpm exec vitest run --project node tests/host/library/course-tool-answer.test.ts tests/integration/knowledge-base-start.test.ts tests/integration/knowledge-base-preview.test.ts -t 'gives task-specific next steps with only allowlisted details\|maps knowledge-base prerequisite failures\|refuses a preview with unmet local conditions\|keeps failed checks independent'` | `g5-error-green`, 4 passed, 36 out of scope, exit 0. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/{shared/knowledge-base-checks,host/library/tools/course-tool-error,host/materials/service/preview-knowledge-base}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g5-error-coverage-report tests/host/library/course-tool-answer.test.ts tests/integration/knowledge-base-{start,preview}.test.ts` | `g5-error-coverage`: all 40 tests passed; the broader shared file failed the unchanged branch floor (125/139, exit 1). LCOV hits all eight branches of `unmetPrecondition`; misses are in unchanged error variants. The same command without `host/library/tools/course-tool-error` in the include glob writes `g5-error-projection-coverage-report`: `g5-error-projection-coverage`, 40 passed, 60/60 branches and 65/65 lines, exit 0. |
| `pnpm exec tsc -p tsconfig.json`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`, with the four changed TS files; worktree and staged `git diff --check` | `g5-error-types`, `g5-error-lint`, `g5-error-format`, `g5-error-source-diff`, `g5-error-staged`: exit 0. No new aggregate, stand, vendor check or storage changes in this repair. |

- 2026-12-29 — Resolved with G5. Both original reviewers closed the error-projection repair on
  `7380fdaf`. The [corrected locked check](../map.md#group-5-check-receipts) passed, including full
  branch coverage and offline stand tests. Generation 11 is provisional against published 10;
  neither DSL-11 history nor the 07–09 deferred behavior was introduced here.
