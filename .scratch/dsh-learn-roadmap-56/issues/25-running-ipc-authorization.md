# 25: Authorize fixture IPC after confirmed owned start

**Blocked by:** Dot's direct approval. Start from exact unmerged [24](24-native-check-streams.md) candidate `d6b7ad61ab5be11396f9ac22ddc9489913c81dc4`. Preserve [23](23-native-check-adapter.md) and [22](22-named-install-failures.md) ancestry. Does not unblock 10 by itself.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `docs/contracts/exercises.md:2856–2865`, `spec.md:38–40` (under `.scratch/dsh-learn-roadmap-56/`), [Docker IPC modes](https://docs.docker.com/reference/cli/docker/container/run/#ipc-settings---ipc) and [Engine 29.1.3 namespace setup](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/oci_linux.go#L275-L307). An Engine-reported mode is not proof before confirmed start or without fixture corroboration.
- At the candidate, `proof-start.ts:13–38`, `proof-operation.ts:20–44`, `docker-engine.ts:29–43` and `docker-check-streams.ts:32–65`; read only affected definitions and paired tests. Runner sources are in `packages/learn/src/host/practice/service/runner/`.
- Write only `proof-start.ts`, `docker-engine.ts`, `docker-check-adapter.ts`, `docker-check-streams.ts`, `tests/host/practice/resource-proof.test.ts` and `tests/host/practice/docker-check-streams.test.ts`. Hard caps: 300 changed lines, these six paths, ten full source reads, 40,000 implementation document bytes and 69 lines per production file. Measure before editing. No new transport, method, privilege or host inspector.

## Acceptance criteria

- [ ] Delay the existing bounded stdin authorization until the exact owned container is confirmed running and scoped Engine observations support private IPC without host sharing. Missing, mismatched, unconfirmed or failed start yields no authorization. Use the same stream and token; ordinary input remains unchanged. No check of host process identities or namespace handles.
- [ ] Keep bounded input, output and late-drain behavior. Credit the fixture IPC result only with the existing post-run ownership check and live local corroboration. Substituted regressions assert positive ordering, mismatched identity, missing evidence, early exit or abort, and no token on a failed gate. Full check without real Docker, fixture execution or stand.
- [ ] Keep the candidate unmerged. Exact owned stop/removal, a causal deadline receipt and restart reconciliation stay outside this slice. No readiness wiring or physical proof claim.

## Comments

- 2026-12-25 UTC — Resolved with `07dce08` and the [reviewed Group 6 integration](../map.md#group-6-verification-and-review). The same bounded stdin authorizes IPC only after confirmed owned start.

- 2026-12-25 UTC — Local candidate `07dce0834737f16ad12b886ffa80782308edf5b9` over exact `d6b7ad61ab5be11396f9ac22ddc9489913c81dc4`: six files, +165/−36. Full check passed with 626 main tests, 31 offline helpers and 813/813 branches. Substituted tests cover delayed authorization, refused gates and early exit. Keep unmerged; these are not physical observations. Proposed next slice: [26](26-native-check-cleanup.md).
