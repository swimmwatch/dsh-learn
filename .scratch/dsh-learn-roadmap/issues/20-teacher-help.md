# 20: Get help from the AI teacher in the chat

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 13

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.2 (lines 266–273); PRD §11 scenarios 13 (line 438)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.2

**Shares:** scenarios 13

**Tickets:** about 3.

## Context

PRD §8.2 and scenario 13 keep the AI teacher in the learner's chosen DSH chat. The Better Sidebar is not a chat surface, and its selected step does not silently become the agent's target.

## Goal

Give the learner a relevant explanation or hint about the explicitly named course step with no learning-record mutation from ordinary chat.

## Scope

- Keep one saved main conversation for creating and studying each course (PRD §8.1). The learner can start another chat for that course. Changing lessons does not create chats, and conversations and materials from different courses are not mixed automatically. The saved relationship does not override the learner's active chat.
- The agent resolves the course and step named by the learner through authorized read tools. Clarify missing, ambiguous or unavailable references rather than guessing from the panel selection. For ordinary difficulty, identify the problem and offer an explanation or suitable hint, not an automatic full answer.
- Do not award or subtract points, mark completion, use an attempt, assign an overall knowledge level or force a follow-up dialogue. Better Sidebar does not embed chat, send the learner's question or switch conversation; it has no Ask about step or edit-course action.

## Dependencies

- Blocking: [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies authorized course, structure and progress reads in the current chat.
- Related: [See the course library in the panel](05-course-library.md) owns panel/chat selection independence; [Continue where the learner left off](12-continue-where-left.md) owns restoring access to saved teacher history.

## Acceptance Criteria

- [ ] Ordinary help uses the learner's named step; an incomplete reference prompts clarification rather than silently choosing a different step.
- [ ] The panel offers no chat-send or chat-switch action for help (scenario 13).
- [ ] Ordinary explanations and hints do not change scores, completion or attempts.
- [ ] Each course has one saved main conversation. The learner can start another for the same course; lesson changes create none, and courses do not mix automatically or force a chat switch.

## Testing

Use transcript/tool fixtures for an explicit step, an ambiguous reference and a panel selected on another course. Verify reads and unchanged learning records. With two courses, reopen a saved main conversation and start another explicitly. Check that lesson changes create no chat, course selection does not switch chats, and histories and materials do not mix. Check the lack of panel chat controls in component tests and run `pnpm run check`.

## Out of Scope

Explicit full solutions and regrading in [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md); [Quote a course step into the current chat](41-quote-step.md) separately covers explicit draft-only insertion.
