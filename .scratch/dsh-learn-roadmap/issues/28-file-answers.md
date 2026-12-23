# 28: Answer open work with files

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 27

**Status:** needs-triage

**Sources:** [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** GRADE-FILE

**Owns:** screens GRADE-FILE

**Tickets:** about 3–4.

## Context

The design includes file answers, but the PRD examples for open work do not confirm them. A local filename, a managed attachment and a submitted answer are different states.

## Goal

If confirmed, let learners answer open work with a file as an alternative to text and recover from attachment failures without losing their text draft or an attempt.

## Scope

- Confirm the requirement before building. Follow [handoff Note 7](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-7): text or file, not both required. Loading does not enable submission; a managed copy becomes ready, and only explicit submission starts checking against the rubric.
- File error allows retry, a different file or return to text without clearing its draft. On restart recover the existing operation status first, retain the text and filename and reuse a managed copy. Request reselection only after confirmed unavailability; do not invent Ready or re-upload blindly. Show the submitted result and read-only rubric history.
- Use `GRADE-FILE` A03 loading `6355b972-e08b-8059-8008-f1051e8a533e`, A04 ready `6355b972-e08b-8059-8008-f1051e8a52e0`, A09 error `6355b972-e08b-8059-8008-f1051e89a785` and A07 passed `6355b972-e08b-8059-8008-f1051e8a10f0` as 640 px references. The full set and pending history are in the [state index](../../design-preparation-2026-11-17/handoff-state-index.json).
- **Owner questions:** Is file answering in scope? If yes, what formats, limits, processing and authorized recipients apply? Fixture filenames are not a format or data-transfer policy.

## Dependencies

- Blocking: [Submit open text work checked by the agent](27-agent-graded-text.md) — consumes rubric submission, technical/unknown outcome policy and read-only attempt history.

## Acceptance Criteria

- [ ] The owner confirms the PRD basis and production file policy before implementation.
- [ ] A confirmed file answer proceeds through loading, ready, explicit submission and rubric result using `GRADE-FILE`.
- [ ] A technical attachment error spends no attempt and preserves text; restart reuses the available managed copy or requests reselection only after confirming loss.

## Testing

Use `pnpm run test` with temporary file/attachment fixtures for staged loading, managed-copy recovery, failed upload, mode switching and separate rubric submission. No test needs private learner files or live external processing.

## Out of Scope

Revision handling is [Revise open work and keep the best result](29-revisions-best.md). Books and sources for creating courses belong to [Build a course from books and large files](38-books-large-files.md), not to the submission attachment flow.
