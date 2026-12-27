# Milestone 1 refactoring survey

## Pins

Source and checklist commit: `29105af4e7c268448ce39c1e206c4249fdfd4e6d`. Checklist blob: `b17976925f90dd4f0385834415537a9920c49172`.

All unqualified repository paths, line ranges and evidence below refer to that Git pin. The governing recipe is `docs/agents/refactoring.md:20–32,52–66`; the checklist is `docs/agents/refactoring-checklist.md:9–89`; item 42 is at line 31. See `AGENTS.md:96–120`, `docs/ARCHITECTURE.md:5–90,154–176`, the design pattern catalog, the worked Survey example, and `GLOSSARY.md` with ADRs 0001–0003 for the corresponding policy and names.

**Decided by Dot:** Use the canonical project skill from `.agents/skills/improve-codebase-architecture/SKILL.md` (expanded for this step) when absent from the installed catalog, with `codebase-design` and `dsh-orchestration`. Use this Survey record instead of the generic HTML and follow-up question. No profile or skill installation.

## Inventory and assignments

`git ls-tree -r -z --full-tree` supplied 1640 exact paths: 615 included, 1025 excluded, 0 unresolved. The NUL-delimited tree and classified path multiset match. Included paths and primary lists match with no duplicate owners or extra paths. This establishes structural reconciliation only.

| Shard | Primary owner (role) | Assigned paths | Fully read |
| --- | --- | --- | --- |
| Authoring | `authoring` | 69 | 41 |
| Host and storage | `storage-host` | 63 | 63 |
| Reading and materials | `reading` | 73 | 73 |
| Library and Client | `library-client` | 103 | 60 |
| Practice | `practice` | 81 | 57 |
| Tooling | `tooling` | 74 | 58 |
| Execution probes | `execution-probes` | 98 | 98 |
| Research probes | `research-probes` | 54 | 53 |

This is one classification per path; the included rows for each shard are its exact path assignment. Exclusion codes share a rationale for paths with the same proven role; neither tracking nor ignore rules determined the code inventory.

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
| `docs/agents/task-runs.md` | excluded | `repo-reference` |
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
| `docs/research/typed-rpc-and-streams.md` | excluded | `repo-reference` |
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
| `task03-capture` | Numeric summary emitted by the Task 03 evidence procedure, not its authored input; `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:258` and `.scratch/dsh-learn-roadmap-03/evidence.mjs` (summary producer). |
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
| `runner-sql-output` | Captured result from project procedure, not the procedure or source of the case; `.scratch/experiments/exercism/sql.py:30–38,58–78`, `.../sql_types.py:38–43`. |
| `mineru-output` | Captured MinerU or prototype-worker output, not the expected corpus; `.scratch/experiments/README.md:35–62`. `truth.json` is instead assigned to Research probes as known-text scoring fixture. |
| `mineru-corpus` | Public-domain book extract, not project-authored material; `.scratch/experiments/README.md:62` lists attribution. |
| `vector-output` | Recorded measurement/outcome, not a script or authored fixture; `.scratch/experiments/README.md:64–81`. |
| `vector-corpus` | Third-party corpus derived from licensed Wikipedia articles, not authored questions or code; `.scratch/experiments/README.md:78–83`. |
| `rpc-output` | Captured probe output or generated remote/host descriptor capture; `.scratch/experiments/README.md:85–93`. The authored generator and shim are included separately. |
| `storage-output` | Captured storage probe output; `.scratch/experiments/README.md:95–97` identifies the generating procedures (assigned separately). |
| `checks-output` | Captured selector probe output, not its procedure; `.scratch/experiments/README.md:99–104`. |
| `package-icon` | Non-code bundle display artwork, not configuration or runtime module; `README.md:38–54` and the SVG file role. |
| `stepik-reference` | Research prose and observed design-derived data, not Learn implementation; `docs/design-research/stepik/README.md:1–16,18–26,43–59`. |
| `penpot-reference` | Native design review/specification/checkpoint, not program code or executable test fixture; `docs/design/penpot/design-workflow.md:11–17,27–37`. |
| `repo-reference` | Policy, architecture, glossaries, change notes, contracts, human operations/developer documentation or research, used where relevant as pinned supporting evidence, not an executable program or fixture; `README.md:38–54`, `WORKFLOW.md:30–37,95–99`. |

## Path evidence

Whole-file evidence currently recorded for 503/615 included paths. File counts do not establish applicable checklist coverage.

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
| `packages/learn/src/host/authoring/tools/course-icon-format.ts` | incomplete unread L1–359 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `packages/learn/src/host/authoring/tools/course-question.ts` | incomplete unread L1–225 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `packages/learn/src/host/authoring/tools/course-write-tools.ts` | incomplete unread L1–63 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `packages/learn/src/host/authoring/tools/read-course-icon.ts` | incomplete unread L1–140 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/authored-readback.test.ts` | incomplete unread L1–268 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/change-course.test.ts` | incomplete unread L1–257 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/confirmed-publication.test.ts` | incomplete unread L1–103 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/course-change-record.test.ts` | incomplete unread L1–114 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/course-question.test.ts` | incomplete unread L1–310 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/course-update-store.test.ts` | incomplete unread L1–327 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/decide-course-deletion.test.ts` | incomplete unread L1–401 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/finish-course-deletion.test.ts` | incomplete unread L1–374 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/grouped-authored-publication.test.ts` | incomplete unread L1–278 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/link-course-conversation.test.ts` | incomplete unread L1–374 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/plan-version-record.test.ts` | incomplete unread L1–181 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/preview-course-deletion.test.ts` | incomplete unread L1–126 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/read-course-icon.test.ts` | incomplete unread L1–524 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/host/authoring/update-course.test.ts` | incomplete unread L1–320 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-agent-host.test.ts` | incomplete unread L1–590 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-agent-records.test.ts` | incomplete unread L1–444 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-agent-update.test.ts` | incomplete unread L1–294 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-conversation-link.test.ts` | incomplete unread L1–115 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-deletion-decision.test.ts` | incomplete unread L1–573 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-deletion-inventory.test.ts` | incomplete unread L1–819 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-deletion-recovery.test.ts` | incomplete unread L1–1155 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-metadata-publication.test.ts` | incomplete unread L1–972 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-publication-crash.test.ts` | incomplete unread L1–134 | Pinned packet materialized but not inspected; no behavioral conclusion. |
| `tests/integration/course-publication-outcomes.test.ts` | incomplete unread L1–410 | Pinned packet materialized but not inspected; no behavioral conclusion. |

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
| `packages/learn/src/host/library/tools/course-tool-answer.ts` | incomplete — unread L1–226 | Pinned packet prepared; no personal inspection yet |
| `packages/learn/src/host/library/tools/course-tool-error.ts` | incomplete — unread L1–231 | Pinned packet prepared; no personal inspection yet |
| `packages/learn/src/host/library/tools/course-tool-operations.ts` | incomplete — unread L1–103 | Pinned packet prepared; no personal inspection yet |
| `packages/learn/src/host/library/tools/register-course-tools.ts` | incomplete — unread L1–306 | Pinned packet prepared; no personal inspection yet |
| `tests/client/axe.ts` | incomplete — unread L1–12 | Pinned packet prepared; no personal inspection yet |
| `tests/client/built-client.ts` | incomplete — unread L1–55 | Pinned packet prepared; no personal inspection yet |
| `tests/client/lesson-frame.test.tsx` | incomplete — unread L1–396 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/about-actions.test.tsx` | incomplete — unread L1–134 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/about-content.test.tsx` | incomplete — unread L1–317 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/about-navigation.test.tsx` | incomplete — unread L1–549 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/about-read-states.test.tsx` | incomplete — unread L1–481 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/course-items.test.tsx` | incomplete — unread L1–254 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/list-states.test.tsx` | incomplete — unread L1–205 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/views.test.tsx` | incomplete — unread L1–348 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/watch-changes.test.tsx` | incomplete — unread L1–302 | Pinned packet prepared; no personal inspection yet |
| `tests/client/library/window.test.tsx` | incomplete — unread L1–790 | Pinned packet prepared; no personal inspection yet |
| `tests/client/mounted-panel.ts` | incomplete — unread L1–273 | Pinned packet prepared; no personal inspection yet |
| `tests/client/native-primitives.ts` | incomplete — unread L1–44 | Pinned packet prepared; no personal inspection yet |
| `tests/client/panel.test.tsx` | incomplete — unread L1–244 | Pinned packet prepared; no personal inspection yet |
| `tests/client/program-page.test.tsx` | incomplete — unread L1–430 | Pinned packet prepared; no personal inspection yet |
| `tests/client/program-refresh.test.tsx` | incomplete — unread L1–708 | Pinned packet prepared; no personal inspection yet |
| `tests/client/step-material.test.tsx` | incomplete — unread L1–558 | Pinned packet prepared; no personal inspection yet |
| `tests/client/step-source-image.test.tsx` | incomplete — unread L1–766 | Pinned packet prepared; no personal inspection yet |
| `tests/client/step-window.test.tsx` | incomplete — unread L1–647 | Pinned packet prepared; no personal inspection yet |
| `tests/e2e/library-appearance.ts` | incomplete — unread L1–705 | Pinned packet prepared; no personal inspection yet |
| `tests/e2e/library-fixture-change.ts` | incomplete — unread L1–68 | Pinned packet prepared; no personal inspection yet |
| `tests/e2e/stand.spec.ts` | incomplete — unread L1–1465 | Pinned packet prepared; no personal inspection yet |
| `tests/e2e/text-step-appearance.ts` | incomplete — unread L1–140 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/course-agent-wiring.test.ts` | incomplete — unread L1–1058 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/course-list-projection.test.ts` | incomplete — unread L1–60 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/course-record.test.ts` | incomplete — unread L1–146 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/course-tool-answer.test.ts` | incomplete — unread L1–485 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/course-tool-requests.test.ts` | incomplete — unread L1–314 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/course-tool-visibility.test.ts` | incomplete — unread L1–683 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/library-changes.test.ts` | incomplete — unread L1–184 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/list-agent-courses.test.ts` | incomplete — unread L1–161 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/list-courses.test.ts` | incomplete — unread L1–275 | Pinned packet prepared; no personal inspection yet |
| `tests/host/library/rpc-errors.test.ts` | incomplete — unread L1–862 | Pinned packet prepared; no personal inspection yet |
| `tests/integration/client-module.test.ts` | incomplete — unread L1–10 | Pinned packet prepared; no personal inspection yet |
| `tests/integration/library/course-list-snapshot.test.ts` | incomplete — unread L1–669 | Pinned packet prepared; no personal inspection yet |
| `tests/integration/library/diagnostic-projection.test.ts` | incomplete — unread L1–430 | Pinned packet prepared; no personal inspection yet |
| `tests/integration/library/native-rpc.test.ts` | incomplete — unread L1–471 | Pinned packet prepared; no personal inspection yet |
| `tests/integration/library/sidebar-availability.test.ts` | incomplete — unread L1–222 | Pinned packet prepared; no personal inspection yet |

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
| `tests/host/practice/check-run.test.ts` | incomplete: unread L1–480 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/container-run.test.ts` | incomplete: unread L1–184 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/docker-check-adapter.test.ts` | incomplete: unread L1–197 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/docker-check-cleanup.test.ts` | incomplete: unread L1–397 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/docker-check-streams.test.ts` | incomplete: unread L1–216 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/go-runner-reports.test.ts` | incomplete: unread L1–191 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/local-docker.test.ts` | incomplete: unread L1–64 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/owned-cleanup.test.ts` | incomplete: unread L1–134 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/python-typescript-reports.test.ts` | incomplete: unread L1–181 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/runner-active-wait.test.ts` | incomplete: unread L1–95 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/runner-change-state.test.ts` | incomplete: unread L1–192 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/runner-check-discovery.test.ts` | incomplete: unread L1–94 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/host/practice/runner-outcome.test.ts` | incomplete: unread L1–134 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-change-replies.test.ts` | incomplete: unread L1–242 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-changes.test.ts` | incomplete: unread L1–150 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-dispatch.test.ts` | incomplete: unread L1–163 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-engine-status.test.ts` | incomplete: unread L1–78 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-install-profile.test.ts` | incomplete: unread L1–563 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-ipc.test.ts` | incomplete: unread L1–98 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-listener-lifecycle.test.ts` | incomplete: unread L1–103 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-native-product.test.ts` | incomplete: unread L1–500 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-private-handoff.test.ts` | incomplete: unread L1–176 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-recovery.test.ts` | incomplete: unread L1–1042 | No behavior assessed; pinned source materialized but not inspected. |
| `tests/integration/practice/runner-status-response.test.ts` | incomplete: unread L1–147 | No behavior assessed; pinned source materialized but not inspected. |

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
| `pnpm-lock.yaml` | incomplete — unread L1–5107 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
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
| `tests/stand/instances.test.ts` | incomplete — unread L1–134 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/stand/layout.test.ts` | whole L1–114 | Exercises stand paths, environment isolation, forbidden references and startup parsing. |
| `tests/stand/model.test.ts` | whole L1–123 | Uses fake credentials to check selective copy, refusal and workspace build settings. |
| `tests/stand/sample-course-command.test.ts` | incomplete — unread L1–164 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/stand/sample-course-startup.test.ts` | incomplete — unread L1–418 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/stand/serve.test.ts` | incomplete — unread L1–65 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/changelog-policy.test.ts` | incomplete — unread L1–188 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/commit-policy.test.ts` | incomplete — unread L1–34 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/input-limits.test.ts` | incomplete — unread L1–73 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/lint-config.test.ts` | incomplete — unread L1–666 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/package-check.test.ts` | incomplete — unread L1–175 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/package.test.ts` | incomplete — unread L1–567 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/roadmap.test.ts` | incomplete — unread L1–332 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/rpc-fixture-package.test.ts` | incomplete — unread L1–149 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/rpc-generator.test.ts` | incomplete — unread L1–200 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/source-folders.test.ts` | incomplete — unread L1–90 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
| `tests/tooling/storage-generation.test.ts` | incomplete — unread L1–110 | Pinned file materialized, not personally inspected; role and behavior remain unverified. |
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
| `.scratch/experiments/mineru/recorded/truth.json` | incomplete — read L1–20; unread L21–1671 | Expected OCR source text plus document-to-page mappings, only initial lines inspected |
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
| 1 | incomplete — folder ownership and adapters: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — docs/ARCHITECTURE.md:11-24,64-65; common infrastructure is under host/storage and browser-safe rules under shared; composition binds feature adapters | incomplete — full owner placement requires comparing pinned contracts and cross-feature callers; source flow includes reading/service/step.ts:154–172 and reading/storage/step-snapshot.ts:324–390 | incomplete — folder placement and layer ownership: 87 of 103 assigned paths remain unread | incomplete — placement and all cross-layer imports remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 1 across all assigned files and applicable shared contracts. | n/a — .scratch/experiments/README.md:1-6 and .scratch/exercise-mvp/README.md:1-3 identify experiments and standalone prototype, not package feature layers; evidence.mjs:1 is Task 03 only. | incomplete — RPC spike is historical, not product: .scratch/experiments/rpc/packages/learn/src/host/index.ts:1-17; MinerU worker is a prototype: .scratch/experiments/mineru/worker.py:1-3; complete truth input remains unread. |
| 2 | incomplete — entry point composition: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — packages/learn/src/host/index.ts:292-394,396-517 composes feature owners and readiness; rpc.ts:160-254 adapts typed outcomes and limits | clean — packages/learn/src/host/materials/index.ts:1–2 and packages/learn/src/host/reading/index.ts:8–38,44–84 expose and compose feature bindings | incomplete — composition entry points: 87 of 103 assigned paths remain unread | incomplete — entry-point scope and callers remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 2 across all assigned files and applicable shared contracts. | n/a — standalone prototype server.js:32-73 is an experimental HTTP server, not a package composition entry; experiment scripts are historical executable research. | incomplete — RPC composition and feature logic appear together in .scratch/experiments/rpc/packages/learn/src/client/index.ts:17-44; historical purpose matters, and full truth remains unread. |
| 3 | incomplete — separate orchestration and policy: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — packages/learn/src/host/storage/private-store.ts:31-76 coordinates lifecycle; startup-recovery.ts:34-67 sequences recovery; rpc.ts:78-117 maps transport outcomes | incomplete — separation across Host composition and transport outside this shard not fully traced; reading/http/course-file.ts:149–228 adapts reading/service/course-file.ts:9–23 | incomplete — ownership separation: 87 of 103 assigned paths remain unread | incomplete — most orchestration and transport files remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 3 across all assigned files and applicable shared contracts. | n/a — no model-provider orchestration, protocol policy, metadata or settings save workflow in this shard; prototype runner.js:38-160 owns research execution instead. | incomplete — Historical RPC mixes flow in client index :21-42 while host index :20-40 handles separate record and stream; applicability to archival probes and missing truth evidence remain unresolved. |
| 4 | incomplete — cross-feature interfaces and record leakage: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — docs/ARCHITECTURE.md:64 and packages/learn/src/host/index.ts:292-394: composition alone assembles native storage; shared/source-reference.ts:1-24 is independent of Host declarations | incomplete — public feature entry use in reading/storage/step-snapshot.ts:1–15 and materials/storage/source-snapshot.ts:1–5 observed; all external consumers not verified | incomplete — module interfaces and layer leaks: 87 of 103 assigned paths remain unread | incomplete — interfaces and cross-feature calls remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 4 across all assigned files and applicable shared contracts. | n/a — no product feature public modules or typed storage layers in the historical research and standalone prototype; .scratch/exercise-mvp/README.md:1-3 distinguishes the latter. | incomplete — Spike client and host contracts use typed request declarations in .scratch/experiments/rpc/packages/learn/src/host/types.ts:1-10; determine applicability to historical probes and finish truth. |
| 5 | incomplete — cohesion and locality: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — packages/learn/src/host/index.ts:116-394 spans several composition responsibilities and storage directory has many small files; full importer and cohesion comparisons across feature shards remain unverified | incomplete — many file seams across reading/storage, especially bind-course-leftovers.ts:14–69 and owned-leftover-cleanup.ts:21–59; actual deletion-test harm across all callers not established | incomplete — cohesion and file responsibilities: 87 of 103 assigned paths remain unread | incomplete — most lifecycle flows remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 5 across all assigned files and applicable shared contracts. | clean — .scratch/experiments/exercism/probe.py:28-100,124-215 and 242-326 keep case definitions and experimental execution together; repeated fixture files preserve distinct recorded cases, not a product workflow. Cross-area assessment remains separate. | incomplete — Different experimental scripts have different research questions; .scratch/experiments/mineru/worker.py:9-86 combines processing steps; assess practical harm and complete truth. |
| 6 | incomplete — single ownership of product decisions: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — shared/course-search.ts:3-22 and shared/input-limits.ts:1-34 own local rules; cross-shard comparison required | incomplete — reading/service/program.ts:55–140 projects metrics, source availability in materials/model/source-availability.ts:14–20; other feature and panel owners require cross-area comparison | incomplete — product rule ownership: 87 of 103 assigned paths remain unread | incomplete — cross-module ownership comparisons remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 6 across all assigned files and applicable shared contracts. | clean — .scratch/exercise-mvp/src/server/server.js:35-52 uses runner.js:38-43 for the language and size rule; client labels in main.js:8-24 describe editor choices. Historical case expectations in check_rules.py:84-105 serve the research comparison, not a second product decision. | incomplete — Formula comparison rule is localized in .scratch/experiments/checks/formula-check.mjs:50-69; OCR truth entries remain unread. |
| 7 | incomplete — semantic constants and identities: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — shared/course-read-errors.ts:1-28 and storage/course-file-names.ts:3-20 own local literals; compare semantic identities and limits across shards | incomplete — reading/http/course-file-policy.ts:9–14 names response constants and reading/model/file-link.ts:1,6 uses shared route; complete cross-area literal ownership not established | incomplete — semantic constants and unions: 87 of 103 assigned paths remain unread | incomplete — most constants and consumers remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 7 across all assigned files and applicable shared contracts. | incomplete — .scratch/exercise-mvp/src/client/main.js:8-24 and src/server/runner.js:10-23 both list languages with different roles; their intended synchronization is not documented at the pin. Product constants cannot be equated to historical profiles; cross-area comparison required. | incomplete — Research thresholds in .scratch/experiments/mineru/worker.py:26-28,53-60 and checks.py:37-41 have different experimental purposes; finish truth before full conclusion. |
| 8 | incomplete — shared operation mechanisms: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — storage/course-write-queue.ts:30-56 and record-writer.ts:52-67 provide mechanisms; all feature write and cleanup callers require cross-area verification | incomplete — reading/storage/course-writer.ts:35–41 uses generation fence and record writer; queue and publication ownership beyond this shard require cross-area comparison | incomplete — shared mechanisms: 87 of 103 assigned paths remain unread | incomplete — shared mechanisms and their callers remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 8 across all assigned files and applicable shared contracts. | n/a — prototype has its own disposable job directory and no product course write, storage event, or common Host lifecycle; see .scratch/exercise-mvp/src/server/runner.js:104-160 and docs/ARCHITECTURE.md:66-90. | incomplete — Storage scripts .scratch/experiments/storage/envelope-probe.mjs:10-29 probe the dependency, not product course writes; classify applicability and finish truth. |
| 9 | incomplete — duplicate helpers: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — storage/read-course-file.ts:11-12 and stage-course-file.ts:10 contain local promisification; compare other shards before deciding whether genuine shared duplication exists | incomplete — reading/storage/course-read-facts.ts:24–30 shares confirmed reads; compare helpers across other shards before deciding duplication | incomplete — duplicate helpers: 87 of 103 assigned paths remain unread | incomplete — remaining helper implementations remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 9 across all assigned files and applicable shared contracts. | incomplete — research archive intentionally repeats solutions for changed test/profile conditions (probe.py:193-212); check_rules.py:15-16 and separate viewing/SQL scripts need cross-shard comparison before asserting no shared helper. | incomplete — Tilt comparison in .scratch/experiments/mineru/deskew.py:4-13 and deskew_known.py:5-10 deliberately repeats experimental scoring; determine whether shared maintenance is intended and finish truth. |
| 10 | incomplete — native facility reuse: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — native-domain.ts:64-73 uses native domain; SDK and installed dependency contracts and other shards not reviewed for every alternative | incomplete — native facilities and installed public contracts were not independently inspected; reading/http/course-file.ts:197–228 adapts injected access | incomplete — native facilities and own code: 87 of 103 assigned paths remain unread | incomplete — native facilities and remaining implementations remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 10 across all assigned files and applicable shared contracts. | incomplete — .scratch/dsh-learn-roadmap-03/evidence.mjs:52-70 contains custom TAR framing for synthetic evidence; no pinned dependency/API comparison establishes whether a simpler established tool meets that restricted purpose. | incomplete — The spike uses native storage and Remote in .scratch/experiments/rpc/packages/learn/src/host/index.ts:3-17; validate historical scope and finish truth. |
| 11 | incomplete — justified abstractions: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — storage/course-write-queue.ts:1-56 owns per-course ordering and lifetime; profile-lock.ts:20-32 owns real cross-process lock; neither is merely speculative | incomplete — last-place/service/last-place.ts:14–37 has real storage and acknowledgement collaborators; variation and other call sites require cross-area assessment | incomplete — demonstrated abstraction seams: 87 of 103 assigned paths remain unread | incomplete — remaining abstractions and uses remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 11 across all assigned files and applicable shared contracts. | clean — .scratch/experiments/exercism/probe.py:193-212 varies files, memory and profile for same solution; .scratch/exercise-mvp/src/server/runner.js:87-102 isolates report projection. No new seam proposed. | incomplete — Qdrant helper provides startup and stop in .scratch/experiments/vectors/qd.mjs:8-33 for multiple research callers; finish truth and evaluate all abstractions. |
| 12 | incomplete — dependencies and public imports: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — native-domain.ts:1-2 and profile-lock.ts:1-3 use package imports; dependency versions, licensing and maintenance not established in this shard | incomplete — source imports zod and native modules, but manifest, lockfile, licences and dependency size were not reviewed | incomplete — dependency and public contract usage: 87 of 103 assigned paths remain unread | incomplete — dependency manifests and remaining imports remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 12 across all assigned files and applicable shared contracts. | incomplete — .scratch/exercise-mvp/package.json:12-21 and pnpm-lock.yaml:9-32 establish prototype versions and editor/build use in main.js:1-6; maintainer activity, full license and size evidence were not established. Separate prototype lock is not by itself a competing product lock. | incomplete — RPC root lock and nested manifest differ in .scratch/experiments/rpc/package-lock.json:7-23 and .scratch/experiments/rpc/packages/learn/package.json:67-90; historical mixed provenance means compatibility and truth remain unresolved. |
| 13 | incomplete — dead behavior: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — complete cross-shard consumers of exports and fixtures were not established | incomplete — complete external callers and usage of exports not inspected; reading/index.ts:8–38 provides public exports | incomplete — dead branches exports and text: 87 of 103 assigned paths remain unread | incomplete — exports and remaining branches remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 13 across all assigned files and applicable shared contracts. | incomplete — .scratch/experiments/exercism/sql_types.py:12-14 assigns a spec then compiles selected sql.py source; whether historical exploratory scaffolding must be retained as evidence is not established. | incomplete — Some helpers may be exploratory, for example .scratch/experiments/mineru/checks.py:15-18; intended reuse and remaining truth have not been established. |
| 14 | incomplete — workflow ownership and typed collaborators: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — storage/store-readiness.ts:10-89 owns readiness state and rechecks gate at dispatch; course-write-queue.ts:1-56 owns lifecycle and ordering | incomplete — reading/service/last-place.ts:14–37 delegates state to ports, while full lifecycle owners outside shard require inspection | incomplete — cohesive state owners and collaborators: 87 of 103 assigned paths remain unread | incomplete — remaining workflow state ownership remains unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 14 across all assigned files and applicable shared contracts. | n/a — no production workflow object or typed collaborators: .scratch/exercise-mvp/src/server/server.js:13-14 holds standalone demonstration admission state, and archived cases are test inputs. | incomplete — The historical RPC flow in .scratch/experiments/rpc/packages/learn/src/client/index.ts:21-42 uses closures for a bounded experiment; apply product workflow rule only after scope assessment and complete truth. |
| 15 | incomplete — pure transformations and I/O: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — shared/course-search.ts:9-22 and source-reference.ts:13-23 are pure; filesystem and native I/O remain in storage modules | incomplete — reading/model/step-navigation.ts:9–47 is pure; assess all mappings and mutation lifetimes against contracts | incomplete — pure immutable transformations: 87 of 103 assigned paths remain unread | incomplete — remaining transforms and I/O remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 15 across all assigned files and applicable shared contracts. | clean — .scratch/exercise-mvp/src/server/runner.js:38-43 validates supplied data and 87-102 maps report data without filesystem I/O; resource access remains in runExercise at 104-160. | incomplete — Pure chunking is visible in .scratch/experiments/vectors/chunks.py:3-13; worker coordinates I/O in .scratch/experiments/mineru/worker.py:62-86; finish truth. |
| 16 | incomplete — interface names and export usage: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | SH-1 | RD-1 — positional type indexing in reading/index.ts:44,65–70 and reading/storage/bind-course-leftovers.ts:16–19 | incomplete — named interfaces parameters and exports: 87 of 103 assigned paths remain unread | incomplete — remaining exports and interfaces remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 16 across all assigned files and applicable shared contracts. | n/a — historical JS/Python research and source snippets do not define project TypeScript workflow interfaces; runner.js:38,87,104 are used by prototype server or tests. | incomplete — RPC request types are named in .scratch/experiments/rpc/packages/learn/src/host/types.ts:1-4; finish truth and historical applicability assessment. |
| 17 | incomplete — expression readability and evaluation boundaries: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — storage/record-writer.ts:52-67 names validated value, previous row, inventory and preservation decision while keeping cancellation before writes | incomplete — reading/service/step.ts:96–113 keeps sequential projection behind cancellation; full expression-level assessment across shard remains | incomplete — expression readability and evaluation: 87 of 103 assigned paths remain unread | incomplete — remaining expressions remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 17 across all assigned files and applicable shared contracts. | clean — .scratch/exercise-mvp/src/client/main.js:131-165 captures revision and language before the asynchronous call and gates result updates without making them eager; probes deliberately contain simplified or invalid examples. | incomplete — Several probe expressions bundle stages, such as .scratch/experiments/vectors/qwen.mjs:20-31; their maintenance harm and full truth remain unassessed. |
| 18 | incomplete — truth and purpose of comments: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — storage/profile-lock.ts:21 explains sidecar lifetime; stage-course-file.ts:53-59 explains retention when ownership is ambiguous | incomplete — explanatory ownership comments appear in reading/http/course-file.ts:122–123 and storage/step-snapshot.ts:130–131; assess all comments against pinned history | incomplete — comment truth and intent: 87 of 103 assigned paths remain unread | incomplete — remaining comments remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 18 across all assigned files and applicable shared contracts. | clean — .scratch/dsh-learn-roadmap-03/evidence.mjs:72-73 explains why capture is bounded and :214-220 explains cleanup ownership; .scratch/exercise-mvp/src/server/runner.js:122 states why writable input exists. | incomplete — Comments explain purpose in .scratch/experiments/mineru/worker.py:1-3,73-79; full truth remains unread. |
| 19 | incomplete — glossary terminology: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — GLOSSARY.md:151-161 distinguishes personal course and change; storage/startup-recovery.ts:1-10 uses course change eligibility and recovery steps consistently | incomplete — glossary and code were read but complete terminology mapping for all outputs and fixtures remains | incomplete — domain terminology: 87 of 103 assigned paths remain unread | incomplete — glossary and remaining naming remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 19 across all assigned files and applicable shared contracts. | clean — GLOSSARY.md:95-117 distinguishes attempts, controls and trial runs; .scratch/experiments/exercism/trial.py:1-4 is a historical trial rather than an attempt. Case names describe research observations. | incomplete — Names such as page state and mode are used in .scratch/experiments/mineru/worker.py:26-28,53-60; glossary comparison and full truth remain incomplete. |
| 20 | incomplete — HTTP status and protocol ranges: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | n/a — this shard contains no HTTP response status or protocol range decision; shared/course-file-address.ts:1-9 only formats a path | clean — packages/learn/src/host/reading/http/course-file-policy.ts:9–14 and course-file.ts:17–21 name HTTP response statuses; test numeric values are independent expectations | incomplete — protocol status constants: 87 of 103 assigned paths remain unread | incomplete — transport and test status values remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 20 across all assigned files and applicable shared contracts. | incomplete — .scratch/exercise-mvp/src/server/server.js:33-61 uses literal response statuses. Prototype is expressly not product (.scratch/exercise-mvp/README.md:1-3); whether this production code rule applies retroactively to the standalone demonstration remains a scope decision. | incomplete — Literal response statuses are asserted by the RPC experiment at .scratch/experiments/rpc/probe.mjs:63-76,181-192; assess historical test exception and finish truth. |
| 21 | incomplete — vendor protocol authentication and capability separation: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | n/a — no model provider, billing, authentication protocol or model capability selection exists in assigned paths | n/a — Materials and Reading shard has no model-provider protocol, authentication mode, capability or billing classification; agent detail merely forwards provider metadata at packages/learn/src/host/reading/service/read-agent-course.ts:185 | incomplete — provider capability metadata: 87 of 103 assigned paths remain unread | incomplete — remaining metadata remains unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 21 across all assigned files and applicable shared contracts. | n/a — no model providers, capability metadata, authentication modes or billing selection; profile maps in .scratch/exercise-mvp/src/server/runner.js:10-23 name execution languages and images. | incomplete — Embedding research selects backend explicitly in .scratch/experiments/vectors/qwen.mjs:6-13; full truth remains unread. |
| 22 | incomplete — native host extension points: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — host/index.ts:424-442 registers authenticated optional native web route; complete external extension contracts and independent runtime validation remain outside this shard | incomplete — packages/learn/src/host/reading/http/course-file.ts:197–203 checks owner, but native registration and all extension documentation lie outside shard | incomplete — native host integration: 87 of 103 assigned paths remain unread | incomplete — native integration and routes remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 22 across all assigned files and applicable shared contracts. | n/a — .scratch/exercise-mvp/README.md:1-3 explicitly says standalone page is not a Harness plugin; server.js:32-73 is not a claimed native DSH extension. | incomplete — RPC spike mounts and unmounts contribution in .scratch/experiments/rpc/packages/learn/src/client/index.ts:17-19,45; applicability and full truth remain open. |
| 23 | incomplete — secret and diagnostic handling: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — native-domain.ts:46-56 validates diagnostic locations and private-store.ts:58-65 logs metadata; full privacy analysis of feature callbacks and fixture context remains cross-shard | incomplete — packages/learn/src/host/reading/storage/course-writer.ts:28–33 excludes conversation-link keys and source.ts:53–57 projects limited file fields; all diagnostics and external error mapping not traced | incomplete — secrets and diagnostic privacy: 87 of 103 assigned paths remain unread | incomplete — credential consumers, error paths and logs remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 23 across all assigned files and applicable shared contracts. | incomplete — .scratch/exercise-mvp/src/server/runner.js:140-142 can carry external process diagnostics into errors and server.js:47-51 logs and returns the message. It is an own-code-only historical prototype (README.md:24-26), not evidence of production exposure; diagnostic policy applicability needs review. | incomplete — RPC probe redacts its launch token in .scratch/experiments/rpc/probe.mjs:51-56; raw exceptions and result logging in .scratch/experiments/mineru/run.py:20-26 require scope-aware review; full truth unread. |
| 24 | incomplete — optional services and execution-world paths: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — sidebar-availability.ts:45-55 resolves optional inventory per call and index.ts:424-441 uses optional web service; attachment and execution-world paths lie outside shard | incomplete — packages/learn/src/host/reading/http/course-file.ts:149–189 transfers stream ownership and disposes when not transferred; optional Host service resolution and execution-world path mapping lie outside shard | incomplete — optional services and retained files: 87 of 103 assigned paths remain unread | incomplete — optional services and path boundaries remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 24 across all assigned files and applicable shared contracts. | n/a — no optional Harness attachment or execution-world service or stored-image replay in the standalone demonstration or historical probes. | incomplete — Historical probes use direct local files, e.g. .scratch/experiments/mineru/worker.py:62-80, not a product request path; finish truth and verify applicability. |
| 25 | incomplete — cross-platform path behavior: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — owned-directory-chain.ts:9-23 depends on native file identity, profile-lock.test.ts:52-85 exercises process termination; no cross-platform runtime evidence examined | incomplete — packages/learn/src/host/reading/storage/course-cleanup-receipt.ts:18 and course-deletion-files.ts:39 use filesystem flags and identity; no cross-platform runtime evidence permitted | incomplete — cross-platform path behavior: 87 of 103 assigned paths remain unread | incomplete — platform assumptions and applicable tests remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 25 across all assigned files and applicable shared contracts. | n/a — .scratch/exercise-mvp/README.md:5-7 and .scratch/experiments/README.md:18-20 explicitly scope these historical experiments to Linux; plugin portability is not demonstrated or disproved. | incomplete — Linux-specific process diagnostics in .scratch/experiments/vectors/qwen.mjs:8-9,19 and .scratch/experiments/rpc/probe.mjs:27-28; intended archival portability and truth remain unresolved. |
| 26 | incomplete — storage lifetime and typed ports: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | clean — profile-store-lock.ts:38-68 acquires and unwinds lock; private-store.ts:46-75 drains queue and closes domain before gate releases; store-readiness.ts:75-87 rechecks dispatch | incomplete — packages/learn/src/host/reading/storage/course-writer.ts:35–41 builds fenced writer, common lock and readiness lifecycle is owned outside shard | incomplete — storage lifetime and typed ports: 87 of 103 assigned paths remain unread | incomplete — resource lifecycles and storage seams remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 26 across all assigned files and applicable shared contracts. | incomplete — .scratch/exercise-mvp/src/server/runner.js:104-160 releases job files and attempts container cleanup, but :157 discards cleanup failure; standalone-prototype scope means no automatic production finding. Whether to assess its historical guarantee is unresolved. | incomplete — Research worker renames temporary page folders in .scratch/experiments/mineru/worker.py:69-85; process cleanup in .scratch/experiments/vectors/qd.mjs:10-33; applicability and full truth remain open. |
| 27 | incomplete — strict records and generation fence: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — record-envelope.ts:53-92 keeps strict/newer classifications; generation-fence.ts:19-51 blocks unknown cleanup; feature schemas and translation contracts require cross-shard review | incomplete — strict schemas in packages/learn/src/host/reading/storage/step-content-record.ts:24–56 and generation gate use in course-writer.ts:35–41; full shared fence and generation-history review missing | incomplete — strict records and preservation fence: 87 of 103 assigned paths remain unread | incomplete — remaining persistence and generation-fence behavior remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 27 across all assigned files and applicable shared contracts. | n/a — no product durable records, record generation, schema fence or migration; experiment report JSON files are research captures (experiments/README.md:18-33). | incomplete — Storage research examines malformed rows and versions in .scratch/experiments/storage/envelope-probe.mjs:19-32, not the product fence; complete truth. |
| 28 | incomplete — queue acknowledgement and event ordering: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — course-write-queue.ts:30-49 serializes and record-writer.ts:63-67 waits for confirmed write; publication/event behavior lives in feature owners beyond this shard | incomplete — packages/learn/src/host/reading/storage/bind-course-leftovers.ts:26–62 schedules queue and rechecks proof, but write callers and notification timing outside shard remain untraced | incomplete — queued writes and acknowledgement: 87 of 103 assigned paths remain unread | incomplete — operation dispatch and outcome semantics remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 28 across all assigned files and applicable shared contracts. | n/a — no course write queue, deciding record, durable acknowledgement or product invalidation exists in this shard; prototype busy admission server.js:40-52 is a separate demonstration. | incomplete — Research storage writes in .scratch/experiments/rpc/packages/learn/src/host/index.ts:20-32 are throwaway and not course operations; finish truth. |
| 29 | incomplete — input validation before storage: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — host/input-limits.ts:23-35 checks input after transport decoding and index.ts:443-459 checks addresses before store access; all feature-specific validation and null rules not reviewed | incomplete — packages/learn/src/host/reading/service/step.ts:61–94 validates input before ports.read at 160–165; all transport DTOs and null handling not traced | incomplete — input validation before storage: 87 of 103 assigned paths remain unread | incomplete — remaining request decoders and contracts remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 29 across all assigned files and applicable shared contracts. | n/a — no Gateway Forms DTOs or persisted schemas; standalone server.js:21-29,42-48 parses JSON then validates prototype request before execution. | incomplete — Spike record request in .scratch/experiments/rpc/packages/learn/src/host/types.ts:1-2 feeds record handling in host/index.ts:20-32; determine archival applicability and finish truth. |
| 30 | incomplete — list snapshots and stable order: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — shared/course-page.ts:1 defines default size; snapshot, filters and stable list order are owned by another shard | incomplete — packages/learn/src/host/reading/service/read-agent-course.ts:100–130 orders one captured conversation page; canonical filters and all other list owners require cross-area comparison | incomplete — list filtering snapshot and order: 87 of 103 assigned paths remain unread | incomplete — remaining listing and filtering behavior remains unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 30 across all assigned files and applicable shared contracts. | n/a — no product paginated lists, filters or repository snapshots; prototype serves one exercise and displays returned test entries (main.js:103-128). | incomplete — No canonical product list implemented by the RPC spike in .scratch/experiments/rpc/packages/learn/src/host/index.ts:20-40; finish truth. |
| 31 | incomplete — typed errors and translation: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — store-write-errors.ts:26-49 distinguishes read failure, unknown write and backend failure; complete field paths, cause policies and transport mapping across features unverified | incomplete — packages/learn/src/host/reading/http/course-file.ts:61–101 maps typed failures, but propagation and transport translation outside this shard not fully traced | incomplete — typed error translation: 87 of 103 assigned paths remain unread | incomplete — remaining error translations remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 31 across all assigned files and applicable shared contracts. | incomplete — standalone server.js:47-51 forwards runner error messages and runner.js:152-157 maps selected errors and suppresses cleanup errors; applying product typed-error rules to this prototype requires scope determination. | incomplete — Exceptions in .scratch/experiments/mineru/worker.py:75-86 become per-page diagnostic strings; historical scope and full truth remain open. |
| 32 | incomplete — component responsibilities: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | n/a — assigned paths contain no panel components or React hooks | n/a — this shard contains Host Reading and Materials, authored stand fixture and tests, no client components or hooks | incomplete — panel request and transition ownership: 87 of 103 assigned paths remain unread | incomplete — shard classification not yet reconciled against full panel ownership | incomplete — 61 assigned pinned files remain unread; assess item 32 across all assigned files and applicable shared contracts. | n/a — .scratch/exercise-mvp/src/client/main.js:26-166 is plain DOM in a standalone demo, not a product React panel; README.md:1-3. | incomplete — RPC spike panel calls run and sets state in .scratch/experiments/rpc/packages/learn/src/client/panel.tsx:32-46; determine historical applicability and finish truth. |
| 33 | incomplete — native panel components and theme tokens: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | n/a — assigned paths contain no panel components, style tokens or client loader | n/a — this shard contains no client components, UI tokens, loaders or client runtime bundling | incomplete — native UI and tokens: 87 of 103 assigned paths remain unread | incomplete — shard classification not yet reconciled against full panel ownership | incomplete — 61 assigned pinned files remain unread; assess item 33 across all assigned files and applicable shared contracts. | n/a — prototype CSS style.css:1-89 is an independent demonstrator and index.html:1-33 is not the native Harness panel, per .scratch/exercise-mvp/README.md:1-3. | incomplete — Spike panel uses inline styles and a native HTML button in .scratch/experiments/rpc/packages/learn/src/client/panel.tsx:5-24,39-46; assess historical applicability and finish truth. |
| 34 | incomplete — locale and user-facing text: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — rpc.ts:36-43 and 169-191 contain English diagnostics while reading errors have Russian messages; whether consumers expose these messages as learner text requires client and contract evidence | incomplete — packages/learn/src/host/reading/http/course-file.ts:64–99 uses Russian learner messages; translation dictionaries and other learner-facing surfaces are outside shard | incomplete — locale coverage and fallback: 87 of 103 assigned paths remain unread | incomplete — remaining learner-facing messages remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 34 across all assigned files and applicable shared contracts. | n/a — prototype hardcodes Russian display text in index.html:11-29 and main.js:38-45,103-128, but README.md:1-3 states it is not the DSH product panel; no product locale keys supplied here. | incomplete — RPC locale dictionaries pair panel keys in .scratch/experiments/rpc/packages/learn/src/client/locale.ts:4-18, while panel has a fixed spike label in panel.tsx:43-45; finish truth and distinguish product from experiment. |
| 35 | incomplete — running panel states: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | n/a — shard has no panel; no running-panel behavior can be inferred from its tests | incomplete — no authoritative evidence of pinned artifact running in actual panel for light, dark, focus, disabled and error states; runtime interaction expressly prohibited | incomplete — running panel visual states: 87 of 103 assigned paths remain unread; existing authoritative running-panel evidence not yet inspected; no new runtime checks | incomplete — no authoritative running-panel evidence was inspected; execution prohibited | incomplete — 61 assigned pinned files remain unread; assess item 35 across all assigned files and applicable shared contracts; existing authoritative running-panel evidence was not consulted, and no stand was run. | incomplete — prototype stylesheet declares dark, focus and disabled styles at .scratch/exercise-mvp/src/client/style.css:55-61,82-89 but no authoritative evidence of an actually running panel at this pin was inspected; runtime cannot be inferred from source. | incomplete — No authoritative running-panel evidence was consulted; .scratch/experiments/rpc/probe.mjs:127-172 uses UI adapter stubs, not proof of actual light, dark, focus, disabled or error states. |
| 36 | incomplete — test scope and adapter coverage: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — storage-medium-errors.test.ts:29-59 and storage-record-writes.test.ts:109-169 use real native storage for multiple failure variants; assess whether each must instead substitute the adapter against full test policy | incomplete — tests/host/reading/step.test.ts:129–169 names product owner; multiple temporary native store cases in tests/host/reading/step-snapshot.test.ts:296–745 need adapter-level comparison | incomplete — tests of owned behavior: 87 of 103 assigned paths remain unread | incomplete — all assigned tests remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 36 across all assigned files and applicable shared contracts. | incomplete — .scratch/exercise-mvp/tests/runner.test.js:5-22 tests owned parsing and validation; tests/integration.js:4-20 performs multiple real runner calls. Whether historical prototype experiments are subject to present vendor-test restriction requires adjudication; no calls were run. | incomplete — Several experiments exercise dependencies, for example .scratch/experiments/storage/two-writers-probe.mjs:9-17; pinned AGENTS.md:68-76 requires an owned file changed if an experiment fails; historic status and truth need review. |
| 37 | incomplete — observable interface tests and independent literals: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — startup-recovery.test.ts:8-49 asserts observable recovery order; storage-generation.test.ts:17-22 derives expected generation from production history and needs independent-literal policy assessment | incomplete — tests/host/reading/program.test.ts:120–149 tests the service interface and independent errors; all tests still need rule-by-rule comparison for unnecessary call-count assertions | incomplete — test interface and independent literals: 87 of 103 assigned paths remain unread | incomplete — all assigned tests remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 37 across all assigned files and applicable shared contracts. | clean — .scratch/exercise-mvp/tests/runner.test.js:5-22 exercises exported prototype functions and uses independent literal outcomes, while integration.js:10-18 checks returned statuses; archived malformed fixtures are inputs, not executable tests to refactor. | incomplete — Formula assertions use independent expected outcomes at .scratch/experiments/checks/formula-check.mjs:80-120; full truth unread. |
| 38 | incomplete — test layering and typed fakes: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — fixtures/native-store.ts:12-49 uses temporary native store; storage-last-place.test.ts:155-185 and 281-303 test distinct preservation phases, but cross-level duplicated rule coverage requires other shards | incomplete — tests/host/materials/source.test.ts:37–58 uses fake ports, tests/integration/reading/native-course-file-http.test.ts:124–192 contains conditional native adapter path; overlap and execution availability unverified | incomplete — test level and adapter coverage: 87 of 103 assigned paths remain unread | incomplete — all assigned tests and adapter composition remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 38 across all assigned files and applicable shared contracts. | n/a — no production typed service ports, product storage adapter, credentials, HTTP substitutes or composed plugin tests in this shard; prototype unit and integration cases are separate (runner.test.js:5-22; integration.js:4-20). | incomplete — RPC probe includes substituted UI adapters and a native host path in .scratch/experiments/rpc/probe.mjs:127-172; historical status and full truth remain unresolved. |
| 39 | incomplete — documentation accuracy: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — ARCHITECTURE.md:70-88 names shard mechanisms and index.ts:470-484 wires them; README and all integration promises were not checked | incomplete — pinned docs/ARCHITECTURE.md:134–142 describes program, source and file flows, but complete README and contracts consistency not independently checked | incomplete — documentation accuracy: 87 of 103 assigned paths remain unread | incomplete — architecture and integration documentation remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 39 across all assigned files and applicable shared contracts. | incomplete — .scratch/exercise-mvp/README.md:1-3,24-28 identifies explicit non-production scope; docs/ARCHITECTURE.md:7-35 describes current production ownership. Full correspondence of all other project documentation to current code is outside this shard. | incomplete — No current product documentation assigned to this shard; contrast .scratch/experiments/rpc/packages/learn/src/host/index.ts:1 with current docs/ARCHITECTURE.md:100-110 and finish truth. |
| 40 | incomplete — suppression and skipped checks: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — no baseline suppression history or relevant configuration comparison was inspected | incomplete — no baseline or preceding refactor history reviewed, so suppressions and whether prior findings were silenced cannot be established | incomplete — suppression and skipped checks: 87 of 103 assigned paths remain unread | incomplete — remaining source and test suppressions remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 40 across all assigned files and applicable shared contracts. | clean — .scratch/exercise-mvp/tests/runner.test.js:5-22 contains active assertions without a skipped case; deliberately invalid historical sources such as go/syntax-error/probe.go:1-5 are experiment inputs, not suppressed test failures. | incomplete — No quality gate changes assigned; .scratch/experiments/mineru/checks.py:6 suppresses runtime warnings in a research script, whose justification needs scope review; full truth unread. |
| 41 | incomplete — recurring finding prevention: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — recurrence across previous refactorings and rule history was not inspected | incomplete — recurrence across earlier refactorings and rules history not provided or verified | incomplete — recurring findings and enforcement: 87 of 103 assigned paths remain unread | incomplete — finding history and rules remain unreviewed | incomplete — 61 assigned pinned files remain unread; assess item 41 across all assigned files and applicable shared contracts. | incomplete — historical recurrence across prior milestone surveys and whether an existing rule worsens production code cannot be established from the pinned research inputs or standalone prototype alone. | incomplete — No history of recurring findings evaluated; pinned docs/agents/refactoring.md:20-26 requires independent review; full truth remains unread. |
| 42 | incomplete — pattern alternatives, locality, costs and observable tests: 53 assigned source and test paths remain unread; whole-shard applicability and evidence are not established. | incomplete — existing per-course queue and profile lock have separate lifecycle needs (course-write-queue.ts:30-56; profile-lock.ts:20-32); cross-owner candidates and simpler alternatives require cross-area survey | incomplete — reading/service/last-place.ts:29–37 is a shallow delegating module; unchanged versus direct/shared/native needs full consumer and lifecycle evidence before any pattern decision; no pattern proposed | incomplete — pattern choices and alternatives: 87 of 103 assigned paths remain unread | incomplete — full shard review and comparison of alternatives remain outstanding | incomplete — 61 assigned pinned files remain unread; assess item 42 across all assigned files and applicable shared contracts. | clean — no pattern proposed: unchanged independent historical case snapshots preserve distinct conditions (probe.py:193-212); direct consolidation would erase case-specific evidence while a new abstraction adds indirection. Native DSH and course mechanisms do not own these archived probes (experiments/README.md:1-6; docs/ARCHITECTURE.md:66-90). No refactor or additional observable test proposed. | incomplete — No supported new pattern proposed: .scratch/experiments/vectors/qd.mjs:8-33 is used by multiple vector experiments, but retained historical seam and direct/native alternatives were not fully evaluated; finish truth and cross-area review. |

## Cross-area comparisons

| Item | Independent comparison |
| --- | --- |
| 6 | Incomplete cross-area comparison, with positive evidence: authoring ChangeCourse makes admission inside the course scope and announces only confirmed writes after scope release (packages/learn/src/host/authoring/service/change-course.ts:24-36,41-56); library-client Host selection takes one snapshot and projects through the shared library model (packages/learn/src/host/library/service.ts:57-69,128-158; packages/learn/src/host/library/model.ts:96-114,146-178), and reading reuses courseMetrics/courseMaxima rather than recalculate pass semantics (packages/learn/src/host/reading/service/program.ts:1-2,115-138). Panel versus agent list is deliberately NOT one rule: drafts, ordering, default page size and ё folding differ (packages/learn/src/host/library/service.ts:20-23,57-95; packages/learn/src/host/library/service/list-agent-courses.ts:8-18,51-66,88-109; docs/ARCHITECTURE.md:120-128). Client request-equivalence shares search normalization but additionally retains byte-limit rejection (packages/learn/src/client/library/window.ts:79-107). Practice owns runner-profile admission rather than a course rule (packages/learn/src/host/practice/service/runner/change-coordinator.ts:20-46); tooling's input test asserts a separate transport limit (tests/tooling/input-limits.test.ts:25-68). Execution-probes and research-probes record historical experiments, not additional product policy (.scratch/experiments/exercism/probe.py:1-6,193-215; .scratch/experiments/README.md:1-16; .scratch/experiments/rpc/packages/learn/src/host/index.ts:1-9). Remaining same-rule comparisons across uninspected relevant paths are not established. |
| 7 | Incomplete; distinct limits must not be merged by equal number: library-client panel page size/range packages/learn/src/host/library/service.ts:20-22,128-139 versus agent default packages/learn/src/host/library/service/list-agent-courses.ts:8,96-109; shared application RPC byte cap packages/learn/src/shared/input-limits.ts:1-2,22-33 and Host typed adaptation packages/learn/src/host/input-limits.ts:18-35 versus practice solution bytes/inodes, report/output bytes and time/memory limits packages/learn/src/host/practice/service/runner/runner-profiles.ts:6-10,21-40,45-53 and packages/learn/src/host/practice/service/runner/check-input.ts:45-62. Storage-host replay retention is a separate mount lifetime policy packages/learn/src/host/library/events/index.ts:13,47-68,99-119. Execution-probe legacy prototype limits .scratch/exercise-mvp/src/server/runner.js:25-27,38-43 are experimental rather than canonical product defaults; research-probes vector benchmark dimensions and limits .scratch/experiments/vectors/bench.mjs:4-7,29-30 are experiment parameters. Tooling preserves independent expected literals tests/tooling/input-limits.test.ts:51-68. Authoring/reading cross-use and all other identity, union and route owners remain to inspect. |
| 8 | Incomplete; compared mechanisms rather than imposing one persistence model: storage-host course queue serializes per course, drains reads and aborts on disposal (packages/learn/src/host/storage/course-write-queue.ts:1-4,14-21,30-55); authoring publication admits/commits inside it and announces outside after confirmation (packages/learn/src/host/authoring/service/publish-course-content.ts:39-77), while reading's last-place adapter uses the shared guarded record writer and records unknown outcome without coercing success (packages/learn/src/host/reading/storage/last-place-write.ts:18-29,37-65). Startup recovery refuses unknown generation and orders supplied feature steps (packages/learn/src/host/storage/startup-recovery.ts:4-10,34-40,51-66); record reader classifies a snapshot without deleting raw rows (packages/learn/src/host/storage/record-reader.ts:16-44). Practice runner is a separate private execution process with its own single active change and serialized durable state (packages/learn/src/host/practice/service/runner/change-coordinator.ts:20-46; packages/learn/src/host/practice/service/runner/restore-runner-state.ts:8-33,41-60; docs/ARCHITECTURE.md:13,49-56), not a course write: its private staged rename and readback packages/learn/src/host/practice/service/runner/change-state.ts:39-69 therefore are not automatically a duplicate course-file staging violation. Library-client mount-scoped invalidation retains bounded replay, not durable recovery (packages/learn/src/host/library/events/index.ts:47-68,99-119; packages/learn/src/client/watch-changes.ts:134-165,178-225). The runner's confirmed/restart and ownership decisions are exercised by tests/integration/practice/runner-recovery.test.ts:143-197,430-468,514-554; course unknown acknowledgement and late abort by tests/integration/course-publication-outcomes.test.ts:366-409. Tooling and research/ execution probes are not consumers of all production mechanisms (.scratch/experiments/README.md:1-16; .scratch/exercise-mvp/src/server/runner.js:62-84). The full docs/ARCHITECTURE.md:70-90 table has NOT been traced mechanism-by-mechanism through all relevant paths, especially file staging, verified streaming, fencing, safe markdown and source proof. |
| 9 | Incomplete; samples with truly shared helper behavior: library-client window and Host library use courseSearch (packages/learn/src/client/library/window.ts:3,96-107; packages/learn/src/host/library/service.ts:1-2,128-143); reading program calls library model for shared course metrics (packages/learn/src/host/reading/service/program.ts:1-2,130-138; packages/learn/src/host/library/model.ts:96-114). Native-shaped cursor and event semantics are shared but boundary shape checks belong separately (packages/learn/src/client/watch-changes.ts:3-7,44-51; packages/learn/src/host/library/events/index.ts:3-8,28-44; docs/ARCHITECTURE.md:88). Authoring metadata write ordering packages/learn/src/host/authoring/service/change-course.ts:59-75 is not interchangeable with practice's independent journal packages/learn/src/host/practice/service/runner/change-state.ts:39-69. Tooling expected literals and historical execution/research probes are independently scoped, not evidence of duplicate production guards (tests/tooling/input-limits.test.ts:51-68; .scratch/experiments/README.md:1-16). No whole-repository helper duplication conclusion can be drawn from these samples; targeted comparison of all relevant helper bodies and tests remains open. |
| 10 | Incomplete; native use observed rather than assumed: library-client invokes native stream and handles its lifecycle in packages/learn/src/client/watch-changes.ts:151-175,178-225; storage-host serializes course work around the native acknowledgement contract (docs/ARCHITECTURE.md:160-164; packages/learn/src/host/storage/course-write-queue.ts:30-55); authoring publication adds course-specific ordering and post-confirmation invalidation (packages/learn/src/host/authoring/service/publish-course-content.ts:39-77), reading typed record mapping uses guarded writer (packages/learn/src/host/reading/storage/last-place-write.ts:18-29). Practice validates safe input and bounds report streams for a different IPC/container seam (packages/learn/src/host/practice/service/runner/check-input.ts:8-19,45-65; packages/learn/src/host/practice/service/runner/check-output.ts:6-17,20-48). Tooling stand credential-copy code is explicitly scoped in scripts/stand/model.ts:1-5,36-58,68-76 and cannot be treated as product credential handling or authorization to run it. Historical execution-probes and research-probes exercised own sample adapters and are not a second shipped SDK path (.scratch/exercise-mvp/src/server/runner.js:104-110; .scratch/experiments/rpc/packages/learn/src/host/index.ts:1-17; .scratch/experiments/README.md:1-6). Public SDK/installed dependency alternatives and remaining areas were not checked comprehensively; no claim that every custom parser or lifecycle is necessary. |
| 11 | Incomplete; demonstrated responsibilities in the inspected seams: storage-host keyed queue owns scope and drain (packages/learn/src/host/storage/course-write-queue.ts:1-4,30-55), authoring generic publication owns current-state admission and post-confirmation notification (packages/learn/src/host/authoring/service/publish-course-content.ts:15-38,39-77), reading accepts a typed last-place repository and write scope (packages/learn/src/host/reading/service/last-place.ts:13-36), library-client window owns visibility, shared requests and cancellation (packages/learn/src/client/library/window.ts:174-228,237-261,735-743), and practice runner owns a distinct process-lifetime recovery and change state (packages/learn/src/host/practice/service/runner/restore-runner-state.ts:8-33,41-60). These are not proof that every interface is justified. Tooling transport assertions tests/tooling/input-limits.test.ts:25-68 and historical execution/research probes .scratch/experiments/README.md:1-16 have different institutional roles; do not extract a shared abstraction merely from resemblance. Candidate seams and adapters outside these examples remain unexamined. |
| 42 | Incomplete; evaluated cross-owner candidates without choosing tickets or inventing interfaces. (1) Separate panel/agent selectors: unchanged preserves evidenced distinct paging, drafts, sorting and search semantics (packages/learn/src/host/library/service.ts:20-23,57-95,128-158; packages/learn/src/host/library/service/list-agent-courses.ts:8-18,51-66,88-109). A direct shared projection already exists (list-agent-courses.ts:35-48; library/model.ts:146-178); native DSH would not own these product rules. A new Strategy or generic selector (docs/agents/design-pattern-catalog.md:41-44) adds selection/configuration cost without proven identical policy: no additional pattern supported; gain is preserving independent contracts, cost is maintaining intentional differences. Observable preservation: tests/host/library/list-courses.test.ts:43-93,166-185,207-252 and agent list behavior; agent tests not personally read. (2) Course serialization versus practice recovery: unchanged retains distinct scope and ownership, course queue packages/learn/src/host/storage/course-write-queue.ts:30-55 and runner journal packages/learn/src/host/practice/service/runner/restore-runner-state.ts:21-33,41-60; direct change or shared queue would have to preserve different lifecycle/acknowledgement semantics, native write scope applies to the course store not runner private file (docs/ARCHITECTURE.md:13,49-56,160-164). No common mechanism supported from resemblance alone; gain is isolation, cost is two separately maintained state lifecycles. Observable tests: tests/integration/course-publication-outcomes.test.ts:366-409 and tests/integration/practice/runner-recovery.test.ts:430-468,514-554,656-684. (3) Observer and event stream: unchanged uses bounded Host invalidation and native Client transport packages/learn/src/host/library/events/index.ts:47-68,99-119 and packages/learn/src/client/watch-changes.ts:151-165,178-225; existing mechanism provides fan-out, direct calls cannot serve independent clients, an additional Observer/event store would incur lifetime/replay/order cost and imply guarantees absent from docs/ARCHITECTURE.md:106. Gain is one stream and resume behavior; cost is volatile replay and rereads. Observable tests tests/client/library/watch-changes.test.tsx:104-145,202-219,261-281 and course publication outcomes above. These are supported no-new-pattern choices only for inspected examples, not exhaustive item 42 candidate discovery across all eight owners. |

## Findings

| ID | Severity | Items | Pinned locations | Harm | Decision or preservation evidence |
| --- | --- | --- | --- | --- | --- |
| RD-1 | minor | 16 | packages/learn/src/host/reading/index.ts:44,65–70; packages/learn/src/host/reading/storage/bind-course-leftovers.ts:16–19 | Positional Parameters/ReturnType indexing makes the interfaces depend on another signature and startup slot order; maintainers must trace positions to understand dependencies, increasing change risk. | Record only; no ticket selected. Named local collaborator types can improve readability if justified by callers; preserve existing wiring and behavior. |
| SH-1 | minor | 16 | packages/learn/src/host/storage/generation-fence.ts:11-13 | Nested ReturnType indexing obscures the named course snapshot contract; a reader must resolve reader creation and its course member before understanding fence input. | Direct type naming can improve readability; this is not a pattern proposal or ticket selection. |

## Independent verification

Independent semantic re-derivation and coverage review pending. Choose is pending.

## Resume

At these pins, retain supported work. Track unread paths (112), incomplete item cells (284/336) and incomplete cross-area rows (7/7) separately. Reassign or rerun only the affected work. No repin; an updated main does not change this Survey source. No ticket selection in this step.

### Review notes

| Area | Note |
| --- | --- |
| Authoring | Partial inspection only: ADR 0001 lines 5–23 sets deciding-write and recovery constraints; deletion reply and publication seams were inspected but no conclusion extends to unread storage or tests. No pattern or ticket is proposed. |
| Host and storage | ADR 0001:7-11,19-23 requires deciding record last, no retry or cleanup for unknown outcome, deletion recovery before generation 7-to-8 promotion, and events after queue exit. Source examined supports startup ordering; feature-specific proof remains cross-shard. |
| Host and storage | Strict envelope classification is distinct from explicit version translation: record-envelope.ts:38-50 requires every translation step, while store-state.ts:66-88 defaults the supported generation argument only, not a damaged persisted field. |
| Reading and materials | Source pin 29105af4e7c268448ce39c1e206c4249fdfd4e6d; checklist blob b17976925f90dd4f0385834415537a9920c49172. All paths read from git-show packets; no tests, runtime, server, or code edits. Cross-area and independent reviewer evidence remains open. |
| Library and Client | Partial work only. Pinned packets are numbered in the order of library-client.paths. No findings asserted; no tests, server, stand or runtime checks run. Survey cannot enter Choose on this evidence. |
| Practice | ADR 0003 distinguishes per-container restrictions from release evidence and profile qualification; no execution or exploit development performed. No conclusion that qualification removes LIMIT-18. |
| Tooling | Partial checkpoint only: no finding, clean or n/a conclusion asserted; generated lockfile still unread. No test, stand or executable fixture was run. |
| Execution probes | Historical experiment provenance: .scratch/experiments/README.md:1-7,18-33; prototype provenance: .scratch/exercise-mvp/README.md:1-3,24-28. Historical inputs were read, never executed; their scenario-specific repetition is not by itself product duplication. |
| Execution probes | Item 35 needs authoritative running-panel evidence from the owner of the actual panel; no runtime, stand, Docker, tests or external systems were used. Cross-area items 6-11 remain subject to the separate cross-area review. |
| Research probes | Source is historical experimental work, not product; no probes, external calls, vendor internals, servers or tests were run. The whole OCR truth dataset requires a separate complete human/model reading; only L1–20 of 1671 were inspected. Item conclusions are provisional and cannot close Survey. |
| cross-area | Scope: independent cross-area comparison only; no primary assigned paths or claimed complete shard reads. Eight areas sampled: authoring, reading, library-client, storage-host, practice, tooling, execution-probes and research-probes. All seven comparison rows remain incomplete because remaining relevant pinned paths and mechanisms were not individually inspected; no findings are asserted. No tests, stand, external systems, profile changes or exploits were run. Follow-up owner: lead, arrange remaining targeted Survey comparison before independent coverage review and Choose. |

## Measurements and second pass

| Check | Before | After |
| --- | --- | --- |
| `pnpm run measure` | Pending first implementation ticket; measure the pinned source above before changing measured code | Pending implementation |
| Second pass | Not part of Survey | Pending implementation |
