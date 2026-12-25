# 01: Authenticate local status

**What to build:** A typed client reads `getStatus` from the separate execution server over authenticated native local IPC, without a network listener or a DSH-facing operation. Use fake credentials and a supplied status provider in the test. Implement only the contract's private token handoff; do not implement admission or start the server from DSH.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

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
