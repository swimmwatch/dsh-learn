# 16: Build a personal plan from the learner's sources

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 15

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5 (lines 117–118), §5.1 (lines 119–124), §5.2 (lines 125–132), §5.3 (lines 133–140), §6 (lines 152–169), §7.1 (lines 189–198); PRD §11 scenarios 1 (line 426), 22 (line 447), 2 (line 427)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §5, §5.1, §5.2, §5.3, §6; scenarios 1, 22

**Shares:** PRD §7.1; scenarios 2

**Tickets:** about 5–6.

## Context

The learner supplies materials and an initial goal. PRD §5–§6 requires a personal plan based on accessible content, not copied from a title, table of contents or single source.

## Goal

In the chosen chat, let the learner review and approve one proposed whole-course plan, its sources and settings after the diagnostic, without starting generation.

## Scope

- Use provided links, text and accessible content of existing course materials as the basis. Refine the narrow learning goal, incorporate diagnostic evidence, and show unavailable inputs rather than claiming to have read them. Seek corroboration and investigate contradictions with allowed external search without a separate prompt for each query; do not bypass access controls or include private content in external searches.
- Label model-supplied explanations and proposed blocks lacking a source; never invent citations. Supplements cannot replace the required learner-supplied materials (PRD §4.4 and §5.3). If the learner has supplied no materials, ask for them and leave the plan unconfirmed. Show used and proposed materials with the plan; let the learner remove or replace a source or adjust the goal before approving both together.
- Plan the whole course by module: outcomes, topics/prerequisites, relevant sources, likely practice and workload; fix each module's progress weight and score maximum and propose the course pass threshold. Respect the saved practice choice, including off versus technically unavailable, and retain positive-score practice in the course. Show a short profile/diagnostic summary with unverified prerequisites. Do not prepare lessons on confirmation.
- Open question: What is the approved presentation and action contract for showing/editing/confirming the plan, sources and settings (PRD §6 lines 166–168)?

## Dependencies

Blocking: [Run the short diagnostic without scores](15-start-diagnostic.md) supplies course-specific observations and unknowns used to tailor plan and sources. The onboarding profile already supplies the goal, settings and practice choice.

## Acceptance Criteria

- [ ] The plan responds to the learner's narrow goal and observations rather than copying one source (scenario 1).
- [ ] After diagnosis the learner sees the whole plan and sources together and can approve them without starting preparation (scenario 2).
- [ ] Provided links follow DSH access; fact checking runs by default without leaking private content and does not conceal contradictions (scenario 22).
- [ ] Model additions, including planned blocks lacking source evidence, are explicitly labelled; the plan remains unconfirmed when the learner has supplied no materials.
- [ ] The proposal specifies each module's progress weight and maximum score and presents the proposed course threshold.

## Testing

Use deterministic transcript and source-access fixtures with conflicting references, a denied source, a private excerpt and no learner-supplied materials despite proposed supplements. Capture search inputs and check the confirmation gate, no private-content disclosure and no preparation on approval. Check that the plan consumes profile and diagnostic fixtures; run `pnpm run check`.

## Out of Scope

[Build a course from books and large files](38-books-large-files.md), unread-material decisions in [See unread parts of materials and choose what to do](39-unread-parts.md), and publication in [Prepare a module when the learner starts it](17-prepare-module.md).
