# 07: Name binary admission bounds at their format owners

**What to build:** Make the accepted/rejected icon and Reading media boundaries explicit without changing a single accepted format or typed refusal.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** AU-3, RD-3.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 step 4, `TEXT-STEP` media/source reading; chat icon validation is not a new panel state. Listed states are regression evidence only.

## Inputs

- Approved specification: [D5](../spec.md#L64-L67) (`spec.md:64–67`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [whole icon container admission](../../../packages/learn/src/host/authoring/tools/course-icon-format.ts#L36-L41) (`course-icon-format.ts:36–41,61–69,116–130,280–295,348–358`).
- [bounded HTTP prefix admission](../../../packages/learn/src/host/reading/http/course-file-policy.ts#L114-L147) (`course-file-policy.ts:114–147,202–214`).
- [independent icon fixtures](../../../tests/host/authoring/read-course-icon.test.ts#L228-L275) (`read-course-icon.test.ts:228–275,278–499`).
- [independent media fixture](../../../tests/host/reading/course-file-http.test.ts#L282-L295) (`course-file-http.test.ts:282–295`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/authoring/tools/course-icon-format.ts`
- `packages/learn/src/host/reading/http/course-file-policy.ts`

## Acceptance criteria

- [ ] Name the PNG/JPEG/WebP and MPEG/ID3 bounds at their real format owner; do not share coincident numbers or substitute HTTP prefix recognition for full icon recognition.
- [ ] Existing independently specified binary fixtures still demonstrate the same accepted/refused results, exact policy and unchanged bytes.

## Comments

- 2026-12-27 — Group 2 checked candidate `02ba72d46ad1102c7fafe7cd45092e16ef174820`. Named format-owned bytes and partial-read bounds; preserve validated icon versus HTTP prefix distinction, exact bytes and disposition. Existing literals and coverage gate unchanged.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
