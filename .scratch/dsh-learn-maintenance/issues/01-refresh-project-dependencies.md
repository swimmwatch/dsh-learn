# 01: Refresh DSH Learn project dependencies

**Task ID:** `dsh-learn-maintenance-01`

**Stage:** Standalone maintenance beside product milestone 2; not a milestone gate.

**Blocked by:** None (the previous product milestone's acceptance and refactoring are resolved).

**Starts when:** This record is merged, Dot verifies a normal free slot and coordinates any overlapping manifest, lockfile or tooling work, and no product-milestone acceptance is active.

**Issue:** #190

**Status:** claimed

**Route:** [Small Task](../../../WORKFLOW.md#route-small-task). The owner authorized normal automatic implementation and merge on 30 December 2026 at 02:48 MSK; no additional merge confirmation is required after the workflow gates pass. Dot starts the separate implementation Session. This planning change is not a claim.

**Sources:** [root manifest](../../../package.json), [Learn manifest](../../../packages/learn/package.json), [workspace](../../../pnpm-workspace.yaml), [lockfile](../../../pnpm-lock.yaml), [RPC fixture manifest](../../../tests/fixtures/rpc/packages/rpc-fixture/package.json), [disposable stand pins](../../../scripts/stand/layout.ts), [hosted checks](../../../.github/workflows/check.yml), [required checks](../../../WORKFLOW.md#required-checks), [isolated product check](../../../WORKFLOW.md#product-check), [stage map](../../dsh-learn-roadmap/map.md#maintenance-beside-milestone-2).

**Designs:** none: this Task has no panel screen.

## Context

The owner commissioned a one-time project dependency refresh with automatic merge when verified. The milestone 2 refactoring reviews and simplifies existing code; it excludes new dependencies. Release and listing Tasks own readiness and publication decisions, not this refresh. Runtime tools prepared by the course creation skill and the separate execution environment are not host upgrade targets here.

## Goal

Deliver a reproducible repository dependency baseline with safe updates and no avoidable change to DSH Learn behavior or its supported environments.

## Scope

- Pin the fresh base and inventory every maintained project manifest and lockfile importer, including repository-managed test fixtures outside the workspace. Include direct runtime, peer, optional and development packages, all resolved transitive versions and their parent paths, pinned build/test/lint/package tools and repository-owned CI and disposable-stand pins. Identify separately dependencies constrained by the Host or shared SDK; record the reason for retaining such a pin without upgrading a working Host. Record the current pin/range, reason it is present, candidate, evidence and disposition; account for unchanged dependencies too.
- Check the official tagged releases, migration notes, supported engines/platforms, peer requirements, licenses, and upstream security advisories. Prefer the latest stable compatible minor or patch for the current supported line. Take a major only for a small, mechanically reviewable compatible migration with existing or focused regression proof. Defer replacements, incompatible peer sets, larger migrations, uncertain compatibility and unsupported upgrades. State exact candidate versions, blockers and what would unblock them. Never report an advisory as resolved unless the candidate lockfile no longer selects the affected version in scope.
- Update in cohesive, reviewable sets. Regenerate the workspace lockfile with the project package manager and verify a clean frozen install with it. Review unexpected graph, source, integrity, lifecycle-script or peer changes; explain all intentional transitive deltas. Prefer normal parent updates to transitive overrides; use no forced audit remediation, broad lockfile churn, prerelease upgrade without a justified existing pin, widened support claim, or disabled gate.
- Keep product APIs, persisted data, permissions, public Host integration and UI behavior unchanged. Limit any code/configuration adjustment to the smallest compatible migration and its evidence. Keep the task bounded: defer work that would require a larger route or an owner decision. Coordinate exclusive write ownership with Dot and recheck fresh main before the final candidate; never write into or reset another Task's branch or worktree.

## Business logic

No product rule changes. The learner should see the same course, reading, progress and current agent flows. Use the existing behavior and failure expectations as independent regression assertions.

## Data

No schema, store generation, migration or learner data change. Keep the reproducible lockfile and the maintenance record, with sanitized check and cleanup receipts; do not commit generated artifacts or stand data.

## Contract

No public API or storage contract changes. Retain the supported Node/DSH/platform contracts and verify the host-supplied packages, peer boundaries and packaged output on the pinned compatible setup. A newer Host version is not a reason to alter that contract in this task.

## Dependencies

Milestone 1 [acceptance](../../dsh-learn-roadmap/issues/64-accept-reading.md) and [refactoring](../../dsh-learn-roadmap/issues/71-refactor-milestone-1.md) are closed. The milestone 2 [refactoring](../../dsh-learn-roadmap/issues/72-refactor-milestone-2.md) and the [release/listing preparation](../../dsh-learn-roadmap/issues/70-plugin-page-and-listing.md) are separate, not blockers or consumers of a new gate. Reuse the current product baseline and coordinate with active feature Tasks that touch the same inputs.

## Acceptance Criteria

- [ ] An inventory accounts for every current runtime, optional, peer, development and transitive resolution and repository build/test/CI tool pin. It links official release, advisory and compatibility evidence for the selected or deferred updates.
- [ ] Applied updates are safe stable minor/patch versions or explicitly justified small compatible majors. Manifests and lockfile agree, the clean frozen install passes, and every changed resolution, compatibility adjustment and deferred candidate is explained. No forced audit update, unrelated functional change or weakened check.
- [ ] Required local review and checks, focused affected regressions, package/commit checks and the exact hosted candidate pass. The packed candidate actually loads on the authorized disposable stand and passes the applicable product, panel and accessibility checks with retained evidence. Blocked or unrun work is not a pass.
- [ ] The final report gives the project dependency/tool versions before and after, deferred versions and reasons, exact base/head/check results and the cleanup receipt. Merge only through the authorized automatic workflow; no deployment or release.

## Testing

Use the existing lockfile/install, dependency contract and package checks first. Identify affected owned seams from the changed graph and rerun their smallest regressions: build/pack and public exports, native Host/Client integration or affected readers/storage where applicable. Keep the corrected integration's locked full `check`, `check:package`, commit policy and all required hosted jobs. Use the [isolated product check](../../../WORKFLOW.md#product-check) with the actual packed candidate and safe fixtures, including affected and already merged applicable scenarios; keep product and offline evidence distinct. Clean only the owned worktree, caches and disposable stand after preserving evidence as [the workflow requires](../../../docs/agents/task-runs.md#final-cleanup-and-receipt).

## Out of Scope

A dependency bot or recurring schedule, broad major migration, new feature or gate, working Host or profile updates, lasting/acceptance-stand updates, agent-installed vendor runtime updates, publication, version bump for a release, deployment, and changes to other Tasks or their order. The authorization is for the verified maintenance merge, not a bypass of existing security, compatibility or evidence gates.

## Comments

- 2026-12-30 00:15 UTC — Claim #190 on `task-dsh-learn-maintenance-01` from
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`. The clean main copy fast-forwarded to that base.
  The task and workflow matched `origin/main`, no acceptance was active, and 3 of 5 slots were
  in use before the claim. Published DSL-11, DSL-15 and DSL-47 plans and diffs showed no
  shared package manifest or lockfile work to coordinate. `pnpm install --frozen-lockfile`
  on the pinned base exited 0 in the task worktree. Only Claim; implementation not started.
  Small Task scope: compatible minor/patch updates and only small, verifiably compatible
  major migrations. Defer substantial migrations to separate larger work.
- 2026-12-30 00:15 UTC — Owner-confirmed model routing for the temporary Codex Connect override:
  ordinary `openai-codex/gpt-6.2-sol` `high` (confirmed);
  complex `openai-codex/gpt-6.2-sol` `xhigh` (confirmed).
  Subagent routing to request: implementer `openai-codex/gpt-6.2-sol` `high`;
  reviewer `openai-codex/gpt-6.2-sol` `xhigh`;
  researcher `openai-codex/gpt-6.1-terra` `medium`;
  simple `openai-codex/gpt-6-luna` `low`.
  Every subagent launch passes `provider`, `model` and `reasoning_effort` together and is
  recorded as `requested`; no subagent launched in Claim. The override stays until the final
  plugin is installed and verified.
