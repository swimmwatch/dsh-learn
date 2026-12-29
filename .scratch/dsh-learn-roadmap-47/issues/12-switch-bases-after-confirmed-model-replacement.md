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
