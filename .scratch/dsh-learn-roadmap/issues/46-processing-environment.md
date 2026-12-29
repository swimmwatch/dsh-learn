# 46: Guide the agent to prepare dependencies for a new course

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 04, 14, 90

**Issue:** #26

**Status:** resolved

**Designs:** none: this Task has no panel screen.

**Owns:** rules MENV; operations `learn_profile_read:processors`, `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing`, `learn_stop:processing-environment`

**Shares:** PRD §13; rules MAT, ENV

The ownership line above preserves the baseline roadmap and contract index. It does not give DSL-46 authority to ship those operations or to change downstream Tasks. The [ticket map](../../dsh-learn-roadmap-46/map.md) records the superseded implementation and prior results.

## Context

Course requests can need dependencies that are not available in the session. The owner superseded the old plugin installer with a [Markdown-only rule](../../dsh-learn-roadmap-46/spec.md#owner-decision).

## Goal

The agent in the current session, not the plugin, prepares dependencies needed for the requested course.

## Scope

One rule in the [existing course creation skill](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#prepare-only-the-dependencies-this-new-course-needs). Move the original body to that Markdown asset and use the minimum text-reading and package metadata needed to ship it; do not change discovery or activation. See the [specification](../../dsh-learn-roadmap-46/spec.md#delivery-boundary).

## Business logic

Inspect and reuse suitable resources first; prepare only what is needed and missing, with the user's existing permissions. Continue the available course work if a prerequisite cannot be met. The prior [MENV-03 installation offer](../../../docs/business-logic/materials.md#среда-обработки-материалов) is not part of this delivery.

## Data

No new plugin state, records, approvals database, migrations or storage generation. Preserve DSL-48's material reading and gap decisions.

## Contract

The skill rule does not introduce an API. The roadmap entries below refer to the prior design and are retained for cross-reference only; none is delivered here.

| Legacy operation | DSL-46 disposition |
| --- | --- |
| `learn_profile_read:processors` | Not delivered; no new profile read. |
| `learn_environment_change:install-processing` | Superseded; no plugin install. |
| `learn_environment_change:restore-processing` | Superseded; no plugin repair. |
| `learn_environment_change:update-processing` | Superseded; no plugin update. |
| `learn_environment_change:remove-processing` | Superseded; no plugin removal. |
| `learn_stop:processing-environment` | Superseded; no plugin lifecycle to stop. |

## Dependencies

Reuse the native bundled-skill provider already used by the Host. No new package dependency. [Maintenance PR #178](https://github.com/swimmwatch/dsh-learn/pull/178) owns shared documentation and downstream Task alignment.

## Acceptance Criteria

- [x] The actual plugin-shipped Markdown course skill tells the session agent to work out what a new course needs, check permitted existing resources, and reuse suitable ones.
- [x] The skill tells the agent to provision only missing essentials, in dedicated directories, services or containers as needed, through available native tools and within existing user permissions and safety boundaries.
- [x] If prerequisites or permission are unavailable, the agent names the limit, makes no readiness claim, and continues the parts of the course it can complete.
- [x] The delivery contains no plugin provisioning logic, installer tools, lifecycle state, storage/generation changes, test harness, or new package dependencies.

## Testing

Compare the packed Markdown with the exact previous text plus the new rule. Check native skill loading and course-create activation without installing into a live profile. Run the existing package and workflow gates. No live vendor calls, installation or deployment.

## Out of Scope

No plugin installer or lifecycle implementation, JavaScript wrappers for OCR, embeddings or media, separate skill loader, real installation on the Worker, or changes to downstream Tasks or cards. No shell helper is needed to deliver this rule.

## Preparation

The [superseded Task record](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#preparation) preserves the old decisions and eligibility evidence. The entries below are historical except the latest owner decision.

## Comments

- 2026-12-28 — Claimed DSL-46 on `task-dsh-learn-roadmap-46` from approved `main`
  `5a5547d23215209146aa221188025f54175ede5f` (PR #160). Issue #26 was first ready, sixth in the
  queue. DSL-04, DSL-14 and DSL-90 were resolved and their issues closed. No duplicate branch;
  two active runs before the claim.
- 2026-12-28 — Scope preflight: project sources, GitHub repository and board permissions, and the
  public release and weight metadata were accessible. `pnpm install --frozen-lockfile` passed.
  DSL-46 consumes the [exact DSL-90 pins and paired route contract](../../../docs/contracts/local-search-installation-plan.md)
  for the onboarding offer, consent and local Qdrant/Qwen pair lifecycle through stop, recovery,
  update and removal. Unknown required facts rule out an offer; DSL-90 approves no container pair.
  The workflow already authorizes later disposable-stand checks with `dt-gateway/gpt-6.1-terra`
  through `pnpm run stand start --with-model`. No weight download, vendor or stand run, new paid
  access, or deployment is needed for Claim; live access and runtime readiness were not exercised.
- 2026-12-28 — DSL-48 owns `gap_decisions`, the next storage generation and shared inventory,
  including `native-domain.ts` and `generation-history.ts`. DSL-46 may prepare and implement
  disjoint work, but defers shared edits and generation allocation until DSL-48 merges. Use the
  next fresh generation then; do not rewrite published history.
- 2026-12-28 — Model and effort pairs confirmed against the workflow and available catalogue:
  ordinary `openai-codex/gpt-6.2-sol` high; complex `openai-codex/gpt-6.2-sol` xhigh;
  implementer `openai-codex/gpt-6.2-sol` high; reviewer `openai-codex/gpt-6.2-sol` xhigh;
  researcher `openai-codex/gpt-6.1-terra` medium; simple `openai-codex/gpt-6-luna` low.
  The owner confirmed `openai-codex/gpt-6.2-sol` high for the next Session.
- 2026-12-28 — Preparation only. Dot confirmed Claim `openai-codex/gpt-6.2-sol` high (ordinary)
  and Preparation `openai-codex/gpt-6.2-sol` xhigh (complex). Researcher requested:
  `openai-codex/gpt-6.1-terra` medium ×1; no implementer, reviewer or simple-role delegation.
  No installation, stand run, storage changes or implementation.
- 2026-12-28 — Dot directly read and auto-approved the full [installer specification](https://github.com/swimmwatch/dsh-learn/blob/46b7ce7222debc7ae8fee0b0fb4518089452cd18/.scratch/dsh-learn-roadmap-46/spec.md)
  at `46b7ce7222debc7ae8fee0b0fb4518089452cd18`: 22 stories, D1–D6, PRD mapping and no boards.
  Cut uses confirmed `openai-codex/gpt-6.2-sol` xhigh; no subagents. The [ticket map](../../dsh-learn-roadmap-46/map.md)
  separates independent implementation from the post-DSL-48 storage gate. No implementation or live
  verification took place; the plan awaits Dot's readback before implementation.
- 2026-12-28 — Dot read and approved the map and all 15 tickets at
  `8c47c57022f372d2be0994c0e0792cbc02778efe`. Confirmed Sol xhigh for Cut and Sol high for Group 1.
  [Group 1 outcome](../../dsh-learn-roadmap-46/map.md#group-1-result): 7/15 tickets resolved, both
  review axes clear of major and critical findings, required offline checks passed. Live evidence
  remains blocked; nothing is visible to the learner yet. Group 2 did not start.
- 2026-12-28 — [Group 2 independent outcome](../../dsh-learn-roadmap-46/map.md#group-2-independent-result):
  tickets 08–12 resolved, 12/15 total. Both review axes closed their major findings and the final
  offline checks passed. Ticket 13 still waits for the DSL-48 merge on fresh `main`; no shared
  generation or runtime/stand changes were made.
- 2026-12-29 — The previous DT Gateway turn failed during compaction before executing the step;
  the owner confirmed its pending prompt was removed. The exact provider error was not visible.
  For this turn the owner confirmed `openai-codex/gpt-6.2-sol` high instead, with no change to the
  model or effort. Ticket 13 used `dt-gateway/gpt-6.2-sol`: high for one implementer and one
  correction implementer, xhigh for two reviewers. Targeted checks reused the same reviewers;
  no role needed a provider fallback. DSL-48's merged inventory was integrated before assigning
  generation 11. Earlier groups were not rerun or reopened.
- 2026-12-29 — [Storage group outcome](../../dsh-learn-roadmap-46/map.md#group-2-storage-result):
  ticket 13 resolved, 13/15 total. Both review axes and corrected local checks passed. The next
  group is 14; 15 is still blocked on 14. No product or stand changes were deployed.

- 2026-12-29 16:41:36 MSK — Owner supersession, verbatim:

  > Нет, плагин ничего не делает, устанавливает агент в сессии. Когда мы в сессии просим создать курс, у нас там проверяется, что нужно установить, установлен у нас или нет. Создаются нужные сервисы, контейнеры, устанавливаются нужные зависимости в нужных папках. И всё, плагин не должен этим вообще управлять. Мы никак в коде плагина это не фиксируем, это только правило в самом Markdown, то есть это в скиллах в плагинных должно быть

  The installer, its local continuation and implementation tickets 01–15 are superseded, not resolved in the new scope. Preserve the earlier evidence; it does not verify the new rule.

## Outcome

[PR #177](https://github.com/swimmwatch/dsh-learn/pull/177) delivers only the new skill rule and the minimal text loading and packing it needs. Review on both Standards and Spec closed all findings at `ee5cf5f`; integration at `6ef74dda` preserved the contracts and downstream Tasks from PR #178, changing only Task 46's summary in the shared roadmap.

| Obligation and owner | Evidence |
| --- | --- |
| The course onboarding Markdown scopes inspections to actual needs, limits preparation and disclosure to authorized work, and requires readiness verification and a fallback. | Spec recheck passed. A comparison of the packaged text against the previous runtime text showed exactly one inserted section and 10,473 unchanged prior bytes, with the same skill name and description. |
| The course onboarding text reader and package manifest deliver the Markdown to the existing native provider without changing activation. | `pnpm run build`, `pnpm pack`, and `node scripts/package-check.ts <archive>` passed at `ee5cf5f`. The extracted Host served the asset and accepted its rendered invocation at `6ef74dda` using that archive; the package inputs were unchanged. |
| The native course creation path remains available after invocation; the plugin gains no setup tools or state. | Existing `course-onboarding-skill`, `course-tool-visibility`, `course-agent-host`, and `course-agent-create` tests passed in the full check. Standards recheck and the integrated diff confirmed the limited package changes. |

The [locked aggregate](../../../docs/agents/task-runs.md#full-local-check) passed at `6ef74dda017b7c9f24e4286d7bd5a967294c681f` on `ba2c7ef3310c8e1a3b32dd398528bf01153e14fb`: 3,127 tests passed, 3 skipped; 146 offline stand helper tests passed. The first run was interrupted in typecheck. Receipts under `.local/task-runs/dsh-learn-roadmap-46/shipped-skill/` record the exact revisions, commands, outputs and exit statuses; hosted results for the resolved head go in the PR.

The product evidence is offline: native loading and activation from an unpacked archive, plus the existing native create integration path. No live model, stand, profile installation or dependency provisioning was run. After an owner merge and deployment, the existing course-creation skill will guide the agent when a new course needs prerequisites; there is no new setup screen or command.
