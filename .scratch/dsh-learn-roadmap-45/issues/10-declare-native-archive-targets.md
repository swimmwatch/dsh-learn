# 10: Declare the native archive targets

**What to build:** Finish 09 by declaring and verifying the native build outputs and documenting the build recipe.

**Blocked by:** 02 — Pin and reproduce the build-only protocol inputs; 08 — Keep checks green with the generated protocol copy. Requires the passing build from 09 starting at `4a655ea` and its review fixes; not blocked by 09's open status.

**Group:** 3 (continuation after the native build in 09).

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshot paths: N/A. Keep the existing placeholder unchanged.

**Budget:** 3 expected changed files; at most 6 changed files, 300 edited lines, 10 complete code reads and 40 KB of document inputs.

## Inputs

- [09](09-build-native-product-archive.md#inputs), [spec](../spec.md#implementation-decisions), and [Task build recipe and failure modes](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (73–94).
- Existing `tests/tooling/package.test.ts:148–155` manifest test and `packages/learn/package.json` export and files entries. Use the existing archive validator; do not redo its accepted unit tests.

## Expected changes

- `packages/learn/package.json`, `tests/tooling/package.test.ts` and the README or its linked recipe document. Assert independent expected values for the package metadata.
- Keep `./client` a string. Declare real root declaration and JavaScript targets and both `./types` targets from the native build. No `./typert`, `./remote` or dummy product method.

## Acceptance criteria

- [ ] `pnpm run check:package` from clean build output produces and verifies one archive containing the actual Host, Client and `./types` targets and metadata, not the fixture or protocol copy.
- [ ] Metadata test verifies the new declared targets. `pnpm run check` and frozen install pass without modifying the lockfile. No stand, fixture implementation or product runtime check.
- [ ] Document the native pinned recipe and its observed failure modes. Once verified, close the remaining criteria in 09 and 03 on the Task branch.
