# 05: Generate the fixture Host contract

**What to build:** In an isolated test generator workspace, give a fixture a typed unary call, typed error and explicit-cursor stream whose generated outputs prove the native Host contract without product methods or storage.

**Blocked by:** 03 — Build and verify the product archive with the native pipeline.

**Group:** 4 (parallel with 04; fixture files only).

**Status:** resolved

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

- [x] Offline Host generation through the shared pipeline with the fixture workspace emits the strict Host and Remote artifacts and type-checks its boundary.
- [x] Fixture exposes only synthetic unary success, typed failure with details and a deterministic stream that can resume from an explicit cursor; no product behavior or persistent data.
- [x] Generated files are untracked and the fixture remains outside the product archive. No stand is started.

## Comments

- 2026-12-24 — Integrated `ad2a787`, exactly six fixture files. Offline shared `buildHost` in an isolated path with spaces and Cyrillic emitted the native Host and Remote artifacts. Strict type checking, source-map paths and generated codecs passed. The fixture's `echo` returns synthetic text and `fail` includes it in typed error details; `watch` resumes after the last handled cursor and stops at 4. Client implementation, fixture packing and the live lifecycle remain in ticket 06.
- 2026-12-24 — Decided by Dot: split the aggregate check blocker into bounded group 4 follow-up `e31893a` so the six fixture files remain separate. Knip initially failed on the two Host entries that the shared build reaches dynamically. The follow-up registers those real entries, preserves the existing defaults and exclusions, and changes no build or product file. Knip exits 0 with two no-match hints for the retained root default patterns.
- 2026-12-24 — Independent Standards and Spec reviews of `379705c...e31893a` confirmed the fixture evidence and bounded follow-up; no critical or major findings. The same reviewers checked only the documentation corrections in `e31893a..114c82c`; no findings remained. Integrated `pnpm run check` passed (139 regular and 26 offline stand tests), and `pnpm run check:package` passed with a complete 11-file product archive and no fixture or copied protocol. No generated fixture files were tracked; no stand or model ran.
