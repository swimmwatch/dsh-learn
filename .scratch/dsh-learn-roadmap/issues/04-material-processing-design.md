# 04: Decide how books and large materials are processed

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §5.1 (lines 119–124), §5.2 (lines 125–132), §5.4 (lines 141–150), §13 (lines 469–482)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §13

**Tickets:** about 3.

## Context

PRD §13 defers ingestion technology and policy. Permission to check facts on the web does not authorize sending private materials to an external processing service.

## Goal

Give the book and large-material Tasks a grounded processing, citation and consent design for usable content, unread portions and new source versions.

## Scope

- Decide supported formats and processing limits, OCR/transcription applicability and tools, searchable material and verifiable references to a used source version. Describe how unsupported or unread portions are identified and how source versions and local data remain traceable.
- Record which model or service may receive which data, for what purpose, and what explicit consent is required before external transfer. Treat the PRD's local storage decision as fixed; cross-reference companion decisions for content placement, execution isolation, DSH interfaces and long operations under PRD §13 rather than making them here.
- Open questions: Which formats, sizes and unsupported portions can be detected reliably? What processing is local, when is remote processing allowed, and what happens if consent is absent or withdrawn? How will search results and citations be checked against the exact material version?

## Dependencies

None. Storage, DSH and execution designs are references when reconciling shared PRD §13 bullets, not implementation prerequisites.

## Acceptance Criteria

- [ ] Every bullet of PRD §13 traces to a reasoned decision or an owner question with options, including pointers where another Task carries the decision.
- [ ] The design permits no external transfer of private content without named consent for the recipient and data.
- [ ] The design names the processing, unread-part and source-version outcomes consumed by the three later material Tasks.

## Testing

Review a document matrix using a readable excerpt, an unread scan, an unsupported input, a changed source and missing private-transfer consent. Verify the proposed evidence for each without processing external or private files.

## Out of Scope

Code changes. Implementation belongs to [Build a course from books and large files](38-books-large-files.md), [See unread parts of materials and choose what to do](39-unread-parts.md) and [Keep prepared modules when a source changes](40-source-versions.md).
