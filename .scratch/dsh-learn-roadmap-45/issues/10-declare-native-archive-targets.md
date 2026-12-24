# 10: Declare the native archive targets

**What to build:** Finish 09 by declaring and verifying the native build outputs and documenting the build recipe.

**Blocked by:** 02 — Pin and reproduce the build-only protocol inputs; 08 — Keep checks green with the generated protocol copy. Requires the passing build from 09 starting at `4a655ea` and its review fixes; not blocked by 09's open status.

**Group:** 3 (continuation after the native build in 09).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshot paths: N/A. Keep the existing placeholder unchanged.

**Budget:** 3 expected changed files; at most 6 changed files, 300 edited lines, 10 complete code reads and 40 KB of document inputs.

## Inputs

- [09](09-build-native-product-archive.md#inputs), [spec](../spec.md#implementation-decisions), and [Task build recipe and failure modes](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (73–94).
- Existing `tests/tooling/package.test.ts:148–155` manifest test and `packages/learn/package.json` export and files entries. Use the existing archive validator; do not redo its accepted unit tests.

## Expected changes

- `packages/learn/package.json`, `tests/tooling/package.test.ts` and the README or its linked recipe document. Assert independent expected values for the package metadata.
- Keep `./client` a string. Declare real root declaration and JavaScript targets and both `./types` targets from the native build. No `./typert`, `./remote` or dummy product method.

## Acceptance criteria

- [x] `pnpm run check:package` from clean build output produces and verifies one archive containing the actual Host, Client and `./types` targets and metadata, not the fixture or protocol copy.
- [x] Metadata test verifies the new declared targets. `pnpm run check` and frozen install pass without modifying the lockfile. No stand, fixture implementation or product runtime check.
- [x] Document the native pinned recipe and its observed failure modes. Once verified, close the remaining criteria in 09 and 03 on the Task branch.

## Comments

- 2026-12-24 — Integrated `caab72c` and `8b14d25` (three implementation files, +46/−8). Clean `check:package` printed `dsh-learn-0.0.0.tgz is complete`, exit 0. Existing archive inspection verified one archive with 11 files, all built targets present, and no fixture or protocol copy. `./client` remains a string, and the product publishes no Remote exports.
- 2026-12-24 — `pnpm run check`: 136 regular and 26 offline stand tests, exit 0. Frozen install passed before and after the protocol copy in the ticket worktree and on the Task branch with the copy; the lockfile was unchanged. The range diff check passed. No live stand, product runtime or model ran.
- 2026-12-24 — Independent Standards and Spec review covered only `1dbe0d1...caab72c`. No critical or major findings. Fixed the sole minor in `8b14d25`: the metadata test now requires `types` before `default` for both exports. Swapping either pair failed the test, and restoring each made it pass. No second review was needed for the minor. The remaining group 3 criteria in 09 and 03 are resolved.
