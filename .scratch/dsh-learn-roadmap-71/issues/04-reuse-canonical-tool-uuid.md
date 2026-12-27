# 04: Reuse canonical UUID admission in course tools

**What to build:** Reject the same malformed course/module IDs through every tool without changing the model-facing shape, typed error paths or valid dispatch.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** CX-1.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 steps 5–7 (chat tools); no panel change. Listed states are regression evidence only.

## Inputs

- Approved specification: [D3](../spec.md#L51-L56) (`spec.md:51–56`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [canonical lowercase scalar](../../../packages/learn/src/shared/record-id.ts#L1-L3) (`record-id.ts:1–3`).
- [adapter schemas and error projection](../../../packages/learn/src/host/library/tools/course-requests.ts#L28-L53) (`course-requests.ts:28–53,82–99,145–178,206–239`).
- [existing scalar use](../../../packages/learn/src/host/library/service.ts#L113-L122) (`service.ts:113–122`).
- [contract fixtures](../../../tests/host/library/course-tool-requests.test.ts#L22-L28) (`course-tool-requests.test.ts:22–28,147–162,211–275`).
- [shape and semantic validation split](../../../docs/contracts/conventions.md#L96-L109) (`conventions.md:96–109`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/library/tools/course-requests.ts`
- `tests/host/library/course-tool-requests.test.ts`

## Acceptance criteria

- [ ] Read, write and discard admission reuse the existing canonical scalar; the tool adapter retains the exact generated shape, format/required issues, paths and field details.
- [ ] Independent interface tests cover malformed, uppercase and absent IDs, no dispatch on invalid input, and valid forwarding; keep existing closed schema and Gateway handling unchanged.

## Comments

- 2026-12-27 — Group 2 checked candidate `c24c87a016ffc38d830b47ce3407fcb7a2c1652c`. Reused the canonical UUID admission. Exact field paths, syntax/register issue multiplicity, schema, typed forwarding and no dispatch on refusal stay independently tested.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
