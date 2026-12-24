# 09: Wire the native product archive build

**What to build:** Finish the generation, declaration, bundle and pack sequence for ticket 03 using its integrated archive validator.

**Blocked by:** 02 — Pin and reproduce the build-only protocol inputs; 08 — Keep checks green with the generated protocol copy. Requires the passing archive-validator prerequisite in `fa8f5d0` from 03; not blocked by 03's open status.

**Group:** 3 (continuation after the archive-validator prerequisite).

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshot paths: N/A. Keep the existing placeholder unchanged.

**Budget:** 5 expected build files plus the build recipe documentation; at most 6 changed files, 300 edited lines, 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Ticket 03](03-build-product-archive.md#inputs) and its cited [spec decisions](../spec.md#implementation-decisions), [Task build recipe](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) and [generator limitations](../../../docs/research/typed-rpc-and-streams.md#what-did-not-work-first).
- Existing archive inspection: `scripts/package-check.ts:12–31` and `scripts/package-check/archive.ts` at `fa8f5d0`.

## Expected changes

- `tsconfig.host.json`, `packages/learn/tsconfig.host.json`, `scripts/build.ts`, `packages/learn/package.json`, `packages/learn/src/host/types.ts`, and the README or its linked recipe document.
- One recipe for product and fixture workspace/package inputs: clean before native Host face generation, write native artifacts, emit declarations, then bundle with external Host packages, separate types output and a wrapped Web Client. Do not clear the generated output during bundling. Keep `./client` a string and use the existing archive validator. Do not implement the fixture here.

## Acceptance criteria

- [ ] `pnpm run check:package` from clean build output runs the native recipe and verifies the single product archive. Include Host, Client and `./types` targets and metadata; exclude the fixture and protocol copy.
- [ ] Product has no dummy operation and declares neither `./typert` nor `./remote`. The fixture can call the same pipeline with its own inputs in 05.
- [ ] Document the pinned recipe and observed failure modes. Run `pnpm run check`, verify the package, and keep the placeholder unchanged. Start no stand and run no product runtime check.
