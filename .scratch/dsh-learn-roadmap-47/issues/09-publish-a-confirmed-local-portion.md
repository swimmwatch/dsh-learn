# 09: Publish a confirmed local portion

**What to build:** On an admitted build, the agent embeds and writes one bounded portion with direct local commands, and Learn advances the recorded progress only after confirming the portion result.

**Blocked by:** 08.

**Status:** resolved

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

### Native direct-command follow-up — 2026-12-30

This supersedes the earlier missing-producer diagnosis, not its completed test receipts. The owner
confirmed that the ordinary native route must validate exact command intent and actual native
results; it does not need to attest each executable or HTTP effect independently of the installed
native dispatcher. G8 now supplies that functional producer. Status remains `ready-for-agent`;
this evidence is synthetic native dispatch, not a live vendor/model or T4 witness.

| Rule | Changed owner and smallest evidence |
| --- | --- |
| AC 1 / D2, D6 / pinned local model and index scope | [Shipped Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#publish-an-admitted-local-portion) keeps pinned Qwen/llama-server/Qdrant setup, `last`, the exact alias and query-free passage payloads. [Portion model](../../../packages/learn/src/host/materials/model/local-portion.ts) preserves whole stored fragments, indexed spans and stable provenance. [Native witness](../../../tests/integration/knowledge-base-native-command.test.ts) admits one real saved passage from the temporary store, matches the direct 2,560-value embedding and exact collection/body, and records the one completed portion. The pinned executables are the agent's approved setup prerequisite, not separately attested by Learn. |
| AC 2 / exact native handoff and request/result identity | [Native hooks and producer](../../../packages/learn/src/host/materials/tools/native-local-search.ts) capture a model-direct Bash execution, only accept one literal scoped `curl` command at the local loopback URI, and compare the normalized post result with the frozen final result. [Materials](../../../packages/learn/src/host/materials/index.ts) puts authorized `localPortion` data in a separate bounded model-facing data frame of the **existing start**. The first canonical serialized frame and `value.answer` retain `ConfirmationOutcome` with no extra field, path, credential, tool, endpoint, or grant. The native witness asserts that exact separation. For a large upsert, the agent writes the body via the usual file primitive; [scoped file](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts) and the captured command compare the same local filename, native file identity, version and bytes before and after the actual dispatch. The witness reads that bounded file twice and publishes only the exact upsert. |
| AC 3 / read-only preview and qualified pair | Same witness: first native preview captures an exact opening/Session/turn/workspace/course/version/result/model basis. A successful `printf` with readiness-looking JSON leaves it unverified. Only the exact native sequence qualifies: anonymous and authenticated `GET /v1/models`, query-free synthetic `POST /v1/embeddings`, anonymous and authenticated `GET /collections`, then creation, `PUT .../points?wait=true`, query, and deletion of the addressed `dsh_learn_probe__{previewId}`. A second preview in the same scope consumes the verified pair through the existing 05 reader. The producer uses no fabricated timing; Bash's configured timeout is not a measurement. |
| AC 4 / bounded local result, timeout, cancellation and ownership | [Direct parsing](../../../packages/learn/src/host/materials/tools/native-local-search-command.ts) refuses shell operators or extra options, nonlocal host, workdir overrides, promoted/detached, aborted, bad exit/truncated stdout and a nonmatching capture. Even a synthetic successful alias-shaped command with `; true` cannot advance the portion. The first exact command sees the acknowledged `processing` row before the native body runs. Commands are bounded plain foreground calls; only a known curl embedding timeout reduces the next batch; a known single-passage timeout records `processor-unavailable` and resets only its own unwritten portion for explicit resume. Unconfirmed upsert leaves `processing`; 06 refuses a replacement admission until 11 can reconcile it. Prior ACKs and the exact 08 cancellation/stop/resume fence remain. |
| AC 5 / deciding order and replay | [Publication](../../../packages/learn/src/host/materials/service/publish-knowledge-base-portion.ts) reuses observed puts: `processing` before external work, verified upsert before `processing_parts: read`, then base counts/`completedAt`, technical operation last. The native witness reaches `done`; [temporary store controls](../../../tests/integration/knowledge-base-operations.test.ts) still cover exact replay, acknowledged stop, true single-passage failure, a definitely rejected count write, and an unknown part ACK that cannot advance counts or authorize a retry. The native producer never retries an upsert whose result is unknown. |

Installed evidence: `@deepseek-ai/dsh-tools/lib/types/events.d.ts:7–48`, `src/contracts.ts:248–329`
and `src/pipeline.ts:305–344,471–495,509–549` establish the same immutable direct invocation
between native hooks and normalized/frozen outcomes. `@deepseek-ai/dsh-tool-bash/src/index.ts:488–582,598–650`
describes the actual foreground, promoted and background DTOs. `@deepseek-ai/dsh-bash-local/src/index.ts:100–106,125–140`
defaults to 64,000 bytes per stream; a truncated reply is not positive, and the large upsert input
can be a scoped file rather than an oversized argv. The exact direct command recipe and its flags
are [in the existing skill](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#publish-an-admitted-local-portion).
The operator can still run ordinary Bash under its existing permissions; no recognized result
means no Learn acknowledgement. Learn does not invoke Bash, curl, a file-write command, a vendor,
or a process supervisor, and it does not read any authentication file.

Generation 13 appends only the already contracted `processing` state to strict `processing_parts`.
Generations 1–12, record versions, retention reasons, previous digests and the pinned merge order
remain unchanged. The actual `main`, `origin/main`, and read-only `git ls-remote origin refs/heads/main`
comparison were all `a8ad88a2e70790e7d2902bc9e8fa632fbe321597` (generation 10); exact Task tip
`cd200767443af8bec6f48ae1fe23658eba854ad6`. This is a provisional allocation, not permission to
skip fresh DSL-11 serial preflight at integration.

**Follow-up checks.** Implementation `0bfc876bad6632cf6caf95d20cbace5aeb5dc5b6`, tree
`afa9df9a08d5582fee2e3e63b4f4af7b26bc0099`, uses the exact Task base above. Receipts reuse the
same `g8-09-` directory and split stdout, stderr and exit files. Commands use
`PATH=/home/harness/.local/bin:$PATH`. `paths` is the TypeScript path set changed by this follow-up;
`focused` expands to `tests/integration/knowledge-base-{native-command,operations,start,preview}.test.ts`,
`tests/integration/course-onboarding-skill.test.ts`, `tests/{integration,tooling}/storage-generation.test.ts`,
`tests/integration/course-deletion-{inventory,decision,recovery}.test.ts`,
`tests/integration/course-draft-publication.test.ts`, and `tests/integration/material-transcript-recovery.test.ts`.
The additional suites consume the newly appended generation or the changed native preview/start
and acknowledgement contracts; none exercises vendor binaries.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts` | `native-producer-red` exit 1 (no positive producer). `native-producer-first` exit 0 for preview; `native-portion-first` could not import a test-only package (removed); `native-portion-second` exit 0 for one complete internal native exchange. The final witness additionally checks durable premark, scoped large body and canonical start wire/frame equality. |
| `pnpm exec vitest run --project node focused` | **310 passed** across 12 affected files, `live-focused-final` exit 0. `live-focused` exited 1 when optional workspace loss broke an existing preview, fixed without changing its assertion. Earlier five-file `producer-tests` had 81 passes. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-09-live-owner-coverage.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts` | **Failed scope coverage**, exit 1 `live-owner-coverage`: all 40 tests passed, then 483/582 statements (82.98%) and 353/455 branches (77.58%) failed the existing floors of 87.5% and 100%. The earlier partial implementation's 112/144 figure covers a different file set. No test threshold or timeout changed; this result does not pass a gate. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec knip`; `pnpm exec prettier --check paths` | Exit 0 `live-types-final`, `live-lint-final`, `live-knip-final`, `live-format-final`. Host type coverage 99.81%, Client 100%. Intermediate checks first caught shape inference, a native preview release regression and style findings; both corrected gates and initial failures are retained. |
| `git rev-parse main origin/main task-dsh-learn-roadmap-47`; `git ls-remote origin refs/heads/main` | Exit 0 `fresh-main`, all main references agree with the exact base named above. No fetch, sibling checkout, or push. The generation gates passed in `live-focused-final` after appending only the new shape/history digests. |

Known bounds: no timing estimate without an observed measurement; no Learn command handoff if the
supplemental data cannot fit the existing frame; complete foreground output is
required per embedding call. This scope proves one ordinary admitted portion, not the live speed,
vendor compatibility, retrieval, uncertain-upsert reconciliation, cleanup, or T4. No aggregate,
stand, model, or vendor call ran. The coordinator must keep the integration gate open until the
remaining owned coverage is resolved and neither scope nor generation order has changed.

### G8 native route review corrections — 2026-12-30

Checked source `e274353e474ab6c287e88064c1e20717b2709c34`, tree
`6832147aff68b57140cf6830b7166c6329d42410`, direct correction base
`b3711de7a10796f4b7280972250a998b70fa3818`. Local `main` and `origin/main` were both
`a8ad88a2e70790e7d2902bc9e8fa632fbe321597`; remote freshness was not rechecked here.
Status is unchanged. The earlier conditional handoff and 256-point limits are superseded below,
not the earlier receipts. Provisional generation 13 and its predecessor prefix, DSL-11 and DSL-15
are unchanged.

| Rule / review finding | Owner and smallest evidence | Remaining |
| --- | --- | --- |
| AC 1 / D2, D6 / Task 136–138 / Materials 577–582 / model and point contracts: do setup, then query-free embeddings and exact full-portion upsert | [Onboarding recipe](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#publish-an-admitted-local-portion) now orders `exists`, create if absent or inspect if present, three exact indexes, embeddings, then a single `wait=true` write. [Native witness](../../../tests/integration/knowledge-base-native-command.test.ts) exercises both collection branches, one complete 64×700 portion plus its successor, and one whole stored fragment with 259 exact index spans. It checks final offsets, `batchSize`, one indexed source fragment, 65 indexed fragments across two durable portions, and no new operation after replay. Existing preparation tests still prove independent equal occurrence IDs, Unicode offsets, provenance and text-free payloads. | Pinned vendor, latency and retrieval evidence still belong to the combined 10/T4 product path. |
| AC 2 / D5 / T2–T3 / exact admitted files and operation: no durable mark before approval, no stale handoff, file read or denial | [Native adapter](../../../packages/learn/src/host/materials/tools/native-local-search.ts) uses the allowed `tools/execute` waterfall, not pre-execute. The first matched embedding checks the original qualified opening, turn, workspace, course, material revision and attempt before and after the part ACK and again before native entry. [Scoped file acquisition](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts) keeps that same guard on each original-workspace resolve and read. The mounted witness tests pre-dispatch cancellation (no mark), cancellation during the acknowledged mark (no launch, exact reset), a change during file resolution (no file read, no effect on ordinary Bash), and canonical start `answer`/frame equality. | Session workspace changes are detected when observed; no new workspace-history transport is added. |
| AC 2 / D5 / T3 / bounded continuation: next authorized input without a new route | [Material composition](../../../packages/learn/src/host/materials/index.ts) emits smaller model-only windows on the existing `applied` answer and exact read-only `already-applied` replay. The mounted witness consumes the window offsets and the next part, checks that the result remains `already-applied`, and sees no supplemental work after terminal state. Existing start and operation tests cover other-Session, expired basis, stopped and reopened admissions. | The full portion must fit one verified Qdrant upsert. If its compact JSON exceeds the 16 MiB scoped body cap the operation fails truthfully before any point write; this route does not split that external write or discard spans. Supporting a larger request requires a separately approved bound or a write/ownership contract change, not partial writes here. |
| AC 3 / D2, D5 / T3 / 05: exact native positive preview with no new approval or timing claim | The same witness runs the two required anonymous/authenticated challenges and the fixed control embedding and temporary probe lifecycle. Generic stdout does not qualify. [Native requests](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) hand the original snapshot guard through to the producer; the original observation expiry is checked at handoff and command dispatch. The separate preview cases retain absent and stale refusals. | No timing estimate is synthesized. The fixture runs the installed dispatcher with a controlled `bash` tool definition, not the installed Bash body or the vendors. |
| AC 4 / D5–D6 / model-call sizing and Task 138: distinguish pre-upsert failure from an uncertain upsert | [Command protocol](../../../packages/learn/src/host/materials/tools/native-local-search-command.ts) shares one exact alias/vector decoder. The mounted table proves setup rejection, model HTTP 400/401, malformed vector and single-input timeout leave a truthful failure and reset only their unwritten part; while the timeout ACK is held, neither exact old command proceeds, but ordinary Bash does. The unknown-upsert case keeps `processing`, neither reads the file again nor runs the retry, publishes nothing, and supplies no handoff. | No uncertain result is treated as permission to reconcile or retry; 11 remains separate. |
| AC 5 / D6 / Persistence 209–211: part before counts, final base publication before operation completion | [Publisher](../../../packages/learn/src/host/materials/service/publish-knowledge-base-portion.ts) preserves acknowledged order and previous portions. [Native operations cases](../../../tests/integration/knowledge-base-operations.test.ts) retain complete/short/malformed receipt, stopped, foreign, lost ACK and known count-write failure controls. Native successive and terminal replay cases consume the observable result without another start write. | No change to a public DTO, persistent record shape, receiver, confirmation, retrieval, reconciliation or cleanup. |

The locked dependency graph has no `@deepseek-ai/dsh-tool-bash` or `@deepseek-ai/dsh-bash-local`.
The installed DSH `0.3.0-rc.4` source is the independent DTO reference:
`@deepseek-ai/dsh-tool-bash/src/index.ts:195–219,544–584,598–650` for the local foreground result,
`src/render.ts:29–66` for ordinary model-facing output, and
`@deepseek-ai/dsh-tools/src/pipeline.ts:305–344,378–449,509–549` for allowed dispatch,
canonical cancellation, and frozen results. The mounted fixture exercises the real registered
dispatcher against this literal DTO and actual acknowledged temporary-store writes. No vendor or
tool package was installed, and no external Shell/OS transport ran.

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Below each suffix is under
`.local/task-runs/dsh-learn-roadmap-47/g8-corrections-` with separate `.stdout`, `.stderr`, `.exit`.
`paths` is the changed TypeScript source/test set of the checked source commit.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts` | `dispatch-red` exit 1 against the pinned source plus the new cancellation assertion: the result was cancelled but the row was `processing`. `dispatch-green` exit 0 after moving the mark. `mark-race` (`-t 'cancellation during the mark'`) exit 0. `native-expanded` first exited 1 on independent fixture expectations (counts are parts; sentence splitting was used by the fixture); the corrected cases pass in final scoped coverage. |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-{native-command,operations,start,preview}.test.ts tests/integration/course-onboarding-skill.test.ts` | `focused-third` exit 0, 89 passed on the preceding correction tree; final native, operations and preview reran with coverage after completing the 259-span witness. `focused-first` records two earlier assertion failures corrected before the green run. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-corrections-coverage-final.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts` | `coverage-final`: **50 tests passed; the scope coverage gate failed, exit 1.** Statements 616/722 (85.31%, floor 87.5%), branches 449/554 (81.04%, floor 100%), functions 119/126 and lines 542/569. Earlier `owner-coverage` was 569/685 statements and 436/540 branches, exit 1. No threshold, timeout or coverage exclusion was changed. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip` | All exit 0 `types-final`, `lint-final`, `format-final`, `knip-final`. Host type coverage 99.81%, Client 100%. The earlier type and style failures are retained in the nonfinal receipts. |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md packages/learn/src/host/authoring/agent/course-onboarding.md .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; `git diff --check`; Conventional Commit messages through `pnpm run lint:commit` | Markdown `markdown-final`; staged whitespace checked for both commits; `commit-source` and `commit-receipt`. |

No aggregate, stand, vendor, real model, T4, or 10/11/13 check ran. The coordinator should keep G8
open, use the same reviewers for the corrected scope and remaining coverage/size boundary, and
run the locked two-worker aggregate only on a candidate ready for integration.

### G8 remaining review edges — 2026-12-30

Source `849e9be3e3d6ffa3ec9d96178f79785a0e568dac`, tree
`db5f9daa1cc1e918140d789538a770007ff8c67b`, exact reviewed parent
`7c4ffaabbf16143a48d9b1ec252179b3933457de`. Local `main` and `origin/main` remain
`a8ad88a2e70790e7d2902bc9e8fa632fbe321597`; remote freshness was not rechecked.
Ticket status, generation 13 and its predecessor prefix, DSL-11 and DSL-15 are unchanged.

| Rule / remaining finding | Owner and independent evidence |
| --- | --- |
| AC 2 / exact native dispatch after an await | [Allowed native dispatch](../../../packages/learn/src/host/materials/tools/native-local-search.ts) distinguishes abandoned original authority from a live exact refusal. [Mounted command fixture](../../../tests/integration/knowledge-base-native-command.test.ts) changes the workspace during the mark ACK with the Bash signal still live; the actual registered tool returns ordinary success and the exact premark is restored. The existing unknown-upsert neighbour still refuses a live retry. |
| AC 4–5 / D5–D6 / known unwritten versus uncertain | [Part receipt](../../../packages/learn/src/host/materials/tools/local-search-results.ts) retains the acknowledged exact mark in the opening; [existing course order](../../../packages/learn/src/host/materials/service/stop-knowledge-base.ts) rechecks the original attempt, base, unchanged row and current no-upsert evidence before restoring only that row. The mounted command cases cover a native `ABORTED` embedding, a sibling learner stop before upsert, and `ABORTED_BEFORE_DISPATCH` after a learner stop while the native upsert was deferred. A lost upsert result still leaves `processing` after stop and cannot be retried. No resume, repair on restart, or 11 reconciliation is added. |
| AC 2–3 / 05 freshness versus admitted lifetime | The producer keeps the pair corroborated at admission separate from pending previews. The mounted successive-portion case advances the clock over five minutes, proves a new read-only preview refuses expired readiness, then finishes the exact original attempt's two portions and 65 indexed fragments without a fresh admission. The opening, live native turn, workspace, course, current material and exact admission checks remain in force. |
| AC 1–2 / one complete, bounded upsert | [Scoped body budget](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts) accounts for compact JSON envelope, delimiters and UTF-8 bytes point by point before retaining vectors; file decoding streams bounded ranges without a whole binary copy. [Pure byte-bound case](../../../tests/host/materials/scoped-material-file.test.ts) independently checks the exact 16 MiB boundary, a multibyte string, and one byte over. The current cap is unchanged and **not an approved product limit**. No second cap or partial write was added. A legitimate portion above this cap still needs an owner decision about supported one-request delivery. |

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes below are under
`.local/task-runs/dsh-learn-roadmap-47/g8-edges-`, with `.stdout`, `.stderr`, `.exit` stored separately.
`paths` is the TypeScript source/test set of this correction. The final focused run preceded removal
of one unused `export` keyword only; `knip-clean` checks the resulting tree.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts` with `-t 'workspace loss during'`, `-t 'learner stop'`, or `-t 'successive portions'` | Before fixes, `stale-red` denied ordinary Bash, `qualified-stop-red` left both stop marks `processing`, and `age-red` returned no handoff after expiry; all exit 1. `stop-red` separately records a missing fixture workspace registry before its correction. `stale-green` and `stop-green` pass; `behavior-first` passes seven focused native/byte cases. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-edges-coverage-final.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts` | `coverage-final`: **54 tests passed; the unchanged coverage gate failed, exit 1.** Statements 668/759 (88.01%, passes floor 87.5%), branches 483/583 (82.84%, fails floor 100%), functions 134/141 and lines 587/603. No threshold, timeout or exclusion changed. |
| `pnpm exec vitest run --project node tests/host/materials/scoped-material-file.test.ts -t 'bounds one index request'` | `bound-final` exit 0, one passed; no oversized file or vendor fixture allocated. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip` | `types-final`, `lint-final`, `format-final`, `knip-clean` exit 0. `knip-final` found the unused cap export, removed without changing the boundary. Earlier type and style failures are retained. |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | `markdown-final`, `commit-source`, `commit-receipt`; both staged diffs clean. |

No live model, vendor, Shell/OS transport, aggregate, stand, gate change or 10/11/13 work ran.
The coordinator retains the product-bound decision and keeps the integration gate open for the
remaining branch coverage; these checks do not authorize a full locked run or closure.

### G8 exact replay after Bash cancellation — 2026-12-30

Checked source `7734832a1c4e8d907bc01982aabc75edc2f5e90a`, tree
`dc945262a85dff5f0102fe97844caafe8bbafd32`, exact reviewed parent
`d7a049dc5c24ea54fa0fa41488fdcbf839ad537d`. Status is unchanged.

| Rule / remaining finding | Owner and witness |
| --- | --- |
| AC 4 / D5: cancelling only Bash before an upsert must not strand the original live operation | [Portion receipt](../../../packages/learn/src/host/materials/tools/local-search-results.ts) exposes only an acknowledged restoration. [Native continuation](../../../packages/learn/src/host/materials/tools/native-local-search.ts) leaves the old work item and its result captures closed, and allows only an explicit exact replay under the same live admission to prepare a replacement for that unwritten portion. The [existing mounted cancellation case](../../../tests/integration/knowledge-base-native-command.test.ts) verifies the same operation ID, unchanged durable operation/base and no extra Bash launch before replay, then finishes that same operation. |
| D5/D6: no new admission, automatic retry or stale/uncertain result authority | The original capture stays closed even after restoration; installation still requires the exact current admission and original qualified scope. Without the restoration ACK this exception cannot apply. Mounted stop cases replay with no handoff; the uncertain-upsert case still retains `processing` after stop. The existing native preview and operation cases remain green. |

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes are under
`.local/task-runs/dsh-learn-roadmap-47/g8-cancel-replay-` with separate `.stdout`, `.stderr`, `.exit`.
`paths` is the three changed TypeScript source/test files in the checked source.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts -t 'cancellation after the embedding body starts'` | `red` exit 1 on the reviewed code plus the extended witness: `already-applied` had no `localPortion`. |
| Same command with `-t 'cancellation after the embedding body starts\|learner stop\|unknown upsert'` (regex alternation) | `native` exit 0, four cases passed and 11 outside the filter. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-cancel-replay-coverage.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts` | `coverage` exit 1: **54 tests passed**; statements 675/766 (88.12%, passes 87.5%), branches 489/589 (83.02%, fails unchanged 100%), functions 134/141, lines 593/609. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | Checks pass; receipts `types`, `lint`, `format`, `markdown`, `commit-source`, `commit-receipt`. |

The 16 MiB product decision, unchanged branch floor and group closure remain with the coordinator.
No aggregate, stand, vendor, model or deferred 10/11/13 work ran.

### Integration boundary after the independent native-route review

- Functional evidence does not require independent OS or network attestation. The installed DSH
  `dsh-tools/lib/types/events.d.ts:7–48` and `src/contracts.ts:304–329` expose the captured native
  invocation, allowed dispatch and frozen final result. `dsh-tool-bash/src/index.ts:598–650`
  provides the canonical command outcome. An exact accepted direct command with a bound request
  and complete typed response is usable here. Ordinary stdout or a file without that correlation
  does not establish a result. The ordinary material path similarly checks [scoped bytes and
  version](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts#L138) and
  [confirms its own deciding writes](../../../packages/learn/src/host/materials/storage/material-publication.ts#L693-L711);
  it does not attest an external process.
- The original reviewers verified the corrected native dispatch and the narrow subsequent edges
  through `d76600ad`. Positive evidence is a mounted synthetic DSH dispatcher and temporary store,
  not execution of the installed Bash body or a vendor/T4 run. The latest candidate is local;
  `b3711de7` is published for review only. The focused run returned exit 1 with 54 passing tests and
  489/589 branches. The 100% floor stands; no full run, activation, merge to main or G9 was started.
- The candidate's 16 MiB ceiling is not an approved product limit. The current bounded path
  refuses a larger complete request before writing points. Keeping that ceiling requires agreement
  to the visible refusal; supporting larger portions instead requires an agreed bounded write
  rule that preserves exact acknowledgement and does not silently split or drop data. Neither
  option waives coverage or changes the live T4 gate.

### Dot's request-size decision and scoped protocol correction — 2026-12-30

Checked source `87a5f2076f2f1f24ba8b69f5aa960e699d90dee1`, tree
`8e775b2a52d15b1bdbb8c6325d441950d65b518e`, exact integrated parent
`49bf7167a84a172b17e8e69f8e6695cd2f357c37`. Ticket status, provisional generation 13, its
predecessor prefix and DSL-11/15 are unchanged. This supersedes the earlier open 16 MiB decision.

| Rule / decision | Owner and smallest evidence |
| --- | --- |
| AC 1 / D6 199–203 / [model sizing](../../../docs/contracts/creation-materials.md#процесс-модели-поиска): 1–64 ordinary fragments, adaptive embedding size, one complete upsert | Dot approved removing the arbitrary 16 MiB product cap. The pinned Qdrant 1.21.0 [configuration](https://github.com/qdrant/qdrant/blob/v1.21.0/config/config.yaml) sets `service.max_request_size_mb: 32`; the [REST validator](https://github.com/qdrant/qdrant/blob/v1.21.0/src/actix/mod.rs) applies `×1024×1024`. [Scoped file and byte budget](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts) now use that same 33,554,432-byte transport ceiling. The compact test independently accepts 16,777,217 and 33,554,432 bytes, rejects 33,554,433, and counts a multibyte character without allocating a large body. The mounted exact command case decreases its embedding batch from four to two on timeout and still writes the complete 64-fragment portion once. |
| AC 1–2 / ordinary fragment size and exact single request | [Existing point derivation](../../../packages/learn/src/host/materials/model/local-portion.ts) uses generated IDs and digests, bounded numeric metadata and no material text in the payload. For 64 ordinary points, budgeting 32 characters per finite JSON number plus its separator and 1,024 bytes per point for metadata yields at most 5,472,332 bytes including separators and envelope (under 5.3 MiB). Long whole fragments can yield many spans. [Native budgeting](../../../packages/learn/src/host/materials/tools/native-local-search.ts) counts their actual compact UTF-8 bytes incrementally and verifies the scoped body against the same ceiling. A complete request outside the pinned limit fails truthfully before upsert and preserves earlier progress; it is not split, shortened or sent to a reconfigured vendor. |
| AC 2–5 / one protocol owner and durable scope | [Raw native command/response owner](../../../packages/learn/src/host/materials/tools/native-local-search.ts) validates exact request, typed reply and inline/file point values once. [Storage-side confirmation](../../../packages/learn/src/host/materials/tools/local-search-results.ts) is bound to the exact prepared portion and accepts no raw receipt, vectors or IDs. Malformed synthetic receipts were removed from the storage seam; independent mounted cases cover wrong alias/index, truncated stdout, non-loopback challenge, wrong collection, short point body and native timeout. The storage seam still proves prior progress, stop, lost part ACK, rejected base update and deciding order. Cancellation, explicit exact replay, expiry, ordinary Bash and unknown upsert witnesses remain. |
| Shared file guard / named timing observation | The broader [scoped material fixture](../../../tests/host/materials/scoped-material-file.test.ts) exposed two prior ordinal assertions that expected a content read after authorization had already been lost. The same six conditions now move the workspace at named native resolve/stat stages and assert the resulting read count and refusal. No production scope check was removed or relaxed. |

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes are under
`.local/task-runs/dsh-learn-roadmap-47/g8-size-` with separate `.stdout`, `.stderr`, `.exit`.
`paths` is the TypeScript source/test set of this commit.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/host/materials/scoped-material-file.test.ts -t 'above 16 MiB'` | `red` exit 1 on the reviewed code plus the extended assertion (16,777,217 bytes refused); `green` exit 0. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results,scoped-material-file},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-size-coverage-final.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts tests/host/materials/scoped-material-file.test.ts` | `coverage-final`: **122 tests passed, gate exit 1**. Statements 821/893 (91.93%, passes), branches 605/686 (88.19%, fails the unchanged 100%), functions 161/167, lines 689/701. `changed-coverage` first failed the two ordinal workspace fixture assertions before correction. `comparable` first measured 466/548 branches with 55 passing tests and exit 1. Extracting the same four owners from final LCOV gives 465/540 (86.11%), 75 unobserved arms versus 100 on the reviewed candidate. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip` | `types-final`, `lint-final`, `format-final`, `knip-final` all exit 0. Earlier lint found doc-param naming and fixture complexity; the receipts are retained. |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | Checks pass: `markdown-final`, `commit-source`, `commit-receipt`. |

The final LCOV remaining arms include normalized-vs-final result replacement and competing or
revoked native reservations in the adapter (331/377), exact command grammar and malformed/truncated
foreground DTO arms (46/57), and independent missing/damaged/stale course, admission or stored part
decisions in preparation/publication (75/90 and 13/16). The shared file owner has 140/146 branches;
its residuals include stale resolution and post-read checks plus the exact upsert-path FS and size
refusals. These are live trust boundaries, not removable duplicate validation. Reaching the unchanged
100% floor would need additional explicitly owned native policy, malformed projection and repository
fault witnesses across those paths; it is not evidenced by the bounded route cases here. No coverage
cutoff, timeout or exclusion was changed. No aggregate, stand, Bash OS execution, vendor,
real model, deployment, or 10/11/13 work ran; the coordinator keeps G8 open on coverage only.

### Native step contention and owned trust boundaries — 2026-12-30

Checked source `2d26a50af198e36af8586266e329ce405bc0902c`, tree
`49a0a9ff4f6b92387cd597d6201e20809d183f44`, exact integrated parent
`daf924767104323becff66381a0c15d2f7ab4ecc`. Status, pinned REST ceiling, generation and all
coverage floors remain unchanged.

| Rule / finding | Owner and witness |
| --- | --- |
| AC 1–2 / D6: a stale overlapping call cannot consume a later step | [Native command capture](../../../packages/learn/src/host/materials/tools/native-local-search.ts) retains the expected embedding offset/batch and collection phase/index through the native reservation and frozen result. The mounted overlap case holds one real dispatcher result during policy finalization and competes both while busy and just before its release. The old keyword-index and embedding requests no longer dispatch a body once the first command progresses. The same witness checks a timeout changing the allowed batch without changing its offset, then finishes the exact expected points. |
| AC 2, 4–5: final policy text or DTO replacement does not make an unconfirmed write safe | Mounted native cases replace an incomplete result with a success-looking final value, lose a normalized reply in a downstream wrapper, and acknowledge a stop after actual body entry but before result finalization. Each withholds publication/retry after an uncertain point write. An embedding tool error before a point write is a real failed, resettable portion; absent create/index ACK or incompatible collection geometry cannot enter embedding. `@deepseek-ai/dsh-tools` `src/contracts.ts:311–323,487–495` and `src/pipeline.ts:191–205,612–650` supply the installed rc.4 policy semantics. Context7 returned a quota error; no remote documentation was used for this SDK boundary. |
| AC 2–5: release only independently current ownership | [Exact operation seam](../../../tests/integration/knowledge-base-operations.test.ts) distinguishes a wrong preview/Session, missing result, a damaged result after acquisition, changed result pins, a duplicate reservation and loss of the material basis after the acknowledged part write. Counts and final publication do not advance under the stale basis. The [mounted file case](../../../tests/integration/knowledge-base-native-command.test.ts) refuses an unrelated filename and an oversized body before content read, and cannot publish or retry if the same named file changes bytes after actual dispatch. |
| AC 2: Bash syntax and native DTO bounds are local policy, not vendor behavior | [Command seam](../../../tests/host/materials/native-local-search-command.test.ts) groups the documented invocation/target/size restrictions and incomplete or ambiguous result classifications with literal fixtures. The existing mounted route supplies positive native evidence. The command owner reaches 57/57 branches in the final report. |

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes are under
`.local/task-runs/dsh-learn-roadmap-47/g8-trust-` with separate `.stdout`, `.stderr`, `.exit`.
`paths` is the five changed TypeScript source/test paths of the checked source.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts -t 'overlapping embedding capture'` | `offset-red` exit 1 proved stale embedding body entry before the guard; `index-red` exit 1 proved stale index body entry after adding the competing setup step. `native-first` independently passed the first embedding/policy correction. A subsequent `targeted` run exposed a test barrier that also held the competing refusal; the fixture now holds only the first finalization, without changing test timeouts. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results,scoped-material-file},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-trust-coverage-final.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts tests/host/materials/{native-local-search-command,scoped-material-file}.test.ts` | `coverage-final`: **145 tests passed; gate exit 1.** Statements 853/895 (95.30%), branches 644/691 (93.19%; floor remains 100%), functions 164/170 and lines 695/703. The earlier `coverage` run was 640/693 with 141 passing tests; `coverage-third` was 641/691 with 142 passing tests. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip`; `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | Checks pass: `types-final`, `lint-final`, `format-final`, `knip-final`, `markdown-final`, `commit-source`, `commit-receipt`. Earlier type errors involved narrowed fixture objects captured by a hoisted function; the final fixture keeps the same assertions. |

**Remaining branches.** The measured owner counts are native adapter 348/382, command decoder
57/57, prepared results 86/90, publisher 13/16, and scoped files 140/146. Still testable examples
include authority changing in the second authorization suspension at `native-local-search.ts:215`,
additional probe denial classifications at `301`, `317`, `329`, `347`, and canonical path versus
post-read workspace/version failures at `scoped-material-file.ts:358–365`. The full oversized
encoded-vector failure arm at `native-local-search.ts:497` is not a second file-size test; the compact
byte-bound seam already proves the pinned ceiling without constructing a huge native response.
Some defensive arms cannot be reached by simply driving an ordinary supported call: for example,
`native-local-search.ts:743–752` rejects a substituted private Session/opening pin already bound
by the one opening's composition (the turn/workspace/basis checks still protect real races), and
deleting an admitted planned part is refused in
`knowledge-base-records.ts:283–305,337–348` before the publisher at
`publish-knowledge-base-portion.ts:41` can see a missing joined row. The null-model arm in native
probe preparation was genuinely redundant and is now excluded by the `knowledgeBaseBasis` selected
overload, without weakening any nullable observation lookup. Remaining scoped faults can be pursued
individually; this receipt does not claim that all 47 are impossible or that the gate passes.

No aggregate, stand, Bash OS execution, vendor, real model, publish, or 10/11/13 work ran. The
coordinator keeps G8 open for the 100% floor and routes the contention delta for targeted review.

### Bounded follow-up on the remaining branch gate — 2026-12-30

Checked source `94c4ad6d8725952827c72f81d378d974ba55088d`, tree
`5ea3a35e87bc036fc626ac362d2c0165e8eb16c1`, exact integrated parent
`65a735561052e9143cd6a82e9a919bf742e8205a`. Status, product size, scope, generation and all
coverage floors remain unchanged.

| Rule / trust boundary | Owner and witness |
| --- | --- |
| AC 2 / native authorization lost after helper ACK | The [mounted dispatcher fixture](../../../tests/integration/knowledge-base-native-command.test.ts) lets the private scope change after the dispatch helper checks it and before native entry. The live Bash signal still allows the ordinary body, but the original result consumer is not called and its reservation is released. The mounted command also stays ordinary when another exact failed embedding is settling. |
| AC 2–3 / independent probe evidence | The same sequence refuses anonymous success, a malformed control vector, a shared model/store port, a mismatch in admitted collection or point provenance, and unacknowledged cleanup. A wrong alias or destination cannot start a real portion. Failed probes leave preview unqualified and create no part rows. |
| AC 4–5 / real premark and queued ownership | The mounted native cases distinguish a definitely rejected mark before launch from a visible mark with lost ACK. Neither invokes the Bash body or retries the mark; the uncertain row is preserved. The [exact course queue fixture](../../../tests/integration/knowledge-base-operations.test.ts) moves workspace authority while the mark is waiting for its course slot and then attempts a second prepared mark on the same live part. No stale or competing capture decides the row. |
| AC 2, 4 / scoped file and bonded upsert ACK | The [scoped file fixture](../../../tests/host/materials/scoped-material-file.test.ts) proves no content escapes missing authority or service, canonical placement mismatch, loss between bounded windows, and root/version changes after read. A root changed after capture is not resolved at all. The mounted route additionally rejects wrong file point content and an `acknowledged` but not `completed` upsert. Inline and file results now share one completed-ACK predicate; the file still needs the exact scoped after-read evidence. |

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes are under
`.local/task-runs/dsh-learn-roadmap-47/g8-gate-tail-`, with `.stdout`, `.stderr`, `.exit` stored separately.
`paths` is the four changed TypeScript source/test paths of the checked source.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts tests/host/materials/scoped-material-file.test.ts -t 'probe\|authorized native entry\|processing mark\|discards an ordinary upsert body'` (regex alternation) | `selected` exit 0, 12 passed and 91 outside the filter. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results,scoped-material-file},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-gate-tail-coverage-queued.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts tests/host/materials/{native-local-search-command,scoped-material-file}.test.ts` | `coverage-queued`: **159 tests passed; the gate failed, exit 1.** Statements 871/894 (97.42%), branches 663/690 (96.08%; unchanged 100% floor), functions 164/170 and lines 699/703. The earlier checkpoints were 657/691 (`coverage-final`) and 660/690 (`coverage-ack`). |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip`; `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | Checks pass: `types-queued`, `lint-queued`, `format-queued`, `knip-queued`, `markdown-queued`, `commit-source`, `commit-receipt`. |

**Remaining (27 arms).** Measured owner counts: native observer 359/381, command 57/57, prepared
results 88/90, publisher 13/16, scoped file 146/146. Useful still-testable next work is specific:

- Race the exact stopped/changed admission against a complete native reply between result capture
  and the deciding queue, and race a fresh preview against handoff installation
  (`native-local-search.ts:541,882–919`, `local-search-results.ts:85`). This requires an owned
  boundary to pause a mounted observation there, not a pure parser variation.
- Cover a failed hold becoming stale before refusal, and a second replay while an earlier
  exact handoff has all vectors but no upsert (`native-local-search.ts:628,650–679,767,868`).
  Also exercise bad file JSON versus a different live request during admission/probing
  (`native-local-search.ts:587–621,687–691,793–805`).
- The compact size witness proves the 32 MiB arithmetic; end-to-end entry into the over-limit
  result path at `native-local-search.ts:411,497` needs a separately bounded fixture with enough
  legitimate spans to exceed the limit. No oversized vendor fixture was allocated in this pass.

Private impossible states in the supported path are distinct from those testable races. A prepared
point is paired with each admitted input, and native capture validates the exact remaining input
window and vector count before append (`native-local-search.ts:408,475–492`); the missing-point
arm requires a contradictory Work object. An out-of-range index while the phase stays `indexes`
(`native-local-search.ts:451–458`) requires altering the private phase/ordinal after each successful
last index already selects `ready`. The established readiness sequence constructs both endpoints
before it can set `observedAt` (`native-local-search.ts:297–362,739,819`). The same opening's
composition binds the Session and opening checked at `native-local-search.ts:752–759`; unlike a
legitimate turn/workspace/basis race, replacing that private authority would require bypassing
composition. The record join checks all admitted numbered rows before calling the publisher
(`knowledge-base-records.ts:263–305,337–348`); a missing row at
`publish-knowledge-base-portion.ts:41` is not a normal joined input. Preserving the explicit
refusals is safer than weakening the checks or constructing contradictory records to force counters.
The exact remaining typed joins and pause seams would need a separate bounded design pass.

No aggregate, stand, Bash OS execution, vendor, real model, publish, or 10/11/13 work ran. G8 remains
open; these receipts do not substitute for the unchanged 100% gate.

### Typed native evidence and exact deciding join — 2026-12-30

Checked source `daa44757632b51f579b78be0a9074e137cfe6a61`, tree
`9d74191950a7357f1dea77641c80da0aa5724a54`, exact integrated parent
`81eeb5d147152461111827581f24427f1914fcd3`. Status, public wire, storage generation, configured
pair and request/coverage floors are unchanged.

| Rule / ownership | Witness |
| --- | --- |
| AC 1–3 / exact native provenance and readiness | [Prepared passages](../../../packages/learn/src/host/materials/model/local-portion.ts) keep span and point in one internal record; the native decoder pairs the accepted index/vector with its original slot before accumulation. The supplemental model-facing `inputs` and `points` fields are unchanged. The native collection phase identifies its exact payload index, not a separate ordinal. A finished control probe carries both qualified endpoints, and the storage opening is bound by composition rather than supplied separately to the native producer. The mounted exact sequence, competing setup/embedding and the unchanged long-fragment/workspace witnesses pass. Wrong collection and wrong index phase pass through as ordinary Bash and do not advance the admitted recipe. |
| AC 2, 4–5 / real corruption and deciding ownership | The [course-queue consumer](../../../packages/learn/src/host/materials/tools/local-search-results.ts) selects the exact joined pending or already confirmed part once before the [publication writer](../../../packages/learn/src/host/materials/service/publish-knowledge-base-portion.ts). Missing persisted part and an inconsistent fragment sequence fail before progress. The two queue witnesses hold a real stop ahead of publication/preparation: the native upsert was dispatched and its body was checked again, but the now-stopped admission cannot publish. Already confirmed part replay retains the existing separately acknowledged base update. Publisher coverage is 8/8 branches. |
| AC 2, 4 / no manufactured write or handoff | The [mounted fixture](../../../tests/integration/knowledge-base-native-command.test.ts) sends malformed JSON in the actual indicated workspace file, and checks that holding all vectors before any upsert does not advance the handoff. A failed operation does not reacquire its old embedding. The [existing byte owner fixture](../../../tests/host/materials/scoped-material-file.test.ts) uses one sparse finite vector with a scientific-notation value to measure the last actual byte and one-byte refusal at 32 MiB without allocating a large request. |

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes are under
`.local/task-runs/dsh-learn-roadmap-47/g8-own-final-`, with `.stdout`, `.stderr`, `.exit` stored separately.
`paths` is the nine changed TypeScript source/test paths of the checked source.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-{native-command,operations}.test.ts -t 'overlapping embedding capture\|successive portions\|owned planned part missing\|without changing whole saved fragments\|handles exact internal'` | `refined` exit 0, 10 passed. `races` exit 0, six additional focused queue, wire and sparse-size witnesses. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results,scoped-material-file},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-own-final-selected-coverage.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts tests/host/materials/{native-local-search-command,scoped-material-file}.test.ts` | `selected-coverage`: **162 tests passed; the gate failed, exit 1.** Statements 888/898 (98.88%), branches 666/678 (98.23%, unchanged 100% floor), functions 165/170 and lines 713/715. The same final source results were measured by `coverage-joined`. The experimental unified handoff closure was not retained: it made first/successive replay policy less direct and fell to 659/675 (`coverage-pinned`); no diagnostics or thresholds were changed. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip`; `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | Checks pass: `types-joined`, `selected-lint`, `selected-format`, `knip-joined`, `markdown-selected`, `commit-source`, `commit-receipt`. |

**Remaining (12 arms).** Measured owner counts: native observer 356/367, command 57/57, prepared
results 99/100, publisher 8/8, scoped file 146/146. The final LCOV distinguishes these boundaries:

- `native-local-search.ts:425,527`: to enter the full mounted product failure, verified vectors
  for valid admitted spans must cumulatively exceed 33,554,432 encoded bytes. The exact sparse
  inline byte-budget arithmetic is independently covered, but cannot create that native failure
  without substantial actual output or a synthetic prefilled Build and bypass of admission. This
  pass neither lowers the bound, adds a test injection API, nor runs a huge transport fixture.
- `native-local-search.ts:346` depends on incompatible private probe state: stage 4 requires the
  earlier model ownership and vector callbacks to succeed. Its removal needs typing those earlier
  phases together, not a mock store claiming a successful native probe with neither fact.
- `native-local-search.ts:658,890,904,916,941`: refusal or handoff authority can disappear across
  concurrent scope/turn changes or a distinct exact address. Existing positive and negative cases
  cover single controlled waits; the residual arms require controlled competing G7 admissions or
  liveness transitions during installation. A single pre-read continuation capture did not safely
  simplify those distinctions without replacing several existing guards and was dropped.
- `local-search-results.ts:140` is a closed last dispatch guard when the same exact prepared part
  disappears from the current actionable join. A correctly tracked successful native result already
  owns the marked part; persisted disappearance is independently refused in the records join. The
  private last guard is retained; bypassing the producer with an unmarked success would not prove
  the owned native contract.

No aggregate, stand, Bash OS execution, vendor, real model, publish, or 10/11/13 work ran. G8 remains
open; the exact branch floor is not replaced by these scoped results.

### Final same-scope branch floor — 2026-12-30

Checked source `bde2519b332ce2220e8f3e716acaab06e2d01bcd`, tree
`8680d0ae304363bafec5cda944b8ce5f18693dbd`, exact integrated parent
`4a8bd32023738011611325d900e5723978a0569c`. Ticket status, public wire, preparation/sizing
policy, generation and all coverage floors are unchanged. This supersedes the earlier 12-arm gap.

| Rule / ownership | Final independently observable witness |
| --- | --- |
| AC 2–3 / owned pair qualification | [Probe progression](../../../packages/learn/src/host/materials/tools/native-local-search.ts) now carries the preceding authorization in the current typed step, not in unrelated optional fields behind a numeric stage. The authenticated store step necessarily has its model endpoint and observed control vector. Before settling the exact step, the native observer requires the same current step identity. Mounted cases reject the wrong port/header, foreign probe collection or payload, missing collection/point/cleanup ACK, and still admit the exact supported pair. |
| AC 1, 4 / actual complete-request overflow | The [mounted native fixture](../../../tests/integration/knowledge-base-native-command.test.ts) admits one whole fenced fragment split into 548 spans. It streams ordinary native foreground projections with finite 2,560-value vectors, each serialized stdout below the existing 64,000-byte bound. The fixture reuses the bounded response representation, does not allocate or write an oversized request body, and exercises the real accumulated >32 MiB failure: the operation fails with the owned size reason, the exact part resets and no upsert/body read occurs. It runs in about 3–4 seconds with coverage, within the unchanged test timeout. The earlier compact byte-bound fixture remains a separate exact-limit witness. |
| AC 2, 4–5 / real liveness and deciding ownership | The same mounted fixture moves workspace authority after the verified material handoff read; the canonical `applied` answer survives but no handoff is installed. Fresh different previews report `already-applied` without handoff or write, before and after a known cancellation; exact original replay still works. A competing exact request cannot disguise the first upsert's canonical `ABORTED_BEFORE_DISPATCH`; neither body enters and the exact marked row is restored. A valid older persisted premark returned before an otherwise successful native reply cannot advance counts or authorize a retry. The [course queue fixture](../../../tests/integration/knowledge-base-operations.test.ts) separately passes a genuinely prepared part to a native observer without qualified pair facts and obtains no installed handoff. |

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes are under
`.local/task-runs/dsh-learn-roadmap-47/g8-last-`, with `.stdout`, `.stderr`, `.exit` stored separately.
`paths` is the three changed TypeScript source/test paths of the checked source.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts -t 'complete points exceed the pinned REST ceiling'` | `oversize-native` first exited 1 because the fixture attempted another embedding while terminal failure was settling. The corrected fixture observes the actual stored size failure and no upsert, not acceptance of another command. The unchanged timeout is recorded in the final run. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{tools/{native-local-search,native-local-search-command,local-search-results,scoped-material-file},service/publish-knowledge-base-portion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-last-checked-coverage.report tests/integration/knowledge-base-{native-command,operations,preview}.test.ts tests/host/materials/{native-local-search-command,scoped-material-file}.test.ts` | `checked-coverage` **exit 0; 168 passed; all 681/681 branches, 893/894 statements, 166/171 functions, 713/713 lines**. `measured` and `timing-native` preserve the 7-arm and 2-arm earlier misses, respectively; `final-coverage` also passed coverage before a lint-only fixture correction. No cutoff, timeout, configuration or exclusion was changed. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip`; `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | Checks pass: `final-types`, `checked-lint`, `checked-format`, `final-knip`, `markdown-checked`, `commit-source`, `commit-receipt`. Earlier scoped lint failures were fixture readability/return-await findings, not changed production behavior. |

No aggregate, stand, Bash OS execution, vendor, real model, publish, or 10/11/13 work ran. The scoped
gate now passes; the coordinator owns targeted recheck and any subsequent locked aggregate.

- 2026-12-30 — Independent Standards and Spec reviewed `cd200767..b3711de7`, then checked their
  findings on the successive corrections through `91d3ec31`. No open findings. Dot's request-size
  decision removed the arbitrary 16 MiB ceiling without splitting the approved one-request upsert;
  the last native test demonstrates the genuine pinned REST-limit refusal. Latest focused receipt:
  168 passed, 681/681 branches, exit 0. The false premise that functional observation requires
  per-process OS attestation was superseded; no additional grant or proof service was introduced.
  Host wiring changed, but no live stand activation was run at the owner's instruction. The
  controlled native evidence is not a stand activation receipt or a T4 vendor/quality result.

### First locked aggregate and exact global coverage delta — 2026-12-30

The coordinator's first two-worker `pnpm run check` on the tested G8 tree before bookkeeping
`edc51259591efa79e17d0a322995bc20e4128bef` passed typecheck, lint, formatting and build.
All 154 test files passed (3,299 tests passed, 3 skipped); the unchanged global branch floor alone
failed, 11,384/11,408 (99.78%), exit 1. The offline stand test stage was not reached. Original
`aggregate.stdout`, `aggregate.stderr`, `aggregate.exit`, `aggregate-uncovered.lcov` remain in the
coordinator's `.local/task-runs/dsh-learn-roadmap-47/group-8/` directory.

Checked correction source `9b7cc3abf23eee22c4eb7fccdd7c8e5798c13348`, tree
`64eaac433086898a5d0259d207791f9be2c3a1dd`, exact integrated parent
`edc51259591efa79e17d0a322995bc20e4128bef`. Status, public wire, generation, DSL-11/15,
pinned 32 MiB request, and all test/coverage floors remain unchanged.

| Original aggregate misses | Bounded correction or evidence |
| --- | --- |
| Host `index.ts:713` | [Native adapter](../../../packages/learn/src/host/materials/tools/native-local-search.ts) now carries the already checked direct Bash agent in its private typed capture; composition no longer checks that impossible missing agent twice. The direct-source gate's measured arms remain covered. |
| `course-tool-answer.ts:192,194`; material facade `:171` | [Answer owner](../../../packages/learn/src/host/library/tools/course-tool-answer.ts) checks the total original-plus-supplemental frame once before creating it. A mounted canonical reply admits 16 escaped passages but reduces the first untouched supplemental window to four; the complete original-plus-supplemental frame remains below 40,000 characters. Existing plain and larger cases still complete. |
| Material facade `:158,184,277,312` | The [mounted route](../../../tests/integration/knowledge-base-native-command.test.ts) distinguishes no workspace at native dispatch or preview, registry authority loss after the result read and the two native turn checks, and caller cancellation before delivery. No stale evidence is released; the lost registry branch is directly measured with one positive and one negative final lookup. |
| `local-portion.ts:35` (four arms), `:41,58,90,98,123` | [Unicode preparation](../../../packages/learn/src/host/materials/model/local-portion.ts) checks the actual adjacent punctuation and whitespace as one pair; the caller enters this search only with both character positions present. The [existing portion fixture](../../../tests/integration/knowledge-base-operations.test.ts) checks Unicode spans and rejects absent source, empty verified text, and a wrong result position. The whole code-fragment native witness continues to cover newline splitting. A validated portion range contains a fragment; each empty or inconsistent fragment is refused earlier, so the redundant final empty-plan guard is gone. |
| Start `:316`; stop/executor `:266,267,270,271,380`; records `:459` | Fresh Start after a stopped, uncertain upsert refuses without retry. Actual observed native records cannot restore a mark after a replacement executor, withdrawn course, newer acknowledged attempt, or changed joined result pins. The existing per-course queue fixture also loses the original admission basis after an acknowledged part; later base/operation writes do not occur. An unchanged partial projection writes no duplicate base record. |

Correction receipts use `PATH=/home/harness/.local/bin:$PATH`. Suffixes are under
`.local/task-runs/dsh-learn-roadmap-47/g8-global-pins-`; stdout, stderr and exit status are separate.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/{index,library/tools/course-tool-answer,materials/{index,model/local-portion,tools/native-local-search,service/{start-knowledge-base,stop-knowledge-base},storage/knowledge-base-records}}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-global-pins-scoped-second.report tests/integration/knowledge-base-{native-command,operations}.test.ts` | `scoped-second`: 81 passed, 730/858 branches across these shared owners, exit 1 on unselected existing branches. `scoped-first` records two corrected fixture expectations (four escaped spans fit, and the partial base was not yet synchronized). |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/index.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g8-global-pins-timing.report tests/integration/knowledge-base-native-command.test.ts -t 'registry loss before installed handoff'` | `timing`: one passed; standalone threshold exit 1, but the exact previously missed `materials/index.ts:158` reaches both arms. `registry-trace` distinguishes the earlier native executor admission checks from the final release-side lookup. |
| Merge the above two LCOV results for only the original miss positions, mapping changed lines to replacement predicates | `exact-24` exit 0: **24/24 accounted for**, 16 directly hit, seven replaced by measured guards, one proved redundant by the earlier validated range/text checks. Both arms of the combined frame bound and the Unicode punctuation predicate are independently observed. This is not a second aggregate result. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip`; `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/09-publish-a-confirmed-local-portion.md`; staged `git diff --check`; both names through `pnpm run lint:commit` | Checks pass: `timing-types`, `lint-final`, `format-final`, `knip-final`, `markdown-final`, `commit-source`, `commit-receipt`. `paths` is the seven corrected TypeScript source/test paths. |

The same reviewers should check this delta. The coordinator alone reruns the locked aggregate;
this correction ran no aggregate, stand, Bash OS execution, vendor, live model, push, or G9 work.

- 2026-12-30 — Resolved with G8. Standards and Spec closed the aggregate repair on `93c5f942`;
  the [corrected locked check](../map.md#group-8-check-receipts) passed with unchanged floors.
  Controlled native execution proves the ordinary producer and exact publication path; the
  installed Bash body and live vendor/T4 benchmark were not run. No G9 work or live activation.

### Whole-Task Standards G8 and Spec D5 corrections — 2026-12-31

| Rule checked again | Owner and mounted native witness |
| --- | --- |
| AC 1/4; D5–D6, exact release after acknowledgement | [Materials](../../../packages/learn/src/host/materials/index.ts) checks the original handoff again after framing and yielding. `turn ends during portion framing` cooperatively ends that actual turn with the same Session, workspace and un-aborted caller signal. The acknowledged `applied` answer survives without `localPortion`. The existing installation/withdrawal neighbours still pass. |
| AC 4/5; D5, definite authenticated refusal, truthful failure and preserved prior work | [Native command acceptance](../../../packages/learn/src/host/materials/tools/native-local-search.ts) recognizes the exact tagged [Qdrant pre-handler refusals](https://github.com/qdrant/qdrant/blob/v1.21.0/src/actix/auth.rs), not a generic HTTP failure or malformed result. The [existing deciding writer](../../../packages/learn/src/host/materials/service/publish-knowledge-base-portion.ts) clears only the exact marked, definitely unwritten part. Mounted `upsert refused by authentication`, `upsert forbidden by authentication` and `marked row rolled back before upsert refusal` distinguish both rejections and the lost live-row boundary. |
| AC 2/4/5; D5–D6, positive storage evidence is not proof of no effect | The tagged [HTTP mapping](https://github.com/qdrant/qdrant/blob/v1.21.0/src/actix/helpers.rs), [response type](https://github.com/qdrant/qdrant/blob/v1.21.0/lib/api/src/rest/models.rs) and [sequential batch owner](https://github.com/qdrant/qdrant/blob/v1.21.0/src/common/update.rs) establish `507` with the typed storage error, not atomicity. `upsert reports insufficient storage` sets `storage-error` and keeps `processing`; exact stale replay cannot dispatch. Malformed storage, generic disk diagnostic, timeout after dispatch and incomplete/unknown mixed replies do not decide or reset the part. Only sanitized classified detail is persisted. |

Private evidence: `.local/task-runs/dsh-learn-roadmap-47/final-review-fixes/` in the correction
worktree. `g8-red2` and `d5-red` failed before production correction; `g8-green` and `d5-green`
retain their focused reruns. `correction.md` and `candidate.meta` give the exact final selection,
runtime and tree, receipts and LCOV. The prior acceptance-rule rows apply to unchanged behavior.
No ticket status, generation, public contract, approval, model or stand changed.

Final runtime `b2ef7b1a1ab149ebb4ac492d6f3bce2c63adb2a2`, parent `ccf8ff6fba430cd3e7993a5014961fe4b7069339`:
`selected-r8` used the existing node Vitest project and V8 floors over the 11 changed owners and
25 selected suites; **766 passed, 1,545/1,545 branches, exit 0**. Its exact command, stdout, stderr,
exit and `coverage-r8/lcov.info` are separate. Earlier non-passing verification and fixture attempts
remain in the receipt directory; the scoped run does not replace the coordinator's aggregate gate.
