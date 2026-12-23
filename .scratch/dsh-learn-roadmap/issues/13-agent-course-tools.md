# 13: Give the agent tools to read and change courses

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 01, 02, 05

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.4 (lines 290–295); PRD §11 scenarios 13 (line 438); [technical design](../../dsh-learn/technical-design.md) §4.3 (lines 142–168), §4 (lines 86–113)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.4; TD §4.3

**Shares:** TD §4; scenarios 13

**Tickets:** about 4–5.

## Context

The library is a learner view. PRD §8.1 and §8.4 put course management in the current chat, with local course data administered through the plugin's Host services.

## Goal

Give the agent model-callable access to list and read courses, publish permitted changes and delete a confirmed course without crossing course or profile boundaries.

## Scope

- Ship version-matched tools, bundled skills and short instructions through verified public Host registrations. Check activation, tool and skill discovery in the chosen chat, and full skill loading through the native catalogue. On disable and actual disposal, remove registrations while preserving historical records; do not assume live reload (HMR) or cancellation of in-flight operations. Use native authorization, without a new dispatcher, preset or rewrite of user instructions. Report invalid input, unavailable tools and disallowed resources.
- List library entries and read structure/progress in the selected chat. Validate mutations before calling shared storage services; show committed changes through the agreed notification/read contract. On reconnect, reread persisted state rather than relying on notifications alone (TD §4.1 and §8.1). Services enforce ownership, transitions and confirmation independently of skill instructions.
- Preview course deletion separately: explain that it removes course data, owned copies, progress and attempts, but leaves originals outside the course and other courses. Preserve linked conversations by default; their deletion requires separate explicit selection. Do not equate deleting a chat with deleting its course.
- Open questions: What are the exact public tool names, argument schemas and lifecycle/notification contracts after target-version verification (TD §4, §4.3)? What is the approved explicit flow for optionally deleting linked conversations?

## Dependencies

Blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies verified registration, invocation and permission contracts; [Decide how course content and learning state are stored](02-course-storage-design.md) supplies data ownership and confirmed deletion semantics; [See the course library in the panel](05-course-library.md) supplies the view of persisted courses and updates.

## Acceptance Criteria

- [ ] An activated plugin exposes the tools and bundled skill to the chosen chat; the skill loads in full, and the agent lists courses and reads structure and progress through the tools.
- [ ] An authorized write becomes visible in the panel and is recovered by rereading persisted state after reconnect, even without the notification; denied or invalid writes do not publish.
- [ ] The panel offers no creation or onboarding forms (scenario 13).
- [ ] Deletion shows what goes and stays before confirmation; external originals, other courses and by default linked chats remain.
- [ ] After plugin disable and actual disposal, its registrations are gone and existing chat history and course records remain.

## Testing

Unit-test validation, confirmation and deletion ownership using fake storage. On the disposable worker stand verify activation, discovery, full skill load, unavailable capabilities, reconnect after a missed committed update, and disable/disposal without erasing history. Run `pnpm run check`.

## Out of Scope

Onboarding, diagnosis, planning and preparation begin with [Onboard a new course in the chat](14-onboarding-profile.md) and end with [Prepare a module when the learner starts it](17-prepare-module.md).
