# 42: Export a prepared course

**Stage:** Stage 6: export, import, quoting and the rest

**What to build:** The learner exports a prepared course with its customisation as an archive the plugin can import; a course with unprepared modules cannot be exported as ready.

**Blocked by:** 17

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.5 (lines 296–315); PRD §11 scenarios 16 (line 441)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.5; scenarios 16

**Depends on:** Module preparation of Task 17, storage of Task 02.

**Out of scope:** Import (Task 43).

**Tickets:** about 4.

- [ ] Export writes an archive with every prepared module and its customisation.
- [ ] With unprepared modules the learner sees which are missing and starts their preparation (scenario 16).
- [ ] Before export the learner sees the included sources and the content that may hold personal examples; the author's profile, diagnostic, conversations, attempts, progress and DSH secrets are not included (PRD §8.5).
- [ ] The author sets extra onboarding questions, their defaults and hints through the agent; the archive describes them and cannot run installers or ask for DSH secrets.
