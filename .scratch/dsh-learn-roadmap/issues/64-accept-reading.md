# 64: Accept milestone 1: open and read a course

**Stage:** Milestone 1: acceptance by the owner

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 13, 45, 54, 56, 60, 61, 63, 77, 78

**Issue:** #100

**Status:** resolved

**Route:** acceptance ([steps](../../../docs/agents/acceptance.md)).

**Sources:** the Tasks of this milestone in the [map](../map.md#order-of-work); [milestones and acceptance](../../../docs/agents/acceptance.md); [WORKFLOW.md](../../../WORKFLOW.md#milestones-and-acceptance)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** none planned; confirmed corrections are later Tasks.

## Context

All Tasks of milestone 1 are merged. The owner has not tried them together yet, and the next milestone builds on them.

## Goal

The owner opens a sample course, reads it in the panel and manages it from the chat.

## Scope

- The invitation, the stand and the remarks as the [steps](../../../docs/agents/acceptance.md#steps) describe. Only the [refactoring](71-refactor-milestone-1.md) of this milestone runs beside this Task, and this Task closes after it.
- **Not visible yet:** Tasks 56, 60 and 63 work inside and show nothing yet. Marks, exercises and own courses come with milestone 2.
- **For the next milestone the owner is asked for:** Links, files with text and a topic for an own course that the owner really wants to learn.

## Business logic

The script. Dot adapts it to what was really merged, keeps at most ten steps and sends it in Russian.

| Step | The owner does | He should see | Tasks |
| --- | --- | --- | --- |
| 1 | Open the DSH Learn tab. Go through the four sections, search for a course, turn a page | The sample courses stand in the right sections, and the search finds them | [05](05-course-library.md) |
| 2 | Open «О курсе» of one course and go back | Content, prepared part and own standing; the same place in the list afterwards | [06](06-course-about.md) |
| 3 | Open the course and jump between lessons and modules in any order | Nothing has to be finished first; a module that is not prepared says so | [07](07-course-program.md) |
| 4 | Read a text step with code and an image, open a source, press «Следующий шаг» | The text is readable at the usual width of the panel, the source opens at the right place | [08](08-text-step.md) |
| 5 | In a new chat ask for the course by a part of its name and let the agent describe it | The agent finds it, or asks when two fit | [13](13-agent-course-tools.md) |
| 6 | Ask to rename the course | The open panel shows the new title | [13](13-agent-course-tools.md) |
| 7 | Ask to delete another sample course, refuse once, then agree with the button | After the refusal nothing changed; after the button only this course is gone | [13](13-agent-course-tools.md) |

**Questions to the owner:**

- Is it clear at first sight where to begin and where one stands?
- Are text size and density right for longer reading?
- Does the agent speak about a course the way the owner expects?

## Data

None of its own. Remarks go under `## Remarks` in this file, in the words of the owner, each with its decision and place.

## Contract

This Task owns no operation.

## Dependencies

- Blocking: every Task of milestone 1; the stand shows them only together.
- Consumers: the first Tasks of milestone 2 start after the owner has accepted.

## Acceptance Criteria

- [x] Before the invitation a Session passed every step of the script on the acceptance stand.
- [x] The owner got one message in the form of the [invitation](../../../docs/agents/acceptance.md#invitation), with what works, where to go and what to check.
- [ ] Between the invitation and his confirmed list no Task except the refactoring, no correction and no change of the plan was carried out, and the stand kept its build.
- [x] Every remark has a decision that he confirmed. Corrections stand in later or new Tasks, first in the next milestone; the changed plan is merged with its sources, and the roadmap test passes.
- [x] The owner confirmed the list and the refactoring is merged. He explicitly accepted the recorded evidence in place of a full replay and waived the outstanding supplemental checks as closure blockers; the full replay was not completed. See [Owner answers](#owner-answers) and [Outcome](#outcome).

## Testing

- The script on the acceptance stand with the build of `origin/main`. It repeats no check of another Task.
- A change of the plan passes `pnpm run check`; corrections are tested in the Tasks that make them.

## Out of Scope

New features that the owner did not confirm, and work of the next milestone.

## Remarks

All 13 [issue comments and remarks](https://github.com/swimmwatch/dsh-learn/issues/100) and the [41-finding record](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/findings.md) are mapped, with the original words, permalinks and image observations, in the [Sort report](../../dsh-learn-roadmap-64/acceptance-sort.md). The five confirmed Tasks start milestone 2; no correction is implemented inside this Task.

## Owner answers

- 2026-12-27 19:26 MSK (16:26 UTC) — «Подтверждаю список, макет менять можно». Received via the Prototype session at 19:27 MSK (16:27 UTC). This confirms the list, not the closure of Task 64. The plan and the paired refactoring must still be merged and the full acceptance script replayed before step 7 closes it.
- [Task 79](79-stabilize-panel-loading.md) begins with a representative fixture from the current Penpot boards: the same Russian titles and full descriptions, populated progress and enough courses for page two. [Tasks 80](80-polish-course-library.md), [81](81-polish-about-program.md) and [82](82-polish-text-lesson-outline.md) reuse it.
- Task 80's first ticket may move only pagination above the course list on the Courses and «Моё обучение» boards at 300, 480, 640 and 1440 px. Show the real exported images and wait for owner approval before code. The other boards and elements are not authorized for design changes here.
- [Task 83](83-better-sidebar-tab-icon.md) shows actual-size glyph options in Light and Dark both in the launcher and on the open tab, and waits for the owner's exact choice before the final implementation. Check the effective Better Sidebar version there and use its ordinary tab descriptor; no vendor patch or manifest swap.
- 2026-12-27 19:32 MSK (16:32 UTC) — «второй этап должен начаться после рефакторинга». Received at 19:33 MSK (16:33 UTC). Tasks 11, 14, 79 and 83 explicitly wait for both this acceptance and [refactoring Task 71](71-refactor-milestone-1.md), in addition to their existing or approved same-surface blockers. Nothing in Task 71 or its board position changes.
- 2026-12-27 19:44 MSK (16:44 UTC) — «Давай это во всех следующих этапов учтём». Every later milestone waits for the previous acceptance and refactoring. The approved [stage-order commit](https://github.com/swimmwatch/dsh-learn/commit/398d4a769058fff16b8c4099e0413820d5815a95) is merged into this plan, including only its authorized roadmap tooling and test changes. Sync the remaining native stage gates when the plan merges; this does not change Task 71 or its position.
- 2026-12-27 19:44 MSK (16:44 UTC) — «Попроси также ещё сделать отдельные задачи на добавление анимаций и переходов, которые поддерживаются в dsh sdk». [84: Нативные анимации DSH в списках, вкладках и меню](84-native-panel-motion.md) covers the appropriate native controls and rows; [85: Плавные переходы между страницами и появление содержимого](85-panel-transitions.md) covers shared page/content transitions. Both follow 80–82 and neither blocks 11.
- 2026-12-27 19:46 MSK (16:46 UTC) — «Ещё добавь отдельную задачу на рефакторинг и приёмку дизайна вместе с плагином DSH Claude Style. Нужно чтобы дизайн нашего плагина выглядел нормально с другими плагинами темами для DSH». [86: Панель в DSH Claude Style и других темах](86-panel-theme-acceptance.md) runs last in milestone 2, using the [pinned Claude Style evidence](https://github.com/swimmwatch/dsh-learn/blob/d3024f1721217809cf435d48135c89b5f14170ea/acceptance-1/themes/claude-light-step-1440.png) and the all-screen theme checks. The extra theme list needs separate approval before isolated installation.
- 2026-12-28 00:36:42 MSK (2026-12-27 21:36:42 UTC) — «Давай не усложнять проверки. До этого такого не было, тут у тебя опять какая-то фигня появилась. Делай только то, что нужно. Ты уже задачу выполнил. Давай сливай и начинай делать параллельно другие задачи, следующий этап». The owner accepts the evidence already gathered and directs closure and the start of milestone 2 after merge. For this closure he waives a full new replay, new model runs and the outstanding supplemental checks as blockers; none is recorded as a pass. This does not change the default acceptance rule or authorize bypassing stand ownership checks.

## Outcome

- The invitation build passed all seven script steps. The [approved plan](https://github.com/swimmwatch/dsh-learn/pull/145) merged as `5290115cd4c2e09044e0238c57b2dd2e2ef2466b`: all 13 comments and 41 remarks are traced, Tasks 79–86 are recorded, and the 14 deferred native edges and 18 milestone 2 blocker sets were verified.
- [Task 71](71-refactor-milestone-1.md#outcome) merged in [PR #147](https://github.com/swimmwatch/dsh-learn/pull/147) at `961e7a277f75df6f8948544066569145f2ec32d2`, retaining the plan and the newer refactoring criteria for 72–76. Dot verified that the lasting stand was updated and operational. The closure introduces no product, design or plan change; its product check is not applicable. macOS and Windows: not run for this closure.
- The [installed refactored-build evidence](../../dsh-learn-roadmap-71/checklist.md#independent-product-continuation-on-the-five-installed-synthetic-courses) on 43180 covered the four library sections, search, About and Back, reading/navigation, the pinned source and PDF, Next without credit, and native chat search, description, rename, refusal and deletion of only the separate target. Page two and safe cleanup were not completed on that build. This was not a complete replay; the owner accepted these limits. The 43180 stand remains reserved and outside this closure's cleanup.

## Comments

- 2026-12-27 — Claimed on `task-dsh-learn-roadmap-64` from `origin/main` at `29105af4e7c268448ce39c1e206c4249fdfd4e6d`, paired with Task 71. All 17 blockers are resolved.
- 2026-12-27 — All seven rehearsal observations were verified, including the saved-source PDF, navigation without progress, native search and description, rename, and refusal followed by consent that removed only the separate target. Restored all eight original titles before invitation, including both readable targets and the rich course with its pinned source. The stand on port `43183` is frozen at base `29105af4e7c268448ce39c1e206c4249fdfd4e6d`, archive SHA-256 `4ed6e450ca792b774b2171ee87e305c841c7867c8b0078df8df5e3b936219749`. Verified issue #100 moved from `В работе` to `Приёмка` and was ready for the invitation.
- 2026-12-27 16:48 MSK (13:48 UTC) — Dot delivered the invitation to the owner in one message. The owner's exact confirmation at 19:26 MSK is recorded in [Owner answers](#owner-answers); this is not another invitation or a closure.
- 2026-12-27 — Step 6 records the confirmed plan on `origin/main` base `d27122daaeaa018199c7e4ba490744ab25cc7453`. Tasks 79–83 are issues [#137](https://github.com/swimmwatch/dsh-learn/issues/137), [#138](https://github.com/swimmwatch/dsh-learn/issues/138), [#139](https://github.com/swimmwatch/dsh-learn/issues/139), [#140](https://github.com/swimmwatch/dsh-learn/issues/140) and [#141](https://github.com/swimmwatch/dsh-learn/issues/141). Their native blockers match the Markdown, the five cards are first in the queue, and the previous cards retain their relative order. No product or board design changed; there is nothing new to try on a stand. macOS and Windows: not run. The independent next-milestone read and the plan merge are still required; neither this record nor its pull request closes #100.
- 2026-12-27 — The confirmed additions 84–86 are issues [#142](https://github.com/swimmwatch/dsh-learn/issues/142), [#143](https://github.com/swimmwatch/dsh-learn/issues/143) and [#144](https://github.com/swimmwatch/dsh-learn/issues/144). Their milestone 2 native blockers and queue positions match the plan. The exact stage-order merge preserved both sides in Task 11 and the map. Its 14 remaining native gates for later milestones are to be synchronized after the plan merges; their Markdown edges are in this change. Task 71, the frozen stand and the owner-worked queue order were not changed.
- 2026-12-27 — An independent read of [draft PR #145 at `ec73b4d`](https://github.com/swimmwatch/dsh-learn/pull/145/commits/ec73b4db349d06a580d1ad380256453d5aef8843) covered all 16 milestone 2 Tasks plus 65 and 72, the [Sort evidence](../../dsh-learn-roadmap-64/acceptance-sort.md) (13 comments, 41 findings, 12 inline images and 20 pairs), the [Claude Style capture](https://github.com/swimmwatch/dsh-learn/blob/d3024f1721217809cf435d48135c89b5f14170ea/acceptance-1/themes/claude-light-step-1440.png), 18/18 native edges and 105 roadmap checks. Dot confirmed the owner quotes directly; the reviewer could not access the original conversation separately. The gate was not clean.
- Addressed only that read's findings: same-step versus new-target loading in [79](79-stabilize-panel-loading.md), the closed eight-board gate in [80](80-polish-course-library.md), the existing disclosure boundary in [48](48-add-materials.md), [47](47-course-knowledge-base.md) and [65](65-accept-own-start.md), the owned adapter check scope in [46](46-processing-environment.md) and 47, and the contrast, pending and milestone wording in 11, 12, 21 and the [roadmap](../map.md#order-of-work). The same reviewer still needs to verify these changed lines. At the subsequent refactoring merge preserve the newer criteria on all minor findings and pruning redundant tests in 72–76; this correction does not change those refactoring Tasks or Task 71.
- 2026-12-27 — The same reviewer completed the targeted pass on [PR #145 at `a2ea1a6`](https://github.com/swimmwatch/dsh-learn/pull/145/commits/a2ea1a681517deddb708a8042ffb2d54ba1158b1). All essential findings were closed. The only minor finding was [Task 46 Scope](46-processing-environment.md#scope) still calling for vendor emulator, benchmark and platform-matrix tests that its corrected [Testing](46-processing-environment.md#testing) no longer required. Decided by Dot: align that paragraph with the existing rule on testing our own calls, retaining compatibility, real readiness checks and the historical measurements. No new review round or change to the product or acceptance stand. The plan merge still awaits Dot's final receipt.
