# 39: See unread parts of materials and choose what to do

**Stage:** Stage 5: books and large materials

**Blocked by:** 38

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.4 (lines 141–151); PRD §11 scenarios 11 (line 436)

**Designs:** none: this Task has no panel screen.

**Owns:** scenarios 11

**Shares:** PRD §5.4

**Tickets:** about 3.

## Context

A scan, video or restricted page can be readable only in part. Showing a source title does not show what was actually used.

## Goal

Let learners see the specific unread portions and decide how to proceed before incomplete material is presented as used.

## Scope

- Before asking the learner what to do, show the concrete unread parts of each partially processed source separately from the accessible portions. Cite only material actually read.
- Offer three deliberate outcomes: continue using the available portion, replace the material and reprocess it, or defer course creation. Pausing does not publish an incomplete result as ready.
- **Design question:** Where do the diagnostics and the continuation decision appear? No panel state exists in the [screen inventory](../screens.md#requirements-with-an-interface-and-no-screen); do not infer a new creation or onboarding form.

## Dependencies

- Blocking: [Build a course from books and large files](38-books-large-files.md) — consumes the processing outcome that distinguishes usable content and concrete unread portions.

## Acceptance Criteria

- [ ] Before Continue, Replace or Pause, the learner sees which portions were not read; those portions are not listed as used sources.
- [ ] Continue restricts the current plan to available material; Replace evaluates the replacement; Pause defers creation without a ready result.
- [ ] The owner confirms the presentation and decision surface before UI tickets are split.

## Testing

Use `pnpm run test` with a partially readable fixture to verify that the learner sees the specific unread portions before the choice. Cover each transition and verify that neither pause nor unread content produces a published source claim. Check the approved presentation on the authorized disposable stand.

## Out of Scope

Choosing whether to adopt a changed source version belongs to [Keep prepared modules when a source changes](40-source-versions.md).
