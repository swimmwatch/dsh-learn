# 01: Reject invalid tool requests

**What to build:** Reject and explain every invalid field before dispatching any of the six Task 13 variants. Outgoing variant contracts are for tools, not Gateway RPC or stored records.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Screens, state IDs, snapshots:** None. Native tool input, not a panel state; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D2 and T2](../spec.md#d2-strict-requests-bounded-results-and-safe-diagnostics), lines 49–53, 93; [Task contract/testing](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 105–115, 145–155.
- [Tool input and variants](../../../docs/contracts/tools.md#форма-входа), lines 58–75, 210–228, 391–397, 407–424, 1048–1053; [input conventions](../../../docs/contracts/conventions.md#проверка-входа), lines 99–143; [description](../../../docs/contracts/entities/common.md#coursedescription), lines 1064–1093. Read just the referenced field rules.
- Code inputs: `host/input-limits.ts` (existing typed limits), `host/rpc.ts:61–79` (unmodified contrast), and the installed SDK declaration for `defineTool`/branch validation referenced by Task Preparation, lines 168–169.

## Expected changes and tests

- `host/library/tools/course-requests.ts` and, if separation is needed, `host/library/tools/validate-course-request.ts`: own the discriminated tool input and pre-dispatch issue aggregation, not native registration or rendering. `tests/host/library/course-tool-requests.test.ts`: real DTO decoder with a substituted execute callback. For incorrect paths or unexpected dispatch, fix these request files.
- Estimate: 20–26 KB of documents, 3–5 code inputs; 240–310 changed lines across about 3 files including tests. Native carrier proof belongs to 13, not another native matrix here.

## Acceptance criteria

- [x] One root `request`; only `list`, `course`, `more`, `update`, `link-conversation` and `course` discard share the scoped form with the correct discriminator and fields. Reject unknown variants and fields at the root and nested depths, including purported consent, decision or preview parameters.
- [x] Missing, surplus, wrong types and applicable value bounds are returned together as `dsh-learn/invalid-input` with independent exact path/reason/limit assertions. Dispatch never runs for invalid input; do not change Gateway behavior or accept destructive hints through coercion.
- [x] Draft/active rules requiring stored state are checked at the workflow boundary; decoder and services share the applicable semantic limits rather than let transport and store schemas drift.

## Comments

- 2026-12-26 — Group 1 review verified strict dispatch and safe field paths. Accepted implementation `a3d459af1643d65c009b3007a97d6cff9cd96a7d` with corrections in `d034e345ab508e926d028720011831f68e7fb80c`. Two nonblocking review points remain: an unknown-field wildcard intentionally groups hidden names and may undercount their multiplicity; the accepted lowercase UUID check still has separate tool/store declarations. Exact known paths are retained and untrusted key names are never emitted. Final group checks are recorded in the [map](../map.md#group-1-outcome).

2026-12-26 — Implementer self-check. All test names below refer to [course-tool-requests.test.ts](../../../tests/host/library/course-tool-requests.test.ts). No runtime registration or Gateway change.

| Rule | Code | Test |
| --- | --- | --- |
| Spec D2/T2, tools lines 58–75: one closed root `request`, exact scoped `view`/`kind`, closed description; the native branch error is not the application diagnostic | [Request boundary](../../../packages/learn/src/host/library/tools/course-requests.ts) projects native wire shape and decodes raw input from the same closed DTO; 12 owns the SDK registration and carrier wrapper | `advertises only the closed read branches and the scoped set of update fields`; `%s rejects %j without dispatch` |
| Spec D2/T2, Task test lines 151–155, conventions lines 99–143: collect missing, surplus and ill-typed paths with stable reasons and limits before dispatch, without coercion | `validationIssues`, `fieldIssue`, `execute`; typed `dsh-learn/invalid-input` details only, no raw values or storage handles. Gateway `rpc.ts` stays unchanged; tool line rendering is 02 | `aggregates wrong list filters without normalizing or dispatching invalid input`; `aggregates invalid update sections with other bad fields and makes no edit` |
| Task contract lines 109–110 and tools lines 210–228, 391–397: list enums, trimmed search at 200 code points, nonnegative integer offsets, limit 1–100; explicit lowercase course/module IDs, opaque nonblank cursor | `list`, `course`, `more`, shared `courseSearch`; defaults, module membership and cursor lookup stay in their workflows | `%s rejects %j without dispatch`; `%s forwards %j intact to its workflow` |
| Task contract line 111, tools lines 407–417 and common lines 1064–1076: at least one exact field, title 1–200, short description/detail 1–500, all five description sections 1–2,000, no silent trimming; BCP 47, omission distinct from null | `update`, `exactText` and shared code-point counting; [shared BCP 47 predicate](../../../packages/learn/src/shared/language-tag.ts) preserves current persisted syntax for integration reuse. Active-course null rejection and authorized icon file checks stay in 06 | `aggregates invalid update sections with other bad fields and makes no edit`; `%s rejects %j without dispatch`; `%s forwards %j intact to its workflow` |
| Task contract lines 112–113, tools lines 418–424, 1048–1053: explicit link role, optional conversation identifier, only course ID on discard; no client-supplied consent, decision, preview or archive selection | `link`, `discard`, closed envelope; conversation scope, question and stored deletion authority stay in their workflow owners | `discards neither a course nor a conversation when the request includes forged consent`; `%s rejects %j without dispatch`; `%s forwards %j intact to its workflow` |

12 receives `CourseRequest<'read' | 'write' | 'discard'>`, `courseRequests.{read,write,discard}.parameters` and `execute(raw, typedDispatch)`. Validate our advertised schema at the native wrapper using the public SDK; run typed diagnostics on raw arguments before the internal `defineTool` union gate can collapse them. No dependency or package declaration changes in 01. Integration will bind the existing storage language refinement to `isLanguageTag` after 03 merges; 01 does not edit the storage owner.

Red/green and gate receipts are in `.local/task-runs/dsh-learn-roadmap-13/01/` with separate stdout, stderr and status. Tests cover our DTO and dispatch seam, not a dependency, native question, live model or running stand. The final exact-head aggregate check receipt is recorded locally after integration is merged into the ticket branch.

Self-check correction: the red schema test caught non-enumerable validator metadata on the native-facing root; project only the enumerable JSON shape. The first aggregate reached tests and failed the branch floor (99.96%); removed the unreachable generic-union case from the discriminated DTO mapper rather than adding a vendor-only test.

2026-12-26 UTC — Group 1 review corrections (D2/T2, tool input and diagnostic boundary). Gateway stays unchanged.

| Rule | Code | Regression in `course-tool-requests.test.ts` |
| --- | --- | --- |
| Missing, ill-typed or unknown discriminator does not suppress independently provable surplus fields; no undeclared branch constraints are inferred and dispatch stays closed | `course-requests.ts`: `readFields`, `writeFields`, `validationIssues` | `%s rejects %j without dispatch`: unknown `view` with declared branch fields plus surplus; missing `kind` with mixed branch fields and spoofed dotted key |
| Remote details preserve actual wire paths and coalesce foreign keys per container; request values and arbitrary key names never become diagnostics | `course-requests.ts`: `containerFields`, `unknownFields` | `discards neither a course nor a conversation when the request includes forged consent`; both aggregation tests and known cross-branch `cursor`/`courseId` controls |

Keep the UUID checks at their respective boundaries: reusing the persisted schema from a tool would cross the storage import boundary, and the diagnostic identifier grammar is not the request validator. No grammar changed.
