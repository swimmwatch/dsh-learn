# 38: Build a course from books and large files

**Stage:** Stage 5: books and large materials

**Blocked by:** 04, 16

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.1 (lines 119–124), §13 (lines 469–482); PRD §11 scenarios 1 (line 426)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** PRD §5.1, §13; scenarios 1

**Tickets:** about 5–6.

## Context

A learner can provide a book or large file with links and other materials. A course based only on titles is not grounded in those inputs.

## Goal

Process agreed large-source formats into usable input for a personal course, with lesson references a learner can check.

## Scope

- Process only the formats, sizes and content types agreed in the processing design. Apply OCR, transcription and retrieval only where that decision covers them. Feed readable content into the planning and preparation flow for the learner's goal rather than mechanically copying a source.
- Keep the source identity and precise checkable locations for material used in lessons. Distinguish available content from unreadable, unsupported or inaccessible portions; do not treat a filename or link as evidence that its contents were read.
- Stay inside the agreed data and permission boundary: use only approved processors, recipients and consent, and keep private content out of arbitrary external services. Permission to verify content by web search is not permission to transmit private files ([PRD §5.2](../../dsh-learn/prd.md#L125-L132)).
- **Decision gate:** Use the formats, size limits, processing and consent decisions from the prerequisite; escalate any unresolved required format or recipient instead of treating a research option as approved.

## Dependencies

- Blocking: [Decide how books and large materials are processed](04-material-processing-design.md) — consumes the accepted format, OCR/transcription, retrieval/reference and data-handling decisions.
- Blocking: [Build a personal plan from the learner's sources](16-plan-from-sources.md) — consumes the personal plan's source and citation inputs and linkage to the learner's goal.

## Acceptance Criteria

- [ ] Supported books and large files within the agreed limits supply content to the personal plan; unsupported input is not marked read.
- [ ] A lesson reference points to a verifiable location in the material used.
- [ ] Processing does not send content to an unapproved recipient or without the required consent.

## Testing

Use `pnpm run test` with non-private sample documents, including a supported file near a limit, an unsupported input, a multi-source plan and a location check for a lesson citation. Use a fixture processing service to verify the consent boundary without transmitting real files.

## Out of Scope

Learner decisions on incomplete processing and updates to source versions belong to [See unread parts of materials and choose what to do](39-unread-parts.md) and [Keep prepared modules when a source changes](40-source-versions.md).
