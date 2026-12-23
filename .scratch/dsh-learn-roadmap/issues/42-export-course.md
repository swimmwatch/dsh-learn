# 42: Export a prepared course

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 17

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.5 (lines 296–315); PRD §11 scenarios 16 (line 441)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.5; scenarios 16

**Tickets:** about 4.

## Context

A transferable course is a ready, customized course, not an author's backup, a template for silent regeneration or a copy of the user's profile.

## Goal

Let the author share all prepared modules in a readable archive after seeing what can be transferred and what remains an external dependency.

## Scope

- Only export a ready course when all modules are prepared. Show which modules are missing and offer a deliberate request to prepare them; export itself neither starts preparation nor emits a ready package from unfinished content.
- Agree the portable archive contract before implementation. Define how to describe course structure, content, versions and dependencies independently of the author's paths. Match the contract consumed by [Task 43](43-import-course.md); the storage layout is not the package format ([TD §8.2](../../dsh-learn/technical-design.md#L343-L350)).
- Before export, show package contents, shareable sources, external dependencies and content that may retain personal examples. Include only sources permitted for sharing; identify unavailable sources without inventing links or claiming autonomy. Omit the author's profile, diagnostic, conversations, attempts and progress by default. Always exclude secrets. Describe required execution profiles without transferring personal runner settings, the runtime or install rights ([TD §8](../../dsh-learn/technical-design.md#L310-L316)).
- Through the agent, the author defines additional recipient onboarding questions, whether they are required, hints and defaults. The archive describes these as data; it cannot execute an installer or request DSH secrets.
- **Design question:** Where does the pre-export package review show missing modules and the explicit option to prepare them? There is no assigned state in the [screen inventory](../screens.md#requirements-with-an-interface-and-no-screen).

## Dependencies

- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) — consumes authoritative readiness per module and user-triggered preparation.
- Inherited: [Decide how course content and learning state are stored](02-course-storage-design.md) — consumes the boundary between the personal history store and versioned course content/files eligible for packaging.

## Acceptance Criteria

- [ ] A ready-course archive contains every prepared module and its customization; a course with missing modules lists them and offers explicit preparation without starting it or producing a ready archive.
- [ ] Before export, the author can inspect shareable sources, external dependencies and possible personal examples. The archive excludes the author's personal state and history by default and always excludes secrets.
- [ ] Author questions, required markers, defaults and hints set through the agent travel as data, not installation actions.
- [ ] An exported fixture satisfies the agreed import contract from a different root without the author's paths or storage.

## Testing

Use `pnpm run test` with ready and incomplete course fixtures, allowed and non-transferable sources, and harmless markers for excluded history and secrets. Validate the archive against the agreed import contract with the author root absent; Task 43 owns the receiving flow. A blocked export creates no preparation request.

## Out of Scope

Recipient installation and onboarding belong to [Import a course and onboard its recipient](43-import-course.md). Personal backup, a built-in marketplace, package distribution and automatic course updates are not approved requirements.
