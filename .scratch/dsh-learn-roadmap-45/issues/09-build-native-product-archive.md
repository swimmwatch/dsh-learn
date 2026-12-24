# 09: Wire the native product archive build

**What to build:** Finish the generation, declaration, bundle and pack sequence for ticket 03 using its integrated archive validator.

**Blocked by:** 02 — Pin and reproduce the build-only protocol inputs; 08 — Keep checks green with the generated protocol copy. Requires the passing archive-validator prerequisite in `fa8f5d0` from 03; not blocked by 03's open status.

**Group:** 3 (continuation after the archive-validator prerequisite).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshot paths: N/A. Keep the existing placeholder unchanged.

**Budget:** 5 expected build files plus the build recipe documentation; at most 6 changed files, 300 edited lines, 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Ticket 03](03-build-product-archive.md#inputs) and its cited [spec decisions](../spec.md#implementation-decisions), [Task build recipe](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) and [generator limitations](../../../docs/research/typed-rpc-and-streams.md#what-did-not-work-first).
- Existing archive inspection: `scripts/package-check.ts:12–31` and `scripts/package-check/archive.ts` at `fa8f5d0`.

## Expected changes

- `tsconfig.host.json`, `packages/learn/tsconfig.host.json`, `scripts/build.ts`, `packages/learn/package.json`, `packages/learn/src/host/types.ts`, and the README or its linked recipe document.
- One recipe for product and fixture workspace/package inputs: clean before native Host face generation, write native artifacts, emit declarations, then bundle with external Host packages, separate types output and a wrapped Web Client. Do not clear the generated output during bundling. Keep `./client` a string and use the existing archive validator. Do not implement the fixture here.

## Acceptance criteria

- [x] `pnpm run check:package` from clean build output runs the native recipe and verifies the single product archive. Include Host, Client and `./types` targets and metadata; exclude the fixture and protocol copy.
- [x] Product has no dummy operation and declares neither `./typert` nor `./remote`. The fixture can call the same pipeline with its own inputs in 05.
- [x] Document the pinned recipe and observed failure modes. Run `pnpm run check`, verify the package, and keep the placeholder unchanged. Start no stand and run no product runtime check.

## Comments

- 2026-12-24 — Decided by Dot: split the remaining archive manifest, metadata regression and recipe documentation into [10](10-declare-native-archive-targets.md#acceptance-criteria). The native build needs a Knip entry for the new public source; the conditional root export also needs the existing metadata test updated. That makes eight required files instead of six. Keep 09 and 03 open until 10 completes the remaining criteria.
- 2026-12-24 — Integrated `4a655ea` and `72ebd28`. Native Host generation, artifact writing, declaration emit and bundling now share a Host stage callable without a Web entry. On the Task branch `pnpm run check` passed (136 regular and 26 offline stand tests); `check:package` passed with the existing manifest, which does not ship the new types yet. Frozen install succeeded with and without the protocol copy, leaving lockfile and workspace inputs unchanged. The separate candidate archive with typed exports passed packaging but is not integrated.
- 2026-12-24 — Independent Standards and Spec review of `4ae3272...4a655ea` found one major and three minors. The same reviewers checked only their findings and `4a655ea..72ebd28`, clearing the Host-only major and the symlink and CLI output minors. No critical or major findings remain. Decided by Dot: defer the aggregate TypeScript check minor. A leaf declaration emit checks the product; a direct aggregate check covers no files and traversing its references fails in the published protocol copy. Do not mask the failures or expand the pinned copy's contract in this ticket. No live stand, runtime or model ran.
- 2026-12-24 — Resolved after [10](10-declare-native-archive-targets.md#comments) updated the manifest and metadata test and documented the pinned recipe. Clean native packaging proved the real types targets ship. Final checks passed (136 regular and 26 offline stand tests); the placeholder was unchanged. The previously deferred aggregate check minor remains nonblocking.
