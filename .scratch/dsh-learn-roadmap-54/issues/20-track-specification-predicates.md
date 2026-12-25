# 20: Share predicates only after proven reuse

**Disposition:** Conditional — Task 05 owns the first filter; the Task introducing a second actual consumer owns any extraction. [Owning Task](../../dsh-learn-roadmap/issues/05-course-library.md#business-logic).

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Two genuine consumers with the same predicate semantics; the first list alone is not sufficient.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Keep predicates typed and pure, in the narrow shared owner if extraction is justified. No generic query DSL, SQL builder or pattern framework.

## Verifiable result

- [ ] If reused, unit-test both consumers against the same rule and integration-test that the repository snapshot and list output are not changed. Otherwise retain this disposition and do not implement a helper.

## Pinned references

- [Composable predicates](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/shared/specification/specification.go)
