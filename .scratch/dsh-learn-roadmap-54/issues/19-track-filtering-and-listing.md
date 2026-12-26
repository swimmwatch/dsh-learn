# 19: Keep listing and filtering storage neutral

**Disposition:** Deferred — Task 05 owns the library list. [Owning Task](../../dsh-learn-roadmap/issues/05-course-library.md#contract).

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Task 05 `listCourses` and the typed read outcomes from Task 54.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Filter, order and page course snapshots in the library feature. Reuse its literal search and unreadable-item contracts; the repository only supplies the snapshot.

## Verifiable result

- [ ] Test literal search, filters, stable ordering and paging in memory; run a native read integration test with mixed healthy and unreadable records and a distinct storage error.

## Pinned references

- [Typed filtering](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/filtering/filter.go)
- [Listing contracts](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/listing/listing.go)
- [Paging and listing guidance](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/listing.md)
