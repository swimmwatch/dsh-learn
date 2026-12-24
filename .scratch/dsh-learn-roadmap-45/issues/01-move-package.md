# 01: Move the package without changing behavior

**What to build:** Move the existing installable product into `packages/learn`. Keep root commands targeting the same plugin, and preserve the package, placeholder, offline stand helpers and CI checks before adding RPC.

**Blocked by:** None (can start immediately).

**Group:** 1

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshot paths: N/A. Keep the existing placeholder as a regression baseline.

**Budget:** Mechanical move; file-count exception only. At most 300 edited lines excluding pure renames, 10 code files read in full, and 40 KB of document inputs. Split before work if the mechanical edits need more.

## Inputs

- [Spec: move and packaging](../spec.md#implementation-decisions) (32–34), [testing](../spec.md#testing-decisions) (56) and [criterion 4](../spec.md#acceptance-criteria) (65).
- [Task scope](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#scope) (36) and [README layout](../../../README.md#layout) (36–48).
- Current files and ranges: `package.json:1–51`, `pnpm-workspace.yaml:1–3`, `scripts/build.ts:7–33`, `scripts/package-check.ts:12–31`, `scripts/stand.ts:166–194`, `.github/workflows/check.yml:14–55`, `vitest.config.ts:5–22`, `tests/client/panel.test.tsx:11–69`, `tests/tooling/package.test.ts:7–53`. Follow path references only where the move affects them.

## Expected changes

- Move the package manifest, `src/{host,client}/`, `cordis.patch.yml`, `locale/` and `icon.svg`. Keep a root tooling manifest; adjust `pnpm-workspace.yaml` and the lockfile only as required by the move.
- Retarget `scripts/build.ts`, `scripts/package-check.ts`, `scripts/stand.ts`, root TypeScript and Vitest configs, and affected ESLint, Knip, ignore and formatting paths. Update existing tests that resolve the old paths (component, client module, package and lint-config tests), `.github/workflows/check.yml` only where needed, and the README layout. Keep root script names and targets behaviorally equivalent.
- This ticket owns the path migration. No generator, new dependencies, product API or test fixture here.

## Acceptance criteria

- [x] Root frozen install, `pnpm run check` and `pnpm run check:package` pass locally; packing and the existing stand command path target the moved package rather than the tooling root.
- [x] The `apply(ctx)` component tests still check the same placeholder, localization and accessibility. No new UI or Host behavior is introduced.
- [x] CI retains Linux/macOS/Windows checks, package and commit jobs and unchanged coverage floors. Verify stand routing with offline seams; do not start a stand or open a PR in this ticket.

## Comments

- 2026-12-24 (UTC): Moved the package in `50955ed`, with review fixes in `560b09f`. The archive keeps a short README linking to the root documentation rather than duplicating the development instructions. The placeholder and coverage floors are unchanged.
- Review from `f0365c8`: Standards found three minor issues; Spec found one minor, overlapping with Standards. Corrected the stale README paths and included the package README in Markdown lint. The same reviewers checked the fixes; no critical or major findings remain. Retained the explicit build and pack paths rather than adding a locator API in a mechanical move. The offline routing and archive checks cover those paths.
- Verified on Linux: frozen install, `pnpm run check` (131 tests plus 26 offline stand tests), `pnpm run check:package`, and `git diff --check`. The Linux/macOS/Windows CI matrix and package and commit jobs were verified in configuration, not in remote runs. No stand, browser or PR was started.
