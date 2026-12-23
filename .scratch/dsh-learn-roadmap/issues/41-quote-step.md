# 41: Quote a course step into the current chat

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 08

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.1 (lines 239–265); PRD §11 scenarios 20 (line 445)

**Designs:** none: this Task has no panel screen.

**Owns:** scenarios 20

**Shares:** PRD §8.1

**Tickets:** about 3.

## Context

The course selected in Better Sidebar is independent of the current DSH chat. Quoting must explicitly add text without moving the learner to the course's chat.

## Goal

Let a learner bring a selected course excerpt into their editable current draft with its course/step source.

## Scope

- Selecting text alone does nothing to the chat. The explicit Quote action adds the selected passage and source course/step (with the material-version association when applicable) to the current DSH draft. Preserve prior draft text and attachments. Do not switch chats, send a message or include the entire course. The learner can edit and manually send afterward.
- Prefer a verified existing integration that supports this exact contract. [PRD §8.1](../../dsh-learn/prd.md#L258-L262) reports no fit in the checked scope; it neither confirms a draft API nor rules out other options. A documented gap is a valid result of Task 01, not approval of any path. Real implementation and stand acceptance stay blocked until a supported current-draft path is confirmed. Leave the extension choice open.
- **Design question:** Where and how is Quote exposed in the panel, including keyboard access? There is no full screen for it; the reference-chip in C-07 is not a placement decision.

## Dependencies

- Blocking: [Read a text step](08-text-step.md) — consumes the selectable lesson text and its course/step provenance.
- Inherited: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) — supplies a verified public current-draft contract or a documented gap; the gap alone cannot unblock integration.

## Acceptance Criteria

- [ ] An explicit quote from course B appends the selected passage and its source to chat A's existing editable draft without overwriting prior text or attachments.
- [ ] Selection and quotation neither send a message nor switch chats; a stale action does not write into a different draft.
- [ ] The owner confirms the action's panel placement and keyboard access before UI tickets are split.

## Testing

Use `pnpm run test` for a fixture DSH draft boundary with two distinct chats and an existing attachment. Only after confirming the supported path, verify explicit quote, context switch/stale selection and manual send on an authorized disposable stand; use [handoff Note 4](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-4). A fixture pass does not clear a documented gap.

## Out of Scope

Chat rendering and automatic teacher requests are not panel features; teacher help remains in [Get help from the AI teacher in the chat](20-teacher-help.md).
