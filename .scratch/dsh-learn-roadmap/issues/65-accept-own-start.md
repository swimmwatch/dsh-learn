# 65: Accept milestone 2: study and start an own course

**Stage:** Milestone 2: acceptance by the owner

**Blocked by:** 11, 12, 14, 15, 21, 46, 47, 48, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91

**Issue:** #101

**Status:** needs-triage

**Route:** acceptance ([steps](../../../docs/agents/acceptance.md)).

**Sources:** the Tasks of this milestone in the [map](../map.md#order-of-work); [milestones and acceptance](../../../docs/agents/acceptance.md); [WORKFLOW.md](../../../WORKFLOW.md#milestones-and-acceptance)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** none planned; confirmed corrections are later Tasks.

## Context

All Tasks of milestone 2 are merged. The owner has not tried them together yet, and the next milestone builds on them.

## Goal

The owner studies with progress and exercises, and brings an own course from the goal to the diagnostic.

## Scope

- The invitation, the stand and the remarks as the [steps](../../../docs/agents/acceptance.md#steps) describe. Only the [refactoring](72-refactor-milestone-2.md) of this milestone runs beside this Task, and this Task closes after it.
- The script begins by showing the [confirmed milestone 1 corrections and additions](64-accept-reading.md#owner-answers), with the same Russian fixture, the owner-approved pager position and tab glyph, the actual native motion and a short comparison of base and Claude Style. Task 86 supplies the full theme acceptance evidence; the owner need not repeat its matrix. Then the script shows the new milestone 2 capability.
- **Not visible yet:** There is no plan and no module yet. The draft stands only in the chat, not in the library.
- **For the next milestone the owner is asked for:** A PDF and a scan that belong to the topic.

## Business logic

The script. Dot adapts it to what was really merged, keeps at most ten steps and sends it in Russian.

| Step | The owner does | He should see | Tasks |
| --- | --- | --- | --- |
| 1 | Open DSH Learn from the sidebar, turn a page and search by typing; also try «Искать» or Enter and change the library view | The approved glyph is the same in the launcher and on the tab; pages stay above the Russian list, matches appear without losing focus, and fitting native control motion does not move the list | [79](79-stabilize-panel-loading.md), [80](80-polish-course-library.md), [83](83-better-sidebar-tab-icon.md), [84](84-native-panel-motion.md) |
| 2 | Open «О курсе», the program and a text lesson; toggle the outline, press «Следующий шаг» and go back. Look at the same lesson in base and Claude Style | Summary, program and lesson stay readable; the transition does not move shared parts, Next does not mark progress, and the active lesson and outline remain distinct in both themes | [79](79-stabilize-panel-loading.md), [81](81-polish-about-program.md), [82](82-polish-text-lesson-outline.md), [85](85-panel-transitions.md), [86](86-panel-theme-acceptance.md) |
| 3 | Mark a text step as studied | Step, lesson, module and course show the progress; the points stay | [11](11-mark-studied-progress.md) |
| 4 | Answer an exercise with one option and one with several, once wrong and once right | The result follows the rules at once, and the choice is still there | [21](21-choice-exercises.md) |
| 5 | Leave an answer unsent, ask Dot to restart the stand, press «Продолжить» | The same step with the unfinished answer | [12](12-continue-where-left.md) |
| 6 | In a new chat say vaguely what you want to learn | A few short blocks of questions, then a draft with goal and scope | [14](14-onboarding-profile.md) |
| 7 | Ask for a course from the materials and follow the agent's tool setup if anything is missing | The agent checks what is usable, explains material changes before requesting consent, runs the needed commands and reports the result or limitation. Existing tools are not downloaded again | [46](46-processing-environment.md) |
| 8 | Give a link, a file and pasted text | The agent says what was read and asks what to do with the rest | [48](48-add-materials.md) |
| 9 | Ask something in the materials using a known-local chat model or an external recipient with approved, matching current consent. As appropriate, demonstrate a read or search refusal with an unknown or uncovered recipient using the disposable fixture | Allowed results name the material and place. A refusal reports `dsh-learn/consent-required` without material text or fragments, even for word search. Naming the provider or consenting to environment installation is not consent to disclose materials | [47](47-course-knowledge-base.md), [48](48-add-materials.md) |
| 10 | Take the diagnostic and answer one question with «не знаю» | 5–10 minutes, no points, a short summary of what was observed | [15](15-start-diagnostic.md) |

**Questions to the owner:**

- Are the questions of the first conversation useful, and are there too many of them?
- Is the diagnostic about the right things for the goal?
- Does the exercise show clearly what was wrong?

## Data

None of its own. Remarks go under `## Remarks` in this file, in the words of the owner, each with its decision and place.

## Contract

This Task owns no operation.

## Dependencies

- Blocking: every Task of milestone 2; the stand shows them only together.
- Consumers: the first Tasks of milestone 3 start after the owner has accepted.

## Acceptance Criteria

- [ ] Before the invitation a Session passed every step of the script on the acceptance stand.
- [ ] The owner got one message in the form of the [invitation](../../../docs/agents/acceptance.md#invitation), with what works, where to go and what to check.
- [ ] Between the invitation and his confirmed list no Task except the refactoring, no correction and no change of the plan was carried out, and the stand kept its build.
- [ ] Every remark has a decision that he confirmed. Corrections stand in later or new Tasks, first in the next milestone; every open Task has its line in the [reconciliation](../../../.agents/skills/reconcile-tasks/SKILL.md#record); the changed plan is merged with its sources, and the roadmap test passes.
- [ ] The owner wrote «принято» or confirmed the list of his remarks, and the entry quotes him with the time. The refactoring is merged, and the script passed again on that build.

## Testing

- The script on the acceptance stand with the build of `origin/main`. It repeats no check of another Task.
- A change of the plan passes `pnpm run check`; corrections are tested in the Tasks that make them.

## Out of Scope

New features that the owner did not confirm, and work of the next milestone.
