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

## Comments

- 2026-12-30 — G8 implementer self-check at published Task base
  `cd200767443af8bec6f48ae1fe23658eba854ad6`. This is a partial implementation, not a release or
  positive readiness witness. Status stays `ready-for-agent`.

| Rule | Owner and smallest evidence | Residual |
| --- | --- | --- |
| AC 1 / D2, D6 / Task 136–138 / Materials 577–582 / model and point contracts: pinned model, query-free passage inputs, bounded Unicode spans without changing stored fragments, text-free provenance and stable occurrence/part IDs, one course/base collection | [Portion model](../../../packages/learn/src/host/materials/model/local-portion.ts) uses the verified result and retains version, result, position, span, checksum, batch and kind in the point. [Fixture](../../../tests/integration/knowledge-base-operations.test.ts) `prepares local passage parts ...` proves two equal occurrences, the 700/701 Unicode boundary, stable point replay, independent base identity, no material text, and whole source preservation. `handles exact internal portion evidence and publication` accepts the independently specified exact alias, `POST /v1/embeddings` body and full 2,560-value float response only; it checks the exact `PUT .../points?wait=true` inputs and `completed` acknowledgement before deciding. | The [shipped recipe](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#publish-an-admitted-local-portion) requires `last`, the fixed pinned pair, owned collection setup and no fallback. It is conditional; it is not evidence that the actual vendor commands ran. The internal handoff refuses more than 256 points; a live adapter must respect that bound and establish the actual sizing sequence before dispatch. |
| AC 2 / D2, D5–D6 / T2–T3 / scoped file and material snapshot: only the current native Session, local workspace, opening, exact course/model/version/result basis, operation, attempt and portion can release or accept work | [Internal consumer](../../../packages/learn/src/host/materials/tools/local-search-results.ts) uses [04's eligible snapshot](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts), the exact admission of [08's executor](../../../packages/learn/src/host/materials/service/stop-knowledge-base.ts) and an opening-local observation capture, not a public request. [Material operations](../../../packages/learn/src/host/materials/index.ts) resolves the native caller and workspace; [tool registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts) does not expose the method. The native temporary-store publication controls reject foreign capture, changed workspace even if restored, malformed/short result and wrong collection or input; `requires the original admission ...` still proves late refusal after same-turn resume. | **Blocked.** There is no supported positive native producer or trusted native-to-command handoff in rc.4. No `processing` put is issued before an unverified external action; that pre-command step and the actual agent exchange are not implemented. |
| AC 3 / D2, D5 / T3 / ticket 05: qualify the two owned local results and optional observed timing at exactly that scope, without writing course points | [Existing preview consumer](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) remains fail-closed. [Native preview](../../../tests/integration/knowledge-base-preview.test.ts) `does not qualify or admit a build from native generic stdout or a scoped material file` dispatches a controlled command via the actual native tool pipeline and independently accepts its same JSON as an ordinary material file; neither makes preview ready, gives a time, admits work or creates rows. The pre-existing scoped receipt controls are not claimed as runtime evidence. | **Blocked.** There is no positive producer for the preview consumer; on installed DSH neither successful scoped command dispatch nor file placement proves the two HTTP effects and the listener's ownership. No new transport, recipient proof, credentials or probe writes were introduced. |
| AC 4 / D5–D6 / model-call sizing and Task 138: bound calls, fail truthfully if one passage cannot complete, close stale work without discarding earlier acknowledgements | The [result boundary](../../../packages/learn/src/host/materials/tools/local-search-results.ts) refuses partial, nonfinite, foreign, incorrect or unverified receipts; `handles exact internal portion evidence ...` includes stopped, changed workspace, truncated/malformed data and one verified single-passage timeout. [Publication](../../../packages/learn/src/host/materials/service/publish-knowledge-base-portion.ts) records `processor-unavailable` only for that known pre-upsert failure and retains the prior part and its count. No automatic re-admission or model substitution. | Halving the timed-out model command (bounded 1–64 inputs, 60–290 seconds, measured 30-second target) is in the conditional skill only; real execution still depends on AC 2. |
| AC 5 / D6 / persistence 209–211 / acknowledged writes: the part precedes counts, base decides publication before final operation, exact replay never repeats points or progress, unknown does not authorize retry or cleanup | [Publication](../../../packages/learn/src/host/materials/service/publish-knowledge-base-portion.ts) and [record owner](../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts) reuse the ordinary queue and observed-writer fence. The temporary-store controls independently assert write order and once-only replay, distinguish a definitely rejected base count while preserving the prior part ACK, and refuse a retry after a visible put with lost part ACK; neither base nor operation is advanced in that unknown case. Existing stop/reopen tests keep prior work and no live executor on restart. | No reconciliation or cleanup is implemented. No durable shape, record version, generation 10/11/12 history, test threshold, timeout, or DSL-15 native opener changes. |

**Installed route diagnosis.** DSH `0.3.0-rc.4` `@deepseek-ai/dsh-tools/lib/types/events.d.ts:42–48`
and `src/contracts.ts:304–330` expose the frozen call, captured native definition, root and local
host identity. The actual `@deepseek-ai/dsh-tool-bash/src/index.ts:195–219,598–650` still runs an
arbitrary command string and returns cwd, generic streams, process exit and cancellation; it does
not authenticate an inner executable, transmitted HTTP body, recipient ownership, or a store
effect. Tool result or Session append provenance would authenticate that outer call only. The
published `@deepseek-ai/dsh/docs/tool-catalog.md:3117–3136` describes URL-only `web_fetch`, not an
authenticated local POST/PUT route. [Scoped file acquisition](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts#L138-L194)
only proves the file is in the current execution scope and its observed version is unchanged.
The recipe's intended native agent commands are the owned `GET /v1/models`, `POST /v1/embeddings`,
Qdrant's `GET /collections`, the synthetic probe write/read/remove, then the exact course/base
collection and `PUT .../points?wait=true`. No existing producer supplies the scoped verified facts
from those commands to either consumer. A copied file, pin, claim or generic stdout is not a
substitute. The coordinator must keep 09 open until a permitted native producer can provide those
facts (or the owner decides a supported platform change); 10/T4 cannot count the synthetic control
as the approved live witness.

**Focused checks.** Checked implementation `0939814a533d5310343ef197829ee1cebbafe843`, tree
`1a88e1972269739bca4016365bf3ccd3b95570d0`, on the published base above. Commands use
`PATH=/home/harness/.local/bin:$PATH`. Receipts in this ticket worktree under
`.local/task-runs/dsh-learn-roadmap-47/` use the `g8-09-` prefix and separate `.stdout`, `.stderr`,
and `.exit`. `paths` is the changed TypeScript path set of that source commit; `native` expands to
`tests/integration/knowledge-base-{operations,preview,start}.test.ts`,
`tests/integration/course-onboarding-skill.test.ts`, `tests/integration/material-chat-workflow.test.ts`,
and `tests/integration/course-agent-host.test.ts`.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm install --frozen-lockfile` at published base | Exit 0 `install`. |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-operations.test.ts` with `-t 'acknowledges the completed portion'` and separately `-t 'prepares local passage parts'` | Missing publication/preparation reds exit 1 `publication-red`, `passage-red`; matching greens exit 0 `publication-green`, `passage-green`. `result-red` exit 1 before the internal consumer, `result-green` exit 0. |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-{operations,preview}.test.ts -t 'handles exact internal\|does not qualify'` (the two names joined by regex alternation) | `neighbours-red` exit 1: a duplicate final result conflicted, and the unknown-put fixture had not retained the real method. `neighbours-green` (also selected the preparation case) and final native run pass. |
| `pnpm exec vitest run --project node native -t '^(?!.*native composed built course list)'` | Exit 0 `native-final`: 97 passed, one built-only case out of scope. The preceding five-file run was 95 passed, exit 0 `native-third`; `native-second` was an import failure fixed without dependency changes. |
| `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts tests/integration/storage-generation.test.ts` | Exit 0 `generation-proof`: 33 passed, including the unchanged strict-record-shape and history gates. Main is `a8ad88a2` (generation 10); Task remains provisional 12 with the DSL-11 serial preflight unchanged. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{model/local-portion,service/publish-knowledge-base-portion,tools/local-search-results}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-09-owner-coverage-final.report tests/integration/knowledge-base-{operations,preview}.test.ts` | **Failed scope coverage**, exit 1 `owner-coverage-final`: all 39 tests passed, then 112/144 branches (77.77%) failed the unchanged 100% floor. `owner-coverage` was 113/144 (78.47%), exit 1 before the final readability/type fixes. Neither run passes a gate. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec knip`; `pnpm exec prettier --check paths` | All exit 0 `types-final`, `eslint-final`, `knip-final`, `format-final`. Host type coverage 99.81%, Client 100%. Earlier type/lint failures on shapes, an unresolved optional-library import (removed), and the timeout union are preserved separately in the nonfinal receipts. |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md packages/learn/src/host/authoring/agent/course-onboarding.md .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; Conventional Commit messages on `pnpm run lint:commit` stdin; `git diff --cached --check` | Markdown 65 files, zero issues; commit message and staged whitespace checks pass. |

No stand, aggregate, product check, real vendor/model, retrieval, reconciliation, cleanup, T4 or
Astra. This branch is a focused, incomplete candidate for the coordinator, not an integration
pass. The positive observation/handoff capability and remaining focused coverage are open.
