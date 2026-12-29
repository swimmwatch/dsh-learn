# 09: Publish a confirmed local portion

**What to build:** On an admitted build, the agent embeds and writes one bounded portion with direct local commands, and Learn advances the recorded progress only after confirming the portion result.

**Blocked by:** 08.

**Status:** ready-for-agent

**Scope:** D2/D5/D6, US-01/13/19/20, T2/T3. First one-model build path, with completion of the last portion. 10 adds meaning retrieval, 11 adds reconciliation and 12 model replacement.

**Screen/state IDs and boards:** None. Chat/API running, acknowledged portion, done, failed or stopped. No panel or boards.

## Inputs

- [Spec local execution and publication](../spec.md#d2-agent-owned-local-execution) 81–99, 173–202; [base construction and part record](../../../docs/contracts/entities/materials.md#как-строится-база) 252–309, 573–590; [publication order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда) 209–211; [Task build rules](../../dsh-learn-roadmap/issues/47-course-knowledge-base.md#contract) 136–138, 165–172.
- [Model calls and sizing](../../../docs/contracts/creation-materials.md#процесс-модели-поиска) 3229–3254; [index model and point contract](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3393–3431; [point payload](../../../docs/contracts/entities/server-only.md#knowledgepointpayload) 758–782. Read these for data and commands, not the superseded plugin-run process.
- [Normal scoped file acquisition](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts#L134-L194) 134–194, 216–230, 273–302; [exact material result](../../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts#L100-L139) 100–139. [Existing acknowledgement tests](../../../tests/integration/material-publication.test.ts#L625-L690) 625–690. Read the accepted 02/04/06/08 owners for pair setup, selection, deciding writes and stop; no new command runner or public result channel is already present.

## Expected files

- Planned new: `packages/learn/src/host/materials/service/publish-knowledge-base-portion.ts`, `packages/learn/src/host/materials/tools/local-search-results.ts` (bounded result decoding/binding only, no command invocation), `tests/integration/knowledge-base-publication.test.ts`. Edit [course onboarding Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md), 06's planned `knowledge-base-records.ts` and the existing composition through [materials](../../../packages/learn/src/host/materials/index.ts) as needed. Estimate: 6 files, about 275–330 behavior/test lines plus the Markdown command recipe. 10 and 13 may consume the accepted result/data boundary but do not modify it concurrently.

## Acceptance criteria

- [ ] One ordinary eligible portion uses only the agent's direct local commands: full Qwen3-Embedding-4B vectors via the pinned local pair, `last` pooling, no query instruction on passages, Qdrant scoped to the admitted course/base, stable IDs per fragment occurrence and part, provenance but no material text in points. Long fragments use the prepared index parts while stored text stays whole.
- [ ] Complete the missing native-to-command data handoff here as part of this real build slice: use the existing addressed course/operation inputs and normal current-workspace command/result or scoped file primitives, with a bounded result bound to the exact admitted portion, model and basis. Learn checks identity, completeness and scoped acknowledgement before updating records. Do not invent a public tool/endpoint, shell wrapper, privileged workspace path, secret argument, special transport or recipient authorization. Record the exact producer/consumer in this existing flow for 10; do not substitute a synthetic result for proof of the later live route.
- [ ] Supply the actual ordinary producer for [05's preview observation consumer](05-preview-a-local-build.md#approved-observation-consumer-split--2026-12-29): qualify both scoped local results through the existing execution route, and bind the observation (and measured timing only if available) to the same live conversation, workspace, store opening, course, exact version/result basis and model. Document the concrete native producer and trace its handoff into preview, including refusal of missing or stale input. A pin, generic stdout, an arbitrary file or a model claim is not positive evidence. Reuse this route for the single real readiness/retrieval witness at 10/T4; do not add another run, point write by preview, or new public transport.
- [ ] Check bounded portions, reduce a local call on timeout and fail with a truthful reason if even one fragment cannot complete. Error, short/malformed acknowledgement or stale/foreign/stopped response cannot advance progress. Already confirmed portions remain usable; no cloud or automatic re-admission.
- [ ] After a complete acknowledgement the deciding part write precedes its count, and the last part can publish the base then operation completion. Replay of a confirmed portion does not add a duplicate point or progress. An outcome unknown after the external write but before the recorded decision is not a pass, new attempt or cleanup authority; 11 reconciles it.

**Smallest check:** use the native/temporary-store boundary with controlled ordinary command results and record failures to verify only our query-free passage payload, index identities, order, close/late and unknown-ack fences. Real Qwen/Qdrant proof is the single T4 path through 10/product check; do not run vendor setup from an implementer ticket.
