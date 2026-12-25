# 10: Prepare and qualify one pinned profile

**What to build:** A typed `install-profile` change on a Linux Engine with no images can prepare one shipped profile, prove the first image's restrictions, run the six harmless controls and show its own readiness without changing other profiles. Use the same change route, runner and evidence paths as earlier tickets.

**Blocked by:** [05](05-change-protocol.md) for typed change state; [08](08-boundary-proof.md) and [09](09-resource-proof.md) for the complete first-profile proof via 07.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:36–39,47–48,54–57` — D3–D6, T2/T3 and criteria 1–4. `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:64–79,126–139` — first-image steps and controls.
- `docs/contracts/exercises.md:2529–2565,2635–2653,2801–2825` — availability, proof, controls and changes. `docs/research/exercism-test-runners.md:12–23,33–42` and `.scratch/experiments/README.md:18–33` — pins, observed settings and reusable harmless control inputs.

## Expected changes

- `packages/learn/src/host/practice/service/runner/install-profile.ts`, `profile-controls.ts`, `profile-state.ts`, `docker-engine.ts`, `local-server.ts` (same `runner/` directory).
- `tests/integration/practice/runner-install-profile.test.ts`.
- Budget: 6 files, up to 295 changed lines, at most 9 code files read in full.

## Acceptance criteria

- [ ] `putChange` on an available Engine with no images pulls only the exact shipped digest; unavailable pins, unknown profiles, no disk space and Docker failure are reported per contract, without fallback. Stop during preparation preserves already downloaded data.
- [ ] The first of any of the three profiles exposes `downloading` → `verifying-isolation` → `control-runs`, with all 13 named observations exactly once. An unmet restriction names the failure, leaves proof unset, starts no controls and performs no further download.
- [ ] A profile becomes `ready` only after all six expected controls; a mismatch names the failing control, marks that profile `error` and preserves others. Use the same single check lifecycle, including the pinned Go cache and TypeScript memory settings; no trial run or output comparison.
- [ ] Assert step order and states over native IPC with substituted Docker. The 18 physical controls and first-language permutations are deferred to product check.
