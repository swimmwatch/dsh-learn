# 01: Authenticate local status

**What to build:** A typed client reads `getStatus` from the separate execution server over authenticated native local IPC, without a network listener or a DSH-facing operation. Use fake credentials and a supplied status provider in the test. Implement only the contract's private token handoff; do not implement admission or start the server from DSH.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:34–35,44–47` — D1–D2 and T2; Task preparation `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:150–152` — installed credential/approval API evidence and test conventions.
- `docs/contracts/exercises.md:2493–2499,2515–2575,2664–2668,2680–2682,2987–2995` — boundary, IPC, status and errors. `docs/INTEGRATIONS.md:31–36` — project-owned native credential and diagnostics. Verify the needed installed public APIs against the cited source ranges; do not inspect credential records.
- `docs/ARCHITECTURE.md:7–24,58–62` — Host-only ownership and source limits; `tests/integration/host-service.test.ts:9–28` — existing in-process fixture style, not the runner transport.

## Expected changes

- `packages/learn/src/host/practice/service/runner/status-contract.ts`, `local-server.ts`, `private-handoff.ts`, `socket-address.ts` (all under the same `runner/` directory).
- `packages/learn/src/host/practice/service/runner-client.ts`; `tests/integration/practice/runner-ipc.test.ts`.
- Budget: 6 files, up to 285 changed lines, at most 5 code files read in full.

## Acceptance criteria

- [ ] Correct fake token yields typed `/v1/status` over socket/pipe with a two-second client deadline; missing/wrong token returns `401 unauthorized`; no TCP listener, browser route or DSH RPC. The authenticated server boundary can delegate the change routes without a separate listener.
- [ ] Socket path uses the 100-byte boundary and private fallback; the token is fresh per start and passed only through the specified private handoff. No token in argv, environment, response or logs, and no use of real credentials in tests.
- [ ] The boundary rejects malformed or oversized JSON with the specified typed errors where applicable, without leaking request content. The native IPC test checks the status and security contract with no Docker.

## Measured continuation

This file retains the original acceptance criteria; do not reimplement it as one ticket. The Expected changes above are the original 01A write set and measured limit. The local 01A commit `7478a57` is 285 lines in six files. The reported full check passed with 231 main tests (five IPC) and 31 offline stand-helper tests; it covers the typed status round trip, fixed deadline, rejection of missing/wrong authentication, private receiver and short-address boundary. Unix IPC was exercised; Windows address format was checked, not live Windows IPC.

| Original criterion | Remaining work |
| --- | --- |
| 1 | [14 / 01C](14-bounded-runner-dispatch.md) adds authenticated delegation on the same listener. |
| 2 | [13 / 01B](13-private-runner-handoff.md) adds the private long-path fallback and cleanup, native credential adapter and inherited sender, with a fake child-process test. |
| 3 | [14 / 01C](14-bounded-runner-dispatch.md) adds bounded UTF-8/JSON and typed `400`/`413` on requests with bodies. |

## Comments

- 2026-12-25 UTC — Decided by Dot: retain green 01A as local evidence; split only the remainder into 13 and 14, both blocked by integration of 01A. Leave 01 claimed until all original criteria pass in group 1.
- 2026-12-25 UTC — Resolved after 01A, 13, 14 and 17 passed together: authenticated native status, bounded JSON, private fallback and handoff, and one owned listener lifecycle. The final group check and targeted reviews are recorded in [the plan](../map.md#group-1-verification-and-review).
