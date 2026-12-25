# 23: Supply native observations to the existing check driver

**Blocked by:** Dot's direct approval. Group 6 prerequisite for [10](10-profile-readiness.md); independent of [22](22-named-install-failures.md).

**Status:** ready-for-agent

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
