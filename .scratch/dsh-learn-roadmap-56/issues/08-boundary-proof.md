# 08: Prove the container boundary with a harmless fixture

**What to build:** Through the same restricted check lifecycle, obtain the five boundary observations for whichever pinned profile is first: network, user, privileges, filesystem and Docker access. Return named pass/fail observations rather than assuming applied settings prove enforcement.

**Blocked by:** [20](20-bounded-proof-evidence.md) (integrated) and Dot's approval of this revision. Own the shared fixture and decoder changes first; 09 follows on the verified 08 candidate.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37–38,47–48,55` — proof and readiness. `docs/contracts/exercises.md:2544–2555,2856–2865` — names and required boundaries.
- `.scratch/dsh-learn-roadmap-03/evidence.mjs:184–186,192–197` — exact owned Engine observation and a bounded evidence format, not a complete boundary proof. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:195–199,256–268` — synthetic fixture scope and limits of the prior repeat.
- At `9adf2e0`, `runner/proof-operation.ts:20–26,35–67`, `runner/proof-evidence.ts:1–23`, `runner/check-output.ts:20–38` — existing fixed fixture, owner check, collector and UID record. Here `runner/` is `packages/learn/src/host/practice/service/runner/`. Reuse the same bounded frame and internal operation; extend the content, not the transport.

## Expected changes

- `runner/proof-evidence.ts`, `runner/proof-operation.ts`, `runner/boundary-fixture.ts` and `runner/owned-objects.ts` (replaces the optional `check-output.ts` slot); `tests/host/practice/boundary-proof.test.ts` and, only to retain 20 regression coverage, `tests/host/practice/proof-evidence.test.ts`.
- Hard limits: 300 changed lines, six files, 40,000 bytes of actual implementation documents, ten full code reads and 69 lines per production file. Read only the cited ranges and exact additional definitions needed. Stop with a measured residual if this cannot fit; do not merge a permanently incomplete slice.

## Acceptance criteria

- [ ] The boundary proof uses only capabilities available in the three pinned images and the ordinary restriction configuration. It observes effective denies and non-admin execution with harmless fixture data, not host paths, resolver contents or secrets.
- [ ] With substituted Docker, assert named pass, contrary and unavailable evidence for network, user, privileges, filesystem and Docker access. Pass requires a corresponding effective observation from a benign container-local result or scoped metadata for the exact owned container. Configuration, a missing socket at one path, and an isolated UID observation alone must not imply a different boundary passed. If effective Docker access or namespace visibility cannot be established, return the named failure. No genuine Docker in implementation tests; physical proof is reserved for product check.
- [ ] Keep UID; add effective container-local network isolation, privilege state and read-only-root/writable-area observations. For Docker access, require effective exposure evidence paired with exact owned Engine metadata for mounts, devices and namespace isolation; requested settings alone cannot pass. Return only the named verdicts, not raw paths, identities or metadata. Test that a partial record, mismatched ownership and ordinary output resembling proof cannot supply positive evidence. Document which effective evidence remains unproven until product check.

## Comments

- 2026-12-25 UTC — Resolved with `5c731452` and the reviewed Group 5 corrections. Substituted tests cover five named boundary verdicts, including rejection of unexplained writable mounts. Scoped native Engine evidence and physical validation remain for adapter wiring and the authorized product check. See [final check and review](../map.md#group-5-verification-and-review).

- 2026-12-25 UTC — Decided by Dot: reuse `ObjectInventory.inspect` and allow only optional bounded boolean evidence on its existing result for effective Docker exposure. Verify the exact owned container before combining that evidence with the benign local observation. Missing, mismatched and contrary evidence fail by name. Do not change cleanup or add an inspection method. At native adapter wiring, the adapter owner must supply these verdicts from scoped Engine inspection of that exact container, not from requested arguments. Physical validation remains at authorized product check.

- 2026-12-25 UTC — Implementation stopped before edits on `5f420bc`. The contract at `docs/contracts/exercises.md:2862` prohibits Docker socket, device and host namespace exposure. The existing `docker-engine.ts:29–42` interface supplies bounded streams and lifecycle outcomes, but no supported observation of effective Docker access was identified. Absence at a single socket pathname and requested mount settings do not establish that observation. No code change, implementation commit or test run; keep this ticket unresolved pending review of the evidence boundary.
