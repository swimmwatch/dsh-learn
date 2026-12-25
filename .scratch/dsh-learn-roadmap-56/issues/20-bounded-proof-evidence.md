# 20: Carry bounded evidence from a built-in proof fixture

**What to build:** A single internal path for the existing restricted lifecycle to run a fixed, harmless proof fixture and return bounded, typed observation evidence from that run. Reuse the same pinned profiles, driver, streams and exact cleanup. The path must not decide readiness or treat configuration as proof. No public call, caller-selected command, new driver, general host diagnostic or extra isolation layer.

**Blocked by:** [07](07-check-result.md) and [19](19-check-flow-coverage.md) for the bounded lifecycle, and Dot's direct approval of this documentation revision.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37–40,44–48,55` and `docs/contracts/exercises.md:2544–2555,2566–2575,2844–2865` — proof, bounds, lifecycle and ownership.
- `.scratch/dsh-learn-roadmap-03/evidence.mjs:135–137,184–186,192–197` — fixed container-local evidence, scoped inspection of the exact owned object and a bounded evidence marker. Reuse the narrow marker/result approach only; do not copy the historical diagnostic harness or invent a general measurement protocol. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:256–268` — prior evidence and limitations.
- At `5f420bc`, `packages/learn/src/host/practice/service/runner/docker-engine.ts:15–48`, `check-output.ts:4–54`, `check-run.ts:39–62` (same directory) — existing lifecycle/stream seam and ordinary outcome mapping. The present `startCheck` result is not proof evidence. Keep the existing driver interface and ordinary result path; carry fixed fixture observations through its existing bounded streams, not a new driver method.

## Expected changes

- Under `packages/learn/src/host/practice/service/runner/`: `check-run.ts`, `check-output.ts`, `docker-engine.ts` only as needed for the fixed built-in fixture path; `proof-evidence.ts` for the one bounded result decoder. `tests/host/practice/proof-evidence.test.ts` for substituted checks.
- Budget: at most 5 files, 240 changed lines and 8 full code reads; at most 40,000 bytes of actual implementation documents. Count any extra exact excerpts before reading; preserve the hard caps and current coverage thresholds.

## Acceptance criteria

- [ ] A built-in harmless fixture result crosses the existing restricted lifecycle and bounded streams as typed internal observations; it cannot change the image, ownership, restrictions or public input contract. Substituted tests verify that evidence is accepted only from the exact owned operation and preserve ordinary check outcomes, precedence and cleanup.
- [ ] Decode only the fixed expected observation data from the bounded fixture result. Absent, invalid, oversized, incomplete, unrecognised or mismatched evidence cannot yield a positive observation. Test valid, contrary and unavailable records with synthetic inputs; no raw metadata, paths, identifiers unrelated to ownership, resolver contents or secrets in results or diagnostics.
- [ ] Scoped Engine metadata, where available from the exact owned object, only corroborates the observation. No requested settings or historical result can prove current enforcement. If an observation cannot safely be obtained, 08/09 receive missing evidence and return its named failure; no mock is presented as physical enforcement. No real Docker or stand during this work.

## Comments

- 2026-12-25 UTC — Resolved with `d6d0a31` and the reviewed Group 5 corrections. The fixed fixture path preserves bounded decoding, ownership checks and separation from ordinary check output. See [final check and review](../map.md#group-5-verification-and-review).

- 2026-12-25 UTC — Decided by Dot: approved `packages/learn/src/host/practice/service/runner/proof-operation.ts` as the sixth path to separate lifecycle wiring from strict decoding. Candidate `d6d0a3170e49dc4fb3064c49a70aab9eba85dc95` uses six files, +263/−37 (300 changed lines), with at most 69 lines per production file. Merged locally at `9adf2e01fb17c39acc444d5fb459b2628847995e`; both full checks passed (492 main tests, 31 offline helper tests and 591/591 branches). The confirmed substituted observation is `user`, not physical enforcement. This verified merge unblocks 08 and 09; final resolution is recorded after the single Group 5 review.
