# Milestone 1 refactoring survey

## Pins

Source and checklist commit: `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. Checklist blob: `b17976925f90dd4f0385834415537a9920c49172`.

All unqualified repository paths, line ranges and evidence below refer to that Git pin. The governing recipe is `docs/agents/refactoring.md:20–32,52–66`; the checklist is `docs/agents/refactoring-checklist.md:9–89`; item 42 is at line 31. See `AGENTS.md:96–120`, `docs/ARCHITECTURE.md:5–90,154–176`, the design pattern catalog, the worked Survey example, and `GLOSSARY.md` with ADRs 0001–0003 for the corresponding policy and names.

**Decided by Dot:** Use the canonical project skill from `.agents/skills/improve-codebase-architecture/SKILL.md` (expanded for this step) when absent from the installed catalog, with `codebase-design` and `dsh-orchestration`. Use this Survey record instead of the generic HTML and follow-up question. No profile or skill installation.

## Inventory and assignments

`git ls-tree -r -z --full-tree` supplied 1640 exact paths: 616 included, 1024 excluded, 0 unresolved. The NUL-delimited tree and classified path multiset match. Included paths and primary lists match with no duplicate owners or extra paths. This establishes structural reconciliation only.

| Shard | Primary owner (role) | Assigned paths | Fully read |
| --- | --- | --- | --- |
| Authoring | `authoring` | 69 | 69 |
| Host and storage | `storage-host` | 63 | 63 |
| Reading and materials | `reading` | 73 | 73 |
| Library and Client | `library-client` | 103 | 103 |
| Practice | `practice` | 81 | 81 |
| Tooling | `tooling` | 75 | 75 |
| Execution probes | `execution-probes` | 98 | 98 |
| Research probes | `research-probes` | 54 | 54 |

This is one classification per path; the included rows for each shard are its exact path assignment. Exclusion codes share a rationale for paths with the same proven role; neither tracking nor ignore rules determined the code inventory. The active branch-count, board-query and CI-equivalence algorithms in `docs/agents/task-runs.md:9–16,41–47,69–80` are assigned to Tooling, as are the self-contained worked fixture and RPC stand fixture. Historical replay notes that invoke separately owned scripts are reference material.

| Exact path | Classification | Shard or provenance code |
| --- | --- | --- |
| `.agents/skills/LICENSE` | excluded | `vendor-skill` |
| `.agents/skills/ask-matt/PHASE-BOUNDARIES.md` | excluded | `vendor-skill` |
| `.agents/skills/ask-matt/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/ask-matt/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/chief-of-staff/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/chief-of-staff/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/claude-handoff/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/claude-handoff/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/code-review/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/code-review/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/codebase-design/DEEPENING.md` | excluded | `vendor-skill` |
| `.agents/skills/codebase-design/DESIGN-IT-TWICE.md` | excluded | `vendor-skill` |
| `.agents/skills/codebase-design/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/codebase-design/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/diagnosing-bugs/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/diagnosing-bugs/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/diagnosing-bugs/scripts/hitl-loop.template.sh` | excluded | `vendor-skill` |
| `.agents/skills/domain-modeling/ADR-FORMAT.md` | excluded | `vendor-skill` |
| `.agents/skills/domain-modeling/GLOSSARY-FORMAT.md` | excluded | `vendor-skill` |
| `.agents/skills/domain-modeling/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/domain-modeling/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/git-guardrails-claude-code/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/git-guardrails-claude-code/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/git-guardrails-claude-code/scripts/block-dangerous-git.sh` | excluded | `vendor-skill` |
| `.agents/skills/grill-me/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/grill-me/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/grill-with-docs/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/grill-with-docs/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/grilling/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/grilling/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/handoff/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/handoff/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/implement-spec/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/implement-spec/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/implement/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/implement/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/improve-codebase-architecture/HTML-REPORT.md` | excluded | `vendor-skill` |
| `.agents/skills/improve-codebase-architecture/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/improve-codebase-architecture/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/loop-me/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/loop-me/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/migrate-to-shoehorn/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/migrate-to-shoehorn/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/pr/CREDITS.md` | excluded | `vendor-skill` |
| `.agents/skills/pr/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/pr/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/prototype/LOGIC.md` | excluded | `vendor-skill` |
| `.agents/skills/prototype/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/prototype/UI.md` | excluded | `vendor-skill` |
| `.agents/skills/prototype/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/research/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/research/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/retro/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/retro/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/scaffold-exercises/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/scaffold-exercises/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/setup-matt-pocock-skills/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-matt-pocock-skills/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/setup-matt-pocock-skills/domain.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-matt-pocock-skills/issue-tracker-github.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-matt-pocock-skills/issue-tracker-gitlab.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-matt-pocock-skills/issue-tracker-local.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-matt-pocock-skills/triage-labels.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-pre-commit/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-pre-commit/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/setup-ts-deep-modules/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/setup-ts-deep-modules/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/setup-ts-deep-modules/dependency-cruiser.config.cjs` | excluded | `vendor-skill` |
| `.agents/skills/software-factory/EXAMPLE-TASKS.md` | excluded | `vendor-skill` |
| `.agents/skills/software-factory/GIT-HOSTS.md` | excluded | `vendor-skill` |
| `.agents/skills/software-factory/OBSERVABILITY-PLATFORMS.md` | excluded | `vendor-skill` |
| `.agents/skills/software-factory/RUNNERS.md` | excluded | `vendor-skill` |
| `.agents/skills/software-factory/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/software-factory/TICKET-TRACKERS.md` | excluded | `vendor-skill` |
| `.agents/skills/tdd/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/tdd/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/tdd/mocking.md` | excluded | `vendor-skill` |
| `.agents/skills/tdd/tests.md` | excluded | `vendor-skill` |
| `.agents/skills/teach/GLOSSARY-FORMAT.md` | excluded | `vendor-skill` |
| `.agents/skills/teach/LEARNING-RECORD-FORMAT.md` | excluded | `vendor-skill` |
| `.agents/skills/teach/MISSION-FORMAT.md` | excluded | `vendor-skill` |
| `.agents/skills/teach/RESOURCES-FORMAT.md` | excluded | `vendor-skill` |
| `.agents/skills/teach/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/teach/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/ticket-self-check/SKILL.md` | excluded | `agent-guide` |
| `.agents/skills/to-questionnaire/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/to-questionnaire/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/to-spec/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/to-spec/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/to-tickets/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/to-tickets/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/triage/AGENT-BRIEF.md` | excluded | `vendor-skill` |
| `.agents/skills/triage/OUT-OF-SCOPE.md` | excluded | `vendor-skill` |
| `.agents/skills/triage/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/triage/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/wait-what/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/wait-what/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/wayfinder/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/wayfinder/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/wizard/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/wizard/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/wizard/template.sh` | excluded | `vendor-skill` |
| `.agents/skills/writing-beats/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/writing-beats/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/writing-for-agents/SKILL-MECHANICS.md` | excluded | `vendor-skill` |
| `.agents/skills/writing-for-agents/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/writing-for-agents/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/writing-fragments/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/writing-fragments/agents/openai.yaml` | excluded | `vendor-skill` |
| `.agents/skills/writing-shape/SKILL.md` | excluded | `vendor-skill` |
| `.agents/skills/writing-shape/agents/openai.yaml` | excluded | `vendor-skill` |
| `.editorconfig` | included | Tooling |
| `.gitattributes` | included | Tooling |
| `.github/pull_request_template.md` | excluded | `pr-template` |
| `.github/workflows/check.yml` | included | Tooling |
| `.gitignore` | included | Tooling |
| `.markdownlint-cli2.jsonc` | included | Tooling |
| `.prettierignore` | included | Tooling |
| `.scratch/design-preparation-2026-11-17/accessibility-audit-2066.md` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/affected-audit-2074.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/approval-2066.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/approved-fixes-report.md` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/catalog-2066.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/coding-agent-package/README.md` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/coding-agent-package/verification-checklist.md` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/design-md-source-manifest.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/effective-paint-evidence-2083.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/effective-paint-final-receipt.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/effective-paint-reconciliation.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/fix-after-2066.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/fix-final-receipt.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/handoff-clarifications.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/handoff-state-index.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/handoff-transition-index.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-000.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-010.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/page-6355b972-e08b-8059-8008-f10516204281-chunk-000.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/snapshot-receipt-2066.json` | excluded | `design-preparation` |
| `.scratch/design-preparation-2026-11-17/visual-review-independent.md` | excluded | `design-preparation` |
| `.scratch/design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/coding-agent-checkpoint-2246/README.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/coding-agent-checkpoint-2246/catalogue.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/coding-agent-checkpoint-2246/governance-dispositions.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/coding-agent-checkpoint-2246/handoff.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/coding-agent-checkpoint-2246/manifest.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/coding-agent-current/README.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/contrast-dark-placeholder-applied-2126.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/contrast-data-review.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/contrast-geometry-attribution.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/dark-copy-readback-2250.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/dark-render-plan-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/dark-svg-verification.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/dark-visual-dispositions-2253.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/design-color-delta-2124.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/design-verification-current.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-alpha-retention-approval.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-b0-product-result.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-b1-media-binding-retention-approval-2246.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-b1-product-readback.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-b1-product-result.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-b2-scope-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-c-composition-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-c-cross-axis-retention-approval-2246.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-c-residual-layout-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-c-special-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-current-dispositions-2246.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-f-retention-approval-2246.json` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-marker-plan-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-typography-pilot-stop-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/governance-typography-recovery-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/handoff-current-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/renderer-input-reproduction-2153.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/spec.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/visual-light-100-2246.md` | excluded | `design-current` |
| `.scratch/design-remaining-2084/visual-light/b1-product-1440.png` | excluded | `design-current` |
| `.scratch/design-remaining-2084/visual-light/b1-product-480.png` | excluded | `design-current` |
| `.scratch/design-screen-defects/run.md` | excluded | `design-screen` |
| `.scratch/design-screen-defects/screen-review-queue.json` | excluded | `design-screen` |
| `.scratch/design-workflow-2026-11-12/design-final-review-2026-11-16.md` | excluded | `design-history` |
| `.scratch/design-workflow-2026-11-12/final-handoff.md` | excluded | `design-history` |
| `.scratch/design-workflow-2026-11-12/geometry-code-640.png` | excluded | `design-history` |
| `.scratch/design-workflow-2026-11-12/overlay-runtime-final-2065.md` | excluded | `design-history` |
| `.scratch/design-workflow-2026-11-12/spec.md` | excluded | `design-history` |
| `.scratch/dsh-learn-roadmap-03/evidence.mjs` | included | Execution probes |
| `.scratch/dsh-learn-roadmap-03/live-summary.csv` | excluded | `task03-capture` |
| `.scratch/dsh-learn-roadmap-05/issues/01-project-course-snapshot.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/02-read-sidebar-availability.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/03-seed-opt-in-sample-set.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/04-query-canonical-page.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/05-derive-diagnostic-wait.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/06-replay-confirmed-invalidations.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/07-expose-native-library-operations.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/08-keep-one-window-live.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/09-show-course-status.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/10-show-load-empty-error.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/issues/11-browse-four-views.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-05/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-06/issues/01-open-from-library.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-06/issues/02-read-confirmed-summary.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-06/issues/03-read-description-and-topics.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-06/issues/04-keep-about-current.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-06/issues/05-fit-and-verify-about.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-06/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-06/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-07/issues/01-read-published-program.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-07/issues/02-open-course-program.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-07/issues/03-show-lesson-and-outline.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-07/issues/04-keep-program-current.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-07/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-07/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/01-published-step.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/02-source-proof.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/03-course-file-http.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/04-course-file-bytes.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/05-source-records.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/06-host-integration.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/07-step-window.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/08-text-material.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/09-source-and-image.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/10-reading-fixture.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/issues/11-reading-journey.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-08/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/01-validate-tool-requests.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/02-frame-tool-answers.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/03-store-course-agent-records.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/04-find-profile-courses.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/05-read-course-detail.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/06-update-course-details.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/07-link-course-conversation.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/08-interpret-native-answer.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/09-prove-deletion-scope.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/10-decide-course-deletion.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/11-recover-course-cleanup.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/12-deliver-native-course-tools.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/issues/13-compose-course-tools.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-13/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/01-move-package.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/02-pin-protocol-inputs.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/03-build-product-archive.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/04-type-errors-and-input-limits.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/05-build-rpc-fixture-host.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/06-verify-rpc-fixture-client.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/07-check-generator-regressions.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/08-generated-copy-checks.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/09-build-native-product-archive.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/issues/10-declare-native-archive-targets.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-45/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/01-package-native-sqlite.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/02-lock-profile-database.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/03-validate-course-record.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/04-validate-plan-versions.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/05-validate-published-lessons.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/06-validate-course-history-and-metadata.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/07-compose-private-store.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/08-read-and-classify-records.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/09-fence-unknown-generations.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/10-write-confirmed-records.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/11-wire-and-verify-packed-store.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/12-validate-last-place.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/13-use-last-place-repository.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/14-confirm-one-record-write-scope.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/15-correlate-write-diagnostics.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/16-track-post-commit-events.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/17-track-request-error-adapters.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/18-track-input-forms.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/19-track-filtering-and-listing.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/20-track-specification-predicates.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/21-track-ordered-recovery.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/22-track-worker-operation-context.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/23-track-test-traceability.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/24-record-inapplicable-frameworks.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/25-track-resource-lifecycle.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/26-track-import-and-ci-gates.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/27-fix-private-store-review-regressions.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/28-fix-native-sqlite-activation.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/29-adapt-agent-guidance.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/30-fix-plan-and-history-invariants.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/31-fix-published-lesson-invariants.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/32-prove-portable-native-record-reopen.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/33-classify-native-storage-open-failures.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/34-fix-generation-inventory-and-write-fence.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/35-preserve-unreadable-last-place.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/36-fix-last-place-write-boundary.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/37-read-acknowledged-last-place.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/38-wire-last-place-ports.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/39-bound-storage-startup-diagnostics.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/40-own-course-table-contracts.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/41-compose-owned-course-inventory.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/42-diagnose-existing-generation.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/43-type-dependent-storage-errors.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/44-report-required-version-on-read.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/issues/45-type-native-write-outcomes.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-54/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/01-local-status.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/02-runner-outcomes.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/03-owned-cleanup.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/04-engine-profile-status.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/05-change-protocol.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/06-container-lifecycle.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/07-check-result.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/08-boundary-proof.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/09-resource-proof.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/10-profile-readiness.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/11-renew-proof.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/12-recover-and-remove.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/13-private-runner-handoff.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/14-bounded-runner-dispatch.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/15-python-typescript-reports.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/16-go-runner-reports.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/17-owned-listener-lifecycle.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/18-decode-change-replies.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/19-check-flow-coverage.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/20-bounded-proof-evidence.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/21-ipc-denial-evidence.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/22-named-install-failures.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/23-native-check-adapter.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/24-native-check-streams.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/25-running-ipc-authorization.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/26-native-check-cleanup.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/27-deadline-stop-evidence.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/28-native-proof-inspection.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/29-first-profile-proof.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/30-fixed-profile-controls.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/31-late-download-failure.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/32-complete-profile-qualification.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/33-runner-restart-state.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/34-runner-private-state-file.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/35-restore-completed-profile-evidence.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/36-discover-owned-checks.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/37-await-owned-check-inactivity.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/38-complete-owned-removal-and-restart.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/39-ordinary-deadline-evidence.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/40-native-product-control-test.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/41-go-bounded-tmp-exec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/issues/42-go-fixed-ipc-compatibility.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-56/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/01-stage-owned-files.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/02-clear-interrupted-change.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/03-read-remove-owned-files.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/04-preserve-damaged-change.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/05-round-trip-stored-text.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/06-order-startup-recovery.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/07-queue-and-publish-course-change.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/08-protect-referenced-files.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/09-publish-course-content.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/10-clean-startup-leftovers.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/11-verify-native-outcomes.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/12-prove-downgrade-preservation.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/13-prove-crash-recovery.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/14-seed-disposable-course.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/15-change-disposable-course.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/16-exclude-sample-from-package.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/17-stabilize-generation-fixtures.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/18-adapt-native-course-publication.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/19-publish-authoritative-course-content.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/20-wire-native-course-publication.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/21-acknowledge-authoritative-course.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/22-commit-authored-course-authority.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/23-establish-internal-course-draft.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/24-publish-authored-compositions-together.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/issues/25-wire-internal-course-bootstrap.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-60/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-63/issues/01-qualify-without-self-check.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-63/issues/02-align-readiness-guidance.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-63/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-63/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-77/issues/01-document-expression-readability.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-77/issues/02-diagnose-logical-operands.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-77/issues/03-repair-reported-expressions.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-77/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-77/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-78/issues/01-pattern-decision.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-78/issues/02-pattern-catalog.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-78/issues/03-pinned-survey.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-78/issues/04-synthetic-survey-evidence.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-78/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap-78/spec.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/01-dsh-interfaces.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/02-course-storage-design.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/04-material-processing-design.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/05-course-library.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/06-course-about.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/07-course-program.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/08-text-step.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/09-lesson-diagrams.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/10-media-step.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/11-mark-studied-progress.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/12-continue-where-left.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/13-agent-course-tools.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/14-onboarding-profile.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/15-start-diagnostic.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/16-plan-from-sources.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/17-prepare-module.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/18-long-preparation.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/19-plan-changes.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/20-teacher-help.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/21-choice-exercises.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/22-numeric-matching.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/23-other-task-types.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/24-attempts-limits.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/25-pass-threshold.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/26-best-or-last.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/27-agent-graded-text.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/28-file-answers.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/29-revisions-best.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/30-solutions-and-corrections.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/31-execution-build-consent.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/32-run-submit-code.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/33-runner-unavailable-limits.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/34-executable-generation.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/35-languages-add-remove.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/36-web-data-exercises.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/37-platforms-updates.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/38-books-large-files.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/39-unread-parts.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/40-source-versions.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/41-quote-step.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/42-export-course.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/43-import-course.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/44-coverage-review.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/45-package-rpc-storage.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/46-processing-environment.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/47-course-knowledge-base.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/48-add-materials.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/49-local-documents.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/50-slides-illustrations.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/51-sql-exercises.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/52-html-css-exercises.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/53-local-recordings.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/54-safe-storage.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/55-cloud-processing.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/56-closed-container.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/57-trial-run.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/58-formulas-random-values.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/59-recipient-onboarding.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/60-write-and-recover.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/61-code-structure.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/62-rust-exercises.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/63-no-restriction-check-on-computers.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/64-accept-reading.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/65-accept-own-start.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/66-accept-own-course.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/67-accept-exercises.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/68-accept-code-large.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/69-accept-exchange-release.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/70-plugin-page-and-listing.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/71-refactor-milestone-1.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/72-refactor-milestone-2.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/73-refactor-milestone-3.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/74-refactor-milestone-4.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/75-refactor-milestone-5.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/76-refactor-milestone-6.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/77-expression-readability.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/map.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn-roadmap/screens.md` | excluded | `tracker-reference` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/LICENSE.txt` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/regular-circle-question.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/regular-circle.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/regular-clone.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/regular-file-lines.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/regular-square.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-arrow-down.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-arrow-left.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-arrow-right.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-arrow-up.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-bars.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-book-open.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-broom.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-check.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-chevron-down.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-chevron-left.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-chevron-right.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-chevron-up.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-circle-exclamation.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-code.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-download.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-expand.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-gear.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-house.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-pause.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-play.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-question.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-thumbtack.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/fontawesome-6.7.2/solid-volume-high.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/lucide-0.468.0/LICENSE.txt` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/lucide-0.468.0/circle-alert.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/assets/lucide-0.468.0/square-terminal.svg` | excluded | `design-icon` |
| `.scratch/dsh-learn/claude-role-mapping.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/claude-static-aliases.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/components/pill-matrix-checkpoint.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/components/tag-matrix-checkpoint.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/disclosure-row-recipe.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/menu-recipe.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/onboarding.md` | excluded | `product-reference` |
| `.scratch/dsh-learn/prd.md` | excluded | `product-reference` |
| `.scratch/dsh-learn/review-dispatch.cjs` | included | Tooling |
| `.scratch/dsh-learn/review-dispatch.test.cjs` | included | Tooling |
| `.scratch/dsh-learn/reviews/code-toolbar-source-verification.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/finite-cells-p2-c1.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/full-library-accessibility-audit.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/full-library-audit-snapshot.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/full-library-snapshot-receipt.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/full-library-token-audit.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/independent-batch-overlays.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/input-lead-reconciliation.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/pill-inline-visual-review.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/static-closure-p2-c1.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/static-closure-p2-c2.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/static-closure-p2-c4.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/static-closure-p2-c5.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/reviews/static-final-three.md` | excluded | `design-recipes` |
| `.scratch/dsh-learn/selection-context-reference.md` | excluded | `product-reference` |
| `.scratch/dsh-learn/selection-plugin-research.md` | excluded | `product-reference` |
| `.scratch/dsh-learn/state-dot-recipe.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/stepik-exact-run.json` | excluded | `design-recipes` |
| `.scratch/dsh-learn/stepik-learning-flow-reference.md` | excluded | `product-reference` |
| `.scratch/dsh-learn/stepik-progress-reference.md` | excluded | `product-reference` |
| `.scratch/dsh-learn/stepik-task-types-reference.md` | excluded | `product-reference` |
| `.scratch/dsh-learn/technical-design.md` | excluded | `product-reference` |
| `.scratch/exercise-mvp/README.md` | excluded | `prototype-readme` |
| `.scratch/exercise-mvp/exercises/SOURCES.md` | excluded | `prototype-readme` |
| `.scratch/exercise-mvp/exercises/go/two-fer/.docs/instructions.md` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/go/two-fer/.meta/config.json` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/go/two-fer/.meta/example.go` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/go/two-fer/cases_test.go` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/go/two-fer/go.mod` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/go/two-fer/two_fer.go` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/go/two-fer/two_fer_test.go` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/python/two-fer/.docs/instructions.md` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/python/two-fer/.meta/config.json` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/python/two-fer/.meta/example.py` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/python/two-fer/two_fer.py` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/python/two-fer/two_fer_test.py` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/typescript/two-fer/.docs/instructions.md` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/typescript/two-fer/.meta/config.json` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/typescript/two-fer/.meta/proof.ci.ts` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/typescript/two-fer/two-fer.test.ts` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/exercises/typescript/two-fer/two-fer.ts` | excluded | `exercism-original` |
| `.scratch/exercise-mvp/package.json` | included | Execution probes |
| `.scratch/exercise-mvp/pnpm-lock.yaml` | included | Execution probes |
| `.scratch/exercise-mvp/src/client/index.html` | included | Execution probes |
| `.scratch/exercise-mvp/src/client/main.js` | included | Execution probes |
| `.scratch/exercise-mvp/src/client/style.css` | included | Execution probes |
| `.scratch/exercise-mvp/src/server/runner.js` | included | Execution probes |
| `.scratch/exercise-mvp/src/server/server.js` | included | Execution probes |
| `.scratch/exercise-mvp/tests/integration.js` | included | Execution probes |
| `.scratch/exercise-mvp/tests/runner.test.js` | included | Execution probes |
| `.scratch/experiments/README.md` | excluded | `experiment-readme` |
| `.scratch/experiments/checks/formula-check.mjs` | included | Research probes |
| `.scratch/experiments/checks/recorded/web-selectors.txt` | excluded | `checks-output` |
| `.scratch/experiments/checks/web-selectors.mjs` | included | Research probes |
| `.scratch/experiments/exercism/check_rules.py` | included | Execution probes |
| `.scratch/experiments/exercism/docker-facts.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/both-files-error/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/both-files-error/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/both-files-error/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/both-files-error/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct-empty-cache/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct-empty-cache/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/correct-empty-cache/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct-empty-cache/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct-module-index/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct-module-index/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/correct-module-index/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct-module-index/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/correct/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/correct/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/deferred-output-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/deferred-output-wrong/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/deferred-output-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/deferred-output-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/deferred-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/deferred-output/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/deferred-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/deferred-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-all-tests-2/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-all-tests-2/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-all-tests-2/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-all-tests-2/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-all-tests/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-all-tests/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-all-tests/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-all-tests/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-last-test/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-last-test/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-last-test/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-last-test/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-2/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-2/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-one-test-2/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-2/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-3/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-3/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-one-test-3/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-3/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-empty-cache/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-empty-cache/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-one-test-empty-cache/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-empty-cache/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-taskids/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-taskids/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-one-test-taskids/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test-taskids/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exception-one-test/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exception-one-test/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exit-one-test/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exit-one-test/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exit-one-test/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exit-one-test/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exit-zero/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exit-zero/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/exit-zero/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/exit-zero/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/hidden-output-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/hidden-output-wrong/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/hidden-output-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/hidden-output-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/hidden-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/hidden-output/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/hidden-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/hidden-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/long-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/long-output/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/long-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/long-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/low-memory-empty-cache/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/low-memory-empty-cache/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/low-memory-empty-cache/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/low-memory-empty-cache/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/low-memory/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/low-memory/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/low-memory/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/low-memory/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/memory-limit/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/memory-limit/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/memory-limit/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/memory-limit/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/missing-function/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/missing-function/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/missing-function/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/missing-function/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/package-init-panic/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/package-init-panic/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/package-init-panic/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/package-init-panic/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/recursion/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/recursion/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/recursion/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/recursion/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/stderr-output-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/stderr-output-wrong/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/stderr-output-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/stderr-output-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/syntax-error/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/syntax-error/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/syntax-error/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/syntax-error/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/tests-broken/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/tests-broken/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/tests-broken/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/tests-broken/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/tests-missing/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/tests-missing/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/tests-missing/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/tests-missing/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/time-limit/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/time-limit/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/time-limit/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/type-error/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/type-error/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/type-error/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/type-error/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/wrong-signature/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/wrong-signature/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/wrong-signature/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/wrong-signature/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/wrong/probe.go` | included | Execution probes |
| `.scratch/experiments/exercism/go/wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/go/wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/correct/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/correct/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/correct/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/correct/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/deferred-output-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/deferred-output-wrong/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/deferred-output-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/deferred-output-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exception-all-tests/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exception-all-tests/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/exception-all-tests/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exception-all-tests/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exception-one-test/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exception-one-test/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/exception-one-test/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exception-one-test/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exit-one-test/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exit-one-test/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/exit-one-test/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/exit-one-test/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hard-exit/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hard-exit/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/hard-exit/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hidden-output-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hidden-output-wrong/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/hidden-output-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hidden-output-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hidden-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hidden-output/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/hidden-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/hidden-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/import-exception/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/import-exception/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/import-exception/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/import-exception/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/long-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/long-output/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/long-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/long-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/low-memory/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/low-memory/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/low-memory/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/memory-limit/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/memory-limit/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/memory-limit/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/missing-function/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/missing-function/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/missing-function/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/missing-function/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/recursion/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/recursion/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/recursion/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/recursion/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/shared-state-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/shared-state-wrong/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/shared-state-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/shared-state-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/solution-assert/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/solution-assert/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/solution-assert/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/solution-assert/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/syntax-error/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/syntax-error/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/syntax-error/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/syntax-error/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/tests-broken/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/tests-broken/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/tests-broken/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/tests-broken/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/tests-missing/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/tests-missing/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/tests-missing/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/tests-missing/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/time-limit/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/time-limit/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/time-limit/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/wrong/probe.py` | included | Execution probes |
| `.scratch/experiments/exercism/python/wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/python/wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/show.py` | included | Execution probes |
| `.scratch/experiments/exercism/sql.py` | included | Execution probes |
| `.scratch/experiments/exercism/sql/query-attach.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-correct.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-memory-limit.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-no-table.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-program-command.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-runtime-error.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-same-names-no-rows.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-setup-error.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-syntax-error.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-time-limit.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-two-statements.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/query-unknown-column.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/runner-broken/probe.sql` | included | Execution probes |
| `.scratch/experiments/exercism/sql/runner-broken/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/sql/runner-broken/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/sql/runner-correct/probe.sql` | included | Execution probes |
| `.scratch/experiments/exercism/sql/runner-correct/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/sql/runner-correct/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/sql/runner-wrong/probe.sql` | included | Execution probes |
| `.scratch/experiments/exercism/sql/runner-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/sql/runner-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/sql/types-classes.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-controls.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-empty.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-endless.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-expressions.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-infinity.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-insert-returning.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-no-table.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-second-silent.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-second-statement.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-semicolon-comment.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-unknown-column.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql/types-unknown-table.json` | excluded | `runner-sql-output` |
| `.scratch/experiments/exercism/sql_types.py` | included | Execution probes |
| `.scratch/experiments/exercism/trial.py` | included | Execution probes |
| `.scratch/experiments/exercism/trial/go-exception.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/go-exit-one.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/go-input-and-helper.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/go-memory-limit.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/go-no-main.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/go-syntax-error.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/go-time-limit.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/go-type-error.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/python-exception.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/python-exit-one.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/python-input-and-helper.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/python-memory-limit.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/python-syntax-error.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/python-time-limit.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-exception.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-exit-one.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-input-and-helper.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-memory-heap.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-memory-limit.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-syntax-error.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-time-limit.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/trial/typescript-type-error.json` | excluded | `runner-trial-output` |
| `.scratch/experiments/exercism/typescript/both-files-error/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/both-files-error/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/both-files-error/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/both-files-error/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/correct/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/correct/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/correct/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/correct/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/deferred-output-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/deferred-output-wrong/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/deferred-output-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/deferred-output-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/deferred-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/deferred-output/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/deferred-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/deferred-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-all-tests/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-all-tests/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/exception-all-tests/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-all-tests/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-native/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-native/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/exception-native/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-native/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-one-test/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-one-test/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/exception-one-test/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exception-one-test/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exit-one-test/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exit-one-test/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/exit-one-test/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/exit-one-test/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/hidden-output-wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/hidden-output-wrong/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/hidden-output-wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/hidden-output-wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/hidden-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/hidden-output/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/hidden-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/hidden-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/import-exception/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/import-exception/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/import-exception/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/import-exception/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/long-output/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/long-output/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/long-output/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/long-output/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/low-memory/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/low-memory/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/low-memory/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-heap-no-option/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-heap-no-option/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/memory-heap-no-option/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-heap-no-option/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-heap/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-heap/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/memory-heap/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-heap/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-limit/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-limit/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/memory-limit/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/memory-limit/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/missing-function/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/missing-function/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/missing-function/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/missing-function/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/recursion/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/recursion/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/recursion/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/recursion/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/syntax-error/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/syntax-error/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/syntax-error/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/syntax-error/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/tests-broken/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/tests-broken/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/tests-broken/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/tests-broken/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/tests-missing/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/tests-missing/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/tests-missing/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/tests-missing/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/time-limit/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/time-limit/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/time-limit/results-before-kill.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/time-limit/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/type-error/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/type-error/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/type-error/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/type-error/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/wrong-signature/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/wrong-signature/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/wrong-signature/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/wrong-signature/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/wrong/log-tail.txt` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/wrong/probe.ts` | included | Execution probes |
| `.scratch/experiments/exercism/typescript/wrong/results.json` | excluded | `runner-observation` |
| `.scratch/experiments/exercism/typescript/wrong/run.json` | excluded | `runner-observation` |
| `.scratch/experiments/mineru/Dockerfile` | included | Research probes |
| `.scratch/experiments/mineru/checks.py` | included | Research probes |
| `.scratch/experiments/mineru/deskew.py` | included | Research probes |
| `.scratch/experiments/mineru/deskew_check.py` | included | Research probes |
| `.scratch/experiments/mineru/deskew_known.py` | included | Research probes |
| `.scratch/experiments/mineru/gen.py` | included | Research probes |
| `.scratch/experiments/mineru/gen_q.py` | included | Research probes |
| `.scratch/experiments/mineru/gen_t.py` | included | Research probes |
| `.scratch/experiments/mineru/invent.py` | included | Research probes |
| `.scratch/experiments/mineru/recorded/basic/ru_scan/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/damaged/f_badjpeg/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/damaged/f_badpages/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/damaged/f_blank/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/file-auto/ru_mixeddoc/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/flash/office_docx/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/flash/office_pptx/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/standard-txt/ru_text/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/standard/en_scan/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/standard/ru_poor/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/standard/ru_scan/markdown.md` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/standard/ru_scan/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/standard/ru_scan/structured_content.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/p17/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/p17fix/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/q_a300/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/t10/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/t15/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/t19/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/t19fix/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/t25/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/v90/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/tilt/v90fix/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/truth.json` | included | Research probes |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_badjpeg/p0002/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_badpages/p0001/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_badpages/p0002/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_badpages/p0003/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_badpages/p0004/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_badpages/p0005/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_blank/p0001/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_blank/p0002/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_blank/p0003/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_blank/p0004/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_blank/p0005/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-damaged/f_blank/p0006/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0001/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0001/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0002/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0002/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0003/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0003/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0004/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0004/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0005/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0005/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0006/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0006/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0007/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0007/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0008/middle_json.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/recorded/worker-mixed/p0008/part.json` | excluded | `mineru-output` |
| `.scratch/experiments/mineru/run.py` | included | Research probes |
| `.scratch/experiments/mineru/runswap.py` | included | Research probes |
| `.scratch/experiments/mineru/score.py` | included | Research probes |
| `.scratch/experiments/mineru/scorew.py` | included | Research probes |
| `.scratch/experiments/mineru/src/en.txt` | excluded | `mineru-corpus` |
| `.scratch/experiments/mineru/src/ru.txt` | excluded | `mineru-corpus` |
| `.scratch/experiments/mineru/words.py` | included | Research probes |
| `.scratch/experiments/mineru/worker.py` | included | Research probes |
| `.scratch/experiments/rpc/generate.mjs` | included | Research probes |
| `.scratch/experiments/rpc/package-lock.json` | included | Research probes |
| `.scratch/experiments/rpc/package.json` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/cordis.patch.yml` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/icon.svg` | excluded | `package-icon` |
| `.scratch/experiments/rpc/packages/learn/locale/en.json` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/locale/ru.json` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/package.json` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/scripts/build.ts` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/src/client/host-types.ts` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/src/client/index.ts` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/src/client/locale.ts` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/src/client/panel.tsx` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/src/host/index.ts` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/src/host/types.ts` | included | Research probes |
| `.scratch/experiments/rpc/packages/learn/tsconfig.host.json` | included | Research probes |
| `.scratch/experiments/rpc/probe.mjs` | included | Research probes |
| `.scratch/experiments/rpc/recorded/probe.txt` | excluded | `rpc-output` |
| `.scratch/experiments/rpc/recorded/typert.host.d.ts` | excluded | `rpc-output` |
| `.scratch/experiments/rpc/recorded/typert.host.js` | excluded | `rpc-output` |
| `.scratch/experiments/rpc/recorded/typert.remote-client.d.ts` | excluded | `rpc-output` |
| `.scratch/experiments/rpc/recorded/typert.remote-client.d.ts.map` | excluded | `rpc-output` |
| `.scratch/experiments/rpc/recorded/typert.remote-client.js` | excluded | `rpc-output` |
| `.scratch/experiments/rpc/tsconfig.host.json` | included | Research probes |
| `.scratch/experiments/storage/envelope-probe.mjs` | included | Research probes |
| `.scratch/experiments/storage/recorded/envelope-probe.txt` | excluded | `storage-output` |
| `.scratch/experiments/storage/recorded/two-writers-probe.txt` | excluded | `storage-output` |
| `.scratch/experiments/storage/two-writers-probe.mjs` | included | Research probes |
| `.scratch/experiments/vectors/behave.mjs` | included | Research probes |
| `.scratch/experiments/vectors/bench.mjs` | included | Research probes |
| `.scratch/experiments/vectors/chunks.py` | included | Research probes |
| `.scratch/experiments/vectors/clash.mjs` | included | Research probes |
| `.scratch/experiments/vectors/clash2.mjs` | included | Research probes |
| `.scratch/experiments/vectors/cont.mjs` | included | Research probes |
| `.scratch/experiments/vectors/corpus.py` | included | Research probes |
| `.scratch/experiments/vectors/data/corpus-2k.jsonl` | excluded | `vector-corpus` |
| `.scratch/experiments/vectors/data/questions.json` | included | Research probes |
| `.scratch/experiments/vectors/idle.mjs` | included | Research probes |
| `.scratch/experiments/vectors/logs/06-vk.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/4b-vk.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/8b-vk.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/cpu-book.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/cpu-locked.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/idle.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/qdrant-behave.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/qdrant-bench.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/qdrant-clash.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/qdrant-container.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/qdrant-move.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/qdrant-quant.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/logs/quality.txt` | excluded | `vector-output` |
| `.scratch/experiments/vectors/move.mjs` | included | Research probes |
| `.scratch/experiments/vectors/net.mjs` | included | Research probes |
| `.scratch/experiments/vectors/package-lock.json` | included | Research probes |
| `.scratch/experiments/vectors/package.json` | included | Research probes |
| `.scratch/experiments/vectors/qd.mjs` | included | Research probes |
| `.scratch/experiments/vectors/quality.py` | included | Research probes |
| `.scratch/experiments/vectors/quant.mjs` | included | Research probes |
| `.scratch/experiments/vectors/qwen.mjs` | included | Research probes |
| `AGENTS.md` | excluded | `repo-reference` |
| `CHANGELOG.md` | excluded | `repo-reference` |
| `DESIGN.md` | excluded | `repo-reference` |
| `GLOSSARY.md` | excluded | `repo-reference` |
| `README.md` | excluded | `repo-reference` |
| `WORKFLOW.md` | excluded | `repo-reference` |
| `commitlint.config.js` | included | Tooling |
| `docs/ARCHITECTURE.md` | excluded | `repo-reference` |
| `docs/CONTRIBUTING.md` | excluded | `repo-reference` |
| `docs/INTEGRATIONS.md` | excluded | `repo-reference` |
| `docs/LINTING.md` | excluded | `repo-reference` |
| `docs/RPC-BUILD.md` | excluded | `repo-reference` |
| `docs/TEST-STAND.md` | excluded | `repo-reference` |
| `docs/adr/0001-course-storage-and-recovery.md` | excluded | `repo-reference` |
| `docs/adr/0002-local-material-processing-and-rebuildable-search.md` | excluded | `repo-reference` |
| `docs/adr/0003-local-practice-execution-boundary.md` | excluded | `repo-reference` |
| `docs/agents/acceptance.md` | excluded | `repo-reference` |
| `docs/agents/design-pattern-catalog.md` | excluded | `repo-reference` |
| `docs/agents/domain.md` | excluded | `repo-reference` |
| `docs/agents/issue-tracker.md` | excluded | `repo-reference` |
| `docs/agents/larger-task-texts.md` | excluded | `repo-reference` |
| `docs/agents/refactoring-checklist.md` | excluded | `repo-reference` |
| `docs/agents/refactoring-survey-example.md` | included | Tooling |
| `docs/agents/refactoring.md` | excluded | `repo-reference` |
| `docs/agents/task-description-template.md` | excluded | `repo-reference` |
| `docs/agents/task-runs.md` | included | Tooling |
| `docs/agents/task-size.md` | excluded | `repo-reference` |
| `docs/agents/triage-labels.md` | excluded | `repo-reference` |
| `docs/business-logic/README.md` | excluded | `repo-reference` |
| `docs/business-logic/attempts-scores-progress.md` | excluded | `repo-reference` |
| `docs/business-logic/code-practice.md` | excluded | `repo-reference` |
| `docs/business-logic/course-sharing.md` | excluded | `repo-reference` |
| `docs/business-logic/course-structure.md` | excluded | `repo-reference` |
| `docs/business-logic/exercises.md` | excluded | `repo-reference` |
| `docs/business-logic/lesson-steps.md` | excluded | `repo-reference` |
| `docs/business-logic/library-and-navigation.md` | excluded | `repo-reference` |
| `docs/business-logic/materials.md` | excluded | `repo-reference` |
| `docs/business-logic/onboarding-and-diagnostic.md` | excluded | `repo-reference` |
| `docs/business-logic/open-work.md` | excluded | `repo-reference` |
| `docs/business-logic/owner-questions.md` | excluded | `repo-reference` |
| `docs/business-logic/plan-and-modules.md` | excluded | `repo-reference` |
| `docs/business-logic/teacher-help.md` | excluded | `repo-reference` |
| `docs/contracts/README.md` | excluded | `repo-reference` |
| `docs/contracts/conventions.md` | excluded | `repo-reference` |
| `docs/contracts/creation-course.md` | excluded | `repo-reference` |
| `docs/contracts/creation-materials.md` | excluded | `repo-reference` |
| `docs/contracts/entities.md` | excluded | `repo-reference` |
| `docs/contracts/entities/changes.md` | excluded | `repo-reference` |
| `docs/contracts/entities/common.md` | excluded | `repo-reference` |
| `docs/contracts/entities/course.md` | excluded | `repo-reference` |
| `docs/contracts/entities/learner.md` | excluded | `repo-reference` |
| `docs/contracts/entities/materials.md` | excluded | `repo-reference` |
| `docs/contracts/entities/persistence.md` | excluded | `repo-reference` |
| `docs/contracts/entities/practice.md` | excluded | `repo-reference` |
| `docs/contracts/entities/server-only.md` | excluded | `repo-reference` |
| `docs/contracts/entities/sharing.md` | excluded | `repo-reference` |
| `docs/contracts/exercises.md` | excluded | `repo-reference` |
| `docs/contracts/operations.md` | excluded | `repo-reference` |
| `docs/contracts/reading.md` | excluded | `repo-reference` |
| `docs/contracts/tools.md` | excluded | `repo-reference` |
| `docs/design-research/stepik/README.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/adaptation-recommendations.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/browser-capabilities.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/collection-protocol.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/design-system.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/evidence/analysis-measure.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/evidence/analysis-observer.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/evidence/analysis-pattern.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/evidence/analysis-taste.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/evidence/content-2026-11-08-steps.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/evidence/navigation-second-pass.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/evidence/practice-lesson-snapshots.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/research-plan.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/research/integration-review.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/research/practice-visual-validation.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/research/terra-content-design.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/research/terra-navigation.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/research/terra-practice.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/stepik.org.json` | excluded | `stepik-reference` |
| `docs/design-research/stepik/stepik.org.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/user-scenarios.md` | excluded | `stepik-reference` |
| `docs/design-research/stepik/ux-specification.md` | excluded | `stepik-reference` |
| `docs/design/penpot/button-base-checkpoint.json` | excluded | `penpot-reference` |
| `docs/design/penpot/button-matrix-checkpoint.json` | excluded | `penpot-reference` |
| `docs/design/penpot/component-coverage-matrix.md` | excluded | `penpot-reference` |
| `docs/design/penpot/component-library-acceptance.md` | excluded | `penpot-reference` |
| `docs/design/penpot/component-plan.md` | excluded | `penpot-reference` |
| `docs/design/penpot/design-decisions.md` | excluded | `penpot-reference` |
| `docs/design/penpot/design-workflow.md` | excluded | `penpot-reference` |
| `docs/design/penpot/foundation-proposal.md` | excluded | `penpot-reference` |
| `docs/design/penpot/penpot-discovery.json` | excluded | `penpot-reference` |
| `docs/design/penpot/pilot-components-checkpoint.json` | excluded | `penpot-reference` |
| `docs/design/penpot/pilot-screen-brief.md` | excluded | `penpot-reference` |
| `docs/design/penpot/primitives-checkpoint.json` | excluded | `penpot-reference` |
| `docs/design/penpot/research/claude-button-contract.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/claude-pilot-contract.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/claude-preview-tokens.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/component-matrix.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/font-policy.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/pilot-component-specs.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/sdk-inventory.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/sdk-public-primitives.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/theme-compatibility.md` | excluded | `penpot-reference` |
| `docs/design/penpot/research/ux-screen-map.md` | excluded | `penpot-reference` |
| `docs/design/penpot/screen-coverage-plan.md` | excluded | `penpot-reference` |
| `docs/design/penpot/semantics-checkpoint.json` | excluded | `penpot-reference` |
| `docs/research/code-execution-engines.md` | excluded | `repo-reference` |
| `docs/research/course-generation-approach.md` | excluded | `repo-reference` |
| `docs/research/document-ingestion-design.md` | excluded | `repo-reference` |
| `docs/research/document-processing-tools.md` | excluded | `repo-reference` |
| `docs/research/exercism-test-runners.md` | excluded | `repo-reference` |
| `docs/research/formulas-and-selectors.md` | excluded | `repo-reference` |
| `docs/research/harness-agent-capabilities.md` | excluded | `repo-reference` |
| `docs/research/ingestion-technology-options.md` | excluded | `repo-reference` |
| `docs/research/knowledge-base-search.md` | excluded | `repo-reference` |
| `docs/research/learning-design-methods.md` | excluded | `repo-reference` |
| `docs/research/mineru-local-processing.md` | excluded | `repo-reference` |
| `docs/research/openmaic-document-processing.md` | excluded | `repo-reference` |
| `docs/research/plugin-code-practices.md` | excluded | `repo-reference` |
| `docs/research/plugin-metadata.md` | excluded | `repo-reference` |
| `docs/research/stepik-generation-and-source-adaptation.md` | excluded | `repo-reference` |
| `docs/research/storage-and-lock.md` | excluded | `repo-reference` |
| `docs/research/task-04-fixture-evidence.md` | excluded | `repo-reference` |
| `docs/research/task-04-processing-releases.md` | excluded | `repo-reference` |
| `docs/research/typed-rpc-and-streams.md` | excluded | `rpc-history` |
| `eslint.config.js` | included | Tooling |
| `eslint.expression-readability.js` | included | Tooling |
| `eslint.import-boundaries.js` | included | Tooling |
| `knip.json` | included | Tooling |
| `package.json` | included | Tooling |
| `packages/learn/README.md` | excluded | `repo-reference` |
| `packages/learn/cordis.patch.yml` | included | Tooling |
| `packages/learn/generated-remote.d.ts` | included | Tooling |
| `packages/learn/icon.svg` | excluded | `package-icon` |
| `packages/learn/locale/en.json` | included | Library and Client |
| `packages/learn/locale/ru.json` | included | Library and Client |
| `packages/learn/package.json` | included | Tooling |
| `packages/learn/src/client/host-types.ts` | included | Library and Client |
| `packages/learn/src/client/index.ts` | included | Library and Client |
| `packages/learn/src/client/library/about-content-copy.ts` | included | Library and Client |
| `packages/learn/src/client/library/about-content.tsx` | included | Library and Client |
| `packages/learn/src/client/library/about-page.tsx` | included | Library and Client |
| `packages/learn/src/client/library/about-state-copy.ts` | included | Library and Client |
| `packages/learn/src/client/library/about-styles.ts` | included | Library and Client |
| `packages/learn/src/client/library/api.ts` | included | Library and Client |
| `packages/learn/src/client/library/course-items-copy.ts` | included | Library and Client |
| `packages/learn/src/client/library/course-items-style.ts` | included | Library and Client |
| `packages/learn/src/client/library/course-items.tsx` | included | Library and Client |
| `packages/learn/src/client/library/course-paging.ts` | included | Library and Client |
| `packages/learn/src/client/library/index.ts` | included | Library and Client |
| `packages/learn/src/client/library/list-state-locale.ts` | included | Library and Client |
| `packages/learn/src/client/library/list-state-styles.ts` | included | Library and Client |
| `packages/learn/src/client/library/list-state.tsx` | included | Library and Client |
| `packages/learn/src/client/library/pager.tsx` | included | Library and Client |
| `packages/learn/src/client/library/use-course-list.ts` | included | Library and Client |
| `packages/learn/src/client/library/view-copy.ts` | included | Library and Client |
| `packages/learn/src/client/library/view-definitions.ts` | included | Library and Client |
| `packages/learn/src/client/library/view-styles.ts` | included | Library and Client |
| `packages/learn/src/client/library/views.tsx` | included | Library and Client |
| `packages/learn/src/client/library/window.ts` | included | Library and Client |
| `packages/learn/src/client/locale.ts` | included | Library and Client |
| `packages/learn/src/client/panel.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/api.ts` | included | Library and Client |
| `packages/learn/src/client/reading/index.ts` | included | Library and Client |
| `packages/learn/src/client/reading/lesson-copy.ts` | included | Library and Client |
| `packages/learn/src/client/reading/lesson-frame.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/lesson-styles.ts` | included | Library and Client |
| `packages/learn/src/client/reading/outline.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/program-copy.ts` | included | Library and Client |
| `packages/learn/src/client/reading/program-page.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/program-style.ts` | included | Library and Client |
| `packages/learn/src/client/reading/safe-markdown.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/step-file-link.ts` | included | Library and Client |
| `packages/learn/src/client/reading/step-image.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/step-material.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/step-read.ts` | included | Library and Client |
| `packages/learn/src/client/reading/step-source.tsx` | included | Library and Client |
| `packages/learn/src/client/reading/use-step-source.ts` | included | Library and Client |
| `packages/learn/src/client/watch-changes.ts` | included | Library and Client |
| `packages/learn/src/host/authoring/index.ts` | included | Authoring |
| `packages/learn/src/host/authoring/model/course-operation-failure.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/change-course.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/course-admission.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/course-publication-port.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/decide-course-deletion.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/finish-course-deletion.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/link-course-conversation.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/preview-course-deletion.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/publish-course-content.ts` | included | Authoring |
| `packages/learn/src/host/authoring/service/update-course.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/authored-course-authority.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/authored-course-publication.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/authored-course-records.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/bind-authored-publication.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/check-authored-course.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/commit-authored-course.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-agent-records.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-change-key.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-change-record.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-conversation-links.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-deletion-decision.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-deletion-inventory.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-deletion-status.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-inventory.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-publication.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-rename-records.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/course-update.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/plan-version-record.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/planned-module.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/pre-material-deletions.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/publication-inventory.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/read-authored-course.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/recover-course-changes.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/source-reference.ts` | included | Authoring |
| `packages/learn/src/host/authoring/storage/write-authored-steps.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/archive-course-conversation.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/course-conversation-facts.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/course-deletion-reply.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/course-deletion-tool.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/course-icon-format.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/course-question.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/course-write-tools.ts` | included | Authoring |
| `packages/learn/src/host/authoring/tools/read-course-icon.ts` | included | Authoring |
| `packages/learn/src/host/index.ts` | included | Host and storage |
| `packages/learn/src/host/input-limits.ts` | included | Host and storage |
| `packages/learn/src/host/library/agent/course-management.ts` | included | Library and Client |
| `packages/learn/src/host/library/events/index.ts` | included | Library and Client |
| `packages/learn/src/host/library/index.ts` | included | Library and Client |
| `packages/learn/src/host/library/model.ts` | included | Library and Client |
| `packages/learn/src/host/library/service.ts` | included | Library and Client |
| `packages/learn/src/host/library/service/list-agent-courses.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/authored-course-draft.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/course-fields.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/course-ids.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/course-list.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/course-origin.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/course-record.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/current-course-program.ts` | included | Library and Client |
| `packages/learn/src/host/library/storage/diagnostic-record.ts` | included | Library and Client |
| `packages/learn/src/host/library/tools/course-answer-cursor.ts` | included | Library and Client |
| `packages/learn/src/host/library/tools/course-requests.ts` | included | Library and Client |
| `packages/learn/src/host/library/tools/course-tool-answer.ts` | included | Library and Client |
| `packages/learn/src/host/library/tools/course-tool-error.ts` | included | Library and Client |
| `packages/learn/src/host/library/tools/course-tool-operations.ts` | included | Library and Client |
| `packages/learn/src/host/library/tools/register-course-tools.ts` | included | Library and Client |
| `packages/learn/src/host/materials/index.ts` | included | Reading and materials |
| `packages/learn/src/host/materials/model/source-availability.ts` | included | Reading and materials |
| `packages/learn/src/host/materials/model/source-fragment.ts` | included | Reading and materials |
| `packages/learn/src/host/materials/service/source.ts` | included | Reading and materials |
| `packages/learn/src/host/materials/storage/source-records.ts` | included | Reading and materials |
| `packages/learn/src/host/materials/storage/source-snapshot.ts` | included | Reading and materials |
| `packages/learn/src/host/practice/model/go-report.ts` | included | Practice |
| `packages/learn/src/host/practice/model/python-report.ts` | included | Practice |
| `packages/learn/src/host/practice/model/runner-outcome.ts` | included | Practice |
| `packages/learn/src/host/practice/model/runner-report.ts` | included | Practice |
| `packages/learn/src/host/practice/model/typescript-report.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner-client.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-contract.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-coordinator.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-observation.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-record.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-reply.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-routes.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-state-codec.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/change-state.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/check-input.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/check-output.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/check-profile-scope.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/check-report.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/check-run.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/client-exchange.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/container-run.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/container-settings.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/container-stop.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/deadline-target.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/docker-check-adapter.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/docker-check-cleanup.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/docker-check-create.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/docker-check-discovery.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/docker-check-stop-evidence.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/docker-check-streams.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/docker-engine.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/engine-status.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/install-profile.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/listener-lifecycle.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/local-docker.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/local-server.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/owned-cleanup.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/owned-objects.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/pending-check-state.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/pinned-download-error.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/private-handoff.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/profile-controls-go.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/profile-controls-python.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/profile-controls-typescript.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/profile-controls.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/profile-state.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/qualification-codec.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/remove-profile.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/report-stop.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/request-body.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/restore-runner-state.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/runner-credentials.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/runner-json.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/runner-profiles.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/socket-address.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/status-contract.ts` | included | Practice |
| `packages/learn/src/host/practice/service/runner/status-validation.ts` | included | Practice |
| `packages/learn/src/host/reading/http/course-file-policy.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/http/course-file.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/index.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/model/file-link.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/model/module-view.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/model/step-navigation.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/service/course-file.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/service/last-place.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/service/program.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/service/read-agent-course.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/service/step.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/agent-course-snapshot.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/authored-composition.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/authored-step-content.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/authored-step-record.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/bind-course-leftovers.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/capture-owned-course-stage.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/composition-record.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-cleanup-receipt.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-deletion-files.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-file-access.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-file-record.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-file-repository.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-inventory.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-leftover-inventory.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-leftover-traversal.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-read-facts.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/course-writer.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/last-place-record.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/last-place-repository.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/last-place-write.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/owned-leftover-cleanup.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/program-snapshot.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/read-authored-module.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/remove-course-leftover.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/resume-course-file-cleanup.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/step-content-record.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/step-snapshot.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/stored-text-schema.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/stored-text.ts` | included | Reading and materials |
| `packages/learn/src/host/reading/storage/text-blocks.ts` | included | Reading and materials |
| `packages/learn/src/host/rpc.ts` | included | Host and storage |
| `packages/learn/src/host/sidebar-availability.ts` | included | Host and storage |
| `packages/learn/src/host/storage/course-file-errors.ts` | included | Host and storage |
| `packages/learn/src/host/storage/course-file-names.ts` | included | Host and storage |
| `packages/learn/src/host/storage/course-file-placement.ts` | included | Host and storage |
| `packages/learn/src/host/storage/course-file-references.ts` | included | Host and storage |
| `packages/learn/src/host/storage/course-write-queue.ts` | included | Host and storage |
| `packages/learn/src/host/storage/deletion-scope-evidence.ts` | included | Host and storage |
| `packages/learn/src/host/storage/generation-fence.ts` | included | Host and storage |
| `packages/learn/src/host/storage/generation-history.ts` | included | Host and storage |
| `packages/learn/src/host/storage/native-domain.ts` | included | Host and storage |
| `packages/learn/src/host/storage/next-owned-version.ts` | included | Host and storage |
| `packages/learn/src/host/storage/owned-course-path.ts` | included | Host and storage |
| `packages/learn/src/host/storage/owned-directory-chain.ts` | included | Host and storage |
| `packages/learn/src/host/storage/private-store.ts` | included | Host and storage |
| `packages/learn/src/host/storage/profile-lock.ts` | included | Host and storage |
| `packages/learn/src/host/storage/profile-store-lock.ts` | included | Host and storage |
| `packages/learn/src/host/storage/profile-store-startup.ts` | included | Host and storage |
| `packages/learn/src/host/storage/read-course-file.ts` | included | Host and storage |
| `packages/learn/src/host/storage/record-envelope.ts` | included | Host and storage |
| `packages/learn/src/host/storage/record-formats.ts` | included | Host and storage |
| `packages/learn/src/host/storage/record-read-errors.ts` | included | Host and storage |
| `packages/learn/src/host/storage/record-reader.ts` | included | Host and storage |
| `packages/learn/src/host/storage/record-writer.ts` | included | Host and storage |
| `packages/learn/src/host/storage/remove-course-file.ts` | included | Host and storage |
| `packages/learn/src/host/storage/set-aside-record.ts` | included | Host and storage |
| `packages/learn/src/host/storage/stage-course-file.ts` | included | Host and storage |
| `packages/learn/src/host/storage/staged-course-bytes.ts` | included | Host and storage |
| `packages/learn/src/host/storage/startup-recovery.ts` | included | Host and storage |
| `packages/learn/src/host/storage/store-error.ts` | included | Host and storage |
| `packages/learn/src/host/storage/store-readiness.ts` | included | Host and storage |
| `packages/learn/src/host/storage/store-state.ts` | included | Host and storage |
| `packages/learn/src/host/storage/store-write-errors.ts` | included | Host and storage |
| `packages/learn/src/host/storage/stream-course-file.ts` | included | Host and storage |
| `packages/learn/src/host/storage/verified-course-file.ts` | included | Host and storage |
| `packages/learn/src/host/types.ts` | included | Host and storage |
| `packages/learn/src/shared/change-cursor.ts` | included | Host and storage |
| `packages/learn/src/shared/course-file-address.ts` | included | Host and storage |
| `packages/learn/src/shared/course-page.ts` | included | Host and storage |
| `packages/learn/src/shared/course-read-errors.ts` | included | Host and storage |
| `packages/learn/src/shared/course-search.ts` | included | Host and storage |
| `packages/learn/src/shared/input-limits.ts` | included | Host and storage |
| `packages/learn/src/shared/language-tag.ts` | included | Host and storage |
| `packages/learn/src/shared/record-id.ts` | included | Host and storage |
| `packages/learn/src/shared/source-reference.ts` | included | Host and storage |
| `packages/learn/tsconfig.host.json` | included | Tooling |
| `playwright.config.ts` | included | Tooling |
| `pnpm-lock.yaml` | included | Tooling |
| `pnpm-workspace.yaml` | included | Tooling |
| `scripts/build.ts` | included | Tooling |
| `scripts/check-changelog.ts` | included | Tooling |
| `scripts/feature-owners.ts` | included | Tooling |
| `scripts/package-check.ts` | included | Tooling |
| `scripts/package-check/archive.ts` | included | Tooling |
| `scripts/pr-check/changelog.ts` | included | Tooling |
| `scripts/prepare-rpc-protocol.ts` | included | Tooling |
| `scripts/roadmap/contracts.ts` | included | Tooling |
| `scripts/roadmap/coverage.ts` | included | Tooling |
| `scripts/stand-browser.ts` | included | Tooling |
| `scripts/stand.ts` | included | Tooling |
| `scripts/stand/browser-safety.ts` | included | Tooling |
| `scripts/stand/layout.ts` | included | Tooling |
| `scripts/stand/model.ts` | included | Tooling |
| `scripts/stand/sample-course-command.ts` | included | Tooling |
| `scripts/stand/sample-course-ipc.ts` | included | Tooling |
| `scripts/stand/sample-course.ts` | included | Tooling |
| `scripts/stand/serve.ts` | included | Tooling |
| `tests/client/axe.ts` | included | Library and Client |
| `tests/client/built-client.ts` | included | Library and Client |
| `tests/client/lesson-frame.test.tsx` | included | Library and Client |
| `tests/client/library/about-actions.test.tsx` | included | Library and Client |
| `tests/client/library/about-content.test.tsx` | included | Library and Client |
| `tests/client/library/about-navigation.test.tsx` | included | Library and Client |
| `tests/client/library/about-read-states.test.tsx` | included | Library and Client |
| `tests/client/library/course-items.test.tsx` | included | Library and Client |
| `tests/client/library/list-states.test.tsx` | included | Library and Client |
| `tests/client/library/views.test.tsx` | included | Library and Client |
| `tests/client/library/watch-changes.test.tsx` | included | Library and Client |
| `tests/client/library/window.test.tsx` | included | Library and Client |
| `tests/client/mounted-panel.ts` | included | Library and Client |
| `tests/client/native-primitives.ts` | included | Library and Client |
| `tests/client/panel.test.tsx` | included | Library and Client |
| `tests/client/program-page.test.tsx` | included | Library and Client |
| `tests/client/program-refresh.test.tsx` | included | Library and Client |
| `tests/client/step-material.test.tsx` | included | Library and Client |
| `tests/client/step-source-image.test.tsx` | included | Library and Client |
| `tests/client/step-window.test.tsx` | included | Library and Client |
| `tests/e2e/library-appearance.ts` | included | Library and Client |
| `tests/e2e/library-fixture-change.ts` | included | Library and Client |
| `tests/e2e/stand.spec.ts` | included | Library and Client |
| `tests/e2e/text-step-appearance.ts` | included | Library and Client |
| `tests/fixtures/rpc/packages/rpc-fixture/cordis.patch.yml` | included | Tooling |
| `tests/fixtures/rpc/packages/rpc-fixture/package.json` | included | Tooling |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/generated.d.ts` | included | Tooling |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts` | included | Tooling |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts` | included | Tooling |
| `tests/fixtures/rpc/packages/rpc-fixture/src/host/index.ts` | included | Tooling |
| `tests/fixtures/rpc/packages/rpc-fixture/src/host/types.ts` | included | Tooling |
| `tests/fixtures/rpc/packages/rpc-fixture/tsconfig.host.json` | included | Tooling |
| `tests/fixtures/rpc/stand-scenarios.md` | included | Tooling |
| `tests/fixtures/rpc/tsconfig.host.json` | included | Tooling |
| `tests/fixtures/rpc/workspace.ts` | included | Tooling |
| `tests/fixtures/sample-course/cordis.patch.yml` | included | Reading and materials |
| `tests/fixtures/sample-course/enable.patch.yml` | included | Reading and materials |
| `tests/fixtures/sample-course/index.ts` | included | Reading and materials |
| `tests/fixtures/sample-course/package.json` | included | Reading and materials |
| `tests/fixtures/sample-course/publication.ts` | included | Reading and materials |
| `tests/fixtures/sample-course/reading-fixture.ts` | included | Reading and materials |
| `tests/fixtures/sample-course/sample.ts` | included | Reading and materials |
| `tests/fixtures/storage/course-crash-profile.ts` | included | Host and storage |
| `tests/fixtures/storage/course-writer-child.ts` | included | Host and storage |
| `tests/fixtures/storage/profile-lock-child.ts` | included | Host and storage |
| `tests/host/authoring/authored-readback.test.ts` | included | Authoring |
| `tests/host/authoring/change-course.test.ts` | included | Authoring |
| `tests/host/authoring/confirmed-publication.test.ts` | included | Authoring |
| `tests/host/authoring/course-change-record.test.ts` | included | Authoring |
| `tests/host/authoring/course-question.test.ts` | included | Authoring |
| `tests/host/authoring/course-update-store.test.ts` | included | Authoring |
| `tests/host/authoring/decide-course-deletion.test.ts` | included | Authoring |
| `tests/host/authoring/finish-course-deletion.test.ts` | included | Authoring |
| `tests/host/authoring/grouped-authored-publication.test.ts` | included | Authoring |
| `tests/host/authoring/link-course-conversation.test.ts` | included | Authoring |
| `tests/host/authoring/plan-version-record.test.ts` | included | Authoring |
| `tests/host/authoring/preview-course-deletion.test.ts` | included | Authoring |
| `tests/host/authoring/read-course-icon.test.ts` | included | Authoring |
| `tests/host/authoring/update-course.test.ts` | included | Authoring |
| `tests/host/library/course-agent-wiring.test.ts` | included | Library and Client |
| `tests/host/library/course-list-projection.test.ts` | included | Library and Client |
| `tests/host/library/course-record.test.ts` | included | Library and Client |
| `tests/host/library/course-tool-answer.test.ts` | included | Library and Client |
| `tests/host/library/course-tool-requests.test.ts` | included | Library and Client |
| `tests/host/library/course-tool-visibility.test.ts` | included | Library and Client |
| `tests/host/library/library-changes.test.ts` | included | Library and Client |
| `tests/host/library/list-agent-courses.test.ts` | included | Library and Client |
| `tests/host/library/list-courses.test.ts` | included | Library and Client |
| `tests/host/library/rpc-errors.test.ts` | included | Library and Client |
| `tests/host/materials/source.test.ts` | included | Reading and materials |
| `tests/host/practice/check-run.test.ts` | included | Practice |
| `tests/host/practice/container-run.test.ts` | included | Practice |
| `tests/host/practice/docker-check-adapter.test.ts` | included | Practice |
| `tests/host/practice/docker-check-cleanup.test.ts` | included | Practice |
| `tests/host/practice/docker-check-streams.test.ts` | included | Practice |
| `tests/host/practice/go-runner-reports.test.ts` | included | Practice |
| `tests/host/practice/local-docker.test.ts` | included | Practice |
| `tests/host/practice/owned-cleanup.test.ts` | included | Practice |
| `tests/host/practice/python-typescript-reports.test.ts` | included | Practice |
| `tests/host/practice/runner-active-wait.test.ts` | included | Practice |
| `tests/host/practice/runner-change-state.test.ts` | included | Practice |
| `tests/host/practice/runner-check-discovery.test.ts` | included | Practice |
| `tests/host/practice/runner-outcome.test.ts` | included | Practice |
| `tests/host/reading/composition-record.test.ts` | included | Reading and materials |
| `tests/host/reading/course-file-http.test.ts` | included | Reading and materials |
| `tests/host/reading/course-metadata.test.ts` | included | Reading and materials |
| `tests/host/reading/last-place-record.test.ts` | included | Reading and materials |
| `tests/host/reading/last-place-service.test.ts` | included | Reading and materials |
| `tests/host/reading/program-snapshot.test.ts` | included | Reading and materials |
| `tests/host/reading/program.test.ts` | included | Reading and materials |
| `tests/host/reading/read-agent-course.test.ts` | included | Reading and materials |
| `tests/host/reading/step-content-record.test.ts` | included | Reading and materials |
| `tests/host/reading/step-snapshot.test.ts` | included | Reading and materials |
| `tests/host/reading/step.test.ts` | included | Reading and materials |
| `tests/integration/agent-course-snapshot.test.ts` | included | Reading and materials |
| `tests/integration/client-module.test.ts` | included | Library and Client |
| `tests/integration/course-agent-host.test.ts` | included | Authoring |
| `tests/integration/course-agent-records.test.ts` | included | Authoring |
| `tests/integration/course-agent-update.test.ts` | included | Authoring |
| `tests/integration/course-conversation-link.test.ts` | included | Authoring |
| `tests/integration/course-deletion-decision.test.ts` | included | Authoring |
| `tests/integration/course-deletion-inventory.test.ts` | included | Authoring |
| `tests/integration/course-deletion-recovery.test.ts` | included | Authoring |
| `tests/integration/course-file-references.test.ts` | included | Reading and materials |
| `tests/integration/course-file-stream.test.ts` | included | Reading and materials |
| `tests/integration/course-files-downgrade.test.ts` | included | Reading and materials |
| `tests/integration/course-metadata-publication.test.ts` | included | Authoring |
| `tests/integration/course-publication-crash.test.ts` | included | Authoring |
| `tests/integration/course-publication-outcomes.test.ts` | included | Authoring |
| `tests/integration/fixtures/native-course-locale.ts` | included | Host and storage |
| `tests/integration/fixtures/native-store.ts` | included | Host and storage |
| `tests/integration/host-service.test.ts` | included | Host and storage |
| `tests/integration/library/course-list-snapshot.test.ts` | included | Library and Client |
| `tests/integration/library/diagnostic-projection.test.ts` | included | Library and Client |
| `tests/integration/library/native-rpc.test.ts` | included | Library and Client |
| `tests/integration/library/sidebar-availability.test.ts` | included | Library and Client |
| `tests/integration/practice/runner-change-replies.test.ts` | included | Practice |
| `tests/integration/practice/runner-changes.test.ts` | included | Practice |
| `tests/integration/practice/runner-dispatch.test.ts` | included | Practice |
| `tests/integration/practice/runner-engine-status.test.ts` | included | Practice |
| `tests/integration/practice/runner-install-profile.test.ts` | included | Practice |
| `tests/integration/practice/runner-ipc.test.ts` | included | Practice |
| `tests/integration/practice/runner-listener-lifecycle.test.ts` | included | Practice |
| `tests/integration/practice/runner-native-product.test.ts` | included | Practice |
| `tests/integration/practice/runner-private-handoff.test.ts` | included | Practice |
| `tests/integration/practice/runner-recovery.test.ts` | included | Practice |
| `tests/integration/practice/runner-status-response.test.ts` | included | Practice |
| `tests/integration/profile-lock.test.ts` | included | Host and storage |
| `tests/integration/reading/native-course-file-http.test.ts` | included | Reading and materials |
| `tests/integration/reading/sample-course.test.ts` | included | Reading and materials |
| `tests/integration/reading/source-records.test.ts` | included | Reading and materials |
| `tests/integration/recover-course-changes.test.ts` | included | Host and storage |
| `tests/integration/startup-recovery.test.ts` | included | Host and storage |
| `tests/integration/storage-generation.test.ts` | included | Host and storage |
| `tests/integration/storage-last-place.test.ts` | included | Host and storage |
| `tests/integration/storage-medium-errors.test.ts` | included | Host and storage |
| `tests/integration/storage-record-reads.test.ts` | included | Host and storage |
| `tests/integration/storage-record-writes.test.ts` | included | Host and storage |
| `tests/integration/store-readiness.test.ts` | included | Host and storage |
| `tests/integration/stored-text.test.ts` | included | Host and storage |
| `tests/stand/browser-safety.test.ts` | included | Tooling |
| `tests/stand/instances.test.ts` | included | Tooling |
| `tests/stand/layout.test.ts` | included | Tooling |
| `tests/stand/model.test.ts` | included | Tooling |
| `tests/stand/sample-course-command.test.ts` | included | Tooling |
| `tests/stand/sample-course-startup.test.ts` | included | Tooling |
| `tests/stand/serve.test.ts` | included | Tooling |
| `tests/tooling/changelog-policy.test.ts` | included | Tooling |
| `tests/tooling/commit-policy.test.ts` | included | Tooling |
| `tests/tooling/input-limits.test.ts` | included | Tooling |
| `tests/tooling/lint-config.test.ts` | included | Tooling |
| `tests/tooling/package-check.test.ts` | included | Tooling |
| `tests/tooling/package.test.ts` | included | Tooling |
| `tests/tooling/roadmap.test.ts` | included | Tooling |
| `tests/tooling/rpc-fixture-package.test.ts` | included | Tooling |
| `tests/tooling/rpc-generator.test.ts` | included | Tooling |
| `tests/tooling/source-folders.test.ts` | included | Tooling |
| `tests/tooling/storage-generation.test.ts` | included | Tooling |
| `tsconfig.base.json` | included | Tooling |
| `tsconfig.client.json` | included | Tooling |
| `tsconfig.host.json` | included | Tooling |
| `tsconfig.json` | included | Tooling |
| `vitest.config.ts` | included | Tooling |

### Exclusion provenance

| Code | Pinned role and evidence |
| --- | --- |
| `vendor-skill` | Third-party workflow material, templates and imported tool metadata recorded with the pinned `.agents/skills/LICENSE:1–14` and initial import `6ceb024`; not Learn runtime, tests, tooling or locally authored probes. |
| `agent-guide` | Project-local procedure for agents as prose, not an executable Learn check or fixture; `.agents/skills/ticket-self-check/SKILL.md:1–15`, `AGENTS.md:60–76`, `WORKFLOW.md:137–145`. |
| `pr-template` | Human pull-request prose template; `.github/pull_request_template.md:3–23`, `docs/CONTRIBUTING.md:24–26`. Executable CI is separately included. |
| `tracker-reference` | Roadmap Task, ticket, spec, map or screen navigation reference, not runnable; `WORKFLOW.md:34–45,95–99` and `docs/agents/issue-tracker.md:3–21`. The actual Task 03 evidence script is assigned separately. |
| `task03-capture` | Numeric outcome summary, not an authored input; `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:258` identifies it. `.scratch/dsh-learn-roadmap-03/evidence.mjs:206–212` emits underlying measurements as JSON rather than writing that CSV. |
| `design-preparation` | Penpot preparation reference, observed catalog/state or paint data, scoped visual/audit evidence, or human handoff/checklist, not the plugin implementation; `.scratch/design-preparation-2026-11-17/coding-agent-package/README.md:3–17,30–39`. |
| `design-current` | Penpot design snapshot, review, decisions or coding handoff/reference, not implementation or a shipped program fixture; `.scratch/design-remaining-2084/coding-agent-current/README.md:3–13,17–24`. |
| `design-screen` | Penpot screen defect ledger and review data, not a package or executable fixture; `.scratch/design-screen-defects/run.md:1–14`. |
| `design-history` | Historical Penpot layout/prototype handoff, review or image evidence, not the DSH product runtime; `.scratch/design-workflow-2026-11-12/final-handoff.md:3–17`. |
| `design-icon` | Upstream SVG asset or its license, not program logic; pinned `.gitignore:133–145` identifies the sources and the corresponding asset family has its own license. |
| `design-recipes` | Native design recipe, checkpoint, review, transcript, static alias extract or reference map for people/design agents, not application settings or a build input; `docs/design/penpot/design-workflow.md:11–17,27–37`, `AGENTS.md:10–15`. |
| `product-reference` | Product/design prose, requirements or reference research, not executable code or a test fixture; `WORKFLOW.md:30–37,95–99`, `docs/ARCHITECTURE.md:1–7`. |
| `prototype-readme` | Operator or provenance prose accompanying the included prototype sources; `.scratch/exercise-mvp/README.md:1–7,22–28`. |
| `exercism-original` | Snapshot of upstream Exercism starter/instructions/metadata/proof/test, not project-authored fixture code; `.scratch/exercise-mvp/exercises/SOURCES.md:3–15` (source revisions and kept files). |
| `experiment-readme` | Human provenance and replay instructions for the inventoried authored probes and captures; `.scratch/experiments/README.md:1–16`. |
| `runner-observation` | Recorded runner report or run/log evidence; pathname is classified individually, and evidence is not project-authored test input even if a probe consumes it; `.scratch/experiments/README.md:18–33`. |
| `runner-trial-output` | Captured result from project procedure, not the procedure or source of the case; `.scratch/experiments/exercism/trial.py:30–55,79–87`. |
| `runner-sql-output` | Captured result from project procedure, not the procedure or source of the case; `.scratch/experiments/exercism/sql.py:30–38,58–78`, `.scratch/experiments/exercism/sql_types.py:38–43`. |
| `mineru-output` | Captured MinerU or prototype-worker output, not the expected corpus; `.scratch/experiments/README.md:35–62`. `truth.json` is instead assigned to Research probes as known-text scoring fixture. |
| `mineru-corpus` | Public-domain book extract, not project-authored material; `.scratch/experiments/README.md:62` lists attribution. |
| `vector-output` | Recorded measurement/outcome, not a script or authored fixture; `.scratch/experiments/README.md:64–81`. |
| `vector-corpus` | Third-party corpus derived from licensed Wikipedia articles, not authored questions or code; `.scratch/experiments/README.md:78–83`. |
| `rpc-output` | Captured probe output or generated remote/host descriptor capture; `.scratch/experiments/README.md:85–93`. The authored generator and shim are included separately. |
| `rpc-history` | Historical execution reference: `docs/research/typed-rpc-and-streams.md:42–66` shows how to reconstruct the environment and invoke the separately assigned experiment generator, build and probe. The generated compile configuration is derived setup, not an independent fixture or an active tooling algorithm. |
| `storage-output` | Captured storage probe output; `.scratch/experiments/README.md:95–97` identifies the generating procedures (assigned separately). |
| `checks-output` | Captured selector probe output, not its procedure; `.scratch/experiments/README.md:99–104`. |
| `package-icon` | Non-code bundle display artwork, not configuration or runtime module; `README.md:38–54` and the SVG file role. |
| `stepik-reference` | Research prose and observed design-derived data, not Learn implementation; `docs/design-research/stepik/README.md:1–16,18–26,43–59`. |
| `penpot-reference` | Native design review/specification/checkpoint, not program code or executable test fixture; `docs/design/penpot/design-workflow.md:11–17,27–37`. |
| `repo-reference` | Policy, architecture, glossaries, change notes, contracts, human operations/developer documentation or research, used where relevant as pinned supporting evidence, not an executable program or fixture; `README.md:38–54`, `WORKFLOW.md:30–37,95–99`. |

## Path evidence

Whole-file evidence currently recorded for 616/616 included paths. File counts do not establish applicable checklist coverage.

### Authoring

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `packages/learn/src/host/authoring/index.ts` | whole L1–29 | Feature index exports storage readers, tools and authored port; no workflow decisions. |
| `packages/learn/src/host/authoring/model/course-operation-failure.ts` | whole L1–23 | Typed operation failures carry content, storage and unknown outcome facts. |
| `packages/learn/src/host/authoring/service/change-course.ts` | whole L1–75 | Rename validates title, admits within course queue and announces after confirmed release; metadata writes authority last. |
| `packages/learn/src/host/authoring/service/course-admission.ts` | whole L1–69 | Admission reads current authority, rejects stale basis and occupied change number. |
| `packages/learn/src/host/authoring/service/course-publication-port.ts` | whole L1–29 | Typed publication and course queue ports specify available, eligible and scoped writes. |
| `packages/learn/src/host/authoring/service/decide-course-deletion.ts` | whole L1–286 | Deletion previews and confirms, rechecks consequences under queue and creates single-use store-bound acknowledgement. |
| `packages/learn/src/host/authoring/service/finish-course-deletion.ts` | whole L1–245 | Deletion stops work, verifies acknowledgement, archives selected conversations and defers ordered cleanup until reply; startup recovery reproves. |
| `packages/learn/src/host/authoring/service/link-course-conversation.ts` | whole L1–125 | Conversation linking checks facts and main ownership within queue and returns preserved role. |
| `packages/learn/src/host/authoring/service/preview-course-deletion.ts` | whole L1–180 | Deletion preview derives inventory effects and preserves originals and conversations. |
| `packages/learn/src/host/authoring/service/publish-course-content.ts` | whole L1–79 | Publication clones request, admits and commits inside queue and announces after confirmation and scope release. |
| `packages/learn/src/host/authoring/service/update-course.ts` | whole L1–224 | Course metadata update compares edits, publishes hidden change before authority and preserves acknowledgement on failed readback. |
| `packages/learn/src/host/authoring/storage/authored-course-authority.ts` | whole L1–66 | Builds new authored change and course authority with plan, compositions and prior rules. |
| `packages/learn/src/host/authoring/storage/authored-course-publication.ts` | whole L1–67 | Stages authored files, plan and composition dependencies before authority. |
| `packages/learn/src/host/authoring/storage/authored-course-records.ts` | whole L1–64 | Matches prepared modules in plan order and rejects duplicate or unlisted identities; validates authored plan row. |
| `packages/learn/src/host/authoring/storage/bind-authored-publication.ts` | whole L1–66 | Composes generation fence, writer, publication, readback and startup recovery. |
| `packages/learn/src/host/authoring/storage/check-authored-course.ts` | whole L1–48 | Checks staged plan and verifies composition and step dependencies before publication. |
| `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts` | whole L1–315 | Reproves deciding record and remaining deletion inventory; generation guards deletes and unknown writes require reopen. |
| `packages/learn/src/host/authoring/storage/commit-authored-course.ts` | whole L1–61 | Validates authored authority and writes hidden change before deciding course record. |
| `packages/learn/src/host/authoring/storage/course-agent-records.ts` | whole L1–245 | Strictly validates course links, profiles and deletion confirmations with ownership checks and preserves future data. |
| `packages/learn/src/host/authoring/storage/course-change-key.ts` | whole L1–12 | Defines course-change table and key encoding with validated owner extraction. |
| `packages/learn/src/host/authoring/storage/course-change-record.ts` | whole L1–69 | Strict change schema validates basis, unique info fields and key identity. |
| `packages/learn/src/host/authoring/storage/course-conversation-links.ts` | whole L1–170 | Serializes conversation links across profile then course queue; refuses unreadable authority and unknown writes. |
| `packages/learn/src/host/authoring/storage/course-deletion-decision.ts` | whole L1–364 | Writes ordinary answer before course deletion authority; damaged authority uses separately proven confirmation; fences unknown results. |
| `packages/learn/src/host/authoring/storage/course-deletion-inventory.ts` | whole L1–462 | Captures generation, owner, rows, files and external references; only exact remaining subset permits recovery. |
| `packages/learn/src/host/authoring/storage/course-deletion-status.ts` | whole L1–42 | Fences uncertain deletion decisions for the store opening and prevents course changes. |
| `packages/learn/src/host/authoring/storage/course-inventory.ts` | whole L1–98 | Classifies plan and change records and yields committed numbered changes newest first. |
| `packages/learn/src/host/authoring/storage/course-publication.ts` | whole L1–93 | Reads strict course authority, gates eligibility and occupied numbers, writes title and change through guarded writer. |
| `packages/learn/src/host/authoring/storage/course-rename-records.ts` | whole L1–50 | Defines change contract and builds direct-request change records. |
| `packages/learn/src/host/authoring/storage/course-update.ts` | whole L1–186 | Stages icon files and metadata; classifies draft preferences and guards number admission. |
| `packages/learn/src/host/authoring/storage/plan-version-record.ts` | whole L1–66 | Plan record validates unique modules, total weights, threshold, and snapshot key. |
| `packages/learn/src/host/authoring/storage/planned-module.ts` | whole L1–29 | Validates module workloads, execution requirements and source or model-knowledge basis. |
| `packages/learn/src/host/authoring/storage/pre-material-deletions.ts` | whole L1–59 | Pre-material deletion requires exact prior authorities retired before generation promotion. |
| `packages/learn/src/host/authoring/storage/publication-inventory.ts` | whole L1–57 | Aggregates classified cross-feature inventory for recovery and guarded publication. |
| `packages/learn/src/host/authoring/storage/read-authored-course.ts` | whole L1–41 | Readback follows active authority and validates referenced plan and module pointers. |
| `packages/learn/src/host/authoring/storage/recover-course-changes.ts` | whole L1–63 | Recovery fences generation and preserves unreadable out-of-force numbered records before deleting slots. |
| `packages/learn/src/host/authoring/storage/source-reference.ts` | whole L1–29 | Source reference schema validates typed ordered locators and material versions. |
| `packages/learn/src/host/authoring/storage/write-authored-steps.ts` | whole L1–54 | Stages and writes authored texts and steps with cancellation before plan publication. |
| `packages/learn/src/host/authoring/tools/archive-course-conversation.ts` | whole L1–35 | Native archive adapter classifies known workspace errors without exposing native prose. |
| `packages/learn/src/host/authoring/tools/course-conversation-facts.ts` | whole L1–119 | Resolves same-profile services per request and discloses only available conversation metadata. |
| `packages/learn/src/host/authoring/tools/course-deletion-reply.ts` | whole L1–218 | Native reply gate matches declared root call, execution and published reply before scheduling cleanup; unproved reply left to recovery. |
| `packages/learn/src/host/authoring/tools/course-deletion-tool.ts` | whole L1–107 | Discard tool rejects subagents, confirms deletion and attaches cleanup to native reply gate. |
| `packages/learn/src/host/authoring/tools/course-icon-format.ts` | whole L1–359 | Bounded icon validation checks PNG, JPEG and WebP container structures without pixel decoding. |
| `packages/learn/src/host/authoring/tools/course-question.ts` | whole L1–225 | Prepares native deletion questions and validates binding, offered labels, duplicate choices and custom answers. |
| `packages/learn/src/host/authoring/tools/course-write-tools.ts` | whole L1–63 | Adapts metadata and conversation tools to current agent, publishes confirmed update after queue. |
| `packages/learn/src/host/authoring/tools/read-course-icon.ts` | whole L1–140 | Reads icon through per-call native workspace services with containment, byte limit and version rechecks. |
| `tests/host/authoring/authored-readback.test.ts` | whole L1–268 | Readback fakes exercise draft versus missing and reject damaged, mismatched and newer plan, composition and text. |
| `tests/host/authoring/change-course.test.ts` | whole L1–257 | Rename tests cover fresh basis, concurrent queue, captured inputs, cancellation and post-release acknowledgement. |
| `tests/host/authoring/confirmed-publication.test.ts` | whole L1–103 | Publication substitute proves invalidations follow acknowledgement and release; refused and unknown writes do not retry. |
| `tests/host/authoring/course-change-record.test.ts` | whole L1–114 | Strict change parser cases cover bases, all fields, invalid keys and conflicting or empty changes. |
| `tests/host/authoring/course-question.test.ts` | whole L1–310 | Native question substitute tests exact consent, optional archive, stale, forged, malformed, unavailable and aborted answers. |
| `tests/host/authoring/course-update-store.test.ts` | whole L1–327 | Metadata store substitutes cover guarded state, ordered writes, isolated draft overrides, icon staging and unknown outcomes. |
| `tests/host/authoring/decide-course-deletion.test.ts` | whole L1–401 | Decision tests cover stale proof, changed caller, cancellation, consent binding and archive choice rechecks. |
| `tests/host/authoring/finish-course-deletion.test.ts` | whole L1–374 | Cleanup tests verify single-use acknowledgement, archive and cleanup order, failure fencing and store lifetime. |
| `tests/host/authoring/grouped-authored-publication.test.ts` | whole L1–278 | Grouped publication tests staged texts, plan, compositions, authority order and failed verification. |
| `tests/host/authoring/link-course-conversation.test.ts` | whole L1–374 | Conversation link tests race main roles, preserve timestamps, reject unreadable ownership and distinct unknown outcomes. |
| `tests/host/authoring/plan-version-record.test.ts` | whole L1–181 | Plan parser tests module weights, rules, source locator variants and strict keys. |
| `tests/host/authoring/preview-course-deletion.test.ts` | whole L1–126 | Deletion preview tests scope disclosure, archive eligibility, damaged course and blocked proof. |
| `tests/host/authoring/read-course-icon.test.ts` | whole L1–524 | Icon adapter fake tests workspace containment, stable target, byte cap and valid or malformed PNG JPEG WebP structures. |
| `tests/host/authoring/update-course.test.ts` | whole L1–320 | Update workflow tests null versus omitted preferences, unchanged writes, cancellation and confirmed readback failures. |
| `tests/integration/course-agent-host.test.ts` | whole L1–590 | Composed host tests tool registration, selected archival, event ordering, withdrawal and reopen recovery with fixtures. |
| `tests/integration/course-agent-records.test.ts` | whole L1–444 | Native store and classified-reader tests cover strict agent records, unknown ownership and preservation. |
| `tests/integration/course-agent-update.test.ts` | whole L1–294 | Optional installed-native file adapter integration publishes draft metadata and owned icon, retains original and history. |
| `tests/integration/course-conversation-link.test.ts` | whole L1–115 | Optional native session-query integration links a profile conversation without reading history and verifies persistence. |
| `tests/integration/course-deletion-decision.test.ts` | whole L1–573 | Native store decision tests cover ordinary versus damaged authority, rechecks, cancellation, lost acknowledgement and reopen. |
| `tests/integration/course-deletion-inventory.test.ts` | whole L1–819 | Inventory tests classify generation and ownership, pending authority, reference conflicts and exact file placement proof. |
| `tests/integration/course-deletion-recovery.test.ts` | whole L1–1155 | Recovery tests native cleanup, generation 7 promotion, lost acknowledgement, stale ownership and non-replayed archives. |
| `tests/integration/course-metadata-publication.test.ts` | whole L1–972 | Native publication tests staging, queued authority and event order, recovery, concurrent drafts and retained history. |
| `tests/integration/course-publication-crash.test.ts` | whole L1–134 | Crash tests terminate child at each publication phase and check deciding authority, exact view and prior history. |
| `tests/integration/course-publication-outcomes.test.ts` | whole L1–410 | Composed host tests exact authored readback, native known write errors, unknown outcome fencing and late abort acknowledgement. |

### Host and storage

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `packages/learn/src/host/index.ts` | whole L1–518 | Composes profile store, queues, RPC, file opener and recovery slots; validates addressed reads before readiness |
| `packages/learn/src/host/input-limits.ts` | whole L1–37 | Translates request byte and text limits into typed validation issues |
| `packages/learn/src/host/rpc.ts` | whole L1–255 | Maps feature outcomes into Remote errors and delegates stream and unary operations |
| `packages/learn/src/host/sidebar-availability.ts` | whole L1–56 | Reads optional bundle inventory per invocation; classifies checked, unchecked and unavailable versions |
| `packages/learn/src/host/storage/course-file-errors.ts` | whole L1–13 | Classifies missing versus unreadable managed file errors |
| `packages/learn/src/host/storage/course-file-names.ts` | whole L1–20 | Owns generated temporary, final and cleanup names and placement inventory |
| `packages/learn/src/host/storage/course-file-placement.ts` | whole L1–57 | Binds immutable metadata to profile identity and retires only verified inode pairs |
| `packages/learn/src/host/storage/course-file-references.ts` | whole L1–65 | Checks generation, candidate ownership, classified scope and all native references before cleanup |
| `packages/learn/src/host/storage/course-write-queue.ts` | whole L1–57 | Serializes per-course writes and drains admitted reads and writes on disposal |
| `packages/learn/src/host/storage/deletion-scope-evidence.ts` | whole L1–48 | Validates exact deletion row and file evidence and computes canonical evidence checksum |
| `packages/learn/src/host/storage/generation-fence.ts` | whole L1–54 | Blocks cleanup on unknown generation, owner or unreadable scope and fences writes separately |
| `packages/learn/src/host/storage/generation-history.ts` | whole L1–100 | Tracks append-only generations through material tables at generation 8 |
| `packages/learn/src/host/storage/native-domain.ts` | whole L1–74 | Defines native tables and sanitizes opening diagnostics |
| `packages/learn/src/host/storage/next-owned-version.ts` | whole L1–23 | Reserves next owned version even for unreadable occupied rows |
| `packages/learn/src/host/storage/owned-course-path.ts` | whole L1–57 | Creates UUID-owned temporary path and publishes via link without overwrite |
| `packages/learn/src/host/storage/owned-directory-chain.ts` | whole L1–58 | Retains directory identities and verifies ancestor chain |
| `packages/learn/src/host/storage/private-store.ts` | whole L1–77 | Opens domain, promotes generation after prior deletion recovery, runs recovery before providing readiness, drains and closes |
| `packages/learn/src/host/storage/profile-lock.ts` | whole L1–33 | Owns exclusive sidecar lock and idempotent release |
| `packages/learn/src/host/storage/profile-store-lock.ts` | whole L1–69 | Validates launcher profile and aliases, acquires lock and observes freshness before opening |
| `packages/learn/src/host/storage/profile-store-startup.ts` | whole L1–51 | Wires gate lifecycle and releases lock only after dependents drain |
| `packages/learn/src/host/storage/read-course-file.ts` | whole L1–73 | Reads bounded range or checks complete-file checksum with descriptor close |
| `packages/learn/src/host/storage/record-envelope.ts` | whole L1–93 | Strictly classifies envelopes and older translations, damaged and newer without rewriting |
| `packages/learn/src/host/storage/record-formats.ts` | whole L1–89 | Defines record scalars and canonical native row key formats |
| `packages/learn/src/host/storage/record-read-errors.ts` | whole L1–64 | Maps unreadable records to typed failures and advice |
| `packages/learn/src/host/storage/record-reader.ts` | whole L1–67 | Classifies snapshot once and identifies unknown owner keys |
| `packages/learn/src/host/storage/record-writer.ts` | whole L1–70 | Validates writes, ownership and fence; preserves before deciding put and honors cancellation |
| `packages/learn/src/host/storage/remove-course-file.ts` | whole L1–31 | Requires current eligibility and verified placement before unlink |
| `packages/learn/src/host/storage/set-aside-record.ts` | whole L1–69 | Preserves damaged records separately and verifies allowed replacements |
| `packages/learn/src/host/storage/stage-course-file.ts` | whole L1–68 | Stages bytes, validates ownership, publishes and retains ambiguous leftovers |
| `packages/learn/src/host/storage/staged-course-bytes.ts` | whole L1–52 | Flushes and rereads staged bytes to verify complete source digest |
| `packages/learn/src/host/storage/startup-recovery.ts` | whole L1–69 | Sequences steps 1 through 5, captures step 6 before readiness and removes after |
| `packages/learn/src/host/storage/store-error.ts` | whole L1–26 | Defines typed store failures |
| `packages/learn/src/host/storage/store-readiness.ts` | whole L1–89 | Tracks readiness, contended retry and checks gate again before dispatch |
| `packages/learn/src/host/storage/store-state.ts` | whole L1–89 | Strictly validates generation stamp; recovers generation-7 deletes before generation-8 promotion |
| `packages/learn/src/host/storage/store-write-errors.ts` | whole L1–69 | Distinguishes unknown write result from acknowledged native failure |
| `packages/learn/src/host/storage/stream-course-file.ts` | whole L1–158 | Opens verified bounded file stream and closes on cancellation or completion |
| `packages/learn/src/host/storage/verified-course-file.ts` | whole L1–70 | Checks profile-bound generated path, inode and sibling ownership |
| `packages/learn/src/host/types.ts` | whole L1–358 | Declares request and response types, typed invalidation and error details |
| `packages/learn/src/shared/change-cursor.ts` | whole L1–19 | Checks nonempty epoch and nonnegative integer change sequence |
| `packages/learn/src/shared/course-file-address.ts` | whole L1–10 | Formats issued course-file path without implementing authorization |
| `packages/learn/src/shared/course-page.ts` | whole L1–1 | Defines default list page size |
| `packages/learn/src/shared/course-read-errors.ts` | whole L1–40 | Defines shared read and cleanup error literals and recognizes typed record reasons |
| `packages/learn/src/shared/course-search.ts` | whole L1–23 | Bounds raw trimmed search before NFC, case and yo folding |
| `packages/learn/src/shared/input-limits.ts` | whole L1–34 | Counts Unicode points and encoded bytes and bounds requests |
| `packages/learn/src/shared/language-tag.ts` | whole L1–27 | Validates language-tag syntax and rejects duplicate variant or extension parts |
| `packages/learn/src/shared/record-id.ts` | whole L1–3 | Validates canonical lowercase UUID |
| `packages/learn/src/shared/source-reference.ts` | whole L1–24 | Compares source pin and locator fields exactly |
| `tests/fixtures/storage/course-crash-profile.ts` | whole L1–136 | Sets up temporary crash-profile native store and authored publication data |
| `tests/fixtures/storage/course-writer-child.ts` | whole L1–42 | Pauses a child writer at named publication boundaries |
| `tests/fixtures/storage/profile-lock-child.ts` | whole L1–15 | Acquires profile lock in child and releases on disconnect |
| `tests/integration/fixtures/native-course-locale.ts` | whole L1–60 | Mounts optional native locale fixture with temporary profile settings |
| `tests/integration/fixtures/native-store.ts` | whole L1–50 | Mounts actual native store and disposes domain, backend and hub in reverse order |
| `tests/integration/host-service.test.ts` | whole L1–1820 | Exercises Host store lifecycle, publication acknowledgement, fenced cleanup and owned course-file access |
| `tests/integration/profile-lock.test.ts` | whole L1–90 | Exercises exclusive lock, cross-process contention and release after termination |
| `tests/integration/recover-course-changes.test.ts` | whole L1–433 | Checks recovery future changes, preservation acknowledgement, fences and reopen behavior |
| `tests/integration/startup-recovery.test.ts` | whole L1–66 | Asserts startup order, captured leftovers, cancellation and unknown-generation refusal |
| `tests/integration/storage-generation.test.ts` | whole L1–201 | Tests fresh, newer, damaged and missing generation and generation-fence behavior |
| `tests/integration/storage-last-place.test.ts` | whole L1–566 | Tests last-place preservation before replacement, cancellation, unknown outcomes and reopen |
| `tests/integration/storage-medium-errors.test.ts` | whole L1–140 | Tests sanitized diagnostics on damaged or incompatible native media |
| `tests/integration/storage-record-reads.test.ts` | whole L1–213 | Tests strict records, translated old versions, malformed and newer records without rewriting |
| `tests/integration/storage-record-writes.test.ts` | whole L1–170 | Tests guarded writes, ownership, SQLite errors and unknown outcome after reopen |
| `tests/integration/store-readiness.test.ts` | whole L1–60 | Tests readiness transitions and refusal of stale dispatch |
| `tests/integration/stored-text.test.ts` | whole L1–396 | Tests inline and file-backed text thresholds, exact bytes and authored dependent write ordering |

### Reading and materials

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `packages/learn/src/host/materials/index.ts` | whole L1–2 | Public Materials composition exports source workflow and source storage binding |
| `packages/learn/src/host/materials/model/source-availability.ts` | whole L1–84 | Selects material version by plan and acceptance; filters original addresses and verified copies |
| `packages/learn/src/host/materials/model/source-fragment.ts` | whole L1–26 | Matches exact fragment location and erasure cutoff using shared comparison |
| `packages/learn/src/host/materials/service/source.ts` | whole L1–234 | Proves published source, projects exact fragment and rechecks version after file verification |
| `packages/learn/src/host/materials/storage/source-records.ts` | whole L1–196 | Strict keyed schemas classify material, version, result and processed fragments |
| `packages/learn/src/host/materials/storage/source-snapshot.ts` | whole L1–296 | Binds source inventory and same-course file-use proof, rechecks erased version after byte reads |
| `packages/learn/src/host/reading/http/course-file-policy.ts` | whole L1–214 | Selects HTTP byte ranges and conditional responses; classifies bytes and sets protective headers |
| `packages/learn/src/host/reading/http/course-file.ts` | whole L1–228 | Owner admission, typed HTTP errors and material visibility checks across body reads |
| `packages/learn/src/host/reading/index.ts` | whole L1–84 | Composition exports reading operations and wires last-place writer and agent read adapter |
| `packages/learn/src/host/reading/model/file-link.ts` | whole L1–108 | Browser file use requires role-specific evidence; filename normalization and scoped link projection |
| `packages/learn/src/host/reading/model/module-view.ts` | whole L1–34 | Projects ordered module metadata and prepared state |
| `packages/learn/src/host/reading/model/step-navigation.ts` | whole L1–48 | Locates published step and computes next step while recording skipped module titles |
| `packages/learn/src/host/reading/service/course-file.ts` | whole L1–23 | Checks course and scoped file proof before applying diagnostic gating |
| `packages/learn/src/host/reading/service/last-place.ts` | whole L1–38 | Last-place read and replacement delegate to injected repository and write scope |
| `packages/learn/src/host/reading/service/program.ts` | whole L1–166 | Validates program address and projects lessons and exact weighted progress from snapshot |
| `packages/learn/src/host/reading/service/read-agent-course.ts` | whole L1–189 | Projects agent course detail and paginates conversation metadata from captured facts |
| `packages/learn/src/host/reading/service/step.ts` | whole L1–173 | Validates step edition and serializes source and image projections under read lifetime |
| `packages/learn/src/host/reading/storage/agent-course-snapshot.ts` | whole L1–243 | Captures course, published plan and conversation evidence before asynchronous lookup |
| `packages/learn/src/host/reading/storage/authored-composition.ts` | whole L1–69 | Prepares composition record and verifies acknowledged content before publication |
| `packages/learn/src/host/reading/storage/authored-step-content.ts` | whole L1–66 | Stages authored text and verifies stored content and acknowledged row |
| `packages/learn/src/host/reading/storage/authored-step-record.ts` | whole L1–48 | Builds first authored step record and checksum from verified text |
| `packages/learn/src/host/reading/storage/bind-course-leftovers.ts` | whole L1–70 | Captures leftover candidates and schedules per-course cleanup with fresh proof |
| `packages/learn/src/host/reading/storage/capture-owned-course-stage.ts` | whole L1–57 | Proves temporary and final staging identity before cleanup authorization |
| `packages/learn/src/host/reading/storage/composition-record.ts` | whole L1–51 | Strict composition schema verifies unique lesson and step identities |
| `packages/learn/src/host/reading/storage/course-cleanup-receipt.ts` | whole L1–69 | Binds cleanup receipt to directory, file and metadata and checks identity on read |
| `packages/learn/src/host/reading/storage/course-deletion-files.ts` | whole L1–294 | Captures exact physical deletion slots with hashes and refuses unknown placements |
| `packages/learn/src/host/reading/storage/course-file-access.ts` | whole L1–153 | Binds admitted course file candidates to retained directory and verifies copies |
| `packages/learn/src/host/reading/storage/course-file-record.ts` | whole L1–52 | Validates keyed file records and excludes server-only roles from browser audience |
| `packages/learn/src/host/reading/storage/course-file-repository.ts` | whole L1–66 | Classifies file metadata and performs guarded writes and placement reads |
| `packages/learn/src/host/reading/storage/course-inventory.ts` | whole L1–87 | Binds classified Reading tables and composition pointers to storage readers |
| `packages/learn/src/host/reading/storage/course-leftover-inventory.ts` | whole L1–47 | Enumerates owned staging and cleanup receipts only for known course directories |
| `packages/learn/src/host/reading/storage/course-leftover-traversal.ts` | whole L1–30 | Local leftover failures are contained only while root ownership remains verified |
| `packages/learn/src/host/reading/storage/course-read-facts.ts` | whole L1–85 | Classifies course authority, pending deletion and diagnostic facts |
| `packages/learn/src/host/reading/storage/course-writer.ts` | whole L1–42 | Builds generation-fenced writer and filters diagnostic metadata |
| `packages/learn/src/host/reading/storage/last-place-record.ts` | whole L1–20 | Strict keyed last-place record validation |
| `packages/learn/src/host/reading/storage/last-place-repository.ts` | whole L1–52 | Classifies last-place records without defaulting damaged or newer values |
| `packages/learn/src/host/reading/storage/last-place-write.ts` | whole L1–69 | Writes last place via guarded native writer and logs confirmed or unknown outcomes |
| `packages/learn/src/host/reading/storage/owned-leftover-cleanup.ts` | whole L1–60 | Checks receipt and file identities for ordered leftover removal |
| `packages/learn/src/host/reading/storage/program-snapshot.ts` | whole L1–107 | Captures program authority and refuses unsupported published exercise markers |
| `packages/learn/src/host/reading/storage/read-authored-module.ts` | whole L1–62 | Verifies authored composition and step checksum on readback |
| `packages/learn/src/host/reading/storage/remove-course-leftover.ts` | whole L1–62 | Rechecks cleanup eligibility and provenance before removing bytes and metadata |
| `packages/learn/src/host/reading/storage/resume-course-file-cleanup.ts` | whole L1–69 | Resumes cleanup via matching receipt and verifies bytes before removal |
| `packages/learn/src/host/reading/storage/step-content-record.ts` | whole L1–71 | Strict step content schema validates editions and computes next occupied version |
| `packages/learn/src/host/reading/storage/step-snapshot.ts` | whole L1–391 | Captures acting and historical publication proof for steps, images and sources |
| `packages/learn/src/host/reading/storage/stored-text-schema.ts` | whole L1–44 | Enforces inline versus file Unicode code point threshold and excerpt bounds |
| `packages/learn/src/host/reading/storage/stored-text.ts` | whole L1–67 | Stages longer text and checks checksum and length on full read |
| `packages/learn/src/host/reading/storage/text-blocks.ts` | whole L1–28 | Strict text and image blocks require explicit source references and unique IDs elsewhere |
| `tests/fixtures/sample-course/cordis.patch.yml` | whole L1–15 | Fixture bundle is installed disabled with required native dependencies |
| `tests/fixtures/sample-course/enable.patch.yml` | whole L1–2 | Fixture opt-in activation patch |
| `tests/fixtures/sample-course/index.ts` | whole L1–66 | Fixture verifies disposable profile and manages startup and command lifetime |
| `tests/fixtures/sample-course/package.json` | whole L1–18 | Fixture manifest declares private stand-only module and DSH engine |
| `tests/fixtures/sample-course/publication.ts` | whole L1–151 | Initializes sample with exact readback and issues at most one explicit change |
| `tests/fixtures/sample-course/reading-fixture.ts` | whole L1–531 | Seeds validated sources, text, files and deciding record last in owned opening |
| `tests/fixtures/sample-course/sample.ts` | whole L1–161 | Declares authored sample plans and explicit text lesson fixtures |
| `tests/host/materials/source.test.ts` | whole L1–528 | Source service fake-port tests cover exact pins, erasure, copy visibility and cancellation |
| `tests/host/reading/composition-record.test.ts` | whole L1–59 | Composition parser tests cover key agreement, required operation and uniqueness |
| `tests/host/reading/course-file-http.test.ts` | whole L1–1236 | HTTP fake-port tests cover owner admission, ranges, headers, erasure and resource lifetime |
| `tests/host/reading/course-metadata.test.ts` | whole L1–62 | File record parser tests cover portable paths, audience and strict fields |
| `tests/host/reading/last-place-record.test.ts` | whole L1–38 | Last-place parser tests cover key, timestamp and strict shape |
| `tests/host/reading/last-place-service.test.ts` | whole L1–64 | Last-place fake-port tests preserve outcomes and wait for confirmation |
| `tests/host/reading/program-snapshot.test.ts` | whole L1–332 | Program snapshot tests cover published pointers, diagnostic and storage refusal |
| `tests/host/reading/program.test.ts` | whole L1–303 | Program service tests cover validation, cancellation and weighted progress |
| `tests/host/reading/read-agent-course.test.ts` | whole L1–240 | Agent detail tests cover selected module and stable conversation pagination |
| `tests/host/reading/step-content-record.test.ts` | whole L1–104 | Step content tests cover revision keys, origin and stored text thresholds |
| `tests/host/reading/step-snapshot.test.ts` | whole L1–745 | Temporary-store tests cover historical step proof, navigation and failure ordering |
| `tests/host/reading/step.test.ts` | whole L1–224 | Step service tests cover input validation and serial source projection |
| `tests/integration/agent-course-snapshot.test.ts` | whole L1–563 | Agent snapshot tests cover current authority, conversation diagnostics and temporary store |
| `tests/integration/course-file-references.test.ts` | whole L1–398 | Cleanup tests cover lost ownership, references, generation and metadata acknowledgement |
| `tests/integration/course-file-stream.test.ts` | whole L1–170 | File stream tests cover bounded selection, cancellation, premature EOF and descriptor closure |
| `tests/integration/course-files-downgrade.test.ts` | whole L1–229 | Downgrade tests preserve files and records with unknown or newer generation |
| `tests/integration/reading/native-course-file-http.test.ts` | whole L1–370 | Native composed route test covers authenticated GET and HEAD and disposal; conditional on installation |
| `tests/integration/reading/sample-course.test.ts` | whole L1–249 | Fixture integration verifies synthetic reading course and preserves occupied records on repeat |
| `tests/integration/reading/source-records.test.ts` | whole L1–719 | Materials integration tests cover pinned fragments, strict records, erasure and same-course proof |

### Library and Client

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `packages/learn/locale/en.json` | whole L1–6 | English plugin metadata and sidebar dependency |
| `packages/learn/locale/ru.json` | whole L1–6 | Russian plugin metadata and sidebar dependency |
| `packages/learn/src/client/host-types.ts` | whole L1–117 | Narrow native client locale, sidebar, remote and stream contracts |
| `packages/learn/src/client/index.ts` | whole L1–47 | Composes locale registration, remote mount, window, change watch and scoped cleanup |
| `packages/learn/src/client/library/about-content-copy.ts` | whole L1–117 | Bilingual About text, topic captions and count mapping |
| `packages/learn/src/client/library/about-content.tsx` | whole L1–160 | About details and summary with native controls and translated counts |
| `packages/learn/src/client/library/about-page.tsx` | whole L1–134 | About navigation, loading and retry/error states |
| `packages/learn/src/client/library/about-state-copy.ts` | whole L1–29 | Bilingual About read and deletion status text |
| `packages/learn/src/client/library/about-styles.ts` | whole L1–78 | Responsive About grid and theme-aware styling |
| `packages/learn/src/client/library/api.ts` | whole L1–104 | Classifies native list and course replies without leaking transport details |
| `packages/learn/src/client/library/course-items-copy.ts` | whole L1–51 | Bilingual course facts and literal title interpolation |
| `packages/learn/src/client/library/course-items-style.ts` | whole L1–141 | Scoped styles for rows, cards, progress and labels |
| `packages/learn/src/client/library/course-items.tsx` | whole L1–211 | Course rows/cards, status facts and unreadable record rendering |
| `packages/learn/src/client/library/course-paging.ts` | whole L1–36 | Derives pager intents from canonical page |
| `packages/learn/src/client/library/index.ts` | whole L1–1 | Re-exports diagnostic instruction |
| `packages/learn/src/client/library/list-state-locale.ts` | whole L1–33 | Bilingual loading, empty and retry messages |
| `packages/learn/src/client/library/list-state-styles.ts` | whole L1–18 | Shared list state style objects and theme roles |
| `packages/learn/src/client/library/list-state.tsx` | whole L1–152 | Renders ready empty failure fatal and loading states |
| `packages/learn/src/client/library/pager.tsx` | whole L1–85 | Renders pagination actions and disabled current page |
| `packages/learn/src/client/library/use-course-list.ts` | whole L1–32 | Subscribes to shared window snapshot and determines loading copy |
| `packages/learn/src/client/library/view-copy.ts` | whole L1–34 | Bilingual library views search and pagination strings |
| `packages/learn/src/client/library/view-definitions.ts` | whole L1–22 | Canonical view definitions and derived view type |
| `packages/learn/src/client/library/view-styles.ts` | whole L1–114 | Responsive library layout and focus styling |
| `packages/learn/src/client/library/views.tsx` | whole L1–115 | View navigation and local submitted versus draft search |
| `packages/learn/src/client/library/window.ts` | whole L1–1114 | Owns window selection, requests, visibility, change recovery and reading navigation |
| `packages/learn/src/client/locale.ts` | whole L1–38 | Combines typed English and Russian dictionary fragments |
| `packages/learn/src/client/panel.tsx` | whole L1–382 | Composes list, about, program and lesson panes with focus and scroll restoration |
| `packages/learn/src/client/reading/api.ts` | whole L1–154 | Maps program, step and source replies into typed results |
| `packages/learn/src/client/reading/index.ts` | whole L1–29 | Exports reading helpers and models program route |
| `packages/learn/src/client/reading/lesson-copy.ts` | whole L1–140 | Bilingual lesson, outline and source messages |
| `packages/learn/src/client/reading/lesson-frame.tsx` | whole L1–251 | Lesson frame handles width, outline focus and navigation intents |
| `packages/learn/src/client/reading/lesson-styles.ts` | whole L1–196 | Reading, outline, source and step theme-aware styles |
| `packages/learn/src/client/reading/outline.tsx` | whole L1–190 | Outline renders module progress, expansion, failure and focus recovery |
| `packages/learn/src/client/reading/program-copy.ts` | whole L1–40 | Bilingual program and error copy |
| `packages/learn/src/client/reading/program-page.tsx` | whole L1–229 | Program page renders modules, diagnostic prompt and typed errors |
| `packages/learn/src/client/reading/program-style.ts` | whole L1–89 | Responsive program and error presentation |
| `packages/learn/src/client/reading/safe-markdown.tsx` | whole L1–52 | Uses native Markdown renderer and restricts navigation and images |
| `packages/learn/src/client/reading/step-file-link.ts` | whole L1–15 | Accepts issued same-course file URL only |
| `packages/learn/src/client/reading/step-image.tsx` | whole L1–70 | Retained image states with scoped URL and retry |
| `packages/learn/src/client/reading/step-material.tsx` | whole L1–279 | Step presentation and navigation with focused recovery |
| `packages/learn/src/client/reading/step-read.ts` | whole L1–112 | Reconciles published revisions and cancels superseded step reads |
| `packages/learn/src/client/reading/step-source.tsx` | whole L1–267 | Source chips and modal with constrained original and retained files |
| `packages/learn/src/client/reading/use-step-source.ts` | whole L1–61 | Source selection read lifetime and abort on change |
| `packages/learn/src/client/watch-changes.ts` | whole L1–237 | Manages one window change stream and cursor validation/recovery |
| `packages/learn/src/host/library/agent/course-management.ts` | whole L1–106 | Registers bundled course skill, prompt and capability activation |
| `packages/learn/src/host/library/events/index.ts` | whole L1–139 | Owns bounded event replay, cursor validation and stream cancellation |
| `packages/learn/src/host/library/index.ts` | whole L1–42 | Exports library module surface |
| `packages/learn/src/host/library/model.ts` | whole L1–207 | Computes course diagnostic wait, metrics and projections |
| `packages/learn/src/host/library/service.ts` | whole L1–162 | Validates pagination and search before one repository snapshot; selects and orders canonical page |
| `packages/learn/src/host/library/service/list-agent-courses.ts` | whole L1–125 | Projects agent snapshot with filter, sort, pagination and unreadable retention |
| `packages/learn/src/host/library/storage/authored-course-draft.ts` | whole L1–65 | Classifies course record and stages guarded authored draft |
| `packages/learn/src/host/library/storage/course-fields.ts` | whole L1–53 | Strict stored course fields and state-specific schemas |
| `packages/learn/src/host/library/storage/course-ids.ts` | whole L1–13 | Checks row existence without concluding readability |
| `packages/learn/src/host/library/storage/course-list.ts` | whole L1–428 | Captures synchronous course and agent snapshots and classifies damaged records |
| `packages/learn/src/host/library/storage/course-origin.ts` | whole L1–19 | Strict created or package origin schemas |
| `packages/learn/src/host/library/storage/course-record.ts` | whole L1–100 | Strict course states and deletion proof validation |
| `packages/learn/src/host/library/storage/current-course-program.ts` | whole L1–105 | Reads confirmed plan and compositions with newer-record precedence |
| `packages/learn/src/host/library/storage/diagnostic-record.ts` | whole L1–122 | Strict diagnostic record and progress validation |
| `packages/learn/src/host/library/tools/course-answer-cursor.ts` | whole L1–51 | Conversation-scoped expiring answer cursors and timer disposal |
| `packages/learn/src/host/library/tools/course-requests.ts` | whole L1–241 | Course tool input schemas, validation path sanitization and dispatch |
| `packages/learn/src/host/library/tools/course-tool-answer.ts` | whole L1–226 | Frames bounded tool answers as data and maintains split cursor snapshots |
| `packages/learn/src/host/library/tools/course-tool-error.ts` | whole L1–231 | Maps typed failures to bounded sanitized tool diagnostics |
| `packages/learn/src/host/library/tools/course-tool-operations.ts` | whole L1–103 | Binds tool operations to scoped live ports and locale |
| `packages/learn/src/host/library/tools/register-course-tools.ts` | whole L1–306 | Registers native tools with validated requests, lifecycle and visibility |
| `tests/client/axe.ts` | whole L1–12 | Accessibility helper excludes layout-dependent contrast in jsdom |
| `tests/client/built-client.ts` | whole L1–55 | Loads built client with explicit native externals |
| `tests/client/lesson-frame.test.tsx` | whole L1–396 | Exercises lesson outline markers focus retry and localization |
| `tests/client/library/about-actions.test.tsx` | whole L1–134 | Tests About navigation actions errors resize and focus |
| `tests/client/library/about-content.test.tsx` | whole L1–317 | Tests About contents, counts, diagnostic wait and Markdown navigation filtering |
| `tests/client/library/about-navigation.test.tsx` | whole L1–549 | Tests About selection across copies, stale replies, scroll and return focus |
| `tests/client/library/about-read-states.test.tsx` | whole L1–481 | Tests About loading ownership, errors, invalidation and visibility refresh |
| `tests/client/library/course-items.test.tsx` | whole L1–254 | Tests displayed supplied course facts, unreadable entries and card actions |
| `tests/client/library/list-states.test.tsx` | whole L1–205 | Tests loading, retry, empty, search and unreadable list presentations |
| `tests/client/library/views.test.tsx` | whole L1–348 | Tests recent-card refresh, paging and search view requests |
| `tests/client/library/watch-changes.test.tsx` | whole L1–302 | Tests stream cursor acceptance, invalid frames, recovery and disposal |
| `tests/client/library/window.test.tsx` | whole L1–790 | Tests shared window selection, visibility, stale reads and recovery ordering |
| `tests/client/mounted-panel.ts` | whole L1–273 | Mounted client fake remote, locale and tab lifecycle fixture |
| `tests/client/native-primitives.ts` | whole L1–44 | Loads published native primitive bundle using test React |
| `tests/client/panel.test.tsx` | whole L1–244 | Exercises built panel mount, locale, visibility and error states |
| `tests/client/program-page.test.tsx` | whole L1–430 | Tests program navigation, diagnostic gating, focus and retry |
| `tests/client/program-refresh.test.tsx` | whole L1–708 | Exercises program invalidations, stale navigation, copy isolation and recovery |
| `tests/client/step-material.test.tsx` | whole L1–558 | Tests step Markdown, loading, freshness, navigation and focus on removal |
| `tests/client/step-source-image.test.tsx` | whole L1–766 | Tests pinned source dialogs, scoped links, images and abandoned reads |
| `tests/client/step-window.test.tsx` | whole L1–647 | Tests step version reconciliation, navigation and per-window request lifetime |
| `tests/e2e/library-appearance.ts` | whole L1–705 | Browser appearance checks measure pane focus, contrast and axe summaries |
| `tests/e2e/library-fixture-change.ts` | whole L1–68 | Runs fixture change once and writes sanitized bounded result evidence |
| `tests/e2e/stand.spec.ts` | whole L1–1465 | Defines isolated product, native tool, reading and RPC browser scenarios with sanitized evidence |
| `tests/e2e/text-step-appearance.ts` | whole L1–140 | Browser text-step image, layout and theme appearance matrix checks |
| `tests/host/library/course-agent-wiring.test.ts` | whole L1–1058 | Host composition tests readiness, scoped adapters, deletion and cleanup proof |
| `tests/host/library/course-list-projection.test.ts` | whole L1–60 | Tests course threshold projection independent of progress and diagnostic gate |
| `tests/host/library/course-record.test.ts` | whole L1–146 | Tests strict course record variants, key ownership and invalid fields |
| `tests/host/library/course-tool-answer.test.ts` | whole L1–485 | Tests bounded tool answer framing, continuation isolation and sanitized errors |
| `tests/host/library/course-tool-requests.test.ts` | whole L1–314 | Tests course tool request validation, dispatch and advertised shapes |
| `tests/host/library/course-tool-visibility.test.ts` | whole L1–683 | Tests tool visibility, native skill scope, cancellation and safe logging |
| `tests/host/library/library-changes.test.ts` | whole L1–184 | Tests replay ordering, bounded cursor floor and cancellation of stream consumers |
| `tests/host/library/list-agent-courses.test.ts` | whole L1–161 | Tests agent list sorting, literal search, deletion and unreadable retention |
| `tests/host/library/list-courses.test.ts` | whole L1–275 | Tests panel list validation, single snapshot, order filters and paging |
| `tests/host/library/rpc-errors.test.ts` | whole L1–862 | Tests composed RPC refusal mappings, readiness and file shutdown |
| `tests/integration/client-module.test.ts` | whole L1–10 | Checks built Host plugin entry identity and apply export |
| `tests/integration/library/course-list-snapshot.test.ts` | whole L1–669 | Tests native and substitute profile snapshots, record authority and preservation |
| `tests/integration/library/diagnostic-projection.test.ts` | whole L1–430 | Tests diagnostic gating, strict validation and generation fence behavior |
| `tests/integration/library/native-rpc.test.ts` | whole L1–471 | Exercises generated Client to native composed Gateway, store and stream |
| `tests/integration/library/sidebar-availability.test.ts` | whole L1–222 | Tests sidebar inventory classifications, version and optional service lifetime |

### Practice

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `packages/learn/src/host/practice/model/go-report.ts` | whole L1–55 | Classifies Go diagnostics and separates test messages from output using pinned runner rules. |
| `packages/learn/src/host/practice/model/python-report.ts` | whole L1–27 | Classifies Python compile/runtime errors and identifies assertion failures. |
| `packages/learn/src/host/practice/model/runner-outcome.ts` | whole L1–69 | Prioritizes interruption and resource evidence before profile-specific report classification. |
| `packages/learn/src/host/practice/model/runner-report.ts` | whole L1–69 | Validates report fields and normalizes bounded test output. |
| `packages/learn/src/host/practice/model/typescript-report.ts` | whole L1–24 | Classifies TypeScript diagnostics by phase and source. |
| `packages/learn/src/host/practice/service/runner-client.ts` | whole L1–54 | Uses authenticated IPC and validates status and change replies. |
| `packages/learn/src/host/practice/service/runner/change-contract.ts` | whole L1–61 | Defines change states, allowed reasons, request and reply contracts. |
| `packages/learn/src/host/practice/service/runner/change-coordinator.ts` | whole L1–70 | Serializes change admission and persists recovery state around execution. |
| `packages/learn/src/host/practice/service/runner/change-observation.ts` | whole L1–69 | Owns change observation, stop and removal confirmation publication. |
| `packages/learn/src/host/practice/service/runner/change-record.ts` | whole L1–58 | Decodes exact change fields and sanitizes failure reasons. |
| `packages/learn/src/host/practice/service/runner/change-reply.ts` | whole L1–26 | Validates response status and decoded change or mapped error. |
| `packages/learn/src/host/practice/service/runner/change-routes.ts` | whole L1–26 | Translates change operations to coordinator calls and replies. |
| `packages/learn/src/host/practice/service/runner/change-state-codec.ts` | whole L1–35 | Rejects unsupported, invalid or mismatched recovery envelopes. |
| `packages/learn/src/host/practice/service/runner/change-state.ts` | whole L1–72 | Bounds, stages and confirms serialized private runner state. |
| `packages/learn/src/host/practice/service/runner/check-input.ts` | whole L1–67 | Validates archive paths and canonical base64 before building input tar blocks. |
| `packages/learn/src/host/practice/service/runner/check-output.ts` | whole L1–50 | Bounds streamed report and stderr before outcome classification. |
| `packages/learn/src/host/practice/service/runner/check-profile-scope.ts` | whole L1–51 | Tracks check associations with shipped profiles and removes confirmed absent associations. |
| `packages/learn/src/host/practice/service/runner/check-report.ts` | whole L1–67 | Prepares check input and coordinates report and deadline evidence. |
| `packages/learn/src/host/practice/service/runner/check-run.ts` | whole L1–48 | Serializes check execution and fences actions requiring an inactive runner. |
| `packages/learn/src/host/practice/service/runner/client-exchange.ts` | whole L1–28 | Sends authenticated local HTTP requests and decodes bounded JSON. |
| `packages/learn/src/host/practice/service/runner/container-run.ts` | whole L1–67 | Owns check slot, dispatch, stop handling and cleanup. |
| `packages/learn/src/host/practice/service/runner/container-settings.ts` | whole L1–58 | Builds per-check resource and isolation arguments from pinned profile settings. |
| `packages/learn/src/host/practice/service/runner/container-stop.ts` | whole L1–65 | Orders explicit stop, start, exit and deadline interruption. |
| `packages/learn/src/host/practice/service/runner/deadline-target.ts` | whole L1–28 | Defines fixed check command and recognizes time-control fixture. |
| `packages/learn/src/host/practice/service/runner/docker-check-adapter.ts` | whole L1–61 | Inspects exact labeled container and validates observed lifecycle state. |
| `packages/learn/src/host/practice/service/runner/docker-check-cleanup.ts` | whole L1–66 | Confirms ownership and inactivity before stop or removal. |
| `packages/learn/src/host/practice/service/runner/docker-check-create.ts` | whole L1–68 | Tracks unresolved create and confirms exact container identity. |
| `packages/learn/src/host/practice/service/runner/docker-check-discovery.ts` | whole L1–69 | Bounds inventory and rejects incomplete or ambiguous discovery. |
| `packages/learn/src/host/practice/service/runner/docker-check-stop-evidence.ts` | whole L1–61 | Checks fixed control stop receipt against bounded event evidence. |
| `packages/learn/src/host/practice/service/runner/docker-check-streams.ts` | whole L1–69 | Attaches streams and confirms observed start and exit. |
| `packages/learn/src/host/practice/service/runner/docker-engine.ts` | whole L1–60 | Declares Docker adapter contracts and validates engine information. |
| `packages/learn/src/host/practice/service/runner/engine-status.ts` | whole L1–39 | Maps engine availability and supported profiles to runner status. |
| `packages/learn/src/host/practice/service/runner/install-profile.ts` | whole L1–68 | Wires profile changes, recovery, bounded pull diagnostics and listener. |
| `packages/learn/src/host/practice/service/runner/listener-lifecycle.ts` | whole L1–28 | Binds socket and releases listener and socket on disposal. |
| `packages/learn/src/host/practice/service/runner/local-docker.ts` | whole L1–36 | Selects and pins a validated local Docker endpoint. |
| `packages/learn/src/host/practice/service/runner/local-server.ts` | whole L1–61 | Authenticates IPC before handling bounded status and change requests. |
| `packages/learn/src/host/practice/service/runner/owned-cleanup.ts` | whole L1–68 | Reconciles exact owned resources and reports safe cleanup failures. |
| `packages/learn/src/host/practice/service/runner/owned-objects.ts` | whole L1–57 | Defines ownership matching and stop evidence contracts. |
| `packages/learn/src/host/practice/service/runner/pending-check-state.ts` | whole L1–55 | Validates state envelope and pending check associations. |
| `packages/learn/src/host/practice/service/runner/pinned-download-error.ts` | whole L1–12 | Wraps known download failure reasons without exposing raw diagnostics. |
| `packages/learn/src/host/practice/service/runner/private-handoff.ts` | whole L1–65 | Transfers one bearer token through a dedicated pipe and compares authentication. |
| `packages/learn/src/host/practice/service/runner/profile-controls-go.ts` | whole L1–69 | Supplies Go qualification controls for success, failure and limits. |
| `packages/learn/src/host/practice/service/runner/profile-controls-python.ts` | whole L1–48 | Supplies Python qualification controls for success, failure and limits. |
| `packages/learn/src/host/practice/service/runner/profile-controls-typescript.ts` | whole L1–55 | Supplies TypeScript qualification controls for success, failure and limits. |
| `packages/learn/src/host/practice/service/runner/profile-controls.ts` | whole L1–68 | Executes confirmed profile controls and compares observed outcomes. |
| `packages/learn/src/host/practice/service/runner/profile-state.ts` | whole L1–69 | Admits profile operations, checks engine identity and stages qualification. |
| `packages/learn/src/host/practice/service/runner/qualification-codec.ts` | whole L1–53 | Validates saved qualification against pinned identity and limits. |
| `packages/learn/src/host/practice/service/runner/remove-profile.ts` | whole L1–65 | Reconciles owned checks and confirms profile removal. |
| `packages/learn/src/host/practice/service/runner/report-stop.ts` | whole L1–31 | Drains attachment on known natural exit before stop. |
| `packages/learn/src/host/practice/service/runner/request-body.ts` | whole L1–52 | Decodes authenticated change operations and validates their body and wait. |
| `packages/learn/src/host/practice/service/runner/restore-runner-state.ts` | whole L1–67 | Restores private state and serializes acknowledged recovery updates. |
| `packages/learn/src/host/practice/service/runner/runner-credentials.ts` | whole L1–34 | Writes a fresh runner grant through the injected credential service before returning it. |
| `packages/learn/src/host/practice/service/runner/runner-json.ts` | whole L1–34 | Bounds and decodes UTF-8 JSON request and response bodies. |
| `packages/learn/src/host/practice/service/runner/runner-profiles.ts` | whole L1–69 | Defines pinned image profiles and eligible native platform. |
| `packages/learn/src/host/practice/service/runner/socket-address.ts` | whole L1–46 | Creates and disposes private socket directory or platform pipe. |
| `packages/learn/src/host/practice/service/runner/status-contract.ts` | whole L1–44 | Defines status, profile and sanitized error wire shapes. |
| `packages/learn/src/host/practice/service/runner/status-validation.ts` | whole L1–61 | Validates exact status response shapes and value types. |
| `tests/host/practice/check-run.test.ts` | whole L1–480 | Checks restricted create arguments, input validation, deadline and report precedence. |
| `tests/host/practice/container-run.test.ts` | whole L1–184 | Checks lifecycle admission, stop, limits and failure cleanup with substitutes. |
| `tests/host/practice/docker-check-adapter.test.ts` | whole L1–197 | Checks exact ownership inspection and unresolved create behavior. |
| `tests/host/practice/docker-check-cleanup.test.ts` | whole L1–397 | Checks exact cleanup and strict attribution of fixed-control stop evidence. |
| `tests/host/practice/docker-check-streams.test.ts` | whole L1–216 | Checks stream attachment, lifecycle confirmation and bounded report handling. |
| `tests/host/practice/go-runner-reports.test.ts` | whole L1–191 | Checks archived Go results, diagnostic attribution and bounded output. |
| `tests/host/practice/local-docker.test.ts` | whole L1–64 | Checks endpoint validation and pinned command routing with mocked processes. |
| `tests/host/practice/owned-cleanup.test.ts` | whole L1–134 | Checks ownership-preserving cleanup and interrupted recovery. |
| `tests/host/practice/python-typescript-reports.test.ts` | whole L1–181 | Checks archived Python and TypeScript report classification and limits. |
| `tests/host/practice/runner-active-wait.test.ts` | whole L1–95 | Checks admission fencing while termination and removal wait. |
| `tests/host/practice/runner-change-state.test.ts` | whole L1–192 | Checks strict persisted state, uncertain writes and preservation of invalid records. |
| `tests/host/practice/runner-check-discovery.test.ts` | whole L1–94 | Checks bounded discovery and rejection of ambiguous or foreign observations. |
| `tests/host/practice/runner-outcome.test.ts` | whole L1–134 | Checks report validation and precedence of time, stop and memory outcomes. |
| `tests/integration/practice/runner-change-replies.test.ts` | whole L1–242 | Checks typed native replies, late failure sanitization and stop ordering. |
| `tests/integration/practice/runner-changes.test.ts` | whole L1–150 | Checks native IPC change admission, waiting, stop and sanitized failures. |
| `tests/integration/practice/runner-dispatch.test.ts` | whole L1–163 | Checks authenticated change routing and malformed or oversized bodies. |
| `tests/integration/practice/runner-engine-status.test.ts` | whole L1–78 | Checks native IPC engine status and profile pin eligibility. |
| `tests/integration/practice/runner-install-profile.test.ts` | whole L1–563 | Checks pull diagnostics, control outcomes and selected profile qualification with substitutes. |
| `tests/integration/practice/runner-ipc.test.ts` | whole L1–98 | Checks authenticated native IPC, status deadline and invalid handoff. |
| `tests/integration/practice/runner-listener-lifecycle.test.ts` | whole L1–103 | Checks listener release ordering, bind failure and private fallback. |
| `tests/integration/practice/runner-native-product.test.ts` | whole L1–500 | Defines opt-in native qualification and removal checks with explicit preflight, and offline cleanup cases. |
| `tests/integration/practice/runner-private-handoff.test.ts` | whole L1–176 | Checks credential issuance, pipe handoff and owned socket disposal. |
| `tests/integration/practice/runner-recovery.test.ts` | whole L1–1042 | Checks durable qualification, uncertain writes, ownership and restart reconciliation. |
| `tests/integration/practice/runner-status-response.test.ts` | whole L1–147 | Checks bounded native response and strict nested status decoding. |

### Tooling

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `.editorconfig` | whole L1–9 | UTF-8 LF and whitespace editor defaults. |
| `.gitattributes` | whole L1–6 | Normalizes text LF, treats assets as binary and preserves experiment bytes. |
| `.github/workflows/check.yml` | whole L1–107 | Three-OS checks, package and commit/changelog jobs with pinned actions and no persisted checkout credentials. |
| `.gitignore` | whole L1–183 | Allowlist for authored scratch artifacts and excludes local data, generated output and secrets. |
| `.markdownlint-cli2.jsonc` | whole L1–7 | Specifies markdown structure scope and historical-document exclusions. |
| `.prettierignore` | whole L1–11 | Excludes generated, local, documentation and lock data from formatting. |
| `.scratch/dsh-learn/review-dispatch.cjs` | whole L1–19 | Selects valid repair IDs in assigned order; malformed failed reviews fall back to assigned scope. |
| `.scratch/dsh-learn/review-dispatch.test.cjs` | whole L1–16 | Exercises failed, malformed, ready and exact-ID review dispatch with independent expected scopes. |
| `commitlint.config.js` | whole L1–33 | Enforces owner scopes and independent Unicode body/footer line limit. |
| `docs/agents/refactoring-survey-example.md` | whole L1–265 | Authored shell fixture L9–86 and synthetic survey replay; example rules and findings are not product contracts. |
| `docs/agents/task-runs.md` | whole L1–115 | Active operator runbook implements Task branch counting and board queue query, isolated stand instructions, local CI substitute and merge handoff; inline commands were inspected, not executed. |
| `eslint.config.js` | whole L1–224 | Registers portability, safety, import boundaries, readability and test rules with scoped exclusions. |
| `eslint.expression-readability.js` | whole L1–176 | AST rule detects complex work in logical operands while respecting deferred callbacks and await boundaries. |
| `eslint.import-boundaries.js` | whole L1–177 | Checks source import ownership, browser safety, host layers and type-only seams. |
| `knip.json` | whole L1–24 | Defines workspace entry points including authored type shim and RPC fixture. |
| `package.json` | whole L1–78 | Workspace scripts define type/lint/build/test gates and exact development dependency versions. |
| `packages/learn/cordis.patch.yml` | whole L1–22 | Creates isolated plugin group and wires storage lock, SQLite and domain. |
| `packages/learn/generated-remote.d.ts` | whole L1–5 | Authored type-check shim declares remote contribution; build supplies artifact and it is not packed. |
| `packages/learn/package.json` | whole L1–76 | Package exports, packed inputs, runtime dependencies and host plugin metadata. |
| `packages/learn/tsconfig.host.json` | whole L1–20 | Host declarations compiled from host/shared with generated protocol types. |
| `playwright.config.ts` | whole L1–26 | Rejects external controls and configures isolated Chromium test settings. |
| `pnpm-lock.yaml` | whole L1–5107 | Generated lock resolution: version/settings and direct workspace importers L1–158, package integrity/engine/peer metadata L160–2665, resolved dependency snapshots L2667–5107; reviewed structure and entries without treating dependencies as authored source. |
| `pnpm-workspace.yaml` | whole L1–6 | Workspace membership and explicit disabled esbuild install script. |
| `scripts/build.ts` | whole L1–106 | Builds host declarations and bundles, generates RPC artifacts and registers web client factory. |
| `scripts/check-changelog.ts` | whole L1–59 | Validates PR metadata and pinned revisions then reports changelog policy diagnostics. |
| `scripts/feature-owners.ts` | whole L1–8 | Canonical feature-owner labels consumed by commit and import rules. |
| `scripts/package-check.ts` | whole L1–39 | Packs or reads archive, reports problems and cleans temporary directory. |
| `scripts/package-check/archive.ts` | whole L1–148 | Reads archive and checks manifests, exports, host inlining and client registration. |
| `scripts/pr-check/changelog.ts` | whole L1–156 | Pure changelog policy checks package impact, new entries, duplicate sections and skip reason. |
| `scripts/prepare-rpc-protocol.ts` | whole L1–14 | Copies public protocol declaration tree to generated build-only workspace. |
| `scripts/roadmap/contracts.ts` | whole L1–174 | Checks task sections, owned operations, named rules and panel declaration. |
| `scripts/roadmap/coverage.ts` | whole L1–245 | Checks roadmap task ownership, milestone blockers, cycles and design state coverage. |
| `scripts/stand-browser.ts` | whole L1–47 | Validates browser runner environment and selects isolated evidence and scenario. |
| `scripts/stand.ts` | whole L1–595 | Coordinates stand lifecycle, archive installation, isolation, readiness, reset and rollback. |
| `scripts/stand/browser-safety.ts` | whole L1–71 | Rejects external browser controls and redacts bounded browser diagnostics and evidence. |
| `scripts/stand/layout.ts` | whole L1–290 | Defines stand instances, isolated environment, root guards, startup parsing and lasting unit. |
| `scripts/stand/model.ts` | whole L1–90 | Selects one credential record and creates a fresh stand document; denies named install scripts. |
| `scripts/stand/sample-course-command.ts` | whole L1–173 | Validates disposable process ownership and private IPC before sample mutation. |
| `scripts/stand/sample-course-ipc.ts` | whole L1–95 | Bounds local socket framing, lifetime and replies. |
| `scripts/stand/sample-course.ts` | whole L1–57 | Builds explicit disposable fixture and profile launch arguments. |
| `scripts/stand/serve.ts` | whole L1–60 | Launches stand process and separates redacted log from private launch file. |
| `tests/fixtures/rpc/packages/rpc-fixture/cordis.patch.yml` | whole L1–3 | Inserts the isolated RPC fixture plugin. |
| `tests/fixtures/rpc/packages/rpc-fixture/package.json` | whole L1–66 | Defines generated remote and host/client exports and native injection for disposable fixture. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/generated.d.ts` | whole L1–8 | Fallback contribution type used before real generator output is available. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts` | whole L1–182 | Probe validates unary results, carrier-loss cursor resume and withdrawal at authorized fixture origin. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts` | whole L1–11 | Restricts fixture build origin to default or explicit first-task stand. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/host/index.ts` | whole L1–48 | Native fixture implements echo, typed rejection and cancellable cursor stream. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/host/types.ts` | whole L1–30 | Declares echo, error and cursor request/result fixture contracts. |
| `tests/fixtures/rpc/packages/rpc-fixture/tsconfig.host.json` | whole L1–19 | Fixture host declaration-only build uses generated protocol types. |
| `tests/fixtures/rpc/stand-scenarios.md` | whole L1–82 | Describes later isolated native registration, carrier replacement and withdrawal checks; not runtime evidence. |
| `tests/fixtures/rpc/tsconfig.host.json` | whole L1–17 | References fixture host and generated protocol declarations. |
| `tests/fixtures/rpc/workspace.ts` | whole L1–51 | Copies fixture into isolated workspace and junctions required package dependencies. |
| `tests/stand/browser-safety.test.ts` | whole L1–69 | Tests rejection and redaction using synthetic inputs, including untruncated evidence. |
| `tests/stand/instances.test.ts` | whole L1–134 | Checks isolated stand locations, archive equality, startup, redaction and lasting service text. |
| `tests/stand/layout.test.ts` | whole L1–114 | Exercises stand paths, environment isolation, forbidden references and startup parsing. |
| `tests/stand/model.test.ts` | whole L1–123 | Uses fake credentials to check selective copy, refusal and workspace build settings. |
| `tests/stand/sample-course-command.test.ts` | whole L1–164 | Checks ownership, refusal and one private IPC mutation with fake service. |
| `tests/stand/sample-course-startup.test.ts` | whole L1–418 | Checks sample publication, exact readback, cancellation and no retry on unknown outcome. |
| `tests/stand/serve.test.ts` | whole L1–65 | Checks launcher redaction, isolated environment and child exit code with fake process. |
| `tests/tooling/changelog-policy.test.ts` | whole L1–188 | Exercises package changelog policy and comment, fence, duplicate and skip edge cases. |
| `tests/tooling/commit-policy.test.ts` | whole L1–34 | Checks conventional commit scope and line policy through CLI. |
| `tests/tooling/input-limits.test.ts` | whole L1–73 | Asserts typed error details and inclusive serialized UTF-8 input limit. |
| `tests/tooling/lint-config.test.ts` | whole L1–666 | Checks expression evaluation boundaries, permitted and prohibited imports, portability and scoped exclusions. |
| `tests/tooling/package-check.test.ts` | whole L1–175 | Checks synthetic archive contents, exports and forbidden bundled modules. |
| `tests/tooling/package.test.ts` | whole L1–567 | Checks package versions, lock engine ranges, packed interfaces, native storage isolation and locale metadata. |
| `tests/tooling/roadmap.test.ts` | whole L1–332 | Exercises roadmap parsers, item ownership, task contracts and milestone dependency rules. |
| `tests/tooling/rpc-fixture-package.test.ts` | whole L1–149 | Builds fixture in isolation and checks generated exports, declarations and product exclusion. |
| `tests/tooling/rpc-generator.test.ts` | whole L1–200 | Exercises generated method changes, rebuilding and selected generator failures. |
| `tests/tooling/source-folders.test.ts` | whole L1–90 | Checks product source placement and negative fixture cases. |
| `tests/tooling/storage-generation.test.ts` | whole L1–110 | Checks live storage inventory, strict record shapes and append-only generation history. |
| `tsconfig.base.json` | whole L1–14 | Sets strict shared TypeScript options and no emit. |
| `tsconfig.client.json` | whole L1–12 | Client typecheck targets browser and includes authored remote shim. |
| `tsconfig.host.json` | whole L1–17 | Host build references package and generated protocol declarations. |
| `tsconfig.json` | whole L1–17 | Node typecheck includes scripts, host and tests except client. |
| `vitest.config.ts` | whole L1–42 | Separate node, client and stand projects and product coverage thresholds. |

### Execution probes

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `.scratch/dsh-learn-roadmap-03/evidence.mjs` | whole L1–230 | Task 03 bounded synthetic evidence harness: fixed profiles, capture, configuration inspection and exact-owner cleanup |
| `.scratch/exercise-mvp/package.json` | whole L1–23 | Standalone private prototype manifest declares editor dependencies and build/test scripts |
| `.scratch/exercise-mvp/pnpm-lock.yaml` | whole L1–722 | Prototype lock records dependency versions, platform packages and complete snapshot dependency graph |
| `.scratch/exercise-mvp/src/client/index.html` | whole L1–33 | Standalone Russian practice page declares language selection, editor actions and live result region |
| `.scratch/exercise-mvp/src/client/main.js` | whole L1–166 | Prototype editor owns per-language drafts, theme updates, request state and result rendering |
| `.scratch/exercise-mvp/src/client/style.css` | whole L1–89 | Prototype CSS supplies responsive layout, color schemes, focus and disabled styling |
| `.scratch/exercise-mvp/src/server/runner.js` | whole L1–160 | Prototype validates inputs, executes isolated jobs, reads bounded reports and cleans old jobs |
| `.scratch/exercise-mvp/src/server/server.js` | whole L1–73 | Prototype HTTP server enforces loopback host, origin, JSON admission and one-at-a-time checks |
| `.scratch/exercise-mvp/tests/integration.js` | whole L1–21 | Prototype integration cases check correct, wrong and invalid submissions in three languages |
| `.scratch/exercise-mvp/tests/runner.test.js` | whole L1–22 | Prototype unit cases check input allowlist, report normalization and malformed report rejection |
| `.scratch/experiments/exercism/check_rules.py` | whole L1–116 | Historical comparison script classifies saved runner reports against named expected cases |
| `.scratch/experiments/exercism/go/both-files-error/probe.go` | whole L1–5 | deliberate solution and test-name/type mismatch case; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/correct-empty-cache/probe.go` | whole L1–11 | reference solution under empty-cache configuration; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/correct-module-index/probe.go` | whole L1–11 | reference solution under alternative cache/index configuration; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/correct/probe.go` | whole L1–11 | reference successful solution; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/deferred-output-wrong/probe.go` | whole L1–23 | delayed output with an intentionally wrong result; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/deferred-output/probe.go` | whole L1–23 | delayed output with correct result; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-all-tests-2/probe.go` | whole L1–5 | repeated all-test exception condition; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-all-tests/probe.go` | whole L1–5 | exception on every invocation; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-last-test/probe.go` | whole L1–14 | exception on final selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-one-test-2/probe.go` | whole L1–14 | repeat of selected-test exception condition; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-one-test-3/probe.go` | whole L1–14 | another repeat of selected-test exception condition; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-one-test-empty-cache/probe.go` | whole L1–14 | selected-test exception under empty cache; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-one-test-taskids/probe.go` | whole L1–14 | selected-test exception with task identifiers enabled; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exception-one-test/probe.go` | whole L1–14 | exception on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exit-one-test/probe.go` | whole L1–16 | nonzero process exit on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/exit-zero/probe.go` | whole L1–16 | zero process exit before all cases finish; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/hidden-output-wrong/probe.go` | whole L1–14 | output of test input with intentionally incorrect answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/hidden-output/probe.go` | whole L1–14 | output of test input with otherwise correct answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/long-output/probe.go` | whole L1–17 | large output with otherwise correct answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/low-memory-empty-cache/probe.go` | whole L1–11 | reference solution with constrained memory and empty cache; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/low-memory/probe.go` | whole L1–11 | reference solution under constrained memory; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/memory-limit/probe.go` | whole L1–20 | memory exhaustion condition for selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/missing-function/probe.go` | whole L1–5 | missing expected function name; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/package-init-panic/probe.go` | whole L1–13 | package initialization exception before tests; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/recursion/probe.go` | whole L1–14 | recursive failure condition on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/stderr-output-wrong/probe.go` | whole L1–14 | stderr output with intentionally incorrect answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/syntax-error/probe.go` | whole L1–5 | intentionally malformed source syntax; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/tests-broken/probe.go` | whole L1–11 | reference solution paired with broken test input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/tests-missing/probe.go` | whole L1–11 | reference solution paired with absent test input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/time-limit/probe.go` | whole L1–13 | nonterminating case on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/type-error/probe.go` | whole L1–13 | intentional static type error; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/wrong-signature/probe.go` | whole L1–5 | function with incompatible argument signature; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/go/wrong/probe.go` | whole L1–11 | intentionally incorrect response; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/probe.py` | whole L1–326 | Historical case generator and execution harness defines three-language tests and variant configurations |
| `.scratch/experiments/exercism/python/correct/probe.py` | whole L1–4 | reference successful solution; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/deferred-output-wrong/probe.py` | whole L1–10 | delayed output with an intentionally wrong result; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/exception-all-tests/probe.py` | whole L1–2 | exception on every invocation; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/exception-one-test/probe.py` | whole L1–6 | exception on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/exit-one-test/probe.py` | whole L1–9 | nonzero process exit on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/hard-exit/probe.py` | whole L1–9 | abrupt exit on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/hidden-output-wrong/probe.py` | whole L1–5 | output of test input with intentionally incorrect answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/hidden-output/probe.py` | whole L1–5 | output of test input with otherwise correct answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/import-exception/probe.py` | whole L1–6 | exception during module import; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/long-output/probe.py` | whole L1–5 | large output with otherwise correct answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/low-memory/probe.py` | whole L1–4 | reference solution under constrained memory; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/memory-limit/probe.py` | whole L1–8 | memory exhaustion condition for selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/missing-function/probe.py` | whole L1–2 | missing expected function name; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/recursion/probe.py` | whole L1–6 | recursive failure condition on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/shared-state-wrong/probe.py` | whole L1–9 | retained shared input state with intentionally incorrect response; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/solution-assert/probe.py` | whole L1–5 | solution assertion failure on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/syntax-error/probe.py` | whole L1–2 | intentionally malformed source syntax; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/tests-broken/probe.py` | whole L1–4 | reference solution paired with broken test input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/tests-missing/probe.py` | whole L1–4 | reference solution paired with absent test input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/time-limit/probe.py` | whole L1–6 | nonterminating case on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/python/wrong/probe.py` | whole L1–4 | intentionally incorrect response; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/show.py` | whole L1–12 | Historical diagnostic viewer shortens saved reports and test entries |
| `.scratch/experiments/exercism/sql.py` | whole L1–83 | Historical SQL research script defines runner/query cases and classifies saved outcomes |
| `.scratch/experiments/exercism/sql/runner-broken/probe.sql` | whole L1–1 | SQL runner deliberately malformed query; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/sql/runner-correct/probe.sql` | whole L1–1 | SQL runner reference aggregate query; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/sql/runner-wrong/probe.sql` | whole L1–1 | SQL runner deliberately incorrect aggregate query; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/sql_types.py` | whole L1–43 | Historical SQL type research prepares metadata and records value encodings |
| `.scratch/experiments/exercism/trial.py` | whole L1–96 | Historical trial harness distinguishes build and run with a marker and saves outcomes |
| `.scratch/experiments/exercism/typescript/both-files-error/probe.ts` | whole L1–3 | deliberate solution and test-name/type mismatch case; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/correct/probe.ts` | whole L1–4 | reference successful solution; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/deferred-output-wrong/probe.ts` | whole L1–5 | delayed output with an intentionally wrong result; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/deferred-output/probe.ts` | whole L1–5 | delayed output with correct result; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/exception-all-tests/probe.ts` | whole L1–3 | exception on every invocation; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/exception-native/probe.ts` | whole L1–5 | native runtime exception on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/exception-one-test/probe.ts` | whole L1–5 | exception on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/exit-one-test/probe.ts` | whole L1–7 | nonzero process exit on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/hidden-output-wrong/probe.ts` | whole L1–5 | output of test input with intentionally incorrect answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/hidden-output/probe.ts` | whole L1–5 | output of test input with otherwise correct answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/import-exception/probe.ts` | whole L1–6 | exception during module import; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/long-output/probe.ts` | whole L1–5 | large output with otherwise correct answer; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/low-memory/probe.ts` | whole L1–4 | reference solution under constrained memory; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/memory-heap-no-option/probe.ts` | whole L1–7 | heap allocation condition without alternate runtime option; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/memory-heap/probe.ts` | whole L1–7 | heap allocation condition with configured runtime option; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/memory-limit/probe.ts` | whole L1–7 | memory exhaustion condition for selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/missing-function/probe.ts` | whole L1–3 | missing expected function name; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/recursion/probe.ts` | whole L1–5 | recursive failure condition on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/syntax-error/probe.ts` | whole L1–2 | intentionally malformed source syntax; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/tests-broken/probe.ts` | whole L1–4 | reference solution paired with broken test input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/tests-missing/probe.ts` | whole L1–4 | reference solution paired with absent test input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/time-limit/probe.ts` | whole L1–5 | nonterminating case on selected input; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/type-error/probe.ts` | whole L1–5 | intentional static type error; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/wrong-signature/probe.ts` | whole L1–3 | function with incompatible argument signature; authored historical fixture, not product implementation |
| `.scratch/experiments/exercism/typescript/wrong/probe.ts` | whole L1–4 | intentionally incorrect response; authored historical fixture, not product implementation |

### Research probes

| Pinned path | Read scope | Checked |
| --- | --- | --- |
| `.scratch/experiments/checks/formula-check.mjs` | whole L1–125 | Parses arithmetic and checks deterministic sampled formula equivalence with assertions |
| `.scratch/experiments/checks/web-selectors.mjs` | whole L1–110 | Parses bounded selector subsets, counts matches in one tree traversal, compares with library and benchmarks |
| `.scratch/experiments/mineru/Dockerfile` | whole L1–8 | Pins processor container and runs as an unprivileged worker |
| `.scratch/experiments/mineru/checks.py` | whole L1–41 | Computes overlap, repeat and density indicators against known page labels |
| `.scratch/experiments/mineru/deskew.py` | whole L1–13 | Measures page tilt and optionally straightens images |
| `.scratch/experiments/mineru/deskew_check.py` | whole L1–25 | Synthesizes skew and noise examples and writes comparison PDFs and truth |
| `.scratch/experiments/mineru/deskew_known.py` | whole L1–23 | Compares tilt peak confidence across document and non-text samples |
| `.scratch/experiments/mineru/gen.py` | whole L1–109 | Generates bilingual PDFs, scans and office examples with per-page truth |
| `.scratch/experiments/mineru/gen_q.py` | whole L1–19 | Generates scan-quality variations and maps their page truth |
| `.scratch/experiments/mineru/gen_t.py` | whole L1–17 | Generates controlled tilt variants and their page truth |
| `.scratch/experiments/mineru/invent.py` | whole L1–30 | Compares recognized letters with expected text and groups edits |
| `.scratch/experiments/mineru/recorded/truth.json` | whole L1–1671 | Expected text for bilingual pages and 100 book pages, with explicit page-index mappings for scan, skew and damaged variants; L334 split to avoid read-tool per-line truncation |
| `.scratch/experiments/mineru/run.py` | whole L1–27 | Runs parser on documents and reports duration and memory, catches per-document errors |
| `.scratch/experiments/mineru/runswap.py` | whole L1–8 | Swaps OCR recognition weights in the research run |
| `.scratch/experiments/mineru/score.py` | whole L1–27 | Normalizes recognized text and calculates character error rates against truth |
| `.scratch/experiments/mineru/scorew.py` | whole L1–7 | Scores page folders against truth and reports per-page modes |
| `.scratch/experiments/mineru/words.py` | whole L1–20 | Compares dictionary and script indicators to recognition error |
| `.scratch/experiments/mineru/worker.py` | whole L1–94 | Prototypes resumable one-page parsing with temporary folders and recognition verdicts |
| `.scratch/experiments/rpc/generate.mjs` | whole L1–8 | Invokes workspace generator and checks one host contribution |
| `.scratch/experiments/rpc/package-lock.json` | whole L1–818 | Locks the RPC experiment dependency tree including platform-specific optional packages |
| `.scratch/experiments/rpc/package.json` | whole L1–60 | Historical RPC root manifest for plugin and build dependencies |
| `.scratch/experiments/rpc/packages/learn/cordis.patch.yml` | whole L1–12 | Configures spike storage domain and backend |
| `.scratch/experiments/rpc/packages/learn/locale/en.json` | whole L1–6 | English bundle metadata |
| `.scratch/experiments/rpc/packages/learn/locale/ru.json` | whole L1–6 | Russian bundle metadata |
| `.scratch/experiments/rpc/packages/learn/package.json` | whole L1–92 | RPC spike package exports, peer dependencies and client injections |
| `.scratch/experiments/rpc/packages/learn/scripts/build.ts` | whole L1–58 | Builds separate host and client bundles and wraps client factory |
| `.scratch/experiments/rpc/packages/learn/src/client/host-types.ts` | whole L1–33 | Declares narrow client locale and sidebar service views |
| `.scratch/experiments/rpc/packages/learn/src/client/index.ts` | whole L1–46 | Mounts remote contribution and registers a spike panel which writes, reads and streams |
| `.scratch/experiments/rpc/packages/learn/src/client/locale.ts` | whole L1–18 | Defines English and Russian panel dictionaries |
| `.scratch/experiments/rpc/packages/learn/src/client/panel.tsx` | whole L1–50 | Builds a locale-subscribing panel with a button invoking the RPC spike |
| `.scratch/experiments/rpc/packages/learn/src/host/index.ts` | whole L1–46 | Implements spike record RPC and finite stream using a storage domain |
| `.scratch/experiments/rpc/packages/learn/src/host/types.ts` | whole L1–10 | Defines RPC request and response types and typed error details |
| `.scratch/experiments/rpc/packages/learn/tsconfig.host.json` | whole L1–22 | Configures host declaration compilation and a build-only protocol mapping |
| `.scratch/experiments/rpc/probe.mjs` | whole L1–211 | Runs isolated host RPC, stream, persistence and stubbed-panel checks |
| `.scratch/experiments/rpc/tsconfig.host.json` | whole L1–23 | Configures composite RPC spike TypeScript projects |
| `.scratch/experiments/storage/envelope-probe.mjs` | whole L1–32 | Probes domain behavior under invalid records and version changes |
| `.scratch/experiments/storage/two-writers-probe.mjs` | whole L1–17 | Probes two writers using the same database |
| `.scratch/experiments/vectors/behave.mjs` | whole L1–41 | Probes isolated vector server authentication, recovery and version transitions |
| `.scratch/experiments/vectors/bench.mjs` | whole L1–39 | Benchmarks vector layouts, quantization, filtering, restart and deletion |
| `.scratch/experiments/vectors/chunks.py` | whole L1–13 | Chunks text at paragraphs and sentences |
| `.scratch/experiments/vectors/clash.mjs` | whole L1–13 | Probes conflicting vector process ports and shared data |
| `.scratch/experiments/vectors/clash2.mjs` | whole L1–7 | Probes first server after another fails on the same data |
| `.scratch/experiments/vectors/cont.mjs` | whole L1–17 | Runs container-backed vector storage and out-of-space experiment |
| `.scratch/experiments/vectors/corpus.py` | whole L1–75 | Constructs bilingual retrieval corpora and expected matching fragment IDs |
| `.scratch/experiments/vectors/data/questions.json` | whole L1–215 | Thirty authored bilingual retrieval questions with expected fragment IDs |
| `.scratch/experiments/vectors/idle.mjs` | whole L1–7 | Probes embedding process sleep and wake |
| `.scratch/experiments/vectors/move.mjs` | whole L1–9 | Copies vectors between server versions and compares retrieval ranking |
| `.scratch/experiments/vectors/net.mjs` | whole L1–3 | Traces vector process networking |
| `.scratch/experiments/vectors/package-lock.json` | whole L1–440 | Locks vector client and transitive dependencies including platform-specific optional packages |
| `.scratch/experiments/vectors/package.json` | whole L1–7 | Pins vector REST client dependency |
| `.scratch/experiments/vectors/qd.mjs` | whole L1–40 | Owns research vector process startup, ephemeral key, readiness, stop and vector input |
| `.scratch/experiments/vectors/quality.py` | whole L1–16 | Computes exact cosine retrieval hit rates across dimensions and language pairs |
| `.scratch/experiments/vectors/quant.mjs` | whole L1–15 | Examines quantized segments and compares retrieval and resource use |
| `.scratch/experiments/vectors/qwen.mjs` | whole L1–47 | Runs an embedding process and records latency, throughput and resource figures |

## Item answers

| Item | Authoring | Host and storage | Reading and materials | Library and Client | Practice | Tooling | Execution probes | Research probes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | clean — docs/ARCHITECTURE.md:7-19,64 places workflows, storage and adapters by feature; packages/learn/src/host/authoring/service/decide-course-deletion.ts:225-270 uses typed ports while storage/course-deletion-decision.ts:283-364 implements them. | SH-5 — common storage and browser-safe rules are placed correctly, but packages/learn/src/host/index.ts:312–322,361–385 still makes feature decisions assigned outside composition by docs/ARCHITECTURE.md:11–16,166–174. | clean — local ownership follows docs/ARCHITECTURE.md:7–19: packages/learn/src/host/reading/service/step.ts:154–172 owns validation and workflow, storage/step-snapshot.ts:324–390 owns captured records, http/course-file.ts:197–228 adapts transport; materials service and storage likewise split proof from record access | clean — docs/ARCHITECTURE.md:7-24,64; packages/learn/src/host/library/service.ts:108-162 and storage/course-list.ts:256-299 separate snapshot and workflow; client/library/window.ts:174-229 owns shared read state | clean — docs/ARCHITECTURE.md:12-13,26-35 assigns practice model and runner; packages/learn/src/host/practice/service/runner/check-report.ts:42-66 coordinates input, driver and model, while packages/learn/src/host/practice/model/runner-report.ts:33-40 parses without I/O. | clean — docs/ARCHITECTURE.md:7–24, scripts/build.ts:22–50 and packages/learn/generated-remote.d.ts:1–5 distinguish authored shim from generated build output; tooling and stand scripts own development workflows, fixture lives under tests/fixtures/rpc. | n/a — .scratch/experiments/README.md:1-6 and .scratch/exercise-mvp/README.md:1-3 identify experiments and standalone prototype, not package feature layers; evidence.mjs:1 is Task 03 only. | clean — .scratch/experiments/README.md:3-6,35-48,85-93 classifies all as archived research, not product; .scratch/experiments/mineru/worker.py:1-3 and .scratch/experiments/rpc/packages/learn/src/host/index.ts:1 confirm prototypes, so the product folder map does not place them. |
| 2 | clean — packages/learn/src/host/authoring/index.ts:1-29 exposes feature types and exports, with no feature operation or wait. | SH-5 | clean — packages/learn/src/host/materials/index.ts:1–2 and packages/learn/src/host/reading/index.ts:8–38,44–84 expose and compose feature bindings | clean — packages/learn/src/client/index.ts:21-46 composes mount, subscription, tab and teardown; packages/learn/src/host/library/index.ts:1-42 and src/client/reading/index.ts:1-29 expose feature surfaces | n/a — assigned paths contain no plugin entry composition or RPC entry; packages/learn/src/host/practice/service/runner/install-profile.ts:47-67 composes the runner listener, not the Host entry. | clean — scripts/build.ts:95–105 composes preparation and build; tests/fixtures/rpc/packages/rpc-fixture/src/host/index.ts:7–47 is intentionally an RPC fixture service, not product composition. | n/a — standalone prototype server.js:32-73 is an experimental HTTP server, not a package composition entry; experiment scripts are historical executable research. | clean — .scratch/experiments/rpc/packages/learn/src/host/index.ts:44-46 composes the spike; client/index.ts:17-44 also performs its demonstrative RPC sequence, not product feature decisions; research status is explicit in .scratch/experiments/README.md:3,85-93. |
| 3 | clean — packages/learn/src/host/authoring/service/publish-course-content.ts:39-77 owns queued orchestration while storage/authored-course-authority.ts:21-65 transforms the deciding record and tools/course-deletion-reply.ts:123-185 observes native events. | clean — packages/learn/src/host/storage/private-store.ts:31-76 coordinates lifecycle; startup-recovery.ts:34-67 sequences recovery; rpc.ts:78-117 maps transport outcomes | clean — packages/learn/src/host/reading/http/course-file-policy.ts:41–75,202–214 owns response policy; service/course-file.ts:9–23 owns admission, and storage/course-file-access.ts:48–111 binds storage facts without HTTP policy | clean — packages/learn/src/client/watch-changes.ts:134-237 owns cursor transport, client/library/api.ts:61-104 maps replies, client/library/window.ts:174-229 owns window state, host/library/service.ts:108-162 owns selection | clean — packages/learn/src/host/practice/service/runner/check-input.ts:45-67 prepares input, check-output.ts:20-49 bounds output, change-routes.ts:12-26 maps transport and change-coordinator.ts:20-69 owns operation ordering. | clean — scripts/build.ts:22–50 owns Host build and 58–93 Client bundle; scripts/stand/layout.ts:25–62 defines layout, model.ts:22–90 gateway setup, serve.ts:20–60 process I/O; no product provider orchestration in shard. | n/a — no model-provider orchestration, protocol policy, metadata or settings save workflow in this shard; prototype runner.js:38-160 owns research execution instead. | clean — Product protocol policy and orchestration owners do not arise in these isolated experiments: .scratch/experiments/rpc/packages/learn/src/client/index.ts:21-42 runs a bounded demonstration and host/index.ts:20-40 supplies its record and stream. |
| 4 | clean — packages/learn/src/host/authoring/storage/publication-inventory.ts:1-8 imports reading, materials and library via their public indexes; service/course-publication-port.ts:1-29 provides typed queue and repository seam; test-only integration imports internal owners. | clean — docs/ARCHITECTURE.md:64 and packages/learn/src/host/index.ts:292-394: composition alone assembles native storage; shared/source-reference.ts:1-24 is independent of Host declarations | clean — packages/learn/src/host/materials/storage/source-snapshot.ts:1–5 imports Reading and Library through public entries, packages/learn/src/host/reading/storage/step-snapshot.ts:1–16 imports Authoring and Library public entries; composition supplies storage bindings as in packages/learn/src/host/index.ts:135–165 | clean — docs/ARCHITECTURE.md:64; packages/learn/src/client/reading/program-page.tsx:5-8 imports library public module, host/library/storage/current-course-program.ts:1-5 imports Authoring and Reading public modules; local storage retains native rows | clean — docs/ARCHITECTURE.md:12-13,64 assigns this private runner seam; packages/learn/src/host/practice/service/runner/docker-engine.ts:11-39 defines driver contracts and check-run.ts:7-20 receives the driver instead of a raw store. | clean — eslint.import-boundaries.js:24–35,57–114 enforces feature public entries and Host layering; fixture client index.ts:170–181 mounts native Remote and injects connection for a test-only probe. | n/a — no product feature public modules or typed storage layers in the historical research and standalone prototype; .scratch/exercise-mvp/README.md:1-3 distinguishes the latter. | clean — RPC request/result types and error details are declared at .scratch/experiments/rpc/packages/learn/src/host/types.ts:1-10 and imported by host/index.ts:6; other scripts intentionally interrogate external tools rather than crossing product feature interfaces. |
| 5 | AU-1 — packages/learn/src/host/authoring/storage/course-inventory.ts:14-19 and storage/course-rename-records.ts:6-11 repeat a record contract across read and write owners; the remaining deletion inventory, reply and publication modules have distinct proof, native-correlation and orchestration responsibilities. | clean — packages/learn/src/host/index.ts:116-197,206-394 binds feature collaborators in the composition owner; packages/learn/src/host/storage/course-write-queue.ts:1-56 and packages/learn/src/host/storage/startup-recovery.ts:34-67 each own distinct lifecycle and ordering, not a split justified solely by file count | clean — locally, packages/learn/src/host/reading/storage/course-deletion-files.ts:64–94,128–154 groups exact inventory and removal; owned-leftover-cleanup.ts:31–59 separately owns receipt-bound lifecycle. File count or the bind name alone does not demonstrate harm; cross-area reviewer checks the larger flow | clean — packages/learn/src/client/library/window.ts:174-229,681-744,997-1113 coordinates one shared window lifetime; 1114 lines warrant scrutiny but the mutually dependent selection, visibility and replay ownership is explicit; no split demonstrated to improve locality | clean — docs/ARCHITECTURE.md:26-62 describes the split lifecycle: packages/learn/src/host/practice/service/runner/check-report.ts:42-66 joins bounded input, output and cleanup via driver while owned-cleanup.ts:21-49 owns reconciliation; numerous files alone do not prove a pointless seam. | clean — scripts/stand.ts:107–119,165–242,310–376,427–517 coordinates one stand lifecycle while layout.ts:25–62 and model.ts:22–90 separate layout and gateway; large file length alone is not a violation under docs/ARCHITECTURE.md:154–158. | clean — .scratch/experiments/exercism/probe.py:28-100,124-215 and 242-326 keep case definitions and experimental execution together; repeated fixture files preserve distinct recorded cases, not a product workflow. Cross-area assessment remains separate. | clean — The remaining scripts group distinct test purposes: .scratch/experiments/mineru/worker.py:9-86 composes one page experiment, .scratch/experiments/vectors/qd.mjs:8-33 shares process lifetime, and .scratch/experiments/checks/formula-check.mjs:10-69 owns formula comparison. No supported harm from splitting archival demonstrations. |
| 6 | clean — within this shard packages/learn/src/host/authoring/service/course-admission.ts:53-68 owns publication admission reused by service/change-course.ts:41-55 and service/publish-course-content.ts:43-58; cross-area comparison is separate. | clean — packages/learn/src/shared/course-search.ts:3-22 owns the bounded search rule; packages/learn/src/host/input-limits.ts:23-35 translates the shared byte/character checks into typed issues; cross-area comparison is separately assigned | clean — locally, packages/learn/src/host/reading/service/program.ts:97–140 owns program projection and materials/model/source-availability.ts:14–20 owns version selection; shared course authority is supplied at packages/learn/src/host/reading/storage/course-read-facts.ts:44–84. Cross-area comparison is separately assigned | LC-1 — current publication validity rules independently repeated between panel and agent snapshot paths | clean — packages/learn/src/host/practice/service/runner/profile-controls.ts:16-28 owns control-result matching; packages/learn/src/host/practice/model/runner-outcome.ts:48-68 owns evidence precedence; docs/contracts/exercises.md:2892-2905 distinguishes ordinary stop from causal qualification evidence. Cross-shard comparison remains the separate owner’s work. | clean — scripts/pr-check/changelog.ts:107–155 decides package changelog policy once, called by scripts/check-changelog.ts:47–53; scripts/roadmap/contracts.ts:146–148 checks Task panel declaration, not product panel behavior. Cross-area comparisons still assigned separately. | clean — .scratch/exercise-mvp/src/server/server.js:35-52 uses runner.js:38-43 for the language and size rule; client labels in main.js:8-24 describe editor choices. Historical case expectations in check_rules.py:84-105 serve the research comparison, not a second product decision. | clean — .scratch/experiments/checks/formula-check.mjs:50-69 keeps proposed formula comparison and key checks together; .scratch/experiments/mineru/score.py:4-18 reads expected truth, not a second product rule. Other thresholds describe distinct trials, not shared product policy. |
| 7 | AU-1 — the same change-record version, parser and owner mapping are declared twice in packages/learn/src/host/authoring/storage/course-inventory.ts:14-19 and storage/course-rename-records.ts:6-11; cross-area constants remain subject to separate comparison. | SH-8, SH-9 — shared read/cleanup constants are owned in packages/learn/src/shared/course-read-errors.ts:1–28, but invalid-input identity and initial cursor sequence remain multiply spelled. | SH-8 — packages/learn/src/host/reading/http/course-file.ts:203–206 independently spells the shared invalid-input wire identity; it must retain its HTTP status and message. packages/learn/src/host/reading/model/file-link.ts:1,6 reuses the shared route, and packages/learn/src/host/reading/http/course-file-policy.ts:9–14 names the response statuses. | SH-8, SH-9 — packages/learn/src/client/watch-changes.ts:58–68 repeats the shared error identity and packages/learn/src/host/library/events/index.ts:47–52 initializes the wire cursor separately from its shared range. View unions derive from packages/learn/src/client/library/view-definitions.ts:3–22; panel and agent list limits are deliberate different contracts. | clean — packages/learn/src/host/practice/service/runner/change-contract.ts:4-9,31-47 owns change tokens and deadlines; runner-profiles.ts:45-58 owns pinned profiles; model report rules supply each image digest. | clean — scripts/feature-owners.ts:1–8 is shared by commitlint.config.js:1–3 and eslint.import-boundaries.js:4–5; scripts/stand/layout.ts:4–8 owns stand constants and test expectations remain independent. Cross-area comparison still required. | EP-2 — .scratch/exercise-mvp/src/client/index.html:23-24, .scratch/exercise-mvp/src/client/main.js:8-24,70-74,140-144 and .scratch/exercise-mvp/src/server/runner.js:10-23,38-42,104-106,119-120 independently encode one standalone-demo language and filename contract. | clean — .scratch/experiments/checks/formula-check.mjs:6-8 centralizes its sample counts and tolerances; .scratch/experiments/mineru/gen_q.py:4-5 and gen_t.py:5-6 intentionally choose different quality samples. No shared production identity or limit is implemented. |
| 8 | clean — packages/learn/src/host/authoring/service/publish-course-content.ts:43-77 uses course scope and post-release invalidation; storage/recover-course-changes.ts:26-60 uses generation fence and preservation; damaged deletion exception is documented in docs/adr/0001-course-storage-and-recovery.md:17-23 and storage/course-deletion-decision.ts:303-315. | clean — packages/learn/src/host/storage/record-writer.ts:52-67 uses the preservation and confirmed-write mechanisms and packages/learn/src/host/storage/course-file-references.ts:37-47 applies the existing generation fence; cross-area comparison is separate | CX-R1 — course writes use common fence/writer and the course queue (packages/learn/src/host/reading/storage/course-writer.ts:35–41; packages/learn/src/host/reading/storage/bind-course-leftovers.ts:26–62), but the Agent snapshot misses the common unreadability reason mapping. | clean — docs/ARCHITECTURE.md:70-89; packages/learn/src/host/library/storage/authored-course-draft.ts:51-61 delegates guarded writes; events/index.ts:47-97 owns scoped invalidations; shared cursor, search and file paths are reused | clean — docs/ARCHITECTURE.md:90 names runner-client as execution-server mechanism; packages/learn/src/host/practice/service/runner-client.ts:13-24,49-54 shares IPC access, while runner recovery is a private execution-server lifecycle, not a course write. | clean — scripts/stand/sample-course-command.ts:29–45 sends one request to fixture and refuses unknown acknowledgement; tests/stand/sample-course-startup.test.ts:276–295 checks no retry. Stand-local IPC is not the product course queue; production publication goes through fixture-provided service. | n/a — prototype has its own disposable job directory and no product course write, storage event, or common Host lifecycle; see .scratch/exercise-mvp/src/server/runner.js:104-160 and docs/ARCHITECTURE.md:66-90. | n/a — .scratch/experiments/storage/envelope-probe.mjs:19-32 investigates domain versions and damaged records; .scratch/experiments/rpc/packages/learn/src/host/index.ts:8-32 writes spike rows, not course records. Product course queue and storage mechanisms in docs/ARCHITECTURE.md:66-90 do not govern these historical trials. |
| 9 | AU-1 — duplicate change-record contract is used separately for classified reads and guarded writes; see the finding. Other repeated state-specific guards express different cancellation and proof phases. | SH-6 — duplicate native close wrapper at packages/learn/src/host/storage/read-course-file.ts:12 and packages/learn/src/host/storage/stage-course-file.ts:10; closing policy remains distinct at :67–71 and :52–66 respectively. The streaming module uses its own native handle lifetime at packages/learn/src/host/storage/stream-course-file.ts:15–38. | CX-R1 — packages/learn/src/host/reading/storage/agent-course-snapshot.ts:36–54 reimplements the unreadability mapping; packages/learn/src/host/reading/storage/course-read-facts.ts:24–30 instead shares acknowledged read adaptation with the Program and Step snapshots. | LC-1 — duplicate current program pointer and member validation requires parallel maintenance | clean — packages/learn/src/host/practice/service/runner/runner-json.ts:11-33 shares bounded JSON for client-exchange.ts:17-27 and request-body.ts:27-29; exact persisted and wire record validation have distinct semantics. | clean — scripts/stand/layout.ts:135–149 supplies shared path layout to scripts/stand.ts:74 and scripts/stand/serve.ts:26; scripts/package-check/archive.ts:32–45 supplies archive reader to both package and stand checks. Cross-area review remains separate. | clean — .scratch/experiments/exercism/probe.py:193-212 retains identical solutions as distinct recorded configuration cases; .scratch/dsh-learn-roadmap-03/evidence.mjs:52-70 builds restricted synthetic archives, while .scratch/experiments/exercism/probe.py:231-239 uses Python tarfile for historical research. Distinct purpose and language do not demonstrate one duplicated helper; cross-area review remains separate. | RP-2 — .scratch/experiments/vectors/qd.mjs:8-33 already shares process lifecycle across vector trials; the MinerU confidence diagnostic duplicates the measured preprocessing and scan. |
| 10 | clean — .scratch/dsh-learn-roadmap/issues/13-agent-course-tools.md:109-113 requires bounded PNG, JPEG or WebP from the calling workspace; packages/learn/src/host/authoring/tools/read-course-icon.ts:59-82,108-111,121-138 uses native scoped file reads and delegates bounded container recognition to tools/course-icon-format.ts:348-358. package.json:29-69 and packages/learn/package.json:49-75 list no declared image decoder; exhaustive SDK alternatives were not proved. | clean — packages/learn/src/host/storage/native-domain.ts:64-73 opens through the native domain facility and packages/learn/src/host/storage/profile-store-startup.ts:18-30 supplies the native SQLite gate; local inspection found no parallel dispatch or lifecycle system | clean — locally, packages/learn/src/host/index.ts:120–131,424–441 reuses native resource registration, abort signals and shared queue; HTTP adapter packages/learn/src/host/reading/http/course-file.ts:197–228 does not create a parallel server. SDK comparison across areas separately assigned | clean — packages/learn/src/client/index.ts:21-46 mounts native Remote and sidebar; client/reading/safe-markdown.tsx:33-49 uses native renderer with scoped restrictions; host/library/tools/register-course-tools.ts:188-197,224-265 uses native lifecycle and tool registry | clean — docs/adr/0003-local-practice-execution-boundary.md:3-7 assigns a separate local execution server; docs/ARCHITECTURE.md:12-13,37-47 assigns its private IPC and Docker adapters. packages/learn/src/host/practice/service/runner/private-handoff.ts:16-32 and listener-lifecycle.ts:12-27 use native pipe and listener lifecycles; this is not a replacement DSH context interface. | clean — scripts/build.ts:6–10,26–30 uses public Typert generator and TypeScript; scripts/stand/sample-course-ipc.ts:1–2,64–94 uses Node sockets for its fixture-only command, not a replacement product transport. | clean — .scratch/dsh-learn-roadmap-03/evidence.mjs:1-5,52-70 is a package-free Task 03 harness for fixed synthetic inputs; .scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:256-258 records its separate reproducible evidence role. The historical Python harness uses standard tarfile (.scratch/experiments/exercism/probe.py:231-239); the product archive (packages/learn/src/host/practice/service/runner/check-input.ts:7-20,22-43,45-64) handles validated arbitrary request files with independent limits and lifecycle. These different purposes do not establish an interchangeable mechanism or justify a new dependency. | clean — .scratch/experiments/rpc/packages/learn/src/host/index.ts:3-17 uses native Remote and storage facilities; .scratch/experiments/rpc/generate.mjs:2-7 uses the generator. Probe-specific selectors and deskew are research comparisons rather than replacement Host lifecycle. |
| 11 | clean — locally packages/learn/src/host/authoring/service/course-publication-port.ts:9-29 isolates actual storage and queue I/O; service/finish-course-deletion.ts:38-55 separates cleanup proof and effects with live and recovery consumers. Cross-area comparison remains separate. | clean — storage/course-write-queue.ts:1-56 owns per-course ordering and lifetime; profile-lock.ts:20-32 owns real cross-process lock; neither is merely speculative | clean — locally, packages/learn/src/host/reading/service/step.ts:47–59 supplies distinct source and file projection collaborators, while service/last-place.ts:14–37 separates acknowledged writing from reads; these are I/O and lifetime seams, not a hypothetical generic framework. Cross-area comparison separately assigned | clean — packages/learn/src/client/library/window.ts:174-229 coordinates multiple visible copies and async request lifetime, whereas reading/step-read.ts:88-111 owns cancellable step reads; concrete distinct lifetimes support seams; no new abstraction proposed | clean — packages/learn/src/host/practice/service/runner/docker-engine.ts:11-39 declares the actual Docker seam, exercised by tests/host/practice/check-run.test.ts:43-52 and composed by install-profile.ts:47-67; listener and stop owners have concrete lifetimes. | clean — scripts/stand/sample-course-command.ts:7–20 defines a narrow seam for ownership and send; tests/stand/sample-course-command.test.ts:20–26,93–164 uses fake and actual local fixture handoff; variation and lifecycle are demonstrated. | clean — .scratch/experiments/exercism/probe.py:193-212 varies files, memory and profile for same solution; .scratch/exercise-mvp/src/server/runner.js:87-102 isolates report projection. No new seam proposed. | clean — .scratch/experiments/vectors/qd.mjs:8-33 centralizes a real repeated process lifecycle used by bench.mjs:2,9 and move.mjs:2,6-8; its seam has present callers, not a hypothetical extension. |
| 12 | clean within the owned choice — [shared dependency evidence](#item-12-shared-dependency-evidence): strict authored records reuse the same pinned Zod as Reading and generated Remote; DSH tool typing uses its public Host peer (`packages/learn/src/host/authoring/storage/course-agent-records.ts:1–9,141–174`, `packages/learn/src/host/authoring/tools/course-deletion-reply.ts:3–9`). No incremental validation library or private API. | clean within the owned choice — [shared dependency evidence](#item-12-shared-dependency-evidence): native SQLite and descriptor lock have distinct actual consumers, Zod is reused, and the Host packages stay external (`packages/learn/src/host/storage/native-domain.ts:1–11,64–72`, `packages/learn/src/host/storage/profile-lock.ts:1–12,20–31`, `scripts/build.ts:37–49`). No parallel backend or lock library in this path. | clean within the owned choice — [shared dependency evidence](#item-12-shared-dependency-evidence): Reading and Materials use the already-pinned Zod for strict records (`packages/learn/src/host/materials/storage/source-records.ts:1–5,8–38`, `packages/learn/src/host/reading/storage/composition-record.ts:1–3,19–35`); no extra validator or private Host API for these uses. | clean within the owned choice — [shared dependency evidence](#item-12-shared-dependency-evidence): use native Remote/tools and the public primitives subpath; their larger development/test footprint does not bundle a second Client runtime (`packages/learn/src/client/index.ts:1–8,21–46`, `packages/learn/src/host/library/tools/register-course-tools.ts:1–10`, `scripts/build.ts:12–14,66–76,99–104`). | clean — packages/learn/src/host/practice/service/runner/private-handoff.ts:1-4 and local-docker.ts:1-4 use Node built-ins; tests/host/practice/check-run.test.ts:1 uses Vitest declared at package.json:68. No additional third-party production dependency occurs in assigned runner files; package.json:8 and README.md:7-8 identify pnpm and lockfile. | clean within the owned choice — [shared dependency evidence](#item-12-shared-dependency-evidence): the measured development closure serves distinct type/declaration, build, lint/unused-export, formatting and offline/installed-browser roles, not shipped code (`package.json:12–27`, `docs/LINTING.md:67–73`, `packages/learn/package.json:33–48`). No specific unjustified extra tool established; external maintenance is not certified. | n/a — .scratch/exercise-mvp/package.json:2-6,12-21 and .scratch/exercise-mvp/pnpm-lock.yaml:9-32 identify a separately locked private prototype; .scratch/exercise-mvp/src/client/main.js:1-6 uses its editor packages, and .scratch/exercise-mvp/README.md:1-3,24-28 excludes it from product service. The archive does not establish editor/build dependency licenses, maintenance or transitive shipping size; those cannot be inferred. Runner and exercise license records at .scratch/exercise-mvp/README.md:28 and .scratch/exercise-mvp/exercises/SOURCES.md:3-15 do not cover those packages. Product-shipping dependency proof and single product lock do not apply to this standalone historical demo; no claim is made about its product suitability. | clean — .scratch/experiments/README.md:64-66,85-93 specifies separately copied npm research workspaces; .scratch/experiments/vectors/package.json:1-6 and package-lock.json:1-25 agree on the direct client. RPC root lock is for the root manifest (.scratch/experiments/rpc/package.json:37-48 and package-lock.json:7-23), not proof of the nested later spike manifest; this archival mismatch is not a product lockfile claim. |
| 13 | clean — source-pin authoring and assigned tests are unchanged from fe9de172ccf294c36ee2415ca0533521e2278a47 (git diff --quiet); .scratch/dsh-learn-roadmap-08/map.md:139-143 records that revision’s passing full gate and package check; package.json:13-14 includes Knip. packages/learn/src/host/index.ts:225-287 directly wires update, link and discard; host/rpc.ts:153-157 exposes authored publication/readback. Dynamic entrypoints are not proved unused merely by absence of static callers. | clean within the pinned static scope — packages/learn/src/host/storage/course-file-placement.ts:16–27 is consumed by packages/learn/src/host/materials/storage/source-snapshot.ts:4,223 and packages/learn/src/host/reading/storage/course-file-access.ts:6,71; packages/learn/src/host/storage/profile-lock.ts:20–32 is used by packages/learn/src/host/storage/profile-store-lock.ts:6,41 and tests/fixtures/storage/profile-lock-child.ts:3–7. The same-code existing gate in .scratch/dsh-learn-roadmap-08/map.md:139–144 includes unused-code checking (package.json:14; docs/LINTING.md:68); no new claim about arbitrary dynamic consumers. | clean — local entry consumers are concrete: packages/learn/src/host/index.ts:135–165,314–325,417–423 wires Reading and Materials; tests/host/reading/read-agent-course.test.ts:3–9 exercises exported detail. package.json:14 makes Knip part of lint, docs/LINTING.md:5,68 defines its entry coverage, and .scratch/dsh-learn-roadmap-08/map.md:141–143 records same-code passing full check; this is prior gate evidence, not a new run | clean — packages/learn/src/client/locale.ts:12-38 composes the paired feature dictionaries, client/index.ts:21-46 binds window and watch, host/library/index.ts:1-42 exports feature surface; no unused removal asserted outside shard | clean — all assigned source and tests were read; no unused branch or fixture was identified. package.json:14 includes Knip in lint, and .scratch/dsh-learn-roadmap-08/map.md:141-144 records a passing full check on the identical tracked product code. That historical gate supports export reachability; it is not a new Survey execution. | clean — package.json:14 makes Knip part of lint, and .scratch/dsh-learn-roadmap-08/map.md:139–144 records a passing full check for the reconciled product code, including lint; knip.json:4–23 explicitly retains Host, Client and RPC fixture entry points. tests/tooling/rpc-fixture-package.test.ts:103–145 checks the dynamically built fixture and product exclusion. Static unused-code checks do not prove every dynamically selected path is reachable at runtime; no new run was made here. | EP-1 — .scratch/experiments/exercism/sql_types.py:12-14 obtains an import spec but never reads it; the following lines build and execute the historical module by another route. The historical purpose and output remain unchanged. | RP-1 |
| 14 | clean — packages/learn/src/host/authoring/service/decide-course-deletion.ts:86-108 owns a store-bound single-use acknowledgement and service/finish-course-deletion.ts:160-227 uses typed cleanup and effects collaborators. | clean — storage/store-readiness.ts:10-89 owns readiness state and rechecks gate at dispatch; course-write-queue.ts:1-56 owns lifecycle and ordering | clean — packages/learn/src/host/reading/service/last-place.ts:14–37 receives repository and transaction collaborators; storage/last-place-write.ts:37–69 owns write lifecycle, while index.ts:64–84 composes them | clean — packages/learn/src/client/library/window.ts:174-229,735-744 owns selection, listeners and cancellation; reading/step-read.ts:88-111 owns one in-flight request; host/library/service.ts:108-162 receives typed snapshot functions | clean — packages/learn/src/host/practice/service/runner/container-run.ts:13-25 owns one slot, container-stop.ts:5-28 owns interruption state, and check-run.ts:7-47 fences inactive actions through a typed driver. | clean — scripts/stand/sample-course-command.ts:7–20 obtains narrow typed stand collaborators; sample-course-ipc.ts:64–94 owns listener and socket lifetime. Scripts are operational tooling, not product workflow objects. | n/a — no production workflow object or typed collaborators: .scratch/exercise-mvp/src/server/server.js:13-14 holds standalone demonstration admission state, and archived cases are test inputs. | clean — .scratch/experiments/vectors/qd.mjs:10-33 owns a process and stop lifecycle; .scratch/experiments/rpc/packages/learn/src/client/index.ts:21-42 captures the short demonstration sequence, not a product workflow requiring a new state object. |
| 15 | clean — packages/learn/src/host/authoring/storage/authored-course-authority.ts:21-65 and service/preview-course-deletion.ts:80-120 derive values from explicit inputs; IO is in their separate publication, metadata and repository callers. | clean — shared/course-search.ts:9-22 and source-reference.ts:13-23 are pure; filesystem and native I/O remain in storage modules | clean — packages/learn/src/host/reading/model/step-navigation.ts:9–47 derives navigation from supplied data, model/module-view.ts:20–34 projects facts, and service/program.ts:55–140 projects snapshots without I/O | clean — packages/learn/src/host/library/model.ts:96-143 projects score/threshold and maxima from inputs; client/library/course-paging.ts:10-35 computes page intents without I/O | clean — packages/learn/src/host/practice/model/runner-report.ts:33-40 validates explicit bytes, go-report.ts:23-39 splits text, and container I/O is outside these model transformations. | clean — scripts/pr-check/changelog.ts:16–33,85–110 derives policy results from passed data; scripts/check-changelog.ts:35–53 owns I/O. scripts/stand/layout.ts:135–149 derives paths from explicit root. | clean — .scratch/exercise-mvp/src/server/runner.js:38-43 validates supplied data and 87-102 maps report data without filesystem I/O; resource access remains in runExercise at 104-160. | clean — .scratch/experiments/vectors/chunks.py:3-13 is a pure text transform; .scratch/experiments/mineru/worker.py:62-86 explicitly orchestrates page I/O, and its mode and verdict helpers at :26-28,53-60 receive facts rather than loading product storage. |
| 16 | AU-2 — publishUpdate has seven separate collaborators and values at the call seam; see exact call and reason in the finding. Other derived types require separate export-user tracing before judging them dead. | SH-1, SH-7 — inferred record-scope types carry positional dependencies; separate numeric startup slots and indirectly inferred collaborators make wiring harder to read. | RD-1 — positional type indexing in reading/index.ts:44,65–70 and reading/storage/bind-course-leftovers.ts:16–19 | LC-3 — five positional snapshot dependencies include two different pending-deletion readers; named ReturnType/Parameters uses at packages/learn/src/client/library/list-state.tsx:8-14 and host/library/tools/course-tool-operations.ts:44-49 name interface shapes rather than numeric workflow steps; prior same-code full check at .scratch/dsh-learn-roadmap-08/map.md:139-143 includes the Knip unused-code gate documented in docs/LINTING.md:5; read-only Git diff found no changes between that gate revision and Survey pin in assigned paths or root/package manifests, lockfile and knip.json | PR-2 — packages/learn/src/host/practice/service/runner/profile-controls.ts:30-37 and runner-client.ts:27-34 have six positional arguments that callers must keep in the right order. | TO-7 — scripts/stand/sample-course-command.ts:123–133 has five positional parameters, including three strings; scripts/stand.ts:580–584 passes four and tests/stand/sample-course-command.test.ts:45–55 passes all five. The required roles and ordering have to be recovered from the declaration. | n/a — historical JS/Python research and source snippets do not define project TypeScript workflow interfaces; runner.js:38,87,104 are used by prototype server or tests. | clean — .scratch/experiments/rpc/packages/learn/src/host/types.ts:1-10 names request, value, stream and error detail shapes; experimental helper exports in .scratch/experiments/vectors/qd.mjs:8-9,11,35-40 serve actual consumers such as bench.mjs:2 and move.mjs:2. |
| 17 | clean — packages/learn/src/host/authoring/service/update-course.ts:167-194 names icon, fields, draft and acknowledgement while retaining abort guards; tools/read-course-icon.ts:59-82 keeps each check before the next read. | clean — storage/record-writer.ts:52-67 names validated value, previous row, inventory and preservation decision while keeping cancellation before writes | clean — packages/learn/src/host/reading/service/step.ts:96–113 names each sequential source projection after its cancellation guard; storage/step-snapshot.ts:289–313 keeps full-text reads inside the active callback and classifies typed errors | clean — packages/learn/src/client/library/window.ts:777-813 names request, effective query and selected result before decisions, retaining short-circuit and read cancellation; host/library/service.ts:128-148 validates before snapshot | clean — packages/learn/src/host/practice/service/runner/change-state.ts:50-65 names serialize, parse, prior read, staged write and confirmation in order; check-report.ts:45-66 keeps validation before dispatch and evidence mapping after execution. | clean — eslint.expression-readability.js:42–95 and tests/tooling/lint-config.test.ts:50–149 preserve deferred and await boundaries; scripts/stand/sample-course-command.ts:14–20 names target and checks in order. | clean — .scratch/exercise-mvp/src/client/main.js:131-165 captures revision and language before the asynchronous call and gates result updates without making them eager; probes deliberately contain simplified or invalid examples. | clean — .scratch/experiments/mineru/worker.py:65-85 separates input, page facts, mode and result, and .scratch/experiments/vectors/qwen.mjs:20-31 separates embedding from batch accumulation. Dense one-off expressions elsewhere do not by themselves establish changed evaluation or material harm. |
| 18 | clean — packages/learn/src/host/authoring/service/change-course.ts:29-34 explains why observer failure cannot undo the decision; storage/cleanup-course-deletion.ts:124-132 explains why unreadable authority cannot grant effects. | clean — storage/profile-lock.ts:21 explains sidecar lifetime; stage-course-file.ts:53-59 explains retention when ownership is ambiguous | clean — packages/learn/src/host/reading/storage/step-snapshot.ts:130–131 explains serial work lifetime, storage/capture-owned-course-stage.ts:46–50 explains why the remaining staging name proves interrupted cleanup; comments describe current constraints | clean — packages/learn/src/client/library/window.ts:342-354 explains invalidation ordering; host/library/events/index.ts:86-89 explains abort before generator return; host/library/service/list-agent-courses.ts:97 explicitly separates agent search semantics | clean — packages/learn/src/host/practice/service/runner/docker-check-create.ts:48-52 explains why an empty inventory does not settle a pending create; report-stop.ts:4 explains why drain is preserved; comments record causal constraints. | clean — scripts/stand/model.ts:44–49 explains why parser detail is withheld and scripts/stand/layout.ts:64–72 why archive names depend on content; fixture comments identify deliberate malformed input in client/index.ts:82–83. | clean — .scratch/dsh-learn-roadmap-03/evidence.mjs:72-73 explains why capture is bounded and :214-220 explains cleanup ownership; .scratch/exercise-mvp/src/server/runner.js:122 states why writable input exists. | clean — .scratch/experiments/mineru/worker.py:1-3,73-79 explains restart and blank-page tradeoffs; .scratch/experiments/checks/web-selectors.mjs:42-43 explains the traversal. Experimental history in comments identifies the experiment rather than a misleading product promise. |
| 19 | clean — GLOSSARY.md:159-169 distinguishes course change, confirmation and archive; packages/learn/src/host/authoring/service/decide-course-deletion.ts:219-223 and service/finish-course-deletion.ts:195-215 preserve the decision/archive separation. | clean — GLOSSARY.md:151-161 distinguishes personal course and change; storage/startup-recovery.ts:1-10 uses course change eligibility and recovery steps consistently | clean — packages/learn/src/host/reading/storage/step-snapshot.ts:76–119 distinguishes published history from acting content in the sense of GLOSSARY.md:79–85,159–161; materials/service/source.ts:155–185 keeps the pinned material version and processing result distinct per GLOSSARY.md:27–41 | clean — GLOSSARY.md:15-21,75-89,123-129 distinguishes program, outline, step and progress; packages/learn/src/client/reading/index.ts:13-28 and host/library/model.ts:92-114 retain those distinctions | clean — GLOSSARY.md:99-117 separates practice choice, language profile and qualification from trial runs; packages/learn/src/host/practice/service/runner/profile-controls.ts:58-67 skips trial-run and records qualification controls. | clean — scripts/stand/sample-course-command.ts:29–45 distinguishes confirmed, already-requested, refused and unknown outcomes; glossary GLOSSARY.md:159–165 distinguishes proposed and actual course changes, and fixture uses an explicit sample change. | clean — GLOSSARY.md:95-117 distinguishes attempts, controls and trial runs; .scratch/experiments/exercism/trial.py:1-4 is a historical trial rather than an attempt. Case names describe research observations. | clean — .scratch/experiments/mineru/worker.py:26-28,53-60 distinguishes parse mode from page verdict; .scratch/experiments/vectors/corpus.py:42,65-70 separates fragments from gold question references. These research terms do not redefine product glossary concepts. |
| 20 | AU-3 — packages/learn/src/host/authoring/tools/course-icon-format.ts:36-37,61-69,116-130,280-295 has unnamed PNG, zlib, JPEG and WebP format boundaries; named constants such as JPEG_BASELINE and PNG_DEPTHS are already local, but do not name these remaining comparisons. Independent test values remain in tests/host/authoring/read-course-icon.test.ts:228-275,278-499. | SH-9 — packages/learn/src/shared/change-cursor.ts:1–2,16–19 names the wire cursor lower bound; the producer initializes the opened cursor with its own literal in packages/learn/src/host/library/events/index.ts:47–52,99–111. | RD-3 — HTTP statuses named in packages/learn/src/host/reading/http/course-file-policy.ts:9–14 and course-file.ts:17–21, but MPEG bitrate and ID3 protocol version bounds remain unnamed in course-file-policy.ts:114–129; tests/host/reading/course-file-http.test.ts:282–289 retain independent expected literals | clean — tests/e2e/stand.spec.ts:26-30 names unauthorized HTTP status; tests/host/library/rpc-errors.test.ts:767-775 names service-unavailable status; remaining shard files do not implement general HTTP status policy | clean — packages/learn/src/host/practice/service/runner/status-contract.ts:1,36-44 and change-contract.ts:4,10-16 name wire statuses; integration assertions name status constants, with independent deliberately invalid cases where needed. | n/a — tooling HTTP usage scripts/stand.ts:363–373 observes response.status without classifying a numeric HTTP status; fixture client uses typed gateway error codes, not numeric status policy. | n/a — .scratch/exercise-mvp/src/server/server.js:33-61 has numeric statuses, but .scratch/exercise-mvp/README.md:1-3,24-26 explicitly describes an own-code-only local demonstration, not the product HTTP transport covered by AGENTS.md:100-101; this does not establish production compliance. | n/a — .scratch/experiments/rpc/probe.mjs:63-76,181-192 asserts diagnostic HTTP outcomes for an isolated historical probe; no production HTTP handler or product wire range is implemented in this shard. |
| 21 | n/a — assigned authoring operations do not select a model vendor, protocol, authentication mode, capabilities or billing policy; composed tests merely inject model state. | n/a — no model provider, billing, authentication protocol or model capability selection exists in assigned paths | n/a — Materials and Reading shard has no model-provider protocol, authentication mode, capability or billing classification; agent detail merely forwards provider metadata at packages/learn/src/host/reading/service/read-agent-course.ts:185 | n/a — this shard has no model-provider catalog, protocol capability inference or billing policy; host/library/agent/course-management.ts:63-89 registers course skills only | n/a — docs/INTEGRATIONS.md:3,5-9 governs model/provider integration; this shard implements execution profiles, not model vendors, billing, provider capabilities or inference protocols. | n/a — docs/INTEGRATIONS.md:1–10 limits provider requirements to provider integrations; stand model.ts:10–14 selects a named gateway package for an optional disposable fixture, not model capability inference. | n/a — no model providers, capability metadata, authentication modes or billing selection; profile maps in .scratch/exercise-mvp/src/server/runner.js:10-23 name execution languages and images. | n/a — .scratch/experiments/vectors/qwen.mjs:6-13 chooses a research executable backend from an explicit argument; it is not model/provider metadata, billing, or capability selection as described in docs/INTEGRATIONS.md:1-10. |
| 22 | clean — packages/learn/src/host/authoring/tools/course-question.ts:179-212 uses native question service and tools/course-conversation-facts.ts:60-85 resolves native profile services; tests/integration/course-agent-host.test.ts:267-444 exercises mounted tool registration and withdrawal, not installed product activation. | clean — packages/learn/src/host/index.ts:420-442 registers the optional native authenticated prefix with lifecycle disposal; tests/integration/host-service.test.ts:790-845 covers composed Host lifecycle and docs/ARCHITECTURE.md:140-142 distinguishes native route integration from installed-product activation | clean — packages/learn/src/host/index.ts:420–441 uses the native authenticated prefix registration and disposes it; packages/learn/src/host/reading/http/course-file.ts:197–203 checks owner; tests/integration/reading/native-course-file-http.test.ts:124–192 contains conditional native GET/HEAD integration, not proof of installed activation | clean — packages/learn/src/client/index.ts:21-46 uses native mount and Better Sidebar; host/library/tools/register-course-tools.ts:188-197,224-265 registers native tools and tears down; tests/client/panel.test.tsx:18-72 checks built client composition | clean — packages/learn/src/host/practice/service/runner/local-server.ts:34-60 authenticates the private listener before dispatch; docs/ARCHITECTURE.md:13,35 says these modules do not register DSH routes and distinguish release evidence from profile readiness. | clean — scripts/build.ts:6–10,26–27 and tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts:170–181 use native generator and Remote mount; tests/fixtures/rpc/stand-scenarios.md:60–80 specifies runtime checks but is not evidence they ran. | n/a — .scratch/exercise-mvp/README.md:1-3 explicitly says standalone page is not a Harness plugin; server.js:32-73 is not a claimed native DSH extension. | clean — .scratch/experiments/rpc/packages/learn/src/client/index.ts:17-19,45 mounts and returns native unmount, while host/index.ts:44-46 registers the spike. .scratch/experiments/README.md:85-93 identifies this as throwaway feasibility evidence, not an installed-product extension promise. |
| 23 | clean — packages/learn/src/host/authoring/tools/archive-course-conversation.ts:27-32 excludes native diagnostic prose; tools/course-deletion-reply.ts:130-133 logs a fixed message; tests/integration/course-agent-records.test.ts:274-285 verifies invalid path exclusion from diagnostics. | clean — packages/learn/src/host/storage/native-domain.ts:46-56 restricts diagnostic keys and packages/learn/src/host/storage/private-store.ts:50-65 reports metadata; tests/integration/storage-medium-errors.test.ts:94-140 checks unsafe diagnostics do not expose payload or path | clean — packages/learn/src/host/reading/storage/course-writer.ts:28–33 omits reversible conversation-link keys, materials/service/source.ts:87–107 projects only allowed source facts, and reading/http/course-file.ts:61–101 maps typed public errors rather than raw exceptions | clean — packages/learn/src/host/library/tools/course-tool-error.ts:66-89,135-175 sanitizes path and details; register-course-tools.ts:89-110 logs operation, phase, classified type/code only; tests/host/library/course-tool-visibility.test.ts:610-683 exercises masking | clean — packages/learn/src/host/practice/service/runner/runner-credentials.ts:20-33 writes the token to injected native credentials; private-handoff.ts:16-32,39-64 uses a private pipe; owned-cleanup.ts:44-46 logs only operation and kind. tests/integration/practice/runner-ipc.test.ts:45-67 checks non-echo with fake credentials. | TO-5 — scripts/stand.ts:107–117,404–406,414–420,592–594 can print the owner's archive path in a failure; scripts/stand/model.ts:42–59 avoids quoting credential values, and tests/stand/model.test.ts:57–72 uses fake secrets. Raw subprocess diagnostics are also forwarded, but their contents were not inspected and no further disclosure is asserted. | n/a — .scratch/exercise-mvp/src/server/runner.js:140-142 can propagate process diagnostics, and .scratch/exercise-mvp/src/server/server.js:47-51 logs and returns errors. The documented scope is an own-code-only local demonstration, not a learner-content product service (.scratch/exercise-mvp/README.md:1-3,24-26); no inference about production logging or confidentiality is made. | clean — .scratch/experiments/rpc/probe.mjs:51-56 redacts its launch token and :81-92 logs synthetic RPC results; .scratch/experiments/mineru/run.py:20-26 reports input names and exception text and invent.py:23-29 reports recognized and expected excerpts. These are historical trial diagnostics for own samples and public-domain corpus documented in .scratch/experiments/README.md:3,35-62, not product learner-content logging. They are not evidence that these scripts are suitable for private inputs. |
| 24 | clean — packages/learn/src/host/authoring/tools/course-write-tools.ts:14-18 resolves native services per call; tools/read-course-icon.ts:59-82,121-138 checks workspace scope, stable identity and refuses missing services or remote selection without host-path fallback. | clean — packages/learn/src/host/sidebar-availability.ts:45-55 reads optional inventory per call, packages/learn/src/host/index.ts:424-442 registers the optional web service with lifetime cleanup, and packages/learn/src/host/storage/stream-course-file.ts:130-157 retains direct verified stream descriptors; attachment replay is outside this shard | clean — local file path uses same-opening directory proof and direct descriptor stream in packages/learn/src/host/reading/storage/course-file-access.ts:48–81 and http/course-file.ts:149–189; packages/learn/src/host/index.ts:120–131,424–435 binds per opening and aborts with peer and route lifetime. Image replay and execution-world attachment services are outside this shard | clean — packages/learn/src/client/reading/step-file-link.ts:5-14 validates issued same-course URLs; step-source.tsx:62-92,95-120 separates retained links and HTTP(S) originals; tests/client/step-source-image.test.tsx:712-766 rejects unissued and foreign paths; provider attachment replay is outside shard | n/a — no attachment service, execution-world file mapping, image replay, inference stream or prepared model calls are implemented in these assigned execution-server files; docs/INTEGRATIONS.md:31-35 limits that rule to those integration seams. | n/a — assigned fixture scripts do not implement product attachment or execution-world path mapping, image replay, or prepared model calls; fixture native Remote watch tests only test transport in tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts:54–67. | n/a — no optional Harness attachment or execution-world service or stored-image replay in the standalone demonstration or historical probes. | n/a — .scratch/experiments/mineru/worker.py:62-80 reads explicitly supplied local experiment PDFs and .scratch/experiments/rpc/packages/learn/src/client/index.ts:28-41 uses synthetic spike values; there is no product attachment service, execution-world lookup or image replay in this shard. |
| 25 | AU-4 — [source-level portability evidence](#item-25-source-level-portability-evidence): owned crash child, native forced termination and same-directory hardlink fixture are scoped; file-backed publication requires hard-link support and reports only a generic backend failure when the local volume lacks it. macOS and Windows not run. | clean — packages/learn/src/host/storage/profile-store-lock.ts:20-30 uses native path separators and realpath rather than POSIX string assumptions; tests/integration/host-service.test.ts:1506-1523 substitutes directory changes where Windows cannot move open files; no platform runtime claim is made | clean for the inspected Reading logic, with shared AU-4 prerequisite — [source-level portability evidence](#item-25-source-level-portability-evidence): native paths, same-opening regular-file/descriptor identity, and receipt/alias proof do not depend solely on POSIX mode or no-follow flags. Linux gate only; macOS and Windows not run. | clean — packages/learn/src/client/reading/step-file-link.ts:12-14 uses URL path formatter rather than platform separators; tests/integration/library/course-list-snapshot.test.ts:121-140 and native-rpc.test.ts:247-250 construct temporary paths with node:path; installed runtime evidence is Linux-only | clean — packages/learn/src/host/practice/service/runner/runner-profiles.ts:60-68 explicitly admits only the supported native Linux/amd64 profile; socket-address.ts:21-45 separately chooses a Windows pipe. This is an explicit availability restriction, not a claim that profiles run on all platforms. | TO-1 — scripts/stand.ts:125–149,483–503 trusts recorded PID outside Linux and signals or kills its process tree; tests/stand/serve.test.ts:16–17 explicitly skips Windows launcher coverage. | n/a — .scratch/exercise-mvp/README.md:5-7 and .scratch/experiments/README.md:18-20 explicitly scope these historical experiments to Linux; plugin portability is not demonstrated or disproved. | clean — .scratch/experiments/README.md:5,64-66 explicitly confines vector scripts to Linux copies; .scratch/experiments/vectors/qwen.mjs:8-9,19 and .scratch/experiments/rpc/probe.mjs:27-28 are historical OS-specific measurement code, not the cross-platform plugin or its developer scripts. |
| 26 | clean — packages/learn/src/host/authoring/service/finish-course-deletion.ts:38-55 and service/course-publication-port.ts:23-29 accept typed collaborators, not raw database handles; storage/bind-authored-publication.ts:22-65 binds the existing writer and fence. Common store resource opening is outside this shard. | clean — profile-store-lock.ts:38-68 acquires and unwinds lock; private-store.ts:46-75 drains queue and closes domain before gate releases; store-readiness.ts:75-87 rechecks dispatch | clean — packages/learn/src/host/reading/service/last-place.ts:14–26 exposes typed ports, storage/course-writer.ts:35–41 uses common fencing, and packages/learn/src/host/storage/course-write-queue.ts:52–55 aborts and drains owned reads/writes before release | clean — packages/learn/src/host/library/service.ts:36-37,108-111 consumes typed snapshot ports; client/library/window.ts:213-229,735-744 removes visibility listener and cancels reads; tests/host/library/library-changes.test.ts:57-85 checks abort, return and dispose | clean — packages/learn/src/host/practice/service/runner/listener-lifecycle.ts:12-27 disposes socket after close and on bind failure; container-run.ts:29-65 retains admission until confirmed inactivity. Course-store lock/readiness is outside this separate runner shard. | clean — within tooling, packages/learn/cordis.patch.yml:1–22 wires the isolated lock and SQLite adapter, tests/tooling/package.test.ts:460–506 exercises mounting and reverse disposal, and scripts/stand/sample-course-ipc.ts:69–94 closes its listener and sockets on abort. Product store lifecycle and release order belong to its own shard. | n/a — .scratch/exercise-mvp/src/server/runner.js:104-160 owns temporary prototype jobs, not common product storage readiness or typed repository lifecycle. It attempts cleanup and discards a cleanup error at :157; .scratch/exercise-mvp/README.md:24-28 is a historical demonstration description, not proof of confirmed cleanup or product behavior. | n/a — .scratch/experiments/storage/two-writers-probe.mjs:8-17 intentionally observes concurrent external backends and closes them; .scratch/experiments/vectors/qd.mjs:10-33 owns a trial child. Neither implements common product store readiness, profile locking or typed workflow ports. |
| 27 | clean — packages/learn/src/host/authoring/storage/course-agent-records.ts:36-58,141-230 validates ownership and strict records; storage/course-deletion-inventory.ts:390-419 fences generation and storage/recover-course-changes.ts:26-60 preserves unreadable rows before deletion. | clean — packages/learn/src/host/storage/record-envelope.ts:38-50,53-92 requires explicit compatible-version translation and preserves unreadable/newer classifications; packages/learn/src/host/storage/generation-fence.ts:19-51 blocks unknown generation and ownership, and packages/learn/src/host/storage/store-state.ts:66-88 recovers prior deletions before promotion | clean — packages/learn/src/host/reading/storage/step-content-record.ts:24–56 strictly validates keyed records, storage/course-writer.ts:35–41 installs common fence, and packages/learn/src/host/storage/generation-fence.ts:19–51 refuses mutation or cleanup when generation/ownership is unknown; tests/integration/course-files-downgrade.test.ts:144–200 asserts preserved records | clean — packages/learn/src/host/library/storage/course-record.ts:42-74 strictly validates records and proof; diagnostic-record.ts:79-100 validates without coercion; tests/integration/library/diagnostic-projection.test.ts:224-295,330-375 preserves unreadable rows; common generation fence reviewed at tests lines 398-429 | clean — packages/learn/src/host/practice/service/runner/change-state-codec.ts:20-33 rejects invalid, mismatched and unsupported states; change-state.ts:50-65 refuses replacing any prior state except missing or loaded; tests/host/practice/runner-change-state.test.ts:97-168 verifies preservation. Course-store generation fence is separate from this private runner file. | clean — tests/tooling/storage-generation.test.ts:61–110 checks inventory and append-only generation/shape digests; this is a tooling gate, not evidence that every product record reader preserves unreadable data. | n/a — no product durable records, record generation, schema fence or migration; experiment report JSON files are research captures (experiments/README.md:18-33). | n/a — .scratch/experiments/storage/envelope-probe.mjs:19-32 deliberately supplies malformed and newer experimental records to observe a dependency; it does not implement the product record reader or generation fence. |
| 28 | clean — packages/learn/src/host/authoring/service/publish-course-content.ts:43-77 admits and commits inside queue and announces after release; service/finish-course-deletion.ts:181-227 reproves cleanup; tests/integration/course-publication-outcomes.test.ts:366-410 asserts unknown and late-ACK cases. | clean — packages/learn/src/host/storage/course-write-queue.ts:30-49 gates dispatch and packages/learn/src/host/storage/record-writer.ts:52-67 confirms native writes; tests/integration/host-service.test.ts:506-568 checks acknowledgement precedes notification and same-course reentry; docs/adr/0001-course-storage-and-recovery.md:7-11 defines remaining publication order | clean — packages/learn/src/host/index.ts:371–385 enters queue before checking deletion and calling replace; packages/learn/src/host/reading/storage/last-place-write.ts:52–65 waits for acknowledged write and preserves unknown exceptions; bind-course-leftovers.ts:26–62 rechecks proof inside queue | clean — packages/learn/src/host/library/storage/authored-course-draft.ts:8-14,51-61 accepts admission in same scope and delegates writer; docs/adr/0001-course-storage-and-recovery.md:5-13 specifies queue, deciding record and post-scope notifications; full publication owner outside shard | clean — packages/learn/src/host/practice/service/runner/change-coordinator.ts:35-64 admits one runner change and retains same-ID outcomes; change-observation.ts:56-68 publishes removal only after confirmed save. Course-specific queue and events do not own these runner-profile changes. | clean — scripts/stand/sample-course-command.ts:29–45 reports unknown as unconfirmed and never retries; tests/stand/sample-course-startup.test.ts:276–295 asserts unknown publication not retried. Product course queue implementation belongs to its shard. | n/a — no course write queue, deciding record, durable acknowledgement or product invalidation exists in this shard; prototype busy admission server.js:40-52 is a separate demonstration. | n/a — .scratch/experiments/rpc/packages/learn/src/host/index.ts:20-32 writes a spike key, not a durable course deciding record; .scratch/experiments/vectors/behave.mjs:20-28 intentionally exercises crash recovery rather than implementing a product queue. |
| 29 | clean — packages/learn/src/host/library/tools/course-requests.ts:55-95,206-240 validates the tool request before dispatch; register-course-tools.ts:113-131,231-245 invokes that boundary before operations.update. packages/learn/src/host/authoring/service/update-course.ts:210-218 checks active-only null language after reading state, and tests/host/authoring/update-course.test.ts:118-156 verifies no write on invalid language or icon. This is the agent-tool request, not the distinct Gateway Forms decoder. | clean — packages/learn/src/host/input-limits.ts:18-35 checks the post-native decoded request; packages/learn/src/host/index.ts:443-459 checks step and source addresses before readiness; packages/learn/src/host/types.ts:6-48 declares transport requests separately from record envelopes | clean — packages/learn/src/host/reading/service/step.ts:61–94,160–165 validates identity and version before the read; storage/step-content-record.ts:24–56 independently validates strict persisted record shape. Gateway surplus-field behavior is outside this shard | clean — packages/learn/src/host/library/service.ts:128-141 validates typed paging and query before snapshot, tests/host/library/list-courses.test.ts:96-129 asserts no read; host/library/tools/course-requests.ts:206-240 separately validates tool DTOs, not the native Gateway form | clean — packages/learn/src/host/practice/service/runner/request-body.ts:15-25,36-51 validates private IPC input before invoking handlers in local-server.ts:44-56; change-state-codec.ts:20-33 separately validates stored data. Native Gateway surplus-field behavior is not this private IPC protocol. | clean — tests/tooling/input-limits.test.ts:25–73 verifies invalid field paths and inclusive UTF-8 byte limit with immutable request; actual transport decoding is outside shard and cannot be inferred from this test. | n/a — no Gateway Forms DTOs or persisted schemas; standalone server.js:21-29,42-48 parses JSON then validates prototype request before execution. | n/a — .scratch/experiments/rpc/packages/learn/src/host/types.ts:1-4 defines demonstration requests and host/index.ts:20-32 handles a spike row. Product Gateway Forms and persisted course schemas are not implemented here. |
| 30 | clean — packages/learn/src/host/authoring/storage/course-inventory.ts:79-97 captures one course-change entry snapshot, applies course and committed-number scope, sorts newest first and classifies as consumed; user-facing paginated listing belongs to library, not this shard. | n/a — packages/learn/src/shared/course-page.ts:1 holds only the page size constant; filtering, snapshot selection, stable order and page construction are feature-owned and absent from this shard | clean — local agent course page packages/learn/src/host/reading/service/read-agent-course.ts:100–130 ranks a single captured snapshot, tie-breaks by identity and slices before metadata lookup; packages/learn/src/host/reading/storage/agent-course-snapshot.ts:180–218 captures authority and links synchronously | clean — packages/learn/src/host/library/service.ts:57-101,128-158 applies allowed filters, deterministic order and canonical page to one snapshot; tests/host/library/list-courses.test.ts:43-94,166-185,207-275 checks contracts; agent list has distinct policy at service/list-agent-courses.ts:93-123 | n/a — the assigned runner supports status and addressed changes, not a paginated or filtered course list; docs/ARCHITECTURE.md:114-128 places the canonical course list in library. | n/a — scripts/roadmap/coverage.ts:229–245 checks authored roadmap ownership rather than serving a course list; product snapshot and pagination are owned outside tooling. | n/a — no product paginated lists, filters or repository snapshots; prototype serves one exercise and displays returned test entries (main.js:103-128). | n/a — .scratch/experiments/rpc/packages/learn/src/host/index.ts:20-40 exposes spike record and stream operations, not a product list; .scratch/experiments/vectors/bench.mjs:18-30 filters synthetic benchmark points rather than serving a canonical page. |
| 31 | clean — packages/learn/src/host/authoring/model/course-operation-failure.ts:3-22 carries typed outcomes; tools/read-course-icon.ts:44-56 maps native codes to fixed reasons; storage/course-conversation-links.ts:103-115 distinguishes unknown writes without parsing error text. | SH-10 — packages/learn/src/host/storage/store-write-errors.ts:26–49 maps native codes and preserves unknown-write control flow but discards the original cause. packages/learn/src/host/rpc.ts:78–117,160–191 and packages/learn/src/host/input-limits.ts:23–35 translate public outcomes separately. | clean — packages/learn/src/host/reading/storage/course-file-access.ts:144–152 permits only typed read failures; http/course-file.ts:61–101 translates them once and 222–225 keeps request cancellation distinct; unexpected exceptions remain exceptional | clean — packages/learn/src/host/library/tools/course-tool-error.ts:68-89,198-230 bounds and maps typed errors, register-course-tools.ts:80-110 translates at tool seam; client/library/api.ts:37-52,83-103 maps codes without interpreting diagnostic text | PR-1 — install-profile.ts maps native pull failures by English diagnostic text; see finding for exact evidence and qualification. | TO-2 — scripts/stand/model.ts:68–76 reports every write failure as an existing credentials file, despite preserving the cause. | n/a — .scratch/exercise-mvp/src/server/server.js:47-51 and src/server/runner.js:152-157 implement the standalone demonstration error handling; they are not the product typed workflow-to-transport translation seam (docs/ARCHITECTURE.md:64,154-156). The discarded cleanup error at runner.js:157 is not evidence that cleanup succeeded. | clean — .scratch/experiments/rpc/packages/learn/src/host/index.ts:28-32 throws a typed missing-record error with declared details in host/types.ts:6-9; MinerU worker.py:75-85 records experimental per-page failures and does not claim product transport error semantics. |
| 32 | n/a — no assigned authoring source or test defines a React panel component, hook or client state owner. | n/a — assigned paths contain no panel components or React hooks | n/a — this shard contains Host Reading and Materials, authored stand fixture and tests, no client components or hooks | clean — packages/learn/src/client/library/use-course-list.ts:11-31 subscribes shared state; library/window.ts:777-813 owns request transitions; panel.tsx:302-379 renders and forwards intents, with local DOM focus and scroll handling at 117-175 | n/a — no React component or hook occurs in the assigned Host runner and its tests; docs/ARCHITECTURE.md:21-24 owns panel rendering separately. | n/a — no product React component is owned here; playwright.config.ts:8–25 and scripts/stand-browser.ts:9–47 only configure and select browser tests. | n/a — .scratch/exercise-mvp/src/client/main.js:26-166 is plain DOM in a standalone demo, not a product React panel; README.md:1-3. | n/a — .scratch/experiments/rpc/packages/learn/src/client/panel.tsx:32-46 invokes a demonstration callback and renders its result; .scratch/experiments/README.md:85-93 identifies it as throwaway spike, not a product workflow component. |
| 33 | n/a — assigned authoring paths contain no panel elements, native visual components, theme tokens or client bundle. | n/a — assigned paths contain no panel components, style tokens or client loader | n/a — this shard contains no client components, UI tokens, loaders or client runtime bundling | clean — packages/learn/src/client/library/about-page.tsx:1,37-61 and reading/step-source.tsx:1,245-265 use native controls, tokens appear in library/about-styles.ts:15-21 and reading/lesson-styles.ts:1-7; tests/client/native-primitives.ts:15-44 loads native primitive bundle; physical pixel sizes remain design-specific | n/a — assigned paths contain no client components, styles, design tokens or host runtime bundles; docs/ARCHITECTURE.md:21-24 assigns them to Client. | n/a — this shard owns build and package gates, not product panel elements; scripts/package-check/archive.ts:119–147 checks host module inlining and client registration rather than verifying design tokens. | n/a — prototype CSS style.css:1-89 is an independent demonstrator and index.html:1-33 is not the native Harness panel, per .scratch/exercise-mvp/README.md:1-3. | n/a — .scratch/experiments/rpc/packages/learn/src/client/panel.tsx:5-24,39-46 contains trial inline styles and a button; .scratch/experiments/README.md:3,85-93 establishes it is not a product panel or shared design system. |
| 34 | clean — packages/learn/src/host/authoring/service/preview-course-deletion.ts:62-78,153-165 and tools/course-question.ts:69-97 use Russian learner-facing deletion disclosures; model/course-operation-failure.ts:15-22 and storage/recover-course-changes.ts:15-20 keep developer diagnostics separate. Panel locale dictionaries are outside this shard. | clean — packages/learn/src/host/rpc.ts:36-43,169-191 uses English diagnostic messages; packages/learn/src/client/library/api.ts:37-52,76-103 and packages/learn/src/client/reading/api.ts:35-59,114-153 discard Remote diagnostics rather than render them; Russian learner-facing details remain at packages/learn/src/host/rpc.ts:46-50 | clean — local learner-facing server responses in packages/learn/src/host/reading/http/course-file.ts:64–99 and materials/model/source-availability.ts:30–34,77–78 are Russian; technical diagnostics in storage/last-place-write.ts:44–50 are English. Client dictionaries assessed in client shard | clean — packages/learn/src/client/locale.ts:12-38 merges English and typed Russian fragments; library/about-content-copy.ts:3-78 and reading/lesson-copy.ts:9-140 provide paired keys, tests/client/lesson-frame.test.tsx:373-395 asserts language switch; native fallback behavior beyond stand-in not separately inferred | clean — packages/learn/src/host/practice/service/runner/status-contract.ts:36-44 and runner-client.ts:13-24 use fixed English technical IPC diagnostics, not learner-facing panel strings; learner-visible localization remains outside this shard. | n/a — tests/tooling/package.test.ts:558–566 checks bilingual plugin metadata, not learner-facing panel localization; no product locale dictionaries are owned by this shard. | n/a — prototype hardcodes Russian display text in index.html:11-29 and main.js:38-45,103-128, but README.md:1-3 states it is not the DSH product panel; no product locale keys supplied here. | n/a — .scratch/experiments/rpc/packages/learn/src/client/locale.ts:4-18 pairs English and Russian demonstration strings; its fixed button label at panel.tsx:43-45 belongs to a throwaway RPC spike, not a learner-facing product interface. |
| 35 | n/a — no assigned path implements or changes a panel; tests/integration/course-agent-host.test.ts:267-444 tests composed host tools, not running-panel light, dark or focus evidence. | n/a — shard has no panel; no running-panel behavior can be inferred from its tests | n/a — rendered panel states are owned by the client shard; this shard contains only Host implementations, authored fixture and Host/integration tests. Running-panel proof belongs to panel matrix, not inferred from these tests | LC-2 — pinned merged historical product receipts explicitly leave disabled pager/Retry and live loading/error geometry unobserved; no UI malfunction or new Survey runtime pass is claimed | n/a — assigned paths are exclusively Host practice runner and its tests, with no shipped panel; docs/ARCHITECTURE.md:13,21-24 separates them from Client. .scratch/dsh-learn-roadmap-08/map.md:117-129 records installed presentation evidence and its explicit pending/error and native contrast limitations; it does not establish those missing states as passing. | n/a — this shard configures and invokes panel observers (playwright.config.ts:8–25; scripts/stand-browser.ts:9–47), not panel states. Pinned .scratch/dsh-learn-roadmap-05/map.md:99–104 and 06/map.md:40–45 record installed ready states and explicitly unobserved variants; 07/map.md:118–125 records ready and missing loading/error geometry; 08/map.md:117–129,139–144 records a failed whole-pane axe gate and accepted narrower scope, not a pass. Product panel owner assesses remaining live states. No panel or browser was run here. | n/a — .scratch/exercise-mvp/README.md:1-3 identifies a standalone HTML demonstration, not the shipped running panel. Its stylesheet :55-61,82-89 declares states but is not runtime evidence; this shard cannot establish actual product-panel status. | n/a — The deployed product panel is outside this research shard. .scratch/experiments/rpc/probe.mjs:127-172 invokes a historical spike with stubbed UI services, not the running product panel; it proves none of the required light, dark, focus, disabled or error states. The product panel owner must assess its own existing running evidence. |
| 36 | clean — tests/host/authoring/confirmed-publication.test.ts:44-103 exercises owned acknowledgement behavior with substitutes; tests/integration/course-agent-records.test.ts:86-183 crosses native storage for owned record contracts. No tests were run in this Survey. | SH-3 | clean — tests/host/reading/step-snapshot.test.ts:107–121,296–395 and tests/integration/reading/source-records.test.ts:101–126,196–221 use temporary stores to test our repositories, as expressly required by AGENTS.md storage testing; tests/integration/reading/native-course-file-http.test.ts:124–192 contains the real native HTTP adapter path and :194–273 substitutes the byte adapter for faults, not a second native HTTP fault experiment | clean — tests/client/lesson-frame.test.tsx:159-184 names owned module behavior and tests/host/library/list-courses.test.ts:96-129 checks validation before repository access; tests/integration/library/native-rpc.test.ts:217-221,247-297 defines conditional native adapter path; prior results are historical, no test run in Survey | clean — tests/host/practice/docker-check-streams.test.ts:37-67 substitutes Docker at the adapter and checks our lifecycle mapping; tests/integration/practice/runner-ipc.test.ts:26-43 exercises the native listener. Opt-in native Docker tests in runner-native-product.test.ts:338-500 were read but not run. | TO-3 — tests/tooling/rpc-generator.test.ts:195–200 tests dependency artifact writer argument handling directly; rest includes project build path at 67–119 and mutation diagnostics at 171–193. | clean — .scratch/exercise-mvp/tests/runner.test.js:5-22 covers the prototype input validator and report parser; .scratch/exercise-mvp/tests/integration.js:4-20 exercises its own runner with historical real-language cases. These archived demonstrations are not current production adapter tests; the vendor or stand was not run and no present product test compliance is inferred. | clean — .scratch/experiments/README.md:3-6,9-16 identifies these as retained research provenance, not tests newly added to the product. .scratch/experiments/rpc/probe.mjs:81-124,181-202 exercises owned request construction and result handling; .scratch/experiments/checks/formula-check.mjs:50-61,80-120 checks the owned proposed comparison. Storage and vector experiments observe tools, but retaining their historical evidence does not authorize new dependency tests under AGENTS.md:68-76. |
| 37 | clean — tests/host/authoring/course-question.test.ts:41-69 asserts independent displayed labels and outcomes; tests/host/authoring/grouped-authored-publication.test.ts:167-214 checks observable record and write order rather than source text. | SH-4 | clean — tests/host/reading/program.test.ts:120–149 checks validation and cancellation through service seam; tests/host/reading/course-file-http.test.ts:93–112 asserts independent range bytes and headers, with call counts supporting dispatch order rather than replacing outcome assertions | clean — tests/client/library/about-content.test.tsx:89-117,243-297 asserts visible independently specified results; tests/host/library/course-tool-requests.test.ts:31-70,254-260 checks wire issues and validated dispatch; tests/host/library/library-changes.test.ts:16-55 checks ordered interface events | clean — tests/host/practice/check-run.test.ts:105-147 checks independently specified create wire values and tests/integration/practice/runner-change-replies.test.ts:159-223 checks observable reply decoding; call counts in lifecycle tests supplement ordering and no-dispatch assertions. | clean — tests/tooling/package-check.test.ts:58–89 passes synthetic archive to the public checker and asserts independent diagnostics; tests/stand/sample-course-command.test.ts:29–43 asserts command results and no delivery when unowned. Some source and bundle inspection in packaging/lint tests is the actual owned output contract. | clean — .scratch/exercise-mvp/tests/runner.test.js:5-22 exercises exported prototype functions and uses independent literal outcomes, while integration.js:10-18 checks returned statuses; archived malformed fixtures are inputs, not executable tests to refactor. | clean — .scratch/experiments/checks/formula-check.mjs:80-120 checks observable equivalence with independent outcome literals; .scratch/experiments/vectors/data/questions.json:1-215 retains gold IDs independently read by quality.py:3-8; OCR score.py:4-18 uses the complete separately recorded truth dataset. |
| 38 | clean — AGENTS.md:68-75 requires one real path per adapter and substitutes for further cases. tests/integration/course-agent-update.test.ts:155-160,169-221 uses an anchored native filesystem for the normal adapter path; tests/host/authoring/read-course-icon.test.ts:96-116,125-225 substitutes the adapter for refusals and races. tests/integration/course-deletion-decision.test.ts:168-221 exercises storage admission while tests/host/authoring/decide-course-deletion.test.ts:72-99 exercises service preview recheck: similar stale symptoms cross different seams, not established duplicate rules. | SH-3 | clean — tests/host/materials/source.test.ts:37–58 uses typed workflow fakes; tests/host/reading/step-snapshot.test.ts:107–121,296–395 tests repository behavior with a temporary store; tests/integration/reading/native-course-file-http.test.ts:124–192 covers normal native HTTP composition while :194–273 substitutes the opener for late/fault cases. The native integration is conditional, and no execution is claimed | clean — tests/host/library/list-courses.test.ts:43-94 uses typed snapshot substitute; tests/integration/library/course-list-snapshot.test.ts:121-142 uses temporary native store; tests/integration/library/native-rpc.test.ts:217-221,247-297 provides one composed native path, conditional on installed matching release; no executions in Survey | clean — tests/host/practice/runner-change-state.test.ts:62-71 uses a temporary private store; tests/integration/practice/runner-changes.test.ts:26-43 uses native IPC with a substitute workflow and fake credential; Docker substitutions occur at the driver/command seam. | clean — tests/stand/sample-course-command.test.ts:20–26,93–164 substitutes service for edge cases and exercises one real local IPC handoff; tests/tooling/package.test.ts:380–516 composes native storage in temporary home. Credentials in tests/stand/model.test.ts:21–38 are explicitly synthetic. | n/a — no production typed service ports, product storage adapter, credentials, HTTP substitutes or composed plugin tests in this shard; prototype unit and integration cases are separate (runner.test.js:5-22; integration.js:4-20). | n/a — .scratch/experiments/rpc/probe.mjs:127-172 is an exploratory artifact-plus-stubs RPC trial, and .scratch/experiments/storage/envelope-probe.mjs:10-29 observes a storage dependency. They are not product service, storage or composed-adapter regression suites; .scratch/experiments/README.md:3-6 describes transfer into tests before use. |
| 39 | clean — README.md:64-70 describes current tool registration, separate confirmation and archive; docs/ARCHITECTURE.md:102,166-176 describes authored readback, publication and deletion recovery; docs/INTEGRATIONS.md:31-35 requires per-request file services. packages/learn/src/host/index.ts:225-287 and authoring/tools/read-course-icon.ts:59-82,121-138 implement those documented seams. Broader documentation remains owned by its shard. | SH-2 | RD-2 — README.md:3,66 conflicts about opening lesson content; docs/ARCHITECTURE.md:140,148 and packages/learn/src/host/reading/service/step.ts:154–172 describe and implement step reads | RD-2 and TO-4 — docs/ARCHITECTURE.md:112–128,144–150 accurately describes list/About/program/step/source owners, but README.md:66 contradicts current lesson navigation and README.md:72 retains a pre-verification description contradicted by .scratch/dsh-learn-roadmap-05/map.md:99–103. The observation at README.md:66 is shared, not a second issue. | clean — docs/ARCHITECTURE.md:26-62 matches packages/learn/src/host/practice/service/runner/check-report.ts:42-66 and profile-state.ts:37-55 on runner ownership and qualification; README.md:62-70 describes the current exposed interface without claiming the internal runner is available as a product feature. | TO-4, TO-6 — pinned README.md:66,72,164 is stale against current behavior and evidence; docs/agents/task-runs.md:69–80 calls its Linux check CI-equivalent but its commit loop does not reject an empty range as .github/workflows/check.yml:93–102 does. package.json:12–27 and README.md:14–30 align on the core checks and command order. | clean — .scratch/exercise-mvp/README.md:1-3,24-28 labels the demo and limits its claims; .scratch/experiments/README.md:1-7,18-33 distinguishes own research scripts and inputs from saved reports and vendor runners. docs/ARCHITECTURE.md:7-35 describes the separate production owner, not these experiments. | clean — .scratch/experiments/README.md:3,35-62,85-93 identifies scripts, fixtures and historical spike, whereas docs/ARCHITECTURE.md:100-110 describes current product RPC separately and explicitly limits the build-only probe claim. |
| 40 | clean — tests/integration/course-agent-update.test.ts:155-160 and tests/integration/course-conversation-link.test.ts:50-55 explicitly skip their native-adapter integration when DSH_INSTALL_DIR is absent; each has substitute coverage in tests/host/authoring/read-course-icon.test.ts:125-225 and link-course-conversation.test.ts:222-240. .scratch/dsh-learn-roadmap-08/map.md:141-143 records 3 skipped and successful gates at the same unchanged authoring source/tests; no suppression is inferred or a fresh run claimed. | clean — tests/integration/host-service.test.ts:1674-1682 uses the sole shard suppression as an intentional negative type assertion and checks runtime refusal; commit 1b55060 introduced the profile-proof regression, not a silenced test; docs/LINTING.md:42,62,67,71 retains narrow exceptions and coverage floors | clean — whole assigned sources and fixtures were read and searched for eslint-disable, prettier-ignore, ts-ignore and skipped-test declarations; none found. tests/integration/reading/native-course-file-http.test.ts:124–128 explicitly skips only when matching native installation is absent, which is an availability limitation, not evidence a finding was silenced | clean — tests/client/axe.ts:8-11 explicitly limits jsdom contrast, not stand axe; tests/e2e/library-appearance.ts:240-263,448-456 restores hidden transparent overlays and requires no violations or incomplete items; tests/integration/library/native-rpc.test.ts:217-221 skips only when matching native installation unavailable | clean — docs/LINTING.md:40-48,62-71 preserves narrow exclusions and floors; tests/integration/practice/runner-native-product.test.ts:338-339,442-443 gates opt-in native cases rather than suppressing failures. .scratch/dsh-learn-roadmap-08/map.md:141-144 records the same-code checks without lowered gates. No new Survey checks ran. | clean — eslint.config.js:90–103,219–222 excludes generated/private data and entropy-heavy rule definitions explicitly; scripts/stand.ts:112–113, scripts/stand/serve.ts:39–40 explain Windows shell exceptions. No evidence that a specific finding was silenced instead of fixed. | clean — .scratch/exercise-mvp/tests/runner.test.js:5-22 contains active assertions without a skipped case; deliberately invalid historical sources such as go/syntax-error/probe.go:1-5 are experiment inputs, not suppressed test failures. | clean — .scratch/experiments/README.md:3 says probes are not part of repository checks; .scratch/experiments/mineru/checks.py:6 suppresses warnings for a research script, not a lint exclusion, test skip or lowered repository floor. No new gate change is present in the owned paths. |
| 41 | clean — .scratch/dsh-learn-roadmap/issues/77-expression-readability.md:31-36,55-60,96-100 records the resolved source-readability rule and its AST gate; commit 318da76 removes a hard file-length lint gate rather than forcing splits, consistent with docs/ARCHITECTURE.md:154-158. AU-1 and AU-2 have no demonstrated earlier recurrence in this targeted evidence; no new rule is justified from an assumed recurrence. | SH-8 — first milestone Survey, but .scratch/dsh-learn-roadmap-05/map.md:94–95 records the same duplicated error identity as a residual finding. Keep that recurrence with its cause; docs/LINTING.md:62–73 describes the existing safeguards, not proof this rule is guarded. | n/a — docs/agents/refactoring.md:3–10 and :28 identify this as first milestone Survey, so no earlier milestone Survey exists to establish repeat findings; no separate evidence of the same local finding recurring three times was supplied | n/a — first milestone Survey: no earlier milestone Survey record exists to establish recurrent findings or a rule that forces worse code; docs/agents/refactoring.md:3-5,28 | clean — docs/ARCHITECTURE.md:154-158 records the replacement of the hard file-size gate by a guide; docs/agents/refactoring.md:3-10 establishes milestone 1 as the first milestone refactoring. .scratch/dsh-learn-roadmap/issues/77-expression-readability.md records the implemented readability rule; no prior milestone recurrence in this shard is established. | clean — this is the first milestone Survey (docs/agents/refactoring.md:3–5,28), so a finding recurring across earlier milestone refactorings cannot yet be established. docs/LINTING.md:60–73 documents maintained checks, scoped exceptions and no hard file-length limit; tests/tooling/lint-config.test.ts:594–597 guards that decision. Commit 318da76c585b17b692606ac67ba74afdfd284bd5 records removal of the counterproductive hard cap. | n/a — .scratch/dsh-learn-roadmap/issues/71-refactor-milestone-1.md:21-32 identifies this as the first refactoring, while :61-65 requires a guard for recurrence. No earlier milestone refactoring recurrence exists to establish for this historical shard; docs/LINTING.md:64-70 describes current guards and historical exclusions without proving a specific repeated finding. | clean — At the source pin, Git history for milestone checklist records 71–76 contains no prior record; recurrence across prior milestone refactorings is therefore not established. AGENTS.md:107-114 and docs/agents/refactoring.md:20-26 already require rule review and independent coverage review. No repeated finding or rule forcing worse code is demonstrated in this historical shard; this does not establish a project-wide history conclusion. |
| 42 | clean — no new pattern proposed: packages/learn/src/host/authoring/tools/course-deletion-reply.ts:123-185 correlates native step, token and reply; service/finish-course-deletion.ts:181-213 reproves a deferred cleanup. Deleting the reply seam or direct cleanup loses proof before destructive effects; native publication plus existing queue and startup recovery already provide the relevant seams. Keeping them avoids a new facade and its ordering cost; tests/host/authoring/finish-course-deletion.test.ts:130-140,249-259 and tests/integration/course-agent-host.test.ts:397-430 cover continuation and recovery, while end-to-end live reply correlation remains separately owned. AU-1 admits simpler direct reuse of the existing contract, not a new pattern. | clean — packages/learn/src/host/storage/course-write-queue.ts:30-56 has actual per-course admission and drain lifecycle while packages/learn/src/host/storage/profile-lock.ts:20-32 owns the separate profile-wide native lock; unchanged direct composition earns its seam without introducing an additional pattern; cross-owner candidates are assessed separately | CX-R1 — direct reuse of the existing reason mapping is sufficient if dependency direction and priority stay intact. Retain separate read and acknowledged write ports in packages/learn/src/host/reading/service/last-place.ts:14–37; direct calls would expose ordering. tests/host/reading/last-place-service.test.ts:19–64 covers its outcomes and acknowledgement. Neither candidate justifies a new pattern. | LC-1 — no pattern proposed: compare unchanged vs direct/shared reuse with existing rule differences and named interface regressions; details in finding record | clean — no new pattern proposed: retain existing Docker adapter seam in packages/learn/src/host/practice/service/runner/docker-engine.ts:11-39, composed in remove-profile.ts:17-27 and substituted in tests/host/practice/check-run.test.ts:43-52; direct Docker calls would spread lifecycle knowledge while a new wrapper adds cost without demonstrated gain. No refactor or new tests proposed. | clean — scripts/stand/sample-course-command.ts:7–20,29–45 injects an existing seam with typed fake tests at tests/stand/sample-course-command.test.ts:20–43 and a real fixture handoff at 93–164; retaining this seam is simpler than a new Adapter or Strategy since actual I/O and lifetime vary. No new pattern proposed; cross-owner candidates remain for cross-area reader. | clean — no pattern proposed: unchanged independent historical case snapshots preserve distinct conditions (probe.py:193-212); direct consolidation would erase case-specific evidence while a new abstraction adds indirection. Native DSH and course mechanisms do not own these archived probes (experiments/README.md:1-6; docs/ARCHITECTURE.md:66-90). No refactor or additional observable test proposed. | clean — No new pattern proposed. Existing shared trial lifecycle in .scratch/experiments/vectors/qd.mjs:8-33 serves bench.mjs:2,9 and move.mjs:2,6-8; retaining it keeps process cleanup local. Duplicating direct process management would spread lifecycle knowledge; a native DSH or product shared mechanism would change the archived experiment and add coupling without demonstrated gain. No refactor proposed, so no preservation test is claimed. |

## Cross-area comparisons

### Item 6

Cross-owner rule comparison at 29105af4e7c268448ce39c1e206c4249fdfd4e6d, checklist blob b17976925f90dd4f0385834415537a9920c49172. The comparisons are supplemental to
cross-area.tsv and primary witness rows, not coverage attestation. LC-1 confirmed, with a precise scope: library/storage/course-list.ts:95-109,117-155 (panel
list/addressed and Reading program/step) and library/storage/current-course-program.ts:41-61,64-104 (agent list AND addressed Reading agent view via
reading/storage/agent-course-snapshot.ts:44-57) independently enforce membership, composition plan-version bound and lesson/step uniqueness; the threshold arithmetic
itself is already shared in library/model.ts:122-144 and authoring/storage/plan-version-record.ts:46-50. Panel exits on the first failure (plan, threshold, then
pointers); the agent prioritizes newer plan/composition over earlier damage, including known composition addresses when a plan is damaged. Distinct policy, same
underlying invariants. Separately, panel vs agent selection is intentional variation, not DRY failure: panel active-only, page order/default and ё folding
(library/service.ts:20-23,57-95,128-158; shared/course-search.ts); agent draft visibility, activity/title ordering, limit 20 and case-only matching
(library/service/list-agent-courses.ts:8-18,51-66,88-123); shared projection/metrics already used (library/model.ts:96-114,146-178; reading/service/program.ts:115-138).
Authoring changes admit inside scope and notify only after confirmation and scope release (authoring/service/change-course.ts:24-56). Practice runner-profile admission is
not a course rule (practice/service/runner/change-coordinator.ts:20-46); tooling tests its own transport boundary (tests/tooling/input-limits.test.ts:25-68);
execution/research probes remain historical (.scratch/experiments/README.md:1-16; .scratch/experiments/exercism/probe.py:1-6,193-215). Here and below bare feature paths
are under packages/learn/src/host/ unless prefixed shared/ or client/. CX-1 is the separate confirmed scalar overlap (rows 7–9/42).

### Item 7

Canonical ownership observed: panel page size is shared by Host list and Client paging (shared/course-page.ts:1; library/service.ts:128-139;
client/library/course-paging.ts:3-12); panel bounds 1–50 are not agent bounds 1–100/default 20 (library/service.ts:20-22,39-54;
library/tools/course-requests.ts:9-21,39-45; library/service/list-agent-courses.ts:8,96-109; contracts/reading.md:117). Host application UTF-8 request ceiling and its
typed path (shared/input-limits.ts:1-2,22-33; input-limits.ts:18-35) are not practice workspace/report/output/time/inode limits
(practice/service/runner/runner-profiles.ts:6-10,21-53; check-input.ts:45-62), mount replay retention (library/events/index.ts:13,47-68,99-119), or StoredText placement
(reading/storage/stored-text.ts:39-50; ADR 0001:3). Tooling keeps independent expected values (tests/tooling/input-limits.test.ts:51-68); old MVP runner and vector
benchmark numbers are independent probe settings (.scratch/exercise-mvp/src/server/runner.js:25-43; .scratch/experiments/vectors/bench.mjs:4-7,29-30). Issued file link,
Client validation, native route registration use the same path owner (shared/course-file-address.ts:1-9; reading/model/file-link.ts:6,106;
client/reading/step-file-link.ts:3,14; index.ts:429), with separate admission. CX-1 confirmed for lowercase UUID; AU-1 duplicates contract assembly, not the native table
version/key/parser values themselves; CX-R1 below is a separate reason-mapping repeat. Lead's I7 corroboration: shared/change-cursor.ts:1-2,16-19 and
library/events/index.ts:35-40,47-52,63-67,105-111 denote the same initial cursor zero; the first emitted invalidation increments it (not zero), and fresh baseline after
existing events uses the current counter. Directly using the existing scalar for initialization is the narrow alternative to unchanged duplicated zero; preserve literal
opened-zero, first-event-one and resumed cursor assertions (tests/host/library/library-changes.test.ts:19-35,105-110,178-181). The same invalid-input wire identity
bridges typed RPC, HTTP, shared Host DTO and Client retry classification (rpc.ts:36-37,78-83,217-220; types.ts:344; reading/http/course-file.ts:203-206;
client/watch-changes.ts:58-69). Directly using one browser-safe identity is distinct from merging messages/details or revalidating transport; preserve bad-path handling
and independent code/reason literals (tests/host/library/rpc-errors.test.ts:371-400; tests/client/library/watch-changes.test.tsx). These lead-owned wire sites remain
SH-8, including input-limits.ts:34-35 and library/tools/course-requests.ts:223-232 emission and library/tools/register-course-tools.ts:80-86,124-137 recognition before
native conversion. Follow-up type comparison (distinct from CX-R1 runtime mapping): shared/course-read-errors.ts:10-15 derives RecordReadReason from the two canonical
literals, but these five unions still spell both literals. Keep each envelope and extend only that shared subset: host types.ts:350-353 and
library/tools/course-tool-error.ts:43-48 both add missing/altered/unreadable/erased (tool also has optional requiredVersion); rpc.ts:60-65 and storage/store-error.ts:4-13
add missing/altered/unreadable (the latter via CourseFileFailureReason); reading/service/read-agent-course.ts:46-51 adds only unreadable. Widening Reading or Store to the
full public error union would admit outcomes not declared by those interfaces. Direct type derivation is viable internally; preserve generated dsh-learn/types, type
resolution and packed declarations before changing the public surface (docs/ARCHITECTURE.md:94; packages/learn/package.json:12-29,33-44); no generated rewrite proposed.
Practice's distinct private IPC owns STATUS path/200 in practice/service/runner/status-contract.ts:1,36-44 and CHANGE path/200/202 and derived error code/status pairs in
change-contract.ts:4-29. runner-client.ts:13-19,35-41 consumes these; local-server.ts:34-56 uses the status contract, auth/admission, then parsed change dispatch,
request-body.ts:6-9,36-51 consumes CHANGE.path and wait bounds, change-routes.ts:1-25 emits acknowledged/fresh status, and change-reply.ts:5-25 validates it. The
product-owned stop/query suffixes (/stop and waitMs) still agree by parallel spelling in runner-client.ts:37-39 and request-body.ts:6-9,47-50; do not merge returned
status identities with Learn Remote codes or combine request construction with server shape/admission. Scope: these exact first-party identity and union paths, not a
census of unrelated literals.

### Item 8

Architecture map coverage (docs/ARCHITECTURE.md:70-90), by listed line: 72 private-store.ts:37-75 acquires lock dependencies, owns readiness after recovery and drains
queue/open store on disposal (storage/profile-store-lock.ts; storage/store-readiness.ts); 73 storage/course-write-queue.ts:14-55 gates authoring publication
(authoring/service/publish-course-content.ts:39-77) and Reading replacement (index.ts:361-385); 74–75 storage/record-reader.ts:26-44,58-65 plus
storage/record-writer.ts:19-25,34-67 classify/guard authoring and Reading records (authoring/storage/course-inventory.ts:67-97;
reading/storage/last-place-write.ts:18-65); storage/generation-fence.ts:19-51 distinguishes mutation from cleanup and writer sets aside before replacement; 76 shared
stage/read/verify/remove chain is used by reading/storage/stored-text.ts:37-63, materials/storage/source-snapshot.ts:7 and reading/storage/course-deletion-files.ts:32-33;
77 storage/stream-course-file.ts:15-35,67-118,130-156 supplies one verified descriptor via index.ts:123 to reading/http/course-file.ts:149-188, which applies current
use/download policy; 78 storage/startup-recovery.ts:34-65 and storage/private-store.ts:58-75 order feature recovery before readiness and cleanup after; SH-5
(index.ts:312-322,361-385) is three distinct product decisions in composition, not a bypass or a mandate to apply one boolean to all three; 79–80
authoring/service/publish-course-content.ts:39-77 and index.ts:349-359 publish after the queued write, via library/events/index.ts:47-68,99-119 to
client/watch-changes.ts:151-225; replay is mount-lived, not durable recovery; 81–84 input-limits.ts:18-35/shared/input-limits.ts, shared/record-id.ts,
shared/course-search.ts, and shared/course-read-errors.ts are live; CX-1 and CX-R1 are specific missed reuse, not substitute shape/transport policies; 85
reading/storage/course-read-facts.ts:24-84 is used by Reading program/step/file (program-snapshot.ts:35-42,90; step-snapshot.ts:70-74; course-file-access.ts:56,103), with
caller-specific ordering; 86 materials/service/source.ts:221 and client/reading/api.ts:98 use shared/source-reference.ts:13-24 for proof vs reply acceptance; 87
shared/course-file-address.ts is the path owner (row 7); 88 shared/change-cursor.ts:1-19 supplies semantics for distinct Host/Client shape checks; 89
client/reading/safe-markdown.tsx:18-49 is reused by About and Step (about-content.tsx:5,72; step-material.tsx:19,134); 90 runner-client.ts:13-54 owns private execution
IPC calls, but tracked imports located at pin are integration tests, not the online Host or Client entries; the runner-side server is separately composed and its
journal/change ownership (restore-runner-state.ts:8-60) does not reuse the course queue. Tooling and the two historical probe shards do not owe adoption of these product
mechanisms. Follow-up on actual deciding writes and cleanup: index.ts:215-251,266-282 supplies the same queue and guarded writer to Agent delete/update/link;
authoring/storage/course-conversation-links.ts:96-115 takes profile order then course order. authoring/storage/course-update.ts:98-129,142-156 stages managed icon bytes;
reading/storage/course-file-repository.ts:47-63 confirms metadata with the guarded writer; staging proof retires only on the deciding course acknowledgement. Both
deletion bases re-prove the shown scope, caller and consequences under the course queue (authoring/service/decide-course-deletion.ts:241-283). Storage retakes evidence
and checks equal scope and unused answer (authoring/storage/course-deletion-decision.ts:59-65,104-113,292-315); its inventory reads the selected generation, validates
table/ownership evidence and captures exact rows/files (authoring/storage/course-deletion-inventory.ts:386-432,442-460). Ordinary approval first persists the answer with
writer.write, then rechecks and acknowledges deleting courses authority with the same writer (course-deletion-decision.ts:208-240,318-343). Damaged approval alone
validates a vacant confirmation slot and calls common putConfirmed for that slot without rewriting the damaged courses record (292-315); decline writes nothing there and
unknown acknowledgement fences the opening (346-356; authoring/storage/course-deletion-status.ts:12-39). This is a proved exception to writer.write, not to the queue,
generation proof or acknowledgement. After scope release only a confirmed decision emits course-removed then library (authoring/tools/course-deletion-tool.ts:49-60;
index.ts:245-251; library/events/index.ts:54-57); live cleanup waits for reply proof and re-enters the queue, and startup step 1 uses the same proof without redoing
archives (authoring/service/finish-course-deletion.ts:119-138,169-226; index.ts:263-265,312-322). Authoring cleanup checks exact deciding bytes and inventory subset at
each stage, fences live selected generation and row evidence, preserves unknown until reopen and removes authority last
(authoring/storage/cleanup-course-deletion.ts:46-108,119-144,161-225,253-311). Locked predecessor recovery uses its exact generation and explicitly requires completed
retirement before promotion (authoring/storage/pre-material-deletions.ts:29-57), not a general generation bypass. Reading startup leftovers independently honor
current-opening eligibility, run under the course queue and recheck current stamp, classified owners, exact metadata, known table references and provenance/receipt before
removal (reading/storage/bind-course-leftovers.ts:20-68; storage/course-file-references.ts:32-61; reading/storage/remove-course-leftover.ts:32-60;
reading/storage/resume-course-file-cleanup.ts:25-39,48-67). These two compared cleanup paths use different evidence (approved exact deletion scope versus verified
unreferenced leftover); neither was found to escape its fence. This conclusion covers those first-party paths, not separately scoped Practice state, stand fixtures or all
callers.

### Item 9

Small helper comparisons: CX-1 is one lowercase UUID invariant (shared/record-id.ts:1-3; storage/record-formats.ts:5-8; library/service.ts:117-120;
library/tools/course-requests.ts:28-30,47-50,82-95), but tool emits invalid_format intentionally because generic custom issue maps to not-integer except missingPatch
(course-requests.ts:161-178); reusing the schema unchanged would change the diagnostic. AU-1 is the identical course-change contract tuple
(authoring/storage/course-inventory.ts:14-19,67-76,85-97; authoring/storage/course-rename-records.ts:6-11,19-32; authoring/storage/commit-authored-course.ts:21,47-48);
incoming records still classify and guarded writes still confirm. LC-1 is shared invariants with distinct execution order (row 6). CX-R1 is exact duplicate record-to-wire
reason mapping; do not merge caller policy: panel read facts treat draft as absent, hide free-form cleanup behind cleanupFailed, and use recipient facts at their own read
order (reading/storage/course-read-facts.ts:33-84; program-snapshot.ts:35-55); agent addressed view returns draft metadata and retains typed lastFailure
(reading/storage/agent-course-snapshot.ts:180-218). SH-6 confirmed only as duplicate callback promise-close binding (storage/read-course-file.ts:2-3,11-12,67-71;
storage/stage-course-file.ts:1-2,10,52-66). Read propagates close failure through its typed file mapping, while staging retains descriptor during ownership cleanup and
suppresses close failure; stream close is an idempotent retirement/abort policy (storage/stream-course-file.ts:15-43,88-118), not the same helper. Whole/exact reader
verifies size and re-verifies ownership, full read checks checksum (read-course-file.ts:43-65); live stream is demand-driven with exact ranges and separate current-use
admission, not a buffered full read (stream-course-file.ts:44-66,76-113,130-156; reading/http/course-file.ts:120-188). Existing Client/Host search and cursor semantics
already shared (row 8). Tooling assertions and historical probes are no reason to share production helper code.

### Item 10

Pinned project uses native Typert @Remote and stream (rpc.ts:160-172,195-214,245-253; client/watch-changes.ts:151-175), native authenticated route (index.ts:420-441),
native tool dispatch/error/JSON pipeline (library/tools/register-course-tools.ts:89-145), native storage domain (storage/native-domain.ts:22-44,64-72) and native UI
Markdown (client/reading/safe-markdown.tsx:33-49). The project-specific layers then own semantics: application byte limit/typed issues after RPC shape, strict tool
request DTO/paths distinct from native Gateway surplus-field behavior (AGENTS.md Storage and operation mechanisms; library/tools/course-requests.ts:39-53,185-229),
owner/current material/download policy after route auth, post-confirmation course order/fence, Client epoch/resume/cursor rules, and course Markdown media/link
restrictions. Native write acknowledgement is not cross-record publication per docs/ARCHITECTURE.md:160-164 and storage/store-write-errors.ts:34-52; using ordinary native
writes alone would drop unknown-outcome and recovery obligations. Practice builds over Node socket request/body handling (practice/service/runner/client-exchange.ts:1-27)
and owns bounded IPC/check evidence, not a second Typert path. Tooling scripts/stand/model.ts:1-5,36-58,68-76 describes a separate stand utility and its input, not a
product alternative or permission to exercise it. Old .scratch/exercise-mvp/src/server/runner.js:104-110 and
.scratch/experiments/rpc/packages/learn/src/host/index.ts:1-17 remain historical probe code. Targeted own-code alternative comparison: Authoring's native
filesystem/workspace delegates resolve/contain/stat/bounded read and rechecks target/version (authoring/tools/read-course-icon.ts:59-82,100-111,121-135);
course-icon-format.ts:348-358 checks the whole bounded supported container without pixel decode. Reading HTTP's prefix classification and presentation
(reading/http/course-file-policy.ts:138-147,202-214) is after selection and cannot replace full icon validation; tests/host/authoring/read-course-icon.test.ts:228-275
asserts supported complete bytes independent of suffix. Task 03 .scratch/dsh-learn-roadmap-03/evidence.mjs:1-20,52-70,161-188 is bounded historical evidence over fixed
flat UTF-8 fixtures (8 KiB/file, packed buffer, UID/GID 65534, fixed trial input appended, archive length split before in-container TAR extraction).
Practice/service/runner/check-input.ts:7-20,22-43,45-67 accepts bounded decoded product bytes, canonical base64, safe nested paths without conflicting entries, aggregate
bytes and inodes including root, and a required solution path; emits a lazy regular-file TAR sequence (zero UID/GID) into the same admitted run
(practice/service/runner/check-report.ts:42-65). Both build USTAR blocks with Buffer and use existing stream/child mechanisms; product delegates cancellation-aware
pumping via pipeline at practice/service/runner/docker-check-streams.ts:53-68. The probe archive function alone would lose product validation, path coverage and
streaming; the product input function is not a drop-in for the probe's different header ownership, fixed framing and evidence lifetime. Only block-header mechanics are
similar; preserve actual output bytes and rejected-input-before-driver cases (tests/host/practice/check-run.test.ts:384-445), no new shared archive abstraction selected.
Stand sample is separate tooling: scripts/stand/sample-course-command.ts:14-44,59-65,86-112,123-145,153-173 owns the exact launch argument pair and argv/run ownership,
refuses caller overrides and non-owned targets, and interprets only fixed confirmed/rejected results without an automatic retry.
scripts/stand/sample-course-ipc.ts:4-15,22-55,64-94 uses Node net for transport; project code owns the private run socket, bounded UTF-8-decoded frame (32 JS code units,
not an asserted byte cap), timeout, end/error/close handling and fixture lifetime abort/disposal including existing sockets. Practice HTTP request/reply or product RPC
would not supply this disposable-run admission/framing, and native socket transport is already reused. Existing
tests/stand/sample-course-command.test.ts:29-91,93-95,145-157 assert exact args, one request, alternate-target refusal, unconfirmed result, and disposal through the
fixture seam. The first-party alternatives listed above are dispositioned; no SDK or dependency capability census, no vendor/OS/stand/runtime testing.

### Item 11

Demonstrated responsibilities, without adding interfaces: storage/course-write-queue.ts:14-55 centralizes keyed serialization/retirement (otherwise flows would each
implement it); authoring/service/publish-course-content.ts:15-77 owns admission, deciding publication and post-confirmation dispatch; reading/service/last-place.ts:13-36
and storage/last-place-write.ts:18-65 separate typed last-place workflow from guarded persistence and unknown acknowledgement;
client/library/window.ts:174-228,237-261,735-743 owns shared request/visibility/cancellation for independent views; practice/service/runner/change-coordinator.ts:20-46
and restore-runner-state.ts:8-60 own runner-process changes/restart, not profile course mutation. SH-7 and RD-1 intersect specifically at numbered startup participants
(storage/startup-recovery.ts:4-20,34-65; index.ts:296,312-322; reading/storage/bind-course-leftovers.ts:14-20): a direct naming change to existing roles has possible
readability leverage but must retain delete → pre-ready steps → capture → post-ready cleanup and refusal/abort semantics. SH-1 is separate classified record inventory
shape (storage/record-reader.ts:58-65 → generation-fence.ts:11-24 → record-writer.ts:7,34-41,52; reading/storage/course-writer.ts:8-10,35-40). Leftovers reads that
inventory (bind-course-leftovers.ts:27-34), but same caller does not make startup sequencing and table-classification one abstraction. Authoring
publication-inventory.ts:17-29,36-55 explicitly exposes numbered/preserved classification inside the broader fence scope, not startup phase identity. No generic
recovery/reading umbrella or policy object follows from these examples. Tooling/probe adapters have different roles and are not demonstrated product variation.

### Item 42

Alternatives and preservation, no selection. CX-1 (library/tools/course-requests.ts:28-30,161-178,206-229): unchanged retains tailored diagnostic with two UUID
predicates; direct reuse of shared/record-id.ts:1-3 with explicit tool-side issue mapping can consolidate hex-case policy, but blindly passing custom issues changes
format to not-integer and may change generated schema; native shape is not the lowercase product rule. Preserve tool schema, literal issue paths/reasons and suppressed
dispatch (tests/host/library/course-tool-requests.test.ts:147-162,211-216 and valid requests below), plus independent valid/invalid stored IDs; no wrapper pattern. LC-1
(library/storage/course-list.ts:95-155 vs current-course-program.ts:41-104): unchanged avoids read-order regressions but retains parallel invariant logic; direct common
invariant helpers retain separate order at modest data-shaping cost; directly substituting the existing agent reader in panel would change first-failure semantics; native
does not own program invariants; no Strategy/Template Method established. Existing tests/integration/agent-course-snapshot.test.ts:184-305 explicitly preserves agent
list/detail newer-over-damage and panel damaged vs agent newer for mixed threshold/pointer issues; tests/integration/library/course-list-snapshot.test.ts:471-533 covers
panel duplicate IDs and newer records. Separate list selection intentionally stays separate from these invariants
(tests/host/library/list-agent-courses.test.ts:73-138,150-161 vs tests/host/library/list-courses.test.ts:43-93,166-185,207-252); the existing shared projection already
removes common arithmetic. AU-1: unchanged has duplicate same contract tuple, direct reuse of one existing owning contract reduces change coordination while keeping
classification and guarded write seams; native table metadata supplies the version, not feature parser/ownership (authoring/storage/course-inventory.ts:14-19,67-97;
course-rename-records.ts:6-11,19-32); preserve literal record and `course_changes`→`courses`→confirmed order across reopen at
tests/integration/course-metadata-publication.test.ts:120-149. SH-5: unchanged leaves policy in composition; direct move to existing decision participants can give policy
locality, but keep three behaviors distinct (skip recovery for any pending, suppress authored readback only for damaged pending, cancel last-place write for any pending,
queue lifetime unchanged; index.ts:312-322,361-385). Explicit native wiring and existing course-deletion-status.ts:12-40 are reusable; no generic gate pattern or early
transport substitution. Existing composed witnesses tests/host/library/course-agent-wiring.test.ts:622-654,1004-1058 cover damaged readback/cancel, uncertainty and
recovery/leftover exclusion; ordinary vs damaged readback contrast and queue timing are proposed cases where existing assertions do not show them. SH-7/RD-1 vs SH-1:
unchanged carries positional cognitive cost; direct naming of already demonstrated startup roles and separately classified snapshot data is less coupling than a common
abstraction; existing native acknowledgement cannot replace ordered feature steps (docs/ARCHITECTURE.md:160-164). Preserve tests/integration/startup-recovery.test.ts:8-66
and course-publication-outcomes.test.ts:366-409 (order/readiness, generation block, cancellation, unknown write, late acknowledged abort). SH-6: leaving two one-line
bindings avoids a new module; direct shared binding saves one local declaration but must not alter staging cleanup suppression, buffered read error mapping or stream
retirement (read-course-file.ts:53-71; stage-course-file.ts:37-65; stream-course-file.ts:15-43,88-118); FileHandle native primitive is already used by stream, but
switching descriptor kinds elsewhere is more than helper reuse. Preserve staged ownership and exact buffered reads
(tests/integration/host-service.test.ts:1425-1436,1729-1756) and stream exact range, disconnect and idempotent retirement
(tests/integration/course-file-stream.test.ts:35-91); a targeted close-failure case would be needed if changing error disposition itself. CX-R1 compares direct paths in
its own row. Cursor/code owner options are in row 7. Existing post-confirmation event stream already supplies Observer-like fan-out without durable delivery
(library/events/index.ts:47-68,99-119; client/watch-changes.ts:151-225; ADR 0001:7-15). Direct calls lose independent clients/resume; native stream transports but doesn't
turn confirmation into replay policy. Course write and runner recovery are separate (ADR 0001:5-15, ADR 0003:1-7; runner/restore-runner-state.ts:21-60); sharing them adds
cross-lifecycle coupling with no established common interface. No new pattern, ticket, runtime test, or implementation selected.

## Findings

| ID | Severity | Items | Pinned locations | Harm | Decision or preservation evidence |
| --- | --- | --- | --- | --- | --- |
| AU-1 | major | 5,7,9 | packages/learn/src/host/authoring/storage/course-inventory.ts:14-19,67-76,85-97, packages/learn/src/host/authoring/storage/course-rename-records.ts:6-11,19-32 | Read classification and writing each define the same version/parser/owner contract independently; changing ownership or parsing can update only one and make records readable on one path but not writable on the other. The next contract change requires editing both definitions. | Directly reuse one existing contract instead of adding a pattern; preserve record format, classified reads and guarded writes. Candidate evidence: tests/host/authoring/course-change-record.test.ts:36-114 and tests/integration/course-metadata-publication.test.ts:120-149. |
| CX-1 | major | 6,8,9,42 | packages/learn/src/shared/record-id.ts:1-3; packages/learn/src/host/storage/record-formats.ts:5-8; packages/learn/src/host/library/service.ts:117-120; packages/learn/src/host/library/tools/course-requests.ts:28-30,47-50,82-95,161-178; tests/host/library/course-tool-requests.test.ts:147-162,211-215 | Canonical lowercase UUID rule is separately defined for tool requests although the shared scalar governs persisted records and library service; future changes to that rule must be synchronized, risking divergence. Existing tool path and format-reason mapping are separate observable contract and must stay intact. | Compare unchanged (zero immediate risk, continued duplicated policy), direct local adjustment (still two owners), existing shared scalar (one rule, lower change coordination, but verify issue mapping and generated tool schema), and native DSH shape checking (not evidence of this product-specific lowercase rule); no added pattern or interface is justified. Preserve independent tests for invalid uppercase, malformed and absent IDs across read/write/discard, issue path/reason, dispatch suppression, valid forwarding, schema and persisted-record acceptance; existing tests above cover uppercase and format, and missing ID, but proposed additional cases may be needed. No ticket selected. |
| EP-2 | major | 7 | .scratch/exercise-mvp/src/client/index.html:23-24, .scratch/exercise-mvp/src/client/main.js:8-24,70-74,140-144, .scratch/exercise-mvp/src/server/runner.js:10-23,38-42,104-106,119-120 | The demo selector values and client map keys must match the server allowlist, and displayed filenames must match the server solution filenames. Adding or renaming a supported language or file requires coordinated edits; a mismatch causes a rejected submission or misleading displayed filename. Major describes a multi-place change in this historical demo, not an existing product defect. | Record for independent review and owner disposition; no ticket selected. The prototype is explicitly non-production (.scratch/exercise-mvp/README.md:1-3,24-26). |
| LC-1 | major | 6,9,42 | packages/learn/src/host/library/storage/course-list.ts:95-109,117-155; packages/learn/src/host/library/storage/current-course-program.ts:29-33,41-105; packages/learn/src/host/library/model.ts:122–144; tests/integration/library/course-list-snapshot.test.ts:471-533; tests/integration/agent-course-snapshot.test.ts:184–305; tests/host/library/list-agent-courses.test.ts:73-123 | Panel and Agent snapshot paths independently check plan membership, plan-version bounds and repeated lesson/step IDs. Both use the same threshold calculation but evaluate it at different points. The Agent scan intentionally gives newer-record diagnostics precedence, while the panel path exits early; treating the paths as identical would change preservation semantics. | No pattern selected: unchanged retains parallel maintenance; direct shared invariant checks could reduce it only if both error precedence contracts are preserved. Existing tests already cover duplicate IDs, newer rows and mixed damaged/newer precedence in the two snapshots. No ticket selected. |
| RP-2 | major | 9 | .scratch/experiments/mineru/deskew.py:4-12, .scratch/experiments/mineru/deskew_known.py:5-10 | The confidence probe repeats image preprocessing and the coarse-angle scoring scan, then calls the actual tilt function separately. A later algorithm change must update both copies or the reported confidence and edge status can describe a different scan from the angle being reported. This concerns maintenance of historical research, not a demonstrated product defect. | Record for review; no ticket selected. |
| SH-3 | major | 36,38 | AGENTS.md:68-75, tests/integration/storage-medium-errors.test.ts:29-59,61-114, tests/integration/storage-record-writes.test.ts:109-169, tests/integration/storage-last-place.test.ts:515-565 | Several failure variants manipulate real SQLite media, native database settings or the native unit rather than substituting the adapter after its normal integration path; changes in native internals require maintaining multiple unrelated fault fixtures, contrary to the one real-path policy. | Assess those cases against their owning adapter and use the existing substitute seam where it exercises our failure handling; preserve the normal real integration path and observable error and reopen assertions; no ticket selection. |
| SH-4 | major | 37 | tests/integration/storage-generation.test.ts:17-23,25-40, packages/learn/src/host/storage/generation-history.ts:3,88-99 | The expected persisted generation is derived from the production history, whose last generation comes from the production constant; an unintended change to that constant changes both expected and written values so this assertion cannot catch the changed stored wire value. | Keep an independent expected persisted generation literal alongside the generation-history checks; no ticket selection. |
| SH-5 | major | 1,2 | packages/learn/src/host/index.ts:312-322,361-385; docs/ARCHITECTURE.md:11-16,166-174; tests/integration/host-service.test.ts:790-839; tests/host/library/course-agent-wiring.test.ts:808-831 | Composition filters recovery candidates by pending deletion and separately decides damaged-course readback and cancellation of last-place writes. A change to pending-deletion policy must account for these three distinct decisions outside the feature owner, risking inconsistent recovery and writes. | Keep request validation at the transport/admission seam distinct from these course rules. Consider direct relocation to the existing responsible feature owners, not a new pattern or public interface. Preserve the existing composed Host startup and list tests; add observable Host-seam cases for ordinary versus damaged pending deletion, skipped recovery, authored readback and last-place cancellation, including their ordering and outcomes. No ticket selection. |
| SH-8 | major | 7,41 | packages/learn/src/host/rpc.ts:36–37,78–83,217–220; packages/learn/src/host/types.ts:342–345; packages/learn/src/host/input-limits.ts:34–35; packages/learn/src/host/reading/http/course-file.ts:203–206; packages/learn/src/host/library/tools/course-requests.ts:223–229; packages/learn/src/host/library/tools/register-course-tools.ts:80–86; packages/learn/src/client/watch-changes.ts:58–68; docs/contracts/conventions.md:102,211,268,679; .scratch/dsh-learn-roadmap-05/map.md:94–95 | The same Learn invalid-input identity appears independently in RPC results, its type declaration, application input-limit emission, HTTP, Agent tool emission/translation and the Client stream receiver. A contract change must update those uses together; drift can change client recovery. Different messages and transports do not make different Learn codes; the native Gateway shape error is separate. The duplication was already recorded in Task 05. | Compare unchanged/direct use of an existing shared-code owner; no new pattern. Keep message, field-path and wire literals independent in tests/host/library/rpc-errors.test.ts:77–102, tests/host/reading/course-file-http.test.ts:1166–1171, tests/client/library/watch-changes.test.tsx:222–233, tests/tooling/input-limits.test.ts:25–68 and tests/host/library/course-tool-requests.test.ts:22–28,147–162. Record the recurrence for a future guard; no ticket selected. |
| TO-1 | major | 25 | scripts/stand.ts:125–149,483–503; tests/stand/serve.test.ts:16–17 | Outside Linux standPids returns no verified ownership; stopRecorded trusts any live recorded PID and signals or terminates its process tree. If PID is reused or state stale, an unrelated process may be stopped; the cross-platform safety rule is not met. | Record for Survey; do not select a ticket. Linux verifies environment membership but macOS and Windows do not. |
| TO-6 | major | 39 | docs/agents/task-runs.md:69–80; .github/workflows/check.yml:93–102 | The documented CI-off equivalent iterates a commit range without requiring a nonempty result; when the range is empty the loop succeeds without linting any commit, whereas the CI job explicitly fails that case. An operator can report the local replacement checks as passing where the documented CI gate would fail. | Record for Survey; no ticket selected. The runbook's shell block and board query were not executed. |
| AU-2 | minor | 16 | packages/learn/src/host/authoring/service/update-course.ts:167-175,210-218 | publishUpdate takes seven separate values and collaborators, making its call and responsibilities harder to scan than a cohesive request/context. No demonstrated runtime fault. | Consider only a direct local readability change; no new public interface or pattern proposed. |
| AU-3 | minor | 20 | packages/learn/src/host/authoring/tools/course-icon-format.ts:36-37,61-69,116-130,280-295; tests/host/authoring/read-course-icon.test.ts:228-275,278-499 | Unnamed PNG palette and zlib, JPEG restart and precision, and WebP frame protocol numeric bounds obscure their format meaning when admission changes; this is a readability and maintenance issue, not evidence that current classification is wrong. | Record only; no ticket selected. If changed, name production protocol bounds locally, retaining independent numeric test cases and existing outcomes. |
| AU-4 | minor | 25 | `packages/learn/src/host/reading/storage/stored-text.ts:37–63`; `packages/learn/src/host/storage/owned-course-path.ts:39–51`; `packages/learn/src/host/storage/stage-course-file.ts:47–66`; `tests/integration/course-deletion-inventory.test.ts:730–738`; [Windows file-system feature comparison](https://learn.microsoft.com/en-us/windows/win32/fileio/filesystem-functionality-comparison) | File-backed publication depends on a hard link. On a local volume without that capability, such as exFAT or FAT32, this path cannot publish the file and reports only `backend-error`; the operator cannot distinguish the unmet prerequisite. This is a conditional capability and diagnostic limitation, not failure on Windows generally or a claim that those volume formats are part of the supported installation matrix. The deciding record is not confirmed through this failed staging route. | Record the prerequisite and preserve no-overwrite publication, ownership verification and refusal on failure; no ticket or fallback algorithm selected. macOS and Windows not run. |
| CX-R1 | minor | 7,8,9,42 | packages/learn/src/host/reading/storage/agent-course-snapshot.ts:36-54,187-195; packages/learn/src/host/rpc.ts:185-191; packages/learn/src/host/storage/record-read-errors.ts:1-7; packages/learn/src/shared/course-read-errors.ts:10-15; tests/integration/agent-course-snapshot.test.ts:170-181,184-231,234-302; tests/host/library/rpc-errors.test.ts:270-279 | Addressed agent snapshot and panel RPC independently map exactly the same two storage problems to wire reasons already owned by recordReadReason, so future wire reason changes require several production edits. Local content-unavailable result/error shapes and precedence of classified records are distinct and not duplicated by this helper. | Compare unchanged (zero change, duplicated mapping), direct replacement with existing helper where dependency direction permits (fewer locations, exact reason assertions; compare a pure shared mapping if required by imports), and native conversion (does not own these Learn-specific reasons). No additional wrapper or pattern supported. Preserve literal damaged/newer reasons for deciding course and dependency, entity/id, RPC code/message and mixed precedence through the existing snapshot and RPC assertions; no ticket selected. |
| EP-1 | minor | 13 | .scratch/experiments/exercism/sql_types.py:12-14,37-43 | The import spec is assigned but never consumed; another mechanism loads the needed functions. The unused setup makes the historical research script harder to read, without an established effect on results or production. | Record only; no ticket selected. Preserve the historical record and its output. |
| LC-2 | minor | 35 | .scratch/dsh-learn-roadmap-05/map.md:99-104; .scratch/dsh-learn-roadmap-06/map.md:40-45; .scratch/dsh-learn-roadmap-07/map.md:118-124; .scratch/dsh-learn-roadmap-08/map.md:117-129; docs/agents/refactoring-checklist.md:68-73 | Existing installed product evidence covers ready themes and focus but explicitly leaves disabled pagination and Retry and live loading/error geometry unseen; this is a verification-evidence gap against item 35, not proof of broken UI. The older evidence is not an exact-Survey-pin runtime check; Task 08 records an actual failed whole-pane axe/contrast result attributable to native controls, not a pass. | Record the missing states and historical scope without running a stand in Survey or asserting misbehavior; no ticket selected. |
| LC-3 | minor | 16 | packages/learn/src/host/library/storage/course-list.ts:362-380; tests/integration/library/course-list-snapshot.test.ts:614-629; docs/agents/refactoring-checklist.md:37-40 | bindCourseSnapshots has five positional inputs, including two distinct pending-deletion readers in fourth and fifth positions. A reader must track their order and the optional fourth argument to understand the addressed-read collaborator, exceeding the checklist four-parameter readability boundary. No runtime defect is established. | Record the readability issue only; no interface design or ticket selected. Existing snapshot and addressed-read assertions in tests/integration/library/course-list-snapshot.test.ts:614-642 exercise the distinct pending cases. |
| PR-1 | minor | 31 | packages/learn/src/host/practice/service/runner/install-profile.ts:17-21,28-45; tests/integration/practice/runner-install-profile.test.ts:41-69; docs/ARCHITECTURE.md:154-156; docs/contracts/exercises.md:2978-2994 | The adapter decides typed pull failure reasons from specific English diagnostic strings, contrary to the documented rule against interpreting error text. Tests demonstrate that unrecognized and conflicting diagnostics intentionally receive the safe generic reason; no actual changed CLI diagnostic or current incorrect classification has been established. The concrete cost is coupling the classification and its fixtures to diagnostic wording. | Record for independent review; no ticket selection and no proposed interface. Preserve the existing conservative generic fallback and non-echoing diagnostics. |
| PR-2 | minor | 16 | packages/learn/src/host/practice/service/runner/profile-controls.ts:30-37,48-55; packages/learn/src/host/practice/service/runner/profile-state.ts:48-53; packages/learn/src/host/practice/service/runner-client.ts:27-34,49-54 | Six positional arguments obscure which identifier, signal, callback or optional wait belongs in each position; callers must follow declarations to read the workflow. This is a local readability cost rather than a demonstrated runtime defect. | Record for independent review; no ticket selection and no proposed interface. |
| RD-1 | minor | 16 | packages/learn/src/host/reading/index.ts:44,65–70; packages/learn/src/host/reading/storage/bind-course-leftovers.ts:16–19 | Positional Parameters/ReturnType indexing makes the interfaces depend on another signature and startup slot order; maintainers must trace positions to understand dependencies, increasing change risk. | Record only; no ticket selected. Named local collaborator types can improve readability if justified by callers; preserve existing wiring and behavior. |
| RD-2 | minor | 39 | README.md:3,66; docs/ARCHITECTURE.md:140,148; packages/learn/src/host/reading/service/step.ts:154–172 | The current Host-interface description says navigation does not open lesson content, contradicting the same README and implemented step reading. This misleads users and maintainers about the supported reading flow. | Record only; no ticket selected; distinguish present implementation from historical stand verification when correcting the description. |
| RD-3 | minor | 20 | packages/learn/src/host/reading/http/course-file-policy.ts:114–129; tests/host/reading/course-file-http.test.ts:282–289 | Unnamed MPEG bitrate and ID3 protocol-version boundaries obscure which reserved or supported values are intended; a reader changing format admission must infer the meaning from numeric comparisons. This is a readability and maintenance defect, not evidence that current classification is wrong. | Record only; no ticket selected. Name production protocol bounds locally if changed, preserving independent numeric test cases and existing outcomes. |
| RP-1 | minor | 13 | .scratch/experiments/mineru/checks.py:15-18,30-41 | The lines helper is defined but never invoked by this file; it distracts from the actual overlap, repeat and density measurements. The experiment is archival, so this is a readability issue, not a product defect. | Record only; no ticket selected. |
| SH-1 | minor | 16 | packages/learn/src/host/storage/record-reader.ts:58–64; packages/learn/src/host/storage/generation-fence.ts:11–13,20–24; packages/learn/src/host/storage/record-writer.ts:7,34–41,52 | The reader's classified snapshot shape reaches fence and writer through nested return/parameter inference; reading or changing the write scope requires looking up method names and parameter positions instead of one named inventory type. The preservation argument at writer line 52 also exposes a separate positional dependency. | Direct type naming can improve locality; existing write/refusal behavior remains the test surface, without a new pattern or ticket selection. |
| SH-10 | minor | 31 | packages/learn/src/host/storage/store-write-errors.ts:14–18,26–49; packages/learn/src/host/storage/store-error.ts:15–22; packages/learn/src/host/rpc.ts:78–117,160–191; docs/INTEGRATIONS.md:31–40 | The storage adapter throws a public-safe typed replacement without retaining even a private sanitized cause; unrelated native read or backend failures with the same classification are indistinguishable to the next internal owner. Meaningful typed and unknown-write outcomes are preserved, and raw diagnostics must not be surfaced. | Any later change must keep public messages and typed codes, avoid logging or re-emitting raw input/path data, and retain known/unknown outcomes and guard order. This concerns diagnostic locality, not a proven leak or product fault. No ticket selected. |
| SH-2 | minor | 39 | README.md:162-164, packages/learn/src/host/storage/private-store.ts:46-57, packages/learn/src/host/storage/native-domain.ts:22-44 | README says the locked route does not open the course domain, but the current store does; a maintainer relying on it gets an outdated picture of runtime ownership. | Correct the existing description against pinned implementation; no ticket selection. |
| SH-6 | minor | 9 | packages/learn/src/host/storage/read-course-file.ts:2–3,11–12,67–71; packages/learn/src/host/storage/stage-course-file.ts:1–2,10,52–66 | The same callback-to-promise close binding is declared twice. This costs a second place to check when changing the descriptor adapter; it has no demonstrated runtime fault. The consumers deliberately differ in error handling and publication lifetime. | Retaining two obvious native bindings may cost less than a helper layer; never combine the differing close or staging policies. No ticket selection. |
| SH-7 | minor | 16 | packages/learn/src/host/storage/startup-recovery.ts:4–10,18–20,34–40,59–65; packages/learn/src/host/index.ts:296,300,313–322,372; packages/learn/src/host/reading/storage/bind-course-leftovers.ts:16–19; tests/integration/startup-recovery.test.ts:8–49 | The assembly surface describes deletion, publication recovery and leftover cleanup as numeric positions and derives collaborator types from parameter order. A maintainer changing just the participant wiring has to trace ordinal declarations and phase order across modules. This is separate from the record-fence snapshot type. | Record overlapping recovery evidence with RD-1, without assuming all its positional inference shares this cause. Preserve startup recovery order and generation/cancellation outcomes. No ticket selection. |
| SH-9 | minor | 7,20 | packages/learn/src/shared/change-cursor.ts:1–2,16–19; packages/learn/src/host/library/events/index.ts:28–41,47–52,63–66,99–111; tests/host/library/library-changes.test.ts:107–108 | The lower bound of the valid cursor and the initial sequence of a mount are separately spelled as zero. The first event follows that initial opened cursor; a future protocol change must keep the initial emitted cursor within the accepted wire range. No present mismatch is established. | Use the existing named wire range rather than add a second mechanism if the existing relationship is retained. Preserve independent empty-mount, first published event and negative-cursor assertions. No ticket selected. |
| TO-2 | minor | 31 | scripts/stand/model.ts:68–76; tests/stand/model.test.ts:74–90 | Any write failure including access or I/O failure is reported as an already-existing credentials file, directing the operator to reset for the wrong cause; the original cause remains attached. | Record for Survey; no ticket selected. |
| TO-3 | minor | 36 | tests/tooling/rpc-generator.test.ts:195–200 | The test calls a dependency writer with invalid arguments and asserts its own error without exercising our wrapper or argument construction; a change in the dependency can fail this test without requiring a change to our code. | Record for Survey; no ticket selected. |
| TO-4 | minor | 39 | README.md:66,72,164; tests/tooling/package.test.ts:215–229; docs/ARCHITECTURE.md:100–108,136–142; .scratch/dsh-learn-roadmap-05/map.md:99–103 | The README still lists only earlier Remote reads and says navigation cannot open lesson content, says the library awaits the Task 05 product check, and says the course domain is not open; the pinned tests, architecture and recorded Task outcome show those statements are stale. A reader gets a misleading view of shipped functionality and evidence. | Record for Survey and notify documentation owner; no ticket selected. The README is a cross-area evidence path, not reassigned to tooling. |
| TO-5 | minor | 23 | scripts/stand.ts:107–117,404–406,414–420,592–594; scripts/stand/model.ts:22–33 | When an optional disposable model setup references a missing owner-profile archive, the error includes that external path and the top-level handler prints it. If plugin installation fails, the same general runner also includes its argument list and raw child diagnostics; those arguments include the archive path. This exposes a foreign filesystem path in diagnostics, contrary to docs/ARCHITECTURE.md:154–156; no secret value or child output was accessed or asserted. | Record for Survey; no ticket selected. Keep the optional model setup distinct from product credential access. |
| TO-7 | minor | 16 | scripts/stand/sample-course-command.ts:115–133; scripts/stand.ts:580–584; tests/stand/sample-course-command.test.ts:45–55 | The ownership function takes five positional arguments, including runner, root and run as strings; the production and test callers require knowledge of their order and the optional injected reader. This exceeds the checklist's four-parameter boundary and makes the ownership call less readable. | Record for Survey; no ticket selected or new interface proposed. |

### Overlap and traceability

- **Same observations, not three separate causes:** TO-4's `README.md:66` and RD-2 document the same stale description of lesson navigation; TO-4's `README.md:164` and SH-2 document the same stale description of opening the course domain. Retain all original IDs and citations as witnesses. The still-current phrasing about historical product verification at `README.md:72` remains a distinct TO-4 observation. File proximity alone does not establish a shared root cause across these three statements.
- **Shared numbered recovery surface:** SH-7 and the `bind-course-leftovers.ts:16–19` portion of RD-1 trace to the same `StartupRecoverySteps` ordinal interface. Retain both IDs and every original location. RD-1's separate reader/writer adapter parameter inference at `reading/index.ts:44,65–70` and SH-1's classified record snapshot inference have different producers and consumers; do not merge them merely because the same TypeScript operators are used.
- **Different owners despite similar symptoms:** CX-1 is one lowercase UUID admission rule with separate error mapping; LC-1 is one published-program validity rule with intentionally different diagnostic precedence; AU-1 is the paired durable course-change read/write contract. None shares the same cause as the others. Similar failures in testing policy (for example SH-3 and TO-3) do not by themselves establish shared test setup or a single root cause.

## Independent verification

Independent reviewer: a fresh coverage reviewer, neither a primary owner nor the cross-area reader. The review re-derived exact paths from the pinned NUL-delimited tree and reconciled ownership and path evidence (1,640 paths, 616 included, 1,024 excluded; zero duplicate, omitted or extra paths). It checked individual exclusion roles and actual pinned provenance where classes mixed, rather than treating an ignore rule or filename as proof. It required the active Task-run tooling to be included and accepted the historical RPC replay notes as reference; both changes were rechecked at the same pin. The 616 primary whole-file line intervals also match their pinned blobs; counts are not semantic verification.

The reviewer examined the pinned rule text, actual named source and tests, rationale, and all seven cross-area comparisons. It confirmed the targeted patches to evidence: SH-5 (Host composition makes pending-course decisions); SH-1/SH-7 (classified snapshot vs numeric startup stages); SH-8 and SH-9 (shared wire identity and initial cursor); SH-10 (internal diagnostic cause, separate from public redaction); RD-3 and AU-3 (format bounds); LC-2 (historical installed-panel evidence gap, not UI malfunction); TO-6 and TO-7 (runbook/CI and positional arguments); EP-2 and RP-2 (historical demo and research duplication, not shipped product). It also verified the revised LC-1 precedence tests and CX-R1 reason mapping with distinct caller contracts. Specific local repairs were returned to and rechecked against their pinned roles. Duplicated observations in the README and the numbered startup seam are traced below their original IDs instead of counted as independent root causes.

The final same-pin independent recheck closed the three tracked cross-area gaps. Item 7: it verified the repeated `RecordReadReason` subset across five envelopes, distinct extra variants, and the shared private runner path/status/error bounds with separately spelled stop/wait details. Item 8: it followed the queued vacant damaged-confirmation exception, unknown-outcome fence, and separate live/startup and leftover cleanup proofs. Item 10: it verified the non-interchangeable fixed historical and bounded lazy product archive flows, and the stand's owned argument, result and socket lifetime semantics over the native interface. Closure concerns these first-party comparisons, not exhaustive vendor assessment or blanket approval of code without findings.

The published partial record left five item-12 and two item-25 answers open. The same independent reviewer rechecked only those seven answers and the shared evidence at the unchanged pins. The reviewer reconciled all 49 direct declarations to the pinned manifests, lockfile importers and installed metadata, verified the owned uses and package boundaries, and checked the source-level portability paths. The reviewer accepted five dependency choices, the Reading verdict with its shared prerequisite, and the Authoring finding AU-4 at minor severity. For AU-4 the reviewer also followed the failure through `packages/learn/src/host/reading/storage/stored-text.ts:37–50`, `packages/learn/src/host/authoring/storage/write-authored-steps.ts:14–19,37–52`, and `packages/learn/src/host/authoring/service/publish-course-content.ts:43–60` to confirm that failed staging prevents the deciding commit. No own-code evidence gap remains in these seven cells at the approved scope. Choose remains reserved for Dot after reading the updated record.

## Choose disposition

**Decided by Dot under the owner override of 2026-12-27 16:13 Moscow time:** use the complete Survey published as `d3b82fb02350235fce3ddae62352f94056f59696` (record blob `af99371a1d795cc9a549745432dc4ec16e801521`) without repinning or reclassifying its 1,640 paths, 336 answers and 35 findings (0 critical, 11 major, 24 minor). Correct every confirmed finding, including minor findings in otherwise untouched files. This supersedes the earlier draft limited to nine majors and incidental minor work; it does not change the pinned Survey items or the independent evidence above.

Measurement is mandatory first. The nine originally selected major corrections remain; the two archival majors and all minors now have planned dispositions. The [35-ID correction map](spec.md#finding-disposition) retains every original ID and groups repairs by cause or owned seam, not severity. The four archival corrections may touch authored code only and must preserve dated results, generated captures and research semantics; this Survey pin preserves the prior evidence. An owned evidence gap gets an owned check or a precise correction of the claim. An external limit is not a code defect. No finding is waived or reclassified by this Choose.

Use the existing Repository, Service Layer, dependency injection and adapters, or a smaller direct shared function, value or type. Hold any correction that needs an unresolved decision on approved behaviour, stored data, security or difficult rollback for Dot; do not relabel it as closed. Preserve the existing acceptance routing for owner remarks. Dot reads the published [specification](spec.md) and [updated route](../../docs/agents/refactoring.md#what-a-finding-is) before approval and tickets. No tickets or implementation in this step.

## Resume

At these pins, retain supported work. The seven previously incomplete cells are independently closed under Dot's own-code interpretation (0/336 incomplete). Unread paths (0), inventory/assignment and the seven previously verified cross-area comparisons are unchanged. External maintenance and macOS/Windows runtime remain evidence boundaries, not claims of coverage. No repin, new runtime proof, or ticket selection.

The first review returned the active task runbook from reference material to the Tooling assignment. The historical typed RPC runbook remains reference because its executable probe/configuration is assigned separately. Keep the prior 615 assignments; this same-pin correction adds one reviewable path.

### Item 12 shared dependency evidence

**Decided by Dot:** Item 12 evaluates Learn's dependency choices, not a guarantee of upstream maintenance or certification of dependencies. Use this evidence once for the five reopened areas. Under the owner's own-code-only rule, unknown upstream maintenance is reported as an evidence boundary, not a new inspection gate. Item 25 similarly evaluates our code against the documented interfaces and existing Linux gate; no new platform runs or vendor tests.

The pinned root and Learn manifests (`package.json:8–10,12–69`, `packages/learn/package.json:12–55,68–75`) and the single product `pnpm-lock.yaml:1–158` name the installed inputs. The existing frozen install matches all 49 direct declarations including dev and peer entries. Their installed manifest licences are 39 MIT, 4 ISC, 3 Apache-2.0, 2 MPL-2.0 and 1 BSD-3-Clause (counts by declaration, not unique package). Exact version metadata at npm showed no deprecation flag for [Zod](https://registry.npmjs.org/zod/4.6.6), [fs-native-extensions](https://registry.npmjs.org/fs-native-extensions/1.6.0), [DSH SQLite](https://registry.npmjs.org/%40deepseek-ai%2Fdsh-storage-sqlite/0.3.0-rc.4), [DSH Client primitives](https://registry.npmjs.org/%40deepseek-ai%2Fdsh-client-ui-primitives/0.3.0-rc.4) or [Knip](https://registry.npmjs.org/knip/5.88.1). This is not proof of active maintenance or long-term support for those or other packages; external maintenance remains unknown. No private upstream source was inspected.

Footprint is a read-only estimate from the existing frozen Linux installation: follow installed dependency, optional and resolved peer links from each importer; deduplicate by name/version after confirming equal logical size across peer variants; sum regular-file logical bytes inside each package without following payload symlinks or counting nested package directories. Optional nodes not installed on this platform are omitted; no missing required/peer links were found. This is not packed archive size, incremental disk use, memory use, or a full vendor/transitive audit. These closures overlap and must not be added.

| Direct roots | Roots | Reachable packages | Installed logical size |
| --- | ---: | ---: | ---: |
| Learn runtime dependencies | 3 | 14 | 8.14 MiB |
| Learn host peers | 5 | 21 | 9.60 MiB |
| Learn development-only declaration of the existing Cosmokit peer | 1 | 1 | 0.06 MiB |
| Root development dependencies | 40 | 447 | 245.82 MiB |
| Entire measured union | 49 declarations | 466 | 250.40 MiB |

- **Authoring and Reading:** one Zod installation (6.15 MB, 5.86 MiB, no extra installed dependency closure) serves strict authored inputs, persisted records and generated Remote validation. Actual uses: `packages/learn/src/host/authoring/storage/course-agent-records.ts:1–9,141–174`, `packages/learn/src/host/materials/storage/source-records.ts:1–5,8–38`, `packages/learn/src/host/reading/storage/composition-record.ts:1–3,19–35`, and `docs/RPC-BUILD.md:34–41`. Authoring's native tool types use the public DSH tools entry at `packages/learn/src/host/authoring/tools/course-deletion-reply.ts:3–9` rather than a second API or dependency. That peer is supplied by the existing Host; its installed closure is not an Authoring add-on. Reading adds no decoder or second validation library for these uses.
- **Host and storage:** Zod is reused, the native SQLite adapter reaches the Host domain, and fs-native-extensions provides the file-descriptor lock and unlock; these are distinct responsibilities (`packages/learn/cordis.patch.yml:1–22`, `packages/learn/src/host/storage/native-domain.ts:1–11,64–72`, `packages/learn/src/host/storage/profile-lock.ts:1–12,20–31`). The last two reach 0.59 MiB and 1.69 MiB respectively in this installation including their installed closures. They supply actual native storage and profile inter-process locking rather than duplicating an existing Learn backend or relying on a locking convention in JS. The build externalizes Host packages (`scripts/build.ts:37–49`).
- **Library and Client:** native Remote, tools and UI primitives are in use (`packages/learn/src/client/index.ts:1–8,21–46`, `packages/learn/src/host/library/tools/register-course-tools.ts:1–10`, `tests/integration/library/native-rpc.test.ts:62–97`). The UI-primitives test closure is 18.46 MiB here; the product Client externalizes React, Zod and the public primitives subpath rather than shipping a second copy (`scripts/build.ts:12–14,66–76,99–104`; `docs/RPC-BUILD.md:37–40`). Built `apply(ctx)` tests use the published primitives; the paid cost is in development, not a bundled Client duplicate.
- **Tooling:** the 245.82 MiB closure is substantial but serves separately owned declaration/type coverage, bundling and Typert generation, lint/import rules, unused-export checks, formatting, offline component/Node testing and an installed browser journey. The actual calls and archive limits are in `package.json:12–27`, `scripts/build.ts:6–10,22–49`, `eslint.config.js:1–14`, `vitest.config.ts:1–39`, `playwright.config.ts:1–25`, `docs/LINTING.md:67–73`, and `packages/learn/package.json:33–48`. For example, TypeScript (23.22 MiB) emits declarations and checks types; esbuild (11.04 MiB closure) separately bundles/transforms; Vitest (81.45 MiB closure with installed peers) and Playwright (18.40 MiB closure, browser binary excluded) exercise different interfaces; Knip (38.78 MiB closure) checks unused project dependencies/exports and has a documented compatibility reason for its pinned major. The larger figures do not prove redundancy or distributable size. Existing same-code Linux gate and archive checks are recorded in `.scratch/dsh-learn-roadmap-08/map.md:139–144`, not new results. No concrete unused, redundant, unmaintained or unjustified dependency was found in the five targeted choices.

### Item 25 source-level portability evidence

- **Authoring:** `tests/integration/course-publication-crash.test.ts:21–40,97–131` forks only an owned child, passes arguments without a shell, waits for its own checkpoint and `close`, and uses an absolute junction target in the alias case. [Node 24.22.3 child-process documentation](https://nodejs.org/docs/v24.22.3/api/child_process.html#subprocesskillsignal) describes forced termination for the requested signal on Windows and [the `close` event](https://nodejs.org/docs/v24.22.3/api/child_process.html#event-close) documents the result shape; this does not assert a Windows observation of our literal tuple. `tests/integration/course-deletion-inventory.test.ts:730–738` uses native hard links between two names in the same temporary directory to test our proof of an interrupted pair, not native hardlink implementation. Product staging uses exclusive creation, same-directory publication without overwrite, and verified retirement (`packages/learn/src/host/storage/owned-course-path.ts:20–54`, `course-file-placement.ts:29–55`). The concrete capability and diagnosis limitation is AU-4 in Findings; no general Windows failure is inferred.
- **Reading:** `packages/learn/src/host/reading/model/file-link.ts:36–44` handles both separators; `packages/learn/src/host/storage/profile-store-lock.ts:15–30` verifies the canonical profile with native path functions. For bytes and cleanup receipts, `packages/learn/src/host/storage/owned-directory-chain.ts:9–22`, `verified-course-file.ts:18–24,34–66`, `packages/learn/src/host/reading/storage/course-cleanup-receipt.ts:18,26–65`, and `course-deletion-files.ts:39–45,64–94,100–124,168–173` require regular slots, same opening and path/descriptor identity, and (where used) change time and exact sibling/receipt proof before bytes or removal. Node's [open flags](https://nodejs.org/docs/v24.22.3/api/fs.html#file-open-constants) and [file modes](https://nodejs.org/docs/v24.22.3/api/fs.html#file-modes) limit Windows flags and POSIX permission semantics. The code does not infer directory ownership from mode bits or rely solely on no-follow flags: it rejects unknown or changed identity and does not treat the requested modes as Windows ACL verification. This source-level conclusion is not a test of native flags, file systems or descriptor behavior on Windows/macOS. Private directory and file-system capability prerequisites remain; the shared hard-link limitation is covered by AU-4, not a second finding.
- **Runtime boundary:** `.github/workflows/check.yml:15–33` defines the intended three-platform matrix; the equivalent same-code gate in `.scratch/dsh-learn-roadmap-08/map.md:139–144` ran on Linux with CI off. macOS and Windows were not run. No runtime or vendor test was added, and no identical behavior on every file-system format is claimed.

### Review notes

| Area | Note |
| --- | --- |
| Authoring | Partial inspection only: ADR 0001 lines 5–23 sets deciding-write and recovery constraints; deletion reply and publication seams were inspected but no conclusion extends to unread storage or tests. No pattern or ticket is proposed. |
| Authoring | Continuation completed every assigned pinned path. Earlier partial note is retained as historical; its unread-path claim is superseded. No tests, stand, profile or runtime were operated; cross-area items 6–11 and item 42 still require the independently assigned comparison. |
| Authoring | Targeted repair compared all 69 assigned pinned source and test paths against fe9de172ccf294c36ee2415ca0533521e2278a47: no differences. Task 08 historical Linux gates are not new test results and do not establish macOS or Windows runtime behavior. |
| Host and storage | ADR 0001:7-11,19-23 requires deciding record last, no retry or cleanup for unknown outcome, deletion recovery before generation 7-to-8 promotion, and events after queue exit. Source examined supports startup ordering; feature-specific proof remains cross-shard. |
| Host and storage | Strict envelope classification is distinct from explicit version translation: record-envelope.ts:38-50 requires every translation step, while store-state.ts:66-88 defaults the supported generation argument only, not a damaged persisted field. |
| Reading and materials | Source pin 29105af4e7c268448ce39c1e206c4249fdfd4e6d; checklist blob b17976925f90dd4f0385834415537a9920c49172. All paths read from git-show packets; no tests, runtime, server, or code edits. Cross-area and independent reviewer evidence remains open. |
| Reading and materials | Targeted repair also inspected pinned packages/learn/src/host/index.ts:120–196,292–393,396–449; storage/course-write-queue.ts:1–57, generation-fence.ts:1–54, record-writer.ts:1–70; packages/learn/package.json:1–76 and README.md:55–72. Cross-area comparisons for 6–11 and 42 remain separately assigned; local clean does not establish a cross-area clean result. |
| Reading and materials | Targeted repair used pinned .scratch/dsh-learn-roadmap-08/map.md:139–144, package.json:14, docs/LINTING.md:5,68, pnpm-lock.yaml:149–154, and the supplied 49-row installed metadata summarized in Resume; maintenance and transitive size were not inferred from metadata. The prior same-code gate is historical evidence, not a newly executed check. |
| Library and Client | Whole pinned files read from 29105af4e7c268448ce39c1e206c4249fdfd4e6d. Item 35 uses historical merged product evidence on earlier revisions; no test, browser, stand or runtime checks were run. Cross-area comparison and independent coverage review remain separate. |
| Practice | ADR 0003:3-7 and docs/contracts/exercises.md:2800-2804 distinguish restrictions, release evidence and profile qualification; profile readiness does not remove LIMIT-18. No execution, Docker, tests or exploit development performed. |
| Practice | PR-1 is a minor documented-rule and locality finding, not a confirmed product defect; the conservative generic fallback is intentional and must be preserved. No claim is made about an unreviewed CLI version. |
| Tooling | Source and checklist pin 29105af4e7c268448ce39c1e206c4249fdfd4e6d, checklist blob b17976925f90dd4f0385834415537a9920c49172. All 75 paths inspected in full; generated lock is reviewed as lock metadata, not dependency source. |
| Tooling | Item 35: pinned Task outcome maps describe historical installed checks at their named revisions and limits, not a new verification of this pin. No tests, browser, stand, executable fixture or measurement ran. |
| Tooling | Cross-area comparisons for 6–11 and 42 remain independently assigned. No implementation, ticket selection, commit or push. |
| Execution probes | Historical experiment provenance: .scratch/experiments/README.md:1-7,18-33; prototype provenance: .scratch/exercise-mvp/README.md:1-3,24-28. Historical inputs were read, never executed; their scenario-specific repetition is not by itself product duplication. |
| Execution probes | Item 35 is not applicable to this standalone prototype; product-panel evidence remains a separate owner responsibility. Cross-area items 6-11 remain subject to the separate cross-area review. No runtime, stand, Docker, tests or external systems were used. |
| Research probes | All assigned paths including the complete truth dataset were read from the pinned commit. L334 exceeded the read tool line length and was inspected in numbered chunks. The research README identifies scripts as historical, so prototype deviations do not establish product defects. No probes, external calls, vendor internals, servers or tests were run. Item 35 is outside this shard and its actual panel states require the product owner's authoritative evidence. Independent coverage review remains required. |

## Measurements and second pass

| Check | Before | After |
| --- | --- | --- |
| `pnpm run measure` | [Pinned baseline](#pinned-baseline), exit 0 | Pending implementation |
| Second pass | Not part of Survey | Pending implementation |

### Pinned baseline

- Measured source: `29105af4e7c268448ce39c1e206c4249fdfd4e6d`, tree `281e8fc8c241821085b5f47206e041c91463614e` (1,640 tracked entries). The input was a read-only archive materialization of this tree with no new measurement tool, installed dependencies or refactors in it.
- Corrected tool: `b4d57659a8a5d2f0c2e15506b5968591605aeb12`, `scripts/measure.ts` blob `240cd78ba3a94d58c4a21408f4dcc60718add0bb`. The committed tool was invoked immediately from the same snapshot with the ticket workspace's frozen dependencies and Node 24.22.3. It exited `0` with empty stderr. All 1,640 snapshot files were verified against the pin after replay. The ignored ticket evidence directory `.local/task-runs/dsh-learn-roadmap-71/` holds `correction-baseline.stdout.json`, `correction-baseline.stderr`, `correction-baseline.exit`, `correction-baseline.pins` and `correction-archive-proof.*`.
- The initial receipt stays at `9aa4067a1795dabb6c73e7ee25f5a4bad78e1a9e` (tool `581753fb035fadeba8903782754a6e83f5bde0ec`); its local `baseline.*` evidence was not overwritten. Use `b4d57659a8a5d2f0c2e15506b5968591605aeb12` for both columns of the comparison so the same rule is applied to before and after.
- Final tool after review: `6654e5c67c89ebea943f50f9bf874091bd2f1e3a`, `scripts/measure.ts` blob `c482a12d3723837910ac1e8da0694e1b7c8670b1`. The follow-up preserves ordinary named imports of exported destructured values and treats writes to locally declared `exports`/`module` as uses rather than forwarding. A targeted static check of all 490 scoped JS/TS files at the pin found neither an indexed export declared by destructuring nor a shadowed CommonJS export assignment; the sole matching assignment (`.scratch/dsh-learn/review-dispatch.cjs:19`) is unshadowed. The local `followup-pinned-shapes.*` records that check, not a second baseline execution. The baseline above was not rerun or attributed to the final tool.

Replay from a clean checkout of the tool revision, after installing its frozen dependencies:

```bash
set -euo pipefail
tool_root=$(pwd -P)
source=29105af4e7c268448ce39c1e206c4249fdfd4e6d
tool=b4d57659a8a5d2f0c2e15506b5968591605aeb12
blob=240cd78ba3a94d58c4a21408f4dcc60718add0bb
test "$(git rev-parse HEAD)" = "$tool"
test "$(git rev-parse "$tool:scripts/measure.ts")" = "$blob"
test "$(git hash-object --no-filters scripts/measure.ts)" = "$blob"
evidence="$tool_root/.local/task-runs/dsh-learn-roadmap-71"
mkdir -p "$evidence"
snapshot=$(mktemp -d "$evidence/pinned-source.XXXXXX")
git archive --format=tar "$source" | tar -xf - -C "$snapshot"
chmod -R a-w "$snapshot"
report=$(mktemp -d "$evidence/correction-replay.XXXXXX")
printf 'source=%s\ntool=%s\nblob=%s\n' "$source" "$tool" "$blob" >"$report/baseline.pins"
(cd "$snapshot" && node "$tool_root/scripts/measure.ts") \
  >"$report/baseline.stdout.json" 2>"$report/baseline.stderr" && result=0 || result=$?
printf '%s\n' "$result" >"$report/baseline.exit"
test "$result" = 0
test ! -s "$report/baseline.stderr"
```

**Scope and method.** Counts cover first-party code under the roles in `scripts/measure.ts`: Learn source and its authored declaration shim, root and script tooling, authored archival probes and prototype code, and test code and code fixtures (including archival tests). Source is product + tooling + archive; tests are disjoint. The tool selects files by role paths and code extensions in its working directory. Documentation, data/configuration/lockfiles other than executable configuration code and the archival Dockerfile, upstream exercises, generated artifacts and captures are not counted. This is a diagnostic subset of the full Survey inventory, not a way to classify that inventory. Compare using the same scope; the later tool and its test contribute to tooling and test totals. The dated figures on `65d166e` are not this baseline.

Physical lines include blank and comment lines, accept LF/CRLF/CR, count an unterminated last line and do not count a trailing newline as an extra blank line. The median is over all included files; the largest tie is broken by first path in lexical order. Folder counts are direct child files, not subtrees. Static relationships apply to included JS/TS: the TypeScript parser and checker run without installed dependencies, ambient libraries or project aliases. Importers are distinct other files with a resolved import or re-export, including type imports, literal `import()` and literal CommonJS `require()` (not a shadowing local function). The metric requires exactly one importer in total and in the same folder. Export totals count deduplicated declaration symbols, including types and values. Users are distinct other files with resolved identifier references (including references to named bindings directly destructured from a resolved load). Unused bindings, simple forwarding and text hits are not users. “Outside tests” means the sole user is not in the tests role. Computed or unresolved loads, indirect data flow through promises, objects or wrappers, runtime use and external consumers are not resolved.

`Parameters`/`ReturnType` count unqualified type references with type arguments, not comments, strings or name matches alone elsewhere. The JS/TS wide-function metric requires a body and counts declared parameters, not call arguments or signatures. Empty JS/TS catch blocks have no statements; a comment does not make one nonempty. Repeated names include JS/TS named declarations and arrow/function variable bindings, plus source lines starting Python named `def`/`async def` headers or Go `func Name(` headers outside ordinary multiline literals/comments. Names are case-sensitive and counted once per file, not proof of duplicate behavior. This narrow source scan accepts intentionally invalid probe inputs, does not parse Python or Go, and does not infer extra functions from embedded fixture strings. It also counts arity for simple one-line Python signatures, not complex or multiline signatures. The pinned Go probes have no wide signatures or catch constructs; included SQL is query-only, HTML references external JS, and CSS and the archival Dockerfile have no applicable function/catch counters. The diagnostic applies no threshold or check gate.

**Correction at the same pin.** `.scratch/dsh-learn/review-dispatch.cjs:19` now has its same-folder importer `.scratch/dsh-learn/review-dispatch.test.cjs:2`, which is also the sole user of `selectRepairBlockIds` (for example at line 9). `loadNativePrimitives` now has 15 users instead of zero, including `tests/client/step-window.test.tsx:14–16`; it does not enter the one-user totals. The Python `run` in `.scratch/experiments/exercism/trial.py:58` and `probe.py:242` moves `run` from seven to nine files; `runswap.py:5` under `.scratch/experiments/mineru/` adds the wide signature. The authored Go probes contribute 31 files with `Describe` and two with `Depict`.

| Role | Files | Lines |
| --- | ---: | ---: |
| Source total | 420 | 32,237 |
| Product | 259 | 25,464 |
| Tooling | 25 | 3,124 |
| Archive | 136 | 3,649 |
| Tests | 153 | 47,265 |

| Metric | Baseline |
| --- | --- |
| Median | 66 lines |
| Largest | `tests/integration/host-service.test.ts`, 1,820 lines |
| Files with one importer total, in the same folder | 43 |
| Distinct exported symbols | 854 |
| Exported symbols with one user | 301; 258 with their sole user outside tests |
| Utility type references | `Parameters`: 210; `ReturnType`: 323 |
| Functions with more than four parameters | 52 |
| Empty catches | 15 |
| Repeated helper names | 157 (listed below) |

| Folder over 20 files | Direct files |
| --- | ---: |
| `packages/learn/src/client/library` | 21 |
| `packages/learn/src/host/authoring/storage` | 26 |
| `packages/learn/src/host/practice/service/runner` | 51 |
| `packages/learn/src/host/reading/storage` | 30 |
| `packages/learn/src/host/storage` | 33 |
| `tests/integration` | 26 |

| Files per name | Repeated names |
| ---: | --- |
| 2 | `Depict`, `abort`, `acknowledge`, `activate`, `active`, `admit`, `archivedRun`, `array`, `candidate`, `cards`, `code`, `confirm`, `consume`, `courseContract`, `courseMetrics`, `create`, `createCourseFileHandler`, `createLibraryService`, `createPanel`, `database`, `dispose`, `docker`, `draft`, `expectView`, `failRead`, `failed`, `fields`, `filePath`, `fill`, `finish`, `finishReport`, `frame`, `getStatus`, `handle`, `history`, `ignore`, `invalidInput`, `isTable`, `launch`, `lesson`, `list`, `locateStep`, `log`, `lookup`, `main`, `measure`, `namesFile`, `nativeEntries`, `openAbout`, `openLibrary`, `opening`, `overlap`, `parse`, `plannedModule`, `prepareModel`, `probe`, `provenance`, `readExact`, `readFrame`, `readState`, `records`, `recover`, `refusal`, `reopen`, `retry`, `runs`, `scan`, `select`, `serve`, `settle`, `sh`, `stage`, `step`, `storageUnavailable`, `subscribe`, `success`, `t`, `take`, `tar`, `unchanged`, `update`, `uuid`, `view`, `wait`, `withFakePeer`, `withRunner` |
| 3 | `bind`, `cancelled`, `chooseLesson`, `close`, `connect`, `course`, `depict`, `envelope`, `fail`, `file`, `init`, `invocation`, `link`, `nativeFailure`, `observation`, `openLesson`, `outcome`, `profile`, `pts`, `publication`, `publish`, `put`, `reject`, `reply`, `rows`, `save`, `send`, `snapshot`, `snapshots`, `unreadable`, `verify`, `write` |
| 4 | `call`, `clean`, `execute`, `failure`, `id`, `ignoreDiagnostic`, `invalid`, `isRecord`, `readPending`, `record`, `remove`, `start`, `status`, `stop` |
| 5 | `answer`, `check`, `error`, `inspect`, `load`, `notify`, `prepare`, `substitute`, `table` |
| 6 | `matches`, `open`, `report`, `seed`, `text` |
| 7 | `apply`, `change`, `ready` |
| 8 | `capture` |
| 9 | `row`, `run` |
| 10 | `unavailable` |
| 17 | `read` |
| 18 | `fixture` |
| 31 | `Describe` |
| 46 | `describe` |

## Test-value inventory

The owner’s 2026-12-27 16:56 Moscow-time decision applies only to milestone refactoring. This is checklist item 43 at the unchanged source pin `29105af4e7c268448ce39c1e206c4249fdfd4e6d`, not a rerun of the 42-item Survey. Eight primary ownership groups separately reconciled 168 exact authored test, fixture/support and manual archival-provenance paths. This includes all 158 `tests/` paths, three standalone historical/demo test paths, one runnable Survey example, and six mixed archival verifiers. Vendor-original exercises, generated captures and research records are unchanged. The new Group 1 measure fixture is outside this pin and covered by its own Standards/Spec reviews: preserve its independent CLI output, determinism and no-mutation assertions.

| Group | Paths |
| --- | ---: |
| Authoring | 19 |
| Deletion | 6 |
| Library/Tools | 15 |
| Panel/installed | 25 |
| Practice | 24 |
| Reading/Files | 25 |
| Storage/Host | 15 |
| Tooling/Stand/Archive | 39 |

These are static path and case-family checks, not a second runtime baseline. The [runtime count baseline](#pre-pruning-test-counts) follows the approved full group-1 check. The tested host and conditional scopes stayed the same in that gate; macOS/Windows and installation/acceptance are not implied. The audit used no vendor replay, capture updates, new tests or mutation runs.

### Authoring test-value inventory

Preparation only. Survey pin `29105af4e7c268448ce39c1e206c4249fdfd4e6d`; `git diff --name-status <pin> -- packages/learn/src packages/learn/tests tests docs/ARCHITECTURE.md docs/adr/0001-course-storage-and-recovery.md` reported only an added out-of-scope `tests/tooling/measure.test.ts`. Read only our assigned and directly related source. No tests, build, stand, profile or dependency access.

#### Authoring test-value inventory coverage

All 19 assigned paths, 120 registration sites/families (a table or generated loop counts as one family). There are no support-only assigned paths. Relevant unassigned support: `tests/fixtures/storage/course-writer-child.ts:8–42` is the checkpoint enactment launched by `tests/integration/course-publication-crash.test.ts:21–40`, not a test registration; `tests/fixtures/storage/course-crash-profile.ts:23–135` supplies the profile, seed and built-Host mount for it and fixtures for `tests/integration/course-agent-host.test.ts:17–23`. Canonical native store and locale fixtures are separate ownership.

| Exact relative path | Pinned registration or family | Owned requirement/risk, disposition |
| --- | --- | --- |
| tests/host/authoring/authored-readback.test.ts | 127 draft; 150–268 refusal table | Keep. Draft identity is not absence. Exact record chain: damaged authority, newer plan, later-only plan, pointer outside plan, later-only composition, wrong composition plan, multiple lessons/steps, later-only presentation, image instead of text, multiple blocks, changed text checksum; independent entity/ID/reason. |
| tests/host/authoring/change-course.test.ts | 41 concurrent fresh basis, 76 capture, 121 cancel, 151 disposal/notify, 186 availability, 220 refusal/release, 237 no dispatch | Keep. Rename service's unbased and basis-bound requests, independent course, caller mutation, queued vs between-write abort, late deciding ACK + shutdown and observer exception, pre-/post-queue checks, eligibility/number, ordinary write failure followed by progress, blank/max/abort during fresh checks. |
| tests/host/authoring/confirmed-publication.test.ts | 45–66 draft→library and active→course; 69–87 false vs unknown; 90–103 stale and observer failure | Keep. Typed seam asserts neither early commit announcement nor pre-release event, late ACK wins even after abort, exact event routing, no announcement/retry on either refusal kind, no stale dispatch and no rollback on observer failure. Native mapping and persisted facts are distinct. |
| tests/host/authoring/course-change-record.test.ts | 36–51 sparse changes; 53–65 inconsistent; 82–90 basis/fields; 92–95 missing fields; 97–114 foreign/invalid | Keep. `parseCourseChangeRecord` must accept sole plan/composition/removal/rules/regrade/material/info changes, each of threshold/limit/count changes, and unchanged rules with another change; reject empty, structurally equal rules-only, missing rules-after, removal/composition conflict, duplicate info. All four bases with all five info variants. All 12 required keys (courseId/changeNumber/planVersion/compositions/removedModuleIds/rulesBefore/rulesAfter/regradedSubmissionIds/acceptedMaterials/infoChanges/basis/createdAt); reject mismatched owner/number, string plan, surplus composition, zero material version, invalid members of each basis, null title/incomplete description/surplus description entry/preferences, surplus envelope-style owner. |
| tests/host/authoring/course-question.test.ts | 41 exact agent/consent, 71 archive selection, 94 list-only, 107 current-only, 121–174 answer table, 176 stale, 194 captured options, 207–235 malformed, 237 uncoded, 246–260 native codes, 262 dependencies, 279 late abort, 296 pre-abort | Keep. Owned native request wiring and strict binding, unique labels/shared and untitled variants, no option for caller/list-only; explicit decline even with archive, skip, custom only or mixed at either question, both choices, unknown/duplicate archive choice, skipped vs omitted archive; wrong/extra/duplicate question ID, null/missing answers, string selections, non-text custom; stale invocation and provider mutation, fail-closed coded and uncoded mapping/no diagnostic; missing caller/service, abort before asking or during success/throw. Native error rows: ASK_CANCELLED/ASK_ABORTED/DELEGATED_CALLER/CALLER_NOT_LIVE/NO_PROVIDER/PROVIDER_ERROR/FOREIGN_PROVIDER_ERROR. |
| tests/host/authoring/course-update-store.test.ts | 117 eligibility states, 143 bad/future rows, 159 mutation gates, 185 draft, 203 active, 232 deciding ACK, 262 staged metadata refusal, 276 same-icon, 301 failure outcomes | Keep. Map writer exercises metadata repo: missing vs both acknowledged deletion forms, bad profile/future course, eligibility/max/occupied guard, scoped draft preservation, active fields with pinned plan/composition/rules, fresh authority after waiting on deciding write, actual file stage but fake file-row ACK, hash/size/role equality, typed known/unknown/false and unexpected exception behavior. |
| tests/host/authoring/grouped-authored-publication.test.ts | 167 full group, 217 bad IDs, 244 verification failure, 267 inter-step cancellation | Keep full stage/verification order and independently asserted raw pointer/row identities with missing middle composition and reversed prepared input. Reject duplicate module/unlisted module/duplicate step before side effects; refuse late-composition verification even if earlier material exists. See cancellation strength candidate below. |
| tests/host/authoring/link-course-conversation.test.ts | 24 link→authority, 165 cross-course, 188 archived main, 205 exact repeat/in-course race, 222 metadata-only and ID scope, 242 missing/deleting, 269 unreadable authority, 288 exact link unreadable, 299 stopped writes, 313–330 native failure table, 332 cancel/metadata failure, 366 clock | Keep. Typed link write before deciding pointer; cross-course uniqueness vs additional links; archive ownership and promotion preserve times; no writes on exact repeat; title-only read, no delegated/foreign/non-exact ID or caller leakage; no missing/deleting titles/links; unreadable exact and cross-course ownership; link refusal versus authority refusal/failure; disk-full vs unknown (no link); abort before/during/after metadata and listing rejection; default timestamp generation (not a test of date conversion alone). |
| tests/host/authoring/plan-version-record.test.ts | 64 round trip, 68 plan bounds, 94 module bounds, 110 valid locators, 125 invalid locators, 140/145 later snapshots, 156 key, 165 shape | Keep. Owned snapshot exact material/version/source, no/duplicate modules, weights not 100 or fractional, zero total/fractional max, threshold above total; no source/model knowledge, negative/reversed workload, execution required/no languages and unrequired/extra languages; page/section/step/time/whole/unknown positive variants, reversed/zero/fractional/missing bounds and empty/negative time, non-null whole/unknown bounds; initial exception vs later no-full-base denial, later explicit nulls; foreign/version/noncanonical/suffixed keys; missing summary/description member, surplus plan/module/coverage/locator/source fields, string version/result number and invalid fragment kind. |
| tests/host/authoring/read-course-icon.test.ts | 125 dependencies, 139 canonical containment, 152 metadata, 164 typed native failures, 184 target identity, 194 non-object fallback, 200 re-stat, 209 moving workspace, 219 wire cap/sniff, 228 complete containers, 278 malformed, 501 exact cap, 513 abort | Keep (one ordinary baseline JPEG duplicate candidate below). Caller, FS and workspace separately; remote before ensure/outside canonical target before stat/read; absent/dir/empty version/oversized pre-stat; native not-found, nonregular, permission, sandbox, stale, oversized, IO, uncoded; changed target identity; primitive rejection is distinct extraction guard; re-stat missing/not-file/version and scope changes both before and after read. Actual cap argument/over-return and exact 1 MiB accepted. PNG basic/indexed/split IDAT, JPEG baseline/multi-scan/lossless/p2/p16/multiple tables/extended 12-bit/progressive, WebP lossless/lossy/extended/animated/extra benign chunk. Reject PNG absent/short/misordered/bad CRC/dimensions/truncated/no data/no palette/bad or duplicate palette/nonconsecutive data/unexpected critical chunk/no or truncated or nonempty IEND/trailing bytes; JPEG no/invalid frame, no scan payload/EOI, truncated segment, incompatible precisions and both lossless boundaries, incomplete/reset/foreign/duplicate components, missing/unrelated/late/empty/reserved/invalid/truncated/zero or wide quantization, scan before frame/without components, unmarked or partial bytes/markers including stuffed/restart no end; WebP absent image, bad RIFF length/padding, truncated chunk/bad lossless/extension/short lossy, inconsistent or duplicate animation controls/missing frame or still image, unsupported RIFF. Abort reason propagated, no further read. |
| tests/host/authoring/update-course.test.ts | 89 active patch, 118 invalid language and unreadable draft icon, 142 invalid format, 159 draft clears, 183 mixed ACK, 205 unchanged, 241 absent/aborted, 254 interphase cancellation, 273 after-profile ACK, 286 failed readback, 310 changed/omitted icon | Keep. Active reset uses shared value, draft explicit null retains only named overrides/no duplicate write, unchanged active values skip admission, non-null patch retains fields. Invalid active language preempts icon; material-unavailable and field-level refusal must survive, no partial profile/metadata after either. Partial ACK not undone or retried automatically; cancellation before admission, profile rejection, undefined staging, during read, or after successful profile write are distinct. Failed and aborted post-ACK readback does not undo confirmation; changed icon forwarded, omission avoids comparison. |
| tests/integration/course-agent-host.test.ts | 268 mounted tools, including helpers 99–265; 483 source/built × fallback, 446–480 locale where available | Keep. Mounted tool activation/withdrawal and prompt skill; successful active update/event, duplicate update quiet, failed readback with saved authority + event; exact archive showing, decline/no effects, overlap and single competing decision, selected native archive, stream removal→library, controlled unavailable cleanup with ownership preserved then profile reopen cleans owned copy not original, no archive replay. Strict sibling-scope lookup across source and built entries; native tool result/content, independent missing course code, locale-sensitive en-x fallback/sv/unknown result order where locale mounts. Source vs built is a release boundary, not a row to delete merely because assertions match. |
| tests/integration/course-agent-records.test.ts | 86 guarded native round-trip; 188 classified rows; 288 safe scope; 330 conflicts; 363 strict link/profile; 380 confirmation | Keep. Real canonical encoded session address (slash-containing ID), invalid writer key, native persistence of link/profile/ordinary-approved/ordinary-declined/damaged confirmation; retain invalid diagnostics/set-aside rows with unproved owner. Substitutes classify future vs mismatched/alias/suffix/private-key/missing kinds, known damage vs unknown ownership, scoped preserved versions, and redact bad key. Distinguish canonical-address salvaging (null, null data, invalid envelope owner with matching body, absent body with matching owner, invalid profile header/profile-scoped confirmation) from actual contradictory claims (data owner, session identity/string type, different or empty envelope owner, unproved confirmation). Derived role/date-only timestamp, incomplete time, duplicate excluding facts, extra limit field. Confirmation accepts explicit selection, rejects no/duplicate main, declined plus archive, unoffered archive and extra text; damaged basis exact owner, accepts proved opaque diagnostic slot, rejects excluded tables, duplicate/foreign addressed rows and out-of-course file names. |
| tests/integration/course-agent-update.test.ts | 155–294 native workspace update (conditional on `DSH_INSTALL_DIR`) | Keep ordinary real file/working-directory adapter + native domain workflow. Mixed draft update gives canonical readback with null active preferences/ACK, owns copy with exact bytes/MIME/audience/role while retaining original, saves independent learner profile, records full direct-request change; identical icon under an alternate name does not add history. |
| tests/integration/course-conversation-link.test.ts | 50–115 native profile query and native reopen (conditional on `DSH_INSTALL_DIR`) | Keep ordinary query adapter. Installed query service sees supplied profile header, no conversation-history access (fixture getter rejects), acknowledges main pointer and exact link persisted with change number unchanged. |
| tests/integration/course-metadata-publication.test.ts | 120 rename order/reopen; 152 fresh draft and fences; 217 interrupted over gap; 274 exact interrupted/stale; 326 hidden dependents; 332 deciding publication; 338 concurrent; 344 guarded draft | Keep ordinary native rename and authored ACK/reopen; see AUTHORING-4 for one duplicate subcase only. 152 distinguishes newer last_place, newer preservation, unknown owner, blocked startup newer step, no writes. 217 distinguishes higher occupied slot with free next number, noncanonical change/plan keys, old/other history and recovered write; 274 covers missing/invalid/damaged authority, eligibility/already stale and exact interrupted slot surviving reopen before reuse. 326 fixture 726–971 asserts pre-abort/invalid lesson, reserved higher keys, exact staging order and old view; cancel after file-row/step/plan or during owned staging; unavailable before/after wait, absent/invalid/newer-number boundaries, damage, stale basis and occupied slot; stop at commit, owned directory fault, vanished file/plan/step, changed plan, missing/changed composition, multiple blocks, changed file reference with same text; freeze authority and preserve version keys/exact text across reopen. 332 fixture 601–724 tests runtime null basis, malformed basis and preferences, late abort, post-release event and observer failure, two exact durable views and history. 338 fixture 542–599 blocks same-course, admits another, rereads fresh numbered/plan allocation. 344 fixture 445–540 validates before/after establishment cancellation, UUID/creation-key boundaries, reopening with same key and preserving prior draft title vs refusing competing key. |
| tests/integration/course-publication-crash.test.ts | 97–134 loop over 45–54, checkpoint 23–40 and child fixture 18–41 | Keep eight actual process-loss boundaries. File-link through profile alias cleans orphan copy; acknowledged file row, step, plan, composition and change are distinct possible partial writes while old authority remains; in-flight deciding write either exact old or exact new, confirmed full new; former and unrelated history unchanged, no orphan numbered change if old wins, exact version/step/file content after reopen. In-process loss of acknowledgement cases cannot prove this restart contract. |
| tests/integration/course-publication-outcomes.test.ts | 79 injected service normal; 334 known failure pair; 366 unknown persisted/not; 397 late abort | Keep public injected normal E2E (missing→publish→closed unavailable→reopen, two exact text placements, prepared subset) and native outcome boundary. Known failure pair: see AUTHORING-2 to replace duplicated native error enactment only; scope deciding put and retain previously acknowledged file/dependents/history before recovery. Unknown first decision may or may not persist but never reattempt/notify in same opening and preserves exact reopened authority. Late abort within successful native put resolves confirmed, persists new authority. |
| tests/integration/recover-course-changes.test.ts | 73 future-number cleanup, 107 unsafe future, 126 preserve-before-delete, 182 exact authority, 204 generation/scope, 250 reuse recovery evidence, 291 preservation fault, 342 scope table, 399 delete ACK | Keep native 73 cleanup across reopen/number gap including unchanged earlier, unrelated and plan/step/composition version keys. 107 rejects foreign owner or newer version (also blocks other pending slot); 126 in-force bad/null history remains, exact raw above-number backup must ACK before delete; 182 rejects only other course/mismatched addressed authority; 204 missing generation/newer related last place/unscoped change preserve prior; 250 keeps old/damaged-source preservation, reuses exact acknowledged evidence after reopen (no duplicate); 291 known vs unknown preservation refusal, differing raw cannot substitute for exact and no delete dispatched; 342 keep unrelated preservation damage, block same-course newer/unknown owner/conflicting owner/invalid key and retain exact rows across reopen. 399 preserve native `false` acknowledgement case and backend error contract, replace duplicate query-only enactment only (AUTHORING-3). |

### Deletion test-value inventory

Survey pin: `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. Blob identity of assigned tests verified against the pin. Static preparation only; no tests, runtime, tracked changes, or selection. Coverage rows record authored registrations (expanded tables/loops accounted for in each family).

#### Deletion test-value inventory coverage

| Exact relative path | Pinned lines and registrations | Owned behavior and recommendation |
| --- | --- | --- |
| `tests/host/authoring/decide-course-deletion.test.ts` | 72–99 generation, authority checksum, inventory rows; 101–121 first showing course number, generation, missing authority; 123–140 caller missing at entry/after first proof/different call after answer; 142–153 wrong prepared course/session/empty question; 155–174 no-answer text, missing answerer, abort during prepare/answer; 176–182 unsolicited archive without available action; 184–231 pre-start/describe/wait/recheck/closed-queue cancellation; 233–270 newer write completes during question; 272–293 newer/read failure/pending/missing refusals; 295–334 native-shaped list-only showing; 336–349 answer binding question/course/session, unoffered/duplicate/caller target; 351–367 archive availability, external send, operation ID, conversation title changes; 369–401 eligible selected target and stale eligibility. | 13 families. Retain decision-service safeguards: proof drift before displaying, after the answer and under the write queue; non-dispatch/no writes for invalid answers or cancellation; accepted archive intent contains only the chosen still-eligible target. Native-shaped showing test inspects the actual intent received by the writer; question-only tests do not establish that handoff. |
| `tests/host/authoring/finish-course-deletion.test.ts` | 130–141 stop/archive/failure-before-reply and single continuation cleanup, exact file/record/authority order; 143–180 failure at selection/files/records/authority; 182–199 stop failures live (archive not attempted) and startup (cleanup only); 201–213 mismatched confirmation/caller/archive list; 215–237 alien lifetime, unverified/absent decision, cancelled startup and closed queue; 239–247 proof lost after stop; 249–259 continuation reproof; 261–277 mid-archive cancellation with unknown current/not-attempted next; 279–296 queued cancellation; 298–320 store disposal at stop/before cleanup/during selection; 322–331 archive argument wire; 333–355 native active/unknown session/unexpected named/primitive error mapping and one attempt; 357–374 absent/unavailable/cancelled/unreadable facts, no native call. | 13 families. Retain typed-service result, operation order/status and the distinction between invocation cancellation (archive only) and store-lifetime cancellation (cleanup remains pending). Archive binder tests assert Learn decisions and calls; they do not prove the registry itself works. DEL-3 is conditional and touches only the duplicated ordinary success. |
| `tests/host/authoring/preview-course-deletion.test.ts` | 44–67 ordinary course: shared eligible, current/closed/unavailable/unlinked not offered; operations, billing, originals/history and disclosure; 69–111 damaged course: no change number, irreversible/damaged text, no billing claim, diagnostics and selection effects, unsupported archive lists linked non-caller conversations; 113–126 direct `record-newer` and no metadata I/O. | 3 families. Retain ordinary and damaged preview distinctions. DEL-4 covers the exact pre-disclosure refusal duplicated in the real service flow. |
| `tests/integration/course-deletion-decision.test.ts` | 103–134 competing chats; 136–166 durable refusal/one use; 168–221 stale number, authority at same number, newer record, aborted intent, invalid damaged marker ID; 223–304 damaged refusal and independent marker with empty/selected archive, unchanged course, reopened pending proof, read uncertainty, invalidation of changed damaged authority; 306–336 ordinary answer ACK unknown, ordinary deciding ACK backend rejection/unknown, damaged sole marker ACK unknown; 338–405 shared, no longer archivable, caller gone during ordinary answer ACK; 407–450 answer or number changes, caller gone, cancellation while awaiting final facts; 452–475 after answer ACK before staged publication, physical reopen; 477–510 lost answer, newer generation, changed readable authority, damaged authority after initial ACK; 512–545 guard returns false at answer or authority dispatch, unrelated write exception propagation; 547–573 ordinary final authority and physical reopen. | 11 families. Retain the ordinary native writer/reopen and damaged equivalent: regular confirmation is an answer before the last course write; damaged confirmation itself publishes the only deciding record. Retain ordered ACK/guard and error distinctions even when the visible answer looks alike. DEL-1 removes a repeated exception probe; DEL-5 substitutes the pre-dispatch fixture only. |
| `tests/integration/course-deletion-inventory.test.ts` | 82–135 ordinary native DB/file snapshot, metadata, owned only; 175–287 missing/newer generation, newer owned row, foreign envelope at own address and own envelope at foreign address, contradictory single/prefix set-aside keys, fractional version, unparseable owned preservation, shared icon ref; 289–323 proved damage, pending, missing, read exception, placement exception; 325–360 absent subset, moved file, changed file, generation/course/authority/row checksum mismatch; 362–377 older scope cannot prove newer family; 379–396 pending readable authority despite damaged/newer remainder; 405–471 incomplete registry table, mutated registry authority owner, invalid course address, opaque course and confirmation addresses, disappeared or unreadable classified row; 473–566 malformed known-address links stay as owned rows without disclosure, opaque/newer/reference-bearing foreign course, foreign metadata-only icon reference, owned diagnostic and preservation vs foreign preservation; 568–685 damaged marker positive with/without authority, replaced/new links with/without authority, unapproved file, parallel/null/refused marker, readable authority or ordinary confirmation, mismatched generation/checksum/null checksum; 699–728 invalid physical placements (twin, altered or unrecorded final, unknown name, mismatched metadata path/owner), empty other/absent directory, invalid directory ID; 730–766 proved interrupted pair, fake-receipt-backed temp and retired states, missing temp metadata refusal; 768–819 reproof preserves old/new bytes both with and without receipt. | 12 families. Retain compatibility, completeness, foreign references and physical placement proofs. Ordinary snapshot exercises this native capture independently of actual cleanup. Recovery case with real files is not a substitute for precise capture/applicable row classification or reproof. See candidate DEL-2 for making the inspection-only contract observable before pruning the receipt spy evidence. |
| `tests/integration/course-deletion-recovery.test.ts` | 181–254 current generation native persist/reopen/startup, selection before physical cleanup, no archive, retained original/export/foreign course and stamp; 387–418 locked Host resumes genuine legacy scope, ordinary/damaged, before generation 8 promotion; 532–547 owned vs foreign material/version/result; 549–564 ordinary answer without deciding record and unrelated damage survive promotion; 566–587 missing/empty answers in damaged decision block all effects/stamp; 589–615 expired scope/unproved authority/new tables retain old generation; 617–627 detached affirmative marker; 629–650 late material row at scope and retirement rechecks; 652–671 required recovery and post-recovery stamp read; 673–706 generation 7 final damaged-ACK rejected before/after effect and exact restart/stamp writes; 708–774 current recovery: ordinary answer/refusal/unproved legacy-shaped marker/replaced authority/new row/changed row/foreign owner/newer or unknown generation, no effects; 776–799 damaged marker status and no effects after changed row; 801–819 damaged course row absent before marker retirement; 821–859 unknown row-write outcomes before or after actual removal, same-store fencing and reopen without archive replay; 861–881 known safe failure persists in either deciding record; 886–917 unknown final authority ACK with marker absent, both kinds, read/status fence and no retry; 919–949 unacknowledged failure diagnostic fences same open; 951–962 store disposal after damaged row removal in live cleanup; 964–977 missing proved link is retired but not archivable; 979–1003 returned archive failure before cleanup, one acknowledgement, no replay; 1005–1016 deferred continuation after already retired authority; 1018–1036 contradictory ownership at live admission and ordinary answer without authority on later recovery; 1038–1052 unreadable live admission; 1054–1096 file refuses or remains, late unreadable authority, row or diagnostic write rejection; 1098–1116 ordinary partial row cleanup resumes in order; 1118–1129 fresh generation loss after damaged row deletion; 1131–1155 in-memory failure tied to original marker. | 27 families. Keep end-to-end live/persistent/recovery distinctions and distinct provenance/timing of failures. Ordinary native cleanup/startup (181) retains real foreign/original/export evidence; material scope (532) proves three additional owned families against same-ID foreign rows using a controlled store, not a second redundant real integration. The locked legacy Host integration (387) is a different endpoint and compatibility path from current-generation reopen (181). |

Total: 6 exact assigned paths; 79 authored registration families. No assigned standalone support path. Inline enactments are not registrations: the fake queue/ports for the 3 service suites, `withDecisionStore` at decision:86–101, `controlledInventory` and `fileFixture` at inventory:153–173,687–697, `seedPlacements`, `seedPriorDecision`, `controlledFixture` and `promoteWithRecovery` at recovery:156–179,323–385,473–530. The adjacent `tests/integration/fixtures/native-store.ts:12–49` is shared native-store setup/teardown, not a test of the vendor packages; it is consumed by assigned decision:92–97, inventory:91–134 and recovery:197–253,396–417. Comparison paths were also checked against the Survey pin.

### Library and course Agent tools — pinned test-value inventory

Survey pin: `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. At the start of this audit, `git diff --name-status PIN -- packages/learn/src tests/host/library tests/integration/library tests/integration/agent-course-snapshot.test.ts` was empty; reads below use those verified working files. The Survey's `library-client.tsv` points to the contracts, notably LC-1 (Panel/Agent precedence) and LC-3 (distinct pending-deletion collaborators). Static evidence only; no tests, runtime, third-party code or tracked edits.

#### Library and course Agent tools — pinned test-value inventory coverage

Each exact path is accounted for below. A family groups a parameterized registration, not separate responsibilities.

| Exact relative path | Pinned lines / case families | Owned behavior, risk and disposition |
| --- | --- | --- |
| `tests/host/library/course-list-projection.test.ts` | L24–41 four score/progress rows; L43–49 lost pass; L52–60 diagnostic despite score | Keep: below threshold at 100%, equal threshold still continuable, above at 0% still continuable, above at 100% closed; threshold edit preserves score/progress; passing never overrides diagnosis. `library/model.ts` also feeds addressed views; persisted diagnostic tests do not supply a passing score. |
| `tests/host/library/course-record.test.ts` | L74–82 five complete variants; L84–91 local key and composition uniqueness; L105–129 21 strict-shape cases; L131–146 local UUID and standalone shared data schemas | Keep: draft/active/installed/two deleting origins preserve the whole record; local versus source package key, repeated module and malformed UUID. Invalid rows cover omitted nullable, foreign shape, derived approval, incompatible draft/active fields, draft compositions, deletion outside/partial/foreign proof, string plan version, zero composition, non-UTC time, extra description, invalid counting and zero threshold, invalid private-use/non-ASCII language/duplicate variants/extensions, foreign format limits, extra created-origin metadata and checksum. Standalone description/rules and exact material revision/strictness feed authoring/material schemas, not merely a validator vendor. |
| `tests/host/library/course-tool-answer.test.ts` | L21–43 marker and envelope; L46–83 immutable course continuation; L86–108 list cut; L110–145 two Unicode rows; L148–164 noncursor writes/decline; L166–194 unapplied deletion; L196–262 applied deletion; L265–301 cursor authorization/lifetime; L304–357 error budget/allowlist; L360–386 durability; L389–432 actionable/redacted error variants; L434–446 pending cleanup; L448–485 recovery variants | Keep: deterministic noncolliding marker/escaped model-facing data, original snapshot after mutation, text bound, semantic fragments, list offset past end and first omitted item, odd/even surrogate alignment, write readback and different consent outcomes. Applied report retains allowlisted failed sessions as immutable same-chat data; unapplied no-answer and changed-course lead differ; foreign/unknown/expiry at hour/nonrefreshing reads/disposal distinct. Large issue budget, singular count, root/request/section placeholders, exact durability/reconciliation; distinct newer safe/unsafe versions, redacted icon, conflict, unavailable/subagent learner, absent course/module, damage and icon retry. |
| `tests/host/library/course-tool-requests.test.ts` | L31–45 forged consent at two levels; L47–71 list aggregation; L73–108 nested update aggregation; L110–216 invalid dispatch table; L218–260 valid dispatch table; L262–314 model-visible schema | Keep: no dispatch, ordered typed issues, hostile keys sanitized; invalid table: root array, missing request/outer surplus, null request, missing/unknown read discriminant, missing/wrong write discriminant, string list limit, Agent 101/-1 bounds, invalid course-branch cursor/identifier/offset, wrong/missing continuation cursor, update missing patch plus wrong UUID, blank link session/missing role, two invalid language cases, invalid discard kind/id. Valid table: default/read limit 100 with exact 200 Unicode chars, course offset 0, opaque more, explicit null fields, grandfathered/private/script tags, exact padded and max-length text, relative icon, implicit/explicit link targets, canonical discard. Advertised closed branches and nullable language separate from execute-time checks; not Gateway decoding. |
| `tests/host/library/course-tool-visibility.test.ts` | L218–235 success scopes; L237–275 three typed native refusal rows; L277–313 instruction/prompt lifecycle; L315–330 restore rules; L332–352 acknowledged live target; L354–378 restrictions; L380–411 invalid/ordinary native calls; L413–432 continuation; L434–466 tool-skill evidence; L468–504 committed user invocation; L506–538 disable/prompt-withdrawal cancellation; L540–569 late readiness; L571–596 late lookup; L598–608 unavailable lookup; L611–683 classified logs | Keep: exact learned tools, default host/scoped restrictions/unmount; native error code/action for newer, disk-full and unknown; bundled prompt and exact session preparation; declared/linked versus PTC/read-only; acknowledged rather than requested link target; no invalid activation/consent and no chatless operation, good discard/update/link; foreign continuation, own fetch and withdrawal through registry; loader failure/shadow versus expected provider/content, committed event identity/content, late cancellation, restore/unsubscribe/failure. Classification covers abort without warning plus TypeError, RangeError, Error and non-error, and logging sink failure cannot replace an uncertain result or leak details. |
| `tests/host/library/library-changes.test.ts` | L17–55 opening/replay/live; L58–85 three stop routes; L88–101 cancel versus queued; L104–117 four validation rows; L120–172 floor/reset; L175–184 changed lifetime | Keep: order and no replay/live gap; one versus all subscriber settlement; cancellation outranks queued publication and already-cancelled opening; empty and trimmed-empty epoch, negative and fractional sequence; exact retained floor, evicted/null/future resets, caller mutation of cursor cannot change replay, subsequent live progress/library; old epoch cannot be resumed at sequence 0. RPC and Client layer tests don't own this history. |
| `tests/host/library/list-agent-courses.test.ts` | L38–71 defaults and draft search; L73–95 activity + creation + unclamped page; L97–123 pending and problem classes; L125–138 Swedish title/same-title ID tie/exact state; L140–148 unavailable; L150–161 Cyrillic literal search | Keep: Agent page limit 20 and draft null fields; explicit empty page keeps offset; hide pending readable/damaged and confirmed deleting but retain pending newer and unowned profile diagnostics; storage reason passes through. Agent literal Cyrillic matching and locale collation are distinct from Panel search normalization and section/default order. |
| `tests/host/library/list-courses.test.ts` | L15–24 not-open/read-failed; L44–94 canonical active-only page; L97–129 three typed refusal rows; L148–186 four search/filter cases; L189–194 200-character boundary; L208–229 two orders; L234–253 last-page repair; L256–261 in-range; L263–275 empty | Keep: typed validation before one repository read; aggregate negative offset/zero limit/overlong composed query, fractional values, max limit 50; title-only, decomposed and case/Cyrillic equivalence but literal repeated spaces and punctuation; independent section/activity filters, blank/all and no match, unreadable diagnostics unchanged; valid 200 Unicode code points; section order versus activity-only and ID/null ties; offsets clamp after removal/far out, preserve valid offset and hasMore, and reset to zero without dropping diagnostics on empty. Native wire and Agent service tests protect different owners. |
| `tests/host/library/course-agent-wiring.test.ts` | L506–666 composed display/write; L669–806 canonical discard and PTC append; L808–832 lost final authority; L840–875 reused call ID; L877–894 earlier middleware approval (native/PTC); L896–922 five unproved-source cases; L924–963 six ambiguous/foreign results; L965–1002 two cancellation stages; L1005–1058 link restoration and startup effects | Keep: `host/index.ts` and deletion reply admission, not storage/tool framework. Ready/abort/exact live identity/subagent, unrelated locale config not consulted, files containment and link evidence, newer/raw preservation, deletion/error routing, missing opening and no writes. Canonical changed/consequences-changed/no-answer/already-applied outcomes, archive metadata and dispositions; no cleanup on premature/direct/unproved/nonappend/wrong turn/step/sequence/tool/error reply, exactly once on proven append; lost decision prevents both list reads/replay/update. Durable pending versus lost final authority is different; unaffected absent/newer addressed siblings preserved. Reused model ID and earlier approval covered with distinct execution/reply origins. Unproved source rows: different tool, invalid arguments, missing model step, ambiguous model call, substituted model reply; foreign rows: duplicate call/declaration, wrong final token, mismatching step, competing step/execution. Metadata withdrawal before question differs from active question withdrawal; link restore rejects stale/newer/deleting, startup still invokes recovery while excluding pending from unrelated effects. |
| `tests/host/library/rpc-errors.test.ts` | L70–82 list typed input; L99–149 eight step refusals; L151–191 source refusal/return; L194–237 addressed return; L240–259 three invalid IDs; L262–306 six addressed outcomes; L309–357 two persisted cleanup rows; L360–380 watch errors; L383–399 two byte-limited calls; L402–431 three storage states/watch; L434–450 page; L457–520 nine program outcomes; L523–545 early validation; L548–602 program readiness; L605–643 list readiness; L727–740 log privacy; L743–765 drained read; L768–862 open/prefix shutdown | Keep except LIB-1. Code/path/details, independent repository/stream argument forwarding and no accidental envelope; eight step outcomes are required revision, missing course, deleting, diagnosis, unprepared module, missing version, newer version and not-open; source has its own gate and typed view. Invalid empty/malformed/uppercase IDs read neither port; addressed missing/draft/deleting/damaged/newer/read-failed; literal cleanup summary protects private stored text and distinguishes null. Owned cursor error versus unknown throw, multibyte serialized byte limit, three unavailable reasons still permit watch. Program invalid/missing/deleting with and without failure/damaged/newer/route-missing/not-open/read-failed; validation before readiness; cancelled request never reads opening, then new requests recover. Store warn key remains private, in-flight failure versus closed opening remain distinct, both open and prefix races map to typed 503 without streaming; acquired prefix body disposed. |
| `tests/integration/agent-course-snapshot.test.ts` | L111–146 requested module only; L148–182 authority outcomes; L184–232 damaged/newer current pointers; L234–269 two mixed precedence cases; L271–305 two threshold/precedence cases; L307–333 selected-only unsupported metadata; L335–367 draft/offline; L369–439 main link and local diagnostics; L441–497 pending metadata; L499–563 native addressed snapshot | Keep except LIB-2. No unrelated metadata read; unprepared/absent module distinguishable; missing record versus acknowledged pending without row, stored deleting, damaged owner and newer course. Missing/newer plan, inapplicable/unplanned composition and duplicate members; Agent List and Detail prioritize newer over missing plan or damaged composition, and prioritize newer versus invalid threshold where Panel still reports damaged. Draft no plan, offline distinct, unsupported check metadata only on expansion, change/last-place/link redaction and sibling scope, hide pending related course from main/title data. Keep actual Agent Detail temporary-store positive path with exact plan/composition selections and no sensitive text. |
| `tests/integration/library/course-list-snapshot.test.ts` | L121–469 native profile snapshot and mixed rows; L472–533 repeated lesson vs step; L535–558 unavailable; L560–669 classified profile + pending capture | Keep: isolated profiles, confirmed older composition/current plan not staged versions, active course rules not historic plan rules, exact projection and addressed keys, no display-text/file/created diagnostic read; ordinary native Panel List/Detail and Agent List. Mixed native result retains valid, draft and deleting snapshots and distinguishes damaged/newer/foreign owner, invalid key, missing/newer plan, future-plan composition, newer record, unplanned pointer and above-total threshold; unchanged raw data/error metadata, draft doesn't read plan. Two same-address classes reject separate ID collisions; failed store not empty/partial. Agent classified-only raw-data/privacy paths distinguish malformed keys, redacted conversation key, unknown ownership, newer owned record and preservation record; pending-id snapshot is copied synchronously, Panel filter versus addressed pending or read-failed are distinct collaborators. Use Agent service test L97–123 separately for pending filtering rules. |
| `tests/integration/library/diagnostic-projection.test.ts` | L121–156 absent; L159–196 native finished; L199–213 local ID bound; L216–222 two exact answers; L225–296 twenty damaged rows; L299–328 five ineligible rows; L331–375 newer diagnosis; L378–396 one scan; L400–418 three fence-input cases; L421–430 profile stamp | Keep except LIB-3. Installed course gates continuation without diagnostic, not hidden; gets projections without contents/files; native finished-required do-not-know opens with no score. 64/65 IDs and 1/2000 code-point answers; damaged rows preserve raw key and report, including contradictory times/state, empty/blank/oversized/unanswered/missing answers and questions, no premise outcome, duplicate IDs, unknown premise, erroneous observed/correctness/doubt, extra score, nonstring answer time, and key mismatch. Optional finished/incomplete/not-started/foreign/unowned diagnoses cannot open. Newer record wins over damage until valid completion is independently present and remains untouched; scan once and don't gate sibling. Preserve unknown/conflicting ownership versus newer-known owner signals to deletion/write scope. |
| `tests/integration/library/native-rpc.test.ts` | L62–97 install gating; L111–215 owned source fixture/assert helper; L218–471 one composed Client registration | Keep actual generated Client → native RPC registry/Gateway → Learn Host/temporary storage. Independent response shapes for canonical Panel list and addressed/course/program/step/source; open stream and one live invalidation; named current installation match and explicit skip. In-process native transports, not browser reconnect or request decoding type-vs-semantic failure coverage. |
| `tests/integration/library/sidebar-availability.test.ts` | L36–61 exact inventory request/composition/Host-private; L63–82 five version rows; L105–169 native inventory; L171–198 late injection/rejection/disposal; L200–222 five unavailable rows | Keep composition and one ordinary native inventory connection. LIB-4 lowers substitute classification checks only: stable vs prerelease unchecked labels, absent vs empty unknown, arbitrary label suppression; absent/unrelated/disabled/errored/catalog-only unavailable. Mount-owned service lifecycle, exact name, privacy (not remotely registered) and installation availability are independent. |

### Storage / Host test-value inventory (Survey pin)

#### Storage / Host test-value inventory (Survey pin) coverage

Read-only inventory at `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. All 15 assigned working files matched their pinned Git blob before inspection. The worktree HEAD is newer; findings below concern the pinned tests, not Group 1 edits. A registration family here is one authored registration site (including loop/table-generated cases); the counts do not multiply iterations inside a case. Keep means preserve the evidence, not freeze the fixture or select a future plan.

| Exact relative path | Pinned line ranges / named families or support role | Owned behavior/risk and keep or candidate IDs |
| --- | --- | --- |
| `tests/fixtures/storage/course-crash-profile.ts` | 16–67 shared authored payload/IDs; 69–106 initialize temporary native home/stamp and two drafts; 108–136 mount built Host and hand down native test boundary; no registration | Keep fixture. `tests/integration/course-publication-crash.test.ts` and `tests/fixtures/storage/course-writer-child.ts` use the crash profile. Shared data consumers: `tests/integration/course-agent-host.test.ts`, `tests/integration/agent-course-snapshot.test.ts`, `tests/integration/library/{course-list-snapshot,diagnostic-projection,native-rpc}.test.ts`, `tests/integration/reading/{native-course-file-http,source-records}.test.ts`, `tests/host/reading/{course-file-http,program-snapshot,step-snapshot}.test.ts`, `tests/host/library/rpc-errors.test.ts`. Vendor seam in crash fixture times termination around **Learn's** publication; not the ordinary injected-error apparatus in Ticket 19. |
| `tests/fixtures/storage/course-writer-child.ts` | 8–42 standalone process checkpoint, no registration; stages include final-file, native table acknowledgements, deciding authority dispatch before ack, and confirmed publish | Keep. `tests/integration/course-publication-crash.test.ts:21–37,94–131` launches, owns termination and asserts reopened authority, dependent view, unchanged history, and retained/removed files. Never substitute this incident evidence with open/write error mapping. |
| `tests/fixtures/storage/profile-lock-child.ts` | 3–15 standalone lock probe/holder, no registration; IPC waits for disconnect or reports stdout | Keep. Both real lock lifecycle cases in `tests/integration/profile-lock.test.ts:31–85` depend on it. |
| `tests/integration/fixtures/native-course-locale.ts` | 21–59 optional native settings/locale mount and update/dispose, no registration | Keep helper for `tests/integration/course-agent-host.test.ts` only. It establishes a live optional native locale change for Agent behavior, not a standalone settings-library test. |
| `tests/integration/fixtures/native-store.ts` | 12–50 real domain fixture; native hub, selected SQLite, routed facility and reverse dispose; no registration | Keep shared support. See direct consumers below. It is not independently an ordinary smoke and does not justify cloning physical fault tests. |
| `tests/integration/host-service.test.ts` | 671–889 Host activates private tables or unwinds startup (22 rows); 891–938 isolated launcher profiles; 940–983 invalid/conflicting profiles; 984–1048 retry drain (2 rows); 1077–1207 live startup file cleanup; 1209–1229 measured stage; 1231–1418 receipted cleanup; 1420–1446 retire exact pair; 1448–1504 staging failure (7 rows); 1525–1565 no temp open (2); 1567–1592 locked ancestor change (2); 1594–1625 no first byte; 1627–1642 path/linked directory refusal; 1674–1716 profile-bound placement; 1726–1739 exact whole/range; 1741–1751 current eligibility for removal; 1753–1776 read errors; 1778–1795 during-read change (3); 1797–1820 unsafe/mismatched placements (19 families, 51 registrations) | Preserve the composed built Host ordinary path and the full publication/watch/readback path. Keep owned lifecycle, shutdown phase, profile/path proof, and file transitions below; **SH-P1** replaces only incompatible failure construction, plus shared local evidence from SH-P2; candidate is not a removal of Host lifecycle evidence. |
| `tests/integration/profile-lock.test.ts` | 31–50 excludes contender/other profile/orderly release; 52–85 retained sidecar after forced termination; 87–90 acquisition failure vs contention (3 families) | Keep one ordinary real lock/contender path, including independence, idempotent release and lock-only sidecar; preserve distinct crash/restart/inode retention. **SH-P10** moves only the missing-directory error stimulus to a substitute; it is not the retry-drain test. |
| `tests/integration/startup-recovery.test.ts` | 8–50 applicable slots and handoff; 52–66 unknown generation and cancellation (2 families) | Keep. Independent order deletion → per-course recovery/refusal → finish → stop → list → capture. Refused course excluded, successful one allowed; uses captured candidates under the same lifetime, skips late candidate, no post-abort cleanup. Missing generation performs no aborting step; cancellation from a running step stops later technical writes. Ticket 24 should only adapt fixture shape if needed; Host cases test activation/wiring, not this whole isolated schedule. |
| `tests/integration/storage-generation.test.ts` | 25–46 locked fresh creation/reopen; 58–97 future/unreadable/missing; 99–115 old-to-lower-supported advancement and same-stamp metadata retention; 117–142 classified-ownership/layout fences; 144–201 last-place versus course damage (5 families, 7 registrations) | Keep fresh real persist/reopen, restore independent generation `8` assertion (**SH-P9**, Ticket 06). Keep future `2.0.0` as newer with a future table, string generation `'2'` unreadable, absent generation missing: no cleanup/mutation and no rewrite of raw stamp, compatible record or unknown table across reopen. Keep explicit 1→2 historical stamp transition vs same generation preserving metadata. Keep table layout and unknown-owner vs unreadable-course distinctions; last-place damage alone permits a mutation while a damaged governing course record does not. No count/timeout/gate changes to the historical digest check. |
| `tests/integration/storage-last-place.test.ts` | 83–93 exact repository reopen; 95–132 classification; 134–153 unavailable repository; 155–186 preserve before active write; 188–243 late abort/observer; 245–279 no dispatch; 281–304 cancel after preservation; 306–369 unsafe replacement; 403–437 logs/sink (2); 439–480 diagnostic correlation creation failure; 482–513 read failure; 515–566 ordered failures (4) (12 families, 16 registrations) | Keep real last-place repository reopen and preservation/confirmation/reopen evidence. **SH-P5** reduces only the open failure construction. **SH-P7** preserves read refusal without unit instrumentation. **SH-P8** preserves ordered failure matrix at the owned native table boundary. Other cases follow the distinctions below. |
| `tests/integration/storage-medium-errors.test.ts` | 29–45 unreadable medium, 47–59 incompatible version, 94–114 malformed diagnostic (nine rows), 116–140 unsafe/unmatched diagnostic (nine inputs inside one case) (4 families, 12 registrations) | **SH-P2**, **SH-P3**, **SH-P4** replace physical failure construction but retain exact public open error, narrow safe diagnostics and positive/negative key validation; retain the existing synthetic negative table rather than deleting sanitized `malformed-medium` proof. Ordinary routed native opening remains in the composed Host. |
| `tests/integration/storage-record-reads.test.ts` | 18–21 newer-release advice; 23–56 raw native reopen; 58–213 strict records in occupied slots (3 families) | **SH-P11** deletes only the identical helper advice case; exact advice survives at the owned dependent error. Keep one native raw-schema/domain roundtrip: own domain `dsh_learn`, version `1`, raw `null` ≠ absent, preservation of inert own names/raw JSON rather than letting validation strip content (`native-domain.ts:7–10,22–44`). Keep strict reader classification/translation and full raw reread: current, absent, malformed owner/key, occupied `null`, mismatched key/body owner, valid older translation, failed-translation return/throw, no translator, future version, invalid scalar version, profile vs unknown scope; warnings and typed `record-{damaged,newer}`. |
| `tests/integration/storage-record-writes.test.ts` | 34–107 strict guards and unrelated-course write; 109–170 disk-full, known backend refusal, unknown/quarantine and fresh reopen (2 families) | Keep ordinary real guarded writer roundtrip at :34–107: invalid extra field, mismatched course, occupied damaged governing row, future record, missing generation, no deciding put on refusal, visible state only after confirmed write, immutable existing row ownership, fresh domain persist/unchanged wider records. **SH-P6** replaces vendor-specific fault generation; retains distinct error, quarantine and reopen contracts. |
| `tests/integration/store-readiness.test.ts` | 5–11 concurrent known failure; 13–19 shutdown vs late route teardown; 22–45 stale dispatch (5), 47–60 unavailable dispatch (2) (4 families, 9 registrations) | Keep. Owned distinctions: owner close, gate revoked, gate missing → `not-open`; route close or missing binding → `route-missing`; already unavailable (`not-open`, `route-missing`) must not resolve store or dispatch; late route teardown must not override owner shutdown. The Host's retry/route tests verify composed exposure and lock release and do not replace these between-readiness-and-dispatch windows. |
| `tests/integration/stored-text.test.ts` | 82–135 inline/file boundary; 141–162 checksum/length; 167–186 unknown generation; 188–203 missing/altered bytes (2); 205–242 acknowledgement (2); 244–303 immutable dependent content; 305–333 lost final text; 335–359 exact prepared reference; 361–396 invalid/exhausted/cancelled (9 families, 11 registrations) | Keep; the stage and whole-file cases in Host are **not** equivalents. Owned details below. Preserve native persisted length/code points, independent checksum, verified reference and exact readback. |

##### Host matrix and file assertions

- `:680–689`: built ordinary migrated store (real wired open, table inventory, preservation diagnostics, read/write, no cross-scope mutation) is the routine integration. Built future (`5.0.0` advice), missing and damaged stamps keep compatible reads, refuse writes, and do not change stamp or records; fresh has no diagnostics and is stamped. Source ordinary also remounts a damaged inventory with warning scope/count; source missing/damaged repeat stamp policy at the source entry, but are left retained: source and compiled entry are explicitly exercised and the audit did not establish that one entry can cover the other's failure wiring. Three incompatible rows (built, source, source interrupted during open) use vendor version seeding; only their construction changes in SH-P1.
- `:690–697`: source interrupted while real open settled, while rejected open acknowledgement is held, and after stamp put but before acknowledgement are distinguishable (store ownership/release/stamp). Confirmed and refused interrupted-change cleanup verify the first course's eligibility and unaffected second course; disposal while the recovery acknowledgement is held is a distinct shutdown window. Built publication `drain` waits before final lock release even with acknowledged native data; `observe` asserts no pre-ack event, one confirmed publication, same-course reentry exits the queue (`course-changed`), first cursor event and stream closure on disposal. Both reopen exact authoritative rows and owned bytes; observer error does not decide the course. Prefer `observe` as the meaningful composed E2E; preserve drain separately.
- `:698–701`: safe orphan removal vs each unavailable Agent-record inventory (`conversation_links`, `learner_profiles`, `confirmations`) protecting the affected course only; one also proves its conversation key stays out of warnings. `:263–291` covers nine distinct governing table bindings (courses, plan versions, compositions, step contents, files, course changes, conversation links, learner profiles, confirmations), row preservation, unrelated-course mutability and global refusal on unknown ownership. A test of one table cannot catch omission/miswiring of another.
- `:891–983`: isolated profiles (spaces/Cyrillic, fresh versus an existing WAL, one-shot freshness, no fallback to foreign facility, route timeout/add/remove/rejoin). Invalid-context matrix keeps Host/public Remote mounted, rejects inside/outside aliases, linked private store, mismatched/invalid/reserved profile names, conflicting provided gate, null/relative home and missing/relative/nonprofile path, does not own the failed lock, and does not remove a foreign gate. `:984–1048` asserts no timed retry before 5,000 ms or spontaneously at the boundary, one demand-driven attempt for concurrent waiters, never fresh after failure, gate removed before dependent drain, lock held until drain, closed readiness. Success/owner disposal and failure-triggered drain are distinct.
- `:1077–1207`: inventory capture versus live reference recheck behind queue. Remove verified safe staging, paired temp/final and acknowledged unreferenced metadata only after both names are gone; retain preexisting preservation ref, queued newly live ref, modified/replaced/new candidate, directory entry, unproven final, mismatched pair and stray links; vanished is tolerated. The source also seeds unmanaged directory/manual names, but pin does not separately assert each seeded unmanaged entry's survival; do not treat them as independent proved cases. Agent-record startup matrix checks composition, not this per-file ownership proof.
- `:1231–1418`: no cleanup on unreceipted or partially/invalidly receipted contents, copied receipt against another candidate, changed row, acquired reference, renamed receipt, added foreign link, same-byte replacement or post-capture identity change. Hand-off one: final removed, temp/receipt/row survive interruption; resume retires exact temp and row. Hand-off two: bytes removed but row deletion failed, receipt persists; retry after missing/detached receipt and acknowledged metadata removes receipt only when proven. Stale candidate cannot write a receipt or remove final/row. Keep distinct from whole-course deletion and publication crash.
- `:1209–1229,1420–1504`: ordinary real staging of multichunk bytes checks independent digest and byte size, generated names instead of display metadata, final/temp success, and no DB metadata row; retirement failure leaves reading intact, missing final or replaced temporary cannot authorize unlink. Seven fault rows: source stream failure, simulated disk-full (`ENOSPC`), inability to prove the descriptor, changed directory, replaced inode, wrong size, same-length corruption; no final publish or foreign unlink, ambiguous same-name/unproven candidates retained. These already simulate owned callback/stream failures or filesystem observations; do not substitute the separate SQLite error classifications or drop the size-versus-digest split.
- `:1525–1642`: absent locked store before open vs course-root replacement between path prep and open; different late replacement after descriptor creation but before the first byte; profile and store are independently pinned ancestors before course path creation. Course ID rejected independently of a linked directory, with no external byte changes. Preserve exact stage distinctions rather than merging rows that happen to expect the same reason.
- `:1674–1820`: unbound metadata compile/runtime rejection and cross-profile proof failure even with identical IDs/bytes; whole/range/remove rejected against the wrong profile, with positive same-profile reads/removal. Exact byte offsets through multibyte text, old-size refusal before range, negative/fractional/out-of-range offsets. Owned removal needs live eligibility; its display/source name cannot choose the deletion target. Full-read damage, denied open versus missing-at-open, genuinely missing file, non-file, missing directory; async range short read/growth/replacement rejects partial bytes independently of pre-open size. Read/remove both reject path escape, invalid/mismatched course and wrong inode/linked ancestry without touching external bytes.

##### Last-place and stored-text distinctions

- Last-place `:95–132`: missing vs raw occupied damaged/invalid key versus newer version; exact metadata-only startup reports once, repeated reads do not emit again, raw rows unchanged. This tests `last-place-repository.ts`, unlike generic reader snapshots. `:155–186`: independent real set-aside and reopen; cannot dispatch deciding put while preservation acknowledgement is held, and mutation of caller's object cannot change the confirmed record. `:188–243`: acknowledged deciding put survives late abort and throwing observer; exact domain/table/key/event value once, later replacement still works, reopen and preservation verified. `:245–279`: pre-abort skips prepare, thrown prepare is propagated, in-prepare abort skips both puts; previous record active and no preservation after reopen. `:281–304`: abort after preservation has opposite durable effect—set-aside exists but deciding put is absent.
- Last-place `:306–369`: no implicit preservation approval; invalid key, extra field, mismatched owner and invalid time; unknown generation and newer row refusal; no repair by substituting unrelated `courses` or malformed plan-slot data, no overwrite of occupied preservation key even when that value is `null`. Keep raw original/newer/damaged authority and exact original preservation rows on reopen. `:403–437`: normal/throwing log sink outcomes and independent correlation for confirmed vs cancelled, no hidden second put, confirmed durability. `:439–480`: failure to generate diagnostic correlation is a different control flow and leaves confirmed/cancelled/thrown-preparation outcomes intact with no logs.
- Stored text `:82–135`: 2,000 vs 2,001 Unicode code points including BOM, astral symbol and accented character; 200-point excerpt and fixed digest; exact original text survives actual reopen and invalid lone surrogate refuses. `:141–162`: independently bogus reference length and checksum, missing file row and occupied unreadable file row. `:167–186`: generation missing blocks before directory/row creation. `:188–203`: missing or altered **bytes** after file metadata exists returns typed whole-text error, never falls back to excerpt; not identical to missing metadata. `:205–242`: complete final and temp visible before native metadata dispatch outcome, no early exposure, both accepted and refused are observed; refusal preserves staging and gives `backend-error`.
- Stored text `:244–303`: occupied version skip and unrelated owner not inflating next version; native metadata then dependent record acknowledgement order, no course authority write, unchanged occupied slots and two distinct full texts after reopen. `:305–333`: bytes lost after file acknowledgement blocks dependent put; `:335–359`: caller mutates reference during prepare, persisted ID remains verified ID. `:361–396`: invalid step/timestamp and pre-start versus mid-preparation cancellation prevent new row; maximum safe integer key cannot wrap or overwrite. These are storage/authoring state transitions and digest/reference evidence, not tests of Node's UTF-8 implementation or of the hash primitive.

##### Native fixture consumers

`tests/integration/fixtures/native-store.ts` serves `tests/integration/{agent-course-snapshot,course-agent-host,course-agent-records,course-agent-update,course-conversation-link,course-deletion-decision,course-deletion-inventory,course-deletion-recovery,course-file-references,course-files-downgrade,course-metadata-publication,course-publication-outcomes,host-service,recover-course-changes,storage-generation,storage-last-place,storage-medium-errors,storage-record-reads,storage-record-writes,stored-text}.test.ts`; `tests/integration/library/{course-list-snapshot,diagnostic-projection,native-rpc}.test.ts`; `tests/integration/reading/{native-course-file-http,sample-course,source-records}.test.ts`; `tests/fixtures/storage/course-crash-profile.ts`; `tests/host/reading/step-snapshot.test.ts`. Its `Context` type also goes to `tests/fixtures/sample-course/reading-fixture.ts` and `tests/integration/fixtures/native-course-locale.ts`.

### Practice test-value inventory — planning evidence only

Survey pin `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. Working tests, direct practice source and tracked archive assets checked against it with `git diff --exit-code`; no tests or payloads executed. Paths and case ranges below refer to that pin. `Keep` is the default unless an exact candidate is supported; no changes selected here.

#### Practice test-value inventory — planning evidence only coverage

| Exact relative path | Pinned lines and case families | Owned behavior and recommendation |
| --- | --- | --- |
| `tests/host/practice/check-run.test.ts` | 23–41 unknown pin; 54–61 archive paths; 65–148 Go/Python/TS create; 150–220 report/deadline matrix; 222–235 late callback; 237–311 ordinary-deadline racing observations; 313–335 fixed receipt negatives; 337–365 late drain and OOM axis; 367–382 create failure with/without stop; 389–418 input rejection; 420–446 TAR shape; 448–480 admission after failed termination. | Keep unknown pin optional vs required, absolute/parent/nonportable separators, complete per-language pinned create args and caps, exact report/stderr and overflow, absent vs malformed vs OOM vs explicit stop vs attach failure; unproved, ordinary, fixed and foreign deadline results have different evidence. Preserve natural-exit-before-callback, ordinary preinspect exit/running notification/OOM/eligible stop/unconfirmed drain, fixed ordinary-vs-other-run denials, late stop rejected after natural exit with/without OOM, create failure and already-requested stop, invalid slug/file-directory collision/count/inode/encoded/decoded/no solution with no driver, empty/nested/100-byte name/block-aligned TAR, no remove and busy on failed stop. PRAC-2 makes the existing decoded boundary more exact, not optional. |
| `tests/host/practice/container-run.test.ts` | 11–16 workspace immutability; 44–58 basic execution; 60–101 delayed confirmation and ceiling clamp; 103–133 stop before confirmation/running/past deadline; 135–147 failed termination; 149–160 removal fails after stop; 162–174 stop before create returns; 176–184 invalid time/absent container ID. | Keep. Trial `ContainerRunner` has its own bounds/start/cleanup wiring; delayed start does not consume quota, upper time/memory clamps and lower memory-swap are tested, foreign and repeated stop refuse, time beats overdue stop; failed stop keeps busy but failed remove after inactivity does not, late create cleans without start, invalid request and missing ID fail at different stages. Frozen nested workspace values prevent mutation of shared configuration (not a vendor guarantee). |
| `tests/host/practice/docker-check-adapter.test.ts` | 24–62 exact full-ID conditional projection; 64–71 native OOM; 73–83 ID, installation (other/null), run (other/null); 85–92 alias-only recheck; 94–100 invalid expected ID/marks; 102–108 contradictory lifecycle; 127–144 lost create exact recovery; 157–163 concurrent create; 165–173 unknown retry; 175–186 foreign/ambiguous/preexisting; 188–197 args absent/missing/duplicate/empty label. | PRAC-1 for alias-only recheck. Keep owned inspect format and no projection on alias, OOM independent of exit 0, invalid marks/observations and contradictory state; lost-create command order, exact re-observation, no concurrent or repeat create, distinction between unknown and already existing, and no invocations on bad owned arguments. |
| `tests/host/practice/docker-check-cleanup.test.ts` | 85–102 exact cleanup; 104–133 ordinary exits 0/143/137; 135–158 fixed stop event orders/statuses; 160–182 fixture/finish evidence; 184–221 missing/ambiguous/malformed events; 223–230 absent; 232–236 already exited; 238–258 in-flight start after rm refusal; 260–280 pending start (confirmed removed / still present); 282–291 changed ID/installation/run × stop/remove; 293–304 four invalid targets; 306–321 post-stop reinspection table; 323–333 active/contradictory removal; 335–339 ambiguous list; 341–350 still listed; 352–397 scripted inspect/stop/remove failure cases. | Keep. Ordinary inactivity never claims causality by exit code; fixed evidence allows TERM exit and TERM+KILL exit with both valid stop/die orderings. Negative fixture rows cover natural exit, OOM, finish before dispatch, absent metadata, wrong executable/missing or incomplete args/wrong run/wrapper; events independently cover empty ACK, missing die/stop, exit mismatch, duplicate signal/stop, outside window, wrong ID/installation/run, invalid JSON/non-array/time and command failure, all bounded to their exact requested container. No mutation for absent/already-exited/invalid targets (short ID, wrong kind, missing run, other installation), changed owner at either operation, or ambiguous inventory; after ACK, active, missing, changed ID/installation/run are not confirmation. Removal requires inactive, consistent observations and confirmed absence; inspect, stop, remove errors preserve outcome and type failure. Distinct from service orchestration and trial runner. |
| `tests/host/practice/docker-check-streams.test.ts` | 37–67 observe before attach; 69–87 missing/wrong ID/installation/run/already-running refusal; 89–107 CLI status not lifecycle; 108–128 process/stdin/stdout/stderr abort; 130–154 terminal absence/foreign/no code/invalid code; 175–185 oversized input; 187–216 exact report/stderr overflow/report overflow with and without OOM. | PRAC-2 for 175–185, which tests an upstream check-input gate rather than attach. Keep attach arguments and ordered start/exit before drain, stream mapping, failure on each stream and process, failed terminal confirmation distinctions, full TAR delivery with actual stream substitute, bounded independent stdout/stderr and authoritative OOM when report also overflows. |
| `tests/host/practice/go-runner-reports.test.ts` | 21–40 archive loader (no registrations; same file consumes); 43–64 nine diagnostic rows; 72–102 nineteen executed-case rows; 104–118 Go limits; 120–130 post-panic IDs; 132–148 stdout/diagnostic separation and output cap; 157–165 exit-code and control/path cleaning; 167–191 multiline panic grouping. | PRAC-4 for four short-circuit OOM archive rows; keep time. Retain the nine independent archive rows `both-files-error`, `correct-module-index`, `missing-function`, `package-init-panic`, `syntax-error`, `tests-broken`, `tests-missing`, `type-error`, `wrong-signature` for now; equal attribution labels do not establish equal raw diagnostic shapes. Executed-case rows `correct`, `correct-empty-cache`, `deferred-output`, `deferred-output-wrong`, `exception-all-tests[-2]`, `exception-last-test`, `exception-one-test[-2/-3/-empty-cache/-taskids]`, `exit-one-test`, `exit-zero`, `hidden-output[-wrong]`, `long-output`, `stderr-output-wrong`, `wrong` are evidence of executions and order, not runner executions in the unit test. Do not equate equal marks without inspecting saved report bytes. Keep exact IDs, output splitting/capping and cleaning. |
| `tests/host/practice/local-docker.test.ts` | 20–33 rejected TCP/SSH/named pipe/unknown/empty; 35–64 selected Unix endpoint. | Keep. Owns rejecting unverified endpoints after context lookup, and pinning info/command/attach to same local host while forwarding signal; does not test native Docker. |
| `tests/host/practice/owned-cleanup.test.ts` | 47–80 kind × marks plus validation; 82–92 inspect/stop/remove failures; 94–123 race at stop/remove; 125–134 restart outcome. | Keep. Container/image/volume/directory × own/foreign/missing mark; wrong/empty ID, wrong/missing run, wrong kind, empty installation; stop only exact container, exact removes across kinds; failure type plus retry/idempotence. Race table substitutes change in ID/kind/run/installation/missing mark at mutation boundary and verifies the caller still passes original identity, not merely fake no-op; actual adapter mutation refusal remains in docker-check-cleanup. Restart keeps saved evidence or reports interrupted rather than inferring success from exit 0. |
| `tests/host/practice/python-typescript-reports.test.ts` | 24–43 archive loader for this file; 45–82 language/outcome table; 87–107 diagnostic version/phase/source; 109–122 limits and early exits; 131–148 bounded precedence/generic pin; 150–167 official root stripping with tests vs solution; 169–181 unicode truncation and sanitation. | PRAC-5 and PRAC-6 for same observed OOM rows. Retain Python `correct`, `deferred-output-wrong`, `exception-all-tests`, `exception-one-test`, `exit-one-test`, `hidden-output[-wrong]`, `long-output`, `recursion`, `shared-state-wrong`, `solution-assert`, `wrong`; TS `correct`, `deferred-output[-wrong]`, `exception-all-tests`, `exception-native`, `exception-one-test`, `hidden-output[-wrong]`, `long-output`, `missing-function`, `recursion`, `tests-broken`, `wrong`, `wrong-signature`; same marks not proof of same report markers. Keep Python import exception/missing function/syntax/broken or missing tests and TS both-files/import/syntax/tests-missing/type error, exact phases/sources/text and schemas v1/v3. Keep time across both here unless archive flags are independently read; Python missing report vs TS invalid report and TS heap without OOM remain distinct. Keep root/control stripping, precedence, output cap by code points. |
| `tests/host/practice/runner-active-wait.test.ts` | 38–52 foreign after exit; 54–95 delayed termination then action. | Keep. Unconfirmed ownership fences both check and inactive removal action without falsely reporting cleanup failure or mutating; while waiting for confirmed termination and through the exclusive action, new check and concurrent action blocked, then admitted. Distinct from ordinary container runtime failure and persistent restart journal. |
| `tests/host/practice/runner-change-state.test.ts` | 62–71 storage round trip/foreign; 73–96 interruption/committed variants; 97–136 invalid state table; 138–149 raw unsupported/corrupt; 150–158 unreadable; 159–169 ENOENT under non-directory; 170–184 replacement/confirmation faults; 185–192 refuse before creating. | Keep. Real owned store contract and exact bytes: invalid envelope scalar/private key/string version/empty owner/nonarray changes, invalid entries null/numeric or bad IDs/wrong or obsolete step/request token/shape/unsafe reasons/duplicate ID or competing running changes; invalid qualification null/duplicate/architecture/emulation/digest/limits numeric type and range/unsafe reasons/invalid state or timestamp/error verification; obsolete proof fields refused. Unsupported generation vs malformed JSON/UTF-8/oversize vs unreadable directory/parent; ambiguous child lookup refuses write, rename vs readback failures differ, and oversized/invalid proposed writes create nothing. Higher-level recovery must keep independent failure ordering/continuity. |
| `tests/host/practice/runner-check-discovery.test.ts` | 14–40 exact owned filter; 42–49 empty `known`; 51–55 absent mark; 57–77 invalid list; 79–94 invalid inspect. | Keep. Owns list projection/filter and no inspect on foreign/no mark, genuinely empty vs error/malformed JSON/blank/incomplete/short ID/missing run or owner/duplicate ID or run/over-cap (33); no partial success after absent/changed ID/owner/run, malformed or failed inspection. Unknown is not absence. |
| `tests/host/practice/runner-outcome.test.ts` | 21–36 time/stop/OOM precedence even at zero budget; 38–59 missing/one-over/exact × exit 0/9; 62–87 invalid raw evidence; 89–123 v2 normalization; 125–134 generic archived empty lists. | PRAC-3 for generic archive empty-list reruns. Keep hard precedence and nonzero exit independent of report, exact raw boundaries, invalid UTF-8/JSON/archived partial TS/null/scalar/array/version/status/tests/message and bad test record/task ID types (string/fractional), and independent v2 optional/mapped fields. |
| `tests/integration/practice/runner-change-replies.test.ts` | 38–62 fake peer/client helpers; 64–66 nested success; 68–78 deadline margins; 80–96 reasons; 98–113 live coordinator helper; 115–140 typed thrown failures; 142–157 stop then late failure; 159–178 malformed replies; 180–185 non-PUT 202; 187–195 terminal PUT statuses; 197–209 incompatible errors; 211–223 valid errors; 225–242 raw response decoding. | Keep. Fake peer over native path validates independent change record, default/750/30,000 wait plus 10,000 margin and PUT/POST defaults; exact whitelist vs legacy/trial/raw/mixed reasons. Exceptions (`PinnedDownloadError` × three, same string in ordinary `Error`, raw error) are not a returned failure status; stop wins over late typed throw. Matching ID, allowed kind/step/state, required/forbidden fields, reason/control shapes, terminal vs running PUT, GET/stop non-202, typed error code/status/method and privacy all distinct. Preserve raw malformed JSON/UTF-8 and streamed excess on change response, not same as status or inbound request semantics. |
| `tests/integration/practice/runner-changes.test.ts` | 46–103 native change flow; 105–125 two returned late failure reasons; 127–150 stopped install versus non-stoppable removal. | Keep authenticated end-to-end admission/observation flow: independent typed unknown-profile/no-space, same-ID idempotence despite altered request (otherwise invalid profile), other-ID busy, zero/short/maximum/over-limit wait and change-ID visibility. Progress that repeats same step or equal results does not release wait; changed step/results and terminal completion do. Returned digest/control reason follows a different branch from typed throws. Repeated stop is stable, removal at mutation phase refuses stop, and late removal rejection is sanitized. |
| `tests/integration/practice/runner-dispatch.test.ts` | 60–67 authenticated raw PUT; 69–99 GET/stop and route/auth/body refusals; 106–128 invalid body table; 130–147 size request; 149–163 size response. | Keep. Independent raw method/path/status/payload dispatch vs cooperating client/server E2E; absent/wrong auth, unrelated path, invalid ID, wrong method, query shape and bounds, GET body. Body rows include malformed UTF-8, unknown/legacy kind, empty/null/scalar/empty object, surplus/forbidden fields and missing/nonstr/empty profiles without handler invocation or echo. Incoming exact bound and declared/streamed early overflow differ from outgoing UTF-8 byte limit and typed serialized response; do not merge request and response. |
| `tests/integration/practice/runner-engine-status.test.ts` | 16–49 Engine status live IPC; 51–78 exact three shipped pins/baselines and platform matching. | Keep. Engine substitute proves only info requests (six: empty available, version change, non-Linux, command failure, malformed and incomplete info). Native IPC status publishes updated Engine version but does not touch images or qualification. Policy owner asserts exact supported list/order, credentials-free environment, measured per-language limits/native arch/no emulation and platform/arch ineligibility; exact create-wire args in check-run are a separate consumer. |
| `tests/integration/practice/runner-install-profile.test.ts` | 49–110 12 pull rows; 112–155 aborted pull; 157–180 three post-pull Engine observations; 182–222 failed vs stopped create; 232–339 fake Engine/control script; 341–381 control progress/stop; 383–416 six controlled observations; 418–448 natural exit; 450–532 six observations, late qualification and TS/Python distinction; 534–554 four preparation failures; 556–563 invalid inherited token. | PRAC-8 for 556. Pull rows keep disconnected, exact digest with/without daemon prefix, local no-space, wrong digest, remote no-space, conflicting/truncated/unknown text, signalled/negative status and process error; only exact pinned image/platform is pulled and sanitized reason published under same accepted ID. Stop aborts pull with no cleanup and preserves terminal state; differently supported Engine after pull (OS/arch/unavailable) prevents entering controls. Distinguish cancellation during create and after attach, first control absent report vs stopped, no spurious start, control statuses and ordered cleanup, natural exit without causal stop must not qualify time control, only selected profile after six observations, TS observed OOM vs Python language MemoryError/exit alone, live Engine version change independent of existing readiness. 534–554 contrasts missing info/empty version/unsupported architecture/unknown profile and forbids launch. |
| `tests/integration/practice/runner-ipc.test.ts` | 37–43 authenticated status with wrong/absent endpoint; 45–69 raw auth, query and body restrictions; 71–81 status deadline; 83–90 Unix/Windows address cases; 92–98 invalid handoff. | PRAC-7 for address cases, PRAC-8 for invalid handoff. Keep ordinary real authenticated status round trip, wrong token/absent socket client mapping, independent no-token and wrong equal-length token/non-approved query/declared/chunked status body no echo, and owned 2-second deadline (the separate status non-success test checks early rejection before timeout). |
| `tests/integration/practice/runner-listener-lifecycle.test.ts` | 31–50 live private fallback; 52–76 drain-before-dispose; 78–103 bind failure. | Keep. Proper private fallback includes base, byte cap, private mode, authentication and directory cleanup; actual listener must wait for in-flight response and preserve unrelated sibling; real bind refusal cleans just the prepared directory, leaves a second bound listener available. These are our lifecycle semantics; the injected obstruction merely produces a native refusal. |
| `tests/integration/practice/runner-native-product.test.ts` | 40–53 opt-in; 59–209 preflight/qualify and cleanup operational fixtures; 211–307 seven offline failure cases; 309–336 inventory/inert fixture helpers; 338–440 opt-in foreign-preserving removal; 442–500 opt-in Python qualification. | Keep. Explicit approval and preflight reject inexact flag/missing identity. Offline fixture harness: lost put, failed poll, unconfirmed stop, residual inventory, definite busy recovered, bounded persistent busy, ambiguous internal failure after definite busy; asserts one stable separate removal ID, bounded safe retry, cancellation/read order, no scope deletion without confirmation, preserves original failure, and releases listener. The ordinary actual Docker connection/meaningful E2E is Python as first native profile: measured pin, six project controls, typed readiness then cleanup; keep separate existing removal observation for exact-owned removal with a real separately owned `created` object left intact, same container/image/volume baseline, no claim of separate image test. Both remain opt-in, not executed or recommended as routine vendor tests. |
| `tests/integration/practice/runner-private-handoff.test.ts` | 29–40 short fallback naming/mode/bounds/idempotence; 42–55 failed owner startup and too-long path; 57–70 preserve replacements/contents; 72–84 Unix primary without binding; 86–89 Windows address; 91–132 rotating credential and real child descriptor; 134–143 failures writing record; 145–176 inherited pipe faults. | PRAC-7 merges cross-file overlong and pipe checks here. Keep direct primary re-disposal/sibling, native fallback naming/private byte limit/re-disposal and distinct actual listener fallback, directory replacement and non-empty referenced file preservation, and composition with actual child only through descriptor 3 (rotation, stored scope/shape/ack, no credential in child command/env, closure and equality via digest). Preserve unacknowledged/rejected fake service writes and missing/closed/failing/malformed write plus read failure with safe diagnostic and pipe destruction. |
| `tests/integration/practice/runner-recovery.test.ts` | 112–141 platform mask; 143–198 startup cleanup; 200–276 remove-all fence; 278–388 residual retry; 390–428 selected-removal scope; 430–472 durability; 474–512 no storage; 514–554 accepted ID replay refusal; 556–581 restart with no pending creation; 583–601 invalid run associations; 603–609 orphaned pending mark; 611–654 stop before dispatch; 656–688 journal failure; 690–719 empty after unknown create; 721–770 recovered exact create; 772–793 failed/stopped persistence; 795–815 invalid qualification metadata; 817–839 corrupt startup/in-flight state; 841–852 retired proof fields; 854–948 fixture; 950–980 durability of mismatch; 982–1042 qualify/restart/remove. | Keep. Stored profiles masked/restored for wrong arch/OS without launch. Startup exact/unlinked and linked removes then clears association; changed/unknown fence. Remove-all exact/changed/unknown/uncertain disappearance/write uncertainty plus status, same ID and admission guard. Selected cleanup live/restart/already absent preserve other profile; owned unrelated vs foreign vs unknown distinguish no action/exact refusal/removal. Removal and published profiles change atomically on confirmed, not unconfirmed write; without storage still fail closed after unknown create. Lost ID retries do not replay, new ID exclusively pulls pinned image; restart downloading vs control-runs without pending mark is not unknown create. Invalid associations distinguish nonlist/row/arity/ID/profile/duplicate ID versus orphan pending mark. Stop before dispatch, failed journal pre-dispatch, confirmed exact recovered create and empty inventory after unconfirmed create test distinct durable fences. Failed/stopped terminal records persist; invalid ID/pin/arch/emulation/limits/reason retains bytes; corrupt live state blocks all requests and restart; obsolete proof fields rejected before Docker. A confirmed mismatch can replace ready state only for selected profile; unconfirmed cleanup preserves it; verified TS survives restart/version changes byte-for-byte, with no requalification work, then owned removal and denial after unresolved cleanup. |
| `tests/integration/practice/runner-status-response.test.ts` | 40–53 non-ok header; 55–72 declared/streamed +1; 99–108 exact UTF-8 nested v1; 110–147 invalid shape/encoding. | Keep. Rejects non-success without waiting on body, not the normal two-second timeout. Exactly-at-limit multinational bytes versus declared or streamed overflow. Table separate invalid top-level types and fields/version/legacy proof, Docker type, profile list/record, limit type/non-finite/negative, count type/fraction/negative, change ID, malformed JSON and UTF-8. Uses substituted peer to isolate client mapping; different input/output contract from server change dispatch. |

### Panel, Client and installed-browser test value

#### Panel, Client and installed-browser test value coverage

Survey pin `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. All 25 entries of `panel.paths` individually matched pinned Git blobs; `HEAD` was checked but not used as the pin. Direct comparison sources under `packages/learn/src/client`, Host entry, selected Host/packaging comparators and stand scripts showed no diff against the pin. Current Task 71 ticket 17 is separately identified as upcoming, not part of the pin. Documentation-only; no browser, tests, stand, profile or product changes. Candidate IDs refer to proposals only.

| Exact relative path | Pinned lines / registrations or support role | Owned requirement/risk and disposition |
| --- | --- | --- |
| tests/client/axe.ts | L1–12, no registration; accessibility helper for `panel`, `lesson-frame`, `program-page`, `step-material`, `step-source-image`, and library `about-content`, `about-navigation`, `course-items`, `list-states`, `views` suites. | Retain markup checks; returns real violations while intentionally omitting jsdom contrast, not an installed contrast claim. The helper's positive control in `panel.test.tsx:241` detects suppression of all findings, not real product accessibility on its own. |
| tests/client/built-client.ts | L18–55, no registration; `tests/client/panel.test.tsx:19` loader substitute reads the built artifact, captures registration and rejects or records external requests. | Keep ordinary installed-format Client composition: compatible module ID/factory, host-provided React/Zod/primitives, no unexpected shared external; not a running Host or real browser shell. |
| tests/client/mounted-panel.ts | L41–143, L146–181, L194–273, no registration; used by `panel`, `lesson-frame`, `program-page`, `program-refresh`, `step-material`, `step-source-image`, `step-window`, library `about-actions`, `about-content`, `about-navigation`, `about-read-states`, `views`, `window`. | Typed fake Remote/locale/sidebar, controlled opening, request/descriptor/disposal traces and independent fixture facts. Keep mocked seam separate from actual native Gateway or installed browser; `$mount` and tab registration expectations guard our binding, not DSH internals. |
| tests/client/native-primitives.ts | L15–44, no registration; consumed by Client suites using the real primitive exports (`panel`, `lesson-frame`, `program-page`, `program-refresh`, `step-material`, `step-source-image`, `step-window` and library suites other than stream adapter). | Keep loading native published exports with a shared React and restoring temporary loader global. Not a claim that the actual shell loaded styling or that the primitives themselves need tests. |
| tests/client/library/about-actions.test.tsx | L40–63 three actions (Content, Content in description, detailed program); L66–90 two retryable-error cases (Program available or not); L92–106 confirmed without destination; L109–134 synthetic resize at 300/480/640/1440. | Keep each different action path, focus/one exact addressed request, error guidance only with valid destination, no unavailable Program/Continue even with `canContinue` true, and resize keeps same node/scroll/focus/no retrigger. Width loop is not a real layout assertion; real installed comparator in `library-appearance.ts:567`. |
| tests/client/library/about-content.test.tsx | L90–109 confirmed null description; L112–118 unconfirmed failed description; L121–171 section and topic projection; L174–184 empty/blank sections; L187–223 links/raw markup; L244–297 four progress/result rows; L300–317 diagnosis. | Keep independent confirmed-null versus failure (PANEL-4 relocates the failure assertions), all ordered captions (not prepared/preparing/none/stopped/failed), empty string and whitespace omission, safe link/raw text policy at About, diagnosis copy/no action. PASS-13 below reachable (including 100% materials)/unreachable are distinct; exact threshold vs above threshold are both already supplied as `passed:true` at this view: PANEL-1. |
| tests/client/library/about-navigation.test.tsx | L85–127 addressed reply and remount; L130–178 stale OK/deleting reply; L181–196 standalone known header; L199–233 header-only actual Program handoff; L236–251 missing Program late intent; L254–323 four title/icon × row/recent origins; L326–424 filtered page/copy/window/focus; L427–507 confirmed removal race; L510–549 icon style survives background list error. | Keep; cancellation and stale success vs stale deleting not equivalent. Four origin buttons cover different labels/DOM focus targets and distinct row/card data. Preserve About→back after filtering and scroll, independent windows, disconnected and pre-commit stale focus guard; background list failure must not unmount icon styles (not a pixel claim). |
| tests/client/library/about-read-states.test.tsx | L47–79 initial two copies and transfer; L83–118 storage failure/disabled retry/recovery; L121–143 healthy stream internal error; L149–228 retained facts/older data/invalidation; L232–302 not-found/deleting; L306–347 damaged/newer; L355–424 wrong course/unrecognized reason/rejection; L427–481 visibility/notice scope. | Keep all separate response semantics: storage retry is one exact read; internal no Retry; removing course returns to refreshed filtered view and refuses stale focus; damaged/newer withdraw details without fake absence; identity mismatch, unknown semantic reason and unexpected rejection all preserve confirmed prose without retry. After quiet predicate rules, accept latest equal revision only; ignore unrelated/future/missing-identity events, collapse hidden reads. PANEL-4 landing place; coordinate ticket 17 added mounted assertions. |
| tests/client/library/course-items.test.tsx | L53–83 formal pass vs not passed; L86–116 RU/EN diagnostic; L119–148 damaged named vs newer unnamed; L151–254 supplied recents + next lesson/no card cases. | Keep list-row display independently of About/Program renderers, not host arithmetic: 40% passed vs 100% not passed, plain-title interpolation and no chat action; privacy/visibility of unreadable IDs and distinct state messages; canonical row/card order, delivered versus absent icon and current lesson, completion/next hint, correct initiating target. |
| tests/client/library/list-states.test.tsx | L50–70 initial/page 3/page 1/non-primary; L73–98 localized error/retry; L101–110 RU/FR->EN fatal; L113–126 proven empty vs empty section; L129–152 literal query/no-results clear only; L155–170 unreadable with and without query; L172–205 populated. | Keep branch-specific view states, requested intent labeling and stable focus, nonmodal one enabled Retry intent, literal search clear vs Retry, unreadable content alongside search results. Ready pass-through shares the owned branch with built smoke; PANEL-2 preserves absence of extra empty heading/status before removal. Fatal two view locales stay; they are not the controller/fatal binding. |
| tests/client/library/views.test.tsx | L37–68 canonical My Learning; L71–108 obsolete recent response; L111–160 retained recent cards; L163–214 selected recent removal; L217–290 correct pager/disabled; L293–348 section forms and query. | Keep ready-list versus card ownership, optional result privacy, independent list/recent timing, immediate removal while both reads pending, returned rather than requested limit/offset, previous/current/next disabled clicks with no requests, focus preservation and search reset. `requestSubmit()` verifies form binding only; installed Enter is distinct. Coordinate ticket 17 before changing pager evidence. |
| tests/client/library/watch-changes.test.tsx | L105–149 accepted generations, unknown and 6 known topics; L152–172 missing course on preparation/course/removal; L175–200 seventeen malformed first frames; L203–219 five mismatched replay/event frames; L227–243 semantic cursor reset only; L246–257 aborted frame/end; L262–282 bounded internal recovery; L285–302 two nonrecoverable failures. | Keep owned adapter. Opening table covers null/string/empty object/non-string topic, absent/string/empty cursor, non-string/empty epoch, absent/string/fractional/negative sequence, wrong topic, missing/string `resumed`, and unearned `resumed:true`. Replay bad epoch or sequence, repeated opening, wrong event epoch, and forward gap; no acceptance or invalidation. Retain normal replay paths (library/course/lessons-opened/progress/preparation/removal), unknown/missing identity cursor advance, valid cursor reset only (never initial/unrelated/transport), stop, abort, and no retry before readiness or on business error. None repeats physical reconnect/provider verification. |
| tests/client/library/window.test.tsx | L117–149 edits/reopen/removal; L152–182 rejection/typed error of known header; L185–218 empty/unfiltered nonempty/unreadable probe; L221–249 hidden probe fresh/invalidated; L252–293 shared copy remount; L296–325 four equivalent queries; L327–345 overlong decomposed; L348–368 effective spelling; L370–382 huge raw whitespace; L385–424 hidden list collapse; L427–449 two windows/replay; L452–484 known header fresh/replay; L487–531 three About carrier orders; L534–589 four list/probe carrier orders; L591–614 three known error orders; L616–633 view during watch failure; L636–653 stale empty response; L656–676 current/stale rejected probe; L679–705 failed/late list; L708–748 page one intent; L751–772 stale/current rejected list; L775–790 fatal persistence. | Keep request/business-layer guards independent from UI: probe scopes and hidden/stale rejection; existing offset under equivalent case/ё/trim, NFC/NFD, empty/blank, valid 200-unit boundary, invalid decomposed and raw size; displayed trimmed original distinct from raw wire and My Learning search suppression. Preserve exact request identity/retry/cancellation and fresh vs resumed. About `reply-first`, `waiting-first`, `reopened-before-reply`; list `(waiting-first, terminal, hidden)` or `(result-first, live, visible)` and probe `(waiting-first, live, visible)` or `(result-first, terminal, visible)`; typed storage error both orders vs invalid-input result-first must not auto-retry. Explicit offset-zero intent not initial; blocked view while failed and no stale requests. PANEL-3 only combines the post-fatal persistence into existing stronger controller case while keeping mounted first rejection and separate probe. |
| tests/client/panel.test.tsx | L19–73 built Client; L76–123 ownership; L126–162 retry; L165–179 watch failure; L182–220 unreadable probe; L222–239 rejected RPC; L241–244 axe positive control. | Keep built mount → accepted opening → canonical list/recent → focus/locale/theme token/dispose, single visible ownership handoff without duplicate request, same exact retry/no Remote diagnostic, terminal watch has no Retry, actual unreadable probe suppresses rows/empty, mounted invocation rejection → distinct localized fatal display, and helper positive control (detects masking all findings). Neither component nor installed downstream check alone guarantees the positive control. |
| tests/client/lesson-frame.test.tsx | L160–184 marker selection; L187–236 pinned outline; L239–286 overlay and resize; L289–338 injected retry/pending/recovery/unreadable/failed; L341–371 stale focus/reopen failed tree; L374–396 localized target-unavailable/missing/deleting. | Keep component-only presentation and focus: all marker kinds/status/one `aria-current`/no extra RPC when step port omitted; collapse/expand, two meters and no step controls in tree; narrow overlay focus, Escape and pin preference across real component state changes. Injected outline snapshot gives deterministic transient states/ownership (one status across copies, native disabled, refusal variants), does not prove carrier/request cancellation; stale focus outside versus inside has different expected destination. |
| tests/client/program-page.test.tsx | L140–162 pending from About; L165–195 initiating-copy keyboard focus; L198–222 ordered modules; L225–236 all unprepared; L239–262 diagnosis selection; L265–289 storage failure/retry; L292–315 four unreadable reasons; L318–330 internal payload vs rejection; L333–353 primary unmount/back abort; L356–389 course-selection abort; L392–430 exact explicit lesson/first step and outline preference. | Keep; same localized state may cover different guard branches. Preserve one read/current representative summary, focus to initiating copy versus loading copy, real available-later vs nothing prepared, diagnosis hint only after chosen lesson/no dispatch, operator content suppression for damaged/newer/unknown/missing details and both nonretryable transport/typed failures. Return abort/late promise never reopens versus switching course abort; selected-first marker only without a step port is not a native read. |
| tests/client/program-refresh.test.tsx | L107–143 latest/accepted version; L146–179 three carrier orders; L182–219 preparation; L222–258 outline Retry; L261–284 program Retry; L287–305 three terminal outline cases; L308–352 reorder/removal/recovery; L355–383 two stale click targets; L386–414 two failed invalidation click cases; L417–455 three course-gone causes; L458–474 fatal list isolation; L477–519 stream/diagnosis/copies; L522–558 copy/window marker independence; L561–626 mounted outline error/retry; L629–708 refresh notices across widths/copies. | Keep command/branch distinctions: reply/waiting/opening orders retry once without list effects; outline older retry retains selected lesson vs Program older retry with no target; unreadable/healthy-stream internal/invalid-input deny Retry but fresh open can recover; queued stale lesson vs marker, post-failure removed marker (storage error) vs surviving lesson (internal), not-found/deleting/event with aborted obsolete reply. A fatal list leaves Program progress/removal alive. Real owned mounted notices/DOM recovery separate from injected snapshots and from native Gateway. Keep L629 closed-primary status, handoff and focus; PANEL-5 coordinates possible outline/step retry merge without removing actual aria and owned read proof; ticket 17 owns added mounted checks at L561. |
| tests/client/step-material.test.tsx | L133–221 Markdown and attribution; L224–258 loading/errors/retry/back; L261–306 Next/skip descriptions and final program; L309–362 valid/refused Next focus; L365–406 version vs presentation notice; L409–419 diagnostic; L422–432 not prepared; L435–447 removal after step reply; L450–495 three focus paths on earlier outline removal; L498–523 outline Retry vs retained step; L526–549 paired statuses; L552–558 non-current. | Keep safe Markdown and distinct style/control ownership, localized material and source-independent text; identical retry uses same target, brings focus to heading; old versus refreshed skip names and back to Program without fetch. Agreed vs disagreed queued Next, initiating-copy focus, no publication auto-replacement, separate notice names and exact explicit reread. Diagnosis vs unprepared instructions; item refusal versus program removal before step reply; Next/Replace buttons restore initiating heading vs outline focus stays. Pair independent status timing; historical version never offers Next. PANEL-5 only if independent Step body and controls retained while mounted outline retry neither reads Step nor changes focus. |
| tests/client/step-source-image.test.tsx | L196–236 pin/order/Escape; L239–284 partial saved file copy; L287–333 five original addresses; L336–426 one image retry; L429–459 unavailable image; L489–539 stale pin/retry; L542–564 two gone-course exits; L567–589 diagnosis; L592–643 missing step/material; L646–676 stale reread on removal; L679–710 four lifecycle switches; L713–766 unattached content/file actions. | Keep exact pinned request incl. version/result/locator and signal; staged copy shows ordered PDF/text download names, no original or active embed and literal excerpt, tested CSS not real download (test title shorthand: PDF download, not inline PDF; text download also asserted). HTTP/HTTPS allowed; mail/malformed/absent original separately blocked; `target`/`rel` and notice. Image authorized retry only, sibling and fallback distinctions (`fileUnavailable` vs omission vs unapproved), alt/caption/source/control/no extra step. Obsolete close reply and wrong locator differ from typed internal error and rejection; go-back only on explicit action for missing/deleting, diagnosis no action; missing step vs material leads solely to shown edition refresh; stale connected button cannot reopen deleted course; step/presentation/version/hidden cancel actual pin signal, new publication alone does not. No download for non-downloadable, foreign or unissued files, unavailable and unknown-place chips remain readable. |
| tests/client/step-window.test.tsx | L147–182 same edition vs presentation/version; L185–200 removed replacement; L203–225 vanished requested marker with shown target alive/also removed; L228–235 not-found/deleting; L238–256 six initial refusal/mismatch outcomes; L259–304 Next validation/retry; L307–363 queued Next with same/newer revision; L366–417 cross lesson/unprepared module; L420–433 diagnostics; L436–468 removed Next/retry; L471–500 outline retry/obsolete material; L503–532 replacement outruns Next; L545–592 mounted copy/abort; L595–647 mounted notices/visibility/removal. | Keep old-material/navigation separation; invocation rejection versus wrong target, storage-unavailable, module not prepared, diagnosis, and removed typed outcomes. Preserve retry destination and validated-read guards even if a UI control is stale, Next reconciliation by latest order with shown version retained, exact addressed module/lesson/step reads, explicit replacement outruns Next, older version and older presentation both ignored, temporary storage preserves material but diagnosis discards it. Real mounted request cancellation and isolation (including chat/workspace props) distinct from local marker selection; only correctly scoped notices refresh, hidden changes collapse, removal closes. Ticket 17 may add mounted assertions here, not tests of vendor abort or backend environment. |
| tests/e2e/library-appearance.ts | L10–202 contrast; L204–232 panel scroll/focus; L240–457 axe; L459–536 pane width evidence; L538–674 sample selectors, Tab loop, About, Program and outline; L682–705 themes, no registration; consumed by `stand.spec.ts`, and `text-step-appearance.ts` reuses contrast/axe/resize. | Keep live computed paint, responsive geometry and physical focus, scroll and scoped axe requirements; tiny conditional redraw of transparent pointer-inert shell overlays restores styles and does not claim whole-shell vendor compliance. Portrait/landscape different positional contracts; 300/480/640/1440 physical width and screenshots, base/claude as selected by caller, light/dark. Actual Enter/Tab/Shift+Tab and focused `aria-current` versus mounted synthetic events. |
| tests/e2e/library-fixture-change.ts | L9–35, L43–68, no registration; `tests/e2e/stand.spec.ts` installed library case fixture command. | Keep one command invocation and confirmed success; captures real status/stdout/stderr separately, canonical exclusive private sanitized files before result check, no fake proof of installed change. |
| tests/e2e/stand.spec.ts | L153–173 hooks; L247–290 Product 2 discovery; L323–395 Product 3 native list discovery; L458–563 native confirmed deletion; L565–601 disable-only skill withdrawal; L1174–1278 installed library (support branches L702–770, L828–980, L984–1149, L1151–1172); L1348–1465 native fixture. | Keep one meaningful installed Learn panel flow: native tab/chat and session/workspace scope, keyboard search and focus, real observed reads and no unexpected operations, explicit one durable edit with second-window About and Program refresh while old step stays until replacement; source dialog/actual same-origin file download, real text/image/layout and Next across lesson/module; theme restoration and sanitized error hooks. Default ready/base; change opt-in write + complete journey and appearance; continue pre-existing publication/read-only journey and appearance; appearance-only strict safe existing sample, appearance matrix, no writer. Product 2 title assertion is weak for the promised native program/linkage (PANEL-7, replacement, not deletion); Product 3 captures actual read-only tool result, deletion keeps neighbor/chat and native consent, disable-only tests actual withdrawal without a model. Keep Task 45 fixture's anonymous refusal, loaded exact bytes + own generated client/native typed unary, cursors 0/1/2, two true carrier replacements and new ready generations, exact delivered IDs without duplication, actual Host/Client withdrawal. It is an owned fixture through real native transport/shell, not the production Learn RPC adapter and not duplicate of packaging or window fake. |
| tests/e2e/text-step-appearance.ts | L6–13/L15–70/L78–140, no registration; installed `stand.spec.ts` panel registers it through `checkTextStepAppearance` and `openReadingSample`; uses `library-appearance.ts` helpers. | Keep physical keyboard entry and focus order, code and image actual layout, loaded file pixels versus unresolved no image, figure overflow, 300px code-only scroll, 1440px expanded outline, restoration, and screenshots/axe/contrast for base/claude as selected by caller, light/dark × 300/480/640/1440. These are installed evidence, not equivalent to component props or a role query. |
| tests/integration/client-module.test.ts | L5–10 sole built Host entry smoke. | PANEL-6 merge: actual `lib/index.js` `name` and callable `apply` are public owned export expectations, not vendor behavior and not a Client test despite filename. Cover using same built import in native Host composition, not the package manifest/Client ID which check other contracts. |

Totals: 25 exact paths: 18 files with 159 registration families (parameterized declarations count once; 243 expanded instances before mode/fixture skips) and 7 support files. No remaining assigned path or registration. No current runtime result is inferred.

### Milestone test-value inventory — Reading, Materials and course files

#### Milestone test-value inventory — Reading, Materials and course files coverage

Survey pin `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. All 25 assigned working files were checked individually with `git hash-object --no-filters` against the pinned Git object IDs. Selected directly consulted Reading/Materials/common Storage and existing fixture consumer paths had no diff from the pin. Coverage: 18 test files with 146 declaration sites (counting a table or loop as one family) and seven fixture-support files; no outstanding assigned paths or cases. This is a static recommendation inventory, not change selection or runtime evidence.

| Exact relative path | Pinned line ranges / registered cases or support role | Owned behavior/risk and decision |
| --- | --- | --- |
| `tests/fixtures/sample-course/cordis.patch.yml` | 1–15, no registrations. Bundle manifest selects this patch; installation/launch planner uses fixture via `scripts/stand/sample-course.ts`. | Declares private injections and persists disabled by default; keep fixture activation distinct from enable patch. |
| `tests/fixtures/sample-course/enable.patch.yml` | 1–2, no registrations. Consumed by `scripts/stand/sample-course.ts`; launch planning checked in `tests/stand/sample-course-startup.test.ts:211`. | Explicit per-launch enabling only; support, not a second test. |
| `tests/fixtures/sample-course/index.ts` | 20–40 disposable profile/run checks, 46–66 `apply`, no registrations. Entrypoint of fixture manifest, imported by `tests/stand/sample-course-command.test.ts` and `tests/stand/sample-course-startup.test.ts`. | Prevents activation outside expected owned profile, awaits startup/readback, binds IPC to abort lifetime; support. |
| `tests/fixtures/sample-course/package.json` | 1–18, no registrations. Stand install planner in `scripts/stand/sample-course.ts`; product exclusion guarded in `tests/tooling/package.test.ts:347`. | Private, stand-only package exports entry and default-disabled Cordis patch; support. |
| `tests/fixtures/sample-course/publication.ts` | 14–65 exact expected/current readback; 73–107 initialization and refusal; 113–151 single explicit change, no registrations. Used by fixture `index.ts` and `tests/stand/sample-course-startup.test.ts`. | Independent publications, no overwrite of unexpected state, confirmed revision and readback, once per activation; support, not tautological assertions. |
| `tests/fixtures/sample-course/reading-fixture.ts` | 39–111 owned authored fixtures; 159–230 expected records/bytes and no replacement; 232–411 pinned sources, content, image and text; 413–491 generation, exact slot inventory and authority last; 499–531 borrowed native opening identity, no registration. Consumed by fixture `index.ts` and `tests/integration/reading/sample-course.test.ts`. | Rich Reading fixture gives separate newest vs pinned copy, external vs erased source, inline vs stored text, available vs absent image; live opening identity, fresh seed and readback are fixture safeguards; support. |
| `tests/fixtures/sample-course/sample.ts` | 3–54 authored payload helpers/math text; 56–104 map and notes; 106–161 distinct Python data, no registrations. Used by fixture `publication.ts`, `reading-fixture.ts`, `tests/e2e/stand.spec.ts`, `tests/stand/sample-course-command.test.ts`, `tests/stand/sample-course-startup.test.ts`, `tests/integration/course-agent-host.test.ts`. | Stable multi-course, prepared/unprepared, short/long Unicode fixtures used by product and stand behaviors; support. |
| `tests/host/materials/source.test.ts` | 37–59 chip (readable/erased/newer); 61–87 removed-step exact original; 95–141 `olderVersion` (equal plan, accepted at current change rather than numerically greatest, ignore future, use first read, no basis, erased planned version); 143–166 exact result/locator/kind; 168–225 verified copy order, altered reason and private data omission; 227–256 full erasure before I/O; 258–270 restored version keeps erased-result cutoff; 272–288 foreign course proof; 290–331 safe HTTP fallback versus file/malformed/userinfo, missing/unreadable copies, neighboring fragment rejected; 333–369 null result but verified full copy; 371–386 missing/newer material; 388–405 missing/damaged pinned version despite newer plan; 407–422 unproven step; 428–452 all eight exact ref fields (ID/version/result/kind and locator kind/label/start/end); 454–470 refusal (diagnostics, missing/deleting course, unavailable storage, newer course, missing step) before evidence; 472–489 damaged/newer result before copy; 491–505 cancelled while verifying copy; 507–528 cancelled on no-result/no-copy branch. | Keep fake-port Materials service eligibility/projection/cancellation. Snapshot can produce proof, but service still decides whether to trust, project, omit or retry it. |
| `tests/host/reading/composition-record.test.ts` | 38–41 exact keyed order and content/check refs; 43–48 required first-preparation operation; 50–59 empty lesson or step list, duplicate lesson, duplicate step within/across lessons, foreign lesson field. | Keep owned persisted shape and meaning, not schema vendor behavior. |
| `tests/host/reading/course-file-http.test.ts` | 94–112 closed, open-ended, suffix, clipped end, oversized suffix ranges; 114–131 no range, multiple ranges, stale If-Range, unsupported unit, empty bounds → whole response; 133–142 HEAD ignores Range and disposes; 144–154 exact validator only after placement; 156–168 416 at EOF/zero suffix/reversed, 170–177 zero-byte range. 185–233 PNG, SVG, PDF, WebVTT, CSV, Python, HTML and invalid declared PNG: byte-derived closed type, protections, disposition and body; 253–296 JPEG/GIF, WebP/Wave/other RIFF, AVIF/sequence/compatible, M4A/M4B/MP4/unsupported or incomplete ISO, WebM vs Matroska, Ogg Opus/Vorbis vs codec/version/incomplete page, ID3 v3 vs v1/v5, MPEG valid vs version/zero/max bitrate/reserved sample rate, unclassified UTF-8. 298–309 unclassified HEAD step-media (RF-2); 311–320 valid structured image bytes and link; 322–329 localized download basename/ASCII fallback; 331–350 private fields excluded, server-only/unproved media links refused; 352–359 dot-leading and all-dot fallback; 361–366 ordinary dataset/answer links. 369–383 diagnostic before conditional, icon exempt; 385–403 deleting GET public details and HEAD without body; 405–420 missing/altered/unreadable open before validators; 422–431 post-open length mismatch before probing; 433–443 prefix failure mapping/disposal; 445–458 abort while probing; 460–480 signal and body handed off; 482–505 body fault after a byte; 507–522 not-open/read-failed, private diagnostics excluded; 524–554 shutdown before GET/HEAD handoff. 628–638 exact readable records and same directory proof at open; 641–760 image file missing/damaged/unproved, omitted image vs unavailable, valid metadata without open, missing bytes at route, typed read errors vs unexpected use fault; 762–771 server audience refuses before even consulting use; 773–809 original/result after first erasure, formerly issued link cannot return 304; 811–839 erasure during open vs probe; 842–889 original between pulls/result during pull; 891–922 consumer cancellation no post-cancel use lookup; 924–948 scoped image link, wrong role/unproved/missing file, no byte read; 950–1016 verified copy, checksum mismatch, absent, already erased, erased after verification, removed metadata, missing/unreadable byte owner, typed backend failure; 1018–1038 absent/newer course and diagnostics; 1040–1055 draft; 1057–1094 installed diagnostic required/damaged and missing file before diagnostics; 1096–1108 damaged metadata before open; 1110–1126 deleting without cleanup fault; 1128–1135 unrelated exception and unrelated typed write not projected; 1137–1150 retained directory fail; 1152–1172 malformed route, uppercase file, extra path, duplicate download, unknown query; 1174–1214 absent candidate, foreign file/course, server audience, wrong role/use, missing use, mismatched use file/course before validators/diagnostics; 1217–1236 member refused before invalid download, both before storage. | Keep HTTP contract: status, wire headers, privacy, abort/stream ownership and dynamic use; binding tests exercise separate record, placement and copy-proof checks. RF-2 merge only repeats of HTTP admission while retaining HEAD-specific observation. |
| `tests/host/reading/course-metadata.test.ts` | 21–23 intact file ref, 25–28 missing any of fileId/courseId/role/audience/relativePath/fileName/mediaType/byteSize/checksum/createdAt; 30–41 invalid role/audience, course/file key disagreement, string/negative byte count, surplus absolutePath/owner; 43–50 server-only step-text, record-text, hidden-test and reference-solution; 52–62 rejects empty/absolute/drive-relative/UNC/traversal/dot-component/NUL paths. | Keep typed persisted metadata boundary. It neither proves live placement nor exhausts browser admission. |
| `tests/host/reading/last-place-record.test.ts` | 11–17 exact keyed value and mismatched course; 19–34 missing course/step/time, foreign-only and extra field, null, numeric time, noncanonical step, uppercase step, impossible date, missing milliseconds and UTC offset; 36–38 matching but invalid course ID. | Keep persisted field/key/time obligations separate from last-place store classification and service write acknowledgement. |
| `tests/host/reading/last-place-service.test.ts` | 19–30 forwards requested course/value; 32–42 preserves missing, damaged, newer with version/message and not-open; 44–64 exact whole replacement and signal, pending then confirmed, cancelled injected write scope. | Keep service boundary; SQLite reopen and damaged/newer repository outcomes in `tests/integration/storage-last-place.test.ts:83–132` do not cover service argument forwarding/cancellation/acknowledgement. |
| `tests/host/reading/program-snapshot.test.ts` | 120–167 exact active plan 3/composition 2 (created under plan 2), ordered markers, no body/write; 170–184 unexpected classifier/diagnostic faults; 187–196 unsupported published exercise; 199–233 missing, draft, deleting with/without cleanup failure; 235–270 plan/composition each damaged/newer no fallback; 272–309 installed names pending diagnostics, newer diagnostic, interrupted iteration takes precedence; 311–332 backend/newer course distinction and diagnostic report. | Keep snapshot authority/address/read-scope and selective error conversion. Service ordered projection does not prove which records were consulted. |
| `tests/host/reading/program.test.ts` | 9–118 ordered prepared and unprepared while awaiting diagnostics, exact modules/metrics and delegated course; 121–130 malformed course input before read; 133–149 pre-read/post-read abort vs typed storage failure; 152–303 stable reordered step IDs and weighted progress (30/70, module truncation 33 vs whole 80), text/video points excluded, exercise scores and completion counts. | Keep Program service DTO/projection/validation. Supports RF-1, not grounds for removing snapshot authority cases. |
| `tests/host/reading/read-agent-course.test.ts` | 35–76 draft public placeholders and private `creationKey` exclusion, 82–102 unprepared shared view at index 1 (RF-1), 104–112 typed failure blocks metadata, 114–240 selected prepared lesson/step DTO vs compact list; page 2 and exact IDs/forwarded signal; page 1 main-first/time/tie ordering, available/unavailable metadata and null provider; past-end avoids lookup. | Keep remaining agent service projection/privacy/metadata workflow. RF-1 merges only the direct helper view into the existing agent read path. |
| `tests/host/reading/step-content-record.test.ts` | 48–55 ordered blocks/exact semantic version and formatting revision, including reversed slot; 57–62 created origin must lack source; 67–84 StoredText Unicode 2,000/2,001 and excerpt 200/201, string/fractional/missing length, invalid file ID/checksum, nontext excerpt, foreign file/inline fields; 86–104 unsupported step/block kinds, non-null video/exercise, missing exercise, surplus top-level/image field, no blocks, duplicate/empty/65-character block ID, missing transferred source/adaptation changes, created licence, extra shared source field. | Keep parser-owned semantic and strict record contracts; byte verification and semantic navigation are elsewhere. |
| `tests/host/reading/step-snapshot.test.ts` | 212–294 acting/historical image use despite unrelated unreadable content/history, reject uncommitted/text-file/foreign or unreadable plan without bytes; 297–396 acting v2/r1, historical v1/latest r2 or exact r0, reject future r9 and foreign-only v9; removed step unavailable by current address but available historically, current next within lesson/across lesson/across unprepared module/end, exact acting/historical/no-match pins, no write; 399–464 missing/draft/deleting/diagnostic, newer diagnostic/course vs damaged active facts; 467–527 unfinished vs absent, newer competing preparation, no leak even after adding pointer, backend refusal; 530–606 damaged/newer content, observed whole file not preview, missing/altered/unreadable typed vs arbitrary errors, exercise marker; 608–626 acting proof despite unreadable history and no body; 628–657 historical match despite unrelated unreadable older revision, missing pin cannot skip unreadable candidate; 659–699 first full-text failure without eager sibling; 702–745 unreadable journal/missing composition prohibits old pair, proved removed source and acting are still readable. | Keep repository proof, edition precedence and ordering. The fixture journey also asserts navigation, but lacks these adverse authority/edition/failure witnesses; service tests do not read these records. |
| `tests/host/reading/step.test.ts` | 17–40 invalid course/step, revision without version, version 0/fractional/unsafe upper bound, negative revision; 51–127 historical DTO with full Markdown, source and recorded/absent image; 130–169 no sibling projection escapes failed read; 172–208 same semantic version with older formatting and no next-step handoff; 211–224 post-read abort before either projection. | Keep service validation, DTO and read-lifetime/failure order. Different from snapshot edition proofs and full file reads. |
| `tests/integration/course-file-references.test.ts` | 33–65 cleanup permission rechecked and changed receipt refuses metadata deletion/retirement; 67–116 replaced profile lock-bound ancestor vs replaced managed root, detached and replacement bytes both stay; 168–192 local course lookup failure isolated with root still owned (RF-3); 194–232 captured staging refused after retained directory vs final file identity changes; 234–290 row references (extension scalar and nested value, preserved newer row, published step history), file ID in object key not enough, lost candidate ownership, file absent before acknowledged metadata deletion; 292–312 absent, withdrawn or throwing provenance; 314–327 purely temporary and downgraded proof with metadata; 329–398 generation absent/999/old/currently unreadable, missing course scope, newer extension row, unknown ownership, malformed metadata + absent scope or removal witness, mismatched size/captured row, same-size replaced/missing bytes, metadata-free owned temporary cleanup and closed store. | Keep ownership, non-mutation, provenance/receipt, reference visibility and ordered deletion. RF-3 trims only SQLite/setup not consumed by filesystem traversal case. |
| `tests/integration/course-file-stream.test.ts` | 35–53 exact 6-byte prefix and 160,000 selected bytes, each chunk ≤64 KiB; 55–75 pause/disconnect preserves reason, close completion and idempotent disposal; 77–91 invalid selection beyond size and prefix beyond 65,536, valid selection still works, no read after close; 93–112 different opening at same path vs stored-size mismatch vs missing file ID; 114–125 real descriptor returns premature EOF after truncation, read fails/closed; 127–136 cancellation before first read releases; 138–148 empty prefix/body and close; 150–156 fractional recorded byte size yields typed altered; 158–170 second selection refused without disrupting first. | Keep real normal adapter witness at 35. Other cases assert our bounds, exact offsets, error classification, opening authenticity or descriptor lifecycle—not that file APIs work. Do not equate transport Range/response cancellation with this specific descriptor. |
| `tests/integration/course-files-downgrade.test.ts` | 70–74, 125–220, 222–229 one loop: newer generation, unreadable stamp, missing stamp. Each reopens twice under older inventory, cannot write/cleanup/stamp, remains readable, retains authority/metadata/file/empty set-aside and restores unseen newer table reference on reopen. | Keep rollback/unknown generation safety with evidence retained across openings, distinct from an in-process per-candidate block. |
| `tests/integration/reading/native-course-file-http.test.ts` | 124–192 native authenticated route GET bytes and response headers + bodyless HEAD despite Range, conditional on matching DSH build; 195–273 captured resource/admitted substitute, no peer deny, visible linked image, late opener after abort vs typed prefix failure, disposes twice/no stream, wrong role despite same record and one unregister on unload; 275–370 mounted Program/Step/Source/HTTP common scope for damaged deletion-only authority vs in-memory unconfirmed write, public code/detail/status, no plan/file lookup. | Keep only first as ordinary real HTTP witness; second/third use a captured resource and owned substitutes at distinct Host seams, not additional authentication-provider tests. |
| `tests/integration/reading/sample-course.test.ts` | 27–102 journey assertions consumed at 162–176: wrong owned profile/pre-aborted fixture rejected; first seed to ordered navigation, exact full inline/file-backed text, saved/omitted image, model supplement, exact older pinned PDF excerpt/download, safe external-only and erased sources; same course unchanged on repeat. 179–193 occupied `last_places`, diagnostics, preserved row by owner; 196–230 changed deciding-dependent row vs same-size bytes retained without any repair; 233–249 lose ready binding after final dispatch, committed authority persists without reporting readiness. | Keep one complete owned fixture journey (captured resource, not native HTTP connection), separate fixture write-safety/borrowed opening obligations. Source/Step repository tests preserve failures not present in the base fixture journey. |
| `tests/integration/reading/source-records.test.ts` | 196–222 exact selected change/plan title + safe basis, no planned ref; 224–261 same-change stable acceptance order, future exclusion and reverse-order damage; 263–314 pinned not later bytes/ref, full erasure then restored result cutoff; 328–367 erased during result verification vs restored before service resumes; 369–432 after verifying copy, version erased/restored/newer/missing/copy association changed; 434–498 same-course original/result association including no material, no role match, server-only JSON/text, foreign, newer result/versions and retained erasure for original vs restored result; 500–565 damage/newer/missing/foreign, exact diagnostics/key ownership/cleanup+recover fence and raw preservation; 567–585 missing material/authority, different change, newer course/plan; 587–598 chat-text prevents persisted source-location (RF-4); 600–643 all invalid version/result payloads and keyed mismatch with valid no-content result (RF-5, preserve adapter checks); 645–674 two fragment kinds same place accepted, same label at different coordinates rejected in file path; 676–719 missing version, foreign/lost file, malformed JSON/structured content/private inline-only result, version changes after byte read begins. | Keep exact source authority, process result identity, version cutoff, file role/provenance and higher-level typed errors. RF-4/5 shift parser-only mutations, not authority or verified byte behavior. |

### Tooling, offline stand and authored archival tests

#### Tooling, offline stand and authored archival tests coverage

Survey pin `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. All 39 assigned paths match the pin (`git diff --exit-code --name-status PIN -- <assigned paths>`). Coverage: 22 authored test/example paths, 11 non-registration RPC support paths, and six additional historical manual verifiers. Audit is static: no command from evidence or fixture, replay, build, tests (vendor or owned), browser, host, stand, credential access, capture inspection or tracked edit. This proposes no selection or implementation; no assigned paths remained unreviewed.

| Exact relative path | Pinned lines and case families or support role | Owned behavior/risk and disposition |
| --- | --- | --- |
| `.scratch/dsh-learn/review-dispatch.test.cjs` | 9–16: one standalone script, six dispatch inputs plus legacy diagnostic | Keep historical owned regression around `review-dispatch.cjs:5–17`, not a product test. The legacy four free-text findings must return all four assigned blocks in coordinator order, not silently skip them; record the diagnostic. A valid exact ID narrows repair; empty IDs fall back only to assigned scope; null review falls back to all IDs; ready skips; mixed exact+free-text invalidates the narrow list rather than taking only valid IDs. `docs/design/penpot/design-workflow.md:41` records the defect and fix. |
| `.scratch/exercise-mvp/tests/integration.js` | 4–21: archived standalone Docker-backed adapter smoke matrix; Python, Go, and TypeScript each correct/wrong/invalid (nine outcomes) | Keep the three ordinary archived connection witnesses: successful run and at least three reported passes check owned profile/file names, copying, invocation and report readback in prototype `src/server/runner.js:10–22,104–148`. Wrong and invalid both assert only membership in `fail`/`error`; candidate TA-3 accounts for those six branches separately from the happy paths. No current product gate and no rerun. |
| `.scratch/exercise-mvp/tests/runner.test.js` | 5–9 input allowlist/bound; 11–16 report normalization; 18–22 malformed reports | Keep archived owned parser/input regressions (`.scratch/exercise-mvp/src/server/runner.js:38–43,87–102`, prototype manifest :10). All three supported language keys accepted; inherited `__proto__` and a 70,000-character ASCII submission refused; v2 error with null tests preserves syntax message and empty tests; v2 pass with a test fills absent messages/output; v2 pass without tests, unknown per-test status and unknown aggregate status are distinct rejection points. |
| `docs/agents/refactoring-survey-example.md` | 9–86 runnable synthetic fixture; 49–53 one authored direct assertion; 115–126 ten operator evidence variants, 219–265 conclusions/limits | Keep: the fixture test actually calls the prototype with three labels/cap two and checks independent literal two; capped vs uncapped is two vs three. The example verifies the Survey process, not DSH/Git or runtime. Missing path vs duplicate assignment, absent vs unsupported/misleading cells vs unjustified n/a, interrupted same-pin work, source equality-boundary repin vs checklist-only evidence repin, and root-cause merge identity preservation are separate instructional witnesses. None is a root test registration; nothing here was replayed. |
| `tests/tooling/rpc-fixture-package.test.ts` | 103–149 one pack case (34–69 generated type probe, 71–101 archive witness) | Keep: ordinary packed fixture integration distinct from RPC growth and runtime: echo/failure type narrowing/stream cursor and malformed request typing, exact archive inputs, injection and only expected bundled helper, declared Host/Remote exports plus each map source in archive. Product archive must also pass its checker and contain neither fixture nor generated protocol workspace paths/body markers, unlike the intentionally separate fixture. Archive checker negative below is evaluated separately. |
| `tests/tooling/rpc-generator.test.ts` | 67–120 growth/rebuild; 122–134 root discovery; 136–183 five mutation rows; 185–193 compiler failure; 195–200 direct writer fault | Keep ordinary actual build through `scripts/build.ts:22–49,58–92` with a space/Cyrillic workspace: generated Host and Remote descriptors and client bundle contain new method; assertion-based numeric result and malformed request typing; cleans stale output without losing/reordering generation; missing declaration must not silently fall back. Keep all five owned input mutations through `buildPlugin`: unregistered copied project vs missing root alias independently lose Remote output despite same diagnostic, no decorated methods with advertised output, root-only boundary type vs public `./types`, and omitted declaration map list; no JS Remote artifact on these failures. Keep declaration compiler nonzero with owned bad unary decoration (`@Remote()`). Direct root probe TA-2, writer TA-1. |
| `tests/tooling/storage-generation.test.ts` | 61–70 live domain inventory; 72–89 actual record shape digest (16–59 derivation); 91–110 append-only history | Keep all three distinct storage safeguards: live latest generation agrees with native table names/record versions, managed placements and preservation reasons; recursively compare actual strict parser result field/array/union shapes plus shared preservation input against published per-generation digest and key sequence; archived entries themselves retain independent digests and rising IDs. Owners: `packages/learn/src/host/storage/{native-domain,generation-history,generation-fence,set-aside-record}.ts` and strict feature storage parsers. At :72 two default timeouts were followed by passing isolated and full two-worker runs (brief history, not rerun); a timeout is not evidence this contract is obsolete. Do not change gate, timeout or test selection. |

| `tests/fixtures/rpc/packages/rpc-fixture/cordis.patch.yml` | 1–3 fixture install input; no registration of tests | Keep isolated native plugin insertion; consumed by fixture `package.json:29,53–56`, pack `rpc-fixture-package.test.ts:71–87,103–114` and later `stand-scenarios.md:27–56`/`tests/e2e/stand.spec.ts:1348`. |
| `tests/fixtures/rpc/packages/rpc-fixture/package.json` | 1–66 fixture manifest, no test registrations | Keep host/type/client/Remote export and file allowlists, Web injection and native patch; consumed by `scripts/build.ts:63–66,81–92`, `rpc-generator.test.ts:163–179`, `rpc-fixture-package.test.ts:103–145` and native install. It is not a product publishing target. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/generated.d.ts` | 1–8 pre-generation shim, no runtime/assertion | Keep root authored-source typecheck support; generated type is tested separately without this fallback in `rpc-generator.test.ts:54–65,106–118` and `rpc-fixture-package.test.ts:34–69`. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts` | 8–35 context/probe, 44–100 unary/typed diagnostics, 101–139 carrier/resume guards, 140–162 withdrawal, 170–182 lifecycle; no autonomous registration | Keep fixture-owned enactment consumed by packed fixture test :34–69,89–101 and actual `tests/e2e/stand.spec.ts:1348`: mount/inject only at authorized origin, echo scalar shape and typed failure payload, malformed input typed endpoint/field, one explicit break after the first real chunk, at most three newer-generation attempts, actual cursor tracking, and removing the probe before checking both retained Client method and unavailable Host. None is a standalone product/SDK test. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts` | 1–11 build/probe safety allowlist, no registration | Keep default origin, explicit alternate first-Task stand only, reject every other value before copying. Consumed by fixture `src/client/index.ts:6,177–179`, `workspace.ts:16–25`, `tests/e2e/stand.spec.ts:15,73–90`. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/host/index.ts` | 5–47 fixture Host service, no standalone test | Keep echo/failure shape and resumable cursor stream with abort and deliberate pause; registration/withdrawal and two actual carrier replacements have their consumer at `tests/e2e/stand.spec.ts:1348`, generated and packed at `rpc-generator.test.ts:67–120` and `rpc-fixture-package.test.ts:103–149`. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/host/types.ts` | 1–30 owned wire data and public type augmentation, no tests | Keep one-object unary request/result, typed error details, cursor zero vs valid yielded positions 1–4, optional pause. The Host and Client enact these; `rpc-fixture-package.test.ts:34–69` checks generated type narrowing and rejection, `rpc-generator.test.ts:80–86,155–160` grows or deliberately misplaces boundary types. |
| `tests/fixtures/rpc/packages/rpc-fixture/tsconfig.host.json` | 1–19 package declaration config, no tests | Keep strict composite declaration-only emit against the generated-copy alias with Host-only sources/output into fixture `lib/types`; consumed by `workspace.ts:19`, `scripts/build.ts:29–35` and both fixture build suites. |
| `tests/fixtures/rpc/stand-scenarios.md` | 11–25 build recipe, 29–54 install checks, 60–80 product-check procedure; no root test registration | Keep procedure/support, do not replay. Install snippet asserts successful isolated installation, fourteen packed entries and byte equality of installed artifacts; packed archive inspection alone does not prove installation equality. Native scenario covers loaded module/patch identity, unary/error/malformed results, two strictly newer ready generations with resume cursors 0→1→2 and exactly four handled items, withdrawal and isolation. Actual executable consumer `tests/e2e/stand.spec.ts:1280,1348`; instructions/observations are not this audit's runtime evidence. |
| `tests/fixtures/rpc/tsconfig.host.json` | 1–17 aggregate compiler/generator fixture input, no tests | Keep copied into temp root by `workspace.ts:26`; contains independent alias and project references (both required by `rpc-generator.test.ts:136–179`), passed to owned build used by both fixture suites and documented isolated stand scenario. |
| `tests/fixtures/rpc/workspace.ts` | 16–51 fixture preparation, no tests | Keep copied controllable workspace/configuration, optional validated origin rewrite, build-only declarations and explicit dependency links. Consumers `rpc-generator.test.ts:35–44`, `rpc-fixture-package.test.ts:103–110`, `stand-scenarios.md:13–24`. |
| `tests/stand/browser-safety.test.ts` | 16–30 two environment keys × two entry paths; 32–39 case/normal worker; 41–50 login failure; 52–59 console; 62–69 CLI evidence | Keep all six cases: both external connection and reporter blocked by actual stand-browser/config entrypoints with status 1 and no supplied value before browser operation; lowercase control (even blank) denied vs ordinary worker accepted; retain actionable summary/stack sans URL and call log; credential header and URL-encoded private value scrubbed with surrounding text intact; long CLI evidence specifically preserves late diagnostics but sanitizes them. `scripts/stand/browser-safety.ts:15–71`; different than launcher token redaction. |
| `tests/stand/instances.test.ts` | 24–37 roots, ports, resetting; 39–49 forbidden root sets; 51–61 cross-stand refusal and own acceptance; 63–72 lasting/checkout refusal; 74–76 digest install spec; 78–90 bytes; 94–96 ready; 98–102 unready/failed activation; 104–111 log token; 113–134 unit | Keep all ten: both exact location/port/reset identities and directional exclusions; disposable must not overlap lasting and lasting must not enter checkout; install names vary with archive digest, equality distinguishes changed Client and missing Host bytes from exact data; readiness without warnings vs missing readiness vs ready-but-failed activation; logs preserve total width, mask token, leave normal log unchanged; generated user-service exact working policy (private umask, environment/launcher, on-failure restart and user-manager target). `scripts/stand/layout.ts:25–114,223–247,272–290`. |
| `tests/stand/layout.test.ts` | 42–48 all locations; 50–72 env allowlist; 74–79 valid guard; 81–89 owner path refusal; 91–100 owner env refusal; 102–108 composed-config scan; 110–114 readiness URL parser | Keep all seven: per-path descendant invariant not just root/port; all stand home roles and ordinary PATH/LANG preserved, inherited DSH/provider/Node/npm controls dropped; accepted separate root vs forbidden physical root vs independent contaminated environment. Scan composed text for concrete owner reference and clean output; parse full canonical startup URL from otherwise noisy output versus absence. `scripts/stand/layout.ts:135–149,177–270`. |
| `tests/stand/model.test.ts` | 49–55 selective record; 57–67 absent/missing key/wrong kind; 69–72 malformed; 74–90 exclusive file; 92–109 installed spec; 111–123 scripts | Keep all six: Gateway-only owned projected document, three invalid record paths and parse exception with no synthetic secret echo, destination mode and overwrite refusal with source unchanged, file archive extraction vs non-file spec vs missing dependency, and deny-build list editing with and without existing allowBuilds retaining unrelated fields. Distinguish pure selection/parsing from filesystem boundary; ownership `scripts/stand/model.ts:22–90`; no actual secrets or tools needed. |
| `tests/stand/sample-course-command.test.ts` | 29–36 fixed args/owned one send success; 38–43 unowned; 45–56 process proof; 58–66 lasting/alternate; 68–80 missing/stopped/no/invalid run; 82–91 two unknown cases; 93–164 private IPC and disposal | Keep all seven, including one actual temporary private IPC with fake publication service (Linux only): exact args and owner proof (correct command vs foreign root, mismatched run, absent line), refuse unauthorized or missing process/target before delivery (lasting, alternate args, missing state, stopped, absent run, invalid run are separate), unknown successful transport body vs rejected transport each prevents a resend. IPC delivers real registered command, reports repeat as already requested, invokes publication once, aborts its signal on dispose and later cannot reach closed endpoint. `scripts/stand/sample-course-command.ts:14–45,63–67,86–171`, `scripts/stand/sample-course-ipc.ts:48–94`, `tests/fixtures/sample-course/index.ts:34–72`. |
| `tests/stand/sample-course-startup.test.ts` | 60–197 initial/idempotent/change; 199–225 launcher overlay; 227–243 unauthorized home; 260–274 known refusal; 276–295 unknown outcome; 297–314 mismatch; 316–333 startup abort; 335–346 ack without exact readback; 348–371 change refusal/abort; 373–418 Python opt-in | Keep all ten: initial map/notes exact input variants (including deferred content gap/long Unicode text) and sequence; verify repeat is read-only, bad versions and read errors stop, targeted change basis/text/in-flight single request/abort signal/readback and subsequently already changed. Stand flags distinguish ordinary vs opted-in disposable, lasting and stop refusal; lookalike home fails before any read/write. Known second-course refusal/no retry differs from unknown exception and later restart readback; ack and restart foreign creation mismatch are separate observation stages. Startup pending read cancellation stops new publication. Change stage has a distinct one-shot gate, acknowledgement-only no echo/no retry, missing course refusal plus before-read and during-read disposal without writes. Four-course opt-in adds two distinct Python titles/IDs with module structure/100% sum and no republish. `scripts/stand/sample-course.ts:17–55`, fixture `index.ts:20–72`, `publication.ts:14–64,73–138`. |
| `tests/stand/serve.test.ts` | 43–56 private launch file/redacted log; 58–61 runtime env; 63–65 child exit; file marks Windows skipped | Keep all three at composed `scripts/stand/serve.ts:20–60`, one fake child launcher integration, not Docker/Node testing: separate private launch file and actual output redaction, mode 0600 and log count; child gets projected home and no inherited provider key; propagate nonzero child code. Helper tests don't witness launcher calling the right owner. |

| `tests/tooling/changelog-policy.test.ts` | 19–29 seven package-impact rows; 31–57 non-impact/current bullet; 59–78 six invalid entries; 80–130 unchanged/reordered, continuation, skip/CRLF, and fence/comment interaction; 132–143 five missing reasons; 145–188 label removal, duplicates, separate release | Keep all thirteen families (`scripts/pr-check/changelog.ts`, CI workflow :103–107). Impact covers manifest, Host/Client/Shared source from `lib/`, nested locale, Cordis patch and icon; non-impact covers root package, docs, tests, unlisted README, similar-but-wrong locale and source prefix. Invalid entries distinguish another PR number, released heading, prose, invalid category, comment and fenced example; reorder is not addition, continuation can contain PR. Skip reason follows current label, survives CRLF and a fence with literal comment opener; absent body, lacking marker, whitespace, `n/a`, and commented marker each fail. Duplicate pending headings block despite valid skip or changelog-only change; matching released category separate. |
| `tests/tooling/commit-policy.test.ts` | 14–23 four refusals; 25–34 five accepted | Keep: real CLI with repository config, with distinct `owner-scope` unknown vs multi-scope guards, tag-like `1.2.3` uses project `defaultIgnores: false` (not testing the conventional dependency in isolation), URL cannot exempt overlong line from repository's custom policy. Both named owner and allowed `shared` sentinel plus exact unscoped workflow `claim`, `specify`, `resolve` witnesses documented at `docs/CONTRIBUTING.md:5–18`; `commitlint.config.js:3–31`. |
| `tests/tooling/input-limits.test.ts` | 7–23 two compile-time checks; 25–49 full ordered issues and request immutability; 51–73 serialized limit | Keep public type augmentation issue details and exact nine Learn Remote error codes; frozen request reports whitespace-only, raw character max (surrounding spaces count) and byte max simultaneously with exact field paths/order and no mutation. Exact 4 MiB inclusive serialized UTF-8 test verifies byte count incl. JSON overhead, first overflow region (+1 ASCII and +2 multibyte), request-level error before field error. `packages/learn/src/host/input-limits.ts` and public `types.ts` own this, not Gateway; routing checks elsewhere do not assert these combinations. |
| `tests/tooling/lint-config.test.ts` | 33–149 eight readability families; 152–497 + 514–518 bans table; 499–512 and 520–666 twelve scoped gate/allowed-shape cases | Keep owned dispatch/config/semantic guards. **Readability:** :33 match diagnostic/site/severity and no unsafe fix; :50–65 eight immediate function forms (arrow, nested negated optional function with transparent TS cast, `new function`, expression async with no await, work as awaited operand, work before await, declaration initializer with immediate work, generator default parameter); :67–78 constructor, instance field, static field and computed class name work; :80–92 chained call/computed/optional/wrapped/nonnull lookups with exact spans; :94–115 JS, TS script, TS test and TSX registered scope; :117–134 fourteen allowed rows (simple negated call, simple optional/index lookup, standalone call, registered callback, returned closure, generator body, work after await, nested await argument, conditional await, for-await, await-using within block, class passed without instantiation with field or constructor, nullish fallback); :136 long dotted access, :141 nested deferred guard vs compound chain both report innermost only. **Bans (one test per row):** :153–286 focused/empty tests, exec and shell, named/property path flavour and chmod, URL pathname/path concatenation/unsupported signal/weak random, TLS property and environment controls, eval and Function constructor, raw React HTML/HTML property/HTML method, browser UUID, and fetch as unqualified/window/globalThis (different configured globals). :287–394 browser process, prefixed/bare/dynamic Node imports, substitution-free template Host import, normalized Host paths, shared Host/Client imports, Host importing Client, browser public Host entry, shared process, Client inter-feature private API, root RPC bypass, Host feature → RPC or relative/package composition root, component → API and hook → component. :395–496 storage → workflow, workflow → storage/transport, pure model → storage, transport → storage, split model → split workflow, split workflow → storage, storage → split workflow, workflow → common store, recovery → feature, workflow → split private type, public type exporting runtime, split type → feature, coercing equality and null inequality, hook call order and deps. **Remaining cases:** :499 three private or different native paths rejected vs one public primitive allowed; :520 cross-Host feature private path fails/public entry works; :533 browser shared/type source, :547 shared ↔ shared, :557 component→hook/component and hook→API; :568 fifteen allowed edges (root → concrete storage/RPC, RPC → feature public entry, tool → workflow, storage → model/workflow type, workflow → model, split workflow → split model, storage → split workflow type or shared store, root → recovery, recovery → common records, public types → split types, split type → other split type, workflow → public types); :594 absent hard length cap, :599 portable process/signal/paths, :612 unused disable enforcement, :622 eight ignored data/artifact/skills/node_modules paths vs maintained script, :638 exact generated declaration exclusion and four maintained near neighbors, :650 two exact generated metadata exclusions and four maintained near neighbors. Owners `eslint.config.js:30–222`, `eslint.expression-readability.js:42–174`, `eslint.import-boundaries.js`, `.prettierignore`; no external-tool behavior expected without the repository rules. |
| `tests/tooling/package-check.test.ts` | 58–89 archive reader/package acceptance and allowlist negatives; 92–136 conditional targets; 138–171 registration/inlined modules; 173–175 absent manifest | Keep all twelve: stripped prefix/nested bytes vs refusing outside package, healthy archive positive, unexpected source/dotenv, dropped direct client/patch/glob reports via allowlist/exports/patch, conditional public declaration and runtime each independently required, special conditional Client presence without factory inspection, exact bad registration ID, direct React inlining, allowed product Client descriptor factory vs same helper disallowed in Host plus UI primitive rejected, pnpm-store React DOM detected, and missing manifest short-circuit. Owners `scripts/package-check/archive.ts:32–45,58–147`; synthetic corrupt cases aren't the actual product archive (which supplies ordinary packed path). |
| `tests/tooling/package.test.ts` | 53–185 release/copy/CI/engine parser/manager/patch IDs (seven cases); 302–378 package contract; 380–516 native mount matrix; 518–556 manifest/order/files; 558–567 Plugin Manager locales/icon | Keep all eleven families; TA-4 only consolidates a second suite's duplicate product pack. :53 exact product DSH and Node compatibility; :61 actual copied declarations/manifest plus generated config contents and dependency alignment (DSH Host and peer/dev versions, Sidebar and protocol Zod); :123 exact CI release belongs to supported range; :130 actual lock exposes >100 ranges and none narrower; :139 own regex reader checks scoped/unscoped, quoted/compound and absent engines; :163 one pnpm lock and no competing locks; :171 patch IDs unique and Learn-owned. :302 real product archive checker, literal private profile patch and SQLite dependency, mapped sources present, public Host/Remote generated names and modes, package imports, success/error/client types and disallowed checksum/private paths/missing identifiers/wrong limits/unscoped cursor/authoring or sidebar internal methods; sample absent including escaped Cyrillic, private authoring names absent from client/decls. :380 keeps all nine owned native-boot pre-open witnesses: built blocked lock, source holder, ordinary built remount, source remount with late WAL alias, database symlink, database hardlink, WAL symlink, SHM symlink and journal symlink. Exact no-create/no-fallback/no-activation on refusal, profile lock and one-shot freshness, gate closure after reverse disposal and foreign file and service unchanged are maintained. :518 public export conditions put `types` before `default` (not implied by object equality), exact Web platform/injection, entry/artefact list; :558 both en/ru nonempty metadata and SVG. Direct owners `packages/learn/package.json`, its patch and runtime boundaries, `scripts/{build,prepare-rpc-protocol}.ts`, CI, lock and packaged checker. |
| `tests/tooling/roadmap.test.ts` | 27–59 3 parser cases; 72–125 4 ownership/graph cases; 127–153 2 catalogue cases; 180–230 4 contract cases; 249–268 actual coverage; 270–276 generated case per Task 01–78; 278–332 five closure cases | Keep all twenty families: numeric and named parent headings; task identity/blockers, owned/shared PRD/scenarios/design/rules/operations and acceptance count; escaped pipe in screen group regex. Exact good ownership, missing/duplicate/unknown/unmatched state, rule and operation additions to key universe, unknown blocker/cycle/acceptance maximum. Parse only catalog tables with owner columns and accept compound operation identity; rule ID only at row start. Valid documented contract; absent/empty/misordered sections; panel required for screens, misleading near-none, omitted heading and noncanonical no-panel states, correct explicit panel line; missing and foreign operation, missing group and unknown names/roles/rules. Actual coverage checks 497 states and lower bounds on operation/rule corpus, every Task 01–78 independently checks its literal document references and contract, not vendor parser. Synthetic graph checks an unassigned task, both early refactoring/acceptance and early next milestone vs clean order, actual six milestones enforcing dependency closure, reference-by-section policy in changing documents, presence and uniqueness of card IDs, and exact operation Task ownership agreement between two databases. `scripts/roadmap/{coverage,contracts}.ts` and authored roadmap/operation/design content. Pinned Markdown file names verified; current checkout only changes non-relevant Task status/comments or criterion wording in 71–76, not the pinned test source or enumerated task IDs. |
| `tests/tooling/source-folders.test.ts` | 55–58 actual product tree; 60–90 fourteen fixture paths | Keep live architecture closure and negative controls for own local scanner (:11–52, `docs/ARCHITECTURE.md`), not duplicate lint imports. Accepted Client feature and known root; Host nested agent, model, service and storage, common storage/recovery, split types; Shared file. Rejected unknown Client/Host feature/layer, `host/storage.ts` as noncanonical flat file, near-name `host/types-extra`, unknown top root. |
| `.scratch/dsh-learn-roadmap-03/evidence.mjs` | 52–70 archive input guard, 74–112 capture, 116–126 separate manual self-test; 1–50,127–230 historical evidence run | Keep independently invoked owned `capture` tests: exact stream+total cap accepted with code 0, stdout/report overflow labeled and retained at cap, combined budget overflow with six bytes retained regardless of which stream triggers stop. Those three need neither old captures nor Docker; no root test registration. Keep the rest as Task 03 evidence, not tests to replay: synthetic input/filename allowlists, bounded archives, machine/image/configuration/preflight and exact owned cleanup identity, bounded measurement/metric framing and observed state. For Python, Go and TypeScript each: submission correct/wrong/syntax checks ordered report shape/outcomes against historical baseline; trial helper/stdin success, syntax failure and nonzero run check phase/exit/stdout. Only the successful submission and helper trial check half-time threshold. Reproduce neither logs nor measurements. |
| `.scratch/experiments/checks/formula-check.mjs` | 10–76 owned prototype; 78–104 literal outcomes; 105–124 domain, deterministic sampling, rounding, grammar and range sweeps | Keep as directly runnable owned prototype test, not registered product tests. The 24 base examples cover equivalent/non-equivalent polynomials, square root sign/domain, trig identities, distinct log bases and aliases, exponent spelling and precedence, mixed domain, tiny-scale formula and changed denominator, algebraic cancellation, exponential constant, uncertain tolerance, signed operators, and substituted versus wrong variant values. Key usability checks negative/zero boundaries and fixed value avoiding pole; an invalid key must return undecided for itself and for an unrelated answer across 500 ranges. Cancellation around zero may be equivalent or undecided, never different across 1,998 ranges; each of 500 further ranges checks polynomial and tangent equivalence. Equal inputs repeat points, changed fixed values differ. Calculations preserve exact value/fit, the 3 fitting literals and 2 non-fitting cases; 13 malformed/unsupported notations and disallowed function must throw. Separable as an owned test corpus only if production FormulaKey lands under Task 58 and accepts those rules; no production formula owner at pin. |
| `.scratch/experiments/checks/web-selectors.mjs` | 12–56 owned parser/matcher; 78–89 manual correctness observations; 57–77,90–109 measurements | Keep historical HTML/CSS comparison and separate genuinely owned tests from observations: 12 small selectors compare two engines over type/class, ancestry/direct child, ID, exact/presence attributes, selector lists/no-match and case handling; five hard-coded case sensitivity counts, eight invalid forms (pseudo, wildcard, two sibling forms, empty/dangling/malformed syntax), and five-part depth rejection directly test the proposed owned lexer/matcher. The three `!important` declarations only observe CSS parser value/priority representation, not an owned adapter. Four page profiles × five selectors are compared/timed with parse baselines; ten sets × ten pages sample corpus costs (incl. repeated class, many distinct classes and deliberately over-budget common set); worker deadline/error text is observational, not a passed latency assertion. Only bounded grammar and owned matching correctness could transfer to Task 52 once there's a production WebRule owner; no vendor benchmark or library-only representation test should follow. |
| `.scratch/experiments/exercism/check_rules.py` | 7–46 classifier inputs/language diagnostics; 49–81 precedence and report-validation; 84–116 independent named expected outcomes and manual mismatch tally | Preserve historical comparison, not a registered test or a gate: loops saved directory names, derives `reference_passes` and prints mismatches without making them a failing process exit. Distinguishes timeout before OOM, interrupted vs malformed report, runner/reference failure vs solution compile or runtime, wrong-answer vs runtime details by language, non-executed/missing tests, duplicate/unknown names, obsolete version and inconsistent status. Expected families cover passing correct/output variants, wrong/diagnostic-output/shared-state variants, compile/signature/type/missing-function, runtime import/init/first/last/all exception and early exits, interrupted/timeout/memory/low-memory, fixture missing/broken, and configuration/runner distinctions: module-index, cache/task-ID/repeat options, heap `-no-option`, TypeScript missing-function/wrong signature/broken tests/exit-one and Go recursion. Active authored classification has its own owner and witnesses, so do not import the replay loop or promote runner-specific historical heuristics as current product requirements. |
| `.scratch/experiments/exercism/trial.py` | 12–55 three profiles and 22 expectations, 58–87 measured harness, 90–96 manual main | Keep historical measurement, not an automated assertion: prints BAD/mismatch total but does not fail on mismatch. The same six rows in Python, Go and TypeScript are helper+stdin success, syntax/build failure, runtime exception, nonzero runtime exit, timeout and memory limit; Go adds type error and missing main, TypeScript type error and heap memory. Archive framing separates fixed input from source files; marker and measured exit distinguish build/run after timeout and OOM precedence. Captures contain wall time, outcome, native exit/OOM and truncated stdout/stderr; do not read or rerun them. Marker classification belongs to this harness, not a documented current production adapter obligation. The three harmless shared cases per language have a distinct downstream Task 03 evidence consumer, not a second current gate. |
| `.scratch/experiments/rpc/probe.mjs` | 15–79 manual pinned-Host preconditions/teardown; 81–125 request/stream wiring; 127–179 installed bundle plus UI stubs; 181–211 two-process round trip and read-only persistence witness | Keep historical spike integration, no test registration. Own witnesses are scoped launch/readiness with fixed origin and before/after no-listener checks and child exit; private bootstrap handling; refused unauthenticated vs successful authenticated write; exact typed not-found details vs malformed request; two items before physical interruption, then exactly two resumed and a normal end. Fresh process reads the same row; installed bytes must equal built artifact, wrapper registers intended module, stubbed sidebar panel yields exact saved/error/events results and disposes resources. DB read confirms the stored row (mode is printed, not asserted). This is not current product routes/UI or equivalent to E2E and not a reason to run the historical endpoint; preserve but do not transfer the vendor/platform details. |

### Independently reviewed test candidates

The independent reviewers verified the 49 original candidate decisions with actual pinned tests and their named survivors. The table keeps each exact target and its condition. A kept or held case protects a distinct or unproved obligation; none is silently discarded. Recheck all retained witnesses against the integrated source before work starts; approve only from the revised map. Archive scope does not authorize reruns or changes to results/captures.

| Candidate and pinned target | Independently verified disposition and named evidence | Preserved risk and coordination |
| --- | --- | --- |
| AUTHORING-1 | **Delete only baseline JPEG row** at `tests/host/authoring/read-course-icon.test.ts:243`. `passes an inclusive native byte cap and detects the image from bytes, not its name` at :219–225 uses the same default `jpeg` (:103), same path (:115), exact bytes/format. | Other format parsing, image variants and cap/over-return stay. |
| AUTHORING-2 | **Replace stimulus only, after SH-P6.** `tests/integration/course-publication-outcomes.test.ts:334–364`, `keeps the active view and earlier acknowledged rows after deciding SQLite %s`, stays two cases. Inject raw disk-full / generic rejection before persisting the exact `courses` key; observe one attempt and absence of confirmation emission. Prefer scoped table `put` (the pinned `atDecidingPut` uses vendor internals; not a new preferred seam). The verified owner is `commit-authored-course.ts:43–59` → `record-writer.ts:52–67` → `writeConfirmed`. | Actual reopen :263–271 with previous authority/history and hidden acknowledged change/plan/composition/step/file survives. Keep both possible unknown states :366–394, late native ACK :397–410 and actual process-loss boundaries. Do not feed mapped product failures into this route. |
| AUTHORING-3 | **Replace stimulus only, after SH-P6.** `tests/integration/recover-course-changes.test.ts:399–433`, `requires a positive native delete acknowledgement without losing the previous view`; reject exact `course_changes.delete` before mutation at :408–424 and check key, one call, typed failure and unchanged prior/pending rows through the real repository and `recover-course-changes.ts:48–60`. | Restore test seam before the real queued earlier delete `true` versus later recovery delete `false` (:426–430); retain native cleanup/reopen at :73 and all preservation/recovery predicates. The generic put case is not delete ACK coverage. |
| AUTHORING-4 | **Delete only missing-composition arm** of `tests/integration/course-metadata-publication.test.ts:880–895`. `does not publish either module when the later composition cannot be verified`, `tests/host/authoring/grouped-authored-publication.test.ts:244–265`, returns undefined on the exact addressed read and asserts entity, key, reason and no change, authority or publication event despite an earlier composed module. | Keep native changed composition (same read path, different mismatch branch), native publication/reopen :332/:697–721, and separate missing file, plan or step. |
| AUTHORING-5 | **Replace oracle, not coverage.** `tests/host/authoring/grouped-authored-publication.test.ts:267–278`, `cancellation after one step acknowledgement prevents dispatching the next step`: fake writer :125–130 swallows aborted writes before logging. Use the actual `createRecordWriter` with typed tables to record exact first put and abort as that put acknowledges; assertions must be at native-table dispatch, not at guarded writer invocation. | Keep treated-as-cancelled result, first step and staged file effects, unchanged authority, no put for second step/composition/plan/change/course or notification. Positive grouped flow :167–216 and existing publication cancellation remain separately. No production guard is needed. |
| DEL-1 | **Merge duplicate tail** in `tests/integration/course-deletion-decision.test.ts:512–545`, `handles guarded cancellation at the %s dispatch`: :528–542 always rejects the next call on a fresh invocation (first confirmation write), independent of outer row. Keep the `course` tail after its acknowledged answer. | Retain both `ABORTED` guards, pending absent, independent confirmation counts 0 versus 1, exact error identity/no decision; native-shaped known/unknown outcomes at :306–336 are not the tail. |
| DEL-2 | **Replace spy-call assertion**, `tests/integration/course-deletion-inventory.test.ts:730–766`, `checks a known interrupted pair and a retained receipt, without producing either during inspection`. This case is the required survivor with a stronger observable: independently snapshot sorted names and exact bytes/identity before and after each linked-pair, partial-receipt, receipt-only and refused-inspection observation. Do not replace capture with a no-op. | Keep the receipt substitute and exact returned placements plus missing-metadata refusal; prevent byte-identical link replacement by checking live identity/relationship. Reproof :768–819 and restart removal in deletion recovery :181–254 cannot supply the no-mutation assertion. |
| DEL-3 | **Delete only with named retained survivor.** `tests/host/authoring/finish-course-deletion.test.ts:322–331`, `ordinary archive calls the native registry with the known conversation ID and no options`. `tests/integration/course-agent-host.test.ts:268` exercises same binder and checks `failedSessions: []`, exactly one ID argument (no options), observed archive state (:196–209) and no reopen replay (:430–431). | Real workspace registry branch is conditional at :45–65, asserting substitute remains for ordinary run. Keep both branches, all failure/precondition cases :333–374, and separate reply-gating and cleanup. Otherwise keep this cheaper case. No evidence that installed branch ran. |
| DEL-4 | **Delete exact early refusal duplicate** `tests/host/authoring/preview-course-deletion.test.ts:113–126`, `returns an inventory refusal without consulting disclosure or conversation metadata`. `requires complete proof before preparing a question and returns pending or missing directly`, `tests/host/authoring/decide-course-deletion.test.ts:272–293`, reaches this preview branch, asserts exact newer record with version, no describe, no prepare. | Preserve both valid/damaged preview tests and separate native-shaped accepted showing :295–334. |
| DEL-5 | **Replace fixture only** in `tests/integration/course-deletion-decision.test.ts:168–221`, `the storage boundary refuses stale, cancelled or malformed deciding intents`. Reuse the controlled table shape (`course-deletion-recovery.test.ts:426–471`, not the differently seeded fixture wholesale); real decision/inventory binder with identical raw seeds. Reset observations after each setup write. Use both no attempted mutation (observe table `put`/`delete` entry, e.g. existing `intercept.before`) and no ordinary writer call; `affected` alone logs only completed mutations. | Exact stale number, same-number scope drift, newer row, pre-abort and invalid damaged question ID, no final guard call and empty confirmations. Keep native ordinary decision/reopen at :547–573 and damaged direct ACK/reopen :223–304; no native error or post-ACK test gets replaced here. |
| LIB-1 | **Merge** `tests/host/library/rpc-errors.test.ts:265–269` into `getCourse exposes only a bounded deletion diagnostic for %s` :309–357. Surviving persisted-case setup uses the same owned `getCourse` mapping; add independent exact `dsh-learn/course-deleting` for both failed and null outcomes. | Preserve exact bounded public details and null/sanitized distinction. Retain addressed port/signal/no list-dispatch assertions in the other :285–305 rows (can also carry to strengthened survivor); keep step/program mappings. |
| LIB-2 | **Merge** `tests/integration/agent-course-snapshot.test.ts:208–211` into readable-plan row of `list and detail prioritize a newer current composition over damage` :234–269, same current plan, missing first composition, newer second composition, same Agent Detail call. Add exact full Detail outcome with `entity: 'course'`, `id: courseId` before deletion. | Keep missing-plan row and List output, malformed/unplanned/duplicated pointers, Panel versus Agent threshold precedence. Reading/Files RF-1 proposes a distinct selected-module strengthening at :111–146 in the same file: serialize edits/single integration-test owner, not a duplicate claim. |
| LIB-3 | **Move and strengthen; merge only after ticket 06 coordination.** `tests/integration/library/diagnostic-projection.test.ts:421–430`, `puts diagnostics behind the existing generation boundary`, reads no diagnostic. Add exact default `readStoreGeneration` fixture in Storage generation suite for literal 6/7 unreadable, 8 current, 9 newer with independent version label; retain mutation/cleanup refusal in existing `preserves compatible reads and raw state with a $kind stamp` (`storage-generation.test.ts:58–97`). | Native stamp creation (`initializeStoreState`) cannot replace default read-only classifier; preserve diagnostics ownership fence :400–418, locked generation-7 deletion recovery :387–418 and historical digest `tests/tooling/storage-generation.test.ts:72–89`. |
| LIB-4 | **Replace repeated mounts** in `tests/integration/library/sidebar-availability.test.ts:63–82,200–222` by direct `readSidebarAvailability` (:24–38,45–55 of the owner). Keep all ten typed cases and exact labels/no private arbitrary version, exact name filtering. | Keep `reads the enabled bundle by exact name before Client activation` :36–61 (also non-Remote), `reads optional inventory per call and distinguishes rejection from absence` :171–198 and conditional ordinary actual Plugin Manager :105–169. No claim of installed execution. |
| SH-P1 | **Replace stimulus only**, `tests/integration/host-service.test.ts:685,689,691` in `Host activates private tables or unwinds startup`. Intercept the owned `facility.open` call at :751–788 for all three rows (source settling does not currently enter `observeOpen`). Reject with a raw classified mismatch and hold the rejected acknowledgement in the interrupted row (:744–749,781–783); keep an existing nonfresh native backing fixture to avoid changing gate freshness along with the fault. | Same Learn composition (`private-store.ts:37–75`), public service attached, `not-open`, no private store/activation, gate gone before lock release and restored ownership, including interrupted path :803–820,843–845. Keep real ordinary built open :680,790–877, recovery, failed retry/drain, source-vs-built and distinct generation statuses. Outside ticket 19. |
| SH-P2 | **Replace only corrupted-medium stimulus** at `tests/integration/storage-medium-errors.test.ts:29`, `reports an unreadable SQLite medium as not-open rather than an absent record`. Inject an unclassified error with private marker into real `openNativeDomain` at its narrow facility port, preserve exact supplied domain request and one exact safe warning, `StoreError`, `storage-unavailable/not-open` and public text with no cause/code/marker. | Keep ordinary real routed Host :680/703 and separate classified mismatch/malformed locations. Checking SQLite header and manually damaging fixture bytes adds no independent Learn guarantee. Ticket 19. |
| SH-P3 | **Replace version-mismatch stimulus** at `tests/integration/storage-medium-errors.test.ts:47`, `reports an incompatible version stamped by SQLite as not-open`. Existing `openNativeDomain` catches and maps the raw code itself :46–73: inject `version-mismatch` and assert exact internal diagnostic, public `not-open`, no cause/raw text. | One central mismatch mapping; SH-P1 verifies Host lifecycle and SH-P5 no-store data distinction, not duplicate version corruption. Generic unknown and malformed medium remain separate. Ticket 19. |
| SH-P4 | **Replace all nine physical non-JSON row stimuli**, `tests/integration/storage-medium-errors.test.ts:94–114`. Direct real `openNativeDomain` diagnostic parser plus native-shaped `Error`/`malformed-medium`; existing substitute at :116–140 proves the seam. Use independent pinned diagnostic input literals, not a string generated by Learn; assert exact recognized table/key and unknown-location omission, safe public outcome/message. | Keep all nine location rows (valid and invalid course/plan keys, step incl. revision zero, last-place, preservation, exact profile slot) and every unsafe/unmatched case at :116–140. Remove private physical enactment and duplicate external-only exception assertion, not the parser/record-key matrix. Ticket 19. |
| SH-P5 | **Replace double exercise of mismatch**, `tests/integration/storage-last-place.test.ts:134–153`, `reports unavailable when SQLite refuses to open a newer native domain`. Real `createLastPlaceRepository(undefined, ...)` after SH-P3; keep Host lifecycle proof as SH-P1 or intact existing cases. Repository has exactly this unavailable branch :25–40 and does not receive native error. | Independent exact unavailable (not missing); real `reads the exact last-place value after native SQLite reopen` :83–93 and classification :95–132 stay. A mocked service return is not the repository survivor. Ticket 19. |
| SH-P6 | **Shared replacement, first**, `tests/integration/storage-record-writes.test.ts:109–170`, `maps native SQLite errors and quarantines an unknown outcome without retry`. Use the real `createRecordWriter`/`writeConfirmed` (not only a calibrated mock) with a scoped typed `courses.put` at :120–143 and raw shapes `{ code: 'ERR_SQLITE_ERROR', errcode: 13 }`, known generic rejection/native non-full shape, and `{ code: 'unknown-state' }`; assert exact safe messages/outcomes, no raw private metadata, one attempt, no internal retry, exact key and prior readable row on known refusal. A read or later write rejection on an adapter already unavailable must be expressly controlled at its table read boundary. | Keep one ordinary native guarded put/reopen (`guards strict course writes while leaving unrelated courses writable`, :34–107) and a real reopened prior record in the controlled no-effect case; do not infer durability from unknown. Retry with unavailable adapter models the downstream condition, not Learn poisoning a native unit. Keep actual durable uncertainty probes (AUTHORING unknown both effects, Deletion recovery both effects), not physical SQLite fault generation. Ticket 19 anchors AUTHORING-2/3 and SH-P8. |
| SH-P7 | **Replace vendor-unit spy only**, `tests/integration/storage-last-place.test.ts:482–513`, `refuses a write when the native read fails without reporting an unknown outcome`. Keep real service/repo/writer; keyed raw `get` failure at own table, observe no attempts at either `set_aside_records.put` or `last_places.put`, not native private unit. | Exact `storage-unavailable/read-failed`, `refused` diagnostic and safe correlation even if sink throws, unchanged raw authority and no preservation after reopen. Read refusal isn't unknown write. Ticket 19. |
| SH-P8 | **Replace stimulus for all four rows** at `tests/integration/storage-last-place.test.ts:515–566`, `$ordered failure (unknown: $unknown)`, only after SH-P6. Target raw failure to exact preservation or deciding table, through real `createRecordWriter` and `createLastPlaceTransactions`; let preceding real ACK complete where applicable. Keep both attempt counts and order, exact refusing operation and `refused` versus `unknown-state` log. | Keep reopen evidence (prior active/damaged bytes and no preservation after pre-effect preservation refusal, or retained exact preserved row after deciding refusal); controlled unavailable subsequent adapter state is not independent proof of a Learn quarantine. Late ACK/abort and after-preservation abort :155–243,281–304 are not aliases. Ticket 19. |
| SH-P9 | **Replace self-derived oracle**, `tests/integration/storage-generation.test.ts:17–25,35–40`, `stamps confirmed locked creation before any product write`. `initializeStoreState` gets supported generation from its own default (:70–73); set the expected persisted value independently to literal 8 on initial and reopened `profile` envelope. Keep fixed metadata inputs and assert exact independent result; a fixture whose stamp and expected value are both copied from the writer is insufficient. | Ticket 06 already owns; no definition/generation bump, digest snapshot update, or decode/recovery/timeout change. Coordinate LIB-3 in same file, not a second rewrite. |
| SH-P10 | **Replace only with isolated test seam; otherwise keep.** `tests/integration/profile-lock.test.ts:87–90`, `reports an acquisition failure instead of contention`. `profile-lock.ts:20–32` directly imports `open` and `tryLock`; no production injection parameter. Existing test-only module-spy pattern (`host-service.test.ts:72–74`) gives a candidate route: one-shot rejected `open`, exact `.lock` sidecar and mode, same error identity, no native lock attempt, restore before real cases. | Keep `excludes a real contender until release without locking another profile` :31–50, `a new process acquires the retained lock file after forced termination` :52–85 (real retained inode and release), and existing deadlines. No broadened production signature or suite-wide substituted locking. Outside ticket 19. |
| SH-P11 | **Delete duplicate only** `tests/integration/storage-record-reads.test.ts:18–21`, `describes the required newer release or asks for the latest when unknown`. `reads strict records beside occupied damaged keys after SQLite reopen` :58/:148–163 drives the same `newerRecordAdvice` via `dependentRecordError`, with exact known 4.0.0 and unknown text plus envelope identity. | Keep both independent text literals in that surviving case and retain raw/native reopen and distinct version/predecessor/read damage behavior. |
| PRAC-1 | **Delete exact alias-only duplicate** `tests/host/practice/docker-check-adapter.test.ts:85–92`. `renders one inspect object for a freshly created check but none for an alias` :24–62 checks exact full ID and template guard, independently supplies differing ID, and validates projection on real match. | Keep independent mismatching returned observation, partial input ID/marks and contradictory lifecycle; no runtime Docker requested. |
| PRAC-2 | **Merge** `tests/host/practice/docker-check-streams.test.ts:175–185` into decoded-size row of `rejects %s without touching the driver`, `tests/host/practice/check-run.test.ts:405–417`; first change survivor to canonical +1 byte (single padding, same allowed encoded cap), replacing old +2. Both go through `prepareCheckInput` :50–62 before any driver. | Keep exact `container-not-started` / `Bad input`, no create/start/stop/remove, independent encoded over-limit row and actual attach stream composition. No claim that adapter checks oversized route independently. |
| PRAC-3 | **Merge two, keep one direct generic witness.** `tests/host/practice/runner-outcome.test.ts:125–134` has three rows. Keep e.g. Go `syntax-error` for generic `kind: 'parsed', status: 'error', tests: []`; remove TS `syntax-error` and Python `import-exception`. `go-runner-reports.test.ts:53–63` and `python-typescript-reports.test.ts:88,95,99–105` use the same bytes and real parser with explicit per-profile attribution and version/empty tests. | The known-profile `finishReport` does not prove generic error result (direct fallback :38–59/:89–123 uses pass/fail only), so hold deletion of the last generic row unless equivalent independent typed error/empty fallback is first added. Keep language-specific shapes/messages and unknown-pin handling. |
| PRAC-4 | **Merge four archive Go OOM rows** of `tests/host/practice/go-runner-reports.test.ts:104–118` after strengthening `chooses time, stop and OOM before inspecting even a valid Go report`, `runner-outcome.test.ts:21–36`. Actual `run.json` for low-memory, low-memory-empty-cache, memory-limit and recursion all have false time, exit 0, true OOM and report present. Keep the saved memory-limit report; assert exact retained stdout, stderr and truncation in the owned OOM case, and retain an exact empty-output expectation on identical OOM branch if no other retained full result does. | Keep `time-limit` archive row and causal stop evidence, independent Docker OOM-at-zero :64–71 and stream overflow plus OOM :187–216, and all report-dependent Go cases. No archive deletions. |
| PRAC-5 | **Delete only Python low-memory** at `tests/host/practice/python-typescript-reports.test.ts:111`; `classifies early exits and limits for python/memory-limit` :112/:120–122 has same false time/exit 1/true OOM/absent report and preserves OOM despite absent report and nonzero exit. `runner-outcome.ts:49–56` returns before parsing/profile lookup. | Keep Python hard-exit without OOM, time, report diagnostics and actual OOM observation. |
| PRAC-6 | **Delete only TypeScript memory-heap** at `tests/host/practice/python-typescript-reports.test.ts:116`; `classifies early exits and limits for typescript/memory-limit` :118/:120–122 is the same early OOM branch. **Correction:** both archived `run.json:8–13` have `containerExitCode: 0`; `137` is in the separate `runner` text that `archivedRun` does not consume, not the exit field stated in the proposal. Both false time, true OOM and report present. | Keep distinct heap without OOM (`memory-heap-no-option`), TS absent report in `low-memory`, time and native adapter OOM evidence. |
| PRAC-7 | **Merge only after host-independent survivor**, `tests/integration/practice/runner-ipc.test.ts:83–90` and duplicated overlong tail at `runner-private-handoff.test.ts:52–54`. In private handoff use a dedicated unskipped explicit `'linux'` address test with both primary and fallback too long; retain exact error and unchanged temp directory if observed. Preserve `preserves the Windows pipe address without creating a Unix fallback` :86–89 (same helper, stricter shape). | Keep native listener fallback and cleanup, simulated startup-failure disposal :42–51, ownership replacement :57–70, primary :72–84, privacy and deadlines. Do not retain overlong only in a skip-on-Windows test. |
| PRAC-8 | **Merge after two-row startup witness** in `tests/integration/practice/runner-install-profile.test.ts:556–563`; only then remove `runner-ipc.test.ts:92–98`. For empty and overlength inherited input drive active `startProfileRunnerServer` but no durable recovery; assert exact `Invalid runner token handoff`, input stream destroyed, no Docker command/launch, and observe no call to existing owned `bindRunnerListener` boundary (`local-server.ts:34–40,60`) through a test-only scoped observer. | Empty final directory alone is not proof of no bind (binding could be compensated, fallback/pipe may not use that directory). Otherwise keep both current cases pending proof. Keep auth/status round trip and its failure/deadline cases, descriptor and handoff read/write fault cases, and actual profile qualification. Coordinate ticket 09 (same file, distinct pull contract). |
| PANEL-1 · `tests/client/library/about-content.test.tsx:253–257` · `keeps points, material progress and result independent above the threshold` | **Keep this exact row.** `library/about-content.tsx:26–36` currently uses supplied `passed`, but these four fixtures are arithmetically consistent. After removing L253, an accidental local recomputation `score === passThreshold` would pass the remaining three About cases at L245, L259, L267; the Host table `uses score $score and threshold rather than $progressPercent% progress for the section` (`tests/host/library/course-list-projection.test.ts:24–41`) cannot catch a Client regression. | Keep correct formal pass both at and above the threshold with independent score/progress, including both false result texts. A different Client oracle that proves the projection uses supplied facts would be a separately scoped test change, not required for this plan; no changed public data contract. |
| PANEL-2 · `tests/client/library/list-states.test.tsx:172–205` · `a populated page keeps the existing rows without an empty or loading message` | **Merge first in the existing narrow fixture.** `library/list-state.tsx:130–151` selects the same positive-total branch that `the built Client mounts one generated contribution and reads the visible tab after accept` (`tests/client/panel.test.tsx:19–73`) already proves with real row/facts. Move the populated rerender and all three original oracle checks (content, only shell heading, no status) to `a confirmed empty library explains chat while a searchless empty view keeps only its menu` (`list-states.test.tsx:113–126`), as the report's narrow alternative. | One landing point, not both. Preserve the two empty states already in that registration and query/unreadable/loading/failure individually; preserve built external/focus/cleanup checks without coupling to a total heading count in a different composition. Verify the merged fixture uses the same locale and resets `libraryEmpty` where needed. |
| PANEL-3 · `tests/client/library/window.test.tsx:775–790` · `a rejected Remote call exposes a fatal outcome and is not retried in that window` | **Merge first, with a non-no-op view change.** `a stale list rejection allows a new read whose current rejection remains fatal` (`window.test.tsx:751–772`) already reaches the same fatal state after stale rejection and successful refresh. It starts in `all` (L754); copying L783 `setView('all')` would lose the guard. Use a genuinely different view, then failed/invalidated notices, fresh opening and Retry. Assert unchanged trace/count and exact fatal snapshot after each operation (draining the owned async path); preserve mounted first-invocation fatal in `panel.test.tsx:222–239`. | Keep classification probe rejected vs stale case `window.test.tsx:656–676`, typed retryable versus failed watch and `program-refresh.test.tsx:458–474` Program isolation. |
| PANEL-4 · `tests/client/library/about-content.test.tsx:112–118` · `a failed read with a library row never claims the description is missing` | **Merge after Ticket 17 reconciliation.** `retains the matching row only after unavailable storage and retries the same course` (`tests/client/library/about-read-states.test.tsx:83–118`) has the same typed refusal and matching row in mounted About. Place the same `В курс входят` heading and absent `Описание пока не добавлено`/`Темы курса` assertions after the alert/row and before Retry. | Keep separate `a confirmed missing description keeps zero prepared counts and ordered topics` (`about-content.test.tsx:90–109`), internal and unreadable distinctions. Serialize with Ticket 17, retaining its label/focus/no-double-dispatch and pending/recovery evidence. |
| PANEL-5 · `tests/client/step-material.test.tsx:498–523` · `outline retry keeps the independent step body and controls` | **Hold; keep both cases at the pin.** `a streamed outline failure retries the same course and recovers the current lesson and marker` (`tests/client/program-refresh.test.tsx:561–626`) tests `preparation`, with no `getStep` port; the candidate tests a `course` notice which starts both an actual selected-step refresh and an outline failure, keeps the same material node and Next, and counts Step reads around outline-only Retry. Copying one marker check, or replacing the topic, is not a same-input survivor. | The two cases have different risk today. Reconsider only after Ticket 17 and a single demonstrably able lifecycle (typed exact addressed Step traces; preserve both notice contracts, one outline status, both `aria-current` roles, same loaded body/Next during and after Retry, no extra Step callable from Retry and owned pending/focus). Keep `one material status and one outline status coexist while their own reads wait` at `step-material.test.tsx:526–549`. |
| PANEL-6 · `tests/integration/client-module.test.ts:5–10` · `the Host half exports a plugin entry` | **Merge first; one Host-owned edit.** `isolated launcher profiles gate native consumers and capture pre-open freshness` (`tests/integration/host-service.test.ts:891–938`) calls `loadHost` (L88–95) to import the identical built `lib/index.js`; the second profile actually mounts it (L900–919). Check baked `name === 'dsh-learn'` and `typeof apply === 'function'` there before dropping the standalone smoke. | Keep native Host composition, no conditional stand or external install dependency, package Web registration and Client smoke separate. Coordinate with Host reviewer/owner, not panel fixture APIs. |
| PANEL-7 · `tests/e2e/stand.spec.ts:247–290` · `product-2 discovery through the native chat` | **Hold; retain existing scenario and describe it as title-only evidence.** `product-3 discovery through the native chat` L323–395 proves `learn_course_read:list`, not addressed `course`. `captureCourseResults` L292–320 is an existing candidate seam, not proof this replacement already works. Under separately authorized validation, require one sanitized successful `learn_course_read:course done.` frame tied to the independently pinned map fixture (`tests/fixtures/sample-course/sample.ts:56–76`): title, three module names, zero progress and score in the actual frame fields, not just model-generated prose, plus meaningful reply and single outbound receipt. Wait for the existing completion signal before capture; only replace the weak predicate once verified. | Existing stand driver and private sanitized evidence format only, no second submission/vendor exercise, retry/fallback, or change of run safety/auth/ownership. Preserve installed Learn flow and physical focus and the Task 45 fixture separately. Ticket 17 does not write `stand.spec.ts`. |
| RF-1 · `tests/host/reading/read-agent-course.test.ts:82–102` · `exposes the shared module view for an unprepared module in program order` | **Merge first.** `read-agent-course.ts:77–98,150–154` calls the same shared Program projection from Agent detail using the selected plan index. Strengthen Library-owned `only expands a requested current module, including an unprepared one` (`tests/integration/agent-course-snapshot.test.ts:111–146`) from partial matching to exact nested `view.module` equality: fixture `unpreparedId`, number `'2'`, `'Areas'`, weight `60`, max `12`, readiness/caption `'not-prepared'`, zero score/progress, `completed: false`, `lessons: []`. The fixture plan actually provides that second module (L58–74). Keep the independent Program `projects the ordered plan and only published lessons while awaiting diagnosis` (`tests/host/reading/program.test.ts:9–118`). | Retain Agent no-expansion on omitted selection, missing-module typed address and no metadata lookup. Drop only the direct helper registration and its test import, not the production export. Coordinated with `pruning-review-host`; Library owns the shared file, LIB-2 changes a distinct current-pointer precedence case at L184/L234, and edits to the one file must be serialized. |
| RF-2 · `tests/host/reading/course-file-http.test.ts:298–309` · `withholds unclassified step media rather than relying on its declared image type` | **Merge registration, not authorization variant.** Add a dedicated `HEAD` row to `masks missing, foreign and excluded file facts alike ($index)` (`course-file-http.test.ts:1174–1214`) with exact course/file and browser audience, role `step-media`, `image/png`, no `use`: assert 404, null body, independent CSP, no diagnostic/open. Array currently splits role mismatch and lack of use across different rows. Neither existing GET row covers the declared image plus HEAD combination. | Do not convert existing eight GET rows or relax their exact JSON + conditional `If-None-Match`/pre-open order; test the original HEAD method and data independently. Retain allowed `serves an owned structured image through the ordinary step-media role` L311–320 and real native GET/HEAD at `tests/integration/reading/native-course-file-http.test.ts:125–192`. |
| RF-3 · `tests/integration/course-file-references.test.ts:168–192` · `captures independent leftovers when one course lookup fails` | **Replace only unrelated setup, with same named survivor.** L169 consumes only `directory` from `fixture` (L155–165); the created finalized file from `candidate` (L118–152) produces no relevant temporary filename. `captureCourseLeftoverFiles` and `listCourseFiles` own the within-root traversal (`course-leftover-inventory.ts:19–46`, `course-leftover-traversal.ts:10–29`). Use an owned real temp directory/proof and exact two course/temp entries, keep order-agnostic first-lookup throw, exact successful sibling identity and untouched failed sibling bytes. | Reuse the setup shape, not the fault, of `does not capture a staged file from a replaced %s` L67–116. Keep lost-root/replacement checks, and native `native extension rows, preserved rows and published history retain referenced files` L234–290, where DB and write acknowledgement do matter. No change to filesystem proof; inform common Storage owner. |
| RF-4 · `tests/integration/reading/source-records.test.ts:587–598` · `requires a chat text material to have no source location` | **Replace after adding a direct keyed parser test.** `materials/storage/source-records.ts:8–38,167–170` owns the privacy rule and `source-snapshot.ts:256–269` classifies/projects without special-case chat handling. In the proposed `tests/host/materials/source-records.test.ts`, use matching independent material key, paired same valid `chat-text` payload with null location (exact readable data) and with location (`undefined`). Keep `classifies damaged, newer, missing and foreign records without changing them` (`source-records.test.ts:500–565`) for typed damage/report/no writes and `projects only title and version basis from the exact course and acting plan` L196–222 for real valid projection without private fields. | No source behavior or privacy relaxation. RF-4 and RF-5 share the proposed parser file, not registrations; one Materials owner/edit, retaining their distinct keys and malformed facts. |
| RF-5 · `tests/integration/reading/source-records.test.ts:600–643` · `rejects invalid stored states, counters and nested result facts without coercion` | **Replace the matrices at parser level and retain a shorter named native adapter case.** Direct `parseMaterialVersionRecord`/`parseProcessingResultRecord` (`materials/storage/source-records.ts:40–65,68–119,177–195`) must reject independently keyed examples for all six version rows (no-copy state/file inconsistency, no-copy reason, full missing checksum, fractional page count, surplus origin location, illegal stored state) and all six result rows (key/result mismatch, string count, reversed range, duplicate gap, contentless inline text, surplus text field). Keep exact valid keyed version/result including one gap. Shorten original named native registration only after keeping one exact damaged version and one exact addressed damaged result (prefer result-number mismatch), then the valid null-content result yields `readable` empty array (`source-snapshot.ts:271–292`). | Keep existing `reads the immutable pinned excerpt and keeps the erasure marker after restoration` L263–314, and all byte/authority/race witnesses. Separately retain `classifies damaged, newer, missing and foreign records without changing them` L500: its `readFragments` damage arises from the version and does not replace a damaged result row. |
| TA-1 · `tests/tooling/rpc-generator.test.ts:195–200` · `the artifact writer requires the workspace root before the artifacts` | **Delete once through Ticket 13 / TO-3, not again in later pruning.** Its direct `Reflect.apply` with missing data is unrelated to our invocation at `scripts/build.ts:22–35`. `one build exposes a new typed method on both faces and rebuilds over prior output` L67–120 depends on actual correct root/artifacts wiring and would fail on the lost output. For Ticket 13's separate negative requirement, `diagnoses unregistered protocol project` and `diagnoses missing workspace protocol alias` L136–180 call `buildPlugin(root, pkg)` with malformed *owned* inputs; their expected later Remote resolution diagnostic, absent JS and known fixture distinguish an early wrong-argument throw. Keep explicit diagnostics for all five inputs and `reports the compiler diagnostic for calling the unary Remote decorator` L185–193. | At implementation, show the owned negative diagnostics still run through the normal wrapper, not just the positive build. If the required negative witness cannot be demonstrated, follow Ticket 13's documented owned invocation/diagnostic option using the same workspace; never add a direct dependency fault case. No build behavior changes. |
| TA-2 · `tests/tooling/rpc-generator.test.ts:122–134` · `root discovery requires a Host aggregate config and packages directory` | **Delete separately after Ticket 13 file ownership clears.** All three calls go directly to dependency `findWorkspaceRoot`; there is no production consumer in `scripts/`, and `scripts/build.ts:22–30,58–66,95–104` derives/passes explicit roots. `docs/RPC-BUILD.md:22` is troubleshooting, not an owned discovery wrapper. Preserve the actual explicit-path non-ASCII workspace in `one build exposes a new typed method on both faces and rebuilds over prior output` L67–120 and the two owned aggregate config/alias input mutations in `diagnoses %s` L136–180. | These survivors prove explicit root and config behavior, not vendor discovery. No replacement vendor coverage; remove only test-local unreferenced imports when applicable. Distinct from TA-1 but serialize by tooling owner because same file. |
| TA-3 · `.scratch/exercise-mvp/tests/integration.js:4–21` · `wrong` and `invalid` branches for Python, Go, and TypeScript | **Hold; preserve six historical branches for now, no replay.** They accept either fail/error and do not prove runner classification, but they do prove the archived owned `runExercise` reaches report readback and returns normalized non-pass outcomes without turning them into thrown invocation errors. Merely adding synthetic `fail` data to `parses Exercism reports and preserves solution error` (`.scratch/exercise-mvp/tests/runner.test.js:11–16`) would prove `parseReport` (runner L87–102) only, not forwarding from `runExercise` (L104–148). | Before any later approved archive edit, keep all three correct ordinary adapter branches and existing error/malformed cases, independently assert synthetic exact `fail` with aggregate/per-test name, message and output, and demonstrate owned forwarding of rejected submissions without vendor reruns or new driver/behavior. If no existing owned seam can do that, keep the historical branches. Write permission for authored files is not authorization to rerun Docker/runners or touch archived captures/results. |
| TA-4 · `tests/tooling/rpc-fixture-package.test.ts:135–145` · product half of `packs the generated Host and Web fixture without putting it in the product` | **Merge first.** Same built `packages/learn` archive, pack executable, archive reader and product checker are already proven by `the archive has usable library exports, keeps SQLite private and excludes the sample` (`tests/tooling/package.test.ts:302–378`). Move the exact `lib/client.js` fixture marker, path exclusions `rpc-fixture`/`protocol-build-only`, and full archive body marker checks from L141–145 before dropping the second product pack. | Keep copied fixture build/types/pack/exports/map/expected product-checker refusal (L71–134), actual product checker and sample exclusions. Update the stale ownership sentence in `docs/RPC-BUILD.md:16` in the later approved write set, and name the fixture test for its surviving fixture-only job; if documentation/write-set coordination is not approved, defer the consolidation. No packaging or gate behavior change. |

### Pre-pruning test counts

Report after implementation with the same project selection, existing skip conditions, unchanged gates, timeouts and floors. For project path reconciliation use the pinned inventory above; runtime counts on the reviewed Group 1 check include the new measurement fixture and are intentionally not a claim about archived or conditional installed checks. Record actual changed cases by group and distinguish removed registrations, merged table rows and replacement witnesses. No reduction target.

| Scope | Before pruning | After pruning |
| --- | --- | --- |
| Authored static inventory | 168 test, support and archival-verification paths at Survey pin | Pending authorized implementation; reconcile paths and owners |
| Node/Client aggregate | 2,220 passed, 3 existing skips (2,223 collected); 121 files at Group 1 final check | Pending comparable run and count of each affected project/group |
| Offline stand helpers | 49 passed; no stand started | Pending comparable run |
| Conditional installed product/fixture and historical manual checks | Not run for this audit; named surviving paths above | Report actual separately authorized results and unobserved scopes |

The unchanged tooling storage test `tests/tooling/storage-generation.test.ts:72` protects the independent published shape digest. Two first-group default runs timed out at its existing 5-second limit, not on a digest assertion. It passed in isolation and in the full two-worker run using the unchanged test set and limits. It performs owned shape checking through the existing TypeScript program, not a test of SQLite; the timing pattern is consistent with worker contention, but a root cause was not independently isolated. Keep its exact checks and thresholds; neither the timeout nor a target count is a reason to prune it.
