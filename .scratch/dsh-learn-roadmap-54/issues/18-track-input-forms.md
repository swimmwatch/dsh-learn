# 18: Validate forms and DTOs at real operation boundaries

**Disposition:** Deferred — Task 05 and Task 12 own their first requests; subsequent forms stay with their feature. [Owning Task](../../dsh-learn-roadmap/issues/12-continue-where-left.md#contract).

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** A real operation contract and the existing Gateway input validation seam.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Validate boundary DTOs separately from persisted record schemas. Keep feature-specific checks in the owning module, not a generic form framework.

## Verifiable result

- [ ] Unit-test malformed, missing and out-of-range values; use the existing native input seam to prove invalid input causes no write.

## Pinned references

- [Forms and validation conventions](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/forms.md)
- [Transport input decoding](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/httpjson/input.go)
