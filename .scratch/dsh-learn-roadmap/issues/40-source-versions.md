# 40: Keep prepared modules when a source changes

**Stage:** Stage 5: books and large materials

**Blocked by:** 38, 19

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.4 (lines 141–151); PRD §11 scenarios 12 (line 437)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §5.4; scenarios 12

**Tickets:** about 3–4.

## Context

A link can change or an original can move after a lesson cites it. A new copy does not retroactively change what the learner studied or was graded against.

## Goal

Keep prepared lessons and attempts tied to the source version used, while offering the learner an explicit choice on updates.

## Scope

- Preserve a local copy or snapshot of used content where possible, and show when it cannot be saved. Lesson and answer references keep their association with that version; a moved original or changed page never silently replaces it.
- Offer updated material as a new version. Show the difference and the affected plan or prepared work before asking for a decision. A proposal or pending decision leaves prepared modules, attempts and progress intact. Any adaptation of prepared material requires a separate explicit action and preview of consequences.
- **Design questions:** Where is the pending-version decision shown, and how does the learner view the exact source version behind a reference? [PRD §5.4](../../dsh-learn/prd.md#L141-L151) and the [screen inventory](../screens.md#requirements-with-an-interface-and-no-screen) leave this open.

## Dependencies

- Blocking: [Build a course from books and large files](38-books-large-files.md) — consumes checked source content and references anchored to the material used.
- Blocking: [Change the plan and adapt the course](19-plan-changes.md) — consumes the preview/confirmation boundary for adapting a plan or prepared material.

## Acceptance Criteria

- [ ] Updating or moving a source does not silently change a prepared module, recorded attempt or the version referenced by a lesson.
- [ ] The learner sees the new version and decides before it is applied; effects on prepared material require separate confirmation.
- [ ] The used version is recorded and locally preserved where possible; inability to save it is explicit.

## Testing

Use `pnpm run test` with a mutable local source fixture, a disappeared original and a copy-denied case. Verify old references, a pending/declined update and state after restart; check the confirmed display separately.

## Out of Scope

The processing pipeline and incomplete-read choices belong to [Build a course from books and large files](38-books-large-files.md) and [See unread parts of materials and choose what to do](39-unread-parts.md) respectively; general plan edits belong to [Change the plan and adapt the course](19-plan-changes.md).
