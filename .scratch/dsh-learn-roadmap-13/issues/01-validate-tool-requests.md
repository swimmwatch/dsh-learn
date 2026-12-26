# 01: Reject invalid tool requests

**What to build:** Reject and explain every invalid field before dispatching any of the six Task 13 variants. Outgoing variant contracts are for tools, not Gateway RPC or stored records.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. Native tool input, not a panel state; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D2 and T2](../spec.md#d2-strict-requests-bounded-results-and-safe-diagnostics), lines 49–53, 93; [Task contract/testing](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 105–115, 145–155.
- [Tool input and variants](../../../docs/contracts/tools.md#форма-входа), lines 58–75, 210–228, 391–397, 407–424, 1048–1053; [input conventions](../../../docs/contracts/conventions.md#проверка-входа), lines 99–143; [description](../../../docs/contracts/entities/common.md#coursedescription), lines 1064–1093. Read just the referenced field rules.
- Code inputs: `host/input-limits.ts` (existing typed limits), `host/rpc.ts:61–79` (unmodified contrast), and the installed SDK declaration for `defineTool`/branch validation referenced by Task Preparation, lines 168–169.

## Expected changes and tests

- `host/library/tools/course-requests.ts` and, if separation is needed, `host/library/tools/validate-course-request.ts`: own the discriminated tool input and pre-dispatch issue aggregation, not native registration or rendering. `tests/host/library/course-tool-requests.test.ts`: real DTO decoder with a substituted execute callback. For incorrect paths or unexpected dispatch, fix these request files.
- Estimate: 20–26 KB of documents, 3–5 code inputs; 240–310 changed lines across about 3 files including tests. Native carrier proof belongs to 13, not another native matrix here.

## Acceptance criteria

- [ ] One root `request`; only `list`, `course`, `more`, `update`, `link-conversation` and `course` discard share the scoped form with the correct discriminator and fields. Reject unknown variants and fields at the root and nested depths, including purported consent, decision or preview parameters.
- [ ] Missing, surplus, wrong types and applicable value bounds are returned together as `dsh-learn/invalid-input` with independent exact path/reason/limit assertions. Dispatch never runs for invalid input; do not change Gateway behavior or accept destructive hints through coercion.
- [ ] Draft/active rules requiring stored state are checked at the workflow boundary; decoder and services share the applicable semantic limits rather than let transport and store schemas drift.

## Comments

Plan only; no implementation started.
