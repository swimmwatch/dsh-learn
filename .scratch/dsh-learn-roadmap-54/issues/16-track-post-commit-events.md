# 16: Deliver feature events after confirmed writes

**Disposition:** Deferred — Task 05 owns `watchChanges`; each writing feature owns its invalidation. [Owning Task](../../dsh-learn-roadmap/issues/05-course-library.md#contract).

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Task 05 stream and a real feature writer; Task 54 ticket 14 supplies native acknowledgement evidence.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Use native post-durability notification as an input, not a feature commit receipt. Publish feature invalidation only after confirmed completion and scope release; do not make a new event framework.

## Verifiable result

- [ ] Unit-test dispatch after confirmation, discarded dispatch on refusal/unknown outcome, and failed observers without write retry. Integrate with native subscription/resume through the existing Gateway and stream seam.

## Pinned references

- [After-confirmation callback registration](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/utils/transactions/after_commit.py)
- [Registrar contract](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/core/repos/transaction.go)
- [Callback ordering and failure evidence](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/transaction/after_commit_test.go)
- [Feature event delivery](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/shared/events/dispatcher.go)
