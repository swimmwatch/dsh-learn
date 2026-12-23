# 23: Answer the other Stepik task types

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 22

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334); PRD §11 scenarios 7 (line 432); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** C-16

**Owns:** screens C-16

**Shares:** PRD §9.1; scenarios 7

**Tickets:** about 4–6.

## Context

The Stepik catalogue is a reference for exercise types, not a requirement to reproduce its grading integrations, pricing or every editor option. The approved roadmap assigns the remaining rule-checked forms here.

## Goal

Let learners answer the confirmed basic formats and see rule-based results in the exercise step.

## Scope

- Use the C-16 forms for sorting (order a list), table answers (select cells), gaps (fill or choose values), formulas (check equivalence), generated conditions (vary values and check against that instance), and Parsons (arrange code blocks and indentation without executing them). Follow the [Stepik reference](../../dsh-learn/stepik-task-types-reference.md#каталог-из-справки) for the distinction between these formats.
- Show the maximum, scoring rule and success criterion before submission. Distinguish invalid or missing local input, a valid wrong answer and technical failure; keep the answer when checking fails. Give a keyboard alternative to pointer-only reordering, per [handoff Note 5](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-5).
- **Owner question before tickets:** Confirm the formats, variants and full-screen layouts for this slice. Resolve where the PRD's rule-checked formal text exercise is delivered and, if here, what input and check rules it uses. `TextProblem` and `FreeResponse` are distinct in [Practice Basic](../../../DESIGN.md#practice-basic); open text graded by rubric belongs to [Task 27](27-agent-graded-text.md). The Stepik reference does not set DSH Learn's text-matching rules. The [screen inventory](../screens.md#requirements-with-an-interface-and-no-screen) supplies components, not complete flows; C-12 also has a Parsons reference.

## Dependencies

- Blocking: [Answer numeric and matching exercises](22-numeric-matching.md) — consumes the deterministic input, validation, submission and feedback flow.
- Inherited through it: [Answer single and multiple choice exercises](21-choice-exercises.md) — consumes the panel's rule-checked practice step and grading boundary.

## Acceptance Criteria

- [ ] Before tickets are split, the owner confirms the supported formats and missing full-screen designs and records where formal text exercises are delivered.
- [ ] Every confirmed format uses the C-16 forms and checks submitted answers against the rules for that exercise instance.
- [ ] Invalid local input produces no grade or check request; a valid wrong answer is distinguishable from a technical failure, with input retained.

## Testing

Use `pnpm run test` for table-driven evaluator fixtures and panel interaction tests, including malformed input, boundary values, retained input and keyboard reordering. Cross-check the approved layouts against the [screen inventory](../screens.md#components).

## Out of Scope

Choice and numeric/matching inputs stay in [Answer single and multiple choice exercises](21-choice-exercises.md) and [Answer numeric and matching exercises](22-numeric-matching.md). Executable formats belong to [Run and submit code in the panel](32-run-submit-code.md) and [Solve SQL, data and HTML/CSS exercises](36-web-data-exercises.md). External Grader, LTI, instructor-uploaded external grades and Stepik pricing are not DSH Learn requirements.
