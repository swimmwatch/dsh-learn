# 17: Prepare a module when the learner starts it

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 16

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §6.1 (lines 170–186), §7 (lines 187–188), §7.1 (lines 189–198); PRD §11 scenarios 3 (line 428)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §6.1, §7, §7.1; scenarios 3

**Tickets:** about 4–5.

## Context

An agreed plan contains module-level commitments, not finished lessons. PRD §6.1 and §7.1 define a whole module as the preparation and publication unit.

## Goal

After explicit learner initiation, publish all validated lessons and practice of the requested module for Better Sidebar to read.

## Scope

- Accept explicit preparation of a selected planned module in the current chat, including early preparation of a later module. Neither agreement on the plan nor completion of a prior module starts work. Stay within agreed outcomes, progress weight and maximum score; present changes to the learner rather than silently altering the plan.
- Derive explanations and practice from goals, evidence and agreed sources. Reuse suitable tasks, adapt mismatches and create missing practice. Preserve origin and changes; distinguish unavailable original checks from authored checks. Respect practice choice and verified capability; do not silently reduce practice or treat runtime failure as refusal.
- Validate content, stated criteria and reference, alternative and edge answers as applicable before publication. Surface unresolved contradictions. Where no single answer exists, explain the positions, context and uncertainty without a false fixed key. If a central claim cannot be checked, report the limitation and keep the module unready. Limit automatic correction to two rechecks after initial validation, then report cause and options, retain ready parts and leave further attempts to explicit user action. Publish only validated complete modules; reading and chat remain independent.
- Open question: What user action and module status/publication contract implements explicit start and release of checked content (PRD §6.1, §7.1)?

## Dependencies

- Blocking: [Build a personal plan from the learner's sources](16-plan-from-sources.md) supplies the learner-approved plan, sources, module weights and maximum scores.
- Already required upstream: [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies current-chat launch and persistent publication visible in the panel. Executable exercises can join via [Generate executable exercises with checked tests](34-executable-generation.md); they are not required for the non-runner module slice.

## Acceptance Criteria

- [ ] Approving a plan or finishing a prior module does not prepare the next one; an explicit start prepares the selected module (scenario 3).
- [ ] The stand's publication boundary exposes every lesson and practice item to the panel and sets Ready only after applicable checks pass, independently of navigation and text rendering.
- [ ] Generation follows PRD §6.1: ties outcomes to evidence and practice, preserves provenance, and stops after the allowed corrections without claiming readiness when a required check still fails.
- [ ] When there is no single answer, the published material explains positions, context and uncertainty, and the agreed criteria accept different justified answers.

## Testing

Use deterministic generation fixtures for reuse, adaptation, new practice, different acceptable justified answers and exhausted corrections. On the disposable worker stand, use an explicit chat request and read back published contents and readiness at the publication boundary that feeds the panel. This check does not require the authored navigation or text screens in Tasks 07 and 08. Run `pnpm run check`.

## Out of Scope

Long-operation UI, interruption and recovery in [Follow long preparation and its errors](18-long-preparation.md); adaptation of the approved plan in [Change the plan and adapt the course](19-plan-changes.md); executable generation in [Generate executable exercises with checked tests](34-executable-generation.md).
