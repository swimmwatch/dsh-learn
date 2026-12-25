# 02: Pin and reproduce the build-only protocol inputs

**What to build:** Make the generator's protocol declarations reproducible under pnpm without shipping or registering their copy as a workspace member. Catch drift between the selected platform packages and the copied declarations.

**Blocked by:** 01 — Move the package without changing behavior.

**Group:** 2

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshot paths: N/A.

**Budget:** 6 expected changed files, about 240 edited lines including lockfile changes and tests; at most 10 complete code reads and 40 KB of document inputs. Split before work if the lockfile or another file would exceed the limits.

## Inputs

- [Spec](../spec.md#implementation-decisions) (32–33, 38), [testing](../spec.md#testing-decisions) (57), and [criterion 1](../spec.md#acceptance-criteria) (62).
- [Task recipe](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (73–80) and [version evidence](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#facts-from-the-project) (125). The generator and Better Sidebar pins have publication evidence, not a prior resolution from the DSH runtime installation.
- Baseline code: `package.json:8–12,53–87`, `pnpm-workspace.yaml:1–3`, `scripts/stand/layout.ts:4–6`, `tests/tooling/package.test.ts:7–53`. Trial inputs: `.scratch/experiments/rpc/packages/learn/package.json:67–90`.

## Expected changes

- Root `package.json`, `packages/learn/package.json`, `pnpm-lock.yaml`, `.gitignore`, `scripts/prepare-rpc-protocol.ts` (new), `tests/tooling/package.test.ts` (extend after 01).
- Use the exact CLI, generator, protocol and API Gateway baseline `0.3.0-rc.4`, Better Sidebar `0.36.0` and the recipe's Zod version where generated Host code needs it. Establish dependency ownership, including the product protocol peer. The copy script writes published metadata, declarations and the build-only TypeScript project from the installed protocol; its output is ignored. The explicit membership from 01 excludes this build-only project.

## Acceptance criteria

- [x] Frozen pnpm install succeeds before and after the generated copy exists; the latter does not add a workspace importer or change the lockfile.
- [x] A test compares generator, installed protocol, copied declarations and DSH pins; Gateway and Better Sidebar remain on the verified pins. Drift is detected, not silently accepted.
- [x] The copy is regenerable and absent from tracked contents and runtime dependencies as a workspace package. Run checks without a stand.

## Comments

- 2026-12-24 — Integrated the passing portion in `26b1fbb` (six files, 236 insertions and three deletions). The copy is reproducible and is not tracked, shipped or a workspace member. Both frozen installs passed with two workspace projects; a second run recorded byte-for-byte unchanged lockfile and workspace manifests. The product declares the protocol peer; the direct Zod runtime dependency belongs with generated Host code that imports it.
- 2026-12-24 — Review from `8dbefc6`: Standards and Spec each found the same major issue. `pnpm run check` with the prepared copy failed on 16 ESLint parser errors; without the copy it passed (132 tests and 26 offline stand tests). `pnpm run check:package` passed with the copy. Neither the live stand nor a model ran. The same reviewers checked the findings: the Spec minor on lockfile evidence was closed; the Standards minor on a repeated module resolution was left as a local judgment call, without adding an abstraction. Formatting passed with the copy, but the generated root JSON is not explicitly excluded.
- 2026-12-24 — Keep 02 open: the lint exclusion needs a seventh changed file, above the six-file limit. Split out the generated-directory lint and formatting exclusions and their tooling regression, then rerun the full check with the copy present before resolving 02. Group 3 remains blocked.
- Decided by Dot — Split the remaining checks into [08](08-generated-copy-checks.md#acceptance-criteria) because 02 reached the six-file limit. Keep the final criterion open until the full check passes with the copy present and the existing reviewers clear the major finding.
- 2026-12-24 — Resolved after the checks in [08](08-generated-copy-checks.md#comments) passed on the Task branch, including `pnpm run check` with the persistent copy. The same Standards and Spec reviewers cleared the major finding in `e373c4b`; no major or critical findings remain.
