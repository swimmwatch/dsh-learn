# 04: Read the diagnostic through the existing native tool

**What to build:** In an eligible chat, `learn_course_read:diagnostic` returns the addressed course's history and exact saved questions. A long result continues through `learn_course_read:more` in the same chat, with no second tool or cursor store.

**Blocked by:** 01 (diagnostic history and view).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. No record, `in-progress`, `finished` and the existing classified refusals; an oversized result uses ordinary continuation.

**Plan:** ~12 KB of documents; 8 existing code/test inputs; ~180–250 changed lines in 6 files.

## Inputs

- [Spec D6/D8](../spec.md#L59-L67), [read contract](../../../docs/contracts/creation-course.md#L852-L876), [ordinary continuation and framing](../../../docs/contracts/tools.md#L121-L156).
- [Read branches and request boundaries](../../../packages/learn/src/host/library/tools/course-requests.ts#L49-L63), [branch/field assembly](../../../packages/learn/src/host/library/tools/course-requests.ts#L110-L155), [native read registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L234-L277), [read operations and caller scope](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L84-L123), [answer framing and existing continuation](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L292-L297) and [canonical path](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L343-L354), [Host read composition](../../../packages/learn/src/host/index.ts#L421-L455), [native call fixture](../../../tests/integration/course-agent-host.test.ts#L77-L94).

## Expected changes

- Add only the diagnostic **read** slots to [course requests](../../../packages/learn/src/host/library/tools/course-requests.ts#L49-L63), [registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L250-L277), [operation binding](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L106-L123) and [Host composition](../../../packages/learn/src/host/index.ts#L421-L455). Use admitted course scope, not access inferred from tool visibility; leave the material/provider variants and write siblings alone. The read provider already built in 01 supplies the data.
- [Course answer adapter](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L292-L297): reuse the canonical diagnostic framing/ordinary cursor owner for the read and reserve its same usable boundary for 07. [Existing native Host integration test](../../../tests/integration/course-agent-host.test.ts#L77-L94): add scoped read and continuation cases; no repeat of 01's history math.

## Acceptance Criteria

- [ ] One ordinary `ctx.tools.execute` with `view: 'diagnostic'` reaches the ready course read, returns `DiagnosticHistory` and the exact operation framing, and does not change course data. `list`, `course` and unrelated native tools retain their behavior.
- [ ] Invalid requests and unavailable or unauthorized courses use the existing typed boundary; no material release fallback, broader lookups, panel state or alternate tool.
- [ ] A long diagnostic answer continues from the same snapshot with existing `more`; reject reuse of the cursor outside its allowed chat. The continued part contains saved text as data only, not a new read of a changed record or another write.

## Focused check

The request, registration and answer wiring own failures. Use `pnpm exec vitest run --project node tests/integration/course-agent-host.test.ts` narrowed to the new diagnostic read cases. Assert independent wire text, payload and invalid continuation; keep one real native path and use the smallest seam for other cases. 07 reuses this owner and does not repeat the continuation test.
