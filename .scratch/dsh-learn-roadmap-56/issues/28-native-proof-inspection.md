# 28: Supply the existing scoped proof observations from native inspect

**Decided by Dot:** Approved this scoped projection only at `7837b5ff826dec67cd4446757004daf2a80ebda8`; [12](12-recover-and-remove.md) remains the sole owner of restart recovery. Start from the exact unmerged [27](27-deadline-stop-evidence.md) candidate `d4b7e37cb1bfc4ab5f2256d1609b011ddb03082d`. Preserve the existing chain.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- At the candidate, `docker-check-cleanup.ts:25–37` returns identity only; `owned-objects.ts:7–19`, `proof-operation.ts:27–42` and `proof-evidence.ts:55–65` show the optional fields and their consumers. `docker-check-streams.ts:32–48` supplies the running-stage gate, not the later corroboration. Short file names refer to `packages/learn/src/host/practice/service/runner/`.
- `spec.md:38–40` (under `.scratch/dsh-learn-roadmap-56/`) and `docs/contracts/exercises.md:2856–2865,3008–3014` — existing proof and ownership requirements. Use only narrow matching Engine source or official CLI documentation for observed fields. Do not equate requested settings with effective evidence.
- Candidate write set: `docker-check-adapter.ts`, `docker-check-cleanup.ts`, adjacent `docker-check-inspect-evidence.ts` only if needed to fit the existing scoped projection, and `tests/host/practice/docker-check-cleanup.test.ts`. Hard caps: 300 changed lines, these four files, 40,000 implementation document bytes, ten full source reads and 69 lines per production file. No change to public IPC, driver interface, fixture rules, ordinary cleanup, or recovery. Stop with the exact gap if a defensible positive signal is unsupported.

## Comments

- 2026-12-25 UTC — Resolved with `b52e2dc` and the [reviewed Group 6 integration](../map.md#group-6-verification-and-review). The native adapter exposes bounded owned observations through the existing inspection path; physical validation is not part of substituted tests.

- 2026-12-25 UTC — Local candidate `b52e2dcccb289df3e57f5ec8fe6b93a818644b78` over exact 27: four files, +281/−13. Full check passed with 700 main tests, 31 offline helpers and 937/937 branches. The composed substituted tests exercise native inspection and fixture corroboration. Physical validation remains at product check; final resolution awaits the single Group 6 review.

## Acceptance criteria

- [ ] The existing native `inspect` for the exact owned object supplies only source-backed, bounded private IPC and Docker-exposure observations. Match the full ID and both marks before accepting any fact. No raw metadata, host paths or host inspection; no new transport or privileges. Missing or contradictory facts cannot pass.
- [ ] A composed test uses the real candidate adapter through substituted commands and streams, not a hard-coded positive `dockerExposure` result. The existing proof consumes scoped observations and fixture-local corroboration; assert passing evidence, ownership mismatch, absence, contrary observations and failed corroboration. Preserve prior verification, deadline and cleanup tests.
- [ ] Full check on the local combined chain without Docker, fixture execution or stand. No physical proof claim. Keep unmerged pending readiness composition and the single Group 6 review. This does not add a recovery owner: [12](12-recover-and-remove.md) continues to own durable interrupted-change recovery and reconciliation through the existing ownership boundary.
