# 08: Prove the container boundary with a harmless fixture

**What to build:** Through the same restricted check lifecycle, obtain the five boundary observations for whichever pinned profile is first: network, user, privileges, filesystem and Docker access. Return named pass/fail observations rather than assuming applied settings prove enforcement.

**Blocked by:** [20](20-bounded-proof-evidence.md) — typed bounded fixture evidence through the existing lifecycle. Independent of 09 after 20.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37–38,47–48,55` — proof and readiness. `docs/contracts/exercises.md:2544–2555,2856–2865` — names and required boundaries.
- `.scratch/dsh-learn-roadmap-03/evidence.mjs:184–186,192–197` — exact owned Engine observation and a bounded evidence format, not a complete boundary proof. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:195–199,256–268` — synthetic fixture scope and limits of the prior repeat.
- [20](20-bounded-proof-evidence.md) — use only its fixed internal fixture path and narrow typed result, not a new observation route or arbitrary command.

## Expected changes

- `packages/learn/src/host/practice/service/runner/boundary-proof.ts`, `boundary-fixture.ts` (same `runner/` directory).
- `tests/host/practice/boundary-proof.test.ts`.
- Budget: 3 files, up to 185 changed lines, at most 6 code files read in full.

## Acceptance criteria

- [ ] The boundary proof uses only capabilities available in the three pinned images and the ordinary restriction configuration. It observes effective denies and non-admin execution with harmless fixture data, not host paths, resolver contents or secrets.
- [ ] With substituted Docker, assert named pass, contrary and unavailable evidence for network, user, privileges, filesystem and Docker access. Pass requires a corresponding effective observation from a benign container-local result or scoped metadata for the exact owned container. Configuration, a missing socket at one path, and an isolated UID observation alone must not imply a different boundary passed. If effective Docker access or namespace visibility cannot be established, return the named failure. No genuine Docker in implementation tests; physical proof is reserved for product check.

## Comments

- 2026-12-25 UTC — Implementation stopped before edits on `5f420bc`. The contract at `docs/contracts/exercises.md:2862` prohibits Docker socket, device and host namespace exposure. The existing `docker-engine.ts:29–42` interface supplies bounded streams and lifecycle outcomes, but no supported observation of effective Docker access was identified. Absence at a single socket pathname and requested mount settings do not establish that observation. No code change, implementation commit or test run; keep this ticket unresolved pending review of the evidence boundary.
