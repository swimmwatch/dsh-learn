# 16: Give the Learn application error identity one owner

**What to build:** Provide one owned Learn invalid-input identity for RPC and HTTP, without conflating the native Gateway shape error or changing any message or field details.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** SH-8.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 steps 1–5 preserve the error boundary of existing library and reading surfaces. Listed states are regression evidence only.

## Inputs

- Approved specification: [D3](../spec.md#L51-L56) (`spec.md:51–56`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [existing shared input policy](../../../packages/learn/src/shared/input-limits.ts#L1-L34) (`input-limits.ts:1–34`).
- [typed wire declarations](../../../packages/learn/src/host/types.ts#L303-L310) (`types.ts:303–310,342–357`).
- [RPC results](../../../packages/learn/src/host/rpc.ts#L32-L43) (`rpc.ts:32–43,78–84,212–223`).
- [encoded request refusal](../../../packages/learn/src/host/input-limits.ts#L18-L35) (`input-limits.ts:18–35`).
- [HTTP error translation](../../../packages/learn/src/host/reading/http/course-file.ts#L197-L212) (`course-file.ts:197–212`).
- [literal expectations](../../../tests/host/library/rpc-errors.test.ts#L70-L102) (`rpc-errors.test.ts:70–102,360–403,523–539`).
- [owned typed limits](../../../tests/tooling/input-limits.test.ts#L25-L68) (`input-limits.test.ts:25–68`).
- [HTTP contract](../../../tests/host/reading/course-file-http.test.ts#L1160-L1171) (`course-file-http.test.ts:1160–1171`).
- [independent shape and semantics](../../../docs/contracts/conventions.md#L96-L109) (`conventions.md:96–109,205–213,674–681`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/shared/input-limits.ts`
- `packages/learn/src/host/types.ts`
- `packages/learn/src/host/rpc.ts`
- `packages/learn/src/host/input-limits.ts`
- `packages/learn/src/host/reading/http/course-file.ts`
- `tests/host/library/rpc-errors.test.ts (only if an owned assertion is missing)`

## Acceptance criteria

- [ ] Declare the one Learn identity in existing shared input policy; RPC, HTTP, input-size checks and typed declarations use it. Existing independent wire literals, public declarations, status, message and field mapping stay exact.
- [ ] Gateway-owned shape refusals remain native and distinct. Verify owned RPC/HTTP/input-limit seams and generated declaration/packaging compatibility using existing project checks. Tool/watch consumers and the guard follow in later tickets; this can land green alone.

## Comments

- 2026-12-27 — Group 2 checked candidate `6a84293e194b884eda4c7bb2936f4cbe6d1e711e`. One Learn error identity in the shared input policy; native Gateway shape error remains distinct. Independent message/path/reason assertions and packed strict declaration availability passed; only the required type declaration entered the archive. No native package dependency or mount change.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
