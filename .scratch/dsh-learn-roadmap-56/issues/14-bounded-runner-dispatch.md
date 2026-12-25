# 14: Bound authenticated change requests on the existing listener (01C)

**What to build:** Deliver a valid change request body to the supplied change handler through the existing authenticated local listener. Reject invalid or oversized bodies without passing content to a handler or returning it in diagnostics. Do not build the change coordinator of 05.

**Blocked by:** Integration of 01A (`7478a57`), the authenticated listener from [01](01-local-status.md). Does not wait for original 01 to close or for 13.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:34–36,44–47,57` — D1–D3, T2 and access criterion.
- `docs/contracts/exercises.md:2515–2521,2635–2678,2987–2995` — JSON size, the existing `/v1` change paths and error types. `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:98–113` — in-scope operations only.
- At 01A, `packages/learn/src/host/practice/service/runner/local-server.ts:1–53` and `tests/integration/practice/runner-ipc.test.ts:1–90` — authenticated listener and native IPC test seam.

## Expected changes

- `packages/learn/src/host/practice/service/runner/local-server.ts`, `request-body.ts` (same `runner/` directory).
- `tests/integration/practice/runner-dispatch.test.ts`.
- Budget: 3 files, up to 250 changed lines, at most 6 code files read in full.

## Acceptance criteria

- [ ] The same listener dispatches only the contract's change requests to a supplied fake handler after authentication. Missing or wrong authentication and unrelated routes do not invoke it; `/v1/status` retains its existing body and auth rules.
- [ ] Strict UTF-8/JSON rejects malformed content with typed `400`; the existing 16 MiB byte limit gives typed `413` on overflow without reading or retaining unbounded data. Test the limit and a streamed overflow, not only a declared length.
- [ ] Replies do not disclose the received body or credential. Native IPC regressions use fake values only; no new API, test-only production route, DSH or Docker.

## Comments

- 2026-12-25 UTC — Resolved with `64b088d` and the final IPC corrections: one authenticated listener, strict UTF-8/JSON, typed `400`/`413` and bounded replies without echoing raw input or credentials. See [final check and reviews](../map.md#group-1-verification-and-review).
