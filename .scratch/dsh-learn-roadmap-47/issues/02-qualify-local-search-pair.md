# 02: Qualify the local search pair in the course skill

**What to build:** The course agent can determine whether its local search pair is usable, reuse a working pair or prepare just what's missing, and explain what can proceed when setup is declined or not possible.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Scope:** D1 notice, D2 setup, US-02/03/15, T3; MENV-07/09, MAT-37/142/151. Invocation for actual portions and queries is added in 09/10, not executed or wrapped here.

**Screen/state IDs and boards:** None. Chat-only reused, preparing, usable, declined or unsuitable pair; no installer panel or boards.

## Inputs

- [Spec D1/D2](../spec.md#d2-agent-owned-local-execution) 58–71, 81–99, 142–150, 231–232; [owner decisions](../../dsh-learn-roadmap/issues/47-course-knowledge-base.md#owner-answers) 265–287; [agent-owned rule](../../../docs/agents/task-description-template.md#course-material-tools) 9–15.
- [Official pinned candidates](../../../docs/contracts/local-search-installation-plan.md#закреплённые-артефакты) 3–50, 63–94; [model command](../../../docs/contracts/creation-materials.md#процесс-модели-поиска) 3229–3255; [owned Qdrant access and readiness](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3393–3405, 3451–3464. Keep these operational details; older plugin lifecycle ownership is not authority.
- [Packaged onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#prepare-only-the-dependencies-this-new-course-needs) 107–139; [existing integration](../../../tests/integration/course-onboarding-skill.test.ts#L70-L115) 70–115, 140–142: the native provider's shipped instructions, not browser or vendor behavior.

## Expected files

- [Existing course onboarding Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md), [native onboarding skill test](../../../tests/integration/course-onboarding-skill.test.ts) for the exposed instruction, only as needed. Estimate: 2 files, about 100–180 lines. No script, runtime installer, helper service, manifest or lockfile change.

## Acceptance criteria

- [ ] The shipped skill instructs the agent to check and reuse a usable pair, explain needed setup, and prepare only missing essentials using existing native permissions and checked pinned candidates. Availability of a download or a binary alone is not readiness, and no unverified fallback pair is offered.
- [ ] Describe direct local commands and the owned-loopback prerequisites, including `llama-server` with official Qwen3-Embedding-4B, `last` pooling and the paired Qdrant readiness check (control embedding and owned scoped store/read of a point). No secrets or service details enter course results, and no plugin runs or supervises either tool.
- [ ] Pending setup reports known volume without a made-up time; declining setup, an unsuitable machine or a missing prerequisite leaves the draft and word fallback available. No smaller or cloud model is substituted.
- [ ] The same onboarding text no longer says the learner or provider must furnish a separate proof/consent for ordinary native text or search. Existing setup permissions stay independent; no new question for returning text.

**Smallest check:** native onboarding skill exposure already used by DSL-46; assert the relevant shipped text/behavior against the rule on the existing fixture, not installation or vendor behavior. The one live adapter witness belongs to the combined product path in 10/the product check.
