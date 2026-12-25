# 23: Supply native observations to the existing check driver

**Blocked by:** Approval of the measured remainder below. Group 6 prerequisite for [10](10-profile-readiness.md); independent of [22](22-named-install-failures.md).

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs

- `spec.md:37–40,44–48` (under `.scratch/dsh-learn-roadmap-56/`) and `docs/contracts/exercises.md:2844–2865,2903–2916,3008–3014` — existing lifecycle, exact ownership and outcome priority.
- `docker-engine.ts:15–68`, `owned-objects.ts:7–50`, `proof-start.ts:13–26`, `proof-operation.ts:20–44`, `local-server.ts:26–60` (`packages/learn/src/host/practice/service/runner/`). Only Engine availability is implemented; the listener accepts an injected handler. Use only narrowly cited official Docker CLI or matching Engine-source excerpts needed to establish an observation; keep commands and inputs server-owned.

## Expected changes

- `docker-engine.ts`, proposed adjacent `docker-check-adapter.ts` and `docker-check-streams.ts`, plus `tests/host/practice/docker-check-adapter.test.ts`. Use the existing driver interface and ordinary Docker facilities; no new API, custom transport, extra privilege, host diagnostic or caller-selected input. Own the native driver, not `install-profile` state, product startup or image removal. Forecast against 300 changed lines, at most six approved files, ten full reads, 40,000 document bytes and 69 lines per production file. Measure before editing; stop with the smallest evidenced residual if the native responsibilities do not fit. Do not write a fail-only placeholder.

## Acceptance criteria

- [ ] Substituted command/stream tests prove exact create/start/exit/cleanup identity, bounded attach before start, preserved stream bounds, and no mutation of foreign objects. Preserve current lifecycle, cleanup obligations and priority. Image download and install coordination stay in 10; renewing proof and removal stay in 11/12 respectively.
- [ ] Source-backed handling supplies only effective, bounded scoped Engine observations, including private IPC before fixture action, and a causal deadline-stop receipt only when the exact container's termination is attributable to that action and not OOM. Requested settings, successful stop status, absence and exit code alone are not evidence. Substituted tests cover attributable, missing, mismatched and ambiguous observations. If ordinary facilities do not provide a defensible positive signal, report that exact gap instead of hard-coding success or permanently wiring a fail-only path.
- [ ] No physical Docker, live stand, fixture execution or learner code. Full combined check using stubs; exact-engine physical validation remains the authorized product check. Wiring into the install handler stays in 10, and the optional execution build and its deployment remain Task 31.

## Comments

- 2026-12-25 UTC — Resolved with `7887fbe`, `e1f304f`, the tested 24–28 slices and [reviewed corrections](../map.md#group-6-verification-and-review). Exact owned lifecycle, active-instance create reconciliation and bounded native observations are used by 10. Persistent restart reconciliation remains in 12.

- 2026-12-25 UTC — The approved implementation preserved read-only exact ID/mark and bounded runtime-state decoding at `7887fbe1a93c2fbffa353f5210cfafac6ee24a7b`, three files, +128/−2. Its local head `02b988d70a769a65de74e7db7c973b60f443abf6` includes 22 and passed 583 main tests, 31 offline helpers and 756/756 branches. No native mutation or production wiring. Keep the candidate unmerged and the worktree/logs intact.
- 2026-12-25 UTC — The approved follow-up added exactly one bounded create and reconciliation of an unknown response using both ownership marks (`e1f304ff87dbc29d7bcf3bad040ad2717692112a`). Pending state prevents duplicate creation within the current adapter instance; it is not restart recovery or an atomic guard against independent administrator actions. Preserve unmerged head `92cd3e7dfae8a5a961beb4a44d4aed531a06a528`: 292 changed lines in four files total, 593 main tests, 31 offline helpers and 782/782 branches. With eight lines left, the first independent remainder is [24](24-native-check-streams.md). IPC authorization, owned stop/removal with deadline attribution and persistent reconciliation remain unimplemented; do not wire 10.

## Measured remainder

1. **Exact lifecycle.** [Engine 29.1.3 identity resolution](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/container.go#L39-L55) does not give a separate inspect and later action an exact-identity guarantee. First verify whether the existing ordinary Engine facilities can guarantee exact owned actions and account for a missing create response. Require substituted tests for unresolved create, changed identity and absent object; no external mutation until the contract is supported. Preserve bounded attach/drain/start/exit and targeted cleanup.
2. **IPC authorization timing.** `proof-start.ts:13–26` currently decides permission before start. [Inspect](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/inspect.go#L85-L88) reports stored settings; the [Engine applies namespace mode at start](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/oci_linux.go#L275-L307). Propose moving the existing authorization to confirmed running, before fixture action, over the same bounded stream. Unknown or mismatched identity/configuration must not authorize; post-run checks and container-local corroboration remain required. No host comparison or new transport.
3. **Deadline attribution.** [Engine stop](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/stop.go#L75-L102) can succeed without causing termination. Establish a source-backed receipt through the existing stop seam that distinguishes actual signal termination of the exact fixed fixture from normal exit, no-op and OOM. No acknowledgement or exit code alone. Require both the positive and negative substituted cases, or leave 23 blocked if no defensible positive signal exists.

Use only the linked source ranges and the current `docker-engine.ts:15–42`, `owned-objects.ts:21–50`, `proof-start.ts:13–26` and exact affected tests. Candidate owners: `docker-check-adapter.ts`, `docker-check-streams.ts`, `proof-start.ts` and `docker-engine.ts` under the runner directory, and `tests/host/practice/docker-check-adapter.test.ts`. Measure any additional path before editing; apply 300 changed lines, six files, ten full reads, 40,000 implementation document bytes and 69 lines per production file. This is a feasibility gate, not evidence that these guarantees or sizes already fit. Keep 10 blocked until full substituted check and scope verification, with physical validation deferred.
