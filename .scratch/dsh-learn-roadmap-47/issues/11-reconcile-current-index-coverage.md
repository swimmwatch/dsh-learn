# 11: Reconcile current index coverage

**What to build:** When read results or index coverage change, the learner sees current eligible content immediately and the agent rebuilds only what is missing or changed from the saved source results.

**Blocked by:** 10.

**Status:** ready-for-agent

**Scope:** D3–D6, US-10/20/22/24/26, T2/T3; KB-06/10/21, MAT-93/117, MENV-15. Reconcile one model; a different model is 12.

**Screen/state IDs and boards:** None. Chat `outdated`, `partly-ready`, `ready` or `none`; stopped/failed remain resumable on request. No boards.

## Inputs

- [Spec reconciliation](../spec.md#d6-durable-publication-recovery-and-cleanup) 129–150, 195–210; [course KB rules](../../../docs/business-logic/materials.md#правила-построения) 405–415, 450–451; [base composition and states](../../../docs/contracts/entities/materials.md#база-знаний-курса) 489–569; [index reconciliation](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3414–3431, 3451–3468; [ordered publication](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда) 209–214.
- [Committed material version/result authority](../../../packages/learn/src/host/materials/storage/material-list-snapshot.ts#L49-L79) 49–79, 98–155 and [transcript recovery tests for exact retained results](../../../tests/integration/material-transcript-recovery.test.ts#L410) 410–458, 699–734. Consume the approved snapshot from 04, start/portion from 06/09 and `search-materials`/base state from 10; read only their relevant changed ranges.

## Expected files

- Planned new: `packages/learn/src/host/materials/service/reconcile-knowledge-base.ts`. Edit 05's planned `preview-knowledge-base.ts`, 06's `knowledge-base-records.ts`, 09's `publish-knowledge-base-portion.ts` and `tests/integration/knowledge-base-publication.test.ts` for same-base remainder. Adjust 10's `knowledge-base-view.ts` if needed to reflect real counts. Use the scoped command recipe from 09; no watcher. Estimate: 5–6 files, about 250–310 lines.

## Acceptance criteria

- [ ] A new/changed eligible source adds only missing passages; adding content while a portion is active does not change that admission. Exclusion takes effect immediately in search and eligible scope. Reusing an unchanged eligible fragment or restored material does not recompute or double count it; original versions and published links remain untouched.
- [ ] Compare actual index counts and complete owned portion identities to the settled record. A lost/shortened collection or an interruption after point storage but before publication cannot advertise stale completeness or include orphan hits. No duplicate on a later acknowledged retry; rebuild from the saved confirmed result, never from chat output or guessed proof.
- [ ] Rebuild on the next appropriate use only under the existing start/resume rules. No hidden restart of stopped or failed builds, job on material arrival, namespace sweep, or launch from recovery. Report `none` or partial coverage and usable fallback when the pair cannot reconcile.

**Smallest check:** native temporary course store with controlled changed/removed/restored material and shortened or unknown local result, observing independent identities and counts through preview, publication and readback. The original source result/pin assertions remain intact; no second real vendor test.
