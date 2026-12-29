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
