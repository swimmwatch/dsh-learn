# 14: Onboard a new course in the chat

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 13

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §4 (lines 71–72), §4.1 (lines 73–80), §4.2 (lines 81–86), §4.4 (lines 102–116), §10 (lines 405–421); PRD §11 scenarios 13 (line 438); `.scratch/dsh-learn/onboarding.md` (all sections)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §4, §4.1, §4.2, §4.4, §10

**Shares:** scenarios 13

**Tickets:** about 4–5.

## Context

Initial DSH Learn setup, new-course onboarding and onboarding a recipient of an imported course are distinct. The profile shares useful defaults, but a course has its own goal, constraints and evidence of preparation.

## Goal

In the learner's chosen DSH chat, collect only missing onboarding information and save applied shared defaults and per-course settings without creating panel forms.

## Scope

- Clarify the learner's target use, subject scope and supplied materials. Briefly show applicable saved general context and preferences; let the learner correct a specific item or decline its use without silently overwriting it. Ask in blocks of two or three related questions, only for gaps or changes. Optional background, prior learning and time inputs can be skipped or unknown. Separate preferences from constraints and self-description from observations and assumptions. Present reused relevant observations with date/context; do not infer knowledge from biography or pull unrelated chat history.
- Store explanation language, languages readable in sources, detail, example context and applicable constraints as shared defaults with course overrides. Keep goal, preparation and constraints for this particular course. Record PRD §10 defaults: clearly marked supplements, external fact checking with no private-data transfer by default, unlimited attempts and best result unless overridden, an agent-proposed adjustable threshold, and explicitly started preparation including optional preparation in advance.
- During **initial profile setup**, ask about runner-dependent practice and keep that choice separate from technical readiness; no response is not consent. Reuse an existing choice without asking again absent a reason. Refusal leaves ordinary practice available and positive-score practice still required. Preview the course profile with the diagnostic and plan for one confirmation, not a second mandatory questionnaire approval. Changes to profile details do not automatically rewrite prepared content or history.
- Open question: What mechanism is approved for matching relevant observations across courses without using unrelated conversations (PRD §4.2)?

## Dependencies

Blocking: [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies current-chat discovery and the profile-scoped reads/writes used to save settings.

## Acceptance Criteria

- [ ] Initial setup and new-course onboarding run only in the chosen chat and request only missing or changed information.
- [ ] Applicable saved context is shown and an individual item can be corrected or declined for reuse. Course overrides affect only that course; declining reuse does not silently overwrite the shared item, and omitted details are not invented.
- [ ] The applied settings follow PRD §10, including unlimited/best defaults, explicit module start and course overrides.
- [ ] The initial runner choice is saved separately from readiness; refusal or no response does not trigger installation or runner-dependent generation.

## Testing

Use deterministic conversation fixtures for first setup, a returning learner who corrects one saved item and declines another, skipped personal details and preference override. Inspect shared and course settings and runner refusal/no-response handling. Verify tool discovery in the disposable worker stand and run `pnpm run check`.

## Out of Scope

[Run the short diagnostic without scores](15-start-diagnostic.md), [Choose and install the optional execution build](31-execution-build-consent.md), and onboarding after [Import a course and onboard its recipient](43-import-course.md).
