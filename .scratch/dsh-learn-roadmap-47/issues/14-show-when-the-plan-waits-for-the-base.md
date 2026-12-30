# 14: Show when the plan waits for the base

**What to build:** Course creation starts an eligible first local build once the material and tools are both ready, displays the true base/operation status, and explains when and why planning can continue without waiting.

**Blocked by:** 12.

**Status:** ready-for-agent

**Scope:** D2/D4/D5, US-01/03–06/14/18/20/28, T2/T3; KB-02/09/10/16, PLAN-49/50, OP-06, MENV-09. Reuse the admission, commands and projections; no plan proposal or `withoutFullBase` write.

**Screen/state IDs and boards:** None. Native chat `none`, `building`, `failed`, `outdated`, `partly-ready`, `ready`, and `missingForPlan: knowledge-base`. No bespoke widget, state board or SDK gap.

## Inputs

- [Spec plan behavior](../spec.md#d4-build-eligibility-progress-and-plan-readiness) 127–150, 173–181; [PLAN-49/50](../../../docs/business-logic/plan-and-modules.md#правила-plan) 49–50; [KB lifecycle](../../../docs/business-logic/materials.md#правила-построения) 399–415, 448–450; [base views](../../../docs/contracts/entities/materials.md#knowledgebaseview) 1139–1165; [material list](../../../docs/contracts/creation-materials.md#learn_material_readlist) 179–218, [course read](../../../docs/contracts/creation-course.md#learn_course_readcourse) 186–231.
- [Draft readiness/operations placeholder](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L152-L178) 152–178, 181–235; [material list placeholder](../../../packages/learn/src/host/materials/service/list-materials.ts#L59-L75) 59–75, 82–98; [course skill](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#materials-in-the-same-draft) 107–139 plus accepted 02/09/10 ranges. Read accepted result/view boundary in 10/12 and operation view in 07; do not create a second reducer.
- [Existing addressed course snapshot](../../../tests/integration/agent-course-snapshot.test.ts#L434-L530) 434–530, 791–829; [material list tests](../../../tests/host/materials/list-materials.test.ts#L52-L75) 52–75, 158–189; [native skill test](../../../tests/integration/course-onboarding-skill.test.ts#L104-L116) 104–116, 140–142.

## Expected files

- [Draft course read](../../../packages/learn/src/host/reading/service/read-agent-course.ts), [material list](../../../packages/learn/src/host/materials/service/list-materials.ts), [Host ready projection wiring](../../../packages/learn/src/host/index.ts), [course onboarding Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md), [course snapshot integration](../../../tests/integration/agent-course-snapshot.test.ts) and existing [skill exposure test](../../../tests/integration/course-onboarding-skill.test.ts) only if its changed observable text warrants it. Reuse 10/12's base view and 07's operation DTO. Estimate: 5–6 files, about 240–300 lines plus short Markdown changes. No change to a later plan record or panel.

## Acceptance criteria

- [ ] In the existing course creation flow, whichever arrives last—read eligible input or a ready local pair—admits the first draft build without another learner request. For an active course with `withoutFullBase` and no earlier build, allow its eligible first build; otherwise offer a first build only on request. Content arriving after stop/failure cannot restart it. All starts use 06/08–09 rules, not a background trigger or readiness manager.
- [ ] Material list and addressed course read show actual derived base and unfinished operation state. Retain the priority of `none`, `building`, `failed`, `outdated`, `partly-ready`, `ready`. `missingForPlan` names the base only while it can start, is needed and building, or the agent is setting up required tools with consent. It must not hold for ready, stopped, failed, refused, missing or unusable tools or additions already covered by continuing without those places.
- [ ] Chat explains the wait once, gives observed loading volume during setup and an estimate only when supported, shows known counts without invented percentages and states that waiting is optional. Not waiting uses available content/fallback and changes neither confirmed sources nor existing operation authority. No panel events or new approval on already-configured providers.

**Smallest check:** observe the established `missingForPlan`, list and operation results on the native temporary-store flow; use controlled tool readiness/results for both input orders and the wait/choice cases. The native disposable-stand product scenario reuses these outcomes with one ordinary configured real model. No separate vendor or UI test.

## Comments

- 2026-12-30 — G12 implementation and self-check on `b852917760fb2eab49f1bec527022ecf63363e79`,
  tree `e0bf5ff0a9402365abcec354520953a26befc9f0`, from published G11
  `f63b0163284d0868eb3cabb0c4a3c16340ef0409`, containing `main`
  `6e768778237332b002b53be9e52ad3632b7439da`. Status remains unchanged.

| Rule | Owner and smallest evidence |
| --- | --- |
| AC25 / D2/D4/D5 / KB-02, KB-16 / US-01, US-05–06: either order, use only existing first-build authority | [Addressed preview](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) and the [confirmed source and plan read](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) issue a trusted next instruction only after actual readiness and while no build has begun. [Mounted draft snapshot](../../../tests/integration/agent-course-snapshot.test.ts), `projects an admitted draft build and removes the plan wait on an addressed stop`, saves text before qualification. [Mounted command fixture](../../../tests/integration/knowledge-base-native-command.test.ts), `admit the draft first build when the pair was ready first`, requalifies the changed basis and uses the existing preview/start handoff. Its two active first-build cases distinguish an existing first-plan choice even after plan replacement, ordinary active course, unavailable historical proof and imported origin; no silent start or extra confirmation is written. |
| AC25 / D5 / KB-10 / US-18, US-20: no revival, same authority and recovery | The same [admission](../../../packages/learn/src/host/materials/service/start-knowledge-base.ts) owns starts and exact remainder replays. The draft witness adds a source after stop, observes one still-stopped operation, no wait and a real word result. Controlled native embedding failures show `failed` operations and no plan wait; the existing start, stop, publication, restart, reconciliation and replacement tests still run. |
| AC26 / D4 / KB-09 / creation-materials 179–218, creation-course 186–231, material view 1139–1165: whole-course base and actual unfinished operations | The [shared base view](../../../packages/learn/src/host/materials/model/knowledge-base-view.ts) and [acknowledged operation summary](../../../packages/learn/src/host/materials/service/read-build-operations.ts) feed the addressed native reads. The draft witness checks the ordered wait, other-chat executor, counts, stop reason, a filtered empty page and damaged operation inventory. `meaning search after publication` checks the same base's real `outdated` projection and exact counts independent of list filters; database acknowledgement is not proof of present Qdrant coverage for search. The material chat witness preserves transcript refusal and refuses a list that cannot substantiate the source-backed view after loss of its exact result file. |
| AC26 / PLAN-49/50, MAT-155 / US-03–04, US-14: wait only for required, pending material | [Materials read](../../../packages/learn/src/host/materials/index.ts) consumes the same session/workspace/course/model/saved-result qualification as preview; [course read](../../../packages/learn/src/host/reading/service/read-agent-course.ts) adds the existing reason before diagnostic. The draft test checks no wait before qualification, after workspace withdrawal, or in a different chat without pre-start qualification; a confirmed build projects in the second chat. [Native material chat](../../../tests/integration/material-chat-workflow.test.ts), `waits only for newly readable places outside the choice to continue`, saves the actual gap decision, uses distinct confirmed results and compares page 2 (covered), page 1 (not covered), another material, and material outside the running scope. No plan, environment or source decision is written by these reads. |
| AC26/27 / MENV-09 / PLAN-50 / OP-06 / US-03–06, US-28: setup, explanation, optional wait and fallback | [Onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.md) uses existing chat consent and the current setup, observed loading volume, known counts, measured estimates only and a once-only optional wait; fallback preserves confirmed sources and existing work authority and adds no widget, plan proposal, provider approval or background job. [Skill exposure](../../../tests/integration/course-onboarding-skill.test.ts) checks these instructions as mounted content; [preview](../../../tests/integration/knowledge-base-preview.test.ts) independently distinguishes an observed estimate from absent/unusable observations. **Open boundary:** the native Host has no current, consented installation fact; `missingForPlan` does not report setup from a pending probe, a guessed chat fact or tool availability. The current agent explains the setup wait in chat. Adding a machine-readable setup wait requires an approved native authority; no new state or input was added here. |

Private receipts: `.local/task-runs/dsh-learn-roadmap-47/g12-ticket-14/` in this ticket worktree.
Each final receipt records the exact command, code head/tree, G11 base, stdout, stderr and actual exit.

- `commit-coverage`: `pnpm exec vitest run --project node --maxWorkers=2 --coverage` over the 12
  changed Reading and Materials owners; exact includes and test paths in its `.meta`, V8 LCOV in
  `commit-coverage/lcov.info`. 24 files, 732 tests passed, exit 0. Branches 785/785 (100%), statements
  98.97%, functions 98.20%, lines 99.26%. Host composition is exercised by these mounted native
  integrations, not substituted for its required separate activation.
- `commit-types`, `commit-lint` (including Knip and Markdown), `commit-format`, `commit-build`,
  `commit-message`: `pnpm run typecheck`, `lint`, `format:check`, `build`, and `lint:commit` respectively,
  all exit 0; Host and Client type coverage 99.83% and 100.00% at unchanged floors.
- `red-draft` and `red-eligible-wait` preserve the two original assertions, both exited 1 before
  implementation. Earlier fixtures, lint, Typert build, coverage and the contended coverage timeout
  are retained separately; the final scoped run passed without changing a timeout, threshold or
  configuration. No aggregate, stand, vendor, real model, T4 or UI check ran in the ticket branch.
