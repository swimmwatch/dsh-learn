# 01: Refresh DSH Learn project dependencies

**Task ID:** `dsh-learn-maintenance-01`

**Stage:** Standalone maintenance beside product milestone 2; not a milestone gate.

**Blocked by:** None (the previous product milestone's acceptance and refactoring are resolved).

**Starts when:** This record is merged, Dot verifies a normal free slot and coordinates any overlapping manifest, lockfile or tooling work, and no product-milestone acceptance is active.

**Issue:** #190

**Status:** resolved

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
- 2026-12-30 00:32 UTC — Implementation at `c0b5f181876fa70b205775f0941cd950a8041a6a`, compared
  with `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`. The [inventory and version decisions](../../../docs/research/dependency-refresh-2026-12-30.md)
  cover the six pins, two importers, maintained fixtures and build/CI/stand pins; the full
  version/edge inventory and exact command, inputs, exits, stdout and stderr are kept in
  `.local/task-runs/dsh-learn-maintenance-01/implementation-evidence.md` and adjacent receipts.
  Frozen installs exited 0 (`frozen-clean`, `frozen-worktree`); the exact lockfile is unchanged
  by installation. Audit exited 1 on both graphs (`base-audit`, `candidate-audit`): 12 to 9 existing
  advisories, three CSS reports removed and none added; nine remain, including two high.
  Focused read/extraction, material publication, lint configuration, both type-check projects,
  build and native RPC passed. The first paired package/native test command exited 1 on the
  archive test's unchanged 5-second timeout (`focused-package-native`); the separate serial
  rerun (`focused-archive-serial`) passed with exit 0. Neither replaces the full check.
- 2026-12-30 00:32 UTC — Independent review at the implementation point: Standards 2 minor,
  Spec 1 minor; no critical or major findings. Both reviewers used
  `openai-codex/gpt-6.2-sol` with `xhigh` requested; research used
  `openai-codex/gpt-6.1-terra` with `medium` requested. All four calls supplied the explicit
  provider, model and reasoning effort. Documentation now records the unresolved optional
  typed-lint peers, actual RPC fixture resolution paths and links to the receipts. No code,
  manifests or lockfile changed as a result of review. Product, CI and merge are later steps.
- 2026-12-30 00:41 UTC — First locked aggregate on `ca7355e5ef669497752803be28ffa112cd15b862`
  exited 1 in ESLint after both typechecks passed (`corrected-full.*`); later aggregate stages
  did not run. Separately, `check:package` exited 0 (`corrected-package.*`). The new lint rule
  flagged one already-inferred `unknown` callback annotation. Remove only that annotation in
  [the Client stream](../../../packages/learn/src/client/watch-changes.ts); keep its guard,
  validation paths, test expectations and lint gates unchanged. Use the existing stream tests
  and compare actual Host/Web bundles before and after the source-only type edit.
- 2026-12-30 00:50 UTC — Both original reviewers rechecked
  `b21df2c49e9231b7eaed0b15c19f3cbc36546afd`: all three minor findings closed; no new findings.
  Scoped lint, both typechecks, build and the 29 existing stream tests exited 0 (`annotation-*`).
  Host and Web bundle blob IDs match before and after the annotation edit.
  The corrected locked `pnpm run check` with `VITEST_MAX_WORKERS=1` exited 0 on that head and
  base `a8ad88a2e70790e7d2902bc9e8fa632fbe321597` (`corrected-full-r2.*`): type coverage
  99.81% Host and 100% Client; 3,148 tests passed and three skipped; all 150 offline stand
  helper tests passed. Separately, `pnpm run check:package` exited 0 (`corrected-package-r2.*`).
  The verified lockfile blob is `749a931b3846a65660305cc4ca1ebbea0eb9a29a`; this final entry
  changes only the task record. `commit-policy.*` holds push-time lint receipts for every
  non-merge commit in the current base-to-head range. Status stays claimed. No product check,
  hosted CI, pull request, merge, or stand update was run in this implementation step.
- 2026-12-30 00:55 UTC — Reserve disposable stand port `43186` for this Task until final
  Task cleanup. The preceding pool ports `43180`, `43182`, and `43184` are reserved by active
  DSL-11, DSL-15, and DSL-47; `43186` had no listener and no other Task reservation. This
  checkout had no existing disposable home. Product check is limited to the packed candidate,
  native activation and existing deterministic fixtures, with no model or lasting stand.
- 2026-12-30 01:06 UTC — Product check on `6f09485927519c91de1a2b6854b80d5850ac6035`,
  base `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`. Only Task-record edits separate it from
  reviewed and verified code `b21df2c49e9231b7eaed0b15c19f3cbc36546afd`. The two independent
  rechecks are complete, no critical or major findings open; no duplicate review. Verified the
  original locked aggregate and package receipts: both exit 0, 3,148 tests passed, three skipped,
  150 offline helpers passed. Product scope research requested `openai-codex/gpt-6.1-terra`
  `medium`; the browser witness requested `openai-codex/gpt-6-luna` `low` with all three arguments.
  Fresh native activation on `43186` without model passed (HTTP 401 before sign-in), with exact
  archive SHA-256 `e589cb4f797b6f25e7f6ed45a875be667adecccb35c8ad0dd43cce760086e878`;
  `check:package` on that archive exited 0 and installed Host/Web blobs matched the build.
  Base light/dark browser and axe check: one pass, exit 0, no uncaught page errors. The expanded
  scenario exited 1 before the reading sequence because the preinstalled Claude theme was absent.
  No new theme was installed. Native `change-sample` exited 0 and confirmed the exact write;
  reading/focus/disabled/error and workspace/chat scenarios, and persisted readback after restart,
  are not verified. Product gate **incomplete**. Keep the two attempts separate in
  `.local/task-runs/dsh-learn-maintenance-01/product-evidence.md` and adjacent exact receipts.
- 2026-12-30 01:06 UTC — Cleanup not verified. The owned stop exited 1: launcher stopped,
  home ownership could not be verified and state was preserved; native status confirms this.
  There was no listener on `43186` at the recheck. No reset or restart followed the refusal.
  Keep the retained disposable home, its reservation and evidence intact. The verified archive,
  sanitized diagnostics and panel screenshots are retained under the Task's evidence directory.
  No PR, hosted CI, merge or lasting stand update; status remains claimed.
- 2026-12-30 01:12 UTC — Scope and pre-merge evidence rechecked against record
  `5cdb33c3cafacb2c22177a613ddabdd201b6b041`. The [maintenance map](../../dsh-learn-roadmap/map.md#maintenance-beside-milestone-2)
  and this Task's `Designs: none` do not require a separate Claude theme matrix. The
  [product route](../../../WORKFLOW.md#product-check) requires the installed archive, default
  light/dark accessibility and applicable existing-product scenarios; the extra theme in the
  expanded fixture is not itself a gate for #190. No theme was installed. Baseline
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`, reviewed source
  `b21df2c49e9231b7eaed0b15c19f3cbc36546afd`, archive identity and passing receipts are
  unchanged. Reuse the recorded archive/activation, default light/dark axe and exact native
  fixture change; no checks on unchanged inputs were rerun. Reading/navigation, focus,
  unavailable/error and disabled states, chat/workspace switches and post-restart readback
  are still unproved on the packed candidate. The product gate is incomplete, not a pass.
- 2026-12-30 01:12 UTC — Read-only stand status and port probe (`product-followup-status.*`,
  `product-followup-verdict.json`) confirm retained state and no listener on `43186`. The
  [owned stand rules](../../../README.md#test-stand) forbid reusing or resetting this home
  after the checked stop could not verify ownership. The absence of a listener does not
  retire the run. No retry, bypass, new environment, PR or merge; keep the task claimed and
  preserve its home and evidence. Continue only the unproved scenarios when a supported,
  verified disposable stand can be used without violating the current constraints.
- 2026-12-30 01:15 UTC — Owner authorized one alternate disposable profile for the
  remaining product witnesses. A fresh independent researcher confirmed the retained-home
  refusal on `43186`; leave that home and its run files intact. Reserve `43188` for this
  Task's alternate private worktree after verifying no listener and no other active Task
  reference to that port. No theme or model; use only the existing synthetic scenarios and
  prior evidence for checks already proved on the exact candidate. Keep both reservations
  until the outcome and cleanup are recorded.
- 2026-12-30 01:22 UTC — Alternate disposable check at `ef9714516f8f649585acd4250209d541dcccba45`,
  base `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`; only the Task record differs from reviewed
  source `b21df2c49e9231b7eaed0b15c19f3cbc36546afd`. The fresh researcher used `openai-codex`
  / `gpt-6.1-terra` / `medium`, explicitly requested. Native start on `43188` exited 0 with
  the exact previously checked archive SHA-256
  `e589cb4f797b6f25e7f6ed45a875be667adecccb35c8ad0dd43cce760086e878`. No separate package,
  aggregate, or base-library axe rerun. The limited native browser run exited 0 (2 passed,
  4 skipped): All Courses page one with disabled Previous and the controlled native storage
  refusal with Retry. The exact reading keyboard/inner-scroll witness passed separately.
  The material witness exited 1: Base Light had 12 code-token contrast failures and two
  incomplete nodes; the scoped Base Dark receipt was 0/0. This reproduces the recorded
  [SDK signature from Task 82](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L539-L552),
  already tracked by [Task 86](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#L90-L96).
  No new candidate regression or whole-reading pass is inferred. Full reading/navigation,
  unavailable source and chat/workspace switching are not proved. Existing ordinary change
  requires the optional skin; its continuation is bound to another run's port. No bypass or
  theme installation. Exact commands and sanitized evidence are in
  `.local/task-runs/dsh-learn-maintenance-01/product-evidence.md` and `alternate-product-evidence/`.
- 2026-12-30 01:22 UTC — The fresh fixture's one `change-sample` exited 0 and confirmed its
  write. The owned stop on `43188` again exited 1 after launcher shutdown because home
  ownership was not verified. Read-only status confirmed retained state; there was no
  listener at the recheck. Restart, persisted readback and reset did not run. Preserve both
  homes and both reservations. Product gate remains incomplete; no PR or merge.
- 2026-12-30 01:27 UTC — Read-only stop diagnosis from the complete saved command receipts:
  both ports exited 1 with the same `home ownership could not be verified; state preserved`
  branch. In [stand.ts](../../../scripts/stand.ts#L1054-L1077) that message follows the
  acknowledged stop, a successful wait for all known PIDs to disappear and a free-port check.
  The decisive condition is `observed.unreadable === true` in the final
  [home scan](../../../scripts/stand.ts#L948-L971): at least one still-live same-UID candidate
  had `EACCES` or `EPERM` reading its process environment
  ([classification](../../../scripts/stand.ts#L866-L895)). The receipts do not distinguish
  errno, identify the process, or show it used the home. The missing fact is a complete proof
  that no live process still used this exact home; no listener is not that proof. The
  [existing synthetic test](../../../tests/stand/stop-ownership.test.ts#L250-L269) exercises
  this exact outcome. [DSL-82](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L745-L751)
  recorded the same stop refusal before #190; the ownership path did not change since its
  resolution. It does not show that the same process caused either later refusal.
  Follow-up belongs in a separate disposable-stand lifecycle tooling Task, not this dependency
  refresh. First report only safe denial counts by error class and make the bounded retirement
  wait require both an empty known-PID set and a complete home scan; preserve state if still
  unreadable. Then add a guarded continuation for a natively recorded, verified stop
  acknowledgement: retire only after revalidating the exact stored run, complete home scan and
  free port. Do not invent acknowledgement for existing retained records. A persistent denial
  needs an approved environment that can make the complete observation, not a port or flag
  change and not skipping denied processes. Until then do not reuse either home. The strict
  product gate still has the existing SDK contrast failure and unproved scenarios, including
  post-restart readback; cleanup is not proved. No code change, stand operation, test rerun,
  PR or merge in this diagnosis; status remains claimed.
- 2026-12-30 06:53 UTC — The owner superseded the separate-repair proposal: reuse the
  approved DSL-15 lifecycle only. `a72f7f81` and `2b5589cce715f8a7a78c52f74ce421cbe613832c`
  were checked at `88ac96022772fb7ef502721c8fc14bb617478327`. The unpublished local proof
  `544b0f7bcd92df4097919a0cfc6051e4679044ce`, based on `2e8c852b`, used only those runtime
  stand changes, preserving the merged DSL-85 fresh-profile guard before setup. No Learn code,
  dependencies, fixture or browser test changed. The shared lifecycle is still owned by DSL-15
  for merging and was not pushed from this Task. No separate repair Task was created.
- 2026-12-30 06:53 UTC — With a fresh owned profile on the verified reserved `43186`, both
  no-model starts used the previously checked archive SHA-256
  `e589cb4f797b6f25e7f6ed45a875be667adecccb35c8ad0dd43cce760086e878`. Native readback was
  `initial`; one fixture change was acknowledged; owned stop and status exited 0 with no
  namespace init and no listener; a restart in the same profile confirmed exact `changed`
  readback. Final owned stop, status and reset all exited 0; fresh disposable data directories
  are absent and `43186` is free. The earlier retained homes on `43186` and `43188` were not
  operated on or retrofitted. No repeat of the aggregate, standalone package check, proven
  library path, base axe, or known SDK contrast audit. See `reuse-lifecycle/native/` in the
  Task's evidence directory for the exact archive, readback, lifecycle and cleanup receipts.
- 2026-12-30 06:53 UTC — One existing no-theme `legacy-image` Playwright witness, executed
  by the same `openai-codex/gpt-6-luna` (`low`) browser executor, exited 1 (one failed, one
  skipped). It opened All Courses but timed out on the exact `Маршрут по кварталу` button
  ([locator](../../../tests/e2e/russian-design-reading.ts#L149-L151)); it did not reach
  source/media or Retry assertions. No repeat or interpretation as a Learn regression. The
  ordinary chat/workspace witness in `change` remains coupled to the optional theme; the
  stock `continue` reading mode is bound to another run's port. Those live product scenarios
  remain unproved.
  Native restart/cleanup are now proved for the fresh home only; the full product gate is
  not a pass. No PR or merge; status remains claimed.
- 2026-12-30 07:11 UTC — The remaining product witnesses passed on the same isolated
  validation checkout `544b0f7bcd92df4097919a0cfc6051e4679044ce`, base
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`, with the exact reviewed archive SHA-256
  `e589cb4f797b6f25e7f6ed45a875be667adecccb35c8ad0dd43cce760086e878`. The original
  no-model fixture seeded «Маршрут по кварталу». The first private run hit the stale
  3-course setup expectation; the observed panel had 5 courses. With only the private
  selection corrected, native title search, chat/workspace switches with retained filter
  and open step, later prepared lesson and marker without a write, pinned and unavailable
  sources, and the saved PDF all passed. That run still exited 1 on an old program-heading
  focus expectation. The separate exact keyboard witness passed: final Next opens the
  program and focuses the initiating row, as the [existing contract test](../../../tests/client/step-material.test.tsx#L707-L715)
  requires. The separate image witness passed an ordinary native GET, controlled refusal,
  focused Retry and successful native reload without rereading the step, program or source.
  Keep both failed receipts distinct from the two passing narrow runs. No product or
  tracked test code changed; the private selection was restored. Prior archive, stock
  panel, disabled/storage-error and restart proofs still apply. The previously recorded
  SDK contrast issue was not rerun or marked passed. No model or theme.
- 2026-12-30 07:11 UTC — The scoped product gate is complete. Native `stop`, `status`
  and `reset` on the current fresh profile exited 0; namespace init, listener and its
  disposable data were absent. Earlier fenced homes were not accessed. Exact receipts,
  first failures, corrected focus contract, Retry evidence and cleanup are retained in
  `.local/task-runs/dsh-learn-maintenance-01/reuse-lifecycle/final-witness/`. No shared
  lifecycle commit is in the published #190 branch. Proceed to the own PR, not merge.
- 2026-12-30 07:13 UTC — [PR #194](https://github.com/swimmwatch/dsh-learn/pull/194) opened
  against `main` at base `a8ad88a2e70790e7d2902bc9e8fa632fbe321597` after the scoped product
  gate passed. The package changelog uses the allocated PR number. The final code remains
  `b21df2c49e9231b7eaed0b15c19f3cbc36546afd` with record-only and changelog changes after that
  check. Frozen install, locked aggregate, exact archive checks, Standards and Spec rechecks,
  directed native and browser witnesses, and fresh profile cleanup are recorded above. The
  residual registry advisories, earlier fenced homes and previously recorded SDK contrast
  result are not claimed resolved. Hosted checks on the final PR head and the serialized
  merge are still required; status is resolved on this branch for that workflow, not merged.
- 2026-12-30 07:55 UTC — Dot designated PR #194 the sole owner of the common Windows CI
  correction. PR #193 merged as `8f145b19`; current `origin/main` is
  `4ad684e882beb761fc29ab686df2264819b047e7` after the subsequent documentation-only #188.
  Both are integrated without changing the #190 dependency delta. On the old #194 head
  `b6675960`, Windows jobs `163101532673` and `163108828499` each hit eight 5,000 ms timeouts
  in different cases, with three and seven SQLite cleanup `EBUSY` errors, respectively.
  Main-suite times were 250.66 and 257.82 seconds; comparable #193 with two workers passed in
  202.79 seconds, and #192 timed out on the original lockfile. The runner/SQLite dependency
  graph is unchanged; concurrent native I/O is a hypothesis, not a measured cause.
  Change only Windows `VITEST_MAX_WORKERS` from `2` to `1`; keep the complete suite, timeout,
  coverage thresholds, 15-minute job deadline and required matrix. PR #192 retains ownership
  of the separate disposable lifecycle patch; none is included here. On the new product
  base after #193, the four reader/dispatch files passed (119 cases). The initial focused
  studied-mark run used stale generated RPC output; `check:package` rebuilt and passed,
  then all 54 studied-mark cases passed. No product or test source change for the CI fix.
  Retain the prior exact-archive product receipts for the dependency-only scope; do not
  equate them to the new integrated archive. Await all five fresh hosted checks and verify
  evidence applicability and merge order before merging. Sanitized first failures, timings,
  and corrected local receipts: `.local/task-runs/dsh-learn-maintenance-01/windows-ci-52701390781/`.
- 2026-12-30 08:46 UTC — The first one-worker Windows matrix on `56c0db02` had one
  5,000 ms timeout in the deletion acknowledgement matrix, 3,243 passed, 14 skipped, and
  no SQLite cleanup errors. The isolated Windows file passed 24/24 before and after the
  scoped fixture correction (diagnostic runs `52714139577` and `52714577799`). Distinct
  phase markers measured native domain opening at 136–151 ms on disk and 1–2 ms in memory;
  the four complete acknowledgement cases took 174–255 ms and 9–12 ms, respectively.
  That measures avoidable disk setup, not the cause of the historical five-second outlier.
  Only four injected-acknowledgement cases use a fresh in-memory native SQLite database;
  all assertions, native storage code, and separate file/reopen cases are retained. The
  local complete file passed 24/24, and scoped lint, format, and review passed. Keep one
  Windows worker: these four cases do not prove that two workers are safe for the entire
  matrix. No timeout or coverage change, no diagnostic workflow in PR #194. One fresh
  required matrix on the corrected candidate before any merge.
