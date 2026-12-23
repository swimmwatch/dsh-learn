# 43: Import a course and onboard its recipient

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 42, 15, 31

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.5 (lines 296–315); PRD §11 scenarios 15 (line 440), 19 (line 444), 29 (line 454)

**Designs:** none: this Task has no panel screen.

**Owns:** scenarios 15, 19

**Shares:** PRD §8.5; scenarios 29

**Tickets:** about 4.

## Context

A ready package contains the author's prepared content and defaults, not their learner state. Recipients can receive it even when an external source or compatible environment is absent.

## Goal

Let the recipient install into their own DSH profile, onboard in their chosen chat, and study or adapt their own copy without altering the package.

## Scope

- Start from the recipient's prompt in their current DSH chat, not a panel form. The agent collects additional answers (using the package's required markers, hints and defaults) and runs the required unscored diagnostic aimed at 5–10 minutes. Answers and diagnostic guide explanations and route suggestions; neither rewrites prepared lessons.
- Treat the author's rules as editable defaults for the recipient's copy. Show the effect of changes before applying them. Content adaptation is separately proposed and confirmed. The archive and other learner copies remain unchanged; history and settings are personal to the new copy.
- Name each missing or external source and what the recipient must supply or open. Those gaps do not block receipt of prepared modules. Report an unavailable or incompatible execution profile separately from the recipient's saved choice. After a saved refusal, import without enabling execution, installing software or rewriting prepared work; keep available lessons usable. Archives are data and cannot authorize installation or prompt for secrets. Enablement or adaptation requires separate agreement.
- **Design question:** Where are missing external sources surfaced after import? No panel state exists in the [screen inventory](../screens.md#requirements-with-an-interface-and-no-screen); onboarding and diagnostic remain in chat.

## Dependencies

- Blocking: [Export a prepared course](42-export-course.md) — consumes the complete archive, source restrictions and author onboarding defaults.
- Blocking: [Run the short diagnostic without scores](15-start-diagnostic.md) — consumes the unscored current-chat diagnostic.
- Blocking: [Choose and install the optional execution build](31-execution-build-consent.md) — consumes the persisted choice separate from compatible environment readiness, so import respects refusal and diagnoses missing dependencies ([PRD §9.1.1](../../dsh-learn/prd.md#L335-L349), [TD §8](../../dsh-learn/technical-design.md#L310-L316)).

## Acceptance Criteria

- [ ] The recipient installs via their chosen chat, completes onboarding and an unscored diagnostic, and receives the prepared lessons unchanged.
- [ ] Confirmed default changes affect only the recipient copy. The recipient sees which missing inputs to provide or open, and still receives all prepared modules.
- [ ] After a saved refusal, an archive with an unavailable profile imports with the restriction shown. Refusal stays saved; there is no automatic install, secret prompt, or change to prepared work, attempts or scores.

## Testing

Use `pnpm run test` with harmless archive fixtures for a missing source and an absent or incompatible profile, including import after a saved refusal. Compare the source archive and another copy after changing recipient defaults. Verify the prompt, diagnostic and saved-choice import on an authorized disposable stand with no real secrets or user-controlled code execution.

## Out of Scope

Creating the archive belongs to [Export a prepared course](42-export-course.md); runners and language lifecycle belong to [Choose and install the optional execution build](31-execution-build-consent.md) and [Add and remove languages through the agent](35-languages-add-remove.md). This is not a personal-progress restore.
