# 02: Decide how course content and learning state are stored

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3.1 (lines 280–289), §8.4 (lines 290–295); [technical design](../../dsh-learn/technical-design.md) §8 (lines 310–317), §8.1 (lines 318–327), §8.2 (lines 328–353)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §8, §8.1, §8.2

**Shares:** PRD §8.3.1, §8.4

**Tickets:** about 3.

## Context

PRD §8.3.1 fixes profile-scoped SQLite for state and on-disk files for course media. TD §8.2 proposes, but does not approve, a split for textual and structured content. Native `storageDomain` is documented as key-to-document storage, not general SQL access; file and database writes cannot be assumed atomic together.

## Goal

Settle how a personal course remains readable with consistent progress and history after a workspace switch, deleted chat, restart or interrupted write.

## Scope

- Decide the primary owner for each data kind: course structure, prepared text, media and source references, task conditions and tests, learner profile/settings, drafts, attempts, studied marks, position, operation state and derived progress. Name the files and logical SQLite records used by library, progress and resume; distinguish them from internal backend tables. Keep course data outside the installed package and workspace, isolated by DSH profile.
- Specify how content versions, submitted snapshots and attempts stay linked, how interrupted mixed writes recover, and how the store identifies course-owned files. Deleting a course removes its own data and copies, not outside originals, other courses or, by default, linked chats. The shared execution environment is not course data.
- Open questions: What is the approved split for Markdown versus SQLite, including exercise conditions and metadata? How are profile roots, versioned references, record sizing, recovery and cleanup verified through the public storage contract? For unresolved choices record alternatives and their consequences, not invented paths or tables.

## Dependencies

None. Storage requirements and the provisional public-contract evidence are inputs; version-specific gaps remain marked until verified.

## Acceptance Criteria

- [ ] TD §8.2 contains an approved split with rationale, or explicit owner questions with options for undecided parts.
- [ ] The decision identifies the files and logical records read or written by library, studied progress and resume, without assuming direct access to private backend tables.
- [ ] The decision maps line by line to PRD §8.3.1 and §8.4, including preservation, version linkage and deletion boundaries. The partial-publication walkthrough shows that missing or unpublished content cannot make a step Ready.

## Testing

Walk through interruption before publication and a reference whose content is missing; neither yields a Ready step. Leave the recovery and cleanup protocol open until agreed. Also review an old attempt against changed content, a workspace switch and confirmed course deletion. Inspect public storage evidence; use document verification, not a product migration or stand run.

## Out of Scope

Code changes and portable bundle format, owned by [Export a prepared course](42-export-course.md).
