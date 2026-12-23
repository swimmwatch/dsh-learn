# 31: Choose and install the optional execution build

**Stage:** Stage 4: practice with code execution

**Blocked by:** 03, 14

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1.1 (lines 335–352); PRD §11 scenarios 23 (line 448), 27 (line 452); [technical design](../../dsh-learn/technical-design.md) §5 (lines 169–188), §5 › Выбор при онбординге и установка сборки (lines 189–198), §5 › Выбор пользователя отдельно от готовности среды (lines 199–214), §5 › Связь с онбордингом нового курса (lines 237–244), §3 (lines 43–58), §10 (lines 360–378)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §9.1.1; TD §5, §5 › Выбор при онбординге и установка сборки, §5 › Выбор пользователя отдельно от готовности среды, §5 › Связь с онбордингом нового курса; scenarios 23, 27

**Shares:** TD §3, §10

**Tickets:** about 5–6.

## Context

The main plugin does not need a runner. A learner's choice to use executable practice is separate from whether compatible environments actually work.

## Goal

Let the learner explicitly opt in or out in their current DSH chat, and enable only the execution profiles that pass real checks.

## Scope

- At first DSH Learn setup, the agent asks about formats that need the engine, not about all practice. Store the choice for the DSH profile independently of server/profile readiness. No response is neither consent nor refusal; resolve it before preparing a course where it matters. Course onboarding inherits the decision, rather than asking every learner again without cause.
- On consent, show prerequisites, downloads, disk use, changes and permissions before the allowed installation of the optional local server and agreed profiles. Check Docker/runtime and architecture; do not silently reconfigure Docker, reset unrelated data or restart DSH. Verify server readiness and real correct, wrong and syntax/compile-error solutions for each declared base language: Python, Go and TypeScript.
- A later opt-in through the agent follows the same permission, installation and readiness path. It neither reinstalls the main plugin nor rewrites prepared courses.
- An install/check failure keeps the choice enabled, reports the reason, and leaves working profiles usable while incomplete parts can be retried. Report actual environment readiness separately. On refusal, do not install or run the build or use existing Docker; do not remove unrelated software. Plan and prepare no engine-dependent exercises, while ordinary and positive-score practice remain available.
- No installation or administration form in Better Sidebar. The optional build belongs to the plugin/profile, not to an individual course or archive. This task supplies the choice and readiness to generation; it does not implement generation.

## Dependencies

- Blocking: [Close the open questions of the execution server](03-execution-server-design.md) — consumes the accepted packaging, local server lifecycle, trust and profile contract decisions.
- Blocking: [Onboard a new course in the chat](14-onboarding-profile.md) — consumes the course onboarding input and chosen-chat flow that inherit the initial choice without treating it as course-specific consent.

## Acceptance Criteria

- [ ] On consent the agent shows the planned changes, uses permitted installation actions, and marks each declared language ready only after its real checks pass.
- [ ] On refusal, the main plugin remains usable and the saved policy prohibits runner installation, execution and engine-dependent generation even if Docker exists; positive-score ordinary practice remains possible.
- [ ] An unanswered question starts no installation and does not record a refusal.
- [ ] A failed profile check records unavailability without changing consent or discarding healthy profiles.
- [ ] Later opt-in uses the same approval and readiness checks while leaving the main plugin and prepared courses intact.

## Testing

Use `pnpm run test` for a choice/readiness matrix with fixture prerequisite checks. On an authorized disposable worker stand, exercise consent, refusal with pre-existing Docker, later opt-in, a missing prerequisite and a partial install. Use benign fixtures for each announced language; [Task 37](37-platforms-updates.md) owns multi-OS evidence.

## Out of Scope

Learner Run/Submit belongs to [Run and submit code in the panel](32-run-submit-code.md); executable generation and platform-matrix verification belong to [Generate executable exercises with checked tests](34-executable-generation.md) and [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md).
