# 03: Build and verify the product archive with the native pipeline

**What to build:** From a clean checkout, build and check one `dsh-learn` archive with native TypeScript generation wired in and with public type targets, but no Remote product operation or test material.

**Blocked by:** 02 — Pin and reproduce the build-only protocol inputs; 08 — Keep checks green with the generated protocol copy.

**Group:** 3

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshot paths: N/A.

**Budget:** 6 expected changed files, about 240 edited lines; at most 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Spec](../spec.md#implementation-decisions) (32–35, 38), [testing](../spec.md#testing-decisions) (56–57), and [criteria 1, 3 and 4](../spec.md#acceptance-criteria) (62–65).
- [Task build recipe](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (73–94); [recorded generator limitations](../../../docs/research/typed-rpc-and-streams.md#what-did-not-work-first) (29–40).
- Baseline `scripts/build.ts:7–33,39–51`, `scripts/package-check.ts:12–31`, `package.json:13–35,43–50`; trial `.scratch/experiments/rpc/generate.mjs:4–7`, `tsconfig.host.json:1–23` and `packages/learn/tsconfig.host.json:1–22` under `.scratch/experiments/rpc/`.

## Expected changes

- `tsconfig.host.json` (new), `packages/learn/tsconfig.host.json` (new), `scripts/build.ts`, `packages/learn/package.json`, `packages/learn/src/host/types.ts` (public entry initially without product methods), `tests/tooling/package-check.test.ts`.
- Give product and fixture the same build sequence, parameterized by their existing workspace/package inputs, not separate recipes. Generate Host face, write artifacts, emit declarations, then bundle externalized Host, types and wrapped Web Client. Clean only before generation; do not drop previously generated files during bundling. Use existing archive inspection, not a second pack validator.

## Acceptance criteria

- [x] `pnpm run check:package` from clean build output generates, emits declarations, bundles and verifies the single product archive and its export targets. The Host, Client and `./types` targets and metadata are included; the fixture and protocol copy are not.
- [x] The product has no dummy operation and declares neither `./typert` nor `./remote`. Fixture generation can use the same pipeline with its own workspace configuration and generate both exports when a Remote method exists.
- [x] The existing archive seam detects a missing declared file or target. The moved checks and placeholder still pass offline; no stand is started.

## Comments

- 2026-12-24 — Decided by Dot: split the remaining native build into [09](09-build-native-product-archive.md#acceptance-criteria). The existing archive validator required a seventh file beyond the six originally expected: it handled string export targets but could not read separate declaration and JavaScript targets. Retain the checked prerequisite in `fa8f5d0` and keep 03 open until 09 meets the remaining criteria. Group 4 stays blocked by 03.
- 2026-12-24 — Standards and Spec reviewed `2c0825d...fa8f5d0` independently. Both reported one minor finding about unused conditional Web registration. `0755748` keeps registration checks for the agreed string `./client` and checks conditional targets for presence. Both original reviewers cleared the finding in their one targeted check. No critical or major findings remain.
- 2026-12-24 — On the Task branch, `pnpm run check` passed with 136 regular and 26 offline stand tests. `pnpm run check:package` passed for the existing archive; it does not prove the deferred native build. No stand or product runtime check ran.
- 2026-12-24 — Resolved with [09](09-build-native-product-archive.md#comments) and [10](10-declare-native-archive-targets.md#comments). The clean native archive contains all 11 expected files, including the actual Host and `./types` declarations and JavaScript. No Remote exports, fixture or protocol copy ship. The common Host stage is ready for 05; the fixture build itself was not run.
