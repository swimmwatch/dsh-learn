# 04: Report Engine and pin availability

**What to build:** Read actual Engine capability through the Docker boundary, before any images exist, and use only shipped language profiles and exact pinned image identities. The local status path distinguishes availability from valid proof.

**Blocked by:** [01](01-local-status.md) — typed status/IPC seam.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37,47,57` — D4, T2 and criterion 4.
- `docs/contracts/exercises.md:2529–2575,2680–2702,2801–2815` — status, limits and exact pins. `docs/research/exercism-test-runners.md:12–23,33–42` — three pins and observed runner configuration.
- `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:240–246,256–268` — profile baseline and evidence limits. `docs/ARCHITECTURE.md:7–24,58–62` — ownership and size.

## Expected changes

- `packages/learn/src/host/practice/service/runner/docker-engine.ts`, `engine-status.ts`, `runner-profiles.ts`, `local-server.ts` (same `runner/` directory).
- `tests/integration/practice/runner-engine-status.test.ts`.
- Budget: 5 files, up to 245 changed lines, at most 5 code files read in full.

## Acceptance criteria

- [ ] Through native IPC with substituted Docker, an Engine answering with `OSType=linux` is available with zero images; no probe container or pull occurs on status. Non-Linux or unavailable Engine is not ready.
- [ ] The three shipped profiles bind the exact digests, architecture, user, environment and measured baseline limits; no caller image, command or host path, no silent fallback and no unverified emulation.
- [ ] `isolationVerifiedAt` is distinct from availability and is `null` for missing, failed or mismatched-version proof. Status never implies an unmeasured platform is supported.

## Comments

- 2026-12-25 UTC — Resolved with `079b2fe` and the group corrections: substituted Engine status makes only the information call, ships the three exact pins and distinguishes valid proof and active change from availability. Five files, 245 changed lines, 31,906 bytes of actual implementation inputs. See [final check and reviews](../map.md#group-2-verification-and-review).
