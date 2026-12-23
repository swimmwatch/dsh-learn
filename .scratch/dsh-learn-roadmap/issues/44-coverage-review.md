# 44: Review the coverage of the PRD and the technical design

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §1 (lines 8–20), §2 (lines 21–53), §2.1 (lines 23–32), §2.2 (lines 33–44), §2.3 (lines 45–53), §11 (lines 422–456), §12 (lines 457–468), §14 (lines 483–571)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §1, §2, §2.1, §2.2, §2.3, §11, §12, §14

**Tickets:** about 3.

## Context

The automated roadmap check proves that sections, scenarios and screen states have owners; it does not prove that the claimed behavior was delivered. This is a document task.

## Goal

Give the owner a requirement-by-requirement account of delivery and a named follow-up for each uncovered requirement.

## Scope

- Compare PRD and [technical design](../../dsh-learn/technical-design.md) requirements, decisions and acceptance scenarios with the merged roadmap Tasks and their evidence. Record the source section/scenario, delivering Task or pull request and verification or gap. Report unverified or partial results as such, including platform-specific blocks and design gaps; distinguish agreed requirements from proposals and explicitly deferred features.
- Cross-check [Task 37's](37-platforms-updates.md#acceptance-criteria) platform matrix (PRD scenario 30; TD §10 points 13–14) with the separate delivery evidence: [Task 34](34-executable-generation.md#acceptance-criteria) for checked generation before readiness (point 12) and [Task 43](43-import-course.md#acceptance-criteria) for import after a saved refusal (point 9 and scenario 29). A passing matrix does not substitute for either check.
- Link already tracked follow-ups. For an agreed requirement with no owner, describe the gap in a new scoped Task and link it from the review. Deliver the list to the owner rather than implementing the gaps in this review.

## Dependencies

Read the following outcomes as evidence; `Blocked by` records the blocking merged deliveries. Stage-0 decisions are inherited evidence, not a new order constraint.

- Decisions: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md), [Decide how course content and learning state are stored](02-course-storage-design.md), [Close the open questions of the execution server](03-execution-server-design.md) and [Decide how books and large materials are processed](04-material-processing-design.md) supply verified interfaces and storage, execution and ingestion decisions.
- Study: [See the course library in the panel](05-course-library.md), [Open a course's About page](06-course-about.md), [Navigate a course's program in any order](07-course-program.md), [Read a text step](08-text-step.md), [See Mermaid diagrams in lessons](09-lesson-diagrams.md), [Watch a video step and read formulas](10-media-step.md), [Mark theory as studied and see progress](11-mark-studied-progress.md) and [Continue where the learner left off](12-continue-where-left.md) supply the library, material/navigation and persistence evidence.
- Course preparation and teaching: [Give the agent tools to read and change courses](13-agent-course-tools.md), [Onboard a new course in the chat](14-onboarding-profile.md), [Run the short diagnostic without scores](15-start-diagnostic.md), [Build a personal plan from the learner's sources](16-plan-from-sources.md), [Prepare a module when the learner starts it](17-prepare-module.md), [Follow long preparation and its errors](18-long-preparation.md), [Change the plan and adapt the course](19-plan-changes.md) and [Get help from the AI teacher in the chat](20-teacher-help.md) supply chat, onboarding, planning, preparation and adaptation evidence.
- Practice: [Answer single and multiple choice exercises](21-choice-exercises.md), [Answer numeric and matching exercises](22-numeric-matching.md), [Answer the other Stepik task types](23-other-task-types.md), [Limit and count attempts](24-attempts-limits.md), [Pass a course by its score threshold](25-pass-threshold.md), [Count the best or the last result and continue](26-best-or-last.md), [Submit open text work checked by the agent](27-agent-graded-text.md), [Answer open work with files](28-file-answers.md), [Revise open work and keep the best result](29-revisions-best.md) and [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) supply exercise, result, history and correction evidence.
- Execution: [Choose and install the optional execution build](31-execution-build-consent.md), [Run and submit code in the panel](32-run-submit-code.md), [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md), [Generate executable exercises with checked tests](34-executable-generation.md), [Add and remove languages through the agent](35-languages-add-remove.md), [Solve SQL, data and HTML/CSS exercises](36-web-data-exercises.md) and [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md) supply consent, grading, isolation, generation, profile/format and platform evidence.
- Sources and transfer: [Build a course from books and large files](38-books-large-files.md), [See unread parts of materials and choose what to do](39-unread-parts.md), [Keep prepared modules when a source changes](40-source-versions.md), [Quote a course step into the current chat](41-quote-step.md), [Export a prepared course](42-export-course.md) and [Import a course and onboard its recipient](43-import-course.md) supply ingestion, versions, quoting and archive exchange evidence.

## Acceptance Criteria

- [ ] Every agreed PRD and technical design requirement has a source pointer and a delivering Task or pull request, with honest verification status.
- [ ] Each uncovered requirement has a linked follow-up Task, creating one only when there is no existing owner.
- [ ] The owner receives the coverage and follow-up lists, with open and blocked checks distinguished from verified delivery.

## Testing

Run `pnpm exec vitest run --project node tests/tooling/roadmap.test.ts` for roadmap structure. Cross-check the review against the traced requirement and actual merged evidence; the ownership test alone does not establish delivered behavior.

## Out of Scope

Implementation, deployment and requirements beyond the agreed PRD and technical design do not belong in this review.
