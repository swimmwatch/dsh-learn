# 18: Decode typed profile-change replies over bounded IPC

**What to build:** Return validated success and typed protocol error results from the existing `putChange`, `getChange` and `stopChange` client. Reject malformed, incompatible or oversized replies rather than accepting an `unknown` body. Do not add a transport parser, server route or profile operation.

**Blocked by:** Integration of the exact tested 05 base `71028e0662c69faf59b618f28ea2387b94fa371e`, plus Dot's direct approval of this revision. Do not wait for closure of [05](05-change-protocol.md).

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:34–36,44–47` — D1–D3 and T2; `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:98–113` — Task-specific contract.
- `docs/contracts/exercises.md:2515–2522,2635–2678,2801–2842,2987–3004` — byte/UTF-8 bound, reply shapes and operation-specific status/error codes.
- At 05's tested base, `packages/learn/src/host/practice/service/runner-client.ts:8–51`, `packages/learn/src/host/practice/service/runner/change-contract.ts:1–41`, `packages/learn/src/host/practice/service/runner/runner-json.ts:3–34` and `tests/integration/practice/runner-changes.test.ts:1–83` — current exchange, contract, shared parser and fake-operation integration. Consult the group's existing status validation only where useful; do not copy it.

## Expected changes

- `packages/learn/src/host/practice/service/runner-client.ts`, `packages/learn/src/host/practice/service/runner/change-contract.ts`, `packages/learn/src/host/practice/service/runner/change-reply.ts`.
- `tests/integration/practice/runner-changes.test.ts` (typed success/error assertions as needed); `tests/integration/practice/runner-change-replies.test.ts` (malformed-response regressions).
- Budget: at most 5 files and 230 changed lines, at most 7 full code inputs and 40 KB cited document inputs. Keep each production file within the 69-line limit. No change to group 1's byte reader, listener, or auth.

## Acceptance criteria

- [ ] A valid `RunnerChange` is returned only for the operation's permitted success statuses and expected response shape, including nested request and control runs. Preserve `202` for initial put, `200` for repeated put and `200` for get/stop.
- [ ] Decode the contract's typed errors only for matching status and code. Reject impossible or malformed combinations without reflecting raw reply content, paths or credentials. Existing status requests retain their validation and owned native listener.
- [ ] Exercise valid and invalid actual replies over native IPC with a fake responder. Malformed success/error shapes and an oversized reply do not yield a successful change. Reuse the same 16 MiB strict UTF-8/JSON reader, preserving existing authentication and response caps; do not call Docker or start any stand. Run `pnpm run check` with unchanged floors.

## Comments

- 2026-12-25 UTC — Resolved with `5c51de7` and targeted group corrections: the shared reader remains bounded and the typed decoder rejects malformed success and mismatched failure replies. A native fake responder proves the response boundary. See [final check and reviews](../map.md#group-2-verification-and-review).
- 2026-12-25 UTC — Recorded the Standards process note: the regression matrix for accepted statuses, reply shape, strict UTF-8 and overflow required 291 changed lines instead of the 230-line forecast. The implementation stayed in the five approved files and below the 300-line hard cap, with 35,382 unique document bytes and five full code inputs. No scope or coverage changes.
