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
