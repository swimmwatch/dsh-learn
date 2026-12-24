# 05: Generate the fixture Host contract

**What to build:** In an isolated test generator workspace, give a fixture a typed unary call, typed error and explicit-cursor stream whose generated outputs prove the native Host contract without product methods or storage.

**Blocked by:** 03 — Build and verify the product archive with the native pipeline.

**Group:** 4 (parallel with 04; fixture files only).

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshot paths: N/A.

**Budget:** 6 expected changed files, about 240 edited lines; at most 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Spec](../spec.md#implementation-decisions) (32–38), [testing](../spec.md#testing-decisions) (56–58), and [criteria 1–3](../spec.md#acceptance-criteria) (62–64).
- [Task recipe](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (73–92); [prior trial](../../../docs/research/typed-rpc-and-streams.md#what-was-run) (13–26). Use the trial for build evidence, not its storage behavior.
- Trial files under `.scratch/experiments/rpc/`: `generate.mjs:4–7`, `tsconfig.host.json:1–23`, `packages/learn/tsconfig.host.json:1–22`, `packages/learn/package.json:13–75`, `packages/learn/src/host/index.ts:4–35`. Use the shared build contract from 03; do not copy the product or edit shared files.

## Expected changes

- New files beneath `tests/fixtures/rpc/`: `tsconfig.host.json`, `packages/rpc-fixture/{package.json,tsconfig.host.json,cordis.patch.yml,src/host/index.ts,src/host/types.ts}`.
- Declare the future Client entry and complete fixture exports; include the generated Host/Remote targets, map and referenced sources in the manifest. Use pinned build inputs from 02 and a fixture-local error contract. No shared lockfile, product source or build changes in this ticket. Client bundling, packing and the lifecycle check are completed in 06.

## Acceptance criteria

- [ ] Offline Host generation through the shared pipeline with the fixture workspace emits the strict Host and Remote artifacts and type-checks its boundary.
- [ ] Fixture exposes only synthetic unary success, typed failure with details and a deterministic stream that can resume from an explicit cursor; no product behavior or persistent data.
- [ ] Generated files are untracked and the fixture remains outside the product archive. No stand is started.
