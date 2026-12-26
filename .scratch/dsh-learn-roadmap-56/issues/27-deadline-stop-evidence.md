# 27: Attribute deadline termination to the exact owned stop

**Decided by Dot:** Directly approved at `71bb3502744f26522413cb2bf1833e35eec530d3`. Preserve the exact tested unmerged [26](26-native-check-cleanup.md) candidate `f0e5124f9dcc69e19ef519cbd6f833596fc8c34a`, preserving 22–26 ancestry. Does not unblock 10 by itself.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `spec.md:38–40` (under `.scratch/dsh-learn-roadmap-56/`) and `docs/contracts/exercises.md:2903–2916` — time limit, confirmed stop and outcome priority.
- At the candidate, `docker-check-cleanup.ts:32–55`, `docker-check-adapter.ts:33–69`, `owned-objects.ts:34–51`, `owned-cleanup.ts:25–45` and the deadline branch in `proof-operation.ts` (under `packages/learn/src/host/practice/service/runner/`). Read only the fixed deadline fixture and its paired cases as needed. [Engine 29.1.3 stop](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/stop.go#L75-L102) shows why acknowledgement alone is not causal evidence. Cite narrow matching Engine/official CLI sources for any proposed additional observable fact before editing.
- Candidate write set: `docker-check-cleanup.ts`, `docker-check-adapter.ts`, an adjacent `docker-check-stop-evidence.ts` only as needed for bounded evidence, and `tests/host/practice/docker-check-cleanup.test.ts`. Hard caps: 300 changed lines, these four files, ten full source reads, 40,000 implementation document bytes and 69 lines per production file. Use ordinary existing facilities and the existing receipt; do not change the public or driver interface. Stop with the exact gap if no supported positive observation fits.

## Acceptance criteria

- [ ] Use a defensible observable chain for an actual deadline stop of the exact owned fixed fixture, its attributable signal termination, confirmed inactivity and explicit non-OOM state. Do not infer causation from a stop acknowledgement, exit code, inactivity or a generic signal indication alone. Do not add a transport, privilege, host inspection or new operation.
- [ ] Substituted regressions distinguish attributable termination from late natural exit, no-op/absence, changed ID or labels, OOM, missing or ambiguous evidence and stop error. Keep ordinary stop/removal, cleanup outcomes and late drain unchanged. Unsupported evidence cannot emit a positive receipt; do not wire a permanently fail-only readiness path.
- [ ] Run the full check on the local combined candidate, without real Docker, fixture execution or stand. Keep unmerged. Restart reconciliation and readiness wiring are outside this slice; physical validation stays at authorized product check.

## Comments

- 2026-12-25 UTC — Resolved with `d4b7e37` and the [reviewed Group 6 corrections](../map.md#group-6-verification-and-review). The time control requires a causal receipt for the exact owned container, not ordinary stop acknowledgement or a late natural exit.

- 2026-12-25 UTC — Local candidate `d4b7e37cb1bfc4ab5f2256d1609b011ddb03082d` over exact 26: four files, +235/−33; full check passed with 677 main tests, 31 offline helpers and 891/891 branches. Keep unmerged. The existing native inspection result still does not carry the corroborating observations consumed by the proof; see proposed [28](28-native-proof-inspection.md).
