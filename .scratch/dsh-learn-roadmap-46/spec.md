# DSL-46 — Course dependencies are prepared by the session agent

**Delivery:** the existing `dsh-learn-course-onboarding` skill reads its bundled Markdown body through the existing native provider.

**Task:** [DSL-46](../dsh-learn-roadmap/issues/46-processing-environment.md). The [prior installer specification](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md) (D1–D6) and [tickets 01–15](map.md) are superseded. Their results are historical, not acceptance evidence for this rule.

## Owner decision

2026-12-29 16:41:36 MSK, verbatim:

> Нет, плагин ничего не делает, устанавливает агент в сессии. Когда мы в сессии просим создать курс, у нас там проверяется, что нужно установить, установлен у нас или нет. Создаются нужные сервисы, контейнеры, устанавливаются нужные зависимости в нужных папках. И всё, плагин не должен этим вообще управлять. Мы никак в коде плагина это не фиксируем, это только правило в самом Markdown, то есть это в скиллах в плагинных должно быть

2026-12-29 16:43 MSK — Shell helpers are optional and only needed if the task requires them. No JavaScript wrappers for OCR, embeddings or media processing. The existing skill may move from embedded text to shipped Markdown with the minimum code needed to read the asset. No helper is needed here.

## Rule for the course creation skill

The [shipped skill text](../../packages/learn/src/host/authoring/agent/course-onboarding.md#prepare-only-the-dependencies-this-new-course-needs), not this specification, is what the agent loads.

1. When the learner asks to create a course, determine which dependencies the requested work actually needs. In the current session, use permitted inspection to check available services, containers, dependencies and resources. Verify suitability and reuse what already works.
2. Before making changes, obtain any required user consent and native approval. With the session's available native tools, install only missing essentials in dedicated directories and create only the services or containers needed there. Stay within authorized paths, resources and tool scope; do not modify unrelated installations or bypass restrictions. The plugin does not manage provisioning.
3. Verify readiness before reporting it, whether reusing or preparing a resource. Do not send course materials to any service unless that disclosure is authorized. If an essential tool, resource or permission is missing, say what cannot be prepared or verified and continue with the work the available resources permit.

No profile-wide first-use offer, pinned-pair installer, tool registration, lifecycle automation, custom manager, registry, persisted state, migration, test harness, package dependency or actual Worker installation is part of DSL-46. Do not alter material reading, gap decisions, or existing permissions.

## Delivery boundary

The baseline embeds onboarding text in TypeScript. Move that text to Markdown and add only the new-course rule. The [package manifest](../../packages/learn/package.json) ships the asset and maps it for [reading the body](../../packages/learn/src/host/authoring/agent/course-onboarding.ts) in both the checkout and packed Host. Keep the [native provider](../../packages/learn/src/host/library/agent/course-management.ts), skill identity and activation unchanged. No new loader service, dependency or build mechanism.

## Related documentation

[Maintenance PR #178](https://github.com/swimmwatch/dsh-learn/pull/178) owns the shared map, material contracts and downstream Task alignment. DSL-46 keeps its skill and Task evidence separate.

- [Course creation order](../../docs/contracts/creation-course.md) still specifies an installer offer in step 5. [Material operations](../../docs/contracts/creation-materials.md#изменения-среды-обработки), the [operation index](../../docs/contracts/operations.md), and the [material records](../../docs/contracts/entities/materials.md#среда-обработки-материалов) describe the old plugin-managed path. Do not implement that path for DSL-46.
- The [MENV rules](../../docs/business-logic/materials.md#среда-обработки-материалов), [storage rules](../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда), and the [DSL-90 installation plan](../../docs/contracts/local-search-installation-plan.md#выбор-маршрута-пары) assume that path. The historical pins and compatibility gaps are not a runtime plan or evidence of readiness.
- The [PRD](../dsh-learn/prd.md), [technical design](../dsh-learn/technical-design.md), [milestone plan](../../docs/agents/milestone-2-parallel-plan.md), and downstream DSL-47/49/53/55 and acceptance descriptions still refer to the earlier scope. Do not change their Tasks or cards here.
