# 21: Use the shared validation identity in the course tools

**What to build:** Make tool-produced and tool-consumed application validation errors use the same Learn identity without changing display, forwarding or native behavior.

**Blocked by:** [04](04-reuse-canonical-tool-uuid.md), [16](16-name-learn-validation-identity.md)

**Status:** resolved

**Finding IDs:** SH-8.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 steps 5–7; no panel screen changes. Listed states are regression evidence only.

## Inputs

- Approved specification: [D3](../spec.md#L51-L56) (`spec.md:51–56`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [owned emit and schema](../../../packages/learn/src/host/library/tools/course-requests.ts#L145-L178) (`course-requests.ts:145–178,206–239`).
- [recognition and presentation](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L75-L110) (`register-course-tools.ts:75–110,120–145`).
- [literal wire/tool cases](../../../tests/host/library/course-tool-requests.test.ts#L22-L28) (`course-tool-requests.test.ts:22–28,147–162,211–275`).
- [forwarding/refusal](../../../tests/host/library/course-agent-wiring.test.ts#L506-L618) (`course-agent-wiring.test.ts:506–618`).
- [separate native and application errors](../../../docs/contracts/conventions.md#L96-L109) (`conventions.md:96–109,205–213`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/library/tools/course-requests.ts`
- `packages/learn/src/host/library/tools/register-course-tools.ts`
- `tests/host/library/course-tool-requests.test.ts (only if an owned assertion is missing)`

## Acceptance criteria

- [ ] Tool producers and recognition consume the owner from ticket 16. Keep independent expected wire literals, field reasons, generated tool schemas, presentable typed errors and dispatch unchanged after ticket 04.
- [ ] Existing own tool fixtures prove refusal before dispatch, valid forwarding, existing field paths/literals and that unknown failures remain on their prior path. Do not introduce a new native error interface.

## Comments

- 2026-12-27 — Group 3 checked candidate `554bafcae795c35e0aa4a31cfcf8de3bc4e4b99e`. Tool construction, recognition and final wire/message prefix use the shared identity from 16; existing DTO/schema, exact paths and multiplicity, forwarding, and unrelated native codes stay unchanged. `course-tool-error.ts` was the only coordinated adjacent file, needed because the final `CourseToolError` formatter previously rebuilt this exact identity from its local discriminant. No later guard or tests changed.
- 2026-12-27 — Independent Standards and Spec verified the scope and resolved confirmed findings at the final checked revision `f8bf4d6c3b3ec53031d325b204dc7ef721ade378`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,244 passed, 3 existing skips, 118 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
