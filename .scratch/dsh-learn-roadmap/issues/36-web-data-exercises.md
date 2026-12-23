# 36: Solve SQL, data and HTML/CSS exercises

**Stage:** Stage 4: practice with code execution

**Blocked by:** 32

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** C-12

**Owns:**

**Shares:** PRD §9.1; screens C-12

**Tickets:** about 4–5.

## Context

The Stepik reference distinguishes checking SQL, working on a provided data set and writing HTML/CSS. C-12 illustrates components; it does not confirm full flows or working runner support.

## Goal

Let learners submit owner-confirmed SQL, data and HTML/CSS formats through a compatible engine and see their checks in context.

## Scope

- For the types confirmed here, use C-12 forms and an approved profile/check contract for each: evaluate a SQL answer, a solution against a provided data set, or HTML/CSS structure and styling. Reuse the versioned submission/result boundary and course scoring/attempt rules; identify unavailable support as technical rather than grading it wrong.
- Before Submit, show the maximum points, scoring method and success condition for each confirmed form. Partial credit applies only where its criteria define it.
- The optional execution build and its isolation/consent boundary apply. A Docker installation, editor mode or course archive does not add compatible execution or authorize an install. Read the [Stepik reference](../../dsh-learn/stepik-task-types-reference.md#каталог-из-справки) for distinctions, not as automatic parity or acceptance of timed assignments.
- **Owner questions before tickets:** Which of these types and checks are supported, and what are the full layouts, applicable format constraints and states? Only [C-12](../screens.md#components) is known; no new screens or timers are implied.

## Dependencies

- Blocking: [Run and submit code in the panel](32-run-submit-code.md) — consumes the panel-to-Host execution boundary, compatible versioned profiles, C-12 and normalized result/attempt flow.
- Inherited: [Choose and install the optional execution build](31-execution-build-consent.md) — consumes the operating consent and profile readiness contract.

## Acceptance Criteria

- [ ] Supported variants and missing full-screen designs are confirmed before tickets are split.
- [ ] Each confirmed C-12 form shows maximum points, the scoring method and the success condition before Submit; fixture results follow those rules and the form's approved engine check.
- [ ] Technical unavailability neither grades the solution nor spends an attempt.

## Testing

Use `pnpm run test` for fixture results and C-12 composition; on an authorized isolated stand run a known benign pass/fail fixture per approved format. Cover missing profile and keep user data out of test fixtures.

## Out of Scope

Basic formats and Parsons belong to [Answer the other Stepik task types](23-other-task-types.md). Python/Go/TypeScript programming flows belong to [Run and submit code in the panel](32-run-submit-code.md); external graders and unrelated project execution are not included.
