# 08: Prove the container boundary with a harmless fixture

**What to build:** Through the same restricted check lifecycle, obtain the five boundary observations for whichever pinned profile is first: network, user, privileges, filesystem and Docker access. Return named pass/fail observations rather than assuming applied settings prove enforcement.

**Blocked by:** [07](07-check-result.md) — the bounded fixture path through the existing container lifecycle.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37–38,47–48,55` — D4/D5, T2/T3 and criterion 2.
- `docs/contracts/exercises.md:2544–2555,2844–2865` — names and restrictions; `docs/business-logic/code-practice.md:327–345` — LIMIT rules.
- `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:195–199,256–259` — ordinary engine boundary for harmless fixtures only; no host metadata inspection.

## Expected changes

- `packages/learn/src/host/practice/service/runner/boundary-proof.ts`, `boundary-fixture.ts` (same `runner/` directory).
- `tests/host/practice/boundary-proof.test.ts`.
- Budget: 3 files, up to 185 changed lines, at most 6 code files read in full.

## Acceptance criteria

- [ ] The boundary proof uses only capabilities available in the three pinned images and the ordinary restriction configuration. It observes effective denies and non-admin execution with harmless fixture data, not host paths, resolver contents or secrets.
- [ ] With substituted Docker, assert one named observation per boundary restriction; unexpected or unavailable evidence fails its check. No genuine Docker in implementation tests; physical proof is reserved for product check.
