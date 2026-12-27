# 03: Explain panel availability once in chat

**What to build:** Tell the learner whether Better Sidebar is missing or untried without changing the course-list data, blocking onboarding or suggesting any stored work was lost.

**Blocked by:** [01](01-guard-generation-promotion.md) (shared Host entry handoff only).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Observable compatibility states: absent/disabled/broken, unchecked, supported, unknown. No panel changes.

## Inputs

- [Spec D5, trace and tests](../spec.md#d5-agent-delivery-and-panel-information), 77–91, 93–99; [Task Scope and Testing](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#scope), 35–37, 67–68, 166.
- [AGENT-32](../../../docs/business-logic/plan-and-modules.md#правила-agent), 575–578; [answer frame and notice contract](../../../docs/contracts/tools.md#когда-нет-панели), 143–181; [platform](../../dsh-learn-roadmap/map.md#panel-platform), 37–48.
- Code inputs: `host/sidebar-availability.ts:1–55`, `host/library/tools/course-tool-answer.ts:6–25,49–69,136–151,194–224`, `host/library/tools/register-course-tools.ts:189–225`, `host/index.ts:377–485`; prior art `tests/integration/library/sidebar-availability.test.ts:48–57` and existing mounted tool fixture.

## Expected changes and tests

- `host/library/tools/course-tool-answer.ts`, `host/library/tools/register-course-tools.ts`, `host/index.ts`, `host/library/tools/course-sidebar-notice.ts` if a separate owner is needed. Use the existing scoped adapter, not a second bundle lookup or durable chat marker. Hand off these native registration/answer paths to 07 after integration.
- `tests/host/library/course-tool-answer.test.ts` for limit/framing and `tests/integration/course-sidebar-notice.test.ts` in the existing mounted seam. Use the one normal native availability-adapter case for Learn's own filter and interpretation; reuse already available equivalent evidence and substitute the remaining bundle and timing cases. A bad call/scope changes the registration or Host binding; wrong warning or budget changes `course-sidebar-notice.ts` or `course-tool-answer.ts`. Estimate: 10–16 KB of documents, 6 code inputs; 180–260 lines across 5–6 files.

## Acceptance criteria

- [ ] Missing/disabled/broken Better Sidebar says there is no learning panel. Untried does not say it is absent and names `0.36.0` as checked. Both preserve courses, chat and exercises; only a plain numeric discovered version enters trusted text, otherwise `another version`.
- [ ] Emit the notice only in the first eligible successful list line of an ordinary chat, within the full frame limit; leave `answer`, paging/data and `more` unchanged. Delegated chats do not get the notice.
- [ ] Retain the first known result in memory per chat, including supported `0.36.0` (no warning). Unknown neither fails nor holds the list and may retry. A second chat is independent; on restart the line may return and 12 handles learner-facing repetition with existing history.
