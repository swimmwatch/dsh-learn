# 07: Verify generator growth and document the recipe

**What to build:** Give a maintainer a reproducible build recipe and offline evidence that a new fixture method flows through generation, typing and Client use, and that broken inputs or artifacts fail with useful diagnostics.

**Blocked by:** 06 — Complete the fixture Client and its lifecycle checks.

**Group:** 6 (final integration; 04 is already integrated in group 4).

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshot paths: N/A.

**Budget:** 3 expected changed files, about 250 edited lines; at most 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Spec](../spec.md#implementation-decisions) (32–38), [testing](../spec.md#testing-decisions) (56–58), and [criteria 1, 3 and 4](../spec.md#acceptance-criteria) (62–65).
- [Task recipe and recorded build errors](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (73–94), [Task testing](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#testing) (108–113), and [trial evidence limits](../../../docs/research/typed-rpc-and-streams.md#limits) (94–96).
- Baseline `tests/tooling/package-check.test.ts:58–110`, `scripts/package-check.ts:12–31`, `.github/workflows/check.yml:14–55`; use the build entry from 03 and fixture archive and Client path from 06.

## Expected changes

- `tests/tooling/rpc-generator.test.ts` (new), `README.md`, and `docs/RPC-BUILD.md` (new linked recipe and dependency licences).
- Mutate only temporary copies of the fixture workspace in regression tests. Use the existing package and CI checks as final integration evidence, not a second build or a new CI pipeline.

## Acceptance criteria

- [ ] One build after adding a fixture method and its boundary types produces descriptors, passes type checks and exposes the new method to the Client, without a build-script change.
- [ ] Offline cases cover the Task's recorded generator failures and a missing generated file, including root-exported boundary types. Cases requiring assertions on missing Remote output fail with a diagnostic instead of accepting an empty contribution.
- [ ] A repeated build over prior output and a path with spaces and Cyrillic work. `pnpm run check` and `pnpm run check:package` pass locally with unchanged floors. Do not claim cross-platform runner results or start a stand in this ticket.
- [ ] Linked recipe covers the build-only copy, generation order, export and archive differences, troubleshooting and the added dependencies and licences. It distinguishes prior evidence from checks done on this branch.
